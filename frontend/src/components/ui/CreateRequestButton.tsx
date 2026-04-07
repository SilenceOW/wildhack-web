import { Plus } from "@phosphor-icons/react";

export default function CreateRequestButton({
  onClick,
  disabled,
}: {
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="flex items-center justify-center gap-1.5 bg-primary text-on-primary text-xs font-medium rounded-[10px] px-3 py-2 w-full disabled:opacity-50 hover:opacity-90 transition-opacity"
    >
      <Plus size={14} weight="bold" />
      создать заявку
    </button>
  );
}
