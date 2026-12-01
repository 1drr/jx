"use client";

import { cva, type VariantProps } from "class-variance-authority";
import { Loader2 } from "lucide-react";
import { forwardRef } from "react";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  // Flat: depth from 1px borders + tonal surfaces only. Focus = outline.
  "inline-flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap font-medium transition-colors duration-150 outline-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary:
          "border border-transparent bg-primary text-primary-foreground hover:bg-accent-700",
        secondary:
          "border border-border bg-secondary text-secondary-foreground hover:bg-surface-inset",
        outline:
          "border border-border-strong bg-surface-raised text-text hover:border-accent-600 hover:text-accent-700",
        ghost:
          "border border-transparent bg-transparent text-text hover:bg-secondary",
        destructive:
          "border border-transparent bg-destructive text-destructive-foreground hover:opacity-90",
      },
      size: {
        sm: "h-9 rounded-md px-3 text-body-sm",
        md: "h-11 rounded-md px-4 text-body-sm",
        lg: "h-13 rounded-md px-6 text-body",
        icon: "h-10 w-10 rounded-md p-0",
      },
      block: {
        true: "w-full",
        false: "",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
      block: false,
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  loading?: boolean;
  loadingText?: string;
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    { className, variant, size, block, loading, loadingText, children, disabled, ...props },
    ref,
  ) => (
    <button
      ref={ref}
      className={cn(buttonVariants({ variant, size, block }), className)}
      disabled={disabled ?? loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
      {loading && loadingText ? loadingText : children}
    </button>
  ),
);
Button.displayName = "Button";

export { Button, buttonVariants };
