from __future__ import annotations

import enum
import uuid
from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import Enum, ForeignKey, func
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, UUIDMixin

if TYPE_CHECKING:
    from app.models.transport_request import TransportRequest


class EventType(str, enum.Enum):
    created = "created"
    recommended = "recommended"
    field_changed = "field_changed"
    comment_added = "comment_added"
    confirmed = "confirmed"
    rejected = "rejected"
    scheduled = "scheduled"
    started = "started"
    completed = "completed"


class EventActor(str, enum.Enum):
    system = "system"
    dispatcher = "dispatcher"


class TransportRequestEvent(UUIDMixin, Base):
    __tablename__ = "transport_request_events"

    request_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("transport_requests.id", ondelete="CASCADE")
    )
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())
    event_type: Mapped[EventType] = mapped_column(Enum(EventType, name="event_type"))
    actor: Mapped[EventActor] = mapped_column(Enum(EventActor, name="event_actor"))
    payload: Mapped[dict] = mapped_column(JSONB, default=dict)

    request: Mapped[TransportRequest] = relationship(back_populates="events")
