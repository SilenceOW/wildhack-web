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
            data={
              [...(overview?.warehouses ?? [])].sort((a, b) => {
                const numA = parseInt(a.warehouse_name.replace(/\D/g, "")) || 0;
                const numB = parseInt(b.warehouse_name.replace(/\D/g, "")) || 0;
                return numA - numB;
              })
            }
            keyExtractor={(w) => w.warehouse_id}
            onRowClick={(w) => navigate(`/warehouses/${w.warehouse_id}`)}
          />
        )}
      </div>
    </>
  );
}
