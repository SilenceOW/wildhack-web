import uuid

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.database import get_db
from app.models import Dock, TransportRequest, Warehouse, RequestStatus
from app.schemas.dock import DockOut
from app.schemas.warehouse import WarehouseDetail, WarehouseOut

router = APIRouter(prefix="/api/warehouses", tags=["warehouses"])


@router.get("", response_model=list[WarehouseOut])
async def list_warehouses(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Warehouse).order_by(Warehouse.name))
    return result.scalars().all()


@router.get("/{warehouse_id}", response_model=WarehouseDetail)
async def get_warehouse(warehouse_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    wh = await db.get(Warehouse, warehouse_id)
    if not wh:
        raise HTTPException(404, "Warehouse not found")

    dock_count = (
        await db.execute(
            select(func.count(Dock.id)).where(Dock.warehouse_id == warehouse_id)
        )
    ).scalar_one()

    active_requests = (
        await db.execute(
            select(func.count(TransportRequest.id)).where(
                TransportRequest.warehouse_id == warehouse_id,
                TransportRequest.status.in_([
                    RequestStatus.auto_created,
                    RequestStatus.confirmed,
                ]),
            )
        )
    ).scalar_one()

    predicted = (
        await db.execute(
            select(func.coalesce(func.sum(TransportRequest.vehicle_count), 0)).where(
                TransportRequest.warehouse_id == warehouse_id,
                TransportRequest.status == RequestStatus.auto_created,
            )
        )
    ).scalar_one()

    confirmed = (
        await db.execute(
            select(func.coalesce(func.sum(TransportRequest.vehicle_count), 0)).where(
                TransportRequest.warehouse_id == warehouse_id,
                TransportRequest.status == RequestStatus.confirmed,
            )
        )
    ).scalar_one()

    return WarehouseDetail(
        id=wh.id,
        name=wh.name,
        capacity=wh.capacity,
        current_load=wh.current_load,
        created_at=wh.created_at,
        dock_count=dock_count,
        active_requests=active_requests,
        load_percent=round(wh.current_load / wh.capacity * 100, 1) if wh.capacity > 0 else 0,
        predicted_vehicles=predicted,
        confirmed_vehicles=confirmed,
        deficit=max(0, predicted - confirmed),
    )


@router.get("/{warehouse_id}/docks", response_model=list[DockOut])
async def list_docks(warehouse_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(Dock)
        .where(Dock.warehouse_id == warehouse_id)
        .options(selectinload(Dock.schedules))
        .order_by(Dock.name)
    )
    return result.scalars().all()
