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
