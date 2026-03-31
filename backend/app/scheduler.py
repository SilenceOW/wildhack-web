import logging
from datetime import datetime, timedelta

from sqlalchemy import delete, func, select
from apscheduler.schedulers.asyncio import AsyncIOScheduler

from app.config import settings
from app.database import async_session
from app.services.forecast_service import run_forecast
from app.services.transport_planner import build_requests, find_free_dock
from app.models import (
    Forecast,
    RequestAuthor,
    RequestStatus,
    Route,
    ShipmentFact,
    TransportRequest,
    Warehouse,
)

logger = logging.getLogger(__name__)

scheduler = AsyncIOScheduler()


async def forecast_and_plan_cycle():
    """Full cycle: run forecasts -> build transport requests -> save to DB."""
    logger.info("Starting forecast & planning cycle")
    async with async_session() as session:
        # Fix 3: Delete forecasts older than 24 hours to prevent unbounded accumulation.
        cutoff = datetime.utcnow() - timedelta(hours=24)
        await session.execute(
            delete(Forecast).where(Forecast.created_at < cutoff)
        )

        forecasts = await run_forecast(session)

        # Fix 1: Load all route→warehouse mappings in a single query (avoid N+1).
        route_map = dict(
            (await session.execute(select(Route.id, Route.warehouse_id))).all()
        )

        forecast_dicts = []
        for f in forecasts:
            warehouse_id = route_map[f.route_id]
            forecast_dicts.append({
                "warehouse_id": warehouse_id,
                "route_id": f.route_id,
                "timestamp": f.timestamp,
                "predicted_volume": f.predicted_volume,
            })

        planned = build_requests(
            forecast_dicts,
            truck_capacity=settings.truck_capacity,
            slot_hours=settings.planning_horizon_hours,
        )

        # Fix 2: Deduplicate transport requests — update vehicle_count if a matching
        # auto_created request already exists for the same warehouse/slot.
        created_count = 0
        updated_count = 0
        for req_data in planned:
            existing = (await session.execute(
                select(TransportRequest).where(
                    TransportRequest.warehouse_id == req_data["warehouse_id"],
                    TransportRequest.time_slot_start == req_data["time_slot_start"],
                    TransportRequest.status == RequestStatus.auto_created,
                )
            )).scalar_one_or_none()

            if existing is not None:
                existing.vehicle_count = req_data["vehicle_count"]
                updated_count += 1
            else:
                req = TransportRequest(
                    warehouse_id=req_data["warehouse_id"],
                    time_slot_start=req_data["time_slot_start"],
                    time_slot_end=req_data["time_slot_end"],
                    vehicle_count=req_data["vehicle_count"],
                    status=RequestStatus.auto_created,
                    author=RequestAuthor.system,
                )
                session.add(req)
                if req.dock_id is None:
                    dock_id = await find_free_dock(
                        session,
                        req.warehouse_id,
                        req.time_slot_start,
                        req.time_slot_end,
                    )
                    if dock_id:
                        req.dock_id = dock_id
                created_count += 1

        # Fix 4: Recalculate current_load for each warehouse based on shipment_facts
        # recorded in the last 2 hours.
        load_cutoff = datetime.utcnow() - timedelta(hours=2)
        load_rows = (await session.execute(
            select(Route.warehouse_id, func.sum(ShipmentFact.actual_volume))
            .join(Route, ShipmentFact.route_id == Route.id)
            .where(ShipmentFact.timestamp >= load_cutoff)
            .group_by(Route.warehouse_id)
        )).all()

        load_by_warehouse = {warehouse_id: int(total) for warehouse_id, total in load_rows}

        if load_by_warehouse:
            warehouse_rows = (await session.execute(
                select(Warehouse).where(Warehouse.id.in_(load_by_warehouse.keys()))
            )).scalars().all()

            for warehouse in warehouse_rows:
                warehouse.current_load = load_by_warehouse.get(warehouse.id, 0)

        await session.commit()
        logger.info(
            "Transport requests: %d created, %d updated", created_count, updated_count
        )


def start_scheduler():
    scheduler.add_job(
        forecast_and_plan_cycle,
        "interval",
        minutes=settings.forecast_interval_minutes,
        id="forecast_cycle",
        replace_existing=True,
    )
    scheduler.start()
    logger.info(
        "Scheduler started - forecast cycle every %d minutes",
        settings.forecast_interval_minutes,
    )


def stop_scheduler():
    scheduler.shutdown(wait=False)
