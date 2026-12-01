"use client";

import { forwardRef } from "react";
import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";

export interface IconButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  icon: LucideIcon;
  /** Visually hidden accessible name; icon is aria-hidden */
  label: string;
  variant?: "primary" | "secondary" | "outline" | "ghost" | "destructive";
  size?: "sm" | "md" | "lg";
}

const variantClasses = {
  primary: "border border-transparent bg-primary text-primary-foreground hover:bg-accent-700",
  secondary: "border border-border bg-secondary text-secondary-foreground hover:bg-surface-inset",
  outline: "border border-border-strong bg-surface-raised text-text hover:border-accent-600 hover:text-accent-700",
  ghost: "border border-transparent bg-transparent text-text hover:bg-secondary",
  destructive: "border border-transparent bg-destructive text-destructive-foreground hover:opacity-90",
};

const sizeClasses = {
  sm: "size-9 rounded-md",
  md: "size-10 rounded-md",
  lg: "size-12 rounded-md",
};

const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(
  ({ icon: Icon, label, variant = "ghost", size = "md", className, ...props }, ref) => (
    <button
      ref={ref}
      type="button"
      aria-label={label}
      title={label}
      className={cn(
        "inline-flex cursor-pointer items-center justify-center transition-colors duration-150 outline-offset-2 disabled:pointer-events-none disabled:opacity-50",
        variantClasses[variant],
        sizeClasses[size],
        className,
      )}
      {...props}
    >
      <Icon className="size-5" aria-hidden="true" />
    </button>
  ),
);
IconButton.displayName = "IconButton";

export { IconButton };
