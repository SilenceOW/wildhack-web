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
            data={
              [...(requests ?? [])].sort((a, b) => {
                const timeCmp = a.time_slot_start.localeCompare(b.time_slot_start);
                if (timeCmp !== 0) return timeCmp;
                const nameA = warehouseMap[a.warehouse_id] ?? "";
                const nameB = warehouseMap[b.warehouse_id] ?? "";
                const numA = parseInt(nameA.replace(/\D/g, "")) || 0;
                const numB = parseInt(nameB.replace(/\D/g, "")) || 0;
                return numA - numB;
              })
            }
            keyExtractor={(r) => r.id}
            onRowClick={(r) => navigate(`/requests/${r.id}`)}
            pageSize={20}
          />
        )}
      </div>
    </>
  );
}
