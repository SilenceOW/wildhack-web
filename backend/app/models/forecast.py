from datetime import datetime

from sqlalchemy import ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base, TimestampMixin, UUIDMixin


class Forecast(UUIDMixin, TimestampMixin, Base):
    __tablename__ = "forecasts"

    route_id: Mapped[int] = mapped_column(ForeignKey("routes.id"))
    timestamp: Mapped[datetime]
    predicted_volume: Mapped[float]
    model_version: Mapped[str] = mapped_column(String(100), default="v1")
