const STATUS_STYLES: Record<string, string> = {
  auto_created: "bg-wb-purple-light text-wb-purple",
  confirmed: "bg-wb-green-light text-wb-green",
  rejected: "bg-wb-red-light text-wb-red",
  completed: "bg-gray-100 text-gray-500",
};

const STATUS_LABELS: Record<string, string> = {
  auto_created: "Создана",
  confirmed: "Подтверждена",
  rejected: "Отклонена",
  completed: "Выполнена",
};

interface StatusBadgeProps {
  status: string;
}

export default function StatusBadge({ status }: StatusBadgeProps) {
  return (
    <span
      className={`inline-block rounded-[10px] px-2 py-0.5 text-[10px] font-medium ${
        STATUS_STYLES[status] ?? "bg-gray-100 text-gray-500"
      }`}
    >
      {STATUS_LABELS[status] ?? status}
    </span>
  );
}
