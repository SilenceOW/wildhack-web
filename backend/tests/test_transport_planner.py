import uuid
from datetime import datetime, timedelta

from app.services.transport_planner import calculate_vehicle_count, build_requests


def test_calculate_vehicle_count_exact_fit():
    assert calculate_vehicle_count(100.0, 50) == 2


def test_calculate_vehicle_count_rounds_up():
    assert calculate_vehicle_count(101.0, 50) == 3


def test_calculate_vehicle_count_zero():
    assert calculate_vehicle_count(0.0, 50) == 0


def test_calculate_vehicle_count_small():
    assert calculate_vehicle_count(1.0, 50) == 1


def test_build_requests_aggregates_by_warehouse():
    wh_id = uuid.uuid4()
    now = datetime(2025, 5, 30, 12, 0, 0)
    forecasts = [
        {"warehouse_id": wh_id, "route_id": 1, "timestamp": now, "predicted_volume": 60.0},
        {"warehouse_id": wh_id, "route_id": 2, "timestamp": now, "predicted_volume": 40.0},
    ]
    requests = build_requests(forecasts, truck_capacity=50, slot_hours=2)
    assert len(requests) == 1
    assert requests[0]["warehouse_id"] == wh_id
    assert requests[0]["vehicle_count"] == 2


def test_build_requests_separate_time_slots():
    wh_id = uuid.uuid4()
    t1 = datetime(2025, 5, 30, 12, 0, 0)
    t2 = datetime(2025, 5, 30, 14, 0, 0)
    forecasts = [
        {"warehouse_id": wh_id, "route_id": 1, "timestamp": t1, "predicted_volume": 80.0},
        {"warehouse_id": wh_id, "route_id": 1, "timestamp": t2, "predicted_volume": 30.0},
    ]
    requests = build_requests(forecasts, truck_capacity=50, slot_hours=2)
    assert len(requests) == 2


def test_build_requests_skips_zero_volume():
    wh_id = uuid.uuid4()
    now = datetime(2025, 5, 30, 12, 0, 0)
    forecasts = [
        {"warehouse_id": wh_id, "route_id": 1, "timestamp": now, "predicted_volume": 0.0},
    ]
    requests = build_requests(forecasts, truck_capacity=50, slot_hours=2)
    assert len(requests) == 0
