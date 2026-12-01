"use client";

import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ChipProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  selected?: boolean;
  /** Renders a remove ✕ on selected/interactive chips */
  onRemove?: () => void;
  removable?: boolean;
}

/** Filter chip: toggleable pill; optional removable state. */
export function Chip({
  selected,
  onRemove,
  removable,
  className,
  children,
  ...props
}: ChipProps) {
  const interactive = !!props.onClick || removable;
  return (
    <button
      type="button"
      aria-pressed={selected ?? undefined}
      className={cn(
        "inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-pill border px-3 text-body-sm transition-colors duration-150 outline-offset-2",
        interactive
          ? ""
          : "cursor-default disabled:pointer-events-none",
        selected
          ? "border-primary bg-primary text-primary-foreground"
          : "border-border bg-surface-raised text-text hover:border-border-strong hover:bg-secondary",
        className,
      )}
      {...props}
    >
      {children}
      {removable && (
        <span
          role="button"
          tabIndex={0}
          aria-label="Remove"
          onClick={(e) => {
            e.stopPropagation();
            onRemove?.();
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.stopPropagation();
              e.preventDefault();
              onRemove?.();
            }
          }}
          className="flex size-4 items-center justify-center rounded-full hover:bg-black/10"
        >
          <X className="size-3" aria-hidden="true" />
        </span>
      )}
    </button>
  );
}
