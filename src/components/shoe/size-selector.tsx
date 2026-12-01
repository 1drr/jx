"use client";

import { useId } from "react";
import { cn } from "@/lib/utils";

export type SizeSystem = "UK" | "EU" | "US";

export interface SizeOption {
  /** Value in the CURRENT display system (e.g. "8", "42") */
  value: string;
  status: "available" | "low" | "out";
}

/**
 * SizeSelector — grid of size buttons with UK/EU/US toggle.
 * States: selected (solid), available (outline), low stock (dashed border +
 * dot), out of stock (disabled, strikethrough).
 */
export function SizeSelector({
  options,
  value,
  onChange,
  label,
  className,
}: {
  options: SizeOption[];
  value: string | null;
  onChange: (value: string) => void;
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
        {value && <span className="ml-2 font-normal text-muted-c">— {value}</span>}
      </span>
      <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
        {options.map((s) => {
          const selected = s.value === value;
          const out = s.status === "out";
          const low = s.status === "low";
          return (
            <button
              key={s.value}
              type="button"
              role="radio"
              aria-checked={selected}
              disabled={out}
              aria-disabled={out}
              onClick={() => !out && onChange(s.value)}
              title={
                out
                  ? `${s.value} — out of stock`
                  : low
                    ? `${s.value} — low stock`
                    : s.value
              }
              className={cn(
                "relative flex h-11 cursor-pointer items-center justify-center rounded-md border text-body-sm font-medium transition-colors duration-150 outline-offset-2",
                selected
                  ? "border-primary bg-primary text-primary-foreground"
                  : out
                    ? "cursor-not-allowed border-border bg-surface-muted text-muted-c opacity-60"
                    : low
                      ? "border-dashed border-border-strong bg-surface-raised text-text hover:border-accent-600"
                      : "border-border bg-surface-raised text-text hover:border-border-strong hover:bg-secondary",
              )}
            >
              {/* Out of stock: strikethrough */}
              {out && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-3 top-1/2 h-0.5 bg-border-strong"
                />
              )}
              <span className={out ? "relative" : undefined}>{s.value}</span>
              {low && !selected && (
                <span
                  aria-hidden="true"
                  className="absolute right-1.5 top-1.5 size-1.5 rounded-full bg-warning-600"
                />
              )}
              <span className="sr-only">
                {out ? "out of stock" : low ? "low stock" : "available"}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** UK/EU/US system toggle — segmented control, flat. */
export function SizeSystemToggle({
  systems,
  active,
  onChange,
  label = "Size system",
}: {
  systems: readonly SizeSystem[];
  active: SizeSystem;
  onChange: (system: SizeSystem) => void;
  label?: string;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="inline-flex overflow-hidden rounded-md border border-border"
    >
      {systems.map((sys) => (
        <button
          key={sys}
          type="button"
          role="radio"
          aria-checked={sys === active}
          onClick={() => onChange(sys)}
          className={cn(
            "h-9 cursor-pointer px-3 text-body-sm font-medium transition-colors duration-150 outline-offset-2",
            sys === active
              ? "bg-primary text-primary-foreground"
              : "bg-surface-raised text-text hover:bg-secondary",
          )}
        >
          {sys}
        </button>
      ))}
    </div>
  );
}
