import { ArrowUpRight } from "@phosphor-icons/react";

interface InfoCardProps {
  value: string | number;
  label: string;
  cta?: { label: string; onClick: () => void };
}

export default function InfoCard({ value, label, cta }: InfoCardProps) {
  return (
    <div className="bg-surface-container rounded-2xl p-6 flex flex-col">
      <div className="headline-2 text-on-surface">{value}</div>
      <div className="text-sm text-on-surface-secondary mt-1.5">{label}</div>
      {cta && (
        <button
          onClick={cta.onClick}
          className="mt-3.5 flex items-center justify-center gap-1.5 bg-primary text-on-primary text-sm font-medium rounded-[10px] py-2.5 hover:opacity-90 transition-opacity"
        >
          <ArrowUpRight size={16} weight="bold" />
          {cta.label}
        </button>
      )}
    </div>
  );
}
