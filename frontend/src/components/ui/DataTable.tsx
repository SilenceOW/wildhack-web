import { useState } from "react";
import { CaretLeft, CaretRight } from "@phosphor-icons/react";

interface Column<T> {
  key: string;
  header: string;
  render: (row: T) => React.ReactNode;
  sortable?: boolean;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  onRowClick?: (row: T) => void;
  keyExtractor: (row: T) => string;
  pageSize?: number;
}

export default function DataTable<T>({
  columns,
  data,
  onRowClick,
  keyExtractor,
  pageSize,
}: DataTableProps<T>) {
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortAsc, setSortAsc] = useState(true);
  const [page, setPage] = useState(0);

  const handleSort = (key: string) => {
    if (sortKey === key) {
      setSortAsc(!sortAsc);
    } else {
      setSortKey(key);
      setSortAsc(true);
    }
    setPage(0);
  };

  const sorted = sortKey
    ? [...data].sort((a, b) => {
        const aVal = (a as Record<string, unknown>)[sortKey];
        const bVal = (b as Record<string, unknown>)[sortKey];
        if (aVal == null || bVal == null) return 0;
        const cmp = aVal < bVal ? -1 : aVal > bVal ? 1 : 0;
        return sortAsc ? cmp : -cmp;
      })
    : data;

  const totalPages = pageSize ? Math.ceil(sorted.length / pageSize) : 1;
  const paged = pageSize
    ? sorted.slice(page * pageSize, (page + 1) * pageSize)
    : sorted;

  return (
    <div className="bg-bg-card rounded-xl border border-border card-shadow overflow-hidden">
      <table className="w-full">
        <thead>
          <tr className="border-b border-border">
            {columns.map((col) => (
              <th
                key={col.key}
                onClick={() => col.sortable && handleSort(col.key)}
                className={`text-left text-[11px] uppercase tracking-wider text-text-secondary font-medium px-4 py-3 ${
                  col.sortable ? "cursor-pointer hover:text-wb-purple select-none" : ""
                }`}
              >
                {col.header}
                {sortKey === col.key && (
                  <span className="ml-1">{sortAsc ? "↑" : "↓"}</span>
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {paged.map((row) => (
            <tr
              key={keyExtractor(row)}
              onClick={() => onRowClick?.(row)}
              className={`border-b border-border/50 last:border-0 transition-colors ${
                onRowClick ? "cursor-pointer hover:bg-wb-purple-light" : ""
              }`}
            >
              {columns.map((col) => (
                <td key={col.key} className="px-4 py-3 text-sm text-text-primary">
                  {col.render(row)}
                </td>
              ))}
            </tr>
          ))}
          {paged.length === 0 && (
            <tr>
              <td
                colSpan={columns.length}
                className="px-4 py-8 text-center text-sm text-text-secondary"
              >
                Нет данных
              </td>
            </tr>
          )}
        </tbody>
      </table>

      {pageSize && totalPages > 1 && (
        <div className="flex items-center justify-between px-4 py-3 border-t border-border">
          <span className="text-xs text-text-secondary">
            {page * pageSize + 1}–{Math.min((page + 1) * pageSize, sorted.length)} из {sorted.length}
          </span>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              disabled={page === 0}
              className="p-1.5 rounded-lg hover:bg-wb-purple-light text-text-secondary hover:text-wb-purple transition-colors disabled:opacity-30 disabled:hover:bg-transparent"
            >
              <CaretLeft size={16} weight="bold" />
            </button>
            {Array.from({ length: totalPages }, (_, i) => (
              <button
                key={i}
                onClick={() => setPage(i)}
                className={`w-7 h-7 rounded-lg text-xs font-medium transition-colors ${
                  i === page
                    ? "bg-wb-purple text-white"
                    : "text-text-secondary hover:bg-wb-purple-light hover:text-wb-purple"
                }`}
              >
                {i + 1}
              </button>
            )).slice(
              Math.max(0, page - 2),
              Math.min(totalPages, page + 3)
            )}
            <button
              onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
              disabled={page === totalPages - 1}
              className="p-1.5 rounded-lg hover:bg-wb-purple-light text-text-secondary hover:text-wb-purple transition-colors disabled:opacity-30 disabled:hover:bg-transparent"
            >
              <CaretRight size={16} weight="bold" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
