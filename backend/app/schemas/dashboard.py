import uuid

from pydantic import BaseModel


class WarehouseSummary(BaseModel):
    warehouse_id: uuid.UUID
    warehouse_name: str
    capacity: int
    current_load: int
    load_percent: float
    predicted_vehicles_needed: int
    confirmed_vehicles: int
    deficit: int
    is_overflow_risk: bool
    is_deficit_alert: bool


class DashboardOverview(BaseModel):
    warehouses: list[WarehouseSummary]
    total_warehouses: int
    alerts_count: int


class DeviationItem(BaseModel):
    warehouse_id: uuid.UUID
    warehouse_name: str
    route_id: int
    timestamp: str
    predicted_volume: float
    actual_volume: float
    deviation_percent: float


class DeviationsResponse(BaseModel):
    items: list[DeviationItem]
