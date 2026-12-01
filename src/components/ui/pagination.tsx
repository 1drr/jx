"use client";

import { ChevronLeft, ChevronRight, MoreHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";

export interface PaginationProps {
  page: number;
  pageCount: number;
  onPageChange: (page: number) => void;
  className?: string;
  /** A11y label for nav landmark */
  label?: string;
}

function pageNumbers(page: number, pageCount: number): (number | "ellipsis-l" | "ellipsis-r")[] {
  if (pageCount <= 7) {
    return Array.from({ length: pageCount }, (_, i) => i + 1);
  }
  const pages: (number | "ellipsis-l" | "ellipsis-r")[] = [1];
  if (page > 3) pages.push("ellipsis-l");
  for (const p of [page - 1, page, page + 1]) {
    if (p > 1 && p < pageCount) pages.push(p);
  }
  if (page < pageCount - 2) pages.push("ellipsis-r");
  pages.push(pageCount);
  return pages;
}

export function Pagination({
  page,
  pageCount,
  onPageChange,
  className,
  label = "Pagination",
}: PaginationProps) {
  if (pageCount <= 1) return null;
  const base =
    "flex size-9 cursor-pointer items-center justify-center rounded-md border text-body-sm transition-colors duration-150 outline-offset-2 disabled:pointer-events-none disabled:opacity-40";
  const active = "border-primary bg-primary text-primary-foreground";
  const idle = "border-border bg-surface-raised text-text hover:border-border-strong hover:bg-secondary";

  return (
    <nav aria-label={label} className={cn("flex items-center gap-1", className)}>
      <button
        type="button"
        className={cn(base, idle)}
        onClick={() => onPageChange(page - 1)}
        disabled={page <= 1}
        aria-label="Previous page"
      >
        <ChevronLeft className="size-4" aria-hidden="true" />
      </button>
      {pageNumbers(page, pageCount).map((p, i) =>
        typeof p === "number" ? (
          <button
            key={p}
            type="button"
            className={cn(base, p === page ? active : idle)}
            aria-current={p === page ? "page" : undefined}
            onClick={() => onPageChange(p)}
          >
            {p}
          </button>
        ) : (
          <span key={`${p}-${i}`} className="flex size-9 items-center justify-center text-muted-c">
            <MoreHorizontal className="size-4" aria-hidden="true" />
          </span>
        ),
      )}
      <button
        type="button"
        className={cn(base, idle)}
        onClick={() => onPageChange(page + 1)}
        disabled={page >= pageCount}
        aria-label="Next page"
      >
        <ChevronRight className="size-4" aria-hidden="true" />
      </button>
    </nav>
  );
}
