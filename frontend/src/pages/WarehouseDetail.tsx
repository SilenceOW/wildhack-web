// frontend/src/pages/WarehouseDetail.tsx
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft } from "@phosphor-icons/react";
import InfoCard from "../components/ui/InfoCard";
import { useWarehouseDockGrid } from "../hooks/useWarehouseDockGrid";
import type { CellState, DockGridCell } from "../api/types";

const HOURS = [12, 13, 14, 15, 16, 17, 18, 19];

const CELL_BG: Record<CellState, string> = {
  free: "bg-surface-hover",
  occupied: "bg-surface-container-dark",
  planned: "bg-primary",
  recommended: "bg-surface-hover border border-primary",
};

export default function WarehouseDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [, setSearchParams] = useSearchParams();
  const { data, isLoading } = useWarehouseDockGrid(id);

  function openRequest(requestId: string | null) {
    if (!requestId) return;
    navigate(`/requests?request=${requestId}`);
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
          cta={{ label: "сформировать заявку", onClick: () => {} }}
        />
        <InfoCard
          value={`${data?.info.pending_count ?? 0} заявка`}
          label="требует подтверждения"
          cta={{ label: "рассмотреть заявки", onClick: () => navigate(`/requests?warehouse_id=${id}`) }}
        />
      </div>

      <div className="bg-surface-container rounded-2xl p-6">
        {isLoading || !data ? (
          <div className="text-on-surface-secondary">Загрузка…</div>
        ) : (
          <div className="grid gap-3" style={{ gridTemplateColumns: `120px repeat(${HOURS.length}, 1fr)` }}>
            <div className="text-sm text-on-surface-secondary">Док, время</div>
            {HOURS.map((h) => (
              <div key={h} className="text-sm text-on-surface-secondary">{h}:00</div>
            ))}

            {data.docks.map((dock) => (
              <Row key={dock.id} dockName={dock.name} cells={dock.cells} onCellClick={openRequest} />
            ))}
          </div>
        )}
      </div>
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
  onCellClick: (id: string | null) => void;
}) {
  return (
    <>
      <div className="text-sm text-on-surface py-2">{dockName.toLowerCase()}</div>
      {cells.map((c) => (
        <button
          key={c.hour}
          onClick={() => onCellClick(c.request_id)}
          className={`h-7 rounded-full ${CELL_BG[c.state]} ${c.request_id ? "cursor-pointer hover:opacity-90" : "cursor-default"}`}
          disabled={!c.request_id}
        />
      ))}
    </>
  );
}
