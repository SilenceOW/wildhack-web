# backend/app/services/dock_grid.py
import uuid
from datetime import datetime, time, timedelta
from typing import Optional

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import (
    ConfirmationStatus,
    Dock,
    RequestSource,
    TransportRequest,
    Warehouse,
)

GRID_HOURS = list(range(12, 20))  # 12..19 включительно — 8 колонок
COMPLETING_LOOKBACK = timedelta(hours=2)


async def build_dock_grid(
    session: AsyncSession,
    warehouse_id: uuid.UUID,
    grid_date: Optional[datetime] = None,
) -> dict:
    wh = await session.get(Warehouse, warehouse_id)
    if wh is None:
        from fastapi import HTTPException
        raise HTTPException(404, "Warehouse not found")

    target_date = (grid_date or datetime.utcnow()).date()
    day_start = datetime.combine(target_date, time(GRID_HOURS[0], 0))
    day_end = datetime.combine(target_date, time(GRID_HOURS[-1] + 1, 0))

    docks = (await session.execute(
        select(Dock).where(Dock.warehouse_id == warehouse_id).order_by(Dock.name)
    )).scalars().all()

    requests = (await session.execute(
        select(TransportRequest).where(
            TransportRequest.warehouse_id == warehouse_id,
            TransportRequest.time_slot_start < day_end,
            TransportRequest.time_slot_end > day_start,
        )
    )).scalars().all()

    # Группируем заявки по dock_id
    by_dock: dict[uuid.UUID, list[TransportRequest]] = {}
    for req in requests:
        if req.dock_id is None:
            continue
        by_dock.setdefault(req.dock_id, []).append(req)

    # И отдельно — рекомендации по recommended_dock_id
    rec_by_dock: dict[uuid.UUID, list[TransportRequest]] = {}
    for req in requests:
        if req.recommended_dock_id and req.recommended_slot_start:
            rec_by_dock.setdefault(req.recommended_dock_id, []).append(req)

    grid_docks = []
    busy_count_now = 0
    now = datetime.utcnow()

    for dock in docks:
        cells = []
        is_busy_now = False
        for hour in GRID_HOURS:
            slot_dt = datetime.combine(target_date, time(hour, 0))
            cell_state = "free"
            cell_request_id: Optional[uuid.UUID] = None

            # Покрывают ли заявки этот час?
            for req in by_dock.get(dock.id, []):
                if req.time_slot_start <= slot_dt < req.time_slot_end:
                    if req.confirmation_status == ConfirmationStatus.confirmed:
                        cell_state = "occupied"
                        cell_request_id = req.id
                    elif (
                        req.confirmation_status == ConfirmationStatus.pending
                        and req.source in (RequestSource.auto, RequestSource.auto_edited)
                    ):
                        if cell_state == "free":  # confirmed побеждает
                            cell_state = "planned"
                            cell_request_id = req.id
                    break

            # Рекомендация перекрывает только free
            if cell_state == "free":
                for req in rec_by_dock.get(dock.id, []):
                    if req.recommended_slot_start and \
                       req.recommended_slot_start <= slot_dt < req.recommended_slot_start + (req.time_slot_end - req.time_slot_start):
                        cell_state = "recommended"
                        cell_request_id = req.id
                        break

            cells.append({
                "hour": hour,
                "state": cell_state,
                "request_id": str(cell_request_id) if cell_request_id else None,
            })

            if cell_state == "occupied" and slot_dt <= now < slot_dt + timedelta(hours=1):
                is_busy_now = True

        if is_busy_now:
            busy_count_now += 1
        grid_docks.append({"id": str(dock.id), "name": dock.name, "cells": cells})

    # Дефицит — берём из dashboard_query (тот же расчёт)
    from app.services.dashboard_query import build_dashboard_rows
    rows, _ = await build_dashboard_rows(session)
    wh_row = next((r for r in rows if r["id"] == warehouse_id), None)
    deficit = wh_row["deficit"] if wh_row else 0

    pending_count = sum(
        1 for r in requests if r.confirmation_status == ConfirmationStatus.pending
    )

    return {
        "warehouse": {"id": str(wh.id), "name": wh.name},
        "info": {
            "busy_docks": busy_count_now,
            "total_docks": len(docks),
            "deficit": deficit,
            "pending_count": pending_count,
        },
        "docks": grid_docks,
    }
