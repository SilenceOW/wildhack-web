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
        <button
          onClick={() => navigate("/requests")}
          className="flex items-center gap-2 text-sm text-text-secondary hover:text-wb-purple mb-4 transition-colors"
        >
          <ArrowLeft size={16} />
          Назад к заявкам
        </button>

        <div className="flex items-center gap-3 mb-6">
          <h2 className="text-lg font-semibold text-text-primary">Заявка</h2>
          <StatusBadge status={req.status} />
        </div>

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
            label="Dok"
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
                  Dok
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
