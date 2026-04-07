// frontend/src/pages/Dashboard.tsx
import { useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import InfoCard from "../components/ui/InfoCard";
import Sheet, { type SheetColumn } from "../components/ui/Sheet";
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
