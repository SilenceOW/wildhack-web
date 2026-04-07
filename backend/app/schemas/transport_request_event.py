# backend/app/schemas/transport_request_event.py
import uuid
from datetime import datetime

from pydantic import BaseModel

from app.models.transport_request_event import EventActor, EventType


class TransportRequestEventOut(BaseModel):
    id: uuid.UUID
    created_at: datetime
    event_type: EventType
    actor: EventActor
    payload: dict

    model_config = {"from_attributes": True}
