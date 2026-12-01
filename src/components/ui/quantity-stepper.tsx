"use client";

import { Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

export interface QuantityStepperProps {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  /** A11y label, e.g. the product + variant name */
  label: string;
  size?: "sm" | "md";
  className?: string;
}

/** Quantity stepper: − value +, clamped to [min, max], flat borders. */
export function QuantityStepper({
  value,
  onChange,
  min = 1,
  max = 10,
  label,
  size = "md",
  className,
}: QuantityStepperProps) {
  const clamp = (v: number) => Math.min(max, Math.max(min, v));
  const h = size === "sm" ? "h-9" : "h-11";
  const btn = "size-10 shrink-0 cursor-pointer rounded-md border border-border bg-surface-raised text-text transition-colors duration-150 outline-offset-2 hover:border-border-strong hover:bg-secondary disabled:pointer-events-none disabled:opacity-40";

  return (
    <div
      role="group"
      aria-label={`${label} — quantity`}
      className={cn("inline-flex items-center gap-2", className)}
    >
      <button
        type="button"
        className={cn(btn, h)}
        onClick={() => onChange(clamp(value - 1))}
        disabled={value <= min}
        aria-label="Decrease quantity"
      >
        <Minus className="mx-auto size-4" aria-hidden="true" />
      </button>
      <output
        aria-live="polite"
        aria-label="Quantity"
        className={cn(
          "flex min-w-12 items-center justify-center rounded-md border border-border bg-surface px-2 text-body-sm font-semibold text-text tabular-nums",
          h,
        )}
      >
        {value}
      </output>
      <button
        type="button"
        className={cn(btn, h)}
        onClick={() => onChange(clamp(value + 1))}
        disabled={value >= max}
        aria-label="Increase quantity"
      >
        <Plus className="mx-auto size-4" aria-hidden="true" />
      </button>
    </div>
  );
}
