# backend/app/schemas/transport_request.py
import uuid
from datetime import datetime
from typing import Optional

from pydantic import BaseModel

from app.models.transport_request import (
    ConfirmationStatus,
    ExecutionStatus,
    RequestSource,
)
from app.schemas.transport_request_event import TransportRequestEventOut


class WarehouseRef(BaseModel):
    id: uuid.UUID
    name: str

    model_config = {"from_attributes": True}


class DockRef(BaseModel):
    id: uuid.UUID
    name: str

    model_config = {"from_attributes": True}


class TransportRequestRow(BaseModel):
    """Row для таблицы /requests."""
    id: uuid.UUID
    number: int
    warehouse: WarehouseRef
    dock: Optional[DockRef] = None
    time_slot_start: datetime
    time_slot_end: datetime
    recommended_vehicles: Optional[int] = None
    vehicle_count: int
    execution_status: ExecutionStatus
    confirmation_status: ConfirmationStatus
    source: RequestSource
    created_at: datetime

    model_config = {"from_attributes": True}


class TransportRequestDetail(BaseModel):
    """Полные данные для overlay карточки."""
    id: uuid.UUID
    number: int
    warehouse: WarehouseRef
    dock: Optional[DockRef] = None
    time_slot_start: datetime
    time_slot_end: datetime
    vehicle_count: int
    recommended_vehicles: Optional[int] = None
    recommended_dock: Optional[DockRef] = None
    recommended_slot_start: Optional[datetime] = None
    recommendation_reason: Optional[str] = None
    execution_status: ExecutionStatus
    confirmation_status: ConfirmationStatus
    source: RequestSource
    created_at: datetime
    events: list[TransportRequestEventOut]

    model_config = {"from_attributes": True}


class TransportRequestCreate(BaseModel):
    warehouse_id: uuid.UUID
    dock_id: Optional[uuid.UUID] = None
    time_slot_start: Optional[datetime] = None
    time_slot_end: Optional[datetime] = None
    vehicle_count: Optional[int] = None  # default = max(deficit, 1)


class TransportRequestFieldsPatch(BaseModel):
    vehicle_count: Optional[int] = None
    dock_id: Optional[uuid.UUID] = None
    time_slot_start: Optional[datetime] = None
    time_slot_end: Optional[datetime] = None
