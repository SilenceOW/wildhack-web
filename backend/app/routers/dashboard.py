# backend/app/routers/dashboard.py
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.schemas.dashboard import DashboardInfo, DashboardOverview, WarehouseRow
from app.services.dashboard_query import build_dashboard_rows

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])


@router.get("/overview", response_model=DashboardOverview)
async def overview(db: AsyncSession = Depends(get_db)):
    rows, info = await build_dashboard_rows(db)
    return DashboardOverview(
        info=DashboardInfo(**info),
        warehouses=[WarehouseRow(**r) for r in rows],
    )
