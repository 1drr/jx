"use client";

import { forwardRef } from "react";
import { cn } from "@/lib/utils";

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  invalid?: boolean;
}

const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, invalid, rows = 4, ...props }, ref) => (
    <textarea
      ref={ref}
      rows={rows}
      aria-invalid={invalid || undefined}
      className={cn(
        "flex w-full rounded-md border bg-surface-raised px-3 py-2 text-body-sm text-text transition-colors duration-150 outline-offset-2 placeholder:text-text-muted disabled:cursor-not-allowed disabled:opacity-50",
        invalid
          ? "border-danger-600 focus-visible:outline-danger-600"
          : "border-border hover:border-border-strong",
        className,
      )}
      {...props}
    />
  ),
);
Textarea.displayName = "Textarea";

export { Textarea };
