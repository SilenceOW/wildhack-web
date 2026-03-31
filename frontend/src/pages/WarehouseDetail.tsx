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
      header: "Dok",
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

        <div className="mb-6">
          <div className="text-sm text-text-secondary mb-2">
            Загрузка хранилища
          </div>
          <CapacityBar percent={warehouse.load_percent} />
        </div>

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

        <div className="mb-6">
          <h3 className="text-sm font-semibold text-text-primary mb-3">Доки</h3>
          <DataTable
            columns={dockColumns}
            data={docks ?? []}
            keyExtractor={(d) => d.id}
          />
        </div>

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
