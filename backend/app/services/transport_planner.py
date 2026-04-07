import math
import uuid
from collections import defaultdict
from datetime import datetime, timedelta

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Dock, TransportRequest


async def find_free_dock(
    session: AsyncSession,
    warehouse_id: uuid.UUID,
    time_slot_start,
    time_slot_end,
) -> uuid.UUID | None:
    """Find a dock with no overlapping transport_request in the given time range."""
    docks = (await session.execute(
        select(Dock).where(
            Dock.warehouse_id == warehouse_id,
            Dock.is_active == True,
        ).order_by(Dock.name)
    )).scalars().all()

    for dock in docks:
        conflict = (await session.execute(
            select(TransportRequest.id).where(
                TransportRequest.dock_id == dock.id,
                TransportRequest.time_slot_start < time_slot_end,
                TransportRequest.time_slot_end > time_slot_start,
            ).limit(1)
        )).scalar_one_or_none()

        if conflict is None:
            return dock.id

    return None


def calculate_vehicle_count(total_containers: float, truck_capacity: int) -> int:
    if total_containers <= 0:
        return 0
    return math.ceil(total_containers / truck_capacity)


def _slot_key(timestamp: datetime, slot_hours: int) -> datetime:
    """Round timestamp down to the nearest slot boundary."""
    hour = (timestamp.hour // slot_hours) * slot_hours
    return timestamp.replace(hour=hour, minute=0, second=0, microsecond=0)


def build_requests(
    forecasts: list[dict],
    truck_capacity: int,
    slot_hours: int,
) -> list[dict]:
    """Aggregate forecasts by (warehouse_id, time_slot) and calculate vehicle counts."""
    groups: dict[tuple[uuid.UUID, datetime], float] = defaultdict(float)

    for f in forecasts:
        slot_start = _slot_key(f["timestamp"], slot_hours)
        key = (f["warehouse_id"], slot_start)
        groups[key] += f["predicted_volume"]

    requests = []
    for (warehouse_id, slot_start), total_volume in groups.items():
        count = calculate_vehicle_count(total_volume, truck_capacity)
        if count == 0:
            continue
        requests.append({
            "warehouse_id": warehouse_id,
            "time_slot_start": slot_start,
            "time_slot_end": slot_start + timedelta(hours=slot_hours),
            "vehicle_count": count,
            "predicted_volume": total_volume,
        })

    return requests
