from __future__ import annotations

from typing import TYPE_CHECKING

from sqlalchemy import String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, TimestampMixin, UUIDMixin

if TYPE_CHECKING:
    from app.models.dock import Dock
    from app.models.route import Route


class Warehouse(UUIDMixin, TimestampMixin, Base):
    __tablename__ = "warehouses"

    name: Mapped[str] = mapped_column(String(255))
    capacity: Mapped[int] = mapped_column(default=0)
    current_load: Mapped[int] = mapped_column(default=0)

    docks: Mapped[list[Dock]] = relationship(back_populates="warehouse")
    routes: Mapped[list[Route]] = relationship(back_populates="warehouse")
