import { useEffect, useRef, useState } from "react";

interface StatCardProps {
  label: string;
  value: number;
  alert?: boolean;
  delay?: number;
}

function useCountUp(target: number, duration = 600) {
  const [value, setValue] = useState(0);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const start = performance.now();
    const step = (now: number) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(eased * target));
      if (progress < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, [target, duration]);

  return value;
}

export default function StatCard({ label, value, alert, delay = 0 }: StatCardProps) {
  const displayed = useCountUp(value);

  return (
    <div
      className={`bg-bg-card rounded-xl p-4 card-shadow border animate-fade-in-up transition-all duration-200 hover:-translate-y-0.5 hover:card-shadow-hover ${
        alert ? "border-wb-red/20" : "border-border"
      }`}
      style={{ animationDelay: `${delay}ms` }}
    >
      <div
        className={`text-[10px] uppercase tracking-wider font-medium ${
          alert ? "text-wb-red" : "text-text-secondary"
        }`}
      >
        {alert && "⚠ "}
        {label}
      </div>
      <div
        className={`text-2xl font-bold mt-1 ${
          alert ? "text-wb-red" : "text-text-primary"
        }`}
      >
        {displayed}
      </div>
    </div>
  );
}
