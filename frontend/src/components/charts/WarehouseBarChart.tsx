import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import type { WarehouseSummary } from "../../api/types";

interface Props {
  data: WarehouseSummary[];
  onBarClick?: (warehouseId: string) => void;
}

export default function WarehouseBarChart({ data, onBarClick }: Props) {
  const chartData = data.map((w) => ({
    name: w.warehouse_name.replace("Склад ", ""),
    load: w.load_percent,
    id: w.warehouse_id,
    overflow: w.is_overflow_risk,
  }));

  return (
    <div className="bg-bg-card rounded-xl border border-border card-shadow p-4">
      <div className="text-[11px] text-text-secondary mb-3">
        Загрузка складов
      </div>
      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={chartData}>
          <XAxis
            dataKey="name"
            tick={{ fontSize: 10, fill: "#999" }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tick={{ fontSize: 10, fill: "#999" }}
            axisLine={false}
            tickLine={false}
            domain={[0, 100]}
            unit="%"
          />
          <Tooltip
            contentStyle={{
              background: "#1A1A2E",
              border: "none",
              borderRadius: 8,
              color: "#fff",
              fontSize: 12,
            }}
            formatter={(value) => [`${Number(value).toFixed(1)}%`, "Загрузка"]}
          />
          <Bar
            dataKey="load"
            radius={[4, 4, 0, 0]}
            cursor="pointer"
            onClick={(entry) => onBarClick?.(entry.id as string)}
          >
            {chartData.map((entry, i) => (
              <Cell
                key={i}
                fill={entry.overflow ? "#E53935" : "#8B5FBF"}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
