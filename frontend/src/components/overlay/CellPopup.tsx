import { useEffect, useState } from "react";
import { ArrowUpRight } from "@phosphor-icons/react";
import { useTransportRequest } from "../../hooks/useTransportRequest";
import type { CellState } from "../../api/types";

interface Props {
  requestId: string;
  cellState: CellState;
  position: { top: number; left: number };
  onClose: () => void;
  onOpenFull: () => void;
}

const STATE_TITLE: Record<CellState, string> = {
  free: "Свободно",
  occupied: "Подтверждённая заявка",
  planned: "Запланированная заявка",
  recommended: "Рекомендация",
};

export default function CellPopup({ requestId, cellState, position, onClose, onOpenFull }: Props) {
  const { data: req } = useTransportRequest(requestId);
  const [leaving, setLeaving] = useState(false);

  function startClose() {
    setLeaving(true);
    setTimeout(onClose, 180);
  }

  useEffect(() => {
    function onClick(e: MouseEvent) {
      const target = e.target as HTMLElement;
      if (!target.closest("[data-cell-popup]")) startClose();
    }
    function onEsc(e: KeyboardEvent) {
      if (e.key === "Escape") startClose();
    }
    // Маленькая задержка чтобы клик, который открыл popup, не закрыл его сразу
    const t = setTimeout(() => window.addEventListener("click", onClick), 0);
    window.addEventListener("keydown", onEsc);
    return () => {
      clearTimeout(t);
      window.removeEventListener("click", onClick);
      window.removeEventListener("keydown", onEsc);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleAction() {
    setLeaving(true);
    setTimeout(onOpenFull, 160);
  }

  return (
    <div
      data-cell-popup
      className={`fixed z-40 bg-surface-container rounded-2xl shadow-xl p-5 w-[260px] ${leaving ? "popup-leave" : "popup-enter"}`}
      style={{
        top: position.top,
        left: position.left,
        boxShadow: "0 12px 32px rgba(0, 0, 0, 0.18)",
      }}
    >
      <div className="text-base font-semibold text-on-surface mb-2">
        {STATE_TITLE[cellState]}
      </div>
      {!req ? (
        <div className="text-sm text-on-surface-secondary">Загрузка…</div>
      ) : (
        <>
          <div className="text-sm text-on-surface mb-1">
            #{req.number} · {req.warehouse.name}
          </div>
          <div className="text-sm text-on-surface mb-1">
            {req.dock?.name ?? "—"} · {fmtSlot(req.time_slot_start, req.time_slot_end)}
          </div>
          <div className="text-sm text-on-surface mb-3">
            {req.vehicle_count} {pluralVehicles(req.vehicle_count)}
          </div>
          {req.recommendation_reason && req.confirmation_status !== "rejected" && (
            <div className="text-xs text-on-surface-secondary mb-3 leading-snug">
              {capitalize(req.recommendation_reason)}
            </div>
          )}
          <button
            onClick={handleAction}
            className="w-full flex items-center justify-center gap-1.5 bg-primary text-on-primary text-sm font-medium rounded-[10px] py-2 hover:opacity-90 transition-opacity"
          >
            <ArrowUpRight size={14} weight="bold" />
            открыть карточку
          </button>
        </>
      )}
    </div>
  );
}

function fmtSlot(startIso: string, endIso: string) {
  const t = (iso: string) => new Date(iso).toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });
  return `${t(startIso)}–${t(endIso)}`;
}

function pluralVehicles(n: number) {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return "машина";
  if ([2, 3, 4].includes(mod10) && ![12, 13, 14].includes(mod100)) return "машины";
  return "машин";
}

function capitalize(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
