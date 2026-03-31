# WildHack Frontend MVP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build 5-screen MVP frontend with WB color scheme, Phosphor duotone icons, collapsible sidebar, animated components, and live data from FastAPI backend.

**Architecture:** React SPA with react-router-dom, React Query for data fetching (polling), Recharts for charts, Tailwind CSS + CSS custom properties for WB theme. Collapsible sidebar layout wrapping all pages.

**Tech Stack:** React 19, TypeScript, Vite, Tailwind CSS v4, Recharts, React Query, Phosphor Icons, react-router-dom v7

---

## File Map

```
frontend/src/
├── index.css                          — CSS variables, animations, global styles
├── App.tsx                            — routing with AppLayout wrapper
├── main.tsx                           — entry point (exists)
├── api/
│   ├── client.ts                      — fetchJson helper (exists)
│   └── types.ts                       — TypeScript interfaces for API responses
├── hooks/
│   ├── useDashboard.ts
│   ├── useWarehouses.ts
│   ├── useTransportRequests.ts
│   └── useForecasts.ts
├── components/
│   ├── layout/
│   │   ├── Sidebar.tsx
│   │   ├── TopBar.tsx
│   │   └── AppLayout.tsx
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

---

### Task 1: Global Styles + Install Dependencies

**Files:**
- Modify: `frontend/package.json` (via npm install)
- Modify: `frontend/src/index.css`

- [ ] **Step 1: Install Phosphor Icons**

```bash
cd /Users/miptcapybara/Documents/PROJECTS/ХАКАТОНЫ/WildHack/frontend
npm install @phosphor-icons/react
```

- [ ] **Step 2: Replace index.css with WB theme + animations**

Replace `frontend/src/index.css`:

```css
@import "tailwindcss";

@theme {
  --color-wb-purple: #6B3FA0;
  --color-wb-purple-dark: #4A2B73;
  --color-wb-purple-light: #F3EFFA;
  --color-wb-purple-muted: #B794D4;
  --color-wb-red: #E53935;
  --color-wb-red-light: #FFF3F3;
  --color-wb-green: #2E7D32;
  --color-wb-green-light: #E8F5E9;
  --color-wb-amber: #F59E0B;
  --color-bg-page: #F8F7FC;
  --color-bg-card: #FFFFFF;
  --color-border: #F0EEF5;
  --color-text-primary: #1A1A2E;
  --color-text-secondary: #999999;
}

/* Card shadow */
.card-shadow {
  box-shadow: 0 1px 4px rgba(107, 63, 160, 0.06);
}

.card-shadow-hover {
  box-shadow: 0 4px 12px rgba(107, 63, 160, 0.12);
}

/* Animations */
@keyframes fadeInUp {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes pulse-dot {
  0%, 100% {
    opacity: 1;
    transform: scale(1);
  }
  50% {
    opacity: 0.5;
    transform: scale(1.5);
  }
}

@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

.animate-fade-in-up {
  animation: fadeInUp 0.4s ease-out forwards;
  opacity: 0;
}

.animate-fade-in {
  animation: fadeIn 0.3s ease-out forwards;
}

.animate-pulse-dot {
  animation: pulse-dot 2s ease-in-out infinite;
}

/* Stagger delay utility — apply via style={{ animationDelay }} */
.stagger-1 { animation-delay: 50ms; }
.stagger-2 { animation-delay: 100ms; }
.stagger-3 { animation-delay: 150ms; }
.stagger-4 { animation-delay: 200ms; }

/* Page transition */
.page-enter {
  animation: fadeIn 0.15s ease-out;
}

/* Scrollbar styling */
::-webkit-scrollbar {
  width: 6px;
}
::-webkit-scrollbar-track {
  background: transparent;
}
::-webkit-scrollbar-thumb {
  background: var(--color-border);
  border-radius: 3px;
}
::-webkit-scrollbar-thumb:hover {
  background: var(--color-wb-purple-muted);
}
```

- [ ] **Step 3: Commit**

```bash
cd /Users/miptcapybara/Documents/PROJECTS/ХАКАТОНЫ/WildHack
git add frontend/package.json frontend/package-lock.json frontend/src/index.css
git commit -m "feat(frontend): WB theme CSS variables, animations, Phosphor Icons"
```

---

### Task 2: API Types + React Query Hooks

**Files:**
- Create: `frontend/src/api/types.ts`
- Create: `frontend/src/hooks/useDashboard.ts`
- Create: `frontend/src/hooks/useWarehouses.ts`
- Create: `frontend/src/hooks/useTransportRequests.ts`
- Create: `frontend/src/hooks/useForecasts.ts`

- [ ] **Step 1: Create API types**

Create `frontend/src/api/types.ts`:

```typescript
export interface Warehouse {
  id: string;
  name: string;
  capacity: number;
  current_load: number;
  created_at: string;
}

export interface WarehouseDetail extends Warehouse {
  dock_count: number;
  active_requests: number;
  load_percent: number;
}

export interface Dock {
  id: string;
  name: string;
  is_active: boolean;
  schedules: DockSchedule[];
}

export interface DockSchedule {
  id: string;
  time_slot_start: string;
  time_slot_end: string;
  status: string;
}

export interface TransportRequest {
  id: string;
  warehouse_id: string;
  dock_id: string | null;
  time_slot_start: string;
  time_slot_end: string;
  vehicle_count: number;
  status: "auto_created" | "confirmed" | "rejected" | "completed";
  author: "system" | "manual";
  created_at: string;
  updated_at: string;
}

export interface WarehouseSummary {
  warehouse_id: string;
  warehouse_name: string;
  capacity: number;
  current_load: number;
  load_percent: number;
  predicted_vehicles_needed: number;
  confirmed_vehicles: number;
  deficit: number;
  is_overflow_risk: boolean;
  is_deficit_alert: boolean;
}

export interface DashboardOverview {
  warehouses: WarehouseSummary[];
  total_warehouses: number;
  alerts_count: number;
}

export interface DeviationItem {
  warehouse_id: string;
  warehouse_name: string;
  route_id: number;
  timestamp: string;
  predicted_volume: number;
  actual_volume: number;
  deviation_percent: number;
}

export interface Forecast {
  id: string;
  route_id: number;
  timestamp: string;
  predicted_volume: number;
  model_version: string;
  created_at: string;
}

export interface AppConfig {
  truck_capacity: number;
  forecast_interval_minutes: number;
  planning_horizon_hours: number;
  overflow_threshold_percent: number;
  deficit_alert_threshold: number;
}
```

- [ ] **Step 2: Create hooks**

Create `frontend/src/hooks/useDashboard.ts`:

```typescript
import { useQuery } from "@tanstack/react-query";
import { fetchJson } from "../api/client";
import type { DashboardOverview, DeviationItem } from "../api/types";

export function useDashboardOverview() {
  return useQuery({
    queryKey: ["dashboard", "overview"],
    queryFn: () => fetchJson<DashboardOverview>("/dashboard/overview"),
    refetchInterval: 30_000,
    staleTime: 10_000,
  });
}

export function useDeviations() {
  return useQuery({
    queryKey: ["dashboard", "deviations"],
    queryFn: () =>
      fetchJson<{ items: DeviationItem[] }>("/dashboard/deviations"),
    staleTime: 10_000,
  });
}
```

Create `frontend/src/hooks/useWarehouses.ts`:

```typescript
import { useQuery } from "@tanstack/react-query";
import { fetchJson } from "../api/client";
import type { Warehouse, WarehouseDetail, Dock } from "../api/types";

export function useWarehouses() {
  return useQuery({
    queryKey: ["warehouses"],
    queryFn: () => fetchJson<Warehouse[]>("/warehouses"),
  });
}

export function useWarehouseDetail(id: string) {
  return useQuery({
    queryKey: ["warehouses", id],
    queryFn: () => fetchJson<WarehouseDetail>(`/warehouses/${id}`),
    enabled: !!id,
  });
}

export function useWarehouseDocks(id: string) {
  return useQuery({
    queryKey: ["warehouses", id, "docks"],
    queryFn: () => fetchJson<Dock[]>(`/warehouses/${id}/docks`),
    enabled: !!id,
  });
}
```

Create `frontend/src/hooks/useTransportRequests.ts`:

```typescript
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fetchJson } from "../api/client";
import type { TransportRequest } from "../api/types";

interface RequestFilters {
  warehouse_id?: string;
  status?: string;
  limit?: number;
  offset?: number;
}

export function useTransportRequests(filters: RequestFilters = {}) {
  const params = new URLSearchParams();
  if (filters.warehouse_id) params.set("warehouse_id", filters.warehouse_id);
  if (filters.status) params.set("status", filters.status);
  if (filters.limit) params.set("limit", String(filters.limit));
  if (filters.offset) params.set("offset", String(filters.offset));
  const qs = params.toString();

  return useQuery({
    queryKey: ["transport-requests", filters],
    queryFn: () =>
      fetchJson<TransportRequest[]>(`/transport-requests${qs ? `?${qs}` : ""}`),
    staleTime: 10_000,
  });
}

export function useTransportRequest(id: string) {
  return useQuery({
    queryKey: ["transport-requests", id],
    queryFn: () => fetchJson<TransportRequest>(`/transport-requests/${id}`),
    enabled: !!id,
  });
}

export function useUpdateRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      ...body
    }: {
      id: string;
      dock_id?: string | null;
      vehicle_count?: number;
      status?: string;
    }) =>
      fetchJson<TransportRequest>(`/transport-requests/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["transport-requests"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}
```

Create `frontend/src/hooks/useForecasts.ts`:

```typescript
import { useQuery } from "@tanstack/react-query";
import { fetchJson } from "../api/client";
import type { Forecast } from "../api/types";

export function useForecasts(warehouseId: string) {
  return useQuery({
    queryKey: ["forecasts", warehouseId],
    queryFn: () => fetchJson<Forecast[]>(`/forecasts/${warehouseId}`),
    enabled: !!warehouseId,
  });
}
```

- [ ] **Step 3: Commit**

```bash
cd /Users/miptcapybara/Documents/PROJECTS/ХАКАТОНЫ/WildHack
git add frontend/src/api/types.ts frontend/src/hooks/
git commit -m "feat(frontend): API types and React Query hooks for all endpoints"
```

---

### Task 3: Layout Components — Sidebar, TopBar, AppLayout

**Files:**
- Create: `frontend/src/components/layout/Sidebar.tsx`
- Create: `frontend/src/components/layout/TopBar.tsx`
- Create: `frontend/src/components/layout/AppLayout.tsx`
- Modify: `frontend/src/App.tsx`

- [ ] **Step 1: Create Sidebar**

Create `frontend/src/components/layout/Sidebar.tsx`:

```tsx
import { useState } from "react";
import { NavLink } from "react-router-dom";
import {
  ChartBar,
  ChartLineUp,
  Warehouse,
  Truck,
  GearSix,
  List,
  X,
} from "@phosphor-icons/react";

const NAV_ITEMS = [
  { to: "/", icon: ChartBar, label: "Дашборд" },
  { to: "/deviations", icon: ChartLineUp, label: "Отклонения" },
  { to: "/warehouses", icon: Warehouse, label: "Склады" },
  { to: "/requests", icon: Truck, label: "Заявки" },
];

export default function Sidebar() {
  const [expanded, setExpanded] = useState(false);

  return (
    <aside
      className="h-screen flex flex-col flex-shrink-0 transition-all duration-250 ease-out overflow-hidden"
      style={{
        width: expanded ? 220 : 64,
        background: "linear-gradient(180deg, #6B3FA0 0%, #4A2B73 100%)",
      }}
    >
      {/* Toggle */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="flex items-center gap-3 px-4 py-4 text-white hover:bg-white/10 transition-colors"
      >
        {expanded ? <X size={22} weight="bold" /> : <List size={22} weight="bold" />}
        {expanded && (
          <span className="text-base font-bold tracking-tight whitespace-nowrap animate-fade-in">
            WildHack
          </span>
        )}
      </button>

      {/* Nav */}
      <nav className="flex-1 flex flex-col gap-1 px-2 mt-2">
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === "/"}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-[10px] transition-colors relative group ${
                expanded ? "px-3 py-2.5" : "px-0 py-2.5 justify-center"
              } ${isActive ? "bg-white/15 text-white" : "text-white/60 hover:text-white hover:bg-white/10"}`
            }
          >
            <item.icon size={22} weight="duotone" />
            {expanded && (
              <span className="text-[13px] font-medium whitespace-nowrap animate-fade-in">
                {item.label}
              </span>
            )}
            {/* Tooltip when collapsed */}
            {!expanded && (
              <div className="absolute left-full ml-2 px-2 py-1 bg-gray-900 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50">
                {item.label}
              </div>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Settings */}
      <div className="border-t border-white/15 mx-2 px-0 py-2">
        <button
          className={`flex items-center gap-3 rounded-[10px] text-white/60 hover:text-white hover:bg-white/10 transition-colors w-full ${
            expanded ? "px-3 py-2.5" : "py-2.5 justify-center"
          }`}
        >
          <GearSix size={22} weight="duotone" />
          {expanded && (
            <span className="text-[13px] font-medium whitespace-nowrap animate-fade-in">
              Настройки
            </span>
          )}
        </button>
      </div>
    </aside>
  );
}
```

- [ ] **Step 2: Create TopBar**

Create `frontend/src/components/layout/TopBar.tsx`:

```tsx
interface TopBarProps {
  title: string;
}

export default function TopBar({ title }: TopBarProps) {
  return (
    <header className="bg-bg-card px-6 py-3 border-b border-border flex items-center justify-between">
      <h1 className="text-base font-semibold text-text-primary">{title}</h1>
      <div className="flex items-center gap-3">
        <span className="text-[11px] text-text-secondary">
          Обновлено только что
        </span>
        <div className="w-8 h-8 bg-wb-purple-light rounded-full flex items-center justify-center text-[13px] font-semibold text-wb-purple">
          АК
        </div>
      </div>
    </header>
  );
}
```

- [ ] **Step 3: Create AppLayout**

Create `frontend/src/components/layout/AppLayout.tsx`:

```tsx
import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar";

export default function AppLayout() {
  return (
    <div className="flex h-screen bg-bg-page">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <main className="flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Update App.tsx with layout wrapper**

Replace `frontend/src/App.tsx`:

```tsx
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import AppLayout from "./components/layout/AppLayout";
import Dashboard from "./pages/Dashboard";
import Deviations from "./pages/Deviations";
import WarehouseDetail from "./pages/WarehouseDetail";
import TransportRequests from "./pages/TransportRequests";
import RequestCard from "./pages/RequestCard";

const queryClient = new QueryClient();

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/deviations" element={<Deviations />} />
            <Route path="/warehouses/:id" element={<WarehouseDetail />} />
            <Route path="/requests" element={<TransportRequests />} />
            <Route path="/requests/:id" element={<RequestCard />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
```

- [ ] **Step 5: Verify in browser**

Open http://localhost:5173 — should see collapsible sidebar with Phosphor icons and placeholder pages.

- [ ] **Step 6: Commit**

```bash
cd /Users/miptcapybara/Documents/PROJECTS/ХАКАТОНЫ/WildHack
git add frontend/src/components/layout/ frontend/src/App.tsx
git commit -m "feat(frontend): collapsible sidebar, top bar, app layout"
```

---

### Task 4: UI Components — StatCard, StatusBadge, CapacityBar, AlertIndicator, FilterChips

**Files:**
- Create: `frontend/src/components/ui/StatCard.tsx`
- Create: `frontend/src/components/ui/StatusBadge.tsx`
- Create: `frontend/src/components/ui/CapacityBar.tsx`
- Create: `frontend/src/components/ui/AlertIndicator.tsx`
- Create: `frontend/src/components/ui/FilterChips.tsx`

- [ ] **Step 1: Create StatCard**

Create `frontend/src/components/ui/StatCard.tsx`:

```tsx
import { useEffect, useRef, useState } from "react";

interface StatCardProps {
  label: string;
  value: number;
  alert?: boolean;
  delay?: number;
}

function useCountUp(target: number, duration = 600) {
  const [value, setValue] = useState(0);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const start = performance.now();
    const step = (now: number) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3); // ease-out cubic
      setValue(Math.round(eased * target));
      if (progress < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, [target, duration]);

  return value;
}

export default function StatCard({ label, value, alert, delay = 0 }: StatCardProps) {
  const displayed = useCountUp(value);

  return (
    <div
      className={`bg-bg-card rounded-xl p-4 card-shadow border animate-fade-in-up transition-all duration-200 hover:-translate-y-0.5 hover:card-shadow-hover ${
        alert ? "border-wb-red/20" : "border-border"
      }`}
      style={{ animationDelay: `${delay}ms` }}
    >
      <div
        className={`text-[10px] uppercase tracking-wider font-medium ${
          alert ? "text-wb-red" : "text-text-secondary"
        }`}
      >
        {alert && "⚠ "}
        {label}
      </div>
      <div
        className={`text-2xl font-bold mt-1 ${
          alert ? "text-wb-red" : "text-text-primary"
        }`}
      >
        {displayed}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Create StatusBadge**

Create `frontend/src/components/ui/StatusBadge.tsx`:

```tsx
const STATUS_STYLES: Record<string, string> = {
  auto_created: "bg-wb-purple-light text-wb-purple",
  confirmed: "bg-wb-green-light text-wb-green",
  rejected: "bg-wb-red-light text-wb-red",
  completed: "bg-gray-100 text-gray-500",
};

const STATUS_LABELS: Record<string, string> = {
  auto_created: "Создана",
  confirmed: "Подтверждена",
  rejected: "Отклонена",
  completed: "Выполнена",
};

interface StatusBadgeProps {
  status: string;
}

export default function StatusBadge({ status }: StatusBadgeProps) {
  return (
    <span
      className={`inline-block rounded-[10px] px-2 py-0.5 text-[10px] font-medium ${
        STATUS_STYLES[status] ?? "bg-gray-100 text-gray-500"
      }`}
    >
      {STATUS_LABELS[status] ?? status}
    </span>
  );
}
```

- [ ] **Step 3: Create CapacityBar**

Create `frontend/src/components/ui/CapacityBar.tsx`:

```tsx
import { useEffect, useState } from "react";

interface CapacityBarProps {
  percent: number;
  showLabel?: boolean;
}

export default function CapacityBar({ percent, showLabel = true }: CapacityBarProps) {
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => setWidth(Math.min(percent, 100)), 100);
    return () => clearTimeout(timer);
  }, [percent]);

  const color =
    percent >= 85
      ? "bg-wb-red"
      : percent >= 60
        ? "bg-wb-amber"
        : "bg-wb-green";

  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-2 rounded-full bg-border overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-400 ease-out ${color}`}
          style={{ width: `${width}%` }}
        />
      </div>
      {showLabel && (
        <span className="text-xs text-text-secondary w-10 text-right">
          {percent.toFixed(0)}%
        </span>
      )}
    </div>
  );
}
```

- [ ] **Step 4: Create AlertIndicator**

Create `frontend/src/components/ui/AlertIndicator.tsx`:

```tsx
export default function AlertIndicator() {
  return (
    <span className="inline-block w-2 h-2 rounded-full bg-wb-red animate-pulse-dot" />
  );
}
```

- [ ] **Step 5: Create FilterChips**

Create `frontend/src/components/ui/FilterChips.tsx`:

```tsx
interface FilterChipsProps {
  options: { value: string; label: string }[];
  selected: string;
  onChange: (value: string) => void;
}

export default function FilterChips({ options, selected, onChange }: FilterChipsProps) {
  return (
    <div className="flex gap-2">
      {options.map((opt) => (
        <button
          key={opt.value}
          onClick={() => onChange(opt.value)}
          className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-200 ${
            selected === opt.value
              ? "bg-wb-purple text-white"
              : "bg-transparent text-text-secondary border border-border hover:border-wb-purple-muted hover:text-wb-purple"
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}
```

- [ ] **Step 6: Commit**

```bash
cd /Users/miptcapybara/Documents/PROJECTS/ХАКАТОНЫ/WildHack
git add frontend/src/components/ui/
git commit -m "feat(frontend): UI components — StatCard, StatusBadge, CapacityBar, AlertIndicator, FilterChips"
```

---

### Task 5: DataTable Component

**Files:**
- Create: `frontend/src/components/ui/DataTable.tsx`

- [ ] **Step 1: Create DataTable**

Create `frontend/src/components/ui/DataTable.tsx`:

```tsx
import { useState } from "react";

interface Column<T> {
  key: string;
  header: string;
  render: (row: T) => React.ReactNode;
  sortable?: boolean;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  onRowClick?: (row: T) => void;
  keyExtractor: (row: T) => string;
}

export default function DataTable<T>({
  columns,
  data,
  onRowClick,
  keyExtractor,
}: DataTableProps<T>) {
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortAsc, setSortAsc] = useState(true);

  const handleSort = (key: string) => {
    if (sortKey === key) {
      setSortAsc(!sortAsc);
    } else {
      setSortKey(key);
      setSortAsc(true);
    }
  };

  const sorted = sortKey
    ? [...data].sort((a, b) => {
        const aVal = (a as Record<string, unknown>)[sortKey];
        const bVal = (b as Record<string, unknown>)[sortKey];
        if (aVal == null || bVal == null) return 0;
        const cmp = aVal < bVal ? -1 : aVal > bVal ? 1 : 0;
        return sortAsc ? cmp : -cmp;
      })
    : data;

  return (
    <div className="bg-bg-card rounded-xl border border-border card-shadow overflow-hidden">
      <table className="w-full">
        <thead>
          <tr className="border-b border-border">
            {columns.map((col) => (
              <th
                key={col.key}
                onClick={() => col.sortable && handleSort(col.key)}
                className={`text-left text-[11px] uppercase tracking-wider text-text-secondary font-medium px-4 py-3 ${
                  col.sortable ? "cursor-pointer hover:text-wb-purple select-none" : ""
                }`}
              >
                {col.header}
                {sortKey === col.key && (
                  <span className="ml-1">{sortAsc ? "↑" : "↓"}</span>
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sorted.map((row, i) => (
            <tr
              key={keyExtractor(row)}
              onClick={() => onRowClick?.(row)}
              className={`border-b border-border/50 last:border-0 animate-fade-in transition-colors ${
                onRowClick ? "cursor-pointer hover:bg-wb-purple-light" : ""
              }`}
              style={{ animationDelay: `${i * 30}ms` }}
            >
              {columns.map((col) => (
                <td key={col.key} className="px-4 py-3 text-sm text-text-primary">
                  {col.render(row)}
                </td>
              ))}
            </tr>
          ))}
          {sorted.length === 0 && (
            <tr>
              <td
                colSpan={columns.length}
                className="px-4 py-8 text-center text-sm text-text-secondary"
              >
                Нет данных
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
cd /Users/miptcapybara/Documents/PROJECTS/ХАКАТОНЫ/WildHack
git add frontend/src/components/ui/DataTable.tsx
git commit -m "feat(frontend): DataTable component with sorting and row animations"
```

---

### Task 6: Chart Components

**Files:**
- Create: `frontend/src/components/charts/WarehouseBarChart.tsx`
- Create: `frontend/src/components/charts/DeviationLineChart.tsx`

- [ ] **Step 1: Create WarehouseBarChart**

Create `frontend/src/components/charts/WarehouseBarChart.tsx`:

```tsx
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import type { WarehouseSummary } from "../../api/types";

interface Props {
  data: WarehouseSummary[];
  onBarClick?: (warehouseId: string) => void;
}

export default function WarehouseBarChart({ data, onBarClick }: Props) {
  const chartData = data.map((w) => ({
    name: w.warehouse_name.replace("Склад ", ""),
    load: w.load_percent,
    id: w.warehouse_id,
    overflow: w.is_overflow_risk,
  }));

  return (
    <div className="bg-bg-card rounded-xl border border-border card-shadow p-4">
      <div className="text-[11px] text-text-secondary mb-3">
        Загрузка складов
      </div>
      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={chartData}>
          <XAxis
            dataKey="name"
            tick={{ fontSize: 10, fill: "#999" }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tick={{ fontSize: 10, fill: "#999" }}
            axisLine={false}
            tickLine={false}
            domain={[0, 100]}
            unit="%"
          />
          <Tooltip
            contentStyle={{
              background: "#1A1A2E",
              border: "none",
              borderRadius: 8,
              color: "#fff",
              fontSize: 12,
            }}
            formatter={(value: number) => [`${value.toFixed(1)}%`, "Загрузка"]}
          />
          <Bar
            dataKey="load"
            radius={[4, 4, 0, 0]}
            cursor="pointer"
            onClick={(entry) => onBarClick?.(entry.id)}
          >
            {chartData.map((entry, i) => (
              <Cell
                key={i}
                fill={entry.overflow ? "#E53935" : "#8B5FBF"}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
```

- [ ] **Step 2: Create DeviationLineChart**

Create `frontend/src/components/charts/DeviationLineChart.tsx`:

```tsx
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Area,
  ComposedChart,
} from "recharts";
import type { DeviationItem } from "../../api/types";

interface Props {
  data: DeviationItem[];
}

export default function DeviationLineChart({ data }: Props) {
  const chartData = data
    .slice()
    .sort((a, b) => a.timestamp.localeCompare(b.timestamp))
    .map((d) => ({
      time: new Date(d.timestamp).toLocaleTimeString("ru-RU", {
        hour: "2-digit",
        minute: "2-digit",
      }),
      predicted: d.predicted_volume,
      actual: d.actual_volume,
    }));

  return (
    <div className="bg-bg-card rounded-xl border border-border card-shadow p-4">
      <div className="text-[11px] text-text-secondary mb-3">
        Прогноз vs Факт
      </div>
      <ResponsiveContainer width="100%" height={260}>
        <ComposedChart data={chartData}>
          <XAxis
            dataKey="time"
            tick={{ fontSize: 10, fill: "#999" }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tick={{ fontSize: 10, fill: "#999" }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            contentStyle={{
              background: "#1A1A2E",
              border: "none",
              borderRadius: 8,
              color: "#fff",
              fontSize: 12,
            }}
          />
          <Area
            type="monotone"
            dataKey="predicted"
            fill="rgba(107, 63, 160, 0.08)"
            stroke="none"
          />
          <Line
            type="monotone"
            dataKey="predicted"
            stroke="#6B3FA0"
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 4, fill: "#6B3FA0" }}
            name="Прогноз"
          />
          <Line
            type="monotone"
            dataKey="actual"
            stroke="#999"
            strokeWidth={2}
            strokeDasharray="6 3"
            dot={false}
            activeDot={{ r: 4, fill: "#999" }}
            name="Факт"
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
```

- [ ] **Step 3: Commit**

```bash
cd /Users/miptcapybara/Documents/PROJECTS/ХАКАТОНЫ/WildHack
git add frontend/src/components/charts/
git commit -m "feat(frontend): WarehouseBarChart and DeviationLineChart components"
```

---

### Task 7: Dashboard Page

**Files:**
- Modify: `frontend/src/pages/Dashboard.tsx`

- [ ] **Step 1: Implement Dashboard**

Replace `frontend/src/pages/Dashboard.tsx`:

```tsx
import { useNavigate } from "react-router-dom";
import TopBar from "../components/layout/TopBar";
import StatCard from "../components/ui/StatCard";
import StatusBadge from "../components/ui/StatusBadge";
import WarehouseBarChart from "../components/charts/WarehouseBarChart";
import { useDashboardOverview } from "../hooks/useDashboard";
import { useTransportRequests } from "../hooks/useTransportRequests";
import type { TransportRequest } from "../api/types";

export default function Dashboard() {
  const navigate = useNavigate();
  const { data: overview, isLoading } = useDashboardOverview();
  const { data: recentRequests } = useTransportRequests({ limit: 5 });

  if (isLoading || !overview) {
    return (
      <>
        <TopBar title="Дашборд" />
        <div className="p-6 text-text-secondary">Загрузка...</div>
      </>
    );
  }

  const totalVehicles = overview.warehouses.reduce(
    (sum, w) => sum + w.predicted_vehicles_needed,
    0
  );

  return (
    <>
      <TopBar title="Дашборд" />
      <div className="p-6 page-enter">
        {/* KPI Cards */}
        <div className="grid grid-cols-4 gap-4 mb-6">
          <StatCard label="Складов" value={overview.total_warehouses} delay={0} />
          <StatCard
            label="Заявок"
            value={recentRequests?.length ?? 0}
            delay={50}
          />
          <StatCard label="Машин" value={totalVehicles} delay={100} />
          <StatCard
            label="Алертов"
            value={overview.alerts_count}
            alert={overview.alerts_count > 0}
            delay={150}
          />
        </div>

        {/* Charts + Mini table */}
        <div className="grid grid-cols-5 gap-4">
          <div className="col-span-3">
            <WarehouseBarChart
              data={overview.warehouses.slice(0, 15)}
              onBarClick={(id) => navigate(`/warehouses/${id}`)}
            />
          </div>
          <div className="col-span-2 bg-bg-card rounded-xl border border-border card-shadow p-4">
            <div className="text-[11px] text-text-secondary mb-3">
              Последние заявки
            </div>
            <div className="space-y-0">
              {recentRequests?.map((req: TransportRequest) => (
                <div
                  key={req.id}
                  onClick={() => navigate(`/requests/${req.id}`)}
                  className="flex items-center justify-between py-2.5 border-b border-border/50 last:border-0 cursor-pointer hover:bg-wb-purple-light/50 -mx-2 px-2 rounded transition-colors"
                >
                  <div className="text-sm text-text-primary">
                    {req.vehicle_count} машин
                  </div>
                  <StatusBadge status={req.status} />
                </div>
              ))}
              {(!recentRequests || recentRequests.length === 0) && (
                <div className="text-sm text-text-secondary py-4 text-center">
                  Нет заявок
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
```

- [ ] **Step 2: Verify**

Open http://localhost:5173 — should see dashboard with KPI cards (count-up), bar chart, and mini requests table with live data from backend.

- [ ] **Step 3: Commit**

```bash
cd /Users/miptcapybara/Documents/PROJECTS/ХАКАТОНЫ/WildHack
git add frontend/src/pages/Dashboard.tsx
git commit -m "feat(frontend): Dashboard page — KPI cards, bar chart, recent requests"
```

---

### Task 8: TransportRequests Page

**Files:**
- Modify: `frontend/src/pages/TransportRequests.tsx`

- [ ] **Step 1: Implement TransportRequests**

Replace `frontend/src/pages/TransportRequests.tsx`:

```tsx
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import TopBar from "../components/layout/TopBar";
import DataTable from "../components/ui/DataTable";
import StatusBadge from "../components/ui/StatusBadge";
import FilterChips from "../components/ui/FilterChips";
import { useTransportRequests } from "../hooks/useTransportRequests";
import { useWarehouses } from "../hooks/useWarehouses";
import type { TransportRequest } from "../api/types";

const STATUS_OPTIONS = [
  { value: "", label: "Все" },
  { value: "auto_created", label: "Создана" },
  { value: "confirmed", label: "Подтверждена" },
  { value: "rejected", label: "Отклонена" },
  { value: "completed", label: "Выполнена" },
];

export default function TransportRequests() {
  const navigate = useNavigate();
  const [statusFilter, setStatusFilter] = useState("");
  const [warehouseFilter, setWarehouseFilter] = useState("");

  const { data: requests, isLoading } = useTransportRequests({
    status: statusFilter || undefined,
    warehouse_id: warehouseFilter || undefined,
    limit: 100,
  });
  const { data: warehouses } = useWarehouses();

  const warehouseMap = Object.fromEntries(
    warehouses?.map((w) => [w.id, w.name]) ?? []
  );

  const columns = [
    {
      key: "warehouse_id",
      header: "Склад",
      render: (r: TransportRequest) => warehouseMap[r.warehouse_id] ?? "—",
      sortable: true,
    },
    {
      key: "time_slot_start",
      header: "Время слота",
      render: (r: TransportRequest) =>
        new Date(r.time_slot_start).toLocaleString("ru-RU", {
          day: "2-digit",
          month: "2-digit",
          hour: "2-digit",
          minute: "2-digit",
        }),
      sortable: true,
    },
    {
      key: "vehicle_count",
      header: "Машин",
      render: (r: TransportRequest) => (
        <span className="font-semibold">{r.vehicle_count}</span>
      ),
      sortable: true,
    },
    {
      key: "status",
      header: "Статус",
      render: (r: TransportRequest) => <StatusBadge status={r.status} />,
      sortable: true,
    },
    {
      key: "author",
      header: "Автор",
      render: (r: TransportRequest) =>
        r.author === "system" ? "Система" : "Вручную",
    },
    {
      key: "created_at",
      header: "Создана",
      render: (r: TransportRequest) =>
        new Date(r.created_at).toLocaleString("ru-RU", {
          day: "2-digit",
          month: "2-digit",
          hour: "2-digit",
          minute: "2-digit",
        }),
      sortable: true,
    },
  ];

  return (
    <>
      <TopBar title="Заявки на транспорт" />
      <div className="p-6 page-enter">
        {/* Filters */}
        <div className="flex items-center gap-4 mb-4">
          <select
            value={warehouseFilter}
            onChange={(e) => setWarehouseFilter(e.target.value)}
            className="text-sm border border-border rounded-lg px-3 py-2 bg-bg-card text-text-primary focus:outline-none focus:border-wb-purple"
          >
            <option value="">Все склады</option>
            {warehouses?.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </select>
          <FilterChips
            options={STATUS_OPTIONS}
            selected={statusFilter}
            onChange={setStatusFilter}
          />
        </div>

        {isLoading ? (
          <div className="text-text-secondary">Загрузка...</div>
        ) : (
          <DataTable
            columns={columns}
            data={requests ?? []}
            keyExtractor={(r) => r.id}
            onRowClick={(r) => navigate(`/requests/${r.id}`)}
          />
        )}
      </div>
    </>
  );
}
```

- [ ] **Step 2: Commit**

```bash
cd /Users/miptcapybara/Documents/PROJECTS/ХАКАТОНЫ/WildHack
git add frontend/src/pages/TransportRequests.tsx
git commit -m "feat(frontend): TransportRequests page — filters, sortable table"
```

---

### Task 9: RequestCard Page

**Files:**
- Modify: `frontend/src/pages/RequestCard.tsx`

- [ ] **Step 1: Implement RequestCard**

Replace `frontend/src/pages/RequestCard.tsx`:

```tsx
import { useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { ArrowLeft, Check, X } from "@phosphor-icons/react";
import TopBar from "../components/layout/TopBar";
import StatusBadge from "../components/ui/StatusBadge";
import {
  useTransportRequest,
  useUpdateRequest,
} from "../hooks/useTransportRequests";
import { useWarehouseDetail, useWarehouseDocks } from "../hooks/useWarehouses";

export default function RequestCard() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: req, isLoading } = useTransportRequest(id!);
  const { data: warehouse } = useWarehouseDetail(req?.warehouse_id ?? "");
  const { data: docks } = useWarehouseDocks(req?.warehouse_id ?? "");
  const updateMutation = useUpdateRequest();

  const [vehicleCount, setVehicleCount] = useState<number | null>(null);
  const [dockId, setDockId] = useState<string>("");

  if (isLoading || !req) {
    return (
      <>
        <TopBar title="Карточка заявки" />
        <div className="p-6 text-text-secondary">Загрузка...</div>
      </>
    );
  }

  const handleConfirm = () => {
    updateMutation.mutate(
      {
        id: req.id,
        status: "confirmed",
        ...(vehicleCount !== null && { vehicle_count: vehicleCount }),
        ...(dockId && { dock_id: dockId }),
      },
      { onSuccess: () => navigate("/requests") }
    );
  };

  const handleReject = () => {
    updateMutation.mutate(
      { id: req.id, status: "rejected" },
      { onSuccess: () => navigate("/requests") }
    );
  };

  return (
    <>
      <TopBar title="Карточка заявки" />
      <div className="p-6 page-enter max-w-2xl">
        {/* Header */}
        <button
          onClick={() => navigate("/requests")}
          className="flex items-center gap-2 text-sm text-text-secondary hover:text-wb-purple mb-4 transition-colors"
        >
          <ArrowLeft size={16} />
          Назад к заявкам
        </button>

        <div className="flex items-center gap-3 mb-6">
          <h2 className="text-lg font-semibold text-text-primary">
            Заявка
          </h2>
          <StatusBadge status={req.status} />
        </div>

        {/* Details */}
        <div className="bg-bg-card rounded-xl border border-border card-shadow p-5 mb-6 space-y-3">
          <DetailRow
            label="Склад"
            value={
              warehouse ? (
                <Link
                  to={`/warehouses/${warehouse.id}`}
                  className="text-wb-purple hover:underline"
                >
                  {warehouse.name}
                </Link>
              ) : (
                "—"
              )
            }
          />
          <DetailRow
            label="Временной слот"
            value={`${fmt(req.time_slot_start)} — ${fmt(req.time_slot_end)}`}
          />
          <DetailRow
            label="Док"
            value={
              req.dock_id
                ? docks?.find((d) => d.id === req.dock_id)?.name ?? req.dock_id
                : "Не назначен"
            }
          />
          <DetailRow
            label="Кол-во машин"
            value={<span className="font-semibold">{req.vehicle_count}</span>}
          />
          <DetailRow
            label="Автор"
            value={req.author === "system" ? "Система" : "Вручную"}
          />
          <DetailRow label="Создана" value={fmt(req.created_at)} />
        </div>

        {/* Override form */}
        {(req.status === "auto_created" || req.status === "confirmed") && (
          <div className="bg-bg-card rounded-xl border border-border card-shadow p-5">
            <h3 className="text-sm font-semibold text-text-primary mb-4">
              Корректировка
            </h3>
            <div className="space-y-4">
              <div>
                <label className="text-[11px] uppercase tracking-wider text-text-secondary font-medium block mb-1">
                  Кол-во машин
                </label>
                <input
                  type="number"
                  min={0}
                  defaultValue={req.vehicle_count}
                  onChange={(e) =>
                    setVehicleCount(parseInt(e.target.value) || null)
                  }
                  className="border border-border rounded-lg px-3 py-2 text-sm w-32 focus:outline-none focus:border-wb-purple"
                />
              </div>
              <div>
                <label className="text-[11px] uppercase tracking-wider text-text-secondary font-medium block mb-1">
                  Док
                </label>
                <select
                  value={dockId}
                  onChange={(e) => setDockId(e.target.value)}
                  className="border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-wb-purple"
                >
                  <option value="">Не назначен</option>
                  {docks
                    ?.filter((d) => d.is_active)
                    .map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                </select>
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  onClick={handleConfirm}
                  disabled={updateMutation.isPending}
                  className="flex items-center gap-2 px-4 py-2 bg-wb-green text-white rounded-lg text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
                >
                  <Check size={16} weight="bold" />
                  Подтвердить
                </button>
                <button
                  onClick={handleReject}
                  disabled={updateMutation.isPending}
                  className="flex items-center gap-2 px-4 py-2 border border-wb-red text-wb-red rounded-lg text-sm font-medium hover:bg-wb-red-light transition-colors disabled:opacity-50"
                >
                  <X size={16} weight="bold" />
                  Отклонить
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

function DetailRow({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="flex justify-between items-center py-1 border-b border-border/50 last:border-0">
      <span className="text-sm text-text-secondary">{label}</span>
      <span className="text-sm text-text-primary">{value}</span>
    </div>
  );
}

function fmt(iso: string) {
  return new Date(iso).toLocaleString("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
```

- [ ] **Step 2: Commit**

```bash
cd /Users/miptcapybara/Documents/PROJECTS/ХАКАТОНЫ/WildHack
git add frontend/src/pages/RequestCard.tsx
git commit -m "feat(frontend): RequestCard page — details, override form, confirm/reject"
```

---

### Task 10: WarehouseDetail Page

**Files:**
- Modify: `frontend/src/pages/WarehouseDetail.tsx`

- [ ] **Step 1: Implement WarehouseDetail**

Replace `frontend/src/pages/WarehouseDetail.tsx`:

```tsx
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft } from "@phosphor-icons/react";
import TopBar from "../components/layout/TopBar";
import StatCard from "../components/ui/StatCard";
import StatusBadge from "../components/ui/StatusBadge";
import CapacityBar from "../components/ui/CapacityBar";
import DataTable from "../components/ui/DataTable";
import { useWarehouseDetail, useWarehouseDocks } from "../hooks/useWarehouses";
import { useTransportRequests } from "../hooks/useTransportRequests";
import type { Dock, TransportRequest } from "../api/types";

export default function WarehouseDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: warehouse, isLoading } = useWarehouseDetail(id!);
  const { data: docks } = useWarehouseDocks(id!);
  const { data: requests } = useTransportRequests({ warehouse_id: id });

  if (isLoading || !warehouse) {
    return (
      <>
        <TopBar title="Склад" />
        <div className="p-6 text-text-secondary">Загрузка...</div>
      </>
    );
  }

  const dockColumns = [
    {
      key: "name",
      header: "Док",
      render: (d: Dock) => <span className="font-medium">{d.name}</span>,
    },
    {
      key: "is_active",
      header: "Статус",
      render: (d: Dock) => (
        <div className="flex items-center gap-2">
          <span
            className={`w-2 h-2 rounded-full ${d.is_active ? "bg-wb-green" : "bg-gray-300"}`}
          />
          <span className="text-xs">
            {d.is_active ? "Активен" : "Неактивен"}
          </span>
        </div>
      ),
    },
  ];

  const requestColumns = [
    {
      key: "time_slot_start",
      header: "Время",
      render: (r: TransportRequest) =>
        new Date(r.time_slot_start).toLocaleString("ru-RU", {
          day: "2-digit",
          month: "2-digit",
          hour: "2-digit",
          minute: "2-digit",
        }),
      sortable: true,
    },
    {
      key: "vehicle_count",
      header: "Машин",
      render: (r: TransportRequest) => (
        <span className="font-semibold">{r.vehicle_count}</span>
      ),
      sortable: true,
    },
    {
      key: "status",
      header: "Статус",
      render: (r: TransportRequest) => <StatusBadge status={r.status} />,
    },
    {
      key: "author",
      header: "Автор",
      render: (r: TransportRequest) =>
        r.author === "system" ? "Система" : "Вручную",
    },
  ];

  return (
    <>
      <TopBar title={warehouse.name} />
      <div className="p-6 page-enter">
        <button
          onClick={() => navigate("/")}
          className="flex items-center gap-2 text-sm text-text-secondary hover:text-wb-purple mb-4 transition-colors"
        >
          <ArrowLeft size={16} />
          Назад
        </button>

        {/* Capacity */}
        <div className="mb-6">
          <div className="text-sm text-text-secondary mb-2">
            Загрузка хранилища
          </div>
          <CapacityBar percent={warehouse.load_percent} />
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4 mb-6">
          <StatCard label="Доков" value={warehouse.dock_count} delay={0} />
          <StatCard
            label="Активных заявок"
            value={warehouse.active_requests}
            delay={50}
          />
          <StatCard
            label="Дефицит машин"
            value={Math.max(0, warehouse.active_requests)}
            alert={warehouse.active_requests > 3}
            delay={100}
          />
        </div>

        {/* Docks table */}
        <div className="mb-6">
          <h3 className="text-sm font-semibold text-text-primary mb-3">Доки</h3>
          <DataTable
            columns={dockColumns}
            data={docks ?? []}
            keyExtractor={(d) => d.id}
          />
        </div>

        {/* Requests table */}
        <div>
          <h3 className="text-sm font-semibold text-text-primary mb-3">
            Заявки по складу
          </h3>
          <DataTable
            columns={requestColumns}
            data={requests ?? []}
            keyExtractor={(r) => r.id}
            onRowClick={(r) => navigate(`/requests/${r.id}`)}
          />
        </div>
      </div>
    </>
  );
}
```

- [ ] **Step 2: Commit**

```bash
cd /Users/miptcapybara/Documents/PROJECTS/ХАКАТОНЫ/WildHack
git add frontend/src/pages/WarehouseDetail.tsx
git commit -m "feat(frontend): WarehouseDetail page — capacity, docks, requests"
```

---

### Task 11: Deviations Page

**Files:**
- Modify: `frontend/src/pages/Deviations.tsx`

- [ ] **Step 1: Implement Deviations**

Replace `frontend/src/pages/Deviations.tsx`:

```tsx
import { useState } from "react";
import TopBar from "../components/layout/TopBar";
import DataTable from "../components/ui/DataTable";
import DeviationLineChart from "../components/charts/DeviationLineChart";
import { useDeviations } from "../hooks/useDashboard";
import { useWarehouses } from "../hooks/useWarehouses";
import type { DeviationItem } from "../api/types";

export default function Deviations() {
  const { data: deviationsData, isLoading } = useDeviations();
  const { data: warehouses } = useWarehouses();
  const [selectedWarehouse, setSelectedWarehouse] = useState("");

  const items = deviationsData?.items ?? [];
  const filtered = selectedWarehouse
    ? items.filter((d) => d.warehouse_id === selectedWarehouse)
    : items;

  const columns = [
    {
      key: "route_id",
      header: "Маршрут",
      render: (d: DeviationItem) => `#${d.route_id}`,
      sortable: true,
    },
    {
      key: "warehouse_name",
      header: "Склад",
      render: (d: DeviationItem) => d.warehouse_name,
    },
    {
      key: "timestamp",
      header: "Время",
      render: (d: DeviationItem) =>
        new Date(d.timestamp).toLocaleString("ru-RU", {
          day: "2-digit",
          month: "2-digit",
          hour: "2-digit",
          minute: "2-digit",
        }),
      sortable: true,
    },
    {
      key: "predicted_volume",
      header: "Прогноз",
      render: (d: DeviationItem) => d.predicted_volume.toFixed(1),
      sortable: true,
    },
    {
      key: "actual_volume",
      header: "Факт",
      render: (d: DeviationItem) => d.actual_volume.toFixed(1),
      sortable: true,
    },
    {
      key: "deviation_percent",
      header: "Отклонение",
      render: (d: DeviationItem) => {
        const pct = d.deviation_percent;
        const color =
          pct >= 30
            ? "text-wb-red"
            : pct >= 10
              ? "text-wb-amber"
              : "text-wb-green";
        return <span className={`font-semibold ${color}`}>{pct.toFixed(1)}%</span>;
      },
      sortable: true,
    },
  ];

  return (
    <>
      <TopBar title="Мониторинг отклонений" />
      <div className="p-6 page-enter">
        {/* Warehouse select */}
        <div className="mb-4">
          <select
            value={selectedWarehouse}
            onChange={(e) => setSelectedWarehouse(e.target.value)}
            className="text-sm border border-border rounded-lg px-3 py-2 bg-bg-card text-text-primary focus:outline-none focus:border-wb-purple"
          >
            <option value="">Все склады</option>
            {warehouses?.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </select>
        </div>

        {/* Chart */}
        {filtered.length > 0 && (
          <div className="mb-6">
            <DeviationLineChart data={filtered} />
          </div>
        )}

        {/* Table */}
        {isLoading ? (
          <div className="text-text-secondary">Загрузка...</div>
        ) : filtered.length > 0 ? (
          <DataTable
            columns={columns}
            data={filtered}
            keyExtractor={(d) => `${d.route_id}-${d.timestamp}`}
          />
        ) : (
          <div className="bg-bg-card rounded-xl border border-border card-shadow p-8 text-center text-text-secondary">
            Нет данных об отклонениях. Данные появятся когда будут загружены
            фактические отгрузки.
          </div>
        )}
      </div>
    </>
  );
}
```

- [ ] **Step 2: Commit**

```bash
cd /Users/miptcapybara/Documents/PROJECTS/ХАКАТОНЫ/WildHack
git add frontend/src/pages/Deviations.tsx
git commit -m "feat(frontend): Deviations page — chart, table, warehouse filter"
```

---

### Task 12: Warehouses List + Final Routing Fix

The sidebar has a "Склады" link to `/warehouses`, but we only have `/warehouses/:id`. Need a simple list page.

**Files:**
- Create: `frontend/src/pages/Warehouses.tsx`
- Modify: `frontend/src/App.tsx`

- [ ] **Step 1: Create Warehouses list page**

Create `frontend/src/pages/Warehouses.tsx`:

```tsx
import { useNavigate } from "react-router-dom";
import TopBar from "../components/layout/TopBar";
import DataTable from "../components/ui/DataTable";
import CapacityBar from "../components/ui/CapacityBar";
import AlertIndicator from "../components/ui/AlertIndicator";
import { useDashboardOverview } from "../hooks/useDashboard";
import type { WarehouseSummary } from "../api/types";

export default function Warehouses() {
  const navigate = useNavigate();
  const { data: overview, isLoading } = useDashboardOverview();

  const columns = [
    {
      key: "warehouse_name",
      header: "Склад",
      render: (w: WarehouseSummary) => (
        <div className="flex items-center gap-2">
          {(w.is_overflow_risk || w.is_deficit_alert) && <AlertIndicator />}
          <span className="font-medium">{w.warehouse_name}</span>
        </div>
      ),
      sortable: true,
    },
    {
      key: "load_percent",
      header: "Загрузка",
      render: (w: WarehouseSummary) => (
        <div className="w-32">
          <CapacityBar percent={w.load_percent} />
        </div>
      ),
      sortable: true,
    },
    {
      key: "predicted_vehicles_needed",
      header: "Нужно машин",
      render: (w: WarehouseSummary) => w.predicted_vehicles_needed,
      sortable: true,
    },
    {
      key: "confirmed_vehicles",
      header: "Подтверждено",
      render: (w: WarehouseSummary) => w.confirmed_vehicles,
      sortable: true,
    },
    {
      key: "deficit",
      header: "Дефицит",
      render: (w: WarehouseSummary) => (
        <span
          className={`font-semibold ${w.deficit > 0 ? "text-wb-red" : "text-wb-green"}`}
        >
          {w.deficit}
        </span>
      ),
      sortable: true,
    },
  ];

  return (
    <>
      <TopBar title="Склады" />
      <div className="p-6 page-enter">
        {isLoading ? (
          <div className="text-text-secondary">Загрузка...</div>
        ) : (
          <DataTable
            columns={columns}
            data={overview?.warehouses ?? []}
            keyExtractor={(w) => w.warehouse_id}
            onRowClick={(w) => navigate(`/warehouses/${w.warehouse_id}`)}
          />
        )}
      </div>
    </>
  );
}
```

- [ ] **Step 2: Update App.tsx routing**

Read `frontend/src/App.tsx` first, then add the Warehouses import and route. Add `import Warehouses from "./pages/Warehouses";` and add `<Route path="/warehouses" element={<Warehouses />} />` before the `:id` route.

The routes section should be:

```tsx
<Route element={<AppLayout />}>
  <Route path="/" element={<Dashboard />} />
  <Route path="/deviations" element={<Deviations />} />
  <Route path="/warehouses" element={<Warehouses />} />
  <Route path="/warehouses/:id" element={<WarehouseDetail />} />
  <Route path="/requests" element={<TransportRequests />} />
  <Route path="/requests/:id" element={<RequestCard />} />
</Route>
```

- [ ] **Step 3: Verify all pages**

Open http://localhost:5173 and navigate through all pages:
- `/` — Dashboard with KPI, chart, mini-table
- `/deviations` — Chart + table (empty until facts loaded)
- `/warehouses` — List with capacity bars and alerts
- `/warehouses/:id` — Detail with docks and requests
- `/requests` — Filtered table
- `/requests/:id` — Card with override form

- [ ] **Step 4: Commit**

```bash
cd /Users/miptcapybara/Documents/PROJECTS/ХАКАТОНЫ/WildHack
git add frontend/src/pages/Warehouses.tsx frontend/src/App.tsx
git commit -m "feat(frontend): Warehouses list page, complete routing for all screens"
```
