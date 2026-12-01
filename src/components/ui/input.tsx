"use client";

import { forwardRef } from "react";
import { cn } from "@/lib/utils";

export interface InputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "prefix"> {
  invalid?: boolean;
  /** Prefix adornment (icon or text) inside the field */
  prefix?: React.ReactNode;
  /** Suffix adornment */
  suffix?: React.ReactNode;
}

const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, invalid, prefix, suffix, ...props }, ref) => {
    const base = cn(
      "flex h-11 w-full rounded-md border bg-surface-raised px-3 text-body-sm text-text transition-colors duration-150 outline-offset-2 placeholder:text-text-muted disabled:cursor-not-allowed disabled:opacity-50",
      invalid
        ? "border-danger-600 focus-visible:outline-danger-600"
        : "border-border hover:border-border-strong",
      prefix || suffix ? "" : className,
    );
    if (prefix || suffix) {
      return (
        <div
          className={cn(
            "flex items-center rounded-md border bg-surface-raised transition-colors duration-150",
            invalid ? "border-danger-600" : "border-border hover:border-border-strong",
            className,
          )}
        >
          {prefix && (
            <span className="pl-3 text-body-sm text-muted-c">{prefix}</span>
          )}
          <input
            ref={ref}
            aria-invalid={invalid || undefined}
            className="h-11 w-full min-w-0 bg-transparent px-3 text-body-sm text-text outline-offset-2 placeholder:text-text-muted disabled:cursor-not-allowed disabled:opacity-50"
            {...props}
          />
          {suffix && (
            <span className="pr-3 text-body-sm text-muted-c">{suffix}</span>
          )}
        </div>
      );
    }
    return (
      <input
        ref={ref}
        aria-invalid={invalid || undefined}
        className={base}
        {...props}
      />
    );
  },
);
Input.displayName = "Input";

export { Input };
