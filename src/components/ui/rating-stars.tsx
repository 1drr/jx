"use client";

import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

export interface RatingStarsProps {
  /** 0–5, half steps rendered as full/empty (simple flat pattern) */
  value: number;
  count?: number;
  onChange?: (value: number) => void;
  size?: "sm" | "md" | "lg";
  /** A11y label for the group */
  label?: string;
  className?: string;
}

const sizePx = { sm: "size-4", md: "size-5", lg: "size-6" };

/** Rating stars: filled tonal, empty bordered outline — flat, no glow. */
export function RatingStars({
  value,
  count,
  onChange,
  size = "md",
  label = "Rating",
  className,
}: RatingStarsProps) {
  const stars = 5;
  const interactive = !!onChange;

  return (
    <div
      role={interactive ? "radiogroup" : "img"}
      aria-label={`${label}: ${value.toFixed(1)} out of 5${
        count !== undefined ? `, ${count} reviews` : ""
      }`}
      className={cn("inline-flex items-center gap-1", className)}
    >
      {Array.from({ length: stars }, (_, i) => {
        const filled = i + 1 <= Math.round(value);
        const star = (
          <Star
            className={cn(
              sizePx[size],
              filled
                ? "fill-accent-500 text-accent-500"
                : "fill-none text-border-strong",
            )}
            aria-hidden="true"
          />
        );
        if (!interactive) return <span key={i}>{star}</span>;
        return (
          <button
            key={i}
            type="button"
            role="radio"
            aria-checked={filled}
            aria-label={`${i + 1} star${i ? "s" : ""}`}
            onClick={() => onChange?.(i + 1)}
            className="cursor-pointer rounded-sm p-1 transition-transform duration-150 outline-offset-2 hover:scale-110"
          >
            {star}
          </button>
        );
      })}
      {count !== undefined && (
        <span className="ml-1 text-caption text-muted-c">({count})</span>
      )}
    </div>
  );
}

