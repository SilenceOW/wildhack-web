import uuid
from datetime import datetime

from pydantic import BaseModel


class ForecastOut(BaseModel):
    id: uuid.UUID
    route_id: int
    timestamp: datetime
    predicted_volume: float
    model_version: str
    created_at: datetime

    model_config = {"from_attributes": True}
