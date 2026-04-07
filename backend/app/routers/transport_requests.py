# backend/app/routers/transport_requests.py
import uuid
from datetime import datetime
from typing import Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.database import get_db
from app.models import (
    ConfirmationStatus,
    Dock,
    ExecutionStatus,
    TransportRequest,
    Warehouse,
)
from app.schemas.transport_request import (
    DockRef,
    TransportRequestCreate,
    TransportRequestDetail,
    TransportRequestFieldsPatch,
    TransportRequestRow,
    WarehouseRef,
)
from app.schemas.transport_request_event import TransportRequestEventOut
from app.services.request_actions import (
    confirm,
    create_quick,
    get_request_or_404,
    patch_fields,
    reject,
)

router = APIRouter(prefix="/api/transport-requests", tags=["transport-requests"])


def _to_row(req: TransportRequest, warehouses: dict, docks: dict) -> TransportRequestRow:
    wh = warehouses.get(req.warehouse_id)
    dk = docks.get(req.dock_id) if req.dock_id else None
    return TransportRequestRow(
        id=req.id,
        number=req.number,
        warehouse=WarehouseRef(id=wh.id, name=wh.name),
        dock=DockRef(id=dk.id, name=dk.name) if dk else None,
        time_slot_start=req.time_slot_start,
        time_slot_end=req.time_slot_end,
        recommended_vehicles=req.recommended_vehicles,
        vehicle_count=req.vehicle_count,
        execution_status=req.execution_status,
        confirmation_status=req.confirmation_status,
        source=req.source,
        created_at=req.created_at,
    )


@router.get("", response_model=list[TransportRequestRow])
async def list_requests(
    warehouse_id: Optional[uuid.UUID] = Query(None),
    execution_status: Optional[ExecutionStatus] = Query(None),
    confirmation_status: Optional[ConfirmationStatus] = Query(None),
    limit: int = Query(100, le=500),
    offset: int = Query(0),
    db: AsyncSession = Depends(get_db),
):
    q = select(TransportRequest).order_by(TransportRequest.created_at.desc())
    if warehouse_id:
        q = q.where(TransportRequest.warehouse_id == warehouse_id)
    if execution_status:
        q = q.where(TransportRequest.execution_status == execution_status)
    if confirmation_status:
        q = q.where(TransportRequest.confirmation_status == confirmation_status)
    q = q.limit(limit).offset(offset)
    requests = (await db.execute(q)).scalars().all()

    wh_ids = {r.warehouse_id for r in requests}
    dock_ids = {r.dock_id for r in requests if r.dock_id}
    warehouses = {
        w.id: w for w in (await db.execute(
            select(Warehouse).where(Warehouse.id.in_(wh_ids))
        )).scalars().all()
    }
    docks = {
        d.id: d for d in (await db.execute(
            select(Dock).where(Dock.id.in_(dock_ids))
        )).scalars().all()
    } if dock_ids else {}

    return [_to_row(r, warehouses, docks) for r in requests]


@router.get("/{request_id}", response_model=TransportRequestDetail)
async def get_request(request_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    req = await get_request_or_404(db, request_id)
    wh = await db.get(Warehouse, req.warehouse_id)
    dk = await db.get(Dock, req.dock_id) if req.dock_id else None
    rec_dk = await db.get(Dock, req.recommended_dock_id) if req.recommended_dock_id else None

    return TransportRequestDetail(
        id=req.id,
        number=req.number,
        warehouse=WarehouseRef(id=wh.id, name=wh.name),
        dock=DockRef(id=dk.id, name=dk.name) if dk else None,
        time_slot_start=req.time_slot_start,
        time_slot_end=req.time_slot_end,
        vehicle_count=req.vehicle_count,
        recommended_vehicles=req.recommended_vehicles,
        recommended_dock=DockRef(id=rec_dk.id, name=rec_dk.name) if rec_dk else None,
        recommended_slot_start=req.recommended_slot_start,
        recommendation_reason=req.recommendation_reason,
        execution_status=req.execution_status,
        confirmation_status=req.confirmation_status,
        source=req.source,
        created_at=req.created_at,
        events=[TransportRequestEventOut.model_validate(e) for e in req.events],
    )


@router.post("", response_model=TransportRequestDetail, status_code=201)
async def create_request(body: TransportRequestCreate, db: AsyncSession = Depends(get_db)):
    req = await create_quick(
        db,
        warehouse_id=body.warehouse_id,
        time_slot_start=body.time_slot_start,
        time_slot_end=body.time_slot_end,
        vehicle_count=body.vehicle_count,
        dock_id=body.dock_id,
    )
    return await get_request(req.id, db)


@router.patch("/{request_id}/fields", response_model=TransportRequestDetail)
async def patch_request_fields(
    request_id: uuid.UUID,
    body: TransportRequestFieldsPatch,
    db: AsyncSession = Depends(get_db),
):
    req = await get_request_or_404(db, request_id)
    await patch_fields(
        db, req,
        vehicle_count=body.vehicle_count,
        dock_id=body.dock_id,
        time_slot_start=body.time_slot_start,
        time_slot_end=body.time_slot_end,
    )
    return await get_request(request_id, db)


@router.post("/{request_id}/confirm", response_model=TransportRequestDetail)
async def confirm_request(request_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    req = await get_request_or_404(db, request_id)
    await confirm(db, req)
    return await get_request(request_id, db)


@router.post("/{request_id}/reject", response_model=TransportRequestDetail)
async def reject_request(request_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    req = await get_request_or_404(db, request_id)
    await reject(db, req)
    return await get_request(request_id, db)


@router.post("/batch-auto", response_model=list[TransportRequestRow])
async def batch_auto(db: AsyncSession = Depends(get_db)):
    """Trigger auto creation cycle on demand (используется CTA "перейти к формированию")."""
    from app.scheduler import forecast_and_plan_cycle
    await forecast_and_plan_cycle()
    return await list_requests(db=db)
