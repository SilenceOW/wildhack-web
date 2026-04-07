// frontend/src/pages/WarehouseDetail.tsx
import { useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft } from "@phosphor-icons/react";
import InfoCard from "../components/ui/InfoCard";
import CellPopup from "../components/overlay/CellPopup";
import { useWarehouseDockGrid } from "../hooks/useWarehouseDockGrid";
import type { CellState, DockGridCell } from "../api/types";

const HOURS = [12, 13, 14, 15, 16, 17, 18, 19];

const CELL_BG: Record<CellState, string> = {
  free: "bg-surface-hover",
  occupied: "bg-on-surface-secondary",
  planned: "bg-primary",
  recommended: "bg-primary/20 border-2 border-primary",
};

interface SelectedCell {
  requestId: string;
  cellState: CellState;
  position: { top: number; left: number };
}

export default function WarehouseDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { data, isLoading } = useWarehouseDockGrid(id);
  const [selected, setSelected] = useState<SelectedCell | null>(null);

  function openOverlay(requestId: string) {
    const next = new URLSearchParams(params);
    next.set("request", requestId);
    setParams(next);
    setSelected(null);
  }

  function handleCellClick(cell: DockGridCell, ev: React.MouseEvent<HTMLButtonElement>) {
    if (!cell.request_id) return;
    const rect = ev.currentTarget.getBoundingClientRect();
    // Положение popup: чуть ниже и правее центра ячейки
    const top = rect.bottom + 8;
    const left = Math.min(window.innerWidth - 280, Math.max(8, rect.left + rect.width / 2 - 130));
    setSelected({
      requestId: cell.request_id,
      cellState: cell.state,
      position: { top, left },
    });
  }

  return (
    <div className="px-[100px] pt-20 pb-12">
      <div className="flex items-center gap-3 mb-8">
        <button
          onClick={() => navigate("/")}
          className="w-9 h-9 bg-primary text-on-primary rounded-[10px] flex items-center justify-center"
        >
          <ArrowLeft size={16} weight="bold" />
        </button>
        <h1 className="headline-1">{data?.warehouse.name ?? "Склад"}</h1>
      </div>

      <div className="grid grid-cols-3 gap-3 mb-6">
        <InfoCard
          value={`${data?.info.busy_docks ?? 0} / ${data?.info.total_docks ?? 0}`}
          label="доков заняты в ближайший слот"
        />
        <InfoCard
          value={`${data?.info.deficit ?? 0} машин`}
          label="дефицит техники в ближайший час"
        />
        <InfoCard
          value={`${data?.info.pending_count ?? 0} ${pluralRequests(data?.info.pending_count ?? 0)}`}
          label="ожидают подтверждения"
          cta={{ label: "рассмотреть заявки", onClick: () => navigate(`/requests?warehouse_id=${id}`) }}
        />
      </div>

      <div className="bg-surface-container rounded-2xl p-6">
        {isLoading || !data ? (
          <div className="text-on-surface-secondary">Загрузка…</div>
        ) : (
          <>
            <div className="grid gap-3 items-center" style={{ gridTemplateColumns: `120px repeat(${HOURS.length}, 1fr)` }}>
              <div className="text-sm text-on-surface-secondary">Док, время</div>
              {HOURS.map((h) => (
                <div key={h} className="text-sm text-on-surface-secondary text-center">{h}:00</div>
              ))}

              {data.docks.map((dock) => (
                <Row
                  key={dock.id}
                  dockName={dock.name}
                  cells={dock.cells}
                  onCellClick={handleCellClick}
                />
              ))}
            </div>

            <Legend />
          </>
        )}
      </div>

      {selected && (
        <CellPopup
          requestId={selected.requestId}
          cellState={selected.cellState}
          position={selected.position}
          onClose={() => setSelected(null)}
          onOpenFull={() => openOverlay(selected.requestId)}
        />
      )}
    </div>
  );
}

function Row({
  dockName,
  cells,
  onCellClick,
}: {
  dockName: string;
  cells: DockGridCell[];
  onCellClick: (cell: DockGridCell, ev: React.MouseEvent<HTMLButtonElement>) => void;
}) {
  return (
    <>
      <div className="text-sm text-on-surface py-2">{dockName.toLowerCase()}</div>
      {cells.map((c) => (
        <button
          key={c.hour}
          onClick={(e) => onCellClick(c, e)}
          className={`h-7 rounded-full ${CELL_BG[c.state]} ${c.request_id ? "cursor-pointer hover:scale-105 transition-transform" : "cursor-default"}`}
          disabled={!c.request_id}
          title={cellTooltip(c)}
        />
      ))}
    </>
  );
}

function Legend() {
  return (
    <div className="mt-6 pt-4 border-t border-surface text-xs text-on-surface-secondary">
      <div className="font-medium text-on-surface mb-3">Состояния ячеек</div>
      <div className="flex flex-col gap-2">
        <LegendDot className="bg-surface-hover" label="Свободно — в этот час доком никто не пользуется" />
        <LegendDot className="bg-primary" label="Авто-предложение — система рекомендует поставить машину, ждёт подтверждения" />
        <LegendDot className="bg-on-surface-secondary" label="Подтверждено — заявка зафиксирована, машина приедет" />
        <LegendDot className="bg-primary/20 border-2 border-primary" label="Рекомендация — система предлагает использовать слот, ничего ещё не создано" />
      </div>
    </div>
  );
}

function LegendDot({ className, label }: { className: string; label: string }) {
  return (
    <span className="flex items-center gap-3">
      <span className={`inline-block w-7 h-3.5 rounded-full ${className} flex-shrink-0`} />
      <span>{label}</span>
    </span>
  );
}

function cellTooltip(c: DockGridCell): string {
  const map: Record<CellState, string> = {
    free: "свободно",
    occupied: "подтверждено",
    planned: "авто-предложение, ждёт подтверждения",
    recommended: "рекомендация системы",
  };
  return `${c.hour}:00 — ${map[c.state]}`;
}

function pluralRequests(n: number) {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return "заявка";
  if ([2, 3, 4].includes(mod10) && ![12, 13, 14].includes(mod100)) return "заявки";
  return "заявок";
}
