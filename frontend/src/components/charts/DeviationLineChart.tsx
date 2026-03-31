import {
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Area,
  ComposedChart,
} from "recharts";
import type { DeviationItem } from "../../api/types";

interface Props {
  data: DeviationItem[];
}

export default function DeviationLineChart({ data }: Props) {
  const chartData = data
    .slice()
    .sort((a, b) => a.timestamp.localeCompare(b.timestamp))
    .map((d) => ({
      time: new Date(d.timestamp).toLocaleTimeString("ru-RU", {
        hour: "2-digit",
        minute: "2-digit",
      }),
      predicted: d.predicted_volume,
      actual: d.actual_volume,
    }));

  return (
    <div className="bg-bg-card rounded-xl border border-border card-shadow p-4">
      <div className="text-[11px] text-text-secondary mb-3">
        Прогноз vs Факт
      </div>
      <ResponsiveContainer width="100%" height={260}>
        <ComposedChart data={chartData}>
          <XAxis
            dataKey="time"
            tick={{ fontSize: 10, fill: "#999" }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tick={{ fontSize: 10, fill: "#999" }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            contentStyle={{
              background: "#1A1A2E",
              border: "none",
              borderRadius: 8,
              color: "#fff",
              fontSize: 12,
            }}
          />
          <Area
            type="monotone"
            dataKey="predicted"
            fill="rgba(107, 63, 160, 0.08)"
            stroke="none"
          />
          <Line
            type="monotone"
            dataKey="predicted"
            stroke="#6B3FA0"
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 4, fill: "#6B3FA0" }}
            name="Прогноз"
          />
          <Line
            type="monotone"
            dataKey="actual"
            stroke="#999"
            strokeWidth={2}
            strokeDasharray="6 3"
            dot={false}
            activeDot={{ r: 4, fill: "#999" }}
            name="Факт"
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
