# WildHack — Architecture & Tech Stack Design

## Overview

Система автоматического вызова транспорта на склады на основе прогноза отгрузок. Хакатон Wildberries (командный трек). Дедлайн подачи: 08.04.2026.

## Tech Stack

| Layer | Technology |
|---|---|
| Backend | Python 3.12, FastAPI, SQLAlchemy 2.0 (async), Alembic, APScheduler |
| Frontend | React 18, TypeScript, Vite, shadcn/ui, Recharts, TanStack Router + Query, Tailwind CSS |
| Database | PostgreSQL 16 |
| Infra | Docker Compose, Makefile |
| ML | pickle/onnx модель (от ML-команды), инференс внутри FastAPI |

## Architecture

Монолит + фоновый планировщик. Один FastAPI-сервис содержит API, ML-инференс и APScheduler.

```
React (Vite, :5173) → FastAPI (:8000) → PostgreSQL (:5432)
                        ├── APScheduler (периодический цикл)
                        └── ML Model (pickle/onnx, загружается при старте)
```

### Data Flow

1. APScheduler срабатывает → Forecast Service загружает свежие данные статусов и считает прогнозы по всем маршрутам → пишет в `forecasts`
2. Transport Planner агрегирует прогнозы по складам → `vehicle_count = ceil(sum_predicted_containers / containers_per_truck)` → создаёт заявки (`auto_created`) в `transport_requests`
3. Диспетчер на фронте видит заявки → может подтвердить / отклонить / скорректировать (override)
4. Мониторинг отклонений: сравнение `forecasts` vs `shipment_facts`

## Database Schema

### warehouses

| Column | Type | Description |
|---|---|---|
| id | UUID, PK | |
| name | varchar | |
| capacity | int | Вместимость хранилища (условные единицы) |
| current_load | int | Текущая загруженность |
| created_at | timestamp | |

### docks

| Column | Type | Description |
|---|---|---|
| id | UUID, PK | |
| warehouse_id | UUID, FK → warehouses | |
| name | varchar | "Док 1", "Док 2" |
| is_active | bool | |

### dock_schedules

| Column | Type | Description |
|---|---|---|
| id | UUID, PK | |
| dock_id | UUID, FK → docks | |
| time_slot_start | timestamp | |
| time_slot_end | timestamp | |
| status | enum(free, reserved, occupied) | |

### routes

| Column | Type | Description |
|---|---|---|
| id | int, PK | route_id из датасета |
| warehouse_id | UUID, FK → warehouses | office_from_id из датасета |
| name | varchar | |

### forecasts

| Column | Type | Description |
|---|---|---|
| id | UUID, PK | |
| route_id | int, FK → routes | |
| timestamp | timestamp | На какой момент прогноз |
| predicted_volume | float | Предсказанный target_2h (кол-во ёмкостей) |
| model_version | varchar | |
| created_at | timestamp | Когда посчитан |

### transport_requests

| Column | Type | Description |
|---|---|---|
| id | UUID, PK | |
| warehouse_id | UUID, FK → warehouses | |
| dock_id | UUID, FK → docks | Nullable, назначается при подтверждении |
| time_slot_start | timestamp | |
| time_slot_end | timestamp | |
| vehicle_count | int | Расчётное число машин |
| status | enum(auto_created, confirmed, rejected, completed) | |
| author | enum(system, manual) | Кто создал |
| created_at | timestamp | |
| updated_at | timestamp | |

### shipment_facts

| Column | Type | Description |
|---|---|---|
| id | UUID, PK | |
| route_id | int, FK → routes | |
| timestamp | timestamp | |
| actual_volume | float | Реальный target_2h |
| created_at | timestamp | |

## API Endpoints

```
# Dashboard
GET  /api/dashboard/overview          — сводка по всем складам
GET  /api/dashboard/deviations        — отклонения прогноз vs факт

# Warehouses
GET  /api/warehouses                  — список складов с текущей загрузкой
GET  /api/warehouses/:id              — детальная страница склада
GET  /api/warehouses/:id/docks        — доки склада с расписанием

# Transport Requests
GET  /api/transport-requests          — список заявок (фильтр: склад, статус, дата)
GET  /api/transport-requests/:id      — карточка заявки
PATCH /api/transport-requests/:id     — override: vehicle_count, статус, док
POST /api/transport-requests          — ручное создание заявки

# Forecasts
GET  /api/forecasts/:warehouse_id     — прогнозы по складу (для графиков)

# System
POST /api/forecast/run                — ручной триггер пересчёта
GET  /api/config                      — текущие параметры
PATCH /api/config                     — обновление параметров
```

## Project Structure

```
WildHack/
├── docker-compose.yml
├── Makefile
├── README.md
├── backend/
│   ├── Dockerfile
│   ├── requirements.txt
│   ├── alembic.ini
│   ├── alembic/
│   │   └── versions/
│   ├── app/
│   │   ├── main.py
│   │   ├── config.py
│   │   ├── database.py
│   │   ├── models/
│   │   │   ├── warehouse.py
│   │   │   ├── dock.py
│   │   │   ├── route.py
│   │   │   ├── forecast.py
│   │   │   ├── transport_request.py
│   │   │   └── shipment_fact.py
│   │   ├── schemas/
│   │   ├── routers/
│   │   │   ├── dashboard.py
│   │   │   ├── warehouses.py
│   │   │   ├── transport_requests.py
│   │   │   ├── forecasts.py
│   │   │   └── system.py
│   │   ├── services/
│   │   │   ├── forecast_service.py
│   │   │   └── transport_planner.py
│   │   └── scheduler.py
│   └── ml/
│       └── model.pkl
├── frontend/
│   ├── Dockerfile
│   ├── package.json
│   ├── vite.config.ts
│   └── src/
│       ├── App.tsx
│       ├── api/
│       ├── pages/
│       │   ├── Dashboard.tsx
│       │   ├── Deviations.tsx
│       │   ├── WarehouseDetail.tsx
│       │   ├── TransportRequests.tsx
│       │   └── RequestCard.tsx
│       └── components/
├── hack_data/
└── docs/
```

## Frontend

Предварительный каркас. Финальный UI будет скорректирован по дизайну от Агаверда.

**Стек:** React 18 + TypeScript + Vite, shadcn/ui, Recharts, TanStack Router + Query, Tailwind CSS.

| Screen | Key Components |
|---|---|
| Dashboard | Таблица складов (загрузка, дефицит, статус), цветовая индикация |
| Deviations | Графики прогноз vs факт, таблица ретро-сравнений |
| Warehouse Detail | Capacity bar, таблица доков с расписанием слотов |
| Transport Requests | Таблица с фильтрами, batch-действия |
| Request Card | Детали + форма override |

## Business Assumptions

1. **Все машины одинакового объёма** — `truck_capacity` задаётся в конфиге (кол-во ёмкостей на машину)
2. **Временной слот планирования = 2 часа** — совпадает с target_2h из датасета
3. **vehicle_count = ceil(sum_predicted_containers / containers_per_truck)** — базовая формула
4. **Прогнозы обновляются периодически** — интервал настраивается (по умолчанию 30 мин, шаг данных)
5. **Горизонт планирования** — настраиваемый, согласуется с ML-командой

## Configurable Parameters

| Parameter | Default | Description |
|---|---|---|
| `TRUCK_CAPACITY` | TBD (от ML) | Ёмкостей на одну машину |
| `FORECAST_INTERVAL_MINUTES` | 30 | Как часто пересчитывать прогнозы |
| `PLANNING_HORIZON_HOURS` | 2 | На сколько часов вперёд формировать заявки |
| `OVERFLOW_THRESHOLD_PERCENT` | 85 | Порог загрузки склада для предупреждения |
| `DEFICIT_ALERT_THRESHOLD` | 3 | Дефицит машин для красной индикации |

## Open Questions (for ML team)

1. На какой горизонт модель даёт уверенный прогноз?
2. Оптимальная частота перезапуска модели?
3. Агрегация по складу или по-маршрутно?
4. Значение `TRUCK_CAPACITY` — сколько ёмкостей вмещает одна машина?

## Data from Dataset

- **53 склада** (office_from_id), **1000 маршрутов** (route_id)
- Шаг данных: **30 минут**
- target_2h: кол-во ёмкостей, отгруженных по маршруту за последние 2 часа
- Train: 2025-03-01 — 2025-05-30 (~3 месяца)
- Test: 2025-05-30 11:00 — 15:30 (предсказать ~5 часов вперёд)
