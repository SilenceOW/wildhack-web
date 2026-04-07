# WildHack — Transport Auto-Calling System

Прототип системы автоматического вызова транспорта на склады на основе прогноза отгрузок. Командный трек хакатона Wildberries (WildHack).

## Что внутри

- **Backend** — FastAPI + SQLAlchemy 2.0 (async) + Alembic + APScheduler + PostgreSQL 16. ML-инференс встроен в FastAPI.
- **Frontend** — React 19 + TypeScript + Vite + Tailwind v4 + TanStack Query, дизайн-система из Figma (зелёный primary `#29ab87`, TikTok Sans + Roboto Flex).
- **Data flow** — APScheduler периодически запускает прогноз отгрузок, агрегирует по складам/слотам, генерит авто-заявки на транспорт. Диспетчер на фронте подтверждает / отклоняет / редактирует заявки.

## Архитектура

```
React (Vite, :5173) → FastAPI (:8000) → PostgreSQL (:5432)
                          ├── APScheduler (forecast cycle + execution_status tick)
                          └── ML model (loaded at startup)
```

### Экраны

| Маршрут | Экран | Бизнес-сценарий |
|---|---|---|
| `/` | Дашборд | Список складов с приоритетом по дефициту, риск-слотом, кнопкой быстрого создания заявки |
| `/warehouses/:id` | Склад | Сетка доки × часы (12:00–19:00) с состояниями `free / occupied / planned / recommended` |
| `/requests` | Заявки | Таблица всех заявок (двухосевые статусы, источник, рекомендация); карточка-overlay через `?request=:id` |

### Жизненный цикл заявки (двухосевые статусы)

- `execution_status`: `pending → scheduled → in_progress → completing → completed`
- `confirmation_status`: `pending → confirmed / rejected`
- `source`: `auto` (создана системой) / `auto_edited` (система + правки диспетчера) / `manual` (полностью вручную)

Все изменения логируются в `transport_request_events` (JSONB payload), отображаются в overlay карточки.

## Запуск

```bash
docker compose up -d db
sleep 3
docker compose up -d backend
docker compose exec backend alembic upgrade head
docker compose exec backend python -m scripts.seed
docker compose up -d frontend

# UI:  http://localhost:5173
# API: http://localhost:8000/docs
```

При первом запуске сид загружает ~миллионы строк из parquet — занимает 1-2 минуты. После этого APScheduler начинает строить прогнозы и создавать авто-заявки каждые 30 минут.

## Business assumptions

В исходном датасете (`hack_data/датасеты/train_team_track.parquet`) есть только: `route_id`, `office_from_id`, `timestamp`, `status_1..8`, `target_2h`. Под бизнес-логику нам нужны параметры, которых в данных нет — мы фиксируем их как явные допущения:

| Параметр | Значение | Где задаётся | Комментарий |
|---|---|---|---|
| `TRUCK_CAPACITY` | 50 | `backend/app/config.py` | Ёмкостей на одну машину |
| `FORECAST_INTERVAL_MINUTES` | 30 | config | Частота пересчёта прогнозов |
| `PLANNING_HORIZON_HOURS` | 2 | config | Горизонт планирования (совпадает с `target_2h`) |
| `DEFICIT_ALERT_THRESHOLD` | 3 | config | Дефицит ≥ этого → Приоритет «Высокий» на дашборде |
| `STATUS_TICK_MINUTES` | 5 | config | Частота перекалибровки `execution_status` |
| `DOCKS_PER_WAREHOUSE` | 6 | `backend/scripts/seed.py` | Физическая инфраструктура склада, в данных нет |

### Что мы НЕ придумываем

Принцип проекта: **если поля нет в датасете — не выдумываем**, даже если дизайн его показывает. UI деградирует gracefully (поле не рендерим / показываем «—»).

- **Адреса складов** — отсутствуют в данных, в overlay карточки заявки не отображаем.
- **Реальная capacity склада / тонны / паллетоместа** — отсутствуют, поэтому на странице склада карточка показывает «доки K/N», а не «% заполненности» (как в Figma-моках).
- **Города в названиях складов** («Москва-4», «Санкт-Петербург») — используем `Склад {office_id}`, чтобы не подменять данные дизайнерским филлером.

## Предсказательная модель

(Раздел для финальной защиты — заполнить, когда ML-команда зафиксирует архитектуру и метрики.)

- Метрика: WAPE + |Relative Bias| (см. `hack_data/about.md`)
- Тренировочные данные: 2025-03-01 — 2025-05-30
- Тестовые данные: 2025-05-30 11:00 — 15:30 (~5 часов вперёд)

## API

| Endpoint | Метод | Назначение |
|---|---|---|
| `/api/health` | GET | Healthcheck |
| `/api/dashboard/overview` | GET | Список складов с priority/deficit/risk_slot для дашборда |
| `/api/warehouses/:id/dock-grid` | GET | Сетка доки × часы для страницы склада |
| `/api/transport-requests` | GET | Список заявок (фильтры: warehouse_id, execution_status, confirmation_status) |
| `/api/transport-requests/:id` | GET | Заявка с полным events log |
| `/api/transport-requests` | POST | Создать заявку (quick-create с дефолтами) |
| `/api/transport-requests/:id/fields` | PATCH | Изменить vehicle_count / dock / time_slot (генерит `field_changed` события) |
| `/api/transport-requests/:id/confirm` | POST | Подтвердить (генерит `confirmed` + `scheduled` события) |
| `/api/transport-requests/:id/reject` | POST | Отклонить |
| `/api/transport-requests/batch-auto` | POST | Триггер цикла планировщика по запросу (CTA «перейти к формированию») |

## Структура репозитория

```
WildHack/
├── docker-compose.yml
├── Makefile
├── README.md  ← этот файл
├── backend/
│   ├── Dockerfile
│   ├── alembic/         — миграции
│   ├── app/
│   │   ├── main.py
│   │   ├── config.py
│   │   ├── database.py
│   │   ├── scheduler.py
│   │   ├── models/      — SQLAlchemy
│   │   ├── schemas/     — Pydantic
│   │   ├── routers/     — FastAPI endpoints
│   │   └── services/    — бизнес-логика (forecast, planner, recommendations, dock_grid, ...)
│   ├── ml/              — model.pkl (загружается при старте)
│   └── scripts/seed.py
├── frontend/
│   ├── Dockerfile
│   ├── package.json
│   └── src/
│       ├── App.tsx
│       ├── api/
│       ├── hooks/
│       ├── components/
│       │   ├── layout/
│       │   ├── ui/
│       │   └── overlay/
│       └── pages/
├── hack_data/           — датасеты, скриншоты экранов, описание задачи
└── docs/superpowers/    — спека и план Figma-редизайна
    ├── specs/2026-04-07-figma-redesign-design.md
    └── plans/2026-04-07-figma-redesign.md
```

## Команда

(заполнить ФИО + ВУЗ + роли)

## Лицензия

Решение представляется в рамках хакатона WildHack 2026. По условиям соревнования организатор получает безвозмездную неисключительную лицензию на использование решения для проверки, исследования и обучения моделей.
