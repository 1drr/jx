"use client";

import { forwardRef, useId } from "react";
import { cn } from "@/lib/utils";

/** Label + description + error wiring for the field pattern. */
export interface LabelProps extends React.LabelHTMLAttributes<HTMLLabelElement> {
  required?: boolean;
}

export const Label = forwardRef<HTMLLabelElement, LabelProps>(
  ({ className, required, children, ...props }, ref) => (
    <label
      ref={ref}
      className={cn(
        "block text-body-sm font-medium text-text [&_svg]:shrink-0",
        className,
      )}
      {...props}
    >
      {children}
      {required && (
        <span className="ml-1 text-danger-600" aria-hidden="true">
          *
        </span>
      )}
    </label>
  ),
);
Label.displayName = "Label";

export interface FieldProps {
  /** Control id — pass to the input for label wiring */
  id?: string;
  label: string;
  htmlFor?: string;
  required?: boolean;
  /** Helper text shown when no error */
  hint?: string;
  error?: string;
  /** Renders as fieldset/legend group wrapper */
  asGroup?: boolean;
  className?: string;
  children: React.ReactNode;
}

const errorId = (id: string) => `${id}-error`;
const hintId = (id: string) => `${id}-hint`;

/**
 * Field pattern: <Label> + control + optional hint/error, with aria
 * described-by wiring. Use with Input, Textarea, Select, Checkbox, Radio.
 */
export function Field({
  id,
  label,
  htmlFor,
  required,
  hint,
  error,
  className,
  children,
}: FieldProps) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <Label htmlFor={htmlFor ?? fieldId} required={required}>
        {label}
      </Label>
      {children}
      {hint && !error && (
        <p id={hintId(fieldId)} className="text-caption text-muted-c">
          {hint}
        </p>
      )}
      {error && (
        <p
          id={errorId(fieldId)}
          role="alert"
          className="text-caption font-medium text-danger-600"
        >
          {error}
        </p>
      )}
    </div>
  );
}
