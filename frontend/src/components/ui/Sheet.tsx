import { ReactNode } from "react";

export interface SheetColumn<T> {
  key: string;
  header: ReactNode;
  width?: string;     // tailwind grid-col fraction, e.g. "1.4fr"
  align?: "left" | "right" | "center";
  render: (row: T) => ReactNode;
}

interface SheetProps<T> {
  columns: SheetColumn<T>[];
  rows: T[];
  keyExtractor: (row: T) => string;
  emptyMessage?: string;
}

export default function Sheet<T>({
  columns,
  rows,
  keyExtractor,
  emptyMessage = "Нет данных",
}: SheetProps<T>) {
  const gridTemplate = columns.map((c) => c.width ?? "1fr").join(" ");

  return (
    <div className="bg-surface-container rounded-2xl overflow-hidden">
      <div
        className="grid gap-3 px-6 py-3.5 text-sm text-on-surface-secondary"
        style={{ gridTemplateColumns: gridTemplate }}
      >
        {columns.map((c) => (
          <div key={c.key} className={alignClass(c.align)}>
            {c.header}
          </div>
        ))}
      </div>
      {rows.length === 0 ? (
        <div className="px-6 py-8 text-center text-on-surface-secondary text-sm border-t border-surface">
          {emptyMessage}
        </div>
      ) : (
        rows.map((row) => (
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
  if (align === "right") return "text-right";
  if (align === "center") return "text-center";
  return "text-left";
}
