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

        {filtered.length > 0 && (
          <div className="mb-6">
            <DeviationLineChart data={filtered} />
          </div>
        )}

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
