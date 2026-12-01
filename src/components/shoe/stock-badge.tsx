import { cn } from "@/lib/utils";

export type StockLevel = "in" | "low" | "out";

export interface StockBadgeProps {
  level: StockLevel;
  /** Remaining units, shown when level = "low" */
  remaining?: number;
  className?: string;
}

const levelStyles: Record<StockLevel, string> = {
  in: "border-transparent bg-success-100 text-success-700",
  low: "border-warning-600/50 bg-warning-50 text-warning-700",
  out: "border-border bg-surface-muted text-muted-c",
};

const levelDot: Record<StockLevel, string> = {
  in: "bg-success-600",
  low: "bg-warning-600",
  out: "bg-border-strong",
};

/** StockBadge: "In stock" / "Only N left" / "Out of stock". */
export function StockBadge({ level, remaining, className }: StockBadgeProps) {
  const text =
    level === "in"
      ? "In stock"
      : level === "low"
        ? `Only ${remaining ?? 3} left`
        : "Out of stock";
  return (
    <span
      className={cn(
        "inline-flex w-fit items-center gap-1.5 rounded-pill border px-2.5 py-0.5 text-caption font-medium",
        levelStyles[level],
        className,
      )}
    >
      <span aria-hidden="true" className={cn("size-1.5 rounded-full", levelDot[level])} />
      {text}
    </span>
  );
}

/** Maps a raw stock count to the badge level. */
export function stockLevel(qty: number, lowThreshold = 4): StockLevel {
  if (qty <= 0) return "out";
  if (qty <= lowThreshold) return "low";
  return "in";
}
