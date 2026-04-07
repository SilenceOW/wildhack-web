# WildHack — Figma Redesign (Full Refactor)

## Overview

Полный рефактор фронтенда и сопутствующие изменения бэка под дизайн из Figma (файл `ptuUV68sLXUxtyFAiWfGcz`, 5 фреймов). Текущий MVP в WB-фиолетовой палитре с 5 экранами и графиками заменяется на новую зелёную дизайн-систему с 3 экранами + overlay.

Дедлайн подачи хакатона: 2026-04-08 23:59 МСК. Раскатка — одним большим PR (стратегия A из брейншторма).

## Guiding principles

1. **Pixel-perfect Figma** — дизайн Figma является источником истины. Никаких «упрощений ради дедлайна», никаких пропущенных колонок/кнопок/полей. Бэк подстраивается под дизайн, а не наоборот.
2. **No data fabrication** — бьёт pixel-perfect при конфликте. Если поля нет в исходном датасете (`hack_data/датасеты/train_team_track.parquet`) — не придумываем, даже если Figma показывает красивые моки. UI деградирует gracefully (убираем поле / заменяем честной метрикой).
3. **End-to-end в одном PR** — миграции БД, бэкенд, фронт меняются синхронно. Промежуточных состояний с рассинхроном API/UI не допускаем.

## Design system

### Tokens (из Figma variable-defs)

| Токен | Значение | Использование |
|---|---|---|
| `primary` | `#29ab87` | Кнопки, акценты, активные состояния, зелёная подсветка в grid |
| `on-primary` | `#ffffff` | Текст на `primary` |
| `on-surface` | `#171717` | Основной текст |
| `on-surface-secondary` | `#696969` | Подписи, labels, headers таблиц |
| `surface` | `#f0f0f0` | Фон страницы, нейтральные pills (приоритет, свободная ячейка grid) |
| `surface-container` | `#ffffff` | Карточки, таблицы, sidebar-блоки |

Дополнительно (вычислены под нужды UI, не из Figma):

| Токен | Значение | Использование |
|---|---|---|
| `surface-container-dark` | `#171717` | Тёмные квадратные кнопки `[↗]`, «занятые» ячейки grid |
| `surface-hover` | `#e4e4e4` | Hover карточек и ячеек таблицы |

### Typography

| Стиль | Шрифт | Размер/Высота строки | Letter-spacing |
|---|---|---|---|
| Headline 1 | TikTok Sans Bold 700 | 32/36 | -1.1 |
| Headline 2 | TikTok Sans SemiBold 600 | 24/28 | -2.2 |
| Body 1 | Roboto Flex Medium 500 | 16/20 | -1.9 |

Шрифты грузим с Google Fonts. Фолбэк: `system-ui, -apple-system, sans-serif`.

### Spacing & layout

- Viewport дизайна: **1440 × 1024**
- Sidebar: фикс **104 px**, не раскрывается
- Main: ширина `calc(100vw - 104px)`
- Контент внутри main: отступ **100 px** слева и справа → рабочая ширина **1136 px**
- Радиусы: sidebar-блоки `16px`, карточки `16px`, кнопки `10px`, pills `8px`
- Тень карточек: `0 1px 2px rgba(0,0,0,0.04)`

## Information architecture

```
/                (Дашборд — список складов)
/warehouses/:id  (Склад — grid доки × часы)
/requests        (Заявки — таблица + overlay-карточка поверх)
```

Overlay карточки заявки открывается по клику на строку таблицы `/requests` (или по кнопке «+ создать заявку» с дашборда — см. Dashboard), URL управляется query-параметром `?request=:id`. Закрытие overlay — клик по фону или на ESC — убирает query-параметр, список остаётся на месте.

### Sidebar

Белый узкий sidebar `104 px`, состоит из двух округлённых блоков на `surface`-фоне:

1. **Лого** (`80 × 80`, ⬤ placeholder)
2. **Меню** (`80 × 224`, три иконки, центрированы по вертикали, расстояние ~20 px):
   - Дашборд (иконка монитора/графика) → `/`
   - Заявки (иконка грузовика) → `/requests`
   - Третья иконка (документ/планшет) — без действия (no-op). См. Open questions §1.

Активный пункт — иконка в `primary` цвете, неактивный — `on-surface-secondary`.

## Screens

### 1. Dashboard — `/`

**Header:** Headline 1 «Дашборд» (sticky top, отступ 80 px сверху).

**Info cards (3 шт, сетка 3 колонки, gap 12 px):**

| # | Число | Подпись | CTA |
|---|---|---|---|
| 1 | `{warehouses_count} складов` | «недостаток машин, переполнение» | «↗ рассмотреть склады» → скролл к таблице |
| 2 | `{total_required_vehicles} машин` | «дефицит техники на складах» | «↗ сформировать заявки» → фильтр таблицы «Приоритет = Высокий» |
| 3 | `{pending_confirmation_count} заявок` | «требуют подтверждения» | «↗ рассмотреть заявки» → `/requests` с фильтром confirmation=pending |

CTA — кнопка `primary` во всю ширину карточки, высота 40 px.

**Таблица складов (9 колонок):**

| Колонка | Источник | Рендер |
|---|---|---|
| Название склада | `warehouse.name` | Текст `Склад {office_id}` |
| Приоритет | вычислено | Pill на `surface`, текст: Высокий / Средний / Низкий. Header содержит иконку-фильтр (выпадашка с чекбоксами) |
| Прогноз | `predicted_volume` (ёмкостей) из forecasts на ближайший слот | Целое число |
| Требуется | `ceil(predicted_volume / truck_capacity)` | Целое число |
| Заказано | сумма `vehicle_count` по confirmed-заявкам в этом слоте | Целое число |
| Дефицит | `required - ordered` | Целое число |
| Риск-слот | `min(time_slot_start)` среди слотов на горизонте, где required > ordered; иначе `—` | `HH:MM` |
| `+ создать заявку` | — | Кнопка `primary`, действие: `POST /api/transport-requests` с `{warehouse_id, time_slot_start=next_slot, vehicle_count=deficit>0?deficit:1, dock_id=null}`, после ответа — open overlay с новой заявкой |
| `[↗]` | — | Тёмная квадратная кнопка, действие: `navigate('/warehouses/:id')` |

Row height: 48 px. Table body с `border-radius: 16px`, внутренние разделители — `1px solid surface`.

**Priority logic:**

```python
if deficit >= DEFICIT_ALERT_THRESHOLD:  # default 3
    priority = "high"
elif deficit > 0:
    priority = "medium"
else:
    priority = "low"
```

**Filter:** клик на иконку фильтра в header колонки «Приоритет» → выпадашка с тремя чекбоксами. По умолчанию все включены. Фильтрация клиентская (данные уже загружены).

### 2. Warehouse Detail (Storage) — `/warehouses/:id`

**Header:** кнопка-стрелка «← назад» (квадратная, `primary`) + Headline 1 «Склад {name}».

**Info cards (3 шт):**

| # | Число | Подпись | CTA |
|---|---|---|---|
| 1 | `{busy_docks}/{total_docks}` | «доков заняты в ближайший слот» | — |
| 2 | `{deficit} машин` | «дефицит техники в ближайший час» | «↗ сформировать заявку» (как на дашборде) |
| 3 | `{pending_count} заявка` | «требует подтверждения» | «↗ рассмотреть заявки» → `/requests?warehouse_id={id}` |

**Примечание для защиты:** первая карточка отличается от моков в Figma, где показаны «67% заполненности / 1560 / 2000 паллетомест / 420 / 560 тонн». Причина — `capacity`/`паллетоместа`/`тонны` отсутствуют в исходном датасете; правило «no data fabrication» запрещает выдумывать. Замена на «доки K/N» — честная метрика из данных (`dock` + `transport_requests`), сохраняющая концепт «ресурс занят настолько-то». Метрики «паллетоместа/тонны» можно будет добавить позже, если к защите придумаем способ их честно выводить.

**Grid доки × часы:**

- Header строки: «Док, время» + метки часов `12:00, 13:00, 14:00, 15:00, 16:00, 17:00, 18:00, 19:00` (8 колонок)
- Строки: по одному ряду на dock. Number of docks = 6 (системное assumption, см. Configuration).
- Cell: 128 × 28 px округлённый pill с внутренним margin 4 px между ячейками. Цвет по состоянию:
  - `free` — светло-серый `surface-hover`
  - `occupied` — тёмно-серый `surface-container-dark`
  - `planned` — `primary` заливка (auto-заявка, ещё не подтверждена)
  - `recommended` — обводка `primary` + context-card на hover/click
- Клик на `planned` / `recommended` → открывает overlay заявки (`/requests?request=:id`)
- **Состояния выводятся из данных:**
  - Нет записи в `transport_requests` для `(dock_id, hour)` → `free`
  - Есть запрос с `confirmation_status = confirmed` → `occupied`
  - Есть запрос с `confirmation_status = pending` И `source ∈ {auto, auto_edited}` → `planned`
  - Есть рекомендация планировщика (запрос с `recommended_dock_id = dock_id AND recommended_slot_start == hour_slot`) → `recommended` (если не перекрыт более специфическим состоянием)
- **Грид vs 2-часовой горизонт:** UI рендерит 1-часовую сетку. Реально заявки занимают 2-часовые слоты (начинаются на чётных часах: 12/14/16/18), визуально такая ячейка подсвечивает **две соседние** колонки.

**Context-card (pop-over на ячейке `recommended`):**

Карточка 243×166, позиционируется справа от ячейки. Содержимое:
```
Рекомендация
Заказать {n} машину в {dock_name}
в слот HH:MM-HH:MM
{recommendation_reason}
[↗ сформировать заявку]
```

### 3. Transport Requests — `/requests`

**Header:** Headline 1 «Заявки».

**Info cards (2 шт, сетка 2 колонки):**

| # | Число | Подпись | CTA |
|---|---|---|---|
| 1 | `{pending_confirmation_count}` «заявок / заявка» | «требует подтверждения» | «↗ рассмотреть заявки» → скролл к таблице + фильтр confirmation=pending |
| 2 | `Дефицит — {total_deficit}` | «заявок требуется сформировать» | «↗ перейти к формированию» → POST batch-создание авто-заявок на все склады с deficit>0 |

**Таблица (10 колонок):**

| Колонка | Источник | Рендер |
|---|---|---|
| Номер | `transport_requests.number` (новое поле — serial int) | `#{number}` |
| Склад | `warehouse.name` | Текст |
| Док | `dock.name` или `—` | Целое число («4» = "Док 4") |
| Слот | `time_slot_start` – `time_slot_end` | `HH:MM-HH:MM` (реально 2-часовой) |
| Рекомендовано | `recommended_vehicles` | Целое |
| Заказано | `vehicle_count` | Целое |
| Статус | `execution_status` | Текст: В ожидании / Запланировано / Исполняется / Завершается / Выполнено |
| Источник | `source` | Текст: Авто / Авто+П / Ручное |
| Подтверждение | `confirmation_status` | Текст: В ожидании / Подтверждено / Отменено. **Примечание:** заголовок колонки в Figma обрезан до «Время созд…», а значения показывают confirmation-статус. Трактуем как дизайнерский ляп в заголовке; колонка — `Подтверждение`. |
| `[↗]` | — | Тёмная квадратная кнопка → открыть overlay |

Клик на любую ячейку строки (кроме `[↗]`) — тоже открывает overlay.

### 4. Request Overlay — `?request=:id`

Backdrop: `rgba(0,0,0,0.3)` поверх экрана `/requests`. Карточка `870 × 606`, центрирована, `background: surface-container`, радиус `16px`.

Содержимое (сверху вниз):

```
[← назад] Заявка #{number}  [ожидает подтверждения]    <- статус execution

┌─────────────┬──────────────┬────────────────────┐
│ {warehouse  │ {slot}       │ О заявке           │
│  name}      │ {date}, Док {n}│ Создана системой,  │
│             │              │ {created_at HH:MM} │
└─────────────┴──────────────┴────────────────────┘

┌─────────────────────────────┬──────────────────┐
│ Рекомендации                │ Склад  {warehouse_name}
│ Заказать {rec_vehicles}     │ Док    {dock_name}
│ машину в док-{rec_dock} в   │ Слот   {slot}
│ слот {rec_slot}             │ Машины {vehicle_count}
│ Причина рекомендации:       │                  │
│ {recommendation_reason}     │                  │
└─────────────────────────────┴──────────────────┘

История изменений
12:43 — заявка создана системой
12:44 — система рекомендовала {n} машину в док-{m} на слот ...
12:47 — диспетчер изменил количество машин: 1 → 2
12:48 — добавлен комментарий: «{text}»
12:49 — заявка подтверждена диспетчером
```

Действия на overlay:
- Поля `Док`, `Слот`, `Машины` в правой колонке — редактируемые (inputs). При изменении → отложенный `PATCH`, который регистрируется в `transport_request_events` как `field_changed`, и `source` переключается с `auto` на `auto_edited`.
- Кнопки в low-right: `Подтвердить` (primary), `Отклонить` (outline). Меняют `confirmation_status` и добавляют event `confirmed`/`rejected`.

**Примечание:** адрес склада («ул. Небылицина, д 78, к 56») из Figma не отображаем — отсутствует в данных, правило no-fabrication. Заголовок левой верхней ячейки — только имя склада.

## Database changes

### Dropped

```sql
DROP TABLE dock_schedules;  -- состояние ячейки grid выводится из transport_requests
```

Модель `shipment_facts` оставляем — используется для сравнения прогноз vs факт к защите решения.

### Modified: `transport_requests`

```sql
ALTER TABLE transport_requests
  -- 1) Display number
  ADD COLUMN number SERIAL UNIQUE NOT NULL,

  -- 2) Двухосевые статусы: удаляем старый status, добавляем два
  DROP COLUMN status,
  ADD COLUMN execution_status VARCHAR(16) NOT NULL DEFAULT 'pending'
    CHECK (execution_status IN ('pending','scheduled','in_progress','completing','completed')),
  ADD COLUMN confirmation_status VARCHAR(16) NOT NULL DEFAULT 'pending'
    CHECK (confirmation_status IN ('pending','confirmed','rejected')),

  -- 3) Source: расширяем до 3 значений
  DROP COLUMN author,
  ADD COLUMN source VARCHAR(16) NOT NULL DEFAULT 'manual'
    CHECK (source IN ('auto','auto_edited','manual')),

  -- 4) Рекомендация от планировщика
  ADD COLUMN recommended_vehicles INT,
  ADD COLUMN recommended_dock_id UUID REFERENCES docks(id),
  ADD COLUMN recommended_slot_start TIMESTAMP,
  ADD COLUMN recommendation_reason TEXT;
```

### New: `transport_request_events`

```sql
CREATE TABLE transport_request_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id UUID NOT NULL REFERENCES transport_requests(id) ON DELETE CASCADE,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  event_type VARCHAR(32) NOT NULL
    CHECK (event_type IN (
      'created', 'recommended', 'field_changed',
      'comment_added', 'confirmed', 'rejected',
      'scheduled', 'started', 'completed'
    )),
  actor VARCHAR(16) NOT NULL CHECK (actor IN ('system','dispatcher')),
  payload JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE INDEX idx_events_request_created ON transport_request_events(request_id, created_at);
```

Примеры payload:
- `created`: `{}`
- `recommended`: `{"vehicles": 1, "dock_id": "...", "slot_start": "2026-04-07T14:00:00"}`
- `field_changed`: `{"field": "vehicle_count", "from": 1, "to": 2}`
- `comment_added`: `{"text": "ожидается рост объёма отгрузки"}`
- `confirmed` / `rejected` / `scheduled` / `started` / `completed`: `{}`

Фронт рендерит события в текст по `event_type` + `payload` (i18n-like шаблоны на клиенте).

## API changes

### Dropped

```
GET   /api/dashboard/deviations          — нет в дизайне
GET   /api/warehouses                    — нет в дизайне (используется Dashboard overview)
GET   /api/warehouses/:id/docks          — мерджим в /dock-grid
PATCH /api/transport-requests/:id        — разбиваем по типам действий (см. ниже)
```

### Modified

#### `GET /api/dashboard/overview`

```json
{
  "info": {
    "warehouses_count": 12,
    "total_required_vehicles": 23,
    "pending_confirmation_count": 3
  },
  "warehouses": [
    {
      "id": "uuid",
      "name": "Склад 42",
      "priority": "high",               // high / medium / low
      "predicted_volume": 200,
      "required_vehicles": 23,
      "ordered_vehicles": 5,
      "deficit": 18,
      "risk_slot_start": "2026-04-07T17:30:00Z"  // ISO или null
    }
  ]
}
```

#### `GET /api/transport-requests?status=&confirmation=&warehouse_id=&limit=`

Возвращает список заявок с join на склад и док для отображения в таблице. Все колонки из Figma:

```json
[
  {
    "id": "uuid",
    "number": 1872,
    "warehouse": { "id": "uuid", "name": "Склад 42" },
    "dock": { "id": "uuid", "name": "Док 4" } | null,
    "time_slot_start": "...",
    "time_slot_end": "...",
    "recommended_vehicles": 12,
    "vehicle_count": 11,
    "execution_status": "in_progress",
    "confirmation_status": "confirmed",
    "source": "auto_edited"
  }
]
```

#### `GET /api/transport-requests/:id` (для overlay)

```json
{
  "id": "...",
  "number": 1872,
  "warehouse": { "id": "uuid", "name": "Склад 42" },
  "dock": { "id": "uuid", "name": "Док 4" } | null,
  "time_slot_start": "...",
  "time_slot_end": "...",
  "vehicle_count": 5,
  "recommended_vehicles": 1,
  "recommended_dock": { "id": "uuid", "name": "Док 2" } | null,
  "recommended_slot_start": "...",
  "recommendation_reason": "риск переполнения склада и доступный слот в доке",
  "execution_status": "scheduled",
  "confirmation_status": "pending",
  "source": "auto",
  "created_at": "...",
  "events": [
    { "created_at": "...", "event_type": "created", "actor": "system", "payload": {} },
    { "created_at": "...", "event_type": "recommended", "actor": "system", "payload": {"vehicles": 1, ...} }
  ]
}
```

### New endpoints

```
GET  /api/warehouses/:id/dock-grid?date=YYYY-MM-DD
     — данные для grid доки × часы
     Response: {
       warehouse: { id, name },
       info: {
         busy_docks: int, total_docks: int,
         deficit: int, pending_count: int
       },
       docks: [
         {
           id, name,
           cells: [
             { hour: 12, state: "free" },
             { hour: 13, state: "occupied", request_id: "..." },
             { hour: 14, state: "planned",  request_id: "..." },
             { hour: 15, state: "planned",  request_id: "..." },
             { hour: 16, state: "recommended", request_id: "..." },
             ...
           ]
         }
       ]
     }

PATCH /api/transport-requests/:id/fields
     — меняет vehicle_count / dock_id / time_slot_*
     Body: { vehicle_count?, dock_id?, time_slot_start?, time_slot_end? }
     Сайд-эффект: создаёт event `field_changed`, source → auto_edited (если был auto)

POST  /api/transport-requests/:id/confirm
     — Меняет confirmation_status = confirmed, создаёт event `confirmed`

POST  /api/transport-requests/:id/reject
     — Меняет confirmation_status = rejected, создаёт event `rejected`

POST  /api/transport-requests
     — Ручное создание или quick-create с дашборда.
     Body: { warehouse_id, time_slot_start?, vehicle_count?, dock_id? }
     Если не передано — дефолты: ближайший будущий слот, deficit или 1, dock=null
     Сайд-эффект: создаёт event `created`, source = manual

POST  /api/transport-requests/batch-auto
     — Для CTA «перейти к формированию» (2-я InfoCard на /requests).
     Создаёт авто-заявки для всех складов с deficit > 0 на ближайший слот.
```

## Backend services

### `transport_planner` — обновления

1. При создании авто-заявки:
   - `execution_status = 'pending'`
   - `confirmation_status = 'pending'`
   - `source = 'auto'`
   - Заполняет `recommended_vehicles`, `recommended_dock_id` (ближайший свободный из `transport_requests`-состояния), `recommended_slot_start`, `recommendation_reason`
   - Создаёт event `created`, затем event `recommended`

2. `recommendation_reason` — генерируется по флагам (rule-based):
   - Если `deficit > 0` AND overflow не угрожает → `"дефицит транспорта на складе"`
   - Если overflow угрожает (`predicted_volume высокое` на ближайший слот) AND `deficit > 0` → `"риск переполнения склада и доступный слот в доке"`
   - Если только overflow → `"риск переполнения склада"`

3. Планировщик статусов (новый периодический cron job, раз в 5 минут):
   - Заявки где `confirmation_status = confirmed` AND `now < time_slot_start`: `execution_status = 'scheduled'` (+ event `scheduled` один раз)
   - Заявки где `confirmation_status = confirmed` AND `time_slot_start <= now < time_slot_end`: `execution_status = 'in_progress'` (+ event `started`)
   - Заявки где `confirmation_status = confirmed` AND `now >= time_slot_end - 15min AND now < time_slot_end`: `execution_status = 'completing'`
   - Заявки где `now >= time_slot_end`: `execution_status = 'completed'` (+ event `completed`)

### `dashboard` роутер

- `total_required_vehicles` = сумма `required_vehicles` по всем складам
- `pending_confirmation_count` = count заявок с `confirmation_status = pending`
- `priority` — функция в сервисе (см. Dashboard spec)
- `risk_slot_start` — функция, которая для каждого склада смотрит слоты в горизонте планирования и находит первый с `required > ordered`

## Frontend changes

### Dropped (удаляются)

```
frontend/src/pages/
  Deviations.tsx
  Warehouses.tsx
  RequestCard.tsx                     (становится overlay-компонентом)

frontend/src/components/charts/       (вся папка)
  DeviationLineChart.tsx
  WarehouseBarChart.tsx

frontend/src/components/ui/
  CapacityBar.tsx
  AlertIndicator.tsx
  FilterChips.tsx
  StatCard.tsx                        (заменяется на InfoCard с CTA)
  StatusBadge.tsx                     (заменяется на новый, с разделением exec/confirm)
  DataTable.tsx                       (переписывается под новую визуалку)

frontend/src/components/layout/
  TopBar.tsx                          (заголовок страницы теперь внутри Body как Headline 1)

frontend/src/hooks/
  useForecasts.ts                     (не используется в новых экранах)
```

Зависимость `recharts` — убирается из `package.json`.

### New / rewritten

```
frontend/src/
├── index.css                         — новые CSS-переменные, подгрузка Google Fonts
├── App.tsx                           — 3 роута: /, /warehouses/:id, /requests
├── api/
│   ├── client.ts                     — без изменений
│   └── types.ts                      — новые типы под новые API
├── hooks/
│   ├── useDashboard.ts               — GET /dashboard/overview
│   ├── useWarehouseDockGrid.ts       — GET /warehouses/:id/dock-grid
│   ├── useTransportRequests.ts       — GET list + mutations (confirm, reject, fields, create)
│   └── useTransportRequest.ts        — GET :id (для overlay)
├── components/
│   ├── layout/
│   │   ├── AppLayout.tsx             — sidebar + content slot
│   │   └── Sidebar.tsx               — 3 иконки, фикс 104px, белые блоки
│   ├── ui/
│   │   ├── InfoCard.tsx              — карточка с числом, подписью и зелёной CTA-кнопкой
│   │   ├── PriorityPill.tsx          — pill "Высокий/Средний/Низкий"
│   │   ├── StatusText.tsx            — текстовый рендер execution_status / confirmation_status
│   │   ├── SourcePill.tsx            — Авто / Авто+П / Ручное
│   │   ├── ArrowButton.tsx           — тёмная квадратная [↗]
│   │   ├── CreateRequestButton.tsx   — зелёная "+ создать заявку"
│   │   ├── Sheet.tsx                 — обёртка-таблица с header + rows
│   │   └── PriorityFilterHeader.tsx  — заголовок колонки «Приоритет» с выпадашкой
│   └── overlay/
│       └── RequestOverlay.tsx        — полностью overlay-карточка заявки
└── pages/
    ├── Dashboard.tsx
    ├── WarehouseDetail.tsx
    └── TransportRequests.tsx         — включает рендер RequestOverlay при ?request=
```

## Configuration parameters

| Параметр | Default | Где | Описание |
|---|---|---|---|
| `TRUCK_CAPACITY` | 50 (assumed) | `backend/app/config.py` | Ёмкостей на одну машину |
| `FORECAST_INTERVAL_MINUTES` | 30 | config | Частота пересчёта прогнозов |
| `PLANNING_HORIZON_HOURS` | 2 | config | Горизонт планирования |
| `DEFICIT_ALERT_THRESHOLD` | 3 | config | Дефицит ≥ этого → Приоритет «Высокий» |
| `DOCKS_PER_WAREHOUSE` | **6** (было 4) | `backend/scripts/seed.py` | Количество доков на склад, подгоняем под Figma grid |
| `STATUS_TICK_MINUTES` | 5 | config | Частота перекалибровки execution_status |

Эти параметры фиксируются в README как **business assumptions** — явно указываем, что данных для них в датасете нет и мы используем разумные дефолты.

## Seed changes

```python
# backend/scripts/seed.py
DOCKS_PER_WAREHOUSE = 6  # было 4, подогнано под Figma grid

# Ничего не придумываем:
# - name: "Склад {office_id}" (as-is, честно)
# - capacity: НЕ используется, dock_schedules удалена
# - address: НЕ добавляется
```

Добавляется seed-скрипт / fixture для первичного набора заявок, чтобы дашборд не был пустым. Источник — запуск `transport_planner` на свежих forecasts от ML модели (уже есть эта логика).

## Routing & overlay behavior

Главный нетривиальный момент — overlay карточки заявки живёт на странице `/requests`, а открывается query-параметром:

```tsx
// TransportRequests.tsx (упрощённо)
const [params, setParams] = useSearchParams();
const requestId = params.get("request");

return (
  <>
    <TopContentOfRequestsPage />
    {requestId && <RequestOverlay id={requestId} onClose={() => {
      params.delete("request");
      setParams(params);
    }} />}
  </>
);
```

Открытие с дашборда по кнопке «+ создать заявку»:
1. `POST /api/transport-requests` → получаем новый `id`
2. `navigate('/requests?request=' + newId)`

Открытие по клику на строку в `/requests`: `setSearchParams({ request: id })`.

Закрытие: клик по backdrop или ESC → `setSearchParams({})`, список остаётся на месте.

## Out of scope / deferred

1. **Метрики «паллетоместа/тонны/% заполненности»** — для защиты решения можно будет придумать честный способ их выводить (например, нормировка по средней исторической отгрузке). Пока на экране склада — «доки K/N».
2. **Графики и мониторинг отклонений** — shipment_facts остаются в БД, но экрана /deviations нет. К защите можем добавить отдельный экран или раздел в README с графиком качества прогноза.
3. **Аутентификация/роли** — в Figma не показано, не делаем.
4. **Комментарии к заявке в overlay** — в Figma видно строку «добавлен комментарий», но UI для ввода комментария не показан. Пока — поддержка в модели (event `comment_added`), но без UI. Можно будет добавить позже.
5. **Фильтры и поиск в таблице заявок** — в Figma не показаны; не делаем. Только фильтр по приоритету на дашборде.
6. **Пагинация в таблицах** — в Figma таблицы показаны «как есть», без контролов. Делаем бесконечный скролл или LIMIT 100 без пагинации.
7. **TikTok Sans fallback** — если шрифт не подтянется с Google Fonts, UI останется функциональным на system-ui.
8. **Иконка «склад/планшет» в sidebar** — третья иконка пока без действия (no-op), пометим в `TODO`. К защите решим — либо placeholder под настройки, либо удалим.

## Rollout

Одним большим PR (стратегия A):

1. Alembic-миграция: drop `dock_schedules`, alter `transport_requests`, create `transport_request_events`.
2. Обновление моделей SQLAlchemy, schemas Pydantic, routers, `transport_planner`, добавление cron job для обновления `execution_status`.
3. Обновление `seed.py` (DOCKS_PER_WAREHOUSE=6), проверка, что сид проходит.
4. Удаление из фронта всего из раздела «Dropped».
5. Обновление `index.css`, подгрузка шрифтов, новые токены.
6. Новый `Sidebar`, `AppLayout`.
7. Переписывание трёх страниц (`Dashboard`, `WarehouseDetail`, `TransportRequests`) и всех новых UI-компонентов.
8. `RequestOverlay` с query-param routing.
9. Ручное тестирование: сид, запуск планировщика, открытие каждого экрана, проверка кнопок и overlay.
10. Обновление `README.md`: перечень assumptions (TRUCK_CAPACITY, DOCKS_PER_WAREHOUSE и т. д.), запуск.

## Open questions to resolve during implementation

1. **3-я иконка sidebar.** Подождать, пока собираем UI, и решить: placeholder под настройки, ссылка на `/` (дубль Дашборд), или удалить. Поставить `TODO(sidebar)`, обсудить до финального коммита.
2. **Количество колонок grid на экране склада.** Дизайн показывает 12:00–19:00 (8 столбцов), но наши реальные данные могут быть в любой период. Для первой версии — фиксированное окно «today, 12:00–20:00». Когда будут реальные forecasts — пересмотрим.
3. **Unit-тесты.** В текущем MVP их почти нет. В этот PR — не добавляем (стратегия A, скорость). К защите, если останется время, — добавить smoke-тесты на `transport_planner` и новые endpoints.
