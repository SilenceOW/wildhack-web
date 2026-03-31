from __future__ import annotations

import enum
import uuid
from datetime import datetime
from typing import Optional

from sqlalchemy import Enum, ForeignKey, func
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base, UUIDMixin


class RequestStatus(str, enum.Enum):
    auto_created = "auto_created"
    confirmed = "confirmed"
    rejected = "rejected"
    completed = "completed"


class RequestAuthor(str, enum.Enum):
    system = "system"
    manual = "manual"


class TransportRequest(UUIDMixin, Base):
    __tablename__ = "transport_requests"

    warehouse_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("warehouses.id"))
    dock_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        ForeignKey("docks.id"), nullable=True
    )
    time_slot_start: Mapped[datetime]
    time_slot_end: Mapped[datetime]
    vehicle_count: Mapped[int]
    status: Mapped[RequestStatus] = mapped_column(
        Enum(RequestStatus), default=RequestStatus.auto_created
    )
    author: Mapped[RequestAuthor] = mapped_column(
        Enum(RequestAuthor), default=RequestAuthor.system
    )
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        server_default=func.now(), onupdate=func.now()
    )
