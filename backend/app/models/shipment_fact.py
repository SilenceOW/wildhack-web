from datetime import datetime

from sqlalchemy import ForeignKey
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base, TimestampMixin, UUIDMixin


class ShipmentFact(UUIDMixin, TimestampMixin, Base):
    __tablename__ = "shipment_facts"

    route_id: Mapped[int] = mapped_column(ForeignKey("routes.id"))
    timestamp: Mapped[datetime]
    actual_volume: Mapped[float]
