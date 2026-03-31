import uuid
from datetime import datetime

from pydantic import BaseModel


class DockScheduleOut(BaseModel):
    id: uuid.UUID
    time_slot_start: datetime
    time_slot_end: datetime
    status: str

    model_config = {"from_attributes": True}


class DockOut(BaseModel):
    id: uuid.UUID
    name: str
    is_active: bool
    schedules: list[DockScheduleOut] = []

    model_config = {"from_attributes": True}
