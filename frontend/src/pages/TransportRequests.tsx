// frontend/src/pages/TransportRequests.tsx
import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import InfoCard from "../components/ui/InfoCard";
import Sheet, { type SheetColumn } from "../components/ui/Sheet";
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

  const EXEC_RANK: Record<string, number> = {
    pending: 0, scheduled: 1, in_progress: 2, completing: 3, completed: 4,
  };
  const CONF_RANK: Record<string, number> = {
    pending: 0, confirmed: 1, rejected: 2,
  };

  const columns: SheetColumn<TransportRequestRow>[] = [
    {
      key: "number",
      header: "Номер",
      width: "0.8fr",
      render: (r) => `#${r.number}`,
      sortValue: (r) => r.number,
    },
    {
      key: "warehouse",
      header: "Склад",
      width: "1.2fr",
      render: (r) => r.warehouse.name,
      sortValue: (r) => r.warehouse.name,
    },
    {
      key: "dock",
      header: "Док",
      width: "0.6fr",
      render: (r) => r.dock?.name?.replace(/^Док\s*/, "") ?? "—",
      sortValue: (r) => r.dock?.name ?? null,
    },
    {
      key: "slot",
      header: "Слот",
      width: "1.3fr",
      render: (r) => `${fmtTime(r.time_slot_start)}–${fmtTime(r.time_slot_end)}`,
      sortValue: (r) => r.time_slot_start,
    },
    {
      key: "recommended",
      header: "Рекомендовано",
      width: "1fr",
      render: (r) => r.recommended_vehicles ?? "—",
      sortValue: (r) => r.recommended_vehicles ?? null,
    },
    {
      key: "ordered",
      header: "Заказано",
      width: "1fr",
      render: (r) => r.vehicle_count,
      sortValue: (r) => r.vehicle_count,
    },
    {
      key: "execution",
      header: "Статус",
      width: "1.2fr",
      render: (r) => <ExecutionStatusText status={r.execution_status} />,
      sortValue: (r) => EXEC_RANK[r.execution_status] ?? 99,
    },
    {
      key: "source",
      header: "Источник",
      width: "0.9fr",
      render: (r) => <SourcePill source={r.source} />,
      sortValue: (r) => r.source,
    },
    {
      key: "confirmation",
      header: "Подтверждение",
      width: "1.2fr",
      render: (r) => <ConfirmationStatusText status={r.confirmation_status} />,
      sortValue: (r) => CONF_RANK[r.confirmation_status] ?? 99,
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
