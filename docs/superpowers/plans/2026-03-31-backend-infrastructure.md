# WildHack Backend & Infrastructure Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the backend API and infrastructure for the transport auto-dispatch system — from Docker Compose to working API endpoints with ML integration and scheduling.

**Architecture:** FastAPI monolith with APScheduler for periodic forecast→transport planning cycle. PostgreSQL for storage. Docker Compose for orchestration. Frontend is a separate plan (pending Agaverd's design).

**Tech Stack:** Python 3.12, FastAPI, SQLAlchemy 2.0 (async), Alembic, APScheduler, PostgreSQL 16, Docker Compose

---

## File Map

```
WildHack/
├── docker-compose.yml              — PostgreSQL + backend services
├── Makefile                         — convenience commands
├── .env                             — environment variables (gitignored)
├── .env.example                     — template for .env
├── .gitignore
├── backend/
│   ├── Dockerfile
│   ├── requirements.txt
│   ├── alembic.ini
│   ├── alembic/
│   │   ├── env.py
│   │   └── versions/
│   │       └── 001_initial.py
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py                  — FastAPI app, lifespan, router includes
│   │   ├── config.py                — pydantic-settings config
│   │   ├── database.py              — async engine, session factory
│   │   ├── models/
│   │   │   ├── __init__.py          — re-exports Base and all models
│   │   │   ├── base.py              — DeclarativeBase
│   │   │   ├── warehouse.py
│   │   │   ├── dock.py
│   │   │   ├── route.py
│   │   │   ├── forecast.py
│   │   │   ├── transport_request.py
│   │   │   └── shipment_fact.py
│   │   ├── schemas/
│   │   │   ├── __init__.py
│   │   │   ├── warehouse.py
│   │   │   ├── dock.py
│   │   │   ├── transport_request.py
│   │   │   ├── forecast.py
│   │   │   └── dashboard.py
│   │   ├── routers/
│   │   │   ├── __init__.py
│   │   │   ├── warehouses.py
│   │   │   ├── transport_requests.py
│   │   │   ├── forecasts.py
│   │   │   ├── dashboard.py
│   │   │   └── system.py
│   │   ├── services/
│   │   │   ├── __init__.py
│   │   │   ├── forecast_service.py
│   │   │   └── transport_planner.py
│   │   └── scheduler.py
│   ├── scripts/
│   │   └── seed.py                  — load warehouses/routes from dataset
│   ├── ml/
│   │   └── .gitkeep                 — placeholder for model.pkl from ML team
│   └── tests/
│       ├── conftest.py              — fixtures: async DB session, test client
│       ├── test_transport_planner.py
│       └── test_api.py
```

---

### Task 1: Git Init + Project Scaffolding

**Files:**
- Create: `.gitignore`, `.env.example`, `docker-compose.yml`, `Makefile`, `backend/Dockerfile`, `backend/requirements.txt`

- [ ] **Step 1: Initialize git repo**

```bash
cd /Users/miptcapybara/Documents/PROJECTS/ХАКАТОНЫ/WildHack
git init
```

- [ ] **Step 2: Create .gitignore**

Create `.gitignore`:

```gitignore
__pycache__/
*.pyc
.env
*.egg-info/
.venv/
node_modules/
dist/
.DS_Store
backend/ml/model.pkl
backend/ml/model.onnx
hack_data/датасеты/
```

- [ ] **Step 3: Create .env.example and .env**

Create `.env.example`:

```env
POSTGRES_USER=wildhack
POSTGRES_PASSWORD=wildhack
POSTGRES_DB=wildhack
DATABASE_URL=postgresql+asyncpg://wildhack:wildhack@db:5432/wildhack
TRUCK_CAPACITY=50
FORECAST_INTERVAL_MINUTES=30
PLANNING_HORIZON_HOURS=2
OVERFLOW_THRESHOLD_PERCENT=85
DEFICIT_ALERT_THRESHOLD=3
```

Copy to `.env`:

```bash
cp .env.example .env
```

- [ ] **Step 4: Create docker-compose.yml**

Create `docker-compose.yml`:

```yaml
services:
  db:
    image: postgres:16-alpine
    env_file: .env
    ports:
      - "5432:5432"
    volumes:
      - pgdata:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U wildhack"]
      interval: 5s
      timeout: 3s
      retries: 5

  backend:
    build: ./backend
    env_file: .env
    ports:
      - "8000:8000"
    volumes:
      - ./backend:/app
    depends_on:
      db:
        condition: service_healthy
    command: uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload

volumes:
  pgdata:
```

- [ ] **Step 5: Create backend/Dockerfile**

Create `backend/Dockerfile`:

```dockerfile
FROM python:3.12-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
```

- [ ] **Step 6: Create backend/requirements.txt**

Create `backend/requirements.txt`:

```
fastapi==0.115.6
uvicorn[standard]==0.34.0
sqlalchemy[asyncio]==2.0.36
asyncpg==0.30.0
alembic==1.14.1
pydantic-settings==2.7.1
apscheduler==3.10.4
pandas==2.2.3
pyarrow==18.1.0
numpy==2.2.1
```

- [ ] **Step 7: Create Makefile**

Create `Makefile`:

```makefile
.PHONY: up down build logs migrate seed test shell

up:
	docker compose up -d

down:
	docker compose down

build:
	docker compose build

logs:
	docker compose logs -f backend

migrate:
	docker compose exec backend alembic upgrade head

seed:
	docker compose exec backend python -m scripts.seed

test:
	docker compose exec backend pytest tests/ -v

shell:
	docker compose exec backend bash
```

- [ ] **Step 8: Create directory structure + placeholder files**

```bash
mkdir -p backend/app/models backend/app/schemas backend/app/routers backend/app/services
mkdir -p backend/scripts backend/ml backend/tests backend/alembic/versions
touch backend/app/__init__.py backend/app/models/__init__.py backend/app/schemas/__init__.py
touch backend/app/routers/__init__.py backend/app/services/__init__.py
touch backend/ml/.gitkeep
```

- [ ] **Step 9: Commit**

```bash
git add .gitignore .env.example docker-compose.yml Makefile backend/Dockerfile backend/requirements.txt backend/app/ backend/scripts/ backend/ml/.gitkeep backend/tests/
git commit -m "chore: project scaffolding — Docker Compose, Makefile, directory structure"
```

---

### Task 2: FastAPI App + Config + Database Connection

**Files:**
- Create: `backend/app/config.py`, `backend/app/database.py`, `backend/app/main.py`

- [ ] **Step 1: Create config.py**

Create `backend/app/config.py`:

```python
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    database_url: str = "postgresql+asyncpg://wildhack:wildhack@db:5432/wildhack"
    truck_capacity: int = 50
    forecast_interval_minutes: int = 30
    planning_horizon_hours: int = 2
    overflow_threshold_percent: int = 85
    deficit_alert_threshold: int = 3

    model_config = {"env_file": ".env"}


settings = Settings()
```

- [ ] **Step 2: Create database.py**

Create `backend/app/database.py`:

```python
from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine

from app.config import settings

engine = create_async_engine(settings.database_url, echo=False)
async_session = async_sessionmaker(engine, expire_on_commit=False)


async def get_db():
    async with async_session() as session:
        yield session
```

- [ ] **Step 3: Create main.py**

Create `backend/app/main.py`:

```python
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware


@asynccontextmanager
async def lifespan(app: FastAPI):
    # startup: scheduler and ML model will be initialized here later
    yield
    # shutdown


app = FastAPI(title="WildHack Transport Planner", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
async def health():
    return {"status": "ok"}
```

- [ ] **Step 4: Verify the stack starts**

```bash
make build && make up
```

Then:

```bash
curl http://localhost:8000/api/health
```

Expected: `{"status":"ok"}`

- [ ] **Step 5: Commit**

```bash
git add backend/app/config.py backend/app/database.py backend/app/main.py
git commit -m "feat: FastAPI app with config, database connection, health endpoint"
```

---

### Task 3: SQLAlchemy Models

**Files:**
- Create: `backend/app/models/base.py`, `backend/app/models/warehouse.py`, `backend/app/models/dock.py`, `backend/app/models/route.py`, `backend/app/models/forecast.py`, `backend/app/models/transport_request.py`, `backend/app/models/shipment_fact.py`
- Modify: `backend/app/models/__init__.py`

- [ ] **Step 1: Create base.py**

Create `backend/app/models/base.py`:

```python
import uuid

from sqlalchemy import func
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


class Base(DeclarativeBase):
    pass


class UUIDMixin:
    id: Mapped[uuid.UUID] = mapped_column(
        primary_key=True, default=uuid.uuid4
    )


class TimestampMixin:
    created_at: Mapped[datetime] = mapped_column(
        server_default=func.now()
    )
```

Exact content for `backend/app/models/base.py`:

```python
import uuid
from datetime import datetime

from sqlalchemy import func
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


class Base(DeclarativeBase):
    pass


class UUIDMixin:
    id: Mapped[uuid.UUID] = mapped_column(
        primary_key=True, default=uuid.uuid4
    )


class TimestampMixin:
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())
```

- [ ] **Step 2: Create warehouse.py**

Create `backend/app/models/warehouse.py`:

```python
from __future__ import annotations

from datetime import datetime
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
```

- [ ] **Step 3: Create dock.py**

Create `backend/app/models/dock.py`:

```python
from __future__ import annotations

import enum
import uuid
from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import Enum, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, TimestampMixin, UUIDMixin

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
```

- [ ] **Step 4: Create route.py**

Create `backend/app/models/route.py`:

```python
from __future__ import annotations

import uuid
from typing import TYPE_CHECKING

from sqlalchemy import ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base

if TYPE_CHECKING:
    from app.models.warehouse import Warehouse


class Route(Base):
    __tablename__ = "routes"

    id: Mapped[int] = mapped_column(primary_key=True)
    warehouse_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("warehouses.id"))
    name: Mapped[str] = mapped_column(String(255), default="")

    warehouse: Mapped[Warehouse] = relationship(back_populates="routes")
```

- [ ] **Step 5: Create forecast.py**

Create `backend/app/models/forecast.py`:

```python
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
```

- [ ] **Step 6: Create transport_request.py**

Create `backend/app/models/transport_request.py`:

```python
from __future__ import annotations

import enum
import uuid
from datetime import datetime
from typing import Optional

from sqlalchemy import Enum, ForeignKey, func
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base, UUIDMixin


class RequestStatus(str, enum.Enum):
    auto_created = "auto_created"
    confirmed = "confirmed"
    rejected = "rejected"
    completed = "completed"


class RequestAuthor(str, enum.Enum):
    system = "system"
    manual = "manual"


class TransportRequest(UUIDMixin, Base):
    __tablename__ = "transport_requests"

    warehouse_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("warehouses.id"))
    dock_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        ForeignKey("docks.id"), nullable=True
    )
    time_slot_start: Mapped[datetime]
    time_slot_end: Mapped[datetime]
    vehicle_count: Mapped[int]
    status: Mapped[RequestStatus] = mapped_column(
        Enum(RequestStatus), default=RequestStatus.auto_created
    )
    author: Mapped[RequestAuthor] = mapped_column(
        Enum(RequestAuthor), default=RequestAuthor.system
    )
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        server_default=func.now(), onupdate=func.now()
    )
```

- [ ] **Step 7: Create shipment_fact.py**

Create `backend/app/models/shipment_fact.py`:

```python
from datetime import datetime

from sqlalchemy import ForeignKey
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base, TimestampMixin, UUIDMixin


class ShipmentFact(UUIDMixin, TimestampMixin, Base):
    __tablename__ = "shipment_facts"

    route_id: Mapped[int] = mapped_column(ForeignKey("routes.id"))
    timestamp: Mapped[datetime]
    actual_volume: Mapped[float]
```

- [ ] **Step 8: Update models/__init__.py**

Create `backend/app/models/__init__.py`:

```python
from app.models.base import Base
from app.models.dock import Dock, DockSchedule, DockSlotStatus
from app.models.forecast import Forecast
from app.models.route import Route
from app.models.shipment_fact import ShipmentFact
from app.models.transport_request import (
    RequestAuthor,
    RequestStatus,
    TransportRequest,
)
from app.models.warehouse import Warehouse

__all__ = [
    "Base",
    "Warehouse",
    "Dock",
    "DockSchedule",
    "DockSlotStatus",
    "Route",
    "Forecast",
    "TransportRequest",
    "RequestStatus",
    "RequestAuthor",
    "ShipmentFact",
]
```

- [ ] **Step 9: Commit**

```bash
git add backend/app/models/
git commit -m "feat: SQLAlchemy models — warehouses, docks, routes, forecasts, transport_requests, shipment_facts"
```

---

### Task 4: Alembic Setup + Initial Migration

**Files:**
- Create: `backend/alembic.ini`, `backend/alembic/env.py`, `backend/alembic/script.py.mako`

- [ ] **Step 1: Create alembic.ini**

Create `backend/alembic.ini`:

```ini
[alembic]
script_location = alembic

[loggers]
keys = root

[handlers]
keys = console

[formatters]
keys = generic

[logger_root]
level = WARN
handlers = console

[handler_console]
class = StreamHandler
args = (sys.stderr,)
level = NOTSET
formatter = generic

[formatter_generic]
format = %(levelname)-5.5s [%(name)s] %(message)s
```

- [ ] **Step 2: Create alembic/env.py**

Create `backend/alembic/env.py`:

```python
import asyncio
from logging.config import fileConfig

from alembic import context
from sqlalchemy.ext.asyncio import create_async_engine

from app.config import settings
from app.models import Base

config = context.config
if config.config_file_name is not None:
    fileConfig(config.config_file_name)

target_metadata = Base.metadata


def run_migrations_offline():
    context.configure(
        url=settings.database_url,
        target_metadata=target_metadata,
        literal_binds=True,
    )
    with context.begin_transaction():
        context.run_migrations()


def do_run_migrations(connection):
    context.configure(connection=connection, target_metadata=target_metadata)
    with context.begin_transaction():
        context.run_migrations()


async def run_migrations_online():
    engine = create_async_engine(settings.database_url)
    async with engine.connect() as connection:
        await connection.run_sync(do_run_migrations)
    await engine.dispose()


if context.is_offline_mode():
    run_migrations_offline()
else:
    asyncio.run(run_migrations_online())
```

- [ ] **Step 3: Create alembic/script.py.mako**

Create `backend/alembic/script.py.mako`:

```mako
"""${message}

Revision ID: ${up_revision}
Revises: ${down_revision | comma,n}
Create Date: ${create_date}
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
${imports if imports else ""}

revision: str = ${repr(up_revision)}
down_revision: Union[str, None] = ${repr(down_revision)}
branch_labels: Union[str, Sequence[str], None] = ${repr(branch_labels)}
depends_on: Union[str, Sequence[str], None] = ${repr(depends_on)}


def upgrade() -> None:
    ${upgrades if upgrades else "pass"}


def downgrade() -> None:
    ${downgrades if downgrades else "pass"}
```

- [ ] **Step 4: Generate initial migration**

```bash
make up
docker compose exec backend alembic revision --autogenerate -m "initial schema"
```

- [ ] **Step 5: Run migration**

```bash
make migrate
```

Verify tables exist:

```bash
docker compose exec db psql -U wildhack -c "\dt"
```

Expected: tables `warehouses`, `docks`, `dock_schedules`, `routes`, `forecasts`, `transport_requests`, `shipment_facts`, `alembic_version`.

- [ ] **Step 6: Commit**

```bash
git add backend/alembic.ini backend/alembic/
git commit -m "feat: Alembic setup with initial migration"
```

---

### Task 5: Seed Script — Load Warehouses & Routes from Dataset

**Files:**
- Create: `backend/scripts/__init__.py`, `backend/scripts/seed.py`

- [ ] **Step 1: Create seed script**

Create `backend/scripts/__init__.py` (empty file).

Create `backend/scripts/seed.py`:

```python
import asyncio
import uuid

import pandas as pd
from sqlalchemy import select
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker

from app.config import settings
from app.models import Base, Warehouse, Dock, Route


DATASET_PATH = "/app/hack_data/датасеты/train_team_track.parquet"
DOCKS_PER_WAREHOUSE = 4


async def seed():
    engine = create_async_engine(settings.database_url)
    session_factory = async_sessionmaker(engine, expire_on_commit=False)

    async with session_factory() as session:
        # Check if already seeded
        result = await session.execute(select(Warehouse).limit(1))
        if result.scalar_one_or_none():
            print("Database already seeded, skipping.")
            return

        df = pd.read_parquet(DATASET_PATH)

        # Create warehouses from unique office_from_id
        office_ids = sorted(df["office_from_id"].unique())
        warehouse_map: dict[int, uuid.UUID] = {}

        for office_id in office_ids:
            wh = Warehouse(
                name=f"Склад {office_id}",
                capacity=10000,
                current_load=0,
            )
            session.add(wh)
            await session.flush()
            warehouse_map[office_id] = wh.id

            # Create docks for each warehouse
            for i in range(1, DOCKS_PER_WAREHOUSE + 1):
                dock = Dock(
                    warehouse_id=wh.id,
                    name=f"Док {i}",
                    is_active=True,
                )
                session.add(dock)

        # Create routes
        route_warehouse = (
            df[["route_id", "office_from_id"]]
            .drop_duplicates()
            .sort_values("route_id")
        )
        for _, row in route_warehouse.iterrows():
            route = Route(
                id=int(row["route_id"]),
                warehouse_id=warehouse_map[int(row["office_from_id"])],
                name=f"Маршрут {int(row['route_id'])}",
            )
            session.add(route)

        await session.commit()
        print(
            f"Seeded {len(office_ids)} warehouses, "
            f"{len(office_ids) * DOCKS_PER_WAREHOUSE} docks, "
            f"{len(route_warehouse)} routes."
        )

    await engine.dispose()


if __name__ == "__main__":
    asyncio.run(seed())
```

- [ ] **Step 2: Mount hack_data in docker-compose.yml**

Add volume to `backend` service in `docker-compose.yml`:

```yaml
    volumes:
      - ./backend:/app
      - ./hack_data:/app/hack_data
```

- [ ] **Step 3: Run seed**

```bash
docker compose build backend
make up
make migrate
make seed
```

Expected output: `Seeded 53 warehouses, 212 docks, 1000 routes.`

- [ ] **Step 4: Verify**

```bash
docker compose exec db psql -U wildhack -c "SELECT count(*) FROM warehouses;"
docker compose exec db psql -U wildhack -c "SELECT count(*) FROM routes;"
```

Expected: 53, 1000.

- [ ] **Step 5: Commit**

```bash
git add backend/scripts/ docker-compose.yml
git commit -m "feat: seed script — load 53 warehouses and 1000 routes from dataset"
```

---

### Task 6: Pydantic Schemas

**Files:**
- Create: `backend/app/schemas/warehouse.py`, `backend/app/schemas/dock.py`, `backend/app/schemas/transport_request.py`, `backend/app/schemas/forecast.py`, `backend/app/schemas/dashboard.py`
- Modify: `backend/app/schemas/__init__.py`

- [ ] **Step 1: Create warehouse schemas**

Create `backend/app/schemas/warehouse.py`:

```python
import uuid
from datetime import datetime

from pydantic import BaseModel


class WarehouseOut(BaseModel):
    id: uuid.UUID
    name: str
    capacity: int
    current_load: int
    created_at: datetime

    model_config = {"from_attributes": True}


class WarehouseDetail(WarehouseOut):
    dock_count: int
    active_requests: int
    load_percent: float
```

- [ ] **Step 2: Create dock schemas**

Create `backend/app/schemas/dock.py`:

```python
import uuid
from datetime import datetime

from pydantic import BaseModel


class DockScheduleOut(BaseModel):
    id: uuid.UUID
    time_slot_start: datetime
    time_slot_end: datetime
    status: str

    model_config = {"from_attributes": True}


class DockOut(BaseModel):
    id: uuid.UUID
    name: str
    is_active: bool
    schedules: list[DockScheduleOut] = []

    model_config = {"from_attributes": True}
```

- [ ] **Step 3: Create transport_request schemas**

Create `backend/app/schemas/transport_request.py`:

```python
import uuid
from datetime import datetime
from typing import Optional

from pydantic import BaseModel


class TransportRequestOut(BaseModel):
    id: uuid.UUID
    warehouse_id: uuid.UUID
    dock_id: Optional[uuid.UUID]
    time_slot_start: datetime
    time_slot_end: datetime
    vehicle_count: int
    status: str
    author: str
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class TransportRequestCreate(BaseModel):
    warehouse_id: uuid.UUID
    dock_id: Optional[uuid.UUID] = None
    time_slot_start: datetime
    time_slot_end: datetime
    vehicle_count: int


class TransportRequestUpdate(BaseModel):
    dock_id: Optional[uuid.UUID] = None
    vehicle_count: Optional[int] = None
    status: Optional[str] = None
```

- [ ] **Step 4: Create forecast schemas**

Create `backend/app/schemas/forecast.py`:

```python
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
```

- [ ] **Step 5: Create dashboard schemas**

Create `backend/app/schemas/dashboard.py`:

```python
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
```

- [ ] **Step 6: Update schemas/__init__.py**

Create `backend/app/schemas/__init__.py`:

```python
from app.schemas.dashboard import (
    DashboardOverview,
    DeviationItem,
    DeviationsResponse,
    WarehouseSummary,
)
from app.schemas.dock import DockOut, DockScheduleOut
from app.schemas.forecast import ForecastOut
from app.schemas.transport_request import (
    TransportRequestCreate,
    TransportRequestOut,
    TransportRequestUpdate,
)
from app.schemas.warehouse import WarehouseDetail, WarehouseOut
```

- [ ] **Step 7: Commit**

```bash
git add backend/app/schemas/
git commit -m "feat: Pydantic schemas for all API responses and requests"
```

---

### Task 7: Transport Planner Service (TDD)

**Files:**
- Create: `backend/app/services/transport_planner.py`, `backend/tests/conftest.py`, `backend/tests/test_transport_planner.py`

- [ ] **Step 1: Create test fixtures**

Create `backend/tests/__init__.py` (empty file).

Create `backend/tests/conftest.py`:

```python
import pytest


@pytest.fixture
def truck_capacity():
    return 50
```

- [ ] **Step 2: Write failing tests for transport planner**

Create `backend/tests/test_transport_planner.py`:

```python
import uuid
from datetime import datetime, timedelta

from app.services.transport_planner import calculate_vehicle_count, build_requests


def test_calculate_vehicle_count_exact_fit():
    # 100 containers, 50 per truck = 2 trucks
    assert calculate_vehicle_count(100.0, 50) == 2


def test_calculate_vehicle_count_rounds_up():
    # 101 containers, 50 per truck = 3 trucks
    assert calculate_vehicle_count(101.0, 50) == 3


def test_calculate_vehicle_count_zero():
    assert calculate_vehicle_count(0.0, 50) == 0


def test_calculate_vehicle_count_small():
    # 1 container still needs 1 truck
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
    # 60 + 40 = 100 containers, 50 per truck = 2 trucks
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
```

- [ ] **Step 3: Run tests to verify they fail**

```bash
docker compose exec backend pytest tests/test_transport_planner.py -v
```

Expected: FAIL — `ImportError: cannot import name 'calculate_vehicle_count'`

- [ ] **Step 4: Implement transport planner**

Create `backend/app/services/transport_planner.py`:

```python
import math
import uuid
from collections import defaultdict
from datetime import datetime, timedelta


def calculate_vehicle_count(total_containers: float, truck_capacity: int) -> int:
    if total_containers <= 0:
        return 0
    return math.ceil(total_containers / truck_capacity)


def _slot_key(timestamp: datetime, slot_hours: int) -> datetime:
    """Round timestamp down to the nearest slot boundary."""
    hour = (timestamp.hour // slot_hours) * slot_hours
    return timestamp.replace(hour=hour, minute=0, second=0, microsecond=0)


def build_requests(
    forecasts: list[dict],
    truck_capacity: int,
    slot_hours: int,
) -> list[dict]:
    """Aggregate forecasts by (warehouse_id, time_slot) and calculate vehicle counts."""
    # Group: (warehouse_id, slot_start) -> total volume
    groups: dict[tuple[uuid.UUID, datetime], float] = defaultdict(float)

    for f in forecasts:
        slot_start = _slot_key(f["timestamp"], slot_hours)
        key = (f["warehouse_id"], slot_start)
        groups[key] += f["predicted_volume"]

    requests = []
    for (warehouse_id, slot_start), total_volume in groups.items():
        count = calculate_vehicle_count(total_volume, truck_capacity)
        if count == 0:
            continue
        requests.append({
            "warehouse_id": warehouse_id,
            "time_slot_start": slot_start,
            "time_slot_end": slot_start + timedelta(hours=slot_hours),
            "vehicle_count": count,
        })

    return requests
```

- [ ] **Step 5: Run tests to verify they pass**

```bash
docker compose exec backend pytest tests/test_transport_planner.py -v
```

Expected: all 6 tests PASS.

- [ ] **Step 6: Commit**

```bash
git add backend/app/services/transport_planner.py backend/tests/
git commit -m "feat: transport planner — vehicle count calculation with TDD"
```

---

### Task 8: Forecast Service (ML Integration Stub)

**Files:**
- Create: `backend/app/services/forecast_service.py`

ML-модель ещё не готова от ML-команды. Создаём сервис со stub-инференсом, который заменится на реальную модель позже.

- [ ] **Step 1: Create forecast service**

Create `backend/app/services/forecast_service.py`:

```python
import logging
import os
import pickle
from datetime import datetime, timedelta

import numpy as np
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.models import Forecast, Route

logger = logging.getLogger(__name__)

MODEL_PATH = "/app/ml/model.pkl"

_model = None


def load_model():
    global _model
    if os.path.exists(MODEL_PATH):
        with open(MODEL_PATH, "rb") as f:
            _model = pickle.load(f)
        logger.info("ML model loaded from %s", MODEL_PATH)
    else:
        logger.warning("No ML model found at %s — using stub predictions", MODEL_PATH)
        _model = None


def predict_stub(route_id: int, timestamp: datetime) -> float:
    """Deterministic stub: returns a pseudo-random volume based on route_id and hour."""
    np.random.seed(route_id + timestamp.hour)
    return float(max(0, np.random.normal(loc=50, scale=30)))


async def run_forecast(session: AsyncSession) -> list[Forecast]:
    """Run forecast for all routes at the upcoming time slots."""
    now = datetime.utcnow()
    horizon = settings.planning_horizon_hours

    routes = (await session.execute(select(Route))).scalars().all()

    forecasts = []
    for route in routes:
        for h in range(0, horizon * 2):  # every 30 min within horizon
            ts = now + timedelta(minutes=30 * h)

            if _model is not None:
                # Real model inference — adapt when ML team delivers
                volume = float(_model.predict([[route.id, ts.hour, ts.minute]])[0])
            else:
                volume = predict_stub(route.id, ts)

            forecast = Forecast(
                route_id=route.id,
                timestamp=ts,
                predicted_volume=volume,
                model_version="stub" if _model is None else "v1",
            )
            forecasts.append(forecast)

    session.add_all(forecasts)
    await session.commit()
    logger.info("Generated %d forecasts for %d routes", len(forecasts), len(routes))
    return forecasts
```

- [ ] **Step 2: Commit**

```bash
git add backend/app/services/forecast_service.py
git commit -m "feat: forecast service with ML model loading and stub predictions"
```

---

### Task 9: API Routers — Warehouses

**Files:**
- Create: `backend/app/routers/warehouses.py`
- Modify: `backend/app/main.py`

- [ ] **Step 1: Create warehouses router**

Create `backend/app/routers/warehouses.py`:

```python
import uuid

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.database import get_db
from app.models import Dock, DockSchedule, TransportRequest, Warehouse, RequestStatus
from app.schemas.dock import DockOut
from app.schemas.warehouse import WarehouseDetail, WarehouseOut

router = APIRouter(prefix="/api/warehouses", tags=["warehouses"])


@router.get("", response_model=list[WarehouseOut])
async def list_warehouses(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Warehouse).order_by(Warehouse.name))
    return result.scalars().all()


@router.get("/{warehouse_id}", response_model=WarehouseDetail)
async def get_warehouse(warehouse_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    wh = await db.get(Warehouse, warehouse_id)
    if not wh:
        raise HTTPException(404, "Warehouse not found")

    dock_count = (
        await db.execute(
            select(func.count(Dock.id)).where(Dock.warehouse_id == warehouse_id)
        )
    ).scalar_one()

    active_requests = (
        await db.execute(
            select(func.count(TransportRequest.id)).where(
                TransportRequest.warehouse_id == warehouse_id,
                TransportRequest.status.in_([
                    RequestStatus.auto_created,
                    RequestStatus.confirmed,
                ]),
            )
        )
    ).scalar_one()

    return WarehouseDetail(
        id=wh.id,
        name=wh.name,
        capacity=wh.capacity,
        current_load=wh.current_load,
        created_at=wh.created_at,
        dock_count=dock_count,
        active_requests=active_requests,
        load_percent=round(wh.current_load / wh.capacity * 100, 1) if wh.capacity > 0 else 0,
    )


@router.get("/{warehouse_id}/docks", response_model=list[DockOut])
async def list_docks(warehouse_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(Dock)
        .where(Dock.warehouse_id == warehouse_id)
        .options(selectinload(Dock.schedules))
        .order_by(Dock.name)
    )
    return result.scalars().all()
```

- [ ] **Step 2: Register router in main.py**

Add to `backend/app/main.py` after CORS middleware:

```python
from app.routers import warehouses

app.include_router(warehouses.router)
```

- [ ] **Step 3: Verify endpoint**

```bash
make up
curl http://localhost:8000/api/warehouses | python3 -m json.tool | head -20
```

Expected: JSON array of 53 warehouses.

- [ ] **Step 4: Commit**

```bash
git add backend/app/routers/warehouses.py backend/app/main.py
git commit -m "feat: warehouses API — list, detail, docks endpoints"
```

---

### Task 10: API Routers — Transport Requests

**Files:**
- Create: `backend/app/routers/transport_requests.py`
- Modify: `backend/app/main.py`

- [ ] **Step 1: Create transport requests router**

Create `backend/app/routers/transport_requests.py`:

```python
import uuid
from datetime import datetime
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models import TransportRequest, RequestStatus, RequestAuthor
from app.schemas.transport_request import (
    TransportRequestCreate,
    TransportRequestOut,
    TransportRequestUpdate,
)

router = APIRouter(prefix="/api/transport-requests", tags=["transport-requests"])


@router.get("", response_model=list[TransportRequestOut])
async def list_requests(
    warehouse_id: Optional[uuid.UUID] = Query(None),
    status: Optional[str] = Query(None),
    date_from: Optional[datetime] = Query(None),
    date_to: Optional[datetime] = Query(None),
    limit: int = Query(100, le=500),
    offset: int = Query(0),
    db: AsyncSession = Depends(get_db),
):
    q = select(TransportRequest).order_by(TransportRequest.created_at.desc())
    if warehouse_id:
        q = q.where(TransportRequest.warehouse_id == warehouse_id)
    if status:
        q = q.where(TransportRequest.status == status)
    if date_from:
        q = q.where(TransportRequest.time_slot_start >= date_from)
    if date_to:
        q = q.where(TransportRequest.time_slot_end <= date_to)
    q = q.limit(limit).offset(offset)

    result = await db.execute(q)
    return result.scalars().all()


@router.get("/{request_id}", response_model=TransportRequestOut)
async def get_request(request_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    req = await db.get(TransportRequest, request_id)
    if not req:
        raise HTTPException(404, "Transport request not found")
    return req


@router.post("", response_model=TransportRequestOut, status_code=201)
async def create_request(
    body: TransportRequestCreate,
    db: AsyncSession = Depends(get_db),
):
    req = TransportRequest(
        warehouse_id=body.warehouse_id,
        dock_id=body.dock_id,
        time_slot_start=body.time_slot_start,
        time_slot_end=body.time_slot_end,
        vehicle_count=body.vehicle_count,
        status=RequestStatus.auto_created,
        author=RequestAuthor.manual,
    )
    db.add(req)
    await db.commit()
    await db.refresh(req)
    return req


@router.patch("/{request_id}", response_model=TransportRequestOut)
async def update_request(
    request_id: uuid.UUID,
    body: TransportRequestUpdate,
    db: AsyncSession = Depends(get_db),
):
    req = await db.get(TransportRequest, request_id)
    if not req:
        raise HTTPException(404, "Transport request not found")

    if body.dock_id is not None:
        req.dock_id = body.dock_id
    if body.vehicle_count is not None:
        req.vehicle_count = body.vehicle_count
    if body.status is not None:
        req.status = body.status

    await db.commit()
    await db.refresh(req)
    return req
```

- [ ] **Step 2: Register router in main.py**

Add to `backend/app/main.py`:

```python
from app.routers import transport_requests

app.include_router(transport_requests.router)
```

- [ ] **Step 3: Commit**

```bash
git add backend/app/routers/transport_requests.py backend/app/main.py
git commit -m "feat: transport requests API — CRUD with filtering"
```

---

### Task 11: API Routers — Dashboard & Forecasts

**Files:**
- Create: `backend/app/routers/dashboard.py`, `backend/app/routers/forecasts.py`
- Modify: `backend/app/main.py`

- [ ] **Step 1: Create dashboard router**

Create `backend/app/routers/dashboard.py`:

```python
from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.database import get_db
from app.models import (
    Forecast,
    RequestStatus,
    ShipmentFact,
    TransportRequest,
    Warehouse,
)
from app.schemas.dashboard import (
    DashboardOverview,
    DeviationItem,
    DeviationsResponse,
    WarehouseSummary,
)

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])


@router.get("/overview", response_model=DashboardOverview)
async def overview(db: AsyncSession = Depends(get_db)):
    warehouses = (
        await db.execute(select(Warehouse).order_by(Warehouse.name))
    ).scalars().all()

    summaries = []
    alerts = 0

    for wh in warehouses:
        # Predicted vehicles needed (from latest forecasts)
        predicted = (
            await db.execute(
                select(func.sum(TransportRequest.vehicle_count)).where(
                    TransportRequest.warehouse_id == wh.id,
                    TransportRequest.status == RequestStatus.auto_created,
                )
            )
        ).scalar_one_or_none() or 0

        confirmed = (
            await db.execute(
                select(func.sum(TransportRequest.vehicle_count)).where(
                    TransportRequest.warehouse_id == wh.id,
                    TransportRequest.status == RequestStatus.confirmed,
                )
            )
        ).scalar_one_or_none() or 0

        deficit = max(0, predicted - confirmed)
        load_pct = round(wh.current_load / wh.capacity * 100, 1) if wh.capacity > 0 else 0
        is_overflow = load_pct >= settings.overflow_threshold_percent
        is_deficit = deficit >= settings.deficit_alert_threshold

        if is_overflow or is_deficit:
            alerts += 1

        summaries.append(
            WarehouseSummary(
                warehouse_id=wh.id,
                warehouse_name=wh.name,
                capacity=wh.capacity,
                current_load=wh.current_load,
                load_percent=load_pct,
                predicted_vehicles_needed=predicted,
                confirmed_vehicles=confirmed,
                deficit=deficit,
                is_overflow_risk=is_overflow,
                is_deficit_alert=is_deficit,
            )
        )

    return DashboardOverview(
        warehouses=summaries,
        total_warehouses=len(summaries),
        alerts_count=alerts,
    )


@router.get("/deviations", response_model=DeviationsResponse)
async def deviations(db: AsyncSession = Depends(get_db)):
    from app.models import Route

    query = (
        select(
            Forecast.route_id,
            Forecast.timestamp,
            Forecast.predicted_volume,
            ShipmentFact.actual_volume,
            Warehouse.id.label("warehouse_id"),
            Warehouse.name.label("warehouse_name"),
        )
        .join(ShipmentFact, (Forecast.route_id == ShipmentFact.route_id) & (Forecast.timestamp == ShipmentFact.timestamp))
        .join(Route, Forecast.route_id == Route.id)
        .join(Warehouse, Route.warehouse_id == Warehouse.id)
        .order_by(Forecast.timestamp.desc())
        .limit(100)
    )

    rows = (await db.execute(query)).all()

    items = []
    for row in rows:
        predicted = row.predicted_volume
        actual = row.actual_volume
        dev_pct = round(abs(predicted - actual) / actual * 100, 1) if actual > 0 else 0

        items.append(
            DeviationItem(
                warehouse_id=row.warehouse_id,
                warehouse_name=row.warehouse_name,
                route_id=row.route_id,
                timestamp=str(row.timestamp),
                predicted_volume=predicted,
                actual_volume=actual,
                deviation_percent=dev_pct,
            )
        )

    return DeviationsResponse(items=items)
```

- [ ] **Step 2: Create forecasts router**

Create `backend/app/routers/forecasts.py`:

```python
import uuid

from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models import Forecast, Route
from app.schemas.forecast import ForecastOut

router = APIRouter(prefix="/api/forecasts", tags=["forecasts"])


@router.get("/{warehouse_id}", response_model=list[ForecastOut])
async def get_forecasts_by_warehouse(
    warehouse_id: uuid.UUID,
    limit: int = Query(200, le=1000),
    db: AsyncSession = Depends(get_db),
):
    route_ids_q = select(Route.id).where(Route.warehouse_id == warehouse_id)
    result = await db.execute(
        select(Forecast)
        .where(Forecast.route_id.in_(route_ids_q))
        .order_by(Forecast.timestamp.desc())
        .limit(limit)
    )
    return result.scalars().all()
```

- [ ] **Step 3: Register routers in main.py**

Add to `backend/app/main.py`:

```python
from app.routers import dashboard, forecasts

app.include_router(dashboard.router)
app.include_router(forecasts.router)
```

- [ ] **Step 4: Commit**

```bash
git add backend/app/routers/dashboard.py backend/app/routers/forecasts.py backend/app/main.py
git commit -m "feat: dashboard overview, deviations, and forecasts endpoints"
```

---

### Task 12: System Router + APScheduler

**Files:**
- Create: `backend/app/routers/system.py`, `backend/app/scheduler.py`
- Modify: `backend/app/main.py`

- [ ] **Step 1: Create scheduler**

Create `backend/app/scheduler.py`:

```python
import logging

from apscheduler.schedulers.asyncio import AsyncIOScheduler

from app.config import settings
from app.database import async_session
from app.services.forecast_service import run_forecast
from app.services.transport_planner import build_requests
from app.models import TransportRequest, RequestStatus, RequestAuthor, Forecast, Route

logger = logging.getLogger(__name__)

scheduler = AsyncIOScheduler()


async def forecast_and_plan_cycle():
    """Full cycle: run forecasts → build transport requests → save to DB."""
    logger.info("Starting forecast & planning cycle")
    async with async_session() as session:
        # Step 1: Generate forecasts
        forecasts = await run_forecast(session)

        # Step 2: Build forecast dicts for planner
        forecast_dicts = []
        for f in forecasts:
            route = await session.get(Route, f.route_id)
            forecast_dicts.append({
                "warehouse_id": route.warehouse_id,
                "route_id": f.route_id,
                "timestamp": f.timestamp,
                "predicted_volume": f.predicted_volume,
            })

        # Step 3: Calculate transport requests
        planned = build_requests(
            forecast_dicts,
            truck_capacity=settings.truck_capacity,
            slot_hours=settings.planning_horizon_hours,
        )

        # Step 4: Save requests
        for req_data in planned:
            req = TransportRequest(
                warehouse_id=req_data["warehouse_id"],
                time_slot_start=req_data["time_slot_start"],
                time_slot_end=req_data["time_slot_end"],
                vehicle_count=req_data["vehicle_count"],
                status=RequestStatus.auto_created,
                author=RequestAuthor.system,
            )
            session.add(req)

        await session.commit()
        logger.info("Created %d transport requests", len(planned))


def start_scheduler():
    scheduler.add_job(
        forecast_and_plan_cycle,
        "interval",
        minutes=settings.forecast_interval_minutes,
        id="forecast_cycle",
        replace_existing=True,
    )
    scheduler.start()
    logger.info(
        "Scheduler started — forecast cycle every %d minutes",
        settings.forecast_interval_minutes,
    )


def stop_scheduler():
    scheduler.shutdown(wait=False)
```

- [ ] **Step 2: Create system router**

Create `backend/app/routers/system.py`:

```python
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.database import get_db
from app.scheduler import forecast_and_plan_cycle

router = APIRouter(prefix="/api", tags=["system"])


@router.post("/forecast/run")
async def trigger_forecast():
    await forecast_and_plan_cycle()
    return {"status": "ok", "message": "Forecast cycle completed"}


@router.get("/config")
async def get_config():
    return {
        "truck_capacity": settings.truck_capacity,
        "forecast_interval_minutes": settings.forecast_interval_minutes,
        "planning_horizon_hours": settings.planning_horizon_hours,
        "overflow_threshold_percent": settings.overflow_threshold_percent,
        "deficit_alert_threshold": settings.deficit_alert_threshold,
    }
```

- [ ] **Step 3: Wire scheduler into app lifespan and register system router**

Replace `backend/app/main.py` with:

```python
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
```

- [ ] **Step 4: Verify full cycle**

```bash
make build && make up
curl -X POST http://localhost:8000/api/forecast/run
curl http://localhost:8000/api/transport-requests | python3 -m json.tool | head -30
```

Expected: forecast/run returns `{"status": "ok", ...}`, transport-requests returns auto-created requests.

- [ ] **Step 5: Commit**

```bash
git add backend/app/scheduler.py backend/app/routers/system.py backend/app/main.py
git commit -m "feat: APScheduler + system endpoints — full forecast→plan cycle"
```

---

### Task 13: Integration Test for API

**Files:**
- Create: `backend/tests/test_api.py`
- Modify: `backend/tests/conftest.py`

- [ ] **Step 1: Update conftest with test client**

Replace `backend/tests/conftest.py`:

```python
import pytest
from httpx import ASGITransport, AsyncClient

from app.main import app


@pytest.fixture
def truck_capacity():
    return 50


@pytest.fixture
async def client():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac
```

Add `httpx` and `pytest-asyncio` to `backend/requirements.txt`:

```
httpx==0.28.1
pytest==8.3.4
pytest-asyncio==0.25.0
```

- [ ] **Step 2: Write integration tests**

Create `backend/tests/test_api.py`:

```python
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
```

- [ ] **Step 3: Add pytest config to backend/pyproject.toml**

Create `backend/pyproject.toml`:

```toml
[tool.pytest.ini_options]
asyncio_mode = "auto"
```

- [ ] **Step 4: Run tests**

```bash
docker compose exec backend pytest tests/ -v
```

Expected: all tests pass.

- [ ] **Step 5: Commit**

```bash
git add backend/tests/ backend/requirements.txt backend/pyproject.toml
git commit -m "test: integration tests for health, config, warehouses, transport requests"
```

---

### Task 14: Frontend Skeleton (Vite + React + shadcn + Routing)

**Files:**
- Create: `frontend/` directory via Vite scaffold

Frontend UI will be detailed by Agaverd's design. This task sets up the skeleton only: Vite, React, TypeScript, shadcn/ui init, TanStack Router, API client, and placeholder pages.

- [ ] **Step 1: Scaffold Vite project**

```bash
cd /Users/miptcapybara/Documents/PROJECTS/ХАКАТОНЫ/WildHack
npm create vite@latest frontend -- --template react-ts
cd frontend
npm install
```

- [ ] **Step 2: Install dependencies**

```bash
cd frontend
npm install @tanstack/react-router @tanstack/react-query recharts tailwindcss @tailwindcss/vite
npx shadcn@latest init -d
```

- [ ] **Step 3: Configure Vite proxy for API**

Add to `frontend/vite.config.ts`:

```typescript
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: "http://localhost:8000",
        changeOrigin: true,
      },
    },
  },
});
```

- [ ] **Step 4: Create API client**

Create `frontend/src/api/client.ts`:

```typescript
const BASE = "/api";

export async function fetchJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, init);
  if (!res.ok) throw new Error(`API ${res.status}: ${await res.text()}`);
  return res.json();
}
```

- [ ] **Step 5: Create placeholder pages**

Create `frontend/src/pages/Dashboard.tsx`:

```tsx
export default function Dashboard() {
  return <div className="p-6"><h1 className="text-2xl font-bold">Dashboard</h1><p>Placeholder — pending design from Agaverd</p></div>;
}
```

Create identical placeholders for `Deviations.tsx`, `WarehouseDetail.tsx`, `TransportRequests.tsx`, `RequestCard.tsx` — each with the appropriate title.

- [ ] **Step 6: Set up routing in App.tsx**

Replace `frontend/src/App.tsx`:

```tsx
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Dashboard from "./pages/Dashboard";
import Deviations from "./pages/Deviations";
import WarehouseDetail from "./pages/WarehouseDetail";
import TransportRequests from "./pages/TransportRequests";
import RequestCard from "./pages/RequestCard";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/deviations" element={<Deviations />} />
        <Route path="/warehouses/:id" element={<WarehouseDetail />} />
        <Route path="/requests" element={<TransportRequests />} />
        <Route path="/requests/:id" element={<RequestCard />} />
      </Routes>
    </BrowserRouter>
  );
}
```

Note: using react-router-dom for simplicity in the skeleton. Will switch to TanStack Router when building out pages if preferred.

Install react-router-dom:

```bash
npm install react-router-dom
```

- [ ] **Step 7: Create frontend Dockerfile**

Create `frontend/Dockerfile`:

```dockerfile
FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .

CMD ["npm", "run", "dev", "--", "--host"]
```

- [ ] **Step 8: Add frontend to docker-compose.yml**

Add service to `docker-compose.yml`:

```yaml
  frontend:
    build: ./frontend
    ports:
      - "5173:5173"
    volumes:
      - ./frontend:/app
      - /app/node_modules
    depends_on:
      - backend
```

- [ ] **Step 9: Verify**

```bash
make build && make up
```

Open http://localhost:5173 — should see "Dashboard" placeholder.

- [ ] **Step 10: Commit**

```bash
git add frontend/ docker-compose.yml
git commit -m "feat: frontend skeleton — Vite, React, shadcn, routing, placeholder pages"
```
