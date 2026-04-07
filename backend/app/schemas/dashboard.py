# backend/app/schemas/dashboard.py
import uuid
from datetime import datetime
from typing import Literal, Optional

from pydantic import BaseModel


Priority = Literal["high", "medium", "low"]


class WarehouseRow(BaseModel):
    id: uuid.UUID
    name: str
    priority: Priority
    predicted_volume: float
    required_vehicles: int
    ordered_vehicles: int
    deficit: int
    risk_slot_start: Optional[datetime] = None


class DashboardInfo(BaseModel):
    warehouses_count: int
    total_required_vehicles: int
    pending_confirmation_count: int


class DashboardOverview(BaseModel):
    info: DashboardInfo
    warehouses: list[WarehouseRow]
