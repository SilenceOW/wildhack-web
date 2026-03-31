import uuid
from datetime import datetime
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models import TransportRequest, RequestStatus, RequestAuthor
from app.services.transport_planner import find_free_dock
from app.schemas.transport_request import (
    TransportRequestCreate,
    TransportRequestOut,
    TransportRequestUpdate,
)

router = APIRouter(prefix="/api/transport-requests", tags=["transport-requests"])


@router.get("", response_model=list[TransportRequestOut])
async def list_requests(
    warehouse_id: Optional[uuid.UUID] = Query(None),
    status: Optional[str] = Query(None),
    date_from: Optional[datetime] = Query(None),
    date_to: Optional[datetime] = Query(None),
    limit: int = Query(100, le=500),
    offset: int = Query(0),
    db: AsyncSession = Depends(get_db),
):
    q = select(TransportRequest).order_by(TransportRequest.created_at.desc())
    if warehouse_id:
        q = q.where(TransportRequest.warehouse_id == warehouse_id)
    if status:
        q = q.where(TransportRequest.status == status)
    if date_from:
        q = q.where(TransportRequest.time_slot_start >= date_from)
    if date_to:
        q = q.where(TransportRequest.time_slot_end <= date_to)
    q = q.limit(limit).offset(offset)

    result = await db.execute(q)
    return result.scalars().all()


@router.get("/{request_id}", response_model=TransportRequestOut)
async def get_request(request_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    req = await db.get(TransportRequest, request_id)
    if not req:
        raise HTTPException(404, "Transport request not found")
    return req


@router.post("", response_model=TransportRequestOut, status_code=201)
async def create_request(
    body: TransportRequestCreate,
    db: AsyncSession = Depends(get_db),
):
    req = TransportRequest(
        warehouse_id=body.warehouse_id,
        dock_id=body.dock_id,
        time_slot_start=body.time_slot_start,
        time_slot_end=body.time_slot_end,
        vehicle_count=body.vehicle_count,
        status=RequestStatus.auto_created,
        author=RequestAuthor.manual,
    )
    db.add(req)
    if req.dock_id is None:
        dock_id = await find_free_dock(db, req.warehouse_id, req.time_slot_start, req.time_slot_end)
        if dock_id:
            req.dock_id = dock_id
    await db.commit()
    await db.refresh(req)
    return req


@router.patch("/{request_id}", response_model=TransportRequestOut)
async def update_request(
    request_id: uuid.UUID,
    body: TransportRequestUpdate,
    db: AsyncSession = Depends(get_db),
):
    req = await db.get(TransportRequest, request_id)
    if not req:
        raise HTTPException(404, "Transport request not found")

    if body.dock_id is not None:
        req.dock_id = body.dock_id
    if body.vehicle_count is not None:
        req.vehicle_count = body.vehicle_count
    if body.status is not None:
        req.status = body.status

    await db.commit()
    await db.refresh(req)
    return req
