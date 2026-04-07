// frontend/src/pages/Dashboard.tsx
import { useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import InfoCard from "../components/ui/InfoCard";
import Sheet, { type SheetColumn } from "../components/ui/Sheet";
import PriorityPill from "../components/ui/PriorityPill";
import CreateRequestButton from "../components/ui/CreateRequestButton";
import ArrowButton from "../components/ui/ArrowButton";
import ConfirmModal from "../components/overlay/ConfirmModal";
import { useDashboardOverview } from "../hooks/useDashboard";
import { useCreateRequest } from "../hooks/useTransportRequests";
import type { WarehouseRow } from "../api/types";

const PRIORITY_RANK: Record<string, number> = { high: 0, medium: 1, low: 2 };

export default function Dashboard() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { data, isLoading } = useDashboardOverview();
  const createMut = useCreateRequest();
  const tableRef = useRef<HTMLDivElement>(null);
  const [pendingCreate, setPendingCreate] = useState<WarehouseRow | null>(null);

  function openOverlay(requestId: string) {
    const next = new URLSearchParams(params);
    next.set("request", requestId);
    setParams(next);
  }

  function handleQuickCreate() {
    if (!pendingCreate) return;
    const wh = pendingCreate;
    setPendingCreate(null);
    createMut.mutate(
      { warehouse_id: wh.id, vehicle_count: Math.max(wh.deficit, 1) },
      { onSuccess: (req) => openOverlay(req.id) }
    );
  }

  const columns: SheetColumn<WarehouseRow>[] = [
    {
      key: "name",
      header: "Название склада",
      width: "1.4fr",
      render: (r) => r.name,
      sortValue: (r) => r.name,
    },
    {
      key: "priority",
      header: "Приоритет",
      width: "1.2fr",
      render: (r) => <PriorityPill priority={r.priority} />,
      sortValue: (r) => PRIORITY_RANK[r.priority] ?? 99,
    },
    {
      key: "predicted",
      header: "Прогноз",
      width: "1fr",
      render: (r) => Math.round(r.predicted_volume),
      sortValue: (r) => r.predicted_volume,
    },
    {
      key: "required",
      header: "Требуется",
      width: "1fr",
      render: (r) => r.required_vehicles,
      sortValue: (r) => r.required_vehicles,
    },
    {
      key: "ordered",
      header: "Заказано",
      width: "1fr",
      render: (r) => r.ordered_vehicles,
      sortValue: (r) => r.ordered_vehicles,
    },
    {
      key: "deficit",
      header: "Дефицит",
      width: "1fr",
      render: (r) => r.deficit,
      sortValue: (r) => r.deficit,
    },
    {
      key: "risk_slot",
      header: "Риск-слот",
      width: "1fr",
      render: (r) =>
        r.risk_slot_start
          ? new Date(r.risk_slot_start).toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" })
          : "—",
      sortValue: (r) => r.risk_slot_start ?? null,
    },
    {
      key: "create",
      header: "",
      width: "1.7fr",
      render: (r) => <CreateRequestButton onClick={() => setPendingCreate(r)} />,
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
          cta={{ label: "сформировать заявки", onClick: scrollToTable }}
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
          <Sheet columns={columns} rows={data?.warehouses ?? []} keyExtractor={(r) => r.id} />
        )}
      </div>

      {pendingCreate && (
        <ConfirmModal
          title="Создать заявку на транспорт?"
          message={`Склад: ${pendingCreate.name}. Машин: ${Math.max(pendingCreate.deficit, 1)}. Слот будет назначен на ближайший доступный.`}
          confirmLabel="Создать"
          cancelLabel="Отмена"
          onConfirm={handleQuickCreate}
          onCancel={() => setPendingCreate(null)}
        />
      )}
    </div>
  );
}
