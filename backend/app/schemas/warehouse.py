import uuid
from datetime import datetime

from pydantic import BaseModel


class WarehouseOut(BaseModel):
    id: uuid.UUID
    name: str
    capacity: int
    current_load: int
    created_at: datetime

    model_config = {"from_attributes": True}


class WarehouseDetail(WarehouseOut):
    dock_count: int
    active_requests: int
    load_percent: float
    predicted_vehicles: int
    confirmed_vehicles: int
    deficit: int
