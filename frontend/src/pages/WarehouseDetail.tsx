import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, Plus } from "@phosphor-icons/react";
import TopBar from "../components/layout/TopBar";
import StatCard from "../components/ui/StatCard";
import StatusBadge from "../components/ui/StatusBadge";
import CapacityBar from "../components/ui/CapacityBar";
import DataTable from "../components/ui/DataTable";
import { useWarehouseDetail, useWarehouseDocks } from "../hooks/useWarehouses";
import { useTransportRequests } from "../hooks/useTransportRequests";
import { fetchJson } from "../api/client";
import { useQueryClient } from "@tanstack/react-query";
import type { Dock, TransportRequest } from "../api/types";

export default function WarehouseDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: warehouse, isLoading } = useWarehouseDetail(id!);
  const { data: docks } = useWarehouseDocks(id!);
  const { data: requests } = useTransportRequests({ warehouse_id: id });

  const [showForm, setShowForm] = useState(false);
  const [newVehicles, setNewVehicles] = useState(1);
  const [newDockId, setNewDockId] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (isLoading || !warehouse) {
    return (
      <>
        <TopBar title="Склад" />
        <div className="p-6 text-text-secondary">Загрузка...</div>
      </>
    );
  }

  const handleCreateRequest = async () => {
    setSubmitting(true);
    const now = new Date();
    const slotEnd = new Date(now.getTime() + 2 * 60 * 60 * 1000);
    await fetchJson("/transport-requests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        warehouse_id: id,
        dock_id: newDockId || null,
        time_slot_start: now.toISOString(),
        time_slot_end: slotEnd.toISOString(),
        vehicle_count: newVehicles,
      }),
    });
    queryClient.invalidateQueries({ queryKey: ["transport-requests"] });
    queryClient.invalidateQueries({ queryKey: ["warehouses", id] });
    setShowForm(false);
    setSubmitting(false);
  };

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
          onClick={() => navigate("/warehouses")}
          className="flex items-center gap-2 text-sm text-text-secondary hover:text-wb-purple mb-4 transition-colors"
        >
          <ArrowLeft size={16} />
          Назад
        </button>

        <div className="mb-6">
          <div className="text-sm text-text-secondary mb-2">
            Интенсивность отгрузок
          </div>
          <CapacityBar percent={warehouse.load_percent} />
        </div>

        <div className="grid grid-cols-4 gap-4 mb-6">
          <StatCard label="Доков" value={warehouse.dock_count} delay={0} />
          <StatCard
            label="Активных заявок"
            value={warehouse.active_requests}
            delay={50}
          />
          <StatCard
            label="Нужно машин"
            value={warehouse.predicted_vehicles}
            delay={100}
          />
          <StatCard
            label="Дефицит машин"
            value={warehouse.deficit}
            alert={warehouse.deficit > 0}
            delay={150}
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
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-text-primary">
              Заявки по складу
            </h3>
            <button
              onClick={() => setShowForm(!showForm)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-wb-purple text-white rounded-lg text-xs font-medium hover:opacity-90 transition-opacity"
            >
              <Plus size={14} weight="bold" />
              Создать заявку
            </button>
          </div>

          {showForm && (
            <div className="bg-bg-card rounded-xl border border-border card-shadow p-4 mb-4 flex items-end gap-4">
              <div>
                <label className="text-[11px] uppercase tracking-wider text-text-secondary font-medium block mb-1">
                  Кол-во машин
                </label>
                <input
                  type="number"
                  min={1}
                  value={newVehicles}
                  onChange={(e) => setNewVehicles(parseInt(e.target.value) || 1)}
                  className="border border-border rounded-lg px-3 py-2 text-sm w-24 focus:outline-none focus:border-wb-purple"
                />
              </div>
              <div>
                <label className="text-[11px] uppercase tracking-wider text-text-secondary font-medium block mb-1">
                  Док
                </label>
                <select
                  value={newDockId}
                  onChange={(e) => setNewDockId(e.target.value)}
                  className="border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-wb-purple"
                >
                  <option value="">Авто</option>
                  {docks?.filter((d) => d.is_active).map((d) => (
                    <option key={d.id} value={d.id}>{d.name}</option>
                  ))}
                </select>
              </div>
              <button
                onClick={handleCreateRequest}
                disabled={submitting}
                className="px-4 py-2 bg-wb-green text-white rounded-lg text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
              >
                Создать
              </button>
            </div>
          )}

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
