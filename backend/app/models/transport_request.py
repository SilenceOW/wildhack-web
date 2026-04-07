from __future__ import annotations

import enum
import uuid
from datetime import datetime
from typing import TYPE_CHECKING, Optional

from sqlalchemy import BigInteger, Enum, ForeignKey, Identity, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, UUIDMixin

if TYPE_CHECKING:
    from app.models.transport_request_event import TransportRequestEvent


class ExecutionStatus(str, enum.Enum):
    pending = "pending"
    scheduled = "scheduled"
    in_progress = "in_progress"
    completing = "completing"
    completed = "completed"


class ConfirmationStatus(str, enum.Enum):
    pending = "pending"
    confirmed = "confirmed"
    rejected = "rejected"


class RequestSource(str, enum.Enum):
    auto = "auto"
    auto_edited = "auto_edited"
    manual = "manual"


class TransportRequest(UUIDMixin, Base):
    __tablename__ = "transport_requests"

    number: Mapped[int] = mapped_column(
        BigInteger, Identity(start=1000), unique=True
    )
    warehouse_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("warehouses.id"))
    dock_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        ForeignKey("docks.id"), nullable=True
    )
    time_slot_start: Mapped[datetime]
    time_slot_end: Mapped[datetime]
    vehicle_count: Mapped[int]

    execution_status: Mapped[ExecutionStatus] = mapped_column(
        Enum(ExecutionStatus, name="execution_status"),
        default=ExecutionStatus.pending,
    )
    confirmation_status: Mapped[ConfirmationStatus] = mapped_column(
        Enum(ConfirmationStatus, name="confirmation_status"),
        default=ConfirmationStatus.pending,
    )
    source: Mapped[RequestSource] = mapped_column(
        Enum(RequestSource, name="request_source"),
        default=RequestSource.manual,
    )

    recommended_vehicles: Mapped[Optional[int]] = mapped_column(nullable=True)
    recommended_dock_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        ForeignKey("docks.id"), nullable=True
    )
    recommended_slot_start: Mapped[Optional[datetime]] = mapped_column(nullable=True)
    recommendation_reason: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    created_at: Mapped[datetime] = mapped_column(server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        server_default=func.now(), onupdate=func.now()
    )

    events: Mapped[list[TransportRequestEvent]] = relationship(
        back_populates="request",
        order_by="TransportRequestEvent.created_at",
        cascade="all, delete-orphan",
    )
