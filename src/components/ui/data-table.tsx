"use client";

import { cn } from "@/lib/utils";

export interface Column<T> {
  key: string;
  header: string;
  /** Render the cell on ≥ sm (table row) */
  cell: (row: T) => React.ReactNode;
  /** Render the value on mobile (card row); omit = hide column on mobile */
  mobile?: (row: T) => React.ReactNode;
  /** Right-align numeric columns */
  align?: "left" | "right" | "center";
  /** Column is hidden on mobile (no mobile renderer) */
  headerClassName?: string;
}

/**
 * Responsive Table: real <table> on ≥ sm; each row collapses to a
 * bordered card with label/value pairs on mobile. Flat — borders only.
 */
export function DataTable<T>({
  columns,
  rows,
  getRowKey,
  caption,
  emptyState,
  className,
}: {
  columns: Column<T>[];
  rows: T[];
  getRowKey: (row: T, index: number) => string;
  caption?: string;
  emptyState?: React.ReactNode;
  className?: string;
}) {
  if (rows.length === 0 && emptyState) {
    return <div className="rounded-lg border border-dashed p-8">{emptyState}</div>;
  }

  const mobileColumns = columns.filter((c) => c.mobile);

  return (
    <div className={cn("w-full", className)}>
      {/* Mobile: card per row */}
      <ul className="flex flex-col gap-3 sm:hidden" aria-label={caption}>
        {rows.map((row, i) => (
          <li
            key={getRowKey(row, i)}
            className="rounded-md border bg-surface-raised"
          >
            <dl className="divide-y divide-border">
              {mobileColumns.map((col) => (
                <div key={col.key} className="flex gap-3 px-4 py-3">
                  <dt className="w-28 shrink-0 text-caption font-medium text-muted-c">
                    {col.header}
                  </dt>
                  <dd className="flex-1 text-body-sm text-text">
                    {col.mobile!(row)}
                  </dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>

      {/* Desktop: table */}
      <div className="hidden overflow-x-auto sm:block" role="region" aria-label={caption} tabIndex={0}>
        <table className="w-full border-collapse text-left">
          {caption && <caption className="sr-only">{caption}</caption>}
          <thead>
            <tr className="border-b border-border-strong">
              {columns.map((col) => (
                <th
                  key={col.key}
                  scope="col"
                  className={cn(
                    "px-4 py-3 text-caption font-semibold tracking-wide text-muted-c uppercase",
                    col.align === "right" && "text-right",
                    col.align === "center" && "text-center",
                    col.headerClassName,
                  )}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((row, i) => (
              <tr
                key={getRowKey(row, i)}
                className="transition-colors duration-100 hover:bg-surface-muted"
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={cn(
                      "px-4 py-3 text-body-sm text-text",
                      col.align === "right" && "text-right",
                      col.align === "center" && "text-center",
                    )}
                  >
                    {col.cell(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
