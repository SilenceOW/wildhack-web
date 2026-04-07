import { ReactNode, useMemo, useState } from "react";
import { CaretDown, CaretUp, CaretUpDown } from "@phosphor-icons/react";

export type SortValue = string | number | null | undefined;

export interface SheetColumn<T> {
  key: string;
  header: ReactNode;
  width?: string;
  align?: "left" | "right" | "center";
  render: (row: T) => ReactNode;
  /** Если задано — колонка сортируется. */
  sortValue?: (row: T) => SortValue;
}

interface SheetProps<T> {
  columns: SheetColumn<T>[];
  rows: T[];
  keyExtractor: (row: T) => string;
  emptyMessage?: string;
}

type SortDir = "asc" | "desc";
interface SortState {
  key: string;
  dir: SortDir;
}

export default function Sheet<T>({
  columns,
  rows,
  keyExtractor,
  emptyMessage = "Нет данных",
}: SheetProps<T>) {
  const gridTemplate = columns.map((c) => c.width ?? "1fr").join(" ");
  const [sort, setSort] = useState<SortState | null>(null);

  function toggleSort(col: SheetColumn<T>) {
    if (!col.sortValue) return;
    setSort((current) => {
      if (!current || current.key !== col.key) {
        return { key: col.key, dir: "asc" };
      }
      if (current.dir === "asc") {
        return { key: col.key, dir: "desc" };
      }
      return null; // третий клик — снимаем сортировку
    });
  }

  const sortedRows = useMemo(() => {
    if (!sort) return rows;
    const col = columns.find((c) => c.key === sort.key);
    if (!col?.sortValue) return rows;
    const valueOf = col.sortValue;
    const dirMul = sort.dir === "asc" ? 1 : -1;
    return [...rows].sort((a, b) => {
      const va = valueOf(a);
      const vb = valueOf(b);
      // null/undefined → в конец
      if (va == null && vb == null) return 0;
      if (va == null) return 1;
      if (vb == null) return -1;
      if (typeof va === "number" && typeof vb === "number") {
        return (va - vb) * dirMul;
      }
      return String(va).localeCompare(String(vb), "ru") * dirMul;
    });
  }, [rows, sort, columns]);

  return (
    <div className="bg-surface-container rounded-2xl overflow-hidden">
      <div
        className="grid gap-3 px-6 py-3.5 text-sm text-on-surface-secondary"
        style={{ gridTemplateColumns: gridTemplate }}
      >
        {columns.map((c) => {
          const isSorted = sort?.key === c.key;
          const sortable = Boolean(c.sortValue);
          const Caret = !isSorted ? CaretUpDown : sort?.dir === "asc" ? CaretUp : CaretDown;
          return (
            <button
              key={c.key}
              type="button"
              onClick={() => toggleSort(c)}
              disabled={!sortable}
              className={`${alignClass(c.align)} flex items-center gap-1 ${sortable ? "cursor-pointer hover:text-on-surface transition-colors" : "cursor-default"} ${isSorted ? "text-on-surface" : ""}`}
            >
              <span>{c.header}</span>
              {sortable && <Caret size={12} weight={isSorted ? "bold" : "regular"} className="opacity-60" />}
            </button>
          );
        })}
      </div>
      {sortedRows.length === 0 ? (
        <div className="px-6 py-8 text-center text-on-surface-secondary text-sm border-t border-surface">
          {emptyMessage}
        </div>
      ) : (
        sortedRows.map((row) => (
          <div
            key={keyExtractor(row)}
            className="grid gap-3 px-6 py-3 border-t border-surface items-center text-sm text-on-surface"
            style={{ gridTemplateColumns: gridTemplate }}
          >
            {columns.map((c) => (
              <div key={c.key} className={alignClass(c.align)}>
                {c.render(row)}
              </div>
            ))}
          </div>
        ))
      )}
    </div>
  );
}

function alignClass(align?: "left" | "right" | "center") {
  if (align === "right") return "text-right justify-end";
  if (align === "center") return "text-center justify-center";
  return "text-left justify-start";
}
