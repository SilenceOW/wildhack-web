# WildHack Frontend MVP Design

## Overview

MVP фронтенда для системы автоматического вызова транспорта. 5 экранов, цветовая гамма Wildberries, элегантные анимации. Данные из работающего FastAPI бэкенда.

## Layout

Collapsible sidebar — по умолчанию свёрнут (64px, иконки), раскрывается по клику на бургер/пустое место (220px, иконки + текст). Плавная анимация 250ms ease-out. Top bar с заголовком страницы, таймстампом обновления, аватаром.

## Color System

| Token | Value | Usage |
|---|---|---|
| `--wb-purple` | `#6B3FA0` | Primary — sidebar, кнопки, акценты |
| `--wb-purple-dark` | `#4A2B73` | Sidebar gradient end |
| `--wb-purple-light` | `#F3EFFA` | Hover, badges, subtle backgrounds |
| `--wb-purple-muted` | `#B794D4` | Графики (нормальные значения) |
| `--wb-red` | `#E53935` | Алерты, дефицит, overflow |
| `--wb-red-light` | `#FFF3F3` | Фон алертных badges |
| `--wb-green` | `#2E7D32` | Успех, подтверждённые статусы |
| `--wb-green-light` | `#E8F5E9` | Фон зелёных badges |
| `--wb-amber` | `#F59E0B` | Предупреждения (средний уровень) |
| `--bg-page` | `#F8F7FC` | Фон страницы (лёгкий фиолетовый оттенок) |
| `--bg-card` | `#FFFFFF` | Карточки |
| `--border` | `#F0EEF5` | Borders карточек |
| `--text-primary` | `#1A1A2E` | Основной текст |
| `--text-secondary` | `#999999` | Подписи, labels |

Тени карточек: `0 1px 4px rgba(107, 63, 160, 0.06)`.

## Animations

Принцип: subtle, функциональные, не отвлекают.

- **Карточки при загрузке:** fade-in + translate-y(8px→0), stagger 50ms между карточками
- **KPI числа:** count-up от 0 до значения за 600ms (ease-out)
- **Progress bars:** ширина 0%→значение за 400ms
- **Hover карточки:** translate-y(-2px) + усиление тени, 200ms
- **Строки таблиц:** fade-in, stagger 30ms
- **Page transitions:** fade 150ms
- **Sidebar collapse/expand:** width transition 250ms ease-out, текст fade 150ms
- **AlertIndicator:** пульсирующая точка (CSS pulse animation)

## Reusable Components

### Sidebar
- Collapsible: 64px (icons) ↔ 220px (icons + text)
- Gradient background: `--wb-purple` → `--wb-purple-dark`
- Active item: `rgba(255,255,255,0.15)` background, border-radius 10px
- Badge для алертов на Dashboard иконке
- Tooltip на иконках в свёрнутом состоянии
- Иконки навигации (Phosphor duotone): ChartBar Дашборд, ChartLineUp Отклонения, Warehouse Склады, Truck Заявки
- GearSix Настройки внизу (отделены divider)

### TopBar
- Заголовок страницы (16px, font-weight 600)
- "Обновлено X мин назад" справа
- Аватар пользователя (инициалы, фиолетовый круг)

### StatCard
- Border-radius 12px, border: 1px solid `--border`
- Label: uppercase, letter-spacing 0.5px, `--text-secondary`
- Value: 24px font-weight 700
- Count-up animation при появлении
- Вариант с алертом: красный border + красный label

### StatusBadge
- Pill shape (border-radius 10px), padding 2px 8px, font-size 10px
- `auto_created`: bg `--wb-purple-light`, color `--wb-purple`
- `confirmed`: bg `--wb-green-light`, color `--wb-green`
- `rejected`: bg `--wb-red-light`, color `--wb-red`
- `completed`: bg `#F5F5F5`, color `#666`

### DataTable
- Header: uppercase, letter-spacing, `--text-secondary`, font-size 11px
- Rows: hover → bg `--wb-purple-light`, cursor pointer
- Sortable columns (клик на header)
- Fade-in stagger на строки

### BarChart (Recharts)
- Normal bars: gradient `#8B5FBF` → `#B794D4`
- Alert bars (overflow): gradient `#E53935` → `#FF6659`
- Border-radius на барах: 4px top
- Tooltip в WB стиле

### LineChart (Recharts)
- Predicted: solid line `--wb-purple`, stroke-width 2
- Actual: dashed line `#999`, stroke-width 2
- Area fill под predicted: `rgba(107, 63, 160, 0.08)`
- Dots on hover

### CapacityBar
- Height: 8px, border-radius 4px, bg `#F0EEF5`
- Fill color by threshold: <60% green, 60-85% amber, >85% red
- Animated width on load (400ms)
- Label: процент справа

### AlertIndicator
- 8px red dot with CSS pulse animation
- Используется в sidebar badge и таблице складов

## Screens

### 1. Dashboard (`/`)

API: `GET /api/dashboard/overview`, `GET /api/transport-requests?limit=5`

Layout:
```
[StatCard: Складов] [StatCard: Заявок] [StatCard: Машин] [StatCard: ⚠ Алертов]

[BarChart: Загрузка складов          ] [Мини-таблица: Последние заявки]
 — бары по складам, красные для        — 5 строк: склад, StatusBadge,
   overflow                              vehicle_count
 — клик на бар → WarehouseDetail       — клик → RequestCard
```

- StatCards с count-up, staggered fade-in
- BarChart: кликабельные бары, tooltip с деталями
- Мини-таблица: компактная, без пагинации

### 2. Deviations (`/deviations`)

API: `GET /api/dashboard/deviations`, `GET /api/warehouses`

Layout:
```
[Select: выбор склада]

[LineChart: прогноз vs факт]
 — фиолетовая линия (predicted)
 — серая пунктирная (actual)
 — area fill под predicted

[DataTable: Таблица отклонений]
 — route_id, timestamp, predicted, actual, deviation%
 — deviation% цвет: <10% зелёный, 10-30% amber, >30% красный
```

### 3. WarehouseDetail (`/warehouses/:id`)

API: `GET /api/warehouses/:id`, `GET /api/warehouses/:id/docks`, `GET /api/transport-requests?warehouse_id=:id`

Layout:
```
[← Назад] [Название склада] [CapacityBar: загрузка хранилища]

[StatCard: Доков] [StatCard: Активных заявок] [StatCard: Дефицит машин]

[DataTable: Доки]                    
 — имя, is_active (зелёная/серая точка)

[DataTable: Заявки по складу]
 — время, vehicle_count, статус, автор
 — клик → RequestCard
```

### 4. TransportRequests (`/requests`)

API: `GET /api/transport-requests`

Layout:
```
[Filters: Select склад | Chips статус | DateRange]

[DataTable: Все заявки]
 — склад, время слота, vehicle_count, StatusBadge, автор, created_at
 — сортировка по любой колонке
 — пагинация (limit/offset)
 — клик на строку → RequestCard
```

Chips для статуса: все / auto_created / confirmed / rejected / completed. Active chip — filled `--wb-purple`, inactive — outline.

### 5. RequestCard (`/requests/:id`)

API: `GET /api/transport-requests/:id`, `PATCH /api/transport-requests/:id`, `GET /api/warehouses/:id/docks`

Layout:
```
[← Назад к заявкам] [ID заявки] [StatusBadge]

[Детали]
 — Склад: название (линк)
 — Временной слот: start — end
 — Док: название или "Не назначен"
 — Кол-во машин: число
 — Автор: system / manual
 — Создана: дата

[Override форма]
 — vehicle_count: number input
 — dock: select из доков склада
 — Кнопки: [Подтвердить ✓] [Отклонить ✕]
   — Подтвердить: зелёный, PATCH status=confirmed
   — Отклонить: красный outline, PATCH status=rejected
```

## File Structure

```
frontend/src/
├── App.tsx                    — router + QueryClientProvider
├── main.tsx
├── index.css                  — CSS variables, global styles, animations
├── api/
│   └── client.ts              — fetchJson helper
├── hooks/
│   ├── useWarehouses.ts       — React Query hooks
│   ├── useTransportRequests.ts
│   ├── useDashboard.ts
│   └── useForecasts.ts
├── components/
│   ├── layout/
│   │   ├── Sidebar.tsx
│   │   ├── TopBar.tsx
│   │   └── AppLayout.tsx      — sidebar + topbar + content wrapper
│   ├── ui/
│   │   ├── StatCard.tsx
│   │   ├── StatusBadge.tsx
│   │   ├── DataTable.tsx
│   │   ├── CapacityBar.tsx
│   │   ├── AlertIndicator.tsx
│   │   └── FilterChips.tsx
│   └── charts/
│       ├── WarehouseBarChart.tsx
│       └── DeviationLineChart.tsx
└── pages/
    ├── Dashboard.tsx
    ├── Deviations.tsx
    ├── WarehouseDetail.tsx
    ├── TransportRequests.tsx
    └── RequestCard.tsx
```

## Tech Notes

- **React Query:** auto-refetch каждые 30 секунд для dashboard (polling), staleTime: 10s
- **Router:** react-router-dom v7 (уже установлен)
- **Charts:** Recharts (уже установлен)
- **Styling:** Tailwind CSS v4 + CSS custom properties для WB палитры
- **No shadcn:** для MVP пишем компоненты вручную на Tailwind — быстрее, чем настраивать shadcn под WB тему
- **Icons:** Phosphor Icons (`@phosphor-icons/react`) — duotone стиль, основной + полупрозрачный fill под WB-тему
