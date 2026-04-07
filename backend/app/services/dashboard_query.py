# backend/app/services/dashboard_query.py
import math
import uuid
from collections import defaultdict
from datetime import datetime, timedelta
from typing import Literal, Optional

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.models import (
    ConfirmationStatus,
    Forecast,
    Route,
    TransportRequest,
    Warehouse,
)


Priority = Literal["high", "medium", "low"]


def compute_priority(deficit: int) -> Priority:
    if deficit >= settings.deficit_alert_threshold:
        return "high"
    if deficit > 0:
        return "medium"
    return "low"


async def build_dashboard_rows(session: AsyncSession) -> tuple[list[dict], dict]:
    """Возвращает (warehouses_rows, info_dict).

    Для каждого склада считает:
      predicted_volume, required_vehicles, ordered_vehicles, deficit,
      priority, risk_slot_start.
    """
    warehouses = (await session.execute(
        select(Warehouse).order_by(Warehouse.name)
    )).scalars().all()

    now = datetime.utcnow()
    horizon_end = now + timedelta(hours=settings.planning_horizon_hours)

    # Соберём прогнозы по складам, агрегированные по слотам
    route_map = dict(
        (await session.execute(select(Route.id, Route.warehouse_id))).all()
    )
    forecasts = (await session.execute(
        select(Forecast).where(
            Forecast.timestamp >= now,
            Forecast.timestamp <= horizon_end,
        )
    )).scalars().all()

    # warehouse_id -> slot_start -> sum(predicted_volume)
    by_wh_slot: dict[uuid.UUID, dict[datetime, float]] = defaultdict(lambda: defaultdict(float))
    for f in forecasts:
        wh_id = route_map.get(f.route_id)
        if wh_id is None:
            continue
        slot_start = _slot_key(f.timestamp, settings.planning_horizon_hours)
        by_wh_slot[wh_id][slot_start] += f.predicted_volume

    # Заявки, уже подтверждённые в горизонте
    confirmed_rows = (await session.execute(
        select(
            TransportRequest.warehouse_id,
            TransportRequest.time_slot_start,
            TransportRequest.vehicle_count,
        ).where(
            TransportRequest.confirmation_status == ConfirmationStatus.confirmed,
            TransportRequest.time_slot_start >= now,
            TransportRequest.time_slot_start <= horizon_end,
        )
    )).all()

    confirmed_by_wh_slot: dict[uuid.UUID, dict[datetime, int]] = defaultdict(lambda: defaultdict(int))
    for wh_id, slot_start, vc in confirmed_rows:
        confirmed_by_wh_slot[wh_id][slot_start] += vc

    rows = []
    total_required = 0
    for wh in warehouses:
        slots = by_wh_slot.get(wh.id, {})
        # Сумма по горизонту
        total_predicted = sum(slots.values())
        required = math.ceil(total_predicted / settings.truck_capacity) if total_predicted > 0 else 0
        ordered = sum(confirmed_by_wh_slot.get(wh.id, {}).values())
        deficit = max(0, required - ordered)
        priority = compute_priority(deficit)

        # risk_slot_start: первый слот в горизонте, где (per-slot required) > (per-slot ordered)
        risk_slot: Optional[datetime] = None
        for slot_start, slot_volume in sorted(slots.items()):
            slot_required = math.ceil(slot_volume / settings.truck_capacity)
            slot_ordered = confirmed_by_wh_slot.get(wh.id, {}).get(slot_start, 0)
            if slot_required > slot_ordered:
                risk_slot = slot_start
                break

        rows.append({
            "id": wh.id,
            "name": wh.name,
            "priority": priority,
            "predicted_volume": round(total_predicted, 1),
            "required_vehicles": required,
            "ordered_vehicles": ordered,
            "deficit": deficit,
            "risk_slot_start": risk_slot,
        })
        total_required += required

    pending_count = (await session.execute(
        select(TransportRequest).where(
            TransportRequest.confirmation_status == ConfirmationStatus.pending,
        )
    )).scalars().all()

    info = {
        "warehouses_count": len(warehouses),
        "total_required_vehicles": total_required,
        "pending_confirmation_count": len(pending_count),
    }
    return rows, info


def _slot_key(timestamp: datetime, slot_hours: int) -> datetime:
    hour = (timestamp.hour // slot_hours) * slot_hours
    return timestamp.replace(hour=hour, minute=0, second=0, microsecond=0)
