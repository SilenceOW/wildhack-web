import { useEffect, useState } from "react";

interface Props {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmModal({
  title,
  message,
  confirmLabel = "Подтвердить",
  cancelLabel = "Отмена",
  onConfirm,
  onCancel,
}: Props) {
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    function onEsc(e: KeyboardEvent) {
      if (e.key === "Escape") handleCancel();
    }
    window.addEventListener("keydown", onEsc);
    return () => window.removeEventListener("keydown", onEsc);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleCancel() {
    setLeaving(true);
    setTimeout(onCancel, 280);
  }

  function handleConfirm() {
    setLeaving(true);
    setTimeout(onConfirm, 280);
  }

  return (
    <div
      className={`fixed inset-0 bg-black/30 flex items-center justify-center z-50 ${leaving ? "overlay-backdrop-leave" : "overlay-backdrop-enter"}`}
      onClick={handleCancel}
    >
      <div
        className={`bg-surface-container rounded-2xl w-[420px] p-7 ${leaving ? "overlay-card-leave" : "overlay-card-enter"}`}
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="headline-2 text-on-surface mb-3">{title}</h3>
        <p className="text-sm text-on-surface-secondary mb-6">{message}</p>
        <div className="flex justify-end gap-3">
          <button
            onClick={handleCancel}
            className="px-4 py-2 border border-on-surface text-on-surface rounded-[10px] text-sm font-medium hover:bg-surface-hover transition-colors"
          >
            {cancelLabel}
          </button>
          <button
            onClick={handleConfirm}
            className="px-4 py-2 bg-primary text-on-primary rounded-[10px] text-sm font-medium hover:opacity-90 transition-opacity"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
