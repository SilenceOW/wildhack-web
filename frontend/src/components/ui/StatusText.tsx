import type { ConfirmationStatus, ExecutionStatus } from "../../api/types";

const EXEC: Record<ExecutionStatus, string> = {
  pending: "В ожидании",
  scheduled: "Запланировано",
  in_progress: "Исполняется",
  completing: "Завершается",
  completed: "Выполнено",
};

const CONF: Record<ConfirmationStatus, string> = {
  pending: "В ожидании",
  confirmed: "Подтверждено",
  rejected: "Отменено",
};

export function ExecutionStatusText({ status }: { status: ExecutionStatus }) {
  return <span className="text-sm text-on-surface">{EXEC[status]}</span>;
}

export function ConfirmationStatusText({ status }: { status: ConfirmationStatus }) {
  return <span className="text-sm text-on-surface">{CONF[status]}</span>;
}
