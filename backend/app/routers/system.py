from fastapi import APIRouter

from app.config import settings
from app.scheduler import forecast_and_plan_cycle

router = APIRouter(prefix="/api", tags=["system"])


@router.post("/forecast/run")
async def trigger_forecast():
    await forecast_and_plan_cycle()
    return {"status": "ok", "message": "Forecast cycle completed"}


@router.get("/config")
async def get_config():
    return {
        "truck_capacity": settings.truck_capacity,
        "forecast_interval_minutes": settings.forecast_interval_minutes,
        "planning_horizon_hours": settings.planning_horizon_hours,
        "overflow_threshold_percent": settings.overflow_threshold_percent,
        "deficit_alert_threshold": settings.deficit_alert_threshold,
    }
