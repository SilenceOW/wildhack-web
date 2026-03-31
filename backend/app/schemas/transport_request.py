import uuid
from datetime import datetime
from typing import Optional

from pydantic import BaseModel

from app.models.transport_request import RequestStatus


class TransportRequestOut(BaseModel):
    id: uuid.UUID
    warehouse_id: uuid.UUID
    dock_id: Optional[uuid.UUID]
    time_slot_start: datetime
    time_slot_end: datetime
    vehicle_count: int
    status: str
    author: str
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class TransportRequestCreate(BaseModel):
    warehouse_id: uuid.UUID
    dock_id: Optional[uuid.UUID] = None
    time_slot_start: datetime
    time_slot_end: datetime
    vehicle_count: int


class TransportRequestUpdate(BaseModel):
    dock_id: Optional[uuid.UUID] = None
    vehicle_count: Optional[int] = None
    status: Optional[RequestStatus] = None
