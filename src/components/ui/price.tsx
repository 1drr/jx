import { cn } from "@/lib/utils";
import { formatPaisaBn, formatPaisaEn } from "@/lib/db/money";

export interface PriceProps {
  /** Current/sale price in integer paisa (DB money unit; 1 taka = 100 paisa) */
  price: number;
  /** Original price in paisa; renders struck-through when > price */
  originalPrice?: number;
  /** bn = Bangla digits (default), en = Latin digits */
  locale?: "bn" | "en";
  size?: "sm" | "md" | "lg";
  /** Shows an explicit −N% badge next to prices */
  showPercentOff?: boolean;
  className?: string;
}

const sizeClasses = {
  sm: "text-body font-semibold",
  md: "text-h4 font-bold",
  lg: "text-h3 font-bold",
};

/** Price display: sale price + struck original + optional −% badge. */
export function Price({
  price,
  originalPrice,
  locale = "bn",
  size = "md",
  showPercentOff,
  className,
}: PriceProps) {
  const fmt = locale === "bn" ? formatPaisaBn : formatPaisaEn;
  const hasDiscount = originalPrice !== undefined && originalPrice > price;
  const pct =
    hasDiscount && originalPrice
      ? Math.round(((originalPrice - price) / originalPrice) * 100)
      : 0;

  return (
    <span className={cn("inline-flex flex-wrap items-baseline gap-2 tnum", className)}>
      <span className={cn(sizeClasses[size], "text-text")}>{fmt(price)}</span>
      {hasDiscount && (
        <>
          <s className="text-body-sm text-muted-c">{fmt(originalPrice!)}</s>
          {showPercentOff && (
            <span className="rounded-pill border border-danger-600/40 bg-danger-50 px-2 py-0.5 text-caption font-semibold text-danger-700">
              −{pct}%
            </span>
          )}
        </>
      )}
    </span>
  );
}
