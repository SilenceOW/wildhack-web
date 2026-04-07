// frontend/src/components/overlay/RequestOverlay.tsx
import { useEffect, useState } from "react";
import { ArrowLeft, X } from "@phosphor-icons/react";
import { useTransportRequest } from "../../hooks/useTransportRequest";
import {
  useConfirmRequest,
  usePatchRequestFields,
  useRejectRequest,
} from "../../hooks/useTransportRequests";
import type { TransportRequestEvent } from "../../api/types";

interface Props {
  id: string;
  onClose: () => void;
}

export default function RequestOverlay({ id, onClose }: Props) {
  const { data: req } = useTransportRequest(id);
  const confirmMut = useConfirmRequest();
  const rejectMut = useRejectRequest();
  const patchMut = usePatchRequestFields();

  const [vehicleCount, setVehicleCount] = useState<number | "">("");
  const [, setDockId] = useState<string>("");
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    if (req) {
      setVehicleCount(req.vehicle_count);
      setDockId(req.dock?.id ?? "");
    }
  }, [req]);

  function startClose() {
    setLeaving(true);
    setTimeout(onClose, 300);
  }

  useEffect(() => {
    function onEsc(e: KeyboardEvent) {
      if (e.key === "Escape") startClose();
    }
    window.addEventListener("keydown", onEsc);
    return () => window.removeEventListener("keydown", onEsc);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleConfirm() {
    if (!req) return;
    if (vehicleCount !== "" && vehicleCount !== req.vehicle_count) {
      patchMut.mutate(
        { id: req.id, vehicle_count: Number(vehicleCount) },
        { onSuccess: () => confirmMut.mutate(req.id, { onSuccess: startClose }) }
      );
    } else {
      confirmMut.mutate(req.id, { onSuccess: startClose });
    }
  }

  function handleReject() {
    if (!req) return;
    rejectMut.mutate(req.id, { onSuccess: startClose });
  }

  return (
    <div
      className={`fixed inset-0 bg-black/30 flex items-center justify-center z-50 ${leaving ? "overlay-backdrop-leave" : "overlay-backdrop-enter"}`}
      onClick={startClose}
    >
      <div
        className={`bg-surface-container rounded-2xl w-[870px] max-h-[90vh] overflow-y-auto p-7 ${leaving ? "overlay-card-leave" : "overlay-card-enter"}`}
        onClick={(e) => e.stopPropagation()}
      >
        {!req ? (
          <div className="text-on-surface-secondary py-10 text-center">Загрузка…</div>
        ) : (
          <>
            <div className="flex items-center gap-3 mb-6">
              <button
                onClick={startClose}
                className="w-9 h-9 bg-primary text-on-primary rounded-[10px] flex items-center justify-center"
              >
                <ArrowLeft size={16} weight="bold" />
              </button>
              <h2 className="headline-2 text-on-surface">Заявка #{req.number}</h2>
              <span className="ml-2 bg-surface text-on-surface-secondary text-xs px-3 py-1 rounded-lg">
                {confirmStatusLabel(req.confirmation_status)}
              </span>
              <button onClick={startClose} className="ml-auto text-on-surface-secondary hover:text-on-surface">
                <X size={20} />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3 mb-3">
              <Cell title={req.warehouse.name} subtitle="" />
              <Cell title={fmtSlot(req.time_slot_start, req.time_slot_end)} subtitle={`${fmtDate(req.time_slot_start)}, ${req.dock?.name ?? "—"}`} />
              <Cell title="О заявке" subtitle={`${sourceLabel(req.source)}, ${fmtTime(req.created_at)}`} />
            </div>

            <div className={`grid ${req.confirmation_status === "rejected" ? "grid-cols-1" : "grid-cols-[1.5fr_1fr]"} gap-3 mb-3`}>
              {req.confirmation_status !== "rejected" && (
                <div className="bg-surface rounded-2xl p-5">
                  <div className="text-base font-semibold text-on-surface">Рекомендации</div>
                  {req.recommended_vehicles && req.recommended_dock ? (
                    <p className="text-sm text-on-surface mt-2">
                      Заказать {req.recommended_vehicles} машин(у) в {req.recommended_dock.name} в слот{" "}
                      {fmtSlot(req.recommended_slot_start ?? req.time_slot_start, req.time_slot_end)}
                    </p>
                  ) : (
                    <p className="text-sm text-on-surface-secondary mt-2">Нет рекомендации</p>
                  )}
                  {req.recommendation_reason && (
                    <p className="text-sm text-on-surface-secondary mt-2">
                      Причина рекомендации: {req.recommendation_reason}
                    </p>
                  )}
                </div>
              )}

              <div className="bg-surface rounded-2xl p-5 grid grid-cols-2 gap-y-3 gap-x-4">
                <Field label="Склад" value={req.warehouse.name} />
                <Field label="Док" value={req.dock?.name ?? "—"} />
                <Field label="Слот" value={fmtSlot(req.time_slot_start, req.time_slot_end)} />
                <div>
                  <div className="text-xs text-on-surface-secondary mb-1">Машины</div>
                  <input
                    type="number"
                    min={0}
                    value={vehicleCount}
                    onChange={(e) => setVehicleCount(e.target.value === "" ? "" : Number(e.target.value))}
                    disabled={req.confirmation_status === "rejected"}
                    className="w-full bg-surface-container rounded-md px-2 py-1 text-sm text-on-surface focus:outline-none focus:ring-1 focus:ring-primary disabled:opacity-50"
                  />
                </div>
              </div>
            </div>

            <div className="bg-surface rounded-2xl p-5 mb-4">
              <div className="text-base font-semibold text-on-surface mb-2">История изменений</div>
              <ul className="space-y-1 text-sm text-on-surface">
                {req.events.map((e) => (
                  <li key={e.id}>
                    {fmtTime(e.created_at)} — {renderEvent(e)}
                  </li>
                ))}
              </ul>
            </div>

            {req.confirmation_status !== "rejected" && req.confirmation_status !== "confirmed" && (
              <div className="flex gap-3 justify-end">
                <button
                  onClick={handleReject}
                  className="px-4 py-2 border border-on-surface text-on-surface rounded-[10px] text-sm font-medium hover:bg-surface-hover transition-colors"
                >
                  Отклонить
                </button>
                <button
                  onClick={handleConfirm}
                  className="px-4 py-2 bg-primary text-on-primary rounded-[10px] text-sm font-medium hover:opacity-90 transition-opacity"
                >
                  Подтвердить
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function Cell({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="bg-surface rounded-2xl p-5">
      <div className="text-base font-semibold text-on-surface">{title}</div>
      {subtitle && <div className="text-sm text-on-surface-secondary mt-1">{subtitle}</div>}
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-xs text-on-surface-secondary mb-1">{label}</div>
      <div className="text-sm text-on-surface">{value}</div>
    </div>
  );
}

function confirmStatusLabel(s: string) {
  if (s === "confirmed") return "подтверждена";
  if (s === "rejected") return "отменена";
  return "ожидает подтверждения";
}

function sourceLabel(s: string) {
  if (s === "manual") return "Создана вручную";
  if (s === "auto_edited") return "Создана системой (с правками)";
  return "Создана системой";
}

function fmtSlot(startIso: string, endIso: string) {
  return `${fmtTime(startIso)}–${fmtTime(endIso)}`;
}

function fmtTime(iso: string) {
  const d = new Date(iso);
  return d.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });
}

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString("ru-RU", { day: "numeric", month: "long" });
}

function renderEvent(e: TransportRequestEvent): string {
  switch (e.event_type) {
    case "created":
      return `заявка создана ${e.actor === "system" ? "системой" : "диспетчером"}`;
    case "recommended": {
      const p = e.payload as { vehicles?: number; dock_id?: string; slot_start?: string };
      return `система рекомендовала ${p.vehicles ?? "?"} машин(у) на слот ${p.slot_start ? fmtTime(p.slot_start) : "?"}`;
    }
    case "field_changed": {
      const p = e.payload as { field?: string; from?: unknown; to?: unknown };
      return `${e.actor === "dispatcher" ? "диспетчер" : "система"} изменил ${p.field}: ${p.from} → ${p.to}`;
    }
    case "comment_added": {
      const p = e.payload as { text?: string };
      return `добавлен комментарий: «${p.text ?? ""}»`;
    }
    case "confirmed":
      return "заявка подтверждена диспетчером";
    case "rejected":
      return "заявка отклонена диспетчером";
    case "scheduled":
      return "заявка переведена в Запланировано";
    case "started":
      return "исполнение началось";
    case "completed":
      return "исполнение завершено";
  }
}
