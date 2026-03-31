import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routers import dashboard, forecasts, transport_requests, warehouses
from app.routers import system
from app.scheduler import start_scheduler, stop_scheduler
from app.services.forecast_service import load_model

logging.basicConfig(level=logging.INFO)


@asynccontextmanager
async def lifespan(app: FastAPI):
    load_model()
    start_scheduler()
    yield
    stop_scheduler()


app = FastAPI(title="WildHack Transport Planner", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(warehouses.router)
app.include_router(transport_requests.router)
app.include_router(dashboard.router)
app.include_router(forecasts.router)
app.include_router(system.router)


@app.get("/api/health")
async def health():
    return {"status": "ok"}
