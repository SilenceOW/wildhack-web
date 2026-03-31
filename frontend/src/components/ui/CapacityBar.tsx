import { useEffect, useState } from "react";

interface CapacityBarProps {
  percent: number;
  showLabel?: boolean;
}

export default function CapacityBar({ percent, showLabel = true }: CapacityBarProps) {
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => setWidth(Math.min(percent, 100)), 100);
    return () => clearTimeout(timer);
  }, [percent]);

  const color =
    percent >= 85
      ? "bg-wb-red"
      : percent >= 60
        ? "bg-wb-amber"
        : "bg-wb-green";

  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-2 rounded-full bg-border overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-400 ease-out ${color}`}
          style={{ width: `${width}%` }}
        />
      </div>
      {showLabel && (
        <span className="text-xs text-text-secondary w-10 text-right">
          {percent.toFixed(0)}%
        </span>
      )}
    </div>
  );
}
