import logging
from datetime import datetime, timedelta

from sqlalchemy import delete, func, select
from apscheduler.schedulers.asyncio import AsyncIOScheduler

from app.config import settings
from app.database import async_session
from app.services.forecast_service import run_forecast
from app.services.transport_planner import build_requests, find_free_dock
from app.services.recommendations import build_recommendation_reason
from app.services.request_lifecycle import tick_execution_statuses
from app.models import (
    ConfirmationStatus,
    EventActor,
    EventType,
    ExecutionStatus,
    Forecast,
    RequestSource,
    Route,
    ShipmentFact,
    TransportRequest,
    TransportRequestEvent,
    Warehouse,
)

logger = logging.getLogger(__name__)

scheduler = AsyncIOScheduler()


async def forecast_and_plan_cycle():
    """Full cycle: run forecasts -> build transport requests -> save to DB."""
    logger.info("Starting forecast & planning cycle")
    async with async_session() as session:
        cutoff = datetime.utcnow() - timedelta(hours=24)
        await session.execute(delete(Forecast).where(Forecast.created_at < cutoff))

        forecasts = await run_forecast(session)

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

        created_count = 0
        updated_count = 0
        for req_data in planned:
            existing = (await session.execute(
                select(TransportRequest).where(
                    TransportRequest.warehouse_id == req_data["warehouse_id"],
                    TransportRequest.time_slot_start == req_data["time_slot_start"],
                    TransportRequest.source == RequestSource.auto,
                    TransportRequest.confirmation_status == ConfirmationStatus.pending,
                )
            )).scalar_one_or_none()

            if existing is not None:
                existing.vehicle_count = req_data["vehicle_count"]
                existing.recommended_vehicles = req_data["vehicle_count"]
                updated_count += 1
                continue

            dock_id = await find_free_dock(
                session,
                req_data["warehouse_id"],
                req_data["time_slot_start"],
                req_data["time_slot_end"],
            )
            free_slot = dock_id is not None

            reason = build_recommendation_reason(
                deficit=req_data["vehicle_count"],
                overflow_risk=False,
                free_slot_available=free_slot,
            )

            req = TransportRequest(
                warehouse_id=req_data["warehouse_id"],
                dock_id=dock_id,
                time_slot_start=req_data["time_slot_start"],
                time_slot_end=req_data["time_slot_end"],
                vehicle_count=req_data["vehicle_count"],
                execution_status=ExecutionStatus.pending,
                confirmation_status=ConfirmationStatus.pending,
                source=RequestSource.auto,
                recommended_vehicles=req_data["vehicle_count"],
                recommended_dock_id=dock_id,
                recommended_slot_start=req_data["time_slot_start"],
                recommendation_reason=reason,
            )
            session.add(req)
            await session.flush()

            session.add(TransportRequestEvent(
                request_id=req.id,
                event_type=EventType.created,
                actor=EventActor.system,
                payload={},
            ))
            session.add(TransportRequestEvent(
                request_id=req.id,
                event_type=EventType.recommended,
                actor=EventActor.system,
                payload={
                    "vehicles": req_data["vehicle_count"],
                    "dock_id": str(dock_id) if dock_id else None,
                    "slot_start": req_data["time_slot_start"].isoformat(),
                    "reason": reason,
                },
            ))
            created_count += 1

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


async def execution_status_tick():
    async with async_session() as session:
        await tick_execution_statuses(session)


def start_scheduler():
    scheduler.add_job(
        forecast_and_plan_cycle,
        "interval",
        minutes=settings.forecast_interval_minutes,
        id="forecast_cycle",
        replace_existing=True,
    )
    scheduler.add_job(
        execution_status_tick,
        "interval",
        minutes=settings.status_tick_minutes,
        id="execution_status_tick",
        replace_existing=True,
    )
    scheduler.start()
    logger.info(
        "Scheduler started — forecast every %d min, status tick every %d min",
        settings.forecast_interval_minutes,
        settings.status_tick_minutes,
    )


def stop_scheduler():
    scheduler.shutdown(wait=False)
