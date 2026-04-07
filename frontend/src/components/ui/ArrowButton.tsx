import { ArrowUpRight } from "@phosphor-icons/react";

export default function ArrowButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="w-9 h-9 bg-surface-container-dark text-white rounded-[10px] flex items-center justify-center hover:opacity-85 transition-opacity"
    >
      <ArrowUpRight size={16} weight="bold" />
    </button>
  );
}
