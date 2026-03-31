from __future__ import annotations

import enum
import uuid
from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import Enum, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, UUIDMixin

if TYPE_CHECKING:
    from app.models.warehouse import Warehouse


class DockSlotStatus(str, enum.Enum):
    free = "free"
    reserved = "reserved"
    occupied = "occupied"


class Dock(UUIDMixin, Base):
    __tablename__ = "docks"

    warehouse_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("warehouses.id"))
    name: Mapped[str] = mapped_column(String(100))
    is_active: Mapped[bool] = mapped_column(default=True)

    warehouse: Mapped[Warehouse] = relationship(back_populates="docks")
    schedules: Mapped[list[DockSchedule]] = relationship(back_populates="dock")


class DockSchedule(UUIDMixin, Base):
    __tablename__ = "dock_schedules"

    dock_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("docks.id"))
    time_slot_start: Mapped[datetime]
    time_slot_end: Mapped[datetime]
    status: Mapped[DockSlotStatus] = mapped_column(
        Enum(DockSlotStatus), default=DockSlotStatus.free
    )

    dock: Mapped[Dock] = relationship(back_populates="schedules")
