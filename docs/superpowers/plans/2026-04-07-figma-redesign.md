# Figma Redesign — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Полный рефактор фронтенда и сопутствующие изменения бэка под Figma-дизайн (`ptuUV68sLXUxtyFAiWfGcz`): зелёная дизайн-система, 3 экрана + overlay, двухосевые статусы заявок, таблица событий, rule-based рекомендации.

**Architecture:** Один большой PR. Сначала миграции БД и бэкенд (модели → schemas → services → routers → seed), затем фронт (cleanup → design system → UI components → pages). На каждом шаге — ручной smoke-check (curl/браузер/SQL), без unit-тестов (сознательное решение из spec, для скорости).

**Tech Stack:** FastAPI / SQLAlchemy 2.0 (async) / Alembic / APScheduler / PostgreSQL 16 / React 19 + Vite / TypeScript / Tailwind v4 / TanStack Query / Phosphor Icons.

**Spec:** `docs/superpowers/specs/2026-04-07-figma-redesign-design.md`

---

## Hard rules (read before every task)

1. **Pixel-perfect Figma.** Все колонки, кнопки, поля — как в дизайне. Сверяться со спекой каждый раз, не делать «по памяти».
2. **No data fabrication.** Нельзя добавлять поля/значения, которых нет в `hack_data/датасеты/train_team_track.parquet`. Если конфликт с pixel-perfect — деградируем UI (убираем поле / показываем «—»).
3. **Frequent commits.** Одна задача = один-два коммита. Никаких «мега-коммитов на полтора дня».
4. **No tests in this PR.** Только manual smoke-check (curl, браузер, SQL). К защите, если останется время, добавим отдельным PR-ом.
5. **Hard cleanup.** Удалять файлы целиком, а не оставлять «// removed» комменты или _vars-заглушки.

---

## File map

**Backend — будут изменены:**
- `backend/alembic/versions/<new>_figma_redesign.py` — новая миграция (drop, alter, create)
- `backend/app/models/dock.py` — удалить `DockSchedule`, `DockSlotStatus`
- `backend/app/models/transport_request.py` — двухосевые статусы, source, recommendation поля, number
- `backend/app/models/transport_request_event.py` — НОВЫЙ файл
- `backend/app/models/__init__.py` — обновить экспорты
- `backend/app/schemas/transport_request.py` — переписать под новые поля
- `backend/app/schemas/transport_request_event.py` — НОВЫЙ
- `backend/app/schemas/dashboard.py` — новая структура `DashboardOverview`
- `backend/app/schemas/dock_grid.py` — НОВЫЙ
- `backend/app/services/transport_planner.py` — убрать dock_schedules, добавить recommendation, событиё `created`/`recommended`
- `backend/app/services/request_lifecycle.py` — НОВЫЙ сервис, тик execution_status
- `backend/app/scheduler.py` — добавить новый job tick, убрать dock_schedules в build_requests
- `backend/app/routers/dashboard.py` — переписать `/overview`, удалить `/deviations`
- `backend/app/routers/transport_requests.py` — новые endpoints (fields/confirm/reject/batch-auto)
- `backend/app/routers/warehouses.py` — добавить `/dock-grid`, удалить лишнее
- `backend/app/main.py` — без изменений (роутеры подключаются по include)
- `backend/scripts/seed.py` — `DOCKS_PER_WAREHOUSE = 6`, убрать упоминания capacity где это сейчас костыль

**Backend — будут удалены:**
- (внутри `dock.py`) — модели `DockSchedule`, enum `DockSlotStatus`
- `backend/app/schemas/dock.py` — DockOut/DockSchedule rendering — переписать или удалить (зависит от того, остаётся ли где-то использование)
- (роутер `dashboard.deviations`) — удалить, схемы DeviationItem/DeviationsResponse удалить из `schemas/dashboard.py`

**Frontend — будут удалены:**
- `frontend/src/pages/Dashboard.tsx` (старый, переписываем)
- `frontend/src/pages/Deviations.tsx`
- `frontend/src/pages/Warehouses.tsx`
- `frontend/src/pages/WarehouseDetail.tsx` (старый, переписываем)
- `frontend/src/pages/TransportRequests.tsx` (старый, переписываем)
- `frontend/src/pages/RequestCard.tsx`
- `frontend/src/components/charts/` (вся папка)
- `frontend/src/components/ui/CapacityBar.tsx`
- `frontend/src/components/ui/AlertIndicator.tsx`
- `frontend/src/components/ui/FilterChips.tsx`
- `frontend/src/components/ui/StatCard.tsx` (заменяется на InfoCard)
- `frontend/src/components/ui/StatusBadge.tsx` (заменяется на StatusText)
- `frontend/src/components/ui/DataTable.tsx` (заменяется на Sheet)
- `frontend/src/components/layout/TopBar.tsx`
- `frontend/src/hooks/useForecasts.ts`

**Frontend — будут созданы:**
- `frontend/src/components/ui/InfoCard.tsx`
- `frontend/src/components/ui/PriorityPill.tsx`
- `frontend/src/components/ui/StatusText.tsx`
- `frontend/src/components/ui/SourcePill.tsx`
- `frontend/src/components/ui/ArrowButton.tsx`
- `frontend/src/components/ui/CreateRequestButton.tsx`
- `frontend/src/components/ui/Sheet.tsx`
- `frontend/src/components/ui/PriorityFilterHeader.tsx`
- `frontend/src/components/overlay/RequestOverlay.tsx`
- `frontend/src/hooks/useWarehouseDockGrid.ts`
- `frontend/src/hooks/useTransportRequest.ts`

**Frontend — будут изменены:**
- `frontend/package.json` (убрать recharts)
- `frontend/src/index.css` (новые токены, Google Fonts)
- `frontend/src/App.tsx` (3 роута)
- `frontend/src/api/types.ts` (полностью переписать)
- `frontend/src/api/client.ts` (без изменений)
- `frontend/src/components/layout/Sidebar.tsx` (полностью переписать)
- `frontend/src/components/layout/AppLayout.tsx` (без TopBar)
- `frontend/src/hooks/useDashboard.ts` (новый формат)
- `frontend/src/hooks/useWarehouses.ts` (только detail, без list)
- `frontend/src/hooks/useTransportRequests.ts` (новые мутации)
- `frontend/src/pages/Dashboard.tsx` (полностью новая)
- `frontend/src/pages/WarehouseDetail.tsx` (полностью новая)
- `frontend/src/pages/TransportRequests.tsx` (полностью новая, с overlay)

**Other:**
- `README.md` — секция Assumptions, обновить под `DOCKS_PER_WAREHOUSE=6`

---

## Phase 1 — Backend models & migration

### Task 1: Drop DockSchedule from model layer

**Files:**
- Modify: `backend/app/models/dock.py`
- Modify: `backend/app/models/__init__.py`
- Modify: `backend/app/services/transport_planner.py:1-48` (use of DockSchedule)
- Modify: `backend/app/scheduler.py:10` (import)
- Modify: `backend/app/routers/warehouses.py:79-87` (uses Dock.schedules)
- Modify: `backend/app/schemas/dock.py` (если есть DockSchedule reference)

- [ ] **Step 1: Замени `dock.py` — оставь только `Dock`, удали `DockSchedule` и `DockSlotStatus`.**

```python
# backend/app/models/dock.py
from __future__ import annotations

import uuid
from typing import TYPE_CHECKING

from sqlalchemy import ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, UUIDMixin

if TYPE_CHECKING:
    from app.models.warehouse import Warehouse


class Dock(UUIDMixin, Base):
    __tablename__ = "docks"

    warehouse_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("warehouses.id"))
    name: Mapped[str] = mapped_column(String(100))
    is_active: Mapped[bool] = mapped_column(default=True)

    warehouse: Mapped[Warehouse] = relationship(back_populates="docks")
```

- [ ] **Step 2: Обнови `models/__init__.py` — убери `DockSchedule`, `DockSlotStatus` из импортов и `__all__`.**

```python
# backend/app/models/__init__.py
from app.models.base import Base
from app.models.dock import Dock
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
    "Route",
    "Forecast",
    "TransportRequest",
    "RequestStatus",
    "RequestAuthor",
    "ShipmentFact",
]
```

(Запись выше — временная, в Task 3 мы переделаем `RequestStatus`/`RequestAuthor`. Здесь только убираем dock_schedules.)

- [ ] **Step 3: Перепиши `transport_planner.py::find_free_dock` так, чтобы он не использовал `DockSchedule`. Конфликты определяем по существующим `TransportRequest` (где `dock_id == d.id` и пересекается по времени). Если найден свободный док — просто возвращаем его id, ничего не пишем (запись теперь — это сама `TransportRequest`).**

```python
# backend/app/services/transport_planner.py — заменить find_free_dock и импорт
import math
import uuid
from collections import defaultdict
from datetime import datetime, timedelta

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Dock, TransportRequest


async def find_free_dock(
    session: AsyncSession,
    warehouse_id: uuid.UUID,
    time_slot_start,
    time_slot_end,
) -> uuid.UUID | None:
    """Find a dock with no overlapping transport_request in the given time range."""
    docks = (await session.execute(
        select(Dock).where(
            Dock.warehouse_id == warehouse_id,
            Dock.is_active == True,
        ).order_by(Dock.name)
    )).scalars().all()

    for dock in docks:
        conflict = (await session.execute(
            select(TransportRequest.id).where(
                TransportRequest.dock_id == dock.id,
                TransportRequest.time_slot_start < time_slot_end,
                TransportRequest.time_slot_end > time_slot_start,
            ).limit(1)
        )).scalar_one_or_none()

        if conflict is None:
            return dock.id

    return None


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
            "predicted_volume": total_volume,
        })

    return requests
```

- [ ] **Step 4: Перепиши `routers/warehouses.py::list_docks` так, чтобы не использовать `selectinload(Dock.schedules)`.**

```python
# backend/app/routers/warehouses.py:79-87 — заменить блок list_docks
@router.get("/{warehouse_id}/docks", response_model=list[DockOut])
async def list_docks(warehouse_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(Dock)
        .where(Dock.warehouse_id == warehouse_id)
        .order_by(Dock.name)
    )
    return result.scalars().all()
```

- [ ] **Step 5: Перепиши `schemas/dock.py` — убери поле `schedules`, оставь только `id`, `warehouse_id`, `name`, `is_active`.**

```python
# backend/app/schemas/dock.py
import uuid
from pydantic import BaseModel


class DockOut(BaseModel):
    id: uuid.UUID
    warehouse_id: uuid.UUID
    name: str
    is_active: bool

    model_config = {"from_attributes": True}
```

- [ ] **Step 6: Сверь, что больше нигде в коде нет упоминаний `DockSchedule`/`DockSlotStatus`.**

Run: `grep -rn "DockSchedule\|DockSlotStatus" backend/`
Expected: пусто.

- [ ] **Step 7: Commit.**

```bash
git add backend/app/models/dock.py backend/app/models/__init__.py \
        backend/app/services/transport_planner.py \
        backend/app/routers/warehouses.py \
        backend/app/schemas/dock.py
git commit -m "$(cat <<'EOF'
refactor(backend): drop DockSchedule from models and services

dock_schedules будет удалена в alembic-миграции (Task 3). Состояние
ячейки grid выводится из самой transport_requests — отдельной таблицы
расписания больше не нужно.

Co-Authored-By: Claude Opus 4.6 (1M context) <noreply@anthropic.com>
EOF
)"
```

---

### Task 2: Update TransportRequest model + add TransportRequestEvent

**Files:**
- Modify: `backend/app/models/transport_request.py`
- Create: `backend/app/models/transport_request_event.py`
- Modify: `backend/app/models/__init__.py`

- [ ] **Step 1: Полностью замени `transport_request.py` — двухосевые статусы, новые поля.**

```python
# backend/app/models/transport_request.py
from __future__ import annotations

import enum
import uuid
from datetime import datetime
from typing import TYPE_CHECKING, Optional

from sqlalchemy import BigInteger, Enum, ForeignKey, Identity, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, UUIDMixin

if TYPE_CHECKING:
    from app.models.transport_request_event import TransportRequestEvent


class ExecutionStatus(str, enum.Enum):
    pending = "pending"
    scheduled = "scheduled"
    in_progress = "in_progress"
    completing = "completing"
    completed = "completed"


class ConfirmationStatus(str, enum.Enum):
    pending = "pending"
    confirmed = "confirmed"
    rejected = "rejected"


class RequestSource(str, enum.Enum):
    auto = "auto"
    auto_edited = "auto_edited"
    manual = "manual"


class TransportRequest(UUIDMixin, Base):
    __tablename__ = "transport_requests"

    number: Mapped[int] = mapped_column(
        BigInteger, Identity(start=1000), unique=True
    )
    warehouse_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("warehouses.id"))
    dock_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        ForeignKey("docks.id"), nullable=True
    )
    time_slot_start: Mapped[datetime]
    time_slot_end: Mapped[datetime]
    vehicle_count: Mapped[int]

    execution_status: Mapped[ExecutionStatus] = mapped_column(
        Enum(ExecutionStatus, name="execution_status"),
        default=ExecutionStatus.pending,
    )
    confirmation_status: Mapped[ConfirmationStatus] = mapped_column(
        Enum(ConfirmationStatus, name="confirmation_status"),
        default=ConfirmationStatus.pending,
    )
    source: Mapped[RequestSource] = mapped_column(
        Enum(RequestSource, name="request_source"),
        default=RequestSource.manual,
    )

    recommended_vehicles: Mapped[Optional[int]] = mapped_column(nullable=True)
    recommended_dock_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        ForeignKey("docks.id"), nullable=True
    )
    recommended_slot_start: Mapped[Optional[datetime]] = mapped_column(nullable=True)
    recommendation_reason: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    created_at: Mapped[datetime] = mapped_column(server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        server_default=func.now(), onupdate=func.now()
    )

    events: Mapped[list[TransportRequestEvent]] = relationship(
        back_populates="request",
        order_by="TransportRequestEvent.created_at",
        cascade="all, delete-orphan",
    )
```

- [ ] **Step 2: Создай новый файл `transport_request_event.py`.**

```python
# backend/app/models/transport_request_event.py
from __future__ import annotations

import enum
import uuid
from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import Enum, ForeignKey, func
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, UUIDMixin

if TYPE_CHECKING:
    from app.models.transport_request import TransportRequest


class EventType(str, enum.Enum):
    created = "created"
    recommended = "recommended"
    field_changed = "field_changed"
    comment_added = "comment_added"
    confirmed = "confirmed"
    rejected = "rejected"
    scheduled = "scheduled"
    started = "started"
    completed = "completed"


class EventActor(str, enum.Enum):
    system = "system"
    dispatcher = "dispatcher"


class TransportRequestEvent(UUIDMixin, Base):
    __tablename__ = "transport_request_events"

    request_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("transport_requests.id", ondelete="CASCADE")
    )
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())
    event_type: Mapped[EventType] = mapped_column(Enum(EventType, name="event_type"))
    actor: Mapped[EventActor] = mapped_column(Enum(EventActor, name="event_actor"))
    payload: Mapped[dict] = mapped_column(JSONB, default=dict)

    request: Mapped[TransportRequest] = relationship(back_populates="events")
```

- [ ] **Step 3: Обнови `models/__init__.py` — экспортируй новые enums и модель.**

```python
# backend/app/models/__init__.py
from app.models.base import Base
from app.models.dock import Dock
from app.models.forecast import Forecast
from app.models.route import Route
from app.models.shipment_fact import ShipmentFact
from app.models.transport_request import (
    ConfirmationStatus,
    ExecutionStatus,
    RequestSource,
    TransportRequest,
)
from app.models.transport_request_event import (
    EventActor,
    EventType,
    TransportRequestEvent,
)
from app.models.warehouse import Warehouse

__all__ = [
    "Base",
    "Warehouse",
    "Dock",
    "Route",
    "Forecast",
    "TransportRequest",
    "ExecutionStatus",
    "ConfirmationStatus",
    "RequestSource",
    "TransportRequestEvent",
    "EventType",
    "EventActor",
    "ShipmentFact",
]
```

- [ ] **Step 4: Сверь, что `RequestStatus` и `RequestAuthor` больше нигде не импортируются.**

Run: `grep -rn "RequestStatus\|RequestAuthor" backend/`
Expected: только упоминания в файлах, которые мы будем переписывать в Tasks 6–8 (router, scheduler, dashboard) — это нормально. Запиши список:
- `backend/app/scheduler.py`
- `backend/app/routers/dashboard.py`
- `backend/app/routers/transport_requests.py`
- `backend/app/routers/warehouses.py`
- `backend/app/schemas/transport_request.py`

(Запоминаем — это для следующих тасок.)

- [ ] **Step 5: Commit (модели можно коммитить отдельно от роутеров; код может временно не запускаться, но `python -c "import app.models"` работает).**

```bash
git add backend/app/models/transport_request.py \
        backend/app/models/transport_request_event.py \
        backend/app/models/__init__.py
git commit -m "$(cat <<'EOF'
feat(backend): two-axis statuses + transport_request_events model

- ExecutionStatus (pending → scheduled → in_progress → completing → completed)
- ConfirmationStatus (pending → confirmed / rejected)
- RequestSource (auto / auto_edited / manual)
- New TransportRequestEvent model with JSONB payload
- transport_requests.number serial (для отображения "#1872")
- recommended_* fields на заявке (предложение от планировщика)

Co-Authored-By: Claude Opus 4.6 (1M context) <noreply@anthropic.com>
EOF
)"
```

---

### Task 3: Alembic migration

**Files:**
- Create: `backend/alembic/versions/<timestamp>_figma_redesign.py`

- [ ] **Step 1: Сгенерируй пустую миграцию (НЕ autogenerate — мы пишем руками, чтобы данные не потерять при alter enum-а).**

Run:
```bash
cd backend && alembic revision -m "figma_redesign"
```

Expected: создан файл `backend/alembic/versions/<id>_figma_redesign.py` с пустыми `upgrade()` и `downgrade()`.

- [ ] **Step 2: Заполни `upgrade()` и `downgrade()`. Полное содержимое файла:**

```python
"""figma_redesign

Revision ID: <НЕ ТРОГАЙ — alembic его сгенерил>
Revises: 65f248c31a1a
Create Date: <НЕ ТРОГАЙ>
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


# revision и down_revision оставь как сгенерил alembic — НЕ хардкодь руками.
# revision: str = '...'
# down_revision: Union[str, None] = '65f248c31a1a'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # 1) Drop dock_schedules — больше не нужна
    op.drop_table('dock_schedules')
    op.execute('DROP TYPE IF EXISTS dockslotstatus')

    # 2) Удаляем старые enum-колонки на transport_requests перед добавлением новых.
    #    Сначала нужно удалить колонки, потом удалить enum-типы.
    op.drop_column('transport_requests', 'status')
    op.drop_column('transport_requests', 'author')
    op.execute('DROP TYPE IF EXISTS requeststatus')
    op.execute('DROP TYPE IF EXISTS requestauthor')

    # 3) Создаём новые enum-типы
    execution_status = postgresql.ENUM(
        'pending', 'scheduled', 'in_progress', 'completing', 'completed',
        name='execution_status',
    )
    execution_status.create(op.get_bind())

    confirmation_status = postgresql.ENUM(
        'pending', 'confirmed', 'rejected',
        name='confirmation_status',
    )
    confirmation_status.create(op.get_bind())

    request_source = postgresql.ENUM(
        'auto', 'auto_edited', 'manual',
        name='request_source',
    )
    request_source.create(op.get_bind())

    # 4) Добавляем новые колонки на transport_requests
    op.add_column('transport_requests',
        sa.Column('execution_status',
                  sa.Enum('pending', 'scheduled', 'in_progress', 'completing', 'completed',
                          name='execution_status'),
                  nullable=False, server_default='pending')
    )
    op.add_column('transport_requests',
        sa.Column('confirmation_status',
                  sa.Enum('pending', 'confirmed', 'rejected',
                          name='confirmation_status'),
                  nullable=False, server_default='pending')
    )
    op.add_column('transport_requests',
        sa.Column('source',
                  sa.Enum('auto', 'auto_edited', 'manual', name='request_source'),
                  nullable=False, server_default='manual')
    )
    op.add_column('transport_requests', sa.Column('recommended_vehicles', sa.Integer(), nullable=True))
    op.add_column('transport_requests', sa.Column('recommended_dock_id', sa.Uuid(), nullable=True))
    op.add_column('transport_requests', sa.Column('recommended_slot_start', sa.DateTime(), nullable=True))
    op.add_column('transport_requests', sa.Column('recommendation_reason', sa.Text(), nullable=True))

    op.create_foreign_key(
        'fk_tr_recommended_dock', 'transport_requests', 'docks',
        ['recommended_dock_id'], ['id'],
    )

    # 5) number — добавляем как identity, заполняется автоматически для существующих и новых строк
    op.execute(
        "ALTER TABLE transport_requests "
        "ADD COLUMN number BIGINT GENERATED BY DEFAULT AS IDENTITY (START WITH 1000) UNIQUE"
    )

    # 6) Снимаем server_default с execution_status / confirmation_status / source
    #    (модель сама задаёт default; держать в БД не нужно)
    op.alter_column('transport_requests', 'execution_status', server_default=None)
    op.alter_column('transport_requests', 'confirmation_status', server_default=None)
    op.alter_column('transport_requests', 'source', server_default=None)

    # 7) Создаём таблицу transport_request_events
    op.create_table(
        'transport_request_events',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('request_id', sa.Uuid(), nullable=False),
        sa.Column('created_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
        sa.Column('event_type',
                  sa.Enum('created', 'recommended', 'field_changed', 'comment_added',
                          'confirmed', 'rejected', 'scheduled', 'started', 'completed',
                          name='event_type'),
                  nullable=False),
        sa.Column('actor',
                  sa.Enum('system', 'dispatcher', name='event_actor'),
                  nullable=False),
        sa.Column('payload', postgresql.JSONB(), nullable=False, server_default='{}'),
        sa.ForeignKeyConstraint(['request_id'], ['transport_requests.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index(
        'idx_events_request_created',
        'transport_request_events',
        ['request_id', 'created_at'],
    )


def downgrade() -> None:
    op.drop_index('idx_events_request_created', table_name='transport_request_events')
    op.drop_table('transport_request_events')
    op.execute('DROP TYPE IF EXISTS event_type')
    op.execute('DROP TYPE IF EXISTS event_actor')

    op.drop_constraint('fk_tr_recommended_dock', 'transport_requests', type_='foreignkey')
    op.drop_column('transport_requests', 'number')
    op.drop_column('transport_requests', 'recommendation_reason')
    op.drop_column('transport_requests', 'recommended_slot_start')
    op.drop_column('transport_requests', 'recommended_dock_id')
    op.drop_column('transport_requests', 'recommended_vehicles')
    op.drop_column('transport_requests', 'source')
    op.drop_column('transport_requests', 'confirmation_status')
    op.drop_column('transport_requests', 'execution_status')
    op.execute('DROP TYPE IF EXISTS request_source')
    op.execute('DROP TYPE IF EXISTS confirmation_status')
    op.execute('DROP TYPE IF EXISTS execution_status')

    requeststatus = postgresql.ENUM(
        'auto_created', 'confirmed', 'rejected', 'completed', name='requeststatus'
    )
    requeststatus.create(op.get_bind())
    requestauthor = postgresql.ENUM('system', 'manual', name='requestauthor')
    requestauthor.create(op.get_bind())

    op.add_column('transport_requests',
        sa.Column('status', sa.Enum('auto_created', 'confirmed', 'rejected', 'completed',
                                    name='requeststatus'),
                  nullable=False, server_default='auto_created'))
    op.add_column('transport_requests',
        sa.Column('author', sa.Enum('system', 'manual', name='requestauthor'),
                  nullable=False, server_default='system'))

    op.create_table(
        'dock_schedules',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('dock_id', sa.Uuid(), nullable=False),
        sa.Column('time_slot_start', sa.DateTime(), nullable=False),
        sa.Column('time_slot_end', sa.DateTime(), nullable=False),
        sa.Column('status', sa.Enum('free', 'reserved', 'occupied', name='dockslotstatus'),
                  nullable=False, server_default='free'),
        sa.ForeignKeyConstraint(['dock_id'], ['docks.id'], ),
        sa.PrimaryKeyConstraint('id'),
    )
```

- [ ] **Step 3: Запусти миграцию.**

Run:
```bash
cd backend && alembic upgrade head
```

Expected: вывод заканчивается строкой `Running upgrade 65f248c31a1a -> <id>, figma_redesign` без ошибок. Если падает — читай error trace, чини, повторяй.

- [ ] **Step 4: Проверь схему БД.**

Run (в терминале или через psql/pgcli):
```bash
docker compose exec db psql -U wildhack -d wildhack -c "\d transport_requests"
docker compose exec db psql -U wildhack -d wildhack -c "\d transport_request_events"
docker compose exec db psql -U wildhack -d wildhack -c "\dt"
```

Expected:
- `transport_requests` имеет колонки `number`, `execution_status`, `confirmation_status`, `source`, `recommended_*`, `recommendation_reason`. Нет `status`, `author`.
- `transport_request_events` существует.
- В списке таблиц нет `dock_schedules`.

- [ ] **Step 5: Commit.**

```bash
git add backend/alembic/versions/*figma_redesign.py
git commit -m "$(cat <<'EOF'
feat(backend): alembic migration for figma redesign schema

- Drop dock_schedules table and dockslotstatus enum
- Drop transport_requests.status / author and old enums
- Add execution_status / confirmation_status / request_source enums
- Add transport_requests.{recommended_*, recommendation_reason, number}
- Create transport_request_events table

Co-Authored-By: Claude Opus 4.6 (1M context) <noreply@anthropic.com>
EOF
)"
```

---

### Task 4: Update Pydantic schemas

**Files:**
- Modify: `backend/app/schemas/transport_request.py`
- Create: `backend/app/schemas/transport_request_event.py`
- Modify: `backend/app/schemas/dashboard.py`
- Create: `backend/app/schemas/dock_grid.py`

- [ ] **Step 1: Замени `schemas/transport_request.py` целиком.**

```python
# backend/app/schemas/transport_request.py
import uuid
from datetime import datetime
from typing import Optional

from pydantic import BaseModel

from app.models.transport_request import (
    ConfirmationStatus,
    ExecutionStatus,
    RequestSource,
)
from app.schemas.transport_request_event import TransportRequestEventOut


class WarehouseRef(BaseModel):
    id: uuid.UUID
    name: str

    model_config = {"from_attributes": True}


class DockRef(BaseModel):
    id: uuid.UUID
    name: str

    model_config = {"from_attributes": True}


class TransportRequestRow(BaseModel):
    """Row для таблицы /requests."""
    id: uuid.UUID
    number: int
    warehouse: WarehouseRef
    dock: Optional[DockRef] = None
    time_slot_start: datetime
    time_slot_end: datetime
    recommended_vehicles: Optional[int] = None
    vehicle_count: int
    execution_status: ExecutionStatus
    confirmation_status: ConfirmationStatus
    source: RequestSource
    created_at: datetime

    model_config = {"from_attributes": True}


class TransportRequestDetail(BaseModel):
    """Полные данные для overlay карточки."""
    id: uuid.UUID
    number: int
    warehouse: WarehouseRef
    dock: Optional[DockRef] = None
    time_slot_start: datetime
    time_slot_end: datetime
    vehicle_count: int
    recommended_vehicles: Optional[int] = None
    recommended_dock: Optional[DockRef] = None
    recommended_slot_start: Optional[datetime] = None
    recommendation_reason: Optional[str] = None
    execution_status: ExecutionStatus
    confirmation_status: ConfirmationStatus
    source: RequestSource
    created_at: datetime
    events: list[TransportRequestEventOut]

    model_config = {"from_attributes": True}


class TransportRequestCreate(BaseModel):
    warehouse_id: uuid.UUID
    dock_id: Optional[uuid.UUID] = None
    time_slot_start: Optional[datetime] = None
    time_slot_end: Optional[datetime] = None
    vehicle_count: Optional[int] = None  # default = max(deficit, 1)


class TransportRequestFieldsPatch(BaseModel):
    vehicle_count: Optional[int] = None
    dock_id: Optional[uuid.UUID] = None
    time_slot_start: Optional[datetime] = None
    time_slot_end: Optional[datetime] = None
```

- [ ] **Step 2: Создай `schemas/transport_request_event.py`.**

```python
# backend/app/schemas/transport_request_event.py
import uuid
from datetime import datetime

from pydantic import BaseModel

from app.models.transport_request_event import EventActor, EventType


class TransportRequestEventOut(BaseModel):
    id: uuid.UUID
    created_at: datetime
    event_type: EventType
    actor: EventActor
    payload: dict

    model_config = {"from_attributes": True}
```

- [ ] **Step 3: Замени `schemas/dashboard.py` целиком — новая структура без deviations.**

```python
# backend/app/schemas/dashboard.py
import uuid
from datetime import datetime
from typing import Literal, Optional

from pydantic import BaseModel


Priority = Literal["high", "medium", "low"]


class WarehouseRow(BaseModel):
    id: uuid.UUID
    name: str
    priority: Priority
    predicted_volume: float
    required_vehicles: int
    ordered_vehicles: int
    deficit: int
    risk_slot_start: Optional[datetime] = None


class DashboardInfo(BaseModel):
    warehouses_count: int
    total_required_vehicles: int
    pending_confirmation_count: int


class DashboardOverview(BaseModel):
    info: DashboardInfo
    warehouses: list[WarehouseRow]
```

- [ ] **Step 4: Создай `schemas/dock_grid.py`.**

```python
# backend/app/schemas/dock_grid.py
import uuid
from typing import Literal, Optional

from pydantic import BaseModel


CellState = Literal["free", "occupied", "planned", "recommended"]


class GridCell(BaseModel):
    hour: int  # 12..19
    state: CellState
    request_id: Optional[uuid.UUID] = None


class GridDock(BaseModel):
    id: uuid.UUID
    name: str
    cells: list[GridCell]


class DockGridInfo(BaseModel):
    busy_docks: int
    total_docks: int
    deficit: int
    pending_count: int


class DockGridResponse(BaseModel):
    warehouse: dict  # {"id": uuid, "name": str}
    info: DockGridInfo
    docks: list[GridDock]
```

- [ ] **Step 5: Сверь, что код всё ещё импортируется.**

Run:
```bash
cd backend && python -c "from app.schemas.transport_request import TransportRequestRow, TransportRequestDetail; from app.schemas.dashboard import DashboardOverview; from app.schemas.dock_grid import DockGridResponse; print('ok')"
```

Expected: `ok`. Если ошибка — починить и повторить.

- [ ] **Step 6: Commit.**

```bash
git add backend/app/schemas/
git commit -m "$(cat <<'EOF'
feat(backend): Pydantic schemas for new dashboard / requests / dock grid

- DashboardOverview с info + warehouses (priority, deficit, risk_slot_start)
- TransportRequestRow / TransportRequestDetail с двухосевыми статусами,
  source, recommendation
- TransportRequestEventOut для лога событий
- DockGridResponse для grid доки × часы

Co-Authored-By: Claude Opus 4.6 (1M context) <noreply@anthropic.com>
EOF
)"
```

---

## Phase 2 — Backend services & routers

### Task 5: Update transport_planner — рекомендации и события

**Files:**
- Modify: `backend/app/services/transport_planner.py`
- Create: `backend/app/services/recommendations.py`

- [ ] **Step 1: Создай `backend/app/services/recommendations.py` — генератор `recommendation_reason`.**

```python
# backend/app/services/recommendations.py
def build_recommendation_reason(
    *,
    deficit: int,
    overflow_risk: bool,
    free_slot_available: bool,
) -> str:
    """Rule-based текст причины рекомендации.

    Триггеры:
      - deficit > 0          → дефицит транспорта
      - overflow_risk        → риск переполнения
      - free_slot_available  → есть свободный слот в доке
    """
    if overflow_risk and deficit > 0 and free_slot_available:
        return "риск переполнения склада и доступный слот в доке"
    if overflow_risk and deficit > 0:
        return "риск переполнения склада и дефицит транспорта"
    if overflow_risk:
        return "риск переполнения склада"
    if deficit > 0:
        return "дефицит транспорта на складе"
    return "оптимизация загрузки доков"
```

- [ ] **Step 2: Расширь `transport_planner.build_requests` — добавь `predicted_volume` в каждый dict (уже сделано в Task 1 step 3, проверь).**

Run: `grep -n "predicted_volume" backend/app/services/transport_planner.py`
Expected: видно строку `"predicted_volume": total_volume,` внутри `build_requests`.

- [ ] **Step 3: Commit.**

```bash
git add backend/app/services/recommendations.py backend/app/services/transport_planner.py
git commit -m "$(cat <<'EOF'
feat(backend): rule-based recommendation reason generator

Causes derived from (deficit, overflow_risk, free_slot_available)
flags. Used by scheduler when creating auto requests.

Co-Authored-By: Claude Opus 4.6 (1M context) <noreply@anthropic.com>
EOF
)"
```

---

### Task 6: Update scheduler — новые поля + execution_status tick

**Files:**
- Modify: `backend/app/scheduler.py`
- Create: `backend/app/services/request_lifecycle.py`

- [ ] **Step 1: Создай сервис `request_lifecycle.py` — пересчёт `execution_status` по времени.**

```python
# backend/app/services/request_lifecycle.py
import logging
from datetime import datetime, timedelta

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import (
    ConfirmationStatus,
    EventActor,
    EventType,
    ExecutionStatus,
    TransportRequest,
    TransportRequestEvent,
)

logger = logging.getLogger(__name__)

COMPLETING_TAIL = timedelta(minutes=15)


def _next_status(req: TransportRequest, now: datetime) -> ExecutionStatus | None:
    """Return new execution_status if it should change, else None."""
    if req.confirmation_status != ConfirmationStatus.confirmed:
        return None

    current = req.execution_status
    if now < req.time_slot_start:
        target = ExecutionStatus.scheduled
    elif now < req.time_slot_end - COMPLETING_TAIL:
        target = ExecutionStatus.in_progress
    elif now < req.time_slot_end:
        target = ExecutionStatus.completing
    else:
        target = ExecutionStatus.completed

    return target if target != current else None


_TRANSITION_EVENT = {
    ExecutionStatus.scheduled: EventType.scheduled,
    ExecutionStatus.in_progress: EventType.started,
    ExecutionStatus.completing: None,  # промежуточное, без события
    ExecutionStatus.completed: EventType.completed,
}


async def tick_execution_statuses(session: AsyncSession) -> int:
    """Recalculate execution_status for all confirmed requests. Returns count of changes."""
    now = datetime.utcnow()
    rows = (await session.execute(
        select(TransportRequest).where(
            TransportRequest.confirmation_status == ConfirmationStatus.confirmed,
            TransportRequest.execution_status != ExecutionStatus.completed,
        )
    )).scalars().all()

    changes = 0
    for req in rows:
        new_status = _next_status(req, now)
        if new_status is None:
            continue
        req.execution_status = new_status
        evt_type = _TRANSITION_EVENT.get(new_status)
        if evt_type is not None:
            session.add(TransportRequestEvent(
                request_id=req.id,
                event_type=evt_type,
                actor=EventActor.system,
                payload={},
            ))
        changes += 1

    if changes:
        await session.commit()
    logger.info("execution_status tick: %d transitions", changes)
    return changes
```

- [ ] **Step 2: Перепиши `scheduler.py::forecast_and_plan_cycle` так, чтобы новые заявки создавались с новыми полями + событиями `created` и `recommended`. Также добавь второй job для `tick_execution_statuses`.**

```python
# backend/app/scheduler.py
import logging
from datetime import datetime, timedelta

from sqlalchemy import delete, func, select
from apscheduler.schedulers.asyncio import AsyncIOScheduler

from app.config import settings
from app.database import async_session
from app.services.forecast_service import run_forecast
from app.services.transport_planner import build_requests, find_free_dock
from app.services.recommendations import build_recommendation_reason
from app.services.request_lifecycle import tick_execution_statuses
from app.models import (
    ConfirmationStatus,
    EventActor,
    EventType,
    ExecutionStatus,
    Forecast,
    RequestSource,
    Route,
    ShipmentFact,
    TransportRequest,
    TransportRequestEvent,
    Warehouse,
)

logger = logging.getLogger(__name__)

scheduler = AsyncIOScheduler()


async def forecast_and_plan_cycle():
    """Full cycle: run forecasts -> build transport requests -> save to DB."""
    logger.info("Starting forecast & planning cycle")
    async with async_session() as session:
        # Cleanup old forecasts
        cutoff = datetime.utcnow() - timedelta(hours=24)
        await session.execute(delete(Forecast).where(Forecast.created_at < cutoff))

        forecasts = await run_forecast(session)

        route_map = dict(
            (await session.execute(select(Route.id, Route.warehouse_id))).all()
        )

        forecast_dicts = []
        for f in forecasts:
            warehouse_id = route_map[f.route_id]
            forecast_dicts.append({
                "warehouse_id": warehouse_id,
                "route_id": f.route_id,
                "timestamp": f.timestamp,
                "predicted_volume": f.predicted_volume,
            })

        planned = build_requests(
            forecast_dicts,
            truck_capacity=settings.truck_capacity,
            slot_hours=settings.planning_horizon_hours,
        )

        created_count = 0
        updated_count = 0
        for req_data in planned:
            existing = (await session.execute(
                select(TransportRequest).where(
                    TransportRequest.warehouse_id == req_data["warehouse_id"],
                    TransportRequest.time_slot_start == req_data["time_slot_start"],
                    TransportRequest.source == RequestSource.auto,
                    TransportRequest.confirmation_status == ConfirmationStatus.pending,
                )
            )).scalar_one_or_none()

            if existing is not None:
                existing.vehicle_count = req_data["vehicle_count"]
                existing.recommended_vehicles = req_data["vehicle_count"]
                updated_count += 1
                continue

            dock_id = await find_free_dock(
                session,
                req_data["warehouse_id"],
                req_data["time_slot_start"],
                req_data["time_slot_end"],
            )
            free_slot = dock_id is not None

            # MVP: overflow_risk всегда False — отдельного per-warehouse прогноза
            # загрузки хранения у нас сейчас нет, причина рекомендации строится
            # только по deficit + free_slot_available.
            reason = build_recommendation_reason(
                deficit=req_data["vehicle_count"],
                overflow_risk=False,
                free_slot_available=free_slot,
            )

            req = TransportRequest(
                warehouse_id=req_data["warehouse_id"],
                dock_id=dock_id,
                time_slot_start=req_data["time_slot_start"],
                time_slot_end=req_data["time_slot_end"],
                vehicle_count=req_data["vehicle_count"],
                execution_status=ExecutionStatus.pending,
                confirmation_status=ConfirmationStatus.pending,
                source=RequestSource.auto,
                recommended_vehicles=req_data["vehicle_count"],
                recommended_dock_id=dock_id,
                recommended_slot_start=req_data["time_slot_start"],
                recommendation_reason=reason,
            )
            session.add(req)
            await session.flush()

            session.add(TransportRequestEvent(
                request_id=req.id,
                event_type=EventType.created,
                actor=EventActor.system,
                payload={},
            ))
            session.add(TransportRequestEvent(
                request_id=req.id,
                event_type=EventType.recommended,
                actor=EventActor.system,
                payload={
                    "vehicles": req_data["vehicle_count"],
                    "dock_id": str(dock_id) if dock_id else None,
                    "slot_start": req_data["time_slot_start"].isoformat(),
                    "reason": reason,
                },
            ))
            created_count += 1

        # Recalculate current_load (kept for compatibility — даже если в новом UI не используется)
        load_cutoff = datetime.utcnow() - timedelta(hours=2)
        load_rows = (await session.execute(
            select(Route.warehouse_id, func.sum(ShipmentFact.actual_volume))
            .join(Route, ShipmentFact.route_id == Route.id)
            .where(ShipmentFact.timestamp >= load_cutoff)
            .group_by(Route.warehouse_id)
        )).all()

        load_by_warehouse = {warehouse_id: int(total) for warehouse_id, total in load_rows}
        if load_by_warehouse:
            warehouse_rows = (await session.execute(
                select(Warehouse).where(Warehouse.id.in_(load_by_warehouse.keys()))
            )).scalars().all()
            for warehouse in warehouse_rows:
                warehouse.current_load = load_by_warehouse.get(warehouse.id, 0)

        await session.commit()
        logger.info(
            "Transport requests: %d created, %d updated", created_count, updated_count
        )


async def execution_status_tick():
    async with async_session() as session:
        await tick_execution_statuses(session)


def start_scheduler():
    scheduler.add_job(
        forecast_and_plan_cycle,
        "interval",
        minutes=settings.forecast_interval_minutes,
        id="forecast_cycle",
        replace_existing=True,
    )
    scheduler.add_job(
        execution_status_tick,
        "interval",
        minutes=settings.status_tick_minutes,
        id="execution_status_tick",
        replace_existing=True,
    )
    scheduler.start()
    logger.info(
        "Scheduler started — forecast every %d min, status tick every %d min",
        settings.forecast_interval_minutes,
        settings.status_tick_minutes,
    )


def stop_scheduler():
    scheduler.shutdown(wait=False)
```

- [ ] **Step 3: Добавь `status_tick_minutes` в `app/config.py`.**

```python
# backend/app/config.py
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    database_url: str = "postgresql+asyncpg://wildhack:wildhack@db:5432/wildhack"
    truck_capacity: int = 50
    forecast_interval_minutes: int = 30
    planning_horizon_hours: int = 2
    overflow_threshold_percent: int = 85
    deficit_alert_threshold: int = 3
    status_tick_minutes: int = 5

    model_config = {"env_file": ".env"}


settings = Settings()
```

- [ ] **Step 4: Поднять контейнер и проверить что планировщик стартует без ошибок.**

Run:
```bash
docker compose up -d backend
docker compose logs --tail=50 backend
```

Expected: в логах видно `Scheduler started — forecast every 30 min, status tick every 5 min`. Нет traceback-ов про неизвестные импорты или enum-ы.

- [ ] **Step 5: Commit.**

```bash
git add backend/app/scheduler.py backend/app/services/request_lifecycle.py backend/app/config.py
git commit -m "$(cat <<'EOF'
feat(backend): scheduler creates auto requests with recommendations + events

- forecast_and_plan_cycle создаёт TransportRequest с
  recommended_*, recommendation_reason, source=auto и пишет
  события created + recommended.
- Новый job execution_status_tick: каждые STATUS_TICK_MINUTES
  пересчитывает execution_status по времени
  (pending → scheduled → in_progress → completing → completed)
- find_free_dock больше не требует dock_schedules

Co-Authored-By: Claude Opus 4.6 (1M context) <noreply@anthropic.com>
EOF
)"
```

---

### Task 7: Rewrite dashboard router

**Files:**
- Modify: `backend/app/routers/dashboard.py`
- Create: `backend/app/services/dashboard_query.py`

- [ ] **Step 1: Создай `services/dashboard_query.py` — вычисление priority и risk_slot.**

```python
# backend/app/services/dashboard_query.py
import math
import uuid
from collections import defaultdict
from datetime import datetime, timedelta
from typing import Literal, Optional

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.models import (
    ConfirmationStatus,
    Forecast,
    Route,
    TransportRequest,
    Warehouse,
)


Priority = Literal["high", "medium", "low"]


def compute_priority(deficit: int) -> Priority:
    if deficit >= settings.deficit_alert_threshold:
        return "high"
    if deficit > 0:
        return "medium"
    return "low"


async def build_dashboard_rows(session: AsyncSession) -> tuple[list[dict], dict]:
    """Возвращает (warehouses_rows, info_dict).

    Для каждого склада считает:
      predicted_volume, required_vehicles, ordered_vehicles, deficit,
      priority, risk_slot_start.
    """
    warehouses = (await session.execute(
        select(Warehouse).order_by(Warehouse.name)
    )).scalars().all()

    now = datetime.utcnow()
    horizon_end = now + timedelta(hours=settings.planning_horizon_hours)

    # Соберём прогнозы по складам, агрегированные по слотам
    route_map = dict(
        (await session.execute(select(Route.id, Route.warehouse_id))).all()
    )
    forecasts = (await session.execute(
        select(Forecast).where(
            Forecast.timestamp >= now,
            Forecast.timestamp <= horizon_end,
        )
    )).scalars().all()

    # warehouse_id -> slot_start -> sum(predicted_volume)
    by_wh_slot: dict[uuid.UUID, dict[datetime, float]] = defaultdict(lambda: defaultdict(float))
    for f in forecasts:
        wh_id = route_map.get(f.route_id)
        if wh_id is None:
            continue
        slot_start = _slot_key(f.timestamp, settings.planning_horizon_hours)
        by_wh_slot[wh_id][slot_start] += f.predicted_volume

    # Заявки, уже подтверждённые в горизонте
    confirmed_rows = (await session.execute(
        select(
            TransportRequest.warehouse_id,
            TransportRequest.time_slot_start,
            TransportRequest.vehicle_count,
        ).where(
            TransportRequest.confirmation_status == ConfirmationStatus.confirmed,
            TransportRequest.time_slot_start >= now,
            TransportRequest.time_slot_start <= horizon_end,
        )
    )).all()

    confirmed_by_wh_slot: dict[uuid.UUID, dict[datetime, int]] = defaultdict(lambda: defaultdict(int))
    for wh_id, slot_start, vc in confirmed_rows:
        confirmed_by_wh_slot[wh_id][slot_start] += vc

    rows = []
    total_required = 0
    for wh in warehouses:
        slots = by_wh_slot.get(wh.id, {})
        # Сумма по горизонту
        total_predicted = sum(slots.values())
        required = math.ceil(total_predicted / settings.truck_capacity) if total_predicted > 0 else 0
        ordered = sum(confirmed_by_wh_slot.get(wh.id, {}).values())
        deficit = max(0, required - ordered)
        priority = compute_priority(deficit)

        # risk_slot_start: первый слот в горизонте, где (per-slot required) > (per-slot ordered)
        risk_slot: Optional[datetime] = None
        for slot_start, slot_volume in sorted(slots.items()):
            slot_required = math.ceil(slot_volume / settings.truck_capacity)
            slot_ordered = confirmed_by_wh_slot.get(wh.id, {}).get(slot_start, 0)
            if slot_required > slot_ordered:
                risk_slot = slot_start
                break

        rows.append({
            "id": wh.id,
            "name": wh.name,
            "priority": priority,
            "predicted_volume": round(total_predicted, 1),
            "required_vehicles": required,
            "ordered_vehicles": ordered,
            "deficit": deficit,
            "risk_slot_start": risk_slot,
        })
        total_required += required

    pending_count = (await session.execute(
        select(TransportRequest).where(
            TransportRequest.confirmation_status == ConfirmationStatus.pending,
        )
    )).scalars().all()

    info = {
        "warehouses_count": len(warehouses),
        "total_required_vehicles": total_required,
        "pending_confirmation_count": len(pending_count),
    }
    return rows, info


def _slot_key(timestamp: datetime, slot_hours: int) -> datetime:
    hour = (timestamp.hour // slot_hours) * slot_hours
    return timestamp.replace(hour=hour, minute=0, second=0, microsecond=0)
```

- [ ] **Step 2: Перепиши `routers/dashboard.py` — только `/overview`, без `/deviations`.**

```python
# backend/app/routers/dashboard.py
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.schemas.dashboard import DashboardInfo, DashboardOverview, WarehouseRow
from app.services.dashboard_query import build_dashboard_rows

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])


@router.get("/overview", response_model=DashboardOverview)
async def overview(db: AsyncSession = Depends(get_db)):
    rows, info = await build_dashboard_rows(db)
    return DashboardOverview(
        info=DashboardInfo(**info),
        warehouses=[WarehouseRow(**r) for r in rows],
    )
```

- [ ] **Step 3: Smoke-check.**

Run:
```bash
docker compose restart backend
sleep 2
curl -s http://localhost:8000/api/dashboard/overview | python -m json.tool | head -40
```

Expected: JSON с полем `info` (warehouses_count, total_required_vehicles, pending_confirmation_count) и `warehouses` (массив с полями `priority`, `predicted_volume`, `required_vehicles`, `ordered_vehicles`, `deficit`, `risk_slot_start`).

- [ ] **Step 4: Commit.**

```bash
git add backend/app/services/dashboard_query.py backend/app/routers/dashboard.py
git commit -m "$(cat <<'EOF'
feat(backend): rewrite /api/dashboard/overview for new design

- New response shape: { info, warehouses[] }
- Per-warehouse: priority (deficit-based), predicted_volume,
  required/ordered/deficit, risk_slot_start (earliest slot
  where required > ordered).
- /deviations endpoint dropped (no Deviations screen in design)

Co-Authored-By: Claude Opus 4.6 (1M context) <noreply@anthropic.com>
EOF
)"
```

---

### Task 8: Rewrite transport_requests router

**Files:**
- Modify: `backend/app/routers/transport_requests.py`
- Create: `backend/app/services/request_actions.py`

- [ ] **Step 1: Создай `services/request_actions.py` — действия с заявкой + запись событий.**

```python
# backend/app/services/request_actions.py
import uuid
from datetime import datetime, timedelta
from typing import Optional

from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.config import settings
from app.models import (
    ConfirmationStatus,
    EventActor,
    EventType,
    ExecutionStatus,
    RequestSource,
    TransportRequest,
    TransportRequestEvent,
)
from app.services.transport_planner import find_free_dock


async def get_request_or_404(session: AsyncSession, request_id: uuid.UUID) -> TransportRequest:
    req = (await session.execute(
        select(TransportRequest)
        .where(TransportRequest.id == request_id)
        .options(selectinload(TransportRequest.events))
    )).scalar_one_or_none()
    if req is None:
        raise HTTPException(404, "Transport request not found")
    return req


async def patch_fields(
    session: AsyncSession,
    req: TransportRequest,
    *,
    vehicle_count: Optional[int],
    dock_id: Optional[uuid.UUID],
    time_slot_start: Optional[datetime],
    time_slot_end: Optional[datetime],
) -> TransportRequest:
    changes: list[tuple[str, object, object]] = []

    if vehicle_count is not None and vehicle_count != req.vehicle_count:
        changes.append(("vehicle_count", req.vehicle_count, vehicle_count))
        req.vehicle_count = vehicle_count
    if dock_id is not None and dock_id != req.dock_id:
        changes.append(("dock_id", str(req.dock_id) if req.dock_id else None, str(dock_id)))
        req.dock_id = dock_id
    if time_slot_start is not None and time_slot_start != req.time_slot_start:
        changes.append(("time_slot_start", req.time_slot_start.isoformat(), time_slot_start.isoformat()))
        req.time_slot_start = time_slot_start
    if time_slot_end is not None and time_slot_end != req.time_slot_end:
        changes.append(("time_slot_end", req.time_slot_end.isoformat(), time_slot_end.isoformat()))
        req.time_slot_end = time_slot_end

    if not changes:
        return req

    if req.source == RequestSource.auto:
        req.source = RequestSource.auto_edited

    for field, before, after in changes:
        session.add(TransportRequestEvent(
            request_id=req.id,
            event_type=EventType.field_changed,
            actor=EventActor.dispatcher,
            payload={"field": field, "from": before, "to": after},
        ))

    await session.commit()
    await session.refresh(req)
    return req


async def confirm(session: AsyncSession, req: TransportRequest) -> TransportRequest:
    if req.confirmation_status == ConfirmationStatus.confirmed:
        return req
    req.confirmation_status = ConfirmationStatus.confirmed
    if req.execution_status == ExecutionStatus.pending and datetime.utcnow() < req.time_slot_start:
        req.execution_status = ExecutionStatus.scheduled
        session.add(TransportRequestEvent(
            request_id=req.id, event_type=EventType.scheduled,
            actor=EventActor.system, payload={},
        ))
    session.add(TransportRequestEvent(
        request_id=req.id, event_type=EventType.confirmed,
        actor=EventActor.dispatcher, payload={},
    ))
    await session.commit()
    await session.refresh(req)
    return req


async def reject(session: AsyncSession, req: TransportRequest) -> TransportRequest:
    if req.confirmation_status == ConfirmationStatus.rejected:
        return req
    req.confirmation_status = ConfirmationStatus.rejected
    session.add(TransportRequestEvent(
        request_id=req.id, event_type=EventType.rejected,
        actor=EventActor.dispatcher, payload={},
    ))
    await session.commit()
    await session.refresh(req)
    return req


async def create_quick(
    session: AsyncSession,
    *,
    warehouse_id: uuid.UUID,
    time_slot_start: Optional[datetime],
    time_slot_end: Optional[datetime],
    vehicle_count: Optional[int],
    dock_id: Optional[uuid.UUID],
) -> TransportRequest:
    """Quick create from dashboard или ручное создание."""
    if time_slot_start is None:
        # ближайший «круглый» 2-часовой слот
        now = datetime.utcnow()
        slot_hours = settings.planning_horizon_hours
        hour = (now.hour // slot_hours) * slot_hours + slot_hours
        time_slot_start = now.replace(hour=hour % 24, minute=0, second=0, microsecond=0)
        if hour >= 24:
            time_slot_start = time_slot_start + timedelta(days=1)
    if time_slot_end is None:
        time_slot_end = time_slot_start + timedelta(hours=settings.planning_horizon_hours)
    if vehicle_count is None:
        vehicle_count = 1
    if dock_id is None:
        dock_id = await find_free_dock(session, warehouse_id, time_slot_start, time_slot_end)

    req = TransportRequest(
        warehouse_id=warehouse_id,
        dock_id=dock_id,
        time_slot_start=time_slot_start,
        time_slot_end=time_slot_end,
        vehicle_count=vehicle_count,
        execution_status=ExecutionStatus.pending,
        confirmation_status=ConfirmationStatus.pending,
        source=RequestSource.manual,
    )
    session.add(req)
    await session.flush()

    session.add(TransportRequestEvent(
        request_id=req.id, event_type=EventType.created,
        actor=EventActor.dispatcher, payload={},
    ))
    await session.commit()
    await session.refresh(req)
    return req
```

- [ ] **Step 2: Перепиши `routers/transport_requests.py` целиком.**

```python
# backend/app/routers/transport_requests.py
import uuid
from datetime import datetime
from typing import Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.database import get_db
from app.models import (
    ConfirmationStatus,
    Dock,
    ExecutionStatus,
    TransportRequest,
    Warehouse,
)
from app.schemas.transport_request import (
    DockRef,
    TransportRequestCreate,
    TransportRequestDetail,
    TransportRequestFieldsPatch,
    TransportRequestRow,
    WarehouseRef,
)
from app.schemas.transport_request_event import TransportRequestEventOut
from app.services.request_actions import (
    confirm,
    create_quick,
    get_request_or_404,
    patch_fields,
    reject,
)

router = APIRouter(prefix="/api/transport-requests", tags=["transport-requests"])


def _to_row(req: TransportRequest, warehouses: dict, docks: dict) -> TransportRequestRow:
    wh = warehouses.get(req.warehouse_id)
    dk = docks.get(req.dock_id) if req.dock_id else None
    return TransportRequestRow(
        id=req.id,
        number=req.number,
        warehouse=WarehouseRef(id=wh.id, name=wh.name),
        dock=DockRef(id=dk.id, name=dk.name) if dk else None,
        time_slot_start=req.time_slot_start,
        time_slot_end=req.time_slot_end,
        recommended_vehicles=req.recommended_vehicles,
        vehicle_count=req.vehicle_count,
        execution_status=req.execution_status,
        confirmation_status=req.confirmation_status,
        source=req.source,
        created_at=req.created_at,
    )


@router.get("", response_model=list[TransportRequestRow])
async def list_requests(
    warehouse_id: Optional[uuid.UUID] = Query(None),
    execution_status: Optional[ExecutionStatus] = Query(None),
    confirmation_status: Optional[ConfirmationStatus] = Query(None),
    limit: int = Query(100, le=500),
    offset: int = Query(0),
    db: AsyncSession = Depends(get_db),
):
    q = select(TransportRequest).order_by(TransportRequest.created_at.desc())
    if warehouse_id:
        q = q.where(TransportRequest.warehouse_id == warehouse_id)
    if execution_status:
        q = q.where(TransportRequest.execution_status == execution_status)
    if confirmation_status:
        q = q.where(TransportRequest.confirmation_status == confirmation_status)
    q = q.limit(limit).offset(offset)
    requests = (await db.execute(q)).scalars().all()

    wh_ids = {r.warehouse_id for r in requests}
    dock_ids = {r.dock_id for r in requests if r.dock_id}
    warehouses = {
        w.id: w for w in (await db.execute(
            select(Warehouse).where(Warehouse.id.in_(wh_ids))
        )).scalars().all()
    }
    docks = {
        d.id: d for d in (await db.execute(
            select(Dock).where(Dock.id.in_(dock_ids))
        )).scalars().all()
    } if dock_ids else {}

    return [_to_row(r, warehouses, docks) for r in requests]


@router.get("/{request_id}", response_model=TransportRequestDetail)
async def get_request(request_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    req = await get_request_or_404(db, request_id)
    wh = await db.get(Warehouse, req.warehouse_id)
    dk = await db.get(Dock, req.dock_id) if req.dock_id else None
    rec_dk = await db.get(Dock, req.recommended_dock_id) if req.recommended_dock_id else None

    return TransportRequestDetail(
        id=req.id,
        number=req.number,
        warehouse=WarehouseRef(id=wh.id, name=wh.name),
        dock=DockRef(id=dk.id, name=dk.name) if dk else None,
        time_slot_start=req.time_slot_start,
        time_slot_end=req.time_slot_end,
        vehicle_count=req.vehicle_count,
        recommended_vehicles=req.recommended_vehicles,
        recommended_dock=DockRef(id=rec_dk.id, name=rec_dk.name) if rec_dk else None,
        recommended_slot_start=req.recommended_slot_start,
        recommendation_reason=req.recommendation_reason,
        execution_status=req.execution_status,
        confirmation_status=req.confirmation_status,
        source=req.source,
        created_at=req.created_at,
        events=[TransportRequestEventOut.model_validate(e) for e in req.events],
    )


@router.post("", response_model=TransportRequestDetail, status_code=201)
async def create_request(body: TransportRequestCreate, db: AsyncSession = Depends(get_db)):
    req = await create_quick(
        db,
        warehouse_id=body.warehouse_id,
        time_slot_start=body.time_slot_start,
        time_slot_end=body.time_slot_end,
        vehicle_count=body.vehicle_count,
        dock_id=body.dock_id,
    )
    return await get_request(req.id, db)


@router.patch("/{request_id}/fields", response_model=TransportRequestDetail)
async def patch_request_fields(
    request_id: uuid.UUID,
    body: TransportRequestFieldsPatch,
    db: AsyncSession = Depends(get_db),
):
    req = await get_request_or_404(db, request_id)
    await patch_fields(
        db, req,
        vehicle_count=body.vehicle_count,
        dock_id=body.dock_id,
        time_slot_start=body.time_slot_start,
        time_slot_end=body.time_slot_end,
    )
    return await get_request(request_id, db)


@router.post("/{request_id}/confirm", response_model=TransportRequestDetail)
async def confirm_request(request_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    req = await get_request_or_404(db, request_id)
    await confirm(db, req)
    return await get_request(request_id, db)


@router.post("/{request_id}/reject", response_model=TransportRequestDetail)
async def reject_request(request_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    req = await get_request_or_404(db, request_id)
    await reject(db, req)
    return await get_request(request_id, db)


@router.post("/batch-auto", response_model=list[TransportRequestRow])
async def batch_auto(db: AsyncSession = Depends(get_db)):
    """Trigger auto creation cycle on demand (используется CTA "перейти к формированию")."""
    from app.scheduler import forecast_and_plan_cycle
    await forecast_and_plan_cycle()
    return await list_requests(db=db)
```

- [ ] **Step 3: Smoke-check всех endpoints.**

Run:
```bash
docker compose restart backend
sleep 3

# list
curl -s http://localhost:8000/api/transport-requests | python -m json.tool | head -30

# создать вручную
WH_ID=$(curl -s http://localhost:8000/api/dashboard/overview | python -c "import sys, json; print(json.load(sys.stdin)['warehouses'][0]['id'])")
curl -s -X POST http://localhost:8000/api/transport-requests \
  -H "Content-Type: application/json" \
  -d "{\"warehouse_id\": \"$WH_ID\", \"vehicle_count\": 2}" | python -m json.tool

# get конкретной
REQ_ID=$(curl -s http://localhost:8000/api/transport-requests | python -c "import sys, json; print(json.load(sys.stdin)[0]['id'])")
curl -s http://localhost:8000/api/transport-requests/$REQ_ID | python -m json.tool

# confirm
curl -s -X POST http://localhost:8000/api/transport-requests/$REQ_ID/confirm | python -m json.tool | head -20
```

Expected: каждый запрос возвращает 200 + JSON с правильной формой; в `events` появляются записи `created`, `confirmed`.

- [ ] **Step 4: Commit.**

```bash
git add backend/app/routers/transport_requests.py backend/app/services/request_actions.py
git commit -m "$(cat <<'EOF'
feat(backend): rewrite /api/transport-requests for new design

- GET / : rows with warehouse/dock refs and two-axis statuses
- GET /:id : detail with recommended_dock + events log
- POST / : quick-create (defaults to next slot, deficit, free dock)
- PATCH /:id/fields : update with field_changed events,
  source auto -> auto_edited
- POST /:id/confirm : confirm + scheduled event
- POST /:id/reject : reject
- POST /batch-auto : trigger forecast cycle on demand

Co-Authored-By: Claude Opus 4.6 (1M context) <noreply@anthropic.com>
EOF
)"
```

---

### Task 9: Add /dock-grid endpoint to warehouses router

**Files:**
- Modify: `backend/app/routers/warehouses.py`
- Create: `backend/app/services/dock_grid.py`

- [ ] **Step 1: Создай `services/dock_grid.py` — построение grid.**

```python
# backend/app/services/dock_grid.py
import uuid
from datetime import datetime, time, timedelta
from typing import Optional

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import (
    ConfirmationStatus,
    Dock,
    RequestSource,
    TransportRequest,
    Warehouse,
)

GRID_HOURS = list(range(12, 20))  # 12..19 включительно — 8 колонок
COMPLETING_LOOKBACK = timedelta(hours=2)


async def build_dock_grid(
    session: AsyncSession,
    warehouse_id: uuid.UUID,
    grid_date: Optional[datetime] = None,
) -> dict:
    wh = await session.get(Warehouse, warehouse_id)
    if wh is None:
        from fastapi import HTTPException
        raise HTTPException(404, "Warehouse not found")

    target_date = (grid_date or datetime.utcnow()).date()
    day_start = datetime.combine(target_date, time(GRID_HOURS[0], 0))
    day_end = datetime.combine(target_date, time(GRID_HOURS[-1] + 1, 0))

    docks = (await session.execute(
        select(Dock).where(Dock.warehouse_id == warehouse_id).order_by(Dock.name)
    )).scalars().all()

    requests = (await session.execute(
        select(TransportRequest).where(
            TransportRequest.warehouse_id == warehouse_id,
            TransportRequest.time_slot_start < day_end,
            TransportRequest.time_slot_end > day_start,
        )
    )).scalars().all()

    # Группируем заявки по dock_id
    by_dock: dict[uuid.UUID, list[TransportRequest]] = {}
    for req in requests:
        if req.dock_id is None:
            continue
        by_dock.setdefault(req.dock_id, []).append(req)

    # И отдельно — рекомендации по recommended_dock_id
    rec_by_dock: dict[uuid.UUID, list[TransportRequest]] = {}
    for req in requests:
        if req.recommended_dock_id and req.recommended_slot_start:
            rec_by_dock.setdefault(req.recommended_dock_id, []).append(req)

    grid_docks = []
    busy_count_now = 0
    now = datetime.utcnow()

    for dock in docks:
        cells = []
        is_busy_now = False
        for hour in GRID_HOURS:
            slot_dt = datetime.combine(target_date, time(hour, 0))
            cell_state = "free"
            cell_request_id: Optional[uuid.UUID] = None

            # Покрывают ли заявки этот час?
            for req in by_dock.get(dock.id, []):
                if req.time_slot_start <= slot_dt < req.time_slot_end:
                    if req.confirmation_status == ConfirmationStatus.confirmed:
                        cell_state = "occupied"
                        cell_request_id = req.id
                    elif (
                        req.confirmation_status == ConfirmationStatus.pending
                        and req.source in (RequestSource.auto, RequestSource.auto_edited)
                    ):
                        if cell_state == "free":  # confirmed побеждает
                            cell_state = "planned"
                            cell_request_id = req.id
                    break

            # Рекомендация перекрывает только free
            if cell_state == "free":
                for req in rec_by_dock.get(dock.id, []):
                    if req.recommended_slot_start and \
                       req.recommended_slot_start <= slot_dt < req.recommended_slot_start + (req.time_slot_end - req.time_slot_start):
                        cell_state = "recommended"
                        cell_request_id = req.id
                        break

            cells.append({
                "hour": hour,
                "state": cell_state,
                "request_id": str(cell_request_id) if cell_request_id else None,
            })

            if cell_state == "occupied" and slot_dt <= now < slot_dt + timedelta(hours=1):
                is_busy_now = True

        if is_busy_now:
            busy_count_now += 1
        grid_docks.append({"id": str(dock.id), "name": dock.name, "cells": cells})

    # Дефицит — берём из dashboard_query (тот же расчёт)
    from app.services.dashboard_query import build_dashboard_rows
    rows, _ = await build_dashboard_rows(session)
    wh_row = next((r for r in rows if r["id"] == warehouse_id), None)
    deficit = wh_row["deficit"] if wh_row else 0

    pending_count = sum(
        1 for r in requests if r.confirmation_status == ConfirmationStatus.pending
    )

    return {
        "warehouse": {"id": str(wh.id), "name": wh.name},
        "info": {
            "busy_docks": busy_count_now,
            "total_docks": len(docks),
            "deficit": deficit,
            "pending_count": pending_count,
        },
        "docks": grid_docks,
    }
```

- [ ] **Step 2: Перепиши `routers/warehouses.py` целиком — оставляем только endpoints, реально нужные новому UI.**

```python
# backend/app/routers/warehouses.py
import uuid
from datetime import datetime
from typing import Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.schemas.dock_grid import DockGridResponse
from app.services.dock_grid import build_dock_grid

router = APIRouter(prefix="/api/warehouses", tags=["warehouses"])


@router.get("/{warehouse_id}/dock-grid", response_model=DockGridResponse)
async def dock_grid(
    warehouse_id: uuid.UUID,
    date: Optional[datetime] = Query(None),
    db: AsyncSession = Depends(get_db),
):
    return await build_dock_grid(db, warehouse_id, grid_date=date)
```

- [ ] **Step 3: Удали `backend/app/schemas/warehouse.py` если он использовался только для удаляемых endpoints.**

Run: `grep -rn "from app.schemas.warehouse" backend/app`
Если ничего, кроме самого файла, не найдено — удали:
```bash
rm backend/app/schemas/warehouse.py
```

- [ ] **Step 4: Smoke-check.**

Run:
```bash
docker compose restart backend
sleep 2
WH_ID=$(curl -s http://localhost:8000/api/dashboard/overview | python -c "import sys, json; print(json.load(sys.stdin)['warehouses'][0]['id'])")
curl -s "http://localhost:8000/api/warehouses/$WH_ID/dock-grid" | python -m json.tool | head -50
```

Expected: JSON c `warehouse`, `info` (busy_docks, total_docks, deficit, pending_count) и `docks[]` (каждый док с массивом `cells[8]`).

- [ ] **Step 5: Commit.**

```bash
git add backend/app/routers/warehouses.py backend/app/services/dock_grid.py
git rm backend/app/schemas/warehouse.py 2>/dev/null || true
git commit -m "$(cat <<'EOF'
feat(backend): /api/warehouses/:id/dock-grid endpoint

Returns a grid of docks × hour-slots (12..19) with cell states
(free / occupied / planned / recommended), derived from
transport_requests. Replaces the previous warehouses listing,
docks listing, and detail endpoints which are no longer used.

Co-Authored-By: Claude Opus 4.6 (1M context) <noreply@anthropic.com>
EOF
)"
```

---

### Task 10: Update seed (DOCKS_PER_WAREHOUSE = 6)

**Files:**
- Modify: `backend/scripts/seed.py`

- [ ] **Step 1: Поменяй константу.**

```python
# backend/scripts/seed.py:14
DOCKS_PER_WAREHOUSE = 6  # подогнано под grid в Figma (12..19 = 8 столбцов × 6 строк)
```

(Остальное в `seed.py` не трогаем — `name = "Склад {office_id}"` уже честное.)

- [ ] **Step 2: Сбрось БД и пересиди (или дай alembic + seed заново).**

Run:
```bash
docker compose down -v && docker compose up -d db
sleep 3
docker compose exec backend alembic upgrade head
docker compose exec backend python -m scripts.seed
```

Expected: сид без ошибок. Должно быть `Seeded N warehouses, N*6 docks, M routes` с уже новым числом доков.

- [ ] **Step 3: Перезапусти бэкенд и убедись, что dashboard и dock-grid работают.**

Run:
```bash
docker compose up -d backend
sleep 3
WH_ID=$(curl -s http://localhost:8000/api/dashboard/overview | python -c "import sys, json; print(json.load(sys.stdin)['warehouses'][0]['id'])")
curl -s "http://localhost:8000/api/warehouses/$WH_ID/dock-grid" | python -c "import sys, json; d=json.load(sys.stdin); print('docks:', len(d['docks']), 'cells per dock:', len(d['docks'][0]['cells']))"
```

Expected: `docks: 6 cells per dock: 8`.

- [ ] **Step 4: Commit.**

```bash
git add backend/scripts/seed.py
git commit -m "$(cat <<'EOF'
chore(backend): bump DOCKS_PER_WAREHOUSE 4 → 6

Подгоняем под grid доки × часы из Figma. Dock count — системное
assumption (физическая инфраструктура склада, в parquet нет).
README обновим в финальной задаче.

Co-Authored-By: Claude Opus 4.6 (1M context) <noreply@anthropic.com>
EOF
)"
```

---

## Phase 3 — Frontend cleanup

### Task 11: Удалить устаревшие файлы фронта

**Files:** удаление, см. список.

- [ ] **Step 1: Удали страницы и компоненты, которых нет в новом дизайне.**

Run:
```bash
cd /Users/miptcapybara/Documents/PROJECTS/ХАКАТОНЫ/WildHack
rm frontend/src/pages/Deviations.tsx
rm frontend/src/pages/Warehouses.tsx
rm frontend/src/pages/RequestCard.tsx
rm -r frontend/src/components/charts
rm frontend/src/components/ui/CapacityBar.tsx
rm frontend/src/components/ui/AlertIndicator.tsx
rm frontend/src/components/ui/FilterChips.tsx
rm frontend/src/components/ui/StatCard.tsx
rm frontend/src/components/ui/StatusBadge.tsx
rm frontend/src/components/ui/DataTable.tsx
rm frontend/src/components/layout/TopBar.tsx
rm frontend/src/hooks/useForecasts.ts
```

(`Dashboard.tsx`, `WarehouseDetail.tsx`, `TransportRequests.tsx` оставляем — будем их переписывать.)

- [ ] **Step 2: Убери `recharts` из `package.json`.**

```bash
cd frontend && npm uninstall recharts
```

- [ ] **Step 3: Проверь, что ничего не сломалось критично.** (Билд скорее всего упадёт — это нормально, мы фиксим в следующих задачах.)

Run: `cd frontend && npx tsc --noEmit 2>&1 | head -30`
Expected: ошибки про отсутствующие импорты в `App.tsx`, `Dashboard.tsx`, `WarehouseDetail.tsx`, `TransportRequests.tsx`. Запиши их — все пофиксим в следующих задачах.

- [ ] **Step 4: Commit.**

```bash
git add -A frontend/
git commit -m "$(cat <<'EOF'
chore(frontend): drop screens / components not in new design

Удаляем Deviations, Warehouses list, RequestCard, графики (charts/),
WB-цветные карточки и таблицы, TopBar, useForecasts.
recharts удалён из package.json. Билд временно сломан — фиксится
в следующих коммитах серии «figma redesign».

Co-Authored-By: Claude Opus 4.6 (1M context) <noreply@anthropic.com>
EOF
)"
```

---

### Task 12: Frontend routing + design tokens + Sidebar + AppLayout

**Files:**
- Modify: `frontend/src/App.tsx`
- Modify: `frontend/src/index.css`
- Modify: `frontend/src/components/layout/Sidebar.tsx`
- Modify: `frontend/src/components/layout/AppLayout.tsx`

- [ ] **Step 1: Замени `index.css` на новые токены + Google Fonts.**

```css
/* frontend/src/index.css */
@import "tailwindcss";

@import url('https://fonts.googleapis.com/css2?family=TikTok+Sans:wght@600;700&family=Roboto+Flex:wght@400;500;600&display=swap');

@theme {
  /* Tokens из Figma */
  --color-primary: #29ab87;
  --color-on-primary: #ffffff;
  --color-on-surface: #171717;
  --color-on-surface-secondary: #696969;
  --color-surface: #f0f0f0;
  --color-surface-container: #ffffff;
  --color-surface-container-dark: #171717;
  --color-surface-hover: #e4e4e4;

  --font-display: "TikTok Sans", system-ui, -apple-system, sans-serif;
  --font-body: "Roboto Flex", system-ui, -apple-system, sans-serif;
}

html, body, #root {
  height: 100%;
}

body {
  font-family: var(--font-body);
  background: var(--color-surface);
  color: var(--color-on-surface);
  -webkit-font-smoothing: antialiased;
}

.headline-1 {
  font-family: var(--font-display);
  font-weight: 700;
  font-size: 32px;
  line-height: 36px;
  letter-spacing: -1.1px;
}

.headline-2 {
  font-family: var(--font-display);
  font-weight: 600;
  font-size: 24px;
  line-height: 28px;
  letter-spacing: -2.2px;
}

.body-1 {
  font-weight: 500;
  font-size: 16px;
  line-height: 20px;
  letter-spacing: -1.9px;
}

::-webkit-scrollbar { width: 6px; height: 6px; }
::-webkit-scrollbar-track { background: transparent; }
::-webkit-scrollbar-thumb { background: var(--color-surface-hover); border-radius: 3px; }
```

- [ ] **Step 2: Перепиши `App.tsx` — три роута.**

```tsx
// frontend/src/App.tsx
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import AppLayout from "./components/layout/AppLayout";
import Dashboard from "./pages/Dashboard";
import WarehouseDetail from "./pages/WarehouseDetail";
import TransportRequests from "./pages/TransportRequests";

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 10_000, refetchInterval: 30_000 } },
});

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/warehouses/:id" element={<WarehouseDetail />} />
            <Route path="/requests" element={<TransportRequests />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
```

- [ ] **Step 3: Перепиши `components/layout/Sidebar.tsx`.**

```tsx
// frontend/src/components/layout/Sidebar.tsx
import { NavLink } from "react-router-dom";
import { ChartBar, Truck, ClipboardText } from "@phosphor-icons/react";

const NAV = [
  { to: "/", icon: ChartBar, label: "Дашборд" },
  { to: "/requests", icon: Truck, label: "Заявки" },
];

export default function Sidebar() {
  return (
    <aside className="w-[104px] flex-shrink-0 p-3 flex flex-col gap-1.5">
      <div className="w-20 h-20 bg-surface-container rounded-2xl flex items-center justify-center">
        <span className="w-7 h-7 rounded-full bg-on-surface" aria-label="logo" />
      </div>

      <div className="w-20 h-56 bg-surface-container rounded-2xl flex flex-col items-center justify-center gap-5">
        {NAV.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === "/"}
            className={({ isActive }) =>
              `transition-colors ${isActive ? "text-primary" : "text-on-surface-secondary hover:text-on-surface"}`
            }
            title={item.label}
          >
            <item.icon size={28} weight="duotone" />
          </NavLink>
        ))}
        {/* Третья иконка пока без действия — см. spec Open questions §1 */}
        <span className="text-on-surface-secondary opacity-40" title="(будущая страница)">
          <ClipboardText size={28} weight="duotone" />
        </span>
      </div>
    </aside>
  );
}
```

- [ ] **Step 4: Замени `AppLayout.tsx` — без TopBar.**

```tsx
// frontend/src/components/layout/AppLayout.tsx
import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar";

export default function AppLayout() {
  return (
    <div className="flex h-screen bg-surface">
      <Sidebar />
      <main className="flex-1 overflow-y-auto">
        <Outlet />
      </main>
    </div>
  );
}
```

- [ ] **Step 5: Запусти dev и зайди на `http://localhost:5173/`.** Страница пока сломана (пустые page-компоненты). Главное — sidebar выглядит как в Figma и шрифты подгрузились.

Run:
```bash
cd frontend && npm run dev
```

Expected: dev server стартует, sidebar виден, шрифты в DevTools показывают TikTok Sans / Roboto Flex.

- [ ] **Step 6: Commit.**

```bash
git add frontend/src/index.css frontend/src/App.tsx \
        frontend/src/components/layout/Sidebar.tsx \
        frontend/src/components/layout/AppLayout.tsx
git commit -m "$(cat <<'EOF'
feat(frontend): new design tokens, sidebar, layout, routing

- index.css: green primary #29ab87, surfaces, TikTok Sans + Roboto Flex
- App.tsx: 3 routes (/, /warehouses/:id, /requests), * → /
- Sidebar: white 104px, no collapse, 3 icons (3rd no-op)
- AppLayout: just sidebar + main, no TopBar (heading lives in pages)

Co-Authored-By: Claude Opus 4.6 (1M context) <noreply@anthropic.com>
EOF
)"
```

---

### Task 13: API types + hooks

**Files:**
- Modify: `frontend/src/api/types.ts`
- Modify: `frontend/src/hooks/useDashboard.ts`
- Modify: `frontend/src/hooks/useWarehouses.ts`
- Modify: `frontend/src/hooks/useTransportRequests.ts`
- Create: `frontend/src/hooks/useWarehouseDockGrid.ts`
- Create: `frontend/src/hooks/useTransportRequest.ts`

- [ ] **Step 1: Замени `api/types.ts` целиком.**

```ts
// frontend/src/api/types.ts
export type Priority = "high" | "medium" | "low";
export type ExecutionStatus =
  | "pending" | "scheduled" | "in_progress" | "completing" | "completed";
export type ConfirmationStatus = "pending" | "confirmed" | "rejected";
export type RequestSource = "auto" | "auto_edited" | "manual";
export type CellState = "free" | "occupied" | "planned" | "recommended";
export type EventType =
  | "created" | "recommended" | "field_changed" | "comment_added"
  | "confirmed" | "rejected" | "scheduled" | "started" | "completed";
export type EventActor = "system" | "dispatcher";

export interface WarehouseRef { id: string; name: string; }
export interface DockRef { id: string; name: string; }

export interface DashboardInfo {
  warehouses_count: number;
  total_required_vehicles: number;
  pending_confirmation_count: number;
}

export interface WarehouseRow {
  id: string;
  name: string;
  priority: Priority;
  predicted_volume: number;
  required_vehicles: number;
  ordered_vehicles: number;
  deficit: number;
  risk_slot_start: string | null;
}

export interface DashboardOverview {
  info: DashboardInfo;
  warehouses: WarehouseRow[];
}

export interface TransportRequestRow {
  id: string;
  number: number;
  warehouse: WarehouseRef;
  dock: DockRef | null;
  time_slot_start: string;
  time_slot_end: string;
  recommended_vehicles: number | null;
  vehicle_count: number;
  execution_status: ExecutionStatus;
  confirmation_status: ConfirmationStatus;
  source: RequestSource;
  created_at: string;
}

export interface TransportRequestEvent {
  id: string;
  created_at: string;
  event_type: EventType;
  actor: EventActor;
  payload: Record<string, unknown>;
}

export interface TransportRequestDetail extends TransportRequestRow {
  recommended_dock: DockRef | null;
  recommended_slot_start: string | null;
  recommendation_reason: string | null;
  events: TransportRequestEvent[];
}

export interface DockGridCell {
  hour: number;
  state: CellState;
  request_id: string | null;
}

export interface DockGridDock {
  id: string;
  name: string;
  cells: DockGridCell[];
}

export interface DockGridInfo {
  busy_docks: number;
  total_docks: number;
  deficit: number;
  pending_count: number;
}

export interface DockGridResponse {
  warehouse: { id: string; name: string };
  info: DockGridInfo;
  docks: DockGridDock[];
}
```

- [ ] **Step 2: Замени `hooks/useDashboard.ts`.**

```ts
// frontend/src/hooks/useDashboard.ts
import { useQuery } from "@tanstack/react-query";
import { fetchJson } from "../api/client";
import type { DashboardOverview } from "../api/types";

export function useDashboardOverview() {
  return useQuery({
    queryKey: ["dashboard", "overview"],
    queryFn: () => fetchJson<DashboardOverview>("/dashboard/overview"),
  });
}
```

- [ ] **Step 3: Замени `hooks/useWarehouses.ts` (только то, что нужно — детали склада через dock-grid)**

```ts
// frontend/src/hooks/useWarehouses.ts
// Намеренно пустой — single warehouse fetching больше не нужен.
// Детали склада живут в useWarehouseDockGrid.
export {};
```

- [ ] **Step 4: Создай `hooks/useWarehouseDockGrid.ts`.**

```ts
// frontend/src/hooks/useWarehouseDockGrid.ts
import { useQuery } from "@tanstack/react-query";
import { fetchJson } from "../api/client";
import type { DockGridResponse } from "../api/types";

export function useWarehouseDockGrid(warehouseId: string | undefined) {
  return useQuery({
    queryKey: ["warehouse", warehouseId, "dock-grid"],
    queryFn: () => fetchJson<DockGridResponse>(`/warehouses/${warehouseId}/dock-grid`),
    enabled: Boolean(warehouseId),
  });
}
```

- [ ] **Step 5: Замени `hooks/useTransportRequests.ts` целиком.**

```ts
// frontend/src/hooks/useTransportRequests.ts
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchJson } from "../api/client";
import type {
  ConfirmationStatus,
  ExecutionStatus,
  TransportRequestDetail,
  TransportRequestRow,
} from "../api/types";

export interface RequestsFilter {
  warehouse_id?: string;
  execution_status?: ExecutionStatus;
  confirmation_status?: ConfirmationStatus;
  limit?: number;
}

export function useTransportRequests(filter: RequestsFilter = {}) {
  const params = new URLSearchParams();
  if (filter.warehouse_id) params.set("warehouse_id", filter.warehouse_id);
  if (filter.execution_status) params.set("execution_status", filter.execution_status);
  if (filter.confirmation_status) params.set("confirmation_status", filter.confirmation_status);
  if (filter.limit) params.set("limit", String(filter.limit));
  const qs = params.toString();
  return useQuery({
    queryKey: ["transport-requests", filter],
    queryFn: () => fetchJson<TransportRequestRow[]>(`/transport-requests${qs ? "?" + qs : ""}`),
  });
}

export function useCreateRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { warehouse_id: string; vehicle_count?: number; dock_id?: string }) =>
      fetchJson<TransportRequestDetail>("/transport-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["transport-requests"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useConfirmRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      fetchJson<TransportRequestDetail>(`/transport-requests/${id}/confirm`, { method: "POST" }),
    onSuccess: (_, id) => {
      qc.invalidateQueries({ queryKey: ["transport-requests"] });
      qc.invalidateQueries({ queryKey: ["transport-request", id] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useRejectRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      fetchJson<TransportRequestDetail>(`/transport-requests/${id}/reject`, { method: "POST" }),
    onSuccess: (_, id) => {
      qc.invalidateQueries({ queryKey: ["transport-requests"] });
      qc.invalidateQueries({ queryKey: ["transport-request", id] });
    },
  });
}

export function usePatchRequestFields() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (args: {
      id: string;
      vehicle_count?: number;
      dock_id?: string;
      time_slot_start?: string;
      time_slot_end?: string;
    }) => {
      const { id, ...body } = args;
      return fetchJson<TransportRequestDetail>(`/transport-requests/${id}/fields`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
    },
    onSuccess: (_, args) => {
      qc.invalidateQueries({ queryKey: ["transport-requests"] });
      qc.invalidateQueries({ queryKey: ["transport-request", args.id] });
    },
  });
}

export function useBatchAuto() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () =>
      fetchJson<TransportRequestRow[]>("/transport-requests/batch-auto", { method: "POST" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["transport-requests"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}
```

- [ ] **Step 6: Создай `hooks/useTransportRequest.ts` (single).**

```ts
// frontend/src/hooks/useTransportRequest.ts
import { useQuery } from "@tanstack/react-query";
import { fetchJson } from "../api/client";
import type { TransportRequestDetail } from "../api/types";

export function useTransportRequest(id: string | undefined) {
  return useQuery({
    queryKey: ["transport-request", id],
    queryFn: () => fetchJson<TransportRequestDetail>(`/transport-requests/${id}`),
    enabled: Boolean(id),
  });
}
```

- [ ] **Step 7: Commit.**

```bash
git add frontend/src/api/types.ts frontend/src/hooks/
git commit -m "$(cat <<'EOF'
feat(frontend): new API types and TanStack Query hooks

- types.ts полностью переписан под новые backend-эндпоинты
- useDashboardOverview под новый формат
- useWarehouseDockGrid (новый)
- useTransportRequests / useTransportRequest + мутации:
  create, confirm, reject, patchFields, batchAuto

Co-Authored-By: Claude Opus 4.6 (1M context) <noreply@anthropic.com>
EOF
)"
```

---

## Phase 4 — Frontend UI components

### Task 14: InfoCard component

**Files:**
- Create: `frontend/src/components/ui/InfoCard.tsx`

- [ ] **Step 1: Создай файл.**

```tsx
// frontend/src/components/ui/InfoCard.tsx
import { ArrowUpRight } from "@phosphor-icons/react";

interface InfoCardProps {
  value: string | number;
  label: string;
  cta?: { label: string; onClick: () => void };
}

export default function InfoCard({ value, label, cta }: InfoCardProps) {
  return (
    <div className="bg-surface-container rounded-2xl p-6 flex flex-col">
      <div className="headline-2 text-on-surface">{value}</div>
      <div className="text-sm text-on-surface-secondary mt-1.5">{label}</div>
      {cta && (
        <button
          onClick={cta.onClick}
          className="mt-3.5 flex items-center justify-center gap-1.5 bg-primary text-on-primary text-sm font-medium rounded-[10px] py-2.5 hover:opacity-90 transition-opacity"
        >
          <ArrowUpRight size={16} weight="bold" />
          {cta.label}
        </button>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Commit.**

```bash
git add frontend/src/components/ui/InfoCard.tsx
git commit -m "feat(frontend): InfoCard component (number + label + green CTA)"
```

---

### Task 15: PriorityPill, StatusText, SourcePill, ArrowButton, CreateRequestButton

**Files:**
- Create: 5 файлов в `frontend/src/components/ui/`.

- [ ] **Step 1: `PriorityPill.tsx`.**

```tsx
// frontend/src/components/ui/PriorityPill.tsx
import type { Priority } from "../../api/types";

const LABELS: Record<Priority, string> = {
  high: "Высокий",
  medium: "Средний",
  low: "Низкий",
};

export default function PriorityPill({ priority }: { priority: Priority }) {
  return (
    <span className="inline-block bg-surface text-on-surface text-xs px-2.5 py-1 rounded-lg">
      {LABELS[priority]}
    </span>
  );
}
```

- [ ] **Step 2: `StatusText.tsx` — два рендерера для двух осей.**

```tsx
// frontend/src/components/ui/StatusText.tsx
import type { ConfirmationStatus, ExecutionStatus } from "../../api/types";

const EXEC: Record<ExecutionStatus, string> = {
  pending: "В ожидании",
  scheduled: "Запланировано",
  in_progress: "Исполняется",
  completing: "Завершается",
  completed: "Выполнено",
};

const CONF: Record<ConfirmationStatus, string> = {
  pending: "В ожидании",
  confirmed: "Подтверждено",
  rejected: "Отменено",
};

export function ExecutionStatusText({ status }: { status: ExecutionStatus }) {
  return <span className="text-sm text-on-surface">{EXEC[status]}</span>;
}

export function ConfirmationStatusText({ status }: { status: ConfirmationStatus }) {
  return <span className="text-sm text-on-surface">{CONF[status]}</span>;
}
```

- [ ] **Step 3: `SourcePill.tsx`.**

```tsx
// frontend/src/components/ui/SourcePill.tsx
import type { RequestSource } from "../../api/types";

const LABELS: Record<RequestSource, string> = {
  auto: "Авто",
  auto_edited: "Авто+П",
  manual: "Ручное",
};

export default function SourcePill({ source }: { source: RequestSource }) {
  return <span className="text-sm text-on-surface">{LABELS[source]}</span>;
}
```

- [ ] **Step 4: `ArrowButton.tsx`.**

```tsx
// frontend/src/components/ui/ArrowButton.tsx
import { ArrowUpRight } from "@phosphor-icons/react";

export default function ArrowButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="w-9 h-9 bg-surface-container-dark text-white rounded-[10px] flex items-center justify-center hover:opacity-85 transition-opacity"
    >
      <ArrowUpRight size={16} weight="bold" />
    </button>
  );
}
```

- [ ] **Step 5: `CreateRequestButton.tsx`.**

```tsx
// frontend/src/components/ui/CreateRequestButton.tsx
import { Plus } from "@phosphor-icons/react";

export default function CreateRequestButton({
  onClick,
  disabled,
}: {
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="flex items-center justify-center gap-1.5 bg-primary text-on-primary text-xs font-medium rounded-[10px] px-3 py-2 w-full disabled:opacity-50 hover:opacity-90 transition-opacity"
    >
      <Plus size={14} weight="bold" />
      создать заявку
    </button>
  );
}
```

- [ ] **Step 6: Commit.**

```bash
git add frontend/src/components/ui/PriorityPill.tsx \
        frontend/src/components/ui/StatusText.tsx \
        frontend/src/components/ui/SourcePill.tsx \
        frontend/src/components/ui/ArrowButton.tsx \
        frontend/src/components/ui/CreateRequestButton.tsx
git commit -m "feat(frontend): PriorityPill, StatusText, SourcePill, ArrowButton, CreateRequestButton"
```

---

### Task 16: Sheet table + PriorityFilterHeader

**Files:**
- Create: `frontend/src/components/ui/Sheet.tsx`
- Create: `frontend/src/components/ui/PriorityFilterHeader.tsx`

- [ ] **Step 1: `Sheet.tsx` — generic-таблица под Figma-стиль.**

```tsx
// frontend/src/components/ui/Sheet.tsx
import { ReactNode } from "react";

export interface SheetColumn<T> {
  key: string;
  header: ReactNode;
  width?: string;     // tailwind grid-col fraction, e.g. "1.4fr"
  align?: "left" | "right" | "center";
  render: (row: T) => ReactNode;
}

interface SheetProps<T> {
  columns: SheetColumn<T>[];
  rows: T[];
  keyExtractor: (row: T) => string;
  emptyMessage?: string;
}

export default function Sheet<T>({
  columns,
  rows,
  keyExtractor,
  emptyMessage = "Нет данных",
}: SheetProps<T>) {
  const gridTemplate = columns.map((c) => c.width ?? "1fr").join(" ");

  return (
    <div className="bg-surface-container rounded-2xl overflow-hidden">
      <div
        className="grid gap-3 px-6 py-3.5 text-sm text-on-surface-secondary"
        style={{ gridTemplateColumns: gridTemplate }}
      >
        {columns.map((c) => (
          <div key={c.key} className={alignClass(c.align)}>
            {c.header}
          </div>
        ))}
      </div>
      {rows.length === 0 ? (
        <div className="px-6 py-8 text-center text-on-surface-secondary text-sm border-t border-surface">
          {emptyMessage}
        </div>
      ) : (
        rows.map((row) => (
          <div
            key={keyExtractor(row)}
            className="grid gap-3 px-6 py-3 border-t border-surface items-center text-sm text-on-surface"
            style={{ gridTemplateColumns: gridTemplate }}
          >
            {columns.map((c) => (
              <div key={c.key} className={alignClass(c.align)}>
                {c.render(row)}
              </div>
            ))}
          </div>
        ))
      )}
    </div>
  );
}

function alignClass(align?: "left" | "right" | "center") {
  if (align === "right") return "text-right";
  if (align === "center") return "text-center";
  return "text-left";
}
```

- [ ] **Step 2: `PriorityFilterHeader.tsx`.**

```tsx
// frontend/src/components/ui/PriorityFilterHeader.tsx
import { useState } from "react";
import { Funnel } from "@phosphor-icons/react";
import type { Priority } from "../../api/types";

interface Props {
  selected: Priority[];
  onChange: (next: Priority[]) => void;
}

const ALL: Priority[] = ["high", "medium", "low"];
const LABELS: Record<Priority, string> = {
  high: "Высокий",
  medium: "Средний",
  low: "Низкий",
};

export default function PriorityFilterHeader({ selected, onChange }: Props) {
  const [open, setOpen] = useState(false);

  function toggle(p: Priority) {
    if (selected.includes(p)) onChange(selected.filter((x) => x !== p));
    else onChange([...selected, p]);
  }

  return (
    <div className="relative inline-flex items-center gap-2">
      <button
        onClick={() => setOpen((v) => !v)}
        className="bg-surface px-1.5 py-1 rounded text-on-surface"
        aria-label="Фильтр по приоритету"
      >
        <Funnel size={14} weight="fill" />
      </button>
      <span>Приоритет</span>
      {open && (
        <div className="absolute top-full left-0 mt-1 bg-surface-container rounded-lg shadow-md p-2 z-10 min-w-[140px]">
          {ALL.map((p) => (
            <label key={p} className="flex items-center gap-2 px-2 py-1 text-sm text-on-surface cursor-pointer hover:bg-surface rounded">
              <input
                type="checkbox"
                checked={selected.includes(p)}
                onChange={() => toggle(p)}
              />
              {LABELS[p]}
            </label>
          ))}
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 3: Commit.**

```bash
git add frontend/src/components/ui/Sheet.tsx frontend/src/components/ui/PriorityFilterHeader.tsx
git commit -m "feat(frontend): Sheet table component + PriorityFilterHeader"
```

---

### Task 17: RequestOverlay component

**Files:**
- Create: `frontend/src/components/overlay/RequestOverlay.tsx`

- [ ] **Step 1: Создай файл.**

```tsx
// frontend/src/components/overlay/RequestOverlay.tsx
import { useEffect, useState } from "react";
import { ArrowLeft, X } from "@phosphor-icons/react";
import { useTransportRequest } from "../../hooks/useTransportRequest";
import {
  useConfirmRequest,
  usePatchRequestFields,
  useRejectRequest,
} from "../../hooks/useTransportRequests";
import type { TransportRequestEvent } from "../../api/types";

interface Props {
  id: string;
  onClose: () => void;
}

export default function RequestOverlay({ id, onClose }: Props) {
  const { data: req } = useTransportRequest(id);
  const confirmMut = useConfirmRequest();
  const rejectMut = useRejectRequest();
  const patchMut = usePatchRequestFields();

  const [vehicleCount, setVehicleCount] = useState<number | "">("");
  const [dockId, setDockId] = useState<string>("");

  useEffect(() => {
    if (req) {
      setVehicleCount(req.vehicle_count);
      setDockId(req.dock?.id ?? "");
    }
  }, [req]);

  useEffect(() => {
    function onEsc(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onEsc);
    return () => window.removeEventListener("keydown", onEsc);
  }, [onClose]);

  function handleConfirm() {
    if (!req) return;
    if (vehicleCount !== "" && vehicleCount !== req.vehicle_count) {
      patchMut.mutate(
        { id: req.id, vehicle_count: Number(vehicleCount) },
        { onSuccess: () => confirmMut.mutate(req.id, { onSuccess: onClose }) }
      );
    } else {
      confirmMut.mutate(req.id, { onSuccess: onClose });
    }
  }

  function handleReject() {
    if (!req) return;
    rejectMut.mutate(req.id, { onSuccess: onClose });
  }

  return (
    <div
      className="fixed inset-0 bg-black/30 flex items-center justify-center z-50"
      onClick={onClose}
    >
      <div
        className="bg-surface-container rounded-2xl w-[870px] max-h-[90vh] overflow-y-auto p-7"
        onClick={(e) => e.stopPropagation()}
      >
        {!req ? (
          <div className="text-on-surface-secondary py-10 text-center">Загрузка…</div>
        ) : (
          <>
            <div className="flex items-center gap-3 mb-6">
              <button
                onClick={onClose}
                className="w-9 h-9 bg-primary text-on-primary rounded-[10px] flex items-center justify-center"
              >
                <ArrowLeft size={16} weight="bold" />
              </button>
              <h2 className="headline-2 text-on-surface">Заявка #{req.number}</h2>
              <span className="ml-2 bg-surface text-on-surface-secondary text-xs px-3 py-1 rounded-lg">
                {confirmStatusLabel(req.confirmation_status)}
              </span>
              <button onClick={onClose} className="ml-auto text-on-surface-secondary hover:text-on-surface">
                <X size={20} />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3 mb-3">
              <Cell title={req.warehouse.name} subtitle="" />
              <Cell title={fmtSlot(req.time_slot_start, req.time_slot_end)} subtitle={`${fmtDate(req.time_slot_start)}, ${req.dock?.name ?? "—"}`} />
              <Cell title="О заявке" subtitle={`${sourceLabel(req.source)}, ${fmtTime(req.created_at)}`} />
            </div>

            <div className="grid grid-cols-[1.5fr_1fr] gap-3 mb-3">
              <div className="bg-surface rounded-2xl p-5">
                <div className="text-base font-semibold text-on-surface">Рекомендации</div>
                {req.recommended_vehicles && req.recommended_dock ? (
                  <p className="text-sm text-on-surface mt-2">
                    Заказать {req.recommended_vehicles} машин(у) в {req.recommended_dock.name} в слот{" "}
                    {fmtSlot(req.recommended_slot_start ?? req.time_slot_start, req.time_slot_end)}
                  </p>
                ) : (
                  <p className="text-sm text-on-surface-secondary mt-2">Нет рекомендации</p>
                )}
                {req.recommendation_reason && (
                  <p className="text-sm text-on-surface-secondary mt-2">
                    Причина рекомендации: {req.recommendation_reason}
                  </p>
                )}
              </div>

              <div className="bg-surface rounded-2xl p-5 grid grid-cols-2 gap-y-3 gap-x-4">
                <Field label="Склад" value={req.warehouse.name} />
                <Field label="Док" value={req.dock?.name ?? "—"} />
                <Field label="Слот" value={fmtSlot(req.time_slot_start, req.time_slot_end)} />
                <div>
                  <div className="text-xs text-on-surface-secondary mb-1">Машины</div>
                  <input
                    type="number"
                    min={0}
                    value={vehicleCount}
                    onChange={(e) => setVehicleCount(e.target.value === "" ? "" : Number(e.target.value))}
                    className="w-full bg-surface-container rounded-md px-2 py-1 text-sm text-on-surface focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
              </div>
            </div>

            <div className="bg-surface rounded-2xl p-5 mb-4">
              <div className="text-base font-semibold text-on-surface mb-2">История изменений</div>
              <ul className="space-y-1 text-sm text-on-surface">
                {req.events.map((e) => (
                  <li key={e.id}>
                    {fmtTime(e.created_at)} — {renderEvent(e)}
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex gap-3 justify-end">
              <button
                onClick={handleReject}
                className="px-4 py-2 border border-on-surface text-on-surface rounded-[10px] text-sm font-medium hover:bg-surface-hover transition-colors"
              >
                Отклонить
              </button>
              <button
                onClick={handleConfirm}
                className="px-4 py-2 bg-primary text-on-primary rounded-[10px] text-sm font-medium hover:opacity-90 transition-opacity"
              >
                Подтвердить
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function Cell({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="bg-surface rounded-2xl p-5">
      <div className="text-base font-semibold text-on-surface">{title}</div>
      {subtitle && <div className="text-sm text-on-surface-secondary mt-1">{subtitle}</div>}
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-xs text-on-surface-secondary mb-1">{label}</div>
      <div className="text-sm text-on-surface">{value}</div>
    </div>
  );
}

function confirmStatusLabel(s: string) {
  if (s === "confirmed") return "подтверждена";
  if (s === "rejected") return "отменена";
  return "ожидает подтверждения";
}

function sourceLabel(s: string) {
  if (s === "manual") return "Создана вручную";
  if (s === "auto_edited") return "Создана системой (с правками)";
  return "Создана системой";
}

function fmtSlot(startIso: string, endIso: string) {
  return `${fmtTime(startIso)}–${fmtTime(endIso)}`;
}

function fmtTime(iso: string) {
  const d = new Date(iso);
  return d.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });
}

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString("ru-RU", { day: "numeric", month: "long" });
}

function renderEvent(e: TransportRequestEvent): string {
  switch (e.event_type) {
    case "created":
      return `заявка создана ${e.actor === "system" ? "системой" : "диспетчером"}`;
    case "recommended": {
      const p = e.payload as { vehicles?: number; dock_id?: string; slot_start?: string };
      return `система рекомендовала ${p.vehicles ?? "?"} машин(у) на слот ${p.slot_start ? fmtTime(p.slot_start) : "?"}`;
    }
    case "field_changed": {
      const p = e.payload as { field?: string; from?: unknown; to?: unknown };
      return `${e.actor === "dispatcher" ? "диспетчер" : "система"} изменил ${p.field}: ${p.from} → ${p.to}`;
    }
    case "comment_added": {
      const p = e.payload as { text?: string };
      return `добавлен комментарий: «${p.text ?? ""}»`;
    }
    case "confirmed":
      return "заявка подтверждена диспетчером";
    case "rejected":
      return "заявка отклонена диспетчером";
    case "scheduled":
      return "заявка переведена в Запланировано";
    case "started":
      return "исполнение началось";
    case "completed":
      return "исполнение завершено";
  }
}
```

- [ ] **Step 2: Commit.**

```bash
git add frontend/src/components/overlay/RequestOverlay.tsx
git commit -m "$(cat <<'EOF'
feat(frontend): RequestOverlay (modal card with edit + history)

Карточка-оверлей по дизайну Figma:
- header (back arrow, #number, badge подтверждения, close)
- 3 верхних блока: склад, слот+док, "О заявке" (источник + время)
- блок Рекомендации + сетка полей с editable vehicle_count
- История изменений (рендер событий по типу)
- Кнопки Отклонить / Подтвердить (с auto-patch перед confirm)
- Закрытие: ESC или клик по backdrop

Co-Authored-By: Claude Opus 4.6 (1M context) <noreply@anthropic.com>
EOF
)"
```

---

## Phase 5 — Frontend pages

### Task 18: Dashboard page

**Files:**
- Modify: `frontend/src/pages/Dashboard.tsx`

- [ ] **Step 1: Перепиши `Dashboard.tsx`.**

```tsx
// frontend/src/pages/Dashboard.tsx
import { useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import InfoCard from "../components/ui/InfoCard";
import Sheet, { SheetColumn } from "../components/ui/Sheet";
import PriorityPill from "../components/ui/PriorityPill";
import CreateRequestButton from "../components/ui/CreateRequestButton";
import ArrowButton from "../components/ui/ArrowButton";
import PriorityFilterHeader from "../components/ui/PriorityFilterHeader";
import { useDashboardOverview } from "../hooks/useDashboard";
import { useCreateRequest } from "../hooks/useTransportRequests";
import type { Priority, WarehouseRow } from "../api/types";

export default function Dashboard() {
  const navigate = useNavigate();
  const { data, isLoading } = useDashboardOverview();
  const createMut = useCreateRequest();
  const [priorityFilter, setPriorityFilter] = useState<Priority[]>(["high", "medium", "low"]);
  const tableRef = useRef<HTMLDivElement>(null);

  const filtered = useMemo(
    () => (data?.warehouses ?? []).filter((w) => priorityFilter.includes(w.priority)),
    [data, priorityFilter]
  );

  function handleQuickCreate(warehouse_id: string, deficit: number) {
    createMut.mutate(
      { warehouse_id, vehicle_count: Math.max(deficit, 1) },
      { onSuccess: (req) => navigate(`/requests?request=${req.id}`) }
    );
  }

  const columns: SheetColumn<WarehouseRow>[] = [
    { key: "name", header: "Название склада", width: "1.4fr", render: (r) => r.name },
    {
      key: "priority",
      header: <PriorityFilterHeader selected={priorityFilter} onChange={setPriorityFilter} />,
      width: "1.2fr",
      render: (r) => <PriorityPill priority={r.priority} />,
    },
    { key: "predicted", header: "Прогноз", width: "1fr", render: (r) => Math.round(r.predicted_volume) },
    { key: "required", header: "Требуется", width: "1fr", render: (r) => r.required_vehicles },
    { key: "ordered", header: "Заказано", width: "1fr", render: (r) => r.ordered_vehicles },
    { key: "deficit", header: "Дефицит", width: "1fr", render: (r) => r.deficit },
    {
      key: "risk_slot",
      header: "Риск-слот",
      width: "1fr",
      render: (r) =>
        r.risk_slot_start
          ? new Date(r.risk_slot_start).toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" })
          : "—",
    },
    {
      key: "create",
      header: "",
      width: "1.7fr",
      render: (r) => <CreateRequestButton onClick={() => handleQuickCreate(r.id, r.deficit)} />,
    },
    {
      key: "open",
      header: "",
      width: "0.5fr",
      render: (r) => <ArrowButton onClick={() => navigate(`/warehouses/${r.id}`)} />,
    },
  ];

  function scrollToTable() {
    tableRef.current?.scrollIntoView({ behavior: "smooth" });
  }

  return (
    <div className="px-[100px] pt-20 pb-12">
      <h1 className="headline-1 mb-8">Дашборд</h1>

      <div className="grid grid-cols-3 gap-3 mb-6">
        <InfoCard
          value={`${data?.info.warehouses_count ?? 0} складов`}
          label="недостаток машин, переполнение"
          cta={{ label: "рассмотреть склады", onClick: scrollToTable }}
        />
        <InfoCard
          value={`${data?.info.total_required_vehicles ?? 0} машин`}
          label="дефицит техники на складах"
          cta={{ label: "сформировать заявки", onClick: () => setPriorityFilter(["high"]) }}
        />
        <InfoCard
          value={`${data?.info.pending_confirmation_count ?? 0} заявок`}
          label="требуют подтверждения"
          cta={{ label: "рассмотреть заявки", onClick: () => navigate("/requests?confirmation_status=pending") }}
        />
      </div>

      <div ref={tableRef}>
        {isLoading ? (
          <div className="text-on-surface-secondary">Загрузка…</div>
        ) : (
          <Sheet columns={columns} rows={filtered} keyExtractor={(r) => r.id} />
        )}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Открой `http://localhost:5173/` в браузере. Проверь визуально, что страница соответствует Figma:**
  - 3 InfoCard
  - таблица с 9 колонками
  - Приоритет с фильтром
  - кнопка «+ создать заявку»
  - стрелка перехода

Если кнопок/колонок не хватает — добавить и пересверить.

- [ ] **Step 3: Commit.**

```bash
git add frontend/src/pages/Dashboard.tsx
git commit -m "feat(frontend): Dashboard page (3 info cards + 9-column sheet)"
```

---

### Task 19: WarehouseDetail page (grid)

**Files:**
- Modify: `frontend/src/pages/WarehouseDetail.tsx`

- [ ] **Step 1: Перепиши `WarehouseDetail.tsx`.**

```tsx
// frontend/src/pages/WarehouseDetail.tsx
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft } from "@phosphor-icons/react";
import InfoCard from "../components/ui/InfoCard";
import { useWarehouseDockGrid } from "../hooks/useWarehouseDockGrid";
import type { CellState, DockGridCell } from "../api/types";

const HOURS = [12, 13, 14, 15, 16, 17, 18, 19];

const CELL_BG: Record<CellState, string> = {
  free: "bg-surface-hover",
  occupied: "bg-surface-container-dark",
  planned: "bg-primary",
  recommended: "bg-surface-hover border border-primary",
};

export default function WarehouseDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [, setSearchParams] = useSearchParams();
  const { data, isLoading } = useWarehouseDockGrid(id);

  function openRequest(requestId: string | null) {
    if (!requestId) return;
    navigate(`/requests?request=${requestId}`);
  }

  return (
    <div className="px-[100px] pt-20 pb-12">
      <div className="flex items-center gap-3 mb-8">
        <button
          onClick={() => navigate("/")}
          className="w-9 h-9 bg-primary text-on-primary rounded-[10px] flex items-center justify-center"
        >
          <ArrowLeft size={16} weight="bold" />
        </button>
        <h1 className="headline-1">{data?.warehouse.name ?? "Склад"}</h1>
      </div>

      <div className="grid grid-cols-3 gap-3 mb-6">
        <InfoCard
          value={`${data?.info.busy_docks ?? 0} / ${data?.info.total_docks ?? 0}`}
          label="доков заняты в ближайший слот"
        />
        <InfoCard
          value={`${data?.info.deficit ?? 0} машин`}
          label="дефицит техники в ближайший час"
          cta={{ label: "сформировать заявку", onClick: () => {} }}
        />
        <InfoCard
          value={`${data?.info.pending_count ?? 0} заявка`}
          label="требует подтверждения"
          cta={{ label: "рассмотреть заявки", onClick: () => navigate(`/requests?warehouse_id=${id}`) }}
        />
      </div>

      <div className="bg-surface-container rounded-2xl p-6">
        {isLoading || !data ? (
          <div className="text-on-surface-secondary">Загрузка…</div>
        ) : (
          <div className="grid gap-3" style={{ gridTemplateColumns: `120px repeat(${HOURS.length}, 1fr)` }}>
            <div className="text-sm text-on-surface-secondary">Док, время</div>
            {HOURS.map((h) => (
              <div key={h} className="text-sm text-on-surface-secondary">{h}:00</div>
            ))}

            {data.docks.map((dock) => (
              <Row key={dock.id} dockName={dock.name} cells={dock.cells} onCellClick={openRequest} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function Row({
  dockName,
  cells,
  onCellClick,
}: {
  dockName: string;
  cells: DockGridCell[];
  onCellClick: (id: string | null) => void;
}) {
  return (
    <>
      <div className="text-sm text-on-surface py-2">{dockName.toLowerCase()}</div>
      {cells.map((c) => (
        <button
          key={c.hour}
          onClick={() => onCellClick(c.request_id)}
          className={`h-7 rounded-full ${CELL_BG[c.state]} ${c.request_id ? "cursor-pointer hover:opacity-90" : "cursor-default"}`}
          disabled={!c.request_id}
        />
      ))}
    </>
  );
}
```

- [ ] **Step 2: Открой `http://localhost:5173/warehouses/<some-id>` (id возьми с дашборда). Проверь визуал.**

- [ ] **Step 3: Commit.**

```bash
git add frontend/src/pages/WarehouseDetail.tsx
git commit -m "feat(frontend): WarehouseDetail page with dock × hour grid"
```

---

### Task 20: TransportRequests page (with overlay)

**Files:**
- Modify: `frontend/src/pages/TransportRequests.tsx`

- [ ] **Step 1: Перепиши `TransportRequests.tsx`.**

```tsx
// frontend/src/pages/TransportRequests.tsx
import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import InfoCard from "../components/ui/InfoCard";
import Sheet, { SheetColumn } from "../components/ui/Sheet";
import {
  ConfirmationStatusText,
  ExecutionStatusText,
} from "../components/ui/StatusText";
import SourcePill from "../components/ui/SourcePill";
import ArrowButton from "../components/ui/ArrowButton";
import RequestOverlay from "../components/overlay/RequestOverlay";
import {
  useBatchAuto,
  useTransportRequests,
} from "../hooks/useTransportRequests";
import { useDashboardOverview } from "../hooks/useDashboard";
import type { ConfirmationStatus, TransportRequestRow } from "../api/types";

export default function TransportRequests() {
  const [params, setParams] = useSearchParams();
  const warehouseFilter = params.get("warehouse_id") ?? undefined;
  const confFilter = (params.get("confirmation_status") as ConfirmationStatus | null) ?? undefined;
  const overlayId = params.get("request");

  const { data: rows, isLoading } = useTransportRequests({
    warehouse_id: warehouseFilter,
    confirmation_status: confFilter,
    limit: 200,
  });
  const { data: overview } = useDashboardOverview();
  const batchMut = useBatchAuto();

  const pending = useMemo(
    () => (rows ?? []).filter((r) => r.confirmation_status === "pending").length,
    [rows]
  );
  const totalDeficit = overview?.info.total_required_vehicles ?? 0;

  function closeOverlay() {
    const next = new URLSearchParams(params);
    next.delete("request");
    setParams(next);
  }

  function openOverlay(id: string) {
    const next = new URLSearchParams(params);
    next.set("request", id);
    setParams(next);
  }

  const columns: SheetColumn<TransportRequestRow>[] = [
    { key: "number", header: "Номер", width: "0.8fr", render: (r) => `#${r.number}` },
    { key: "warehouse", header: "Склад", width: "1.2fr", render: (r) => r.warehouse.name },
    { key: "dock", header: "Док", width: "0.6fr", render: (r) => r.dock?.name?.replace(/^Док\s*/, "") ?? "—" },
    {
      key: "slot",
      header: "Слот",
      width: "1.3fr",
      render: (r) => `${fmtTime(r.time_slot_start)}–${fmtTime(r.time_slot_end)}`,
    },
    {
      key: "recommended",
      header: "Рекомендовано",
      width: "1fr",
      render: (r) => r.recommended_vehicles ?? "—",
    },
    { key: "ordered", header: "Заказано", width: "1fr", render: (r) => r.vehicle_count },
    {
      key: "execution",
      header: "Статус",
      width: "1.2fr",
      render: (r) => <ExecutionStatusText status={r.execution_status} />,
    },
    {
      key: "source",
      header: "Источник",
      width: "0.9fr",
      render: (r) => <SourcePill source={r.source} />,
    },
    {
      key: "confirmation",
      header: "Подтверждение",
      width: "1.2fr",
      render: (r) => <ConfirmationStatusText status={r.confirmation_status} />,
    },
    {
      key: "open",
      header: "",
      width: "0.5fr",
      render: (r) => <ArrowButton onClick={() => openOverlay(r.id)} />,
    },
  ];

  return (
    <div className="px-[100px] pt-20 pb-12">
      <h1 className="headline-1 mb-8">Заявки</h1>

      <div className="grid grid-cols-2 gap-3 mb-6">
        <InfoCard
          value={`${pending} ${pending === 1 ? "заявка" : "заявок"}`}
          label="требует подтверждения"
          cta={{
            label: "рассмотреть заявки",
            onClick: () => {
              const next = new URLSearchParams(params);
              next.set("confirmation_status", "pending");
              setParams(next);
            },
          }}
        />
        <InfoCard
          value={`Дефицит — ${totalDeficit}`}
          label="заявок требуется сформировать"
          cta={{
            label: "перейти к формированию",
            onClick: () => batchMut.mutate(),
          }}
        />
      </div>

      {isLoading ? (
        <div className="text-on-surface-secondary">Загрузка…</div>
      ) : (
        <Sheet columns={columns} rows={rows ?? []} keyExtractor={(r) => r.id} />
      )}

      {overlayId && <RequestOverlay id={overlayId} onClose={closeOverlay} />}
    </div>
  );
}

function fmtTime(iso: string) {
  return new Date(iso).toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });
}
```

- [ ] **Step 2: Открой `http://localhost:5173/requests`. Проверь:** 2 InfoCard, таблица с 10 колонками, клик на стрелку → overlay открывается, ESC закрывает.

- [ ] **Step 3: Протестируй overlay-флоу:** клик на стрелку → редактирование машин → Подтвердить → overlay закрывается, в строке таблицы статус подтверждения = «Подтверждено».

- [ ] **Step 4: Commit.**

```bash
git add frontend/src/pages/TransportRequests.tsx
git commit -m "$(cat <<'EOF'
feat(frontend): TransportRequests page with overlay routing

- 2 info cards, 10-column sheet
- Filter by warehouse_id / confirmation_status from URL params
- Click ↗ → ?request=:id → RequestOverlay opens
- Backdrop click / ESC closes overlay (clears query param)
- "Перейти к формированию" CTA triggers /batch-auto

Co-Authored-By: Claude Opus 4.6 (1M context) <noreply@anthropic.com>
EOF
)"
```

---

## Phase 6 — Polish

### Task 21: README + assumptions

**Files:**
- Modify: `README.md`

- [ ] **Step 1: Открой `README.md`. Если файла нет — создай.**

Run: `cat README.md 2>/dev/null || echo "(no readme yet)"`

- [ ] **Step 2: Дополни/перепиши секцию «Business assumptions»:**

```markdown
## Business assumptions

В исходном датасете (`hack_data/датасеты/train_team_track.parquet`)
есть только: `route_id`, `office_from_id`, `timestamp`, `status_1..8`,
`target_2h`. Под бизнес-логику нам нужны параметры, которых в данных
нет — мы фиксируем их как явные допущения:

| Параметр | Значение | Где задаётся | Комментарий |
|---|---|---|---|
| `TRUCK_CAPACITY` | 50 | `backend/app/config.py` | Ёмкостей на одну машину |
| `FORECAST_INTERVAL_MINUTES` | 30 | config | Частота пересчёта прогнозов |
| `PLANNING_HORIZON_HOURS` | 2 | config | Горизонт планирования (совпадает с target_2h) |
| `DEFICIT_ALERT_THRESHOLD` | 3 | config | Дефицит ≥ этого → Приоритет «Высокий» |
| `STATUS_TICK_MINUTES` | 5 | config | Частота перекалибровки execution_status |
| `DOCKS_PER_WAREHOUSE` | 6 | `backend/scripts/seed.py` | Физическая инфраструктура склада, в данных нет |

**Что мы НЕ придумываем:**
- Адреса складов — отсутствуют в данных, в UI не показываем.
- Реальная capacity склада / тонны / паллетоместа — отсутствуют, поэтому
  на странице склада карточка показывает «доки K/N», а не «% заполненности».
- Города в названиях («Москва-4», «Санкт-Петербург») — используем
  `Склад {office_id}`, чтобы не подменять данные дизайнерским филлером.
```

- [ ] **Step 3: Добавь раздел «Запуск» (или обнови существующий) — стандартный, чтобы команда могла повторить.**

```markdown
## Запуск

```bash
docker compose up -d db backend frontend
docker compose exec backend alembic upgrade head
docker compose exec backend python -m scripts.seed
# UI: http://localhost:5173
# API: http://localhost:8000/docs
```
```

- [ ] **Step 4: Commit.**

```bash
git add README.md
git commit -m "docs: assumptions table + run instructions for figma redesign"
```

---

### Task 22: Финальный smoke checklist

**Files:** только проверки, ничего не пишем.

- [ ] **Step 1: Полный сброс БД и пересиживание.**

```bash
docker compose down -v
docker compose up -d db
sleep 3
docker compose up -d backend
docker compose exec backend alembic upgrade head
docker compose exec backend python -m scripts.seed
docker compose up -d frontend
```

- [ ] **Step 2: Подожди один цикл планировщика (или дёрни вручную):**

```bash
curl -X POST http://localhost:8000/api/transport-requests/batch-auto
```

- [ ] **Step 3: Открой `http://localhost:5173/` и проверь чек-лист (поставь галку, если ок):**
  - [ ] Sidebar — белый, узкий, 3 иконки, активная зелёная
  - [ ] Дашборд — Headline «Дашборд», 3 InfoCard с CTA, таблица с 9 колонками
  - [ ] Кнопка «+ создать заявку» работает (создаёт заявку и открывает overlay)
  - [ ] Кнопка [↗] открывает /warehouses/:id
  - [ ] Фильтр приоритета сужает таблицу
  - [ ] /warehouses/:id — Headline = название, 3 InfoCard, grid 6 доков × 8 часов
  - [ ] Зелёные/тёмные/серые ячейки соответствуют состоянию заявок
  - [ ] Клик на planned-ячейку открывает overlay
  - [ ] /requests — Headline «Заявки», 2 InfoCard, таблица с 10 колонками
  - [ ] Все колонки видны: Номер / Склад / Док / Слот / Рекомендовано / Заказано / Статус / Источник / Подтверждение / [↗]
  - [ ] Overlay открывается и закрывается (backdrop, ESC, кнопка X)
  - [ ] Подтвердить из overlay → строка статуса в таблице обновляется
  - [ ] CTA «перейти к формированию» дёргает batch-auto и появляются новые заявки

- [ ] **Step 4: Если что-то не так — фиксим в отдельных коммитах с префиксом `fix(frontend|backend):`.**

- [ ] **Step 5: Финальный коммит-маркер.**

```bash
git commit --allow-empty -m "$(cat <<'EOF'
chore: figma redesign — full refactor done

Single PR per spec strategy A. Changes:
- Two-axis statuses + events log + recommendation fields
- Drop dock_schedules / Deviations / Warehouses list / charts
- New endpoints: /dashboard/overview (new shape), /:id/dock-grid,
  /transport-requests/{fields,confirm,reject}, /batch-auto
- Frontend: green design system, 3 pages + overlay, 6×8 dock grid

Spec: docs/superpowers/specs/2026-04-07-figma-redesign-design.md
Plan: docs/superpowers/plans/2026-04-07-figma-redesign.md

Co-Authored-By: Claude Opus 4.6 (1M context) <noreply@anthropic.com>
EOF
)"
```

---

## Self-review checklist (для исполнителя плана)

Перед открытием PR:
- [ ] `docker compose up` стартует все сервисы без ошибок в логах
- [ ] `alembic upgrade head` проходит на чистой БД
- [ ] `python -m scripts.seed` проходит без ошибок
- [ ] Все 22 задачи закоммичены
- [ ] Smoke-чек-лист из Task 22 step 3 пройден полностью
- [ ] `grep -rn "dock_schedules\|DockSchedule\|RequestStatus\|RequestAuthor" backend/` пусто
- [ ] `grep -rn "recharts\|StatCard\|TopBar\|Deviations" frontend/src/` пусто
- [ ] README актуален
- [ ] Никаких fake-данных (адреса, capacity в тоннах) не появилось
