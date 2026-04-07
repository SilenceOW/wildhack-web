import { useState } from "react";
import { Funnel } from "@phosphor-icons/react";
import type { Priority } from "../../api/types";

interface Props {
  selected: Priority[];
  onChange: (next: Priority[]) => void;
}

const ALL: Priority[] = ["high", "medium", "low"];
const LABELS: Record<Priority, string> = {
  high: "Высокий",
  medium: "Средний",
  low: "Низкий",
};

export default function PriorityFilterHeader({ selected, onChange }: Props) {
  const [open, setOpen] = useState(false);

  function toggle(p: Priority) {
    if (selected.includes(p)) onChange(selected.filter((x) => x !== p));
    else onChange([...selected, p]);
  }

  return (
    <div className="relative inline-flex items-center gap-2">
      <button
        onClick={() => setOpen((v) => !v)}
        className="bg-surface px-1.5 py-1 rounded text-on-surface"
        aria-label="Фильтр по приоритету"
      >
        <Funnel size={14} weight="fill" />
      </button>
      <span>Приоритет</span>
      {open && (
        <div className="absolute top-full left-0 mt-1 bg-surface-container rounded-lg shadow-md p-2 z-10 min-w-[140px]">
          {ALL.map((p) => (
            <label key={p} className="flex items-center gap-2 px-2 py-1 text-sm text-on-surface cursor-pointer hover:bg-surface rounded">
              <input
                type="checkbox"
                checked={selected.includes(p)}
                onChange={() => toggle(p)}
              />
              {LABELS[p]}
            </label>
          ))}
        </div>
      )}
    </div>
  );
}
