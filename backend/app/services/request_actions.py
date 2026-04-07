# backend/app/services/request_actions.py
import uuid
from datetime import datetime, timedelta
from typing import Optional

from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.config import settings
from app.models import (
    ConfirmationStatus,
    EventActor,
    EventType,
    ExecutionStatus,
    RequestSource,
    TransportRequest,
    TransportRequestEvent,
)
from app.services.transport_planner import find_free_dock


async def get_request_or_404(session: AsyncSession, request_id: uuid.UUID) -> TransportRequest:
    req = (await session.execute(
        select(TransportRequest)
        .where(TransportRequest.id == request_id)
        .options(selectinload(TransportRequest.events))
    )).scalar_one_or_none()
    if req is None:
        raise HTTPException(404, "Transport request not found")
    return req


async def patch_fields(
    session: AsyncSession,
    req: TransportRequest,
    *,
    vehicle_count: Optional[int],
    dock_id: Optional[uuid.UUID],
    time_slot_start: Optional[datetime],
    time_slot_end: Optional[datetime],
) -> TransportRequest:
    changes: list[tuple[str, object, object]] = []

    if vehicle_count is not None and vehicle_count != req.vehicle_count:
        changes.append(("vehicle_count", req.vehicle_count, vehicle_count))
        req.vehicle_count = vehicle_count
    if dock_id is not None and dock_id != req.dock_id:
        changes.append(("dock_id", str(req.dock_id) if req.dock_id else None, str(dock_id)))
        req.dock_id = dock_id
    if time_slot_start is not None and time_slot_start != req.time_slot_start:
        changes.append(("time_slot_start", req.time_slot_start.isoformat(), time_slot_start.isoformat()))
        req.time_slot_start = time_slot_start
    if time_slot_end is not None and time_slot_end != req.time_slot_end:
        changes.append(("time_slot_end", req.time_slot_end.isoformat(), time_slot_end.isoformat()))
        req.time_slot_end = time_slot_end

    if not changes:
        return req

    if req.source == RequestSource.auto:
        req.source = RequestSource.auto_edited

    for field, before, after in changes:
        session.add(TransportRequestEvent(
            request_id=req.id,
            event_type=EventType.field_changed,
            actor=EventActor.dispatcher,
            payload={"field": field, "from": before, "to": after},
        ))

    await session.commit()
    await session.refresh(req)
    return req


async def confirm(session: AsyncSession, req: TransportRequest) -> TransportRequest:
    if req.confirmation_status == ConfirmationStatus.confirmed:
        return req
    req.confirmation_status = ConfirmationStatus.confirmed
    if req.execution_status == ExecutionStatus.pending and datetime.utcnow() < req.time_slot_start:
        req.execution_status = ExecutionStatus.scheduled
        session.add(TransportRequestEvent(
            request_id=req.id, event_type=EventType.scheduled,
            actor=EventActor.system, payload={},
        ))
    session.add(TransportRequestEvent(
        request_id=req.id, event_type=EventType.confirmed,
        actor=EventActor.dispatcher, payload={},
    ))
    await session.commit()
    await session.refresh(req)
    return req


async def reject(session: AsyncSession, req: TransportRequest) -> TransportRequest:
    if req.confirmation_status == ConfirmationStatus.rejected:
        return req
    req.confirmation_status = ConfirmationStatus.rejected
    session.add(TransportRequestEvent(
        request_id=req.id, event_type=EventType.rejected,
        actor=EventActor.dispatcher, payload={},
    ))
    await session.commit()
    await session.refresh(req)
    return req


async def create_quick(
    session: AsyncSession,
    *,
    warehouse_id: uuid.UUID,
    time_slot_start: Optional[datetime],
    time_slot_end: Optional[datetime],
    vehicle_count: Optional[int],
    dock_id: Optional[uuid.UUID],
) -> TransportRequest:
    """Quick create from dashboard или ручное создание."""
    if time_slot_start is None:
        # ближайший «круглый» 2-часовой слот
        now = datetime.utcnow()
        slot_hours = settings.planning_horizon_hours
        hour = (now.hour // slot_hours) * slot_hours + slot_hours
        time_slot_start = now.replace(hour=hour % 24, minute=0, second=0, microsecond=0)
        if hour >= 24:
            time_slot_start = time_slot_start + timedelta(days=1)
    if time_slot_end is None:
        time_slot_end = time_slot_start + timedelta(hours=settings.planning_horizon_hours)
    if vehicle_count is None:
        vehicle_count = 1
    if dock_id is None:
        dock_id = await find_free_dock(session, warehouse_id, time_slot_start, time_slot_end)

    req = TransportRequest(
        warehouse_id=warehouse_id,
        dock_id=dock_id,
        time_slot_start=time_slot_start,
        time_slot_end=time_slot_end,
        vehicle_count=vehicle_count,
        execution_status=ExecutionStatus.pending,
        confirmation_status=ConfirmationStatus.pending,
        source=RequestSource.manual,
    )
    session.add(req)
    await session.flush()

    session.add(TransportRequestEvent(
        request_id=req.id, event_type=EventType.created,
        actor=EventActor.dispatcher, payload={},
    ))
    await session.commit()
    await session.refresh(req)
    return req
