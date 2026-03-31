import uuid

from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models import Forecast, Route
from app.schemas.forecast import ForecastOut

router = APIRouter(prefix="/api/forecasts", tags=["forecasts"])


@router.get("/{warehouse_id}", response_model=list[ForecastOut])
async def get_forecasts_by_warehouse(
    warehouse_id: uuid.UUID,
    limit: int = Query(200, le=1000),
    db: AsyncSession = Depends(get_db),
):
    route_ids_q = select(Route.id).where(Route.warehouse_id == warehouse_id)
    result = await db.execute(
        select(Forecast)
        .where(Forecast.route_id.in_(route_ids_q))
        .order_by(Forecast.timestamp.desc())
        .limit(limit)
    )
    return result.scalars().all()
