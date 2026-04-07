import type { Priority } from "../../api/types";

const LABELS: Record<Priority, string> = {
  high: "Высокий",
  medium: "Средний",
  low: "Низкий",
};

export default function PriorityPill({ priority }: { priority: Priority }) {
  return (
    <span className="inline-block bg-surface text-on-surface text-xs px-2.5 py-1 rounded-lg">
      {LABELS[priority]}
    </span>
  );
}
