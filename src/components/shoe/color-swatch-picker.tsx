"use client";

import { useId } from "react";
import { cn } from "@/lib/utils";

export interface Swatch {
  /** Display name, e.g. "Black" / "কালো" — used as accessible name */
  name: string;
  /** Any CSS color: hex, rgb(), or var(--…) */
  color: string;
  /** false = exists but unavailable; still shown, dimmed + crossed */
  available?: boolean;
}

/**
 * ColorSwatchPicker — circular swatches. Selected state = 2px outline with
 * offset (never ring/box-shadow). Unavailable = dimmed + diagonal strike.
 * Accessible name comes from `name` (visible sr-only label per swatch).
 */
export function ColorSwatchPicker({
  swatches,
  value,
  onChange,
  label,
  className,
}: {
  swatches: Swatch[];
  value: string | null;
  onChange: (name: string) => void;
  label: string;
  className?: string;
}) {
  const groupId = useId();
  return (
    <div
      role="radiogroup"
      aria-labelledby={`${groupId}-label`}
      className={cn("flex flex-col gap-3", className)}
    >
      <span
        id={`${groupId}-label`}
        className="text-body-sm font-medium text-text"
      >
        {label}
        {value && (
          <span className="ml-2 font-normal text-muted-c">— {value}</span>
        )}
      </span>
      <div className="flex flex-wrap gap-3">
        {swatches.map((s) => {
          const selected = s.name === value;
          const available = s.available !== false;
          return (
            <button
              key={s.name}
              type="button"
              role="radio"
              aria-checked={selected}
              aria-disabled={!available}
              disabled={!available}
              title={
                available
                  ? s.name
                  : `${s.name} — unavailable`
              }
              onClick={() => available && onChange(s.name)}
              className="group relative size-11 cursor-pointer rounded-full outline-offset-4 disabled:cursor-not-allowed"
            >
              {/* Accessible name */}
              <span className="sr-only">{s.name}</span>
              <span
                aria-hidden="true"
                className={cn(
                  "block size-11 rounded-full border border-border-strong transition-transform duration-150",
                  selected && "scale-[0.875]",
                  !available && "opacity-45",
                )}
                style={{ backgroundColor: s.color }}
              />
              {/* Selected: 2px outline with offset — the flat way */}
              {selected && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-full border-2 border-text"
                />
              )}
              {/* Unavailable: diagonal strike — flat 2px line */}
              {!available && (
                <svg
                  aria-hidden="true"
                  viewBox="0 0 44 44"
                  className="pointer-events-none absolute inset-0 size-11"
                >
                  <line
                    x1="9"
                    y1="35"
                    x2="35"
                    y2="9"
                    stroke="currentColor"
                    strokeWidth="2"
                    className="text-danger-600"
                  />
                </svg>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
