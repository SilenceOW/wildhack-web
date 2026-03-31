import pytest

pytestmark = pytest.mark.asyncio


async def test_health(client):
    resp = await client.get("/api/health")
    assert resp.status_code == 200
    assert resp.json()["status"] == "ok"


async def test_config(client):
    resp = await client.get("/api/config")
    assert resp.status_code == 200
    data = resp.json()
    assert "truck_capacity" in data
    assert "forecast_interval_minutes" in data


async def test_list_warehouses(client):
    resp = await client.get("/api/warehouses")
    assert resp.status_code == 200
    assert isinstance(resp.json(), list)


async def test_list_transport_requests(client):
    resp = await client.get("/api/transport-requests")
    assert resp.status_code == 200
    assert isinstance(resp.json(), list)
