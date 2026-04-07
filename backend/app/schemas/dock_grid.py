# backend/app/schemas/dock_grid.py
import uuid
from typing import Literal, Optional

from pydantic import BaseModel


CellState = Literal["free", "occupied", "planned", "recommended"]


class GridCell(BaseModel):
    hour: int  # 12..19
    state: CellState
    request_id: Optional[uuid.UUID] = None


class GridDock(BaseModel):
    id: uuid.UUID
    name: str
    cells: list[GridCell]


class DockGridInfo(BaseModel):
    busy_docks: int
    total_docks: int
    deficit: int
    pending_count: int


class DockGridResponse(BaseModel):
    warehouse: dict  # {"id": uuid, "name": str}
    info: DockGridInfo
    docks: list[GridDock]
