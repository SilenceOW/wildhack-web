import uuid
from pydantic import BaseModel


class DockOut(BaseModel):
    id: uuid.UUID
    warehouse_id: uuid.UUID
    name: str
    is_active: bool

    model_config = {"from_attributes": True}
