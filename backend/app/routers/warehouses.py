# backend/app/routers/warehouses.py
import uuid
from datetime import datetime
from typing import Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.schemas.dock_grid import DockGridResponse
from app.services.dock_grid import build_dock_grid

router = APIRouter(prefix="/api/warehouses", tags=["warehouses"])


@router.get("/{warehouse_id}/dock-grid", response_model=DockGridResponse)
async def dock_grid(
    warehouse_id: uuid.UUID,
    date: Optional[datetime] = Query(None),
    db: AsyncSession = Depends(get_db),
):
    return await build_dock_grid(db, warehouse_id, grid_date=date)
