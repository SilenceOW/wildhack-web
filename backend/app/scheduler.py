import logging

from apscheduler.schedulers.asyncio import AsyncIOScheduler

from app.config import settings
from app.database import async_session
from app.services.forecast_service import run_forecast
from app.services.transport_planner import build_requests
from app.models import TransportRequest, RequestStatus, RequestAuthor, Route

logger = logging.getLogger(__name__)

scheduler = AsyncIOScheduler()


async def forecast_and_plan_cycle():
    """Full cycle: run forecasts → build transport requests → save to DB."""
    logger.info("Starting forecast & planning cycle")
    async with async_session() as session:
        forecasts = await run_forecast(session)

        forecast_dicts = []
        for f in forecasts:
            route = await session.get(Route, f.route_id)
            forecast_dicts.append({
                "warehouse_id": route.warehouse_id,
                "route_id": f.route_id,
                "timestamp": f.timestamp,
                "predicted_volume": f.predicted_volume,
            })

        planned = build_requests(
            forecast_dicts,
            truck_capacity=settings.truck_capacity,
            slot_hours=settings.planning_horizon_hours,
        )

        for req_data in planned:
            req = TransportRequest(
                warehouse_id=req_data["warehouse_id"],
                time_slot_start=req_data["time_slot_start"],
                time_slot_end=req_data["time_slot_end"],
                vehicle_count=req_data["vehicle_count"],
                status=RequestStatus.auto_created,
                author=RequestAuthor.system,
            )
            session.add(req)

        await session.commit()
        logger.info("Created %d transport requests", len(planned))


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
        "Scheduler started — forecast cycle every %d minutes",
        settings.forecast_interval_minutes,
    )


def stop_scheduler():
    scheduler.shutdown(wait=False)
