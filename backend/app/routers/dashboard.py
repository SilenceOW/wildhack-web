from datetime import datetime, timedelta

from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.database import get_db
from app.models import (
    Forecast,
    RequestStatus,
    Route,
    ShipmentFact,
    TransportRequest,
    Warehouse,
)
from app.schemas.dashboard import (
    DashboardOverview,
    DeviationItem,
    DeviationsResponse,
    WarehouseSummary,
)

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])


@router.get("/overview", response_model=DashboardOverview)
async def overview(db: AsyncSession = Depends(get_db)):
    warehouses = (
        await db.execute(select(Warehouse).order_by(Warehouse.name))
    ).scalars().all()

    summaries = []
    alerts = 0

    now = datetime.utcnow()
    horizon_end = now + timedelta(hours=settings.planning_horizon_hours)

    for wh in warehouses:
        predicted = (
            await db.execute(
                select(func.sum(TransportRequest.vehicle_count)).where(
                    TransportRequest.warehouse_id == wh.id,
                    TransportRequest.status == RequestStatus.auto_created,
                    TransportRequest.time_slot_start >= now,
                    TransportRequest.time_slot_start <= horizon_end,
                )
            )
        ).scalar_one_or_none() or 0

        confirmed = (
            await db.execute(
                select(func.sum(TransportRequest.vehicle_count)).where(
                    TransportRequest.warehouse_id == wh.id,
                    TransportRequest.status == RequestStatus.confirmed,
                    TransportRequest.time_slot_start >= now,
                    TransportRequest.time_slot_start <= horizon_end,
                )
            )
        ).scalar_one_or_none() or 0

        deficit = max(0, predicted - confirmed)
        load_pct = round(wh.current_load / wh.capacity * 100, 1) if wh.capacity > 0 else 0
        is_overflow = load_pct >= settings.overflow_threshold_percent
        is_deficit = deficit >= settings.deficit_alert_threshold

        if is_overflow or is_deficit:
            alerts += 1

        summaries.append(
            WarehouseSummary(
                warehouse_id=wh.id,
                warehouse_name=wh.name,
                capacity=wh.capacity,
                current_load=wh.current_load,
                load_percent=load_pct,
                predicted_vehicles_needed=predicted,
                confirmed_vehicles=confirmed,
                deficit=deficit,
                is_overflow_risk=is_overflow,
                is_deficit_alert=is_deficit,
            )
        )

    return DashboardOverview(
        warehouses=summaries,
        total_warehouses=len(summaries),
        alerts_count=alerts,
    )


@router.get("/deviations", response_model=DeviationsResponse)
async def deviations(db: AsyncSession = Depends(get_db)):
    query = (
        select(
            Forecast.route_id,
            Forecast.timestamp,
            Forecast.predicted_volume,
            ShipmentFact.actual_volume,
            Warehouse.id.label("warehouse_id"),
            Warehouse.name.label("warehouse_name"),
        )
        .join(ShipmentFact, (Forecast.route_id == ShipmentFact.route_id) & (Forecast.timestamp == ShipmentFact.timestamp))
        .join(Route, Forecast.route_id == Route.id)
        .join(Warehouse, Route.warehouse_id == Warehouse.id)
        .order_by(Forecast.timestamp.desc())
        .limit(100)
    )

    rows = (await db.execute(query)).all()

    items = []
    for row in rows:
        predicted = row.predicted_volume
        actual = row.actual_volume
        dev_pct = round(abs(predicted - actual) / actual * 100, 1) if actual > 0 else 0

        items.append(
            DeviationItem(
                warehouse_id=row.warehouse_id,
                warehouse_name=row.warehouse_name,
                route_id=row.route_id,
                timestamp=str(row.timestamp),
                predicted_volume=predicted,
                actual_volume=actual,
                deviation_percent=dev_pct,
            )
        )

    return DeviationsResponse(items=items)
