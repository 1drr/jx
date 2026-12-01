"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { forwardRef } from "react";
import { cn } from "@/lib/utils";

/**
 * Drawer/Sheet — mobile-first bottom sheet (slides up), side panel ≥ sm.
 * Flat: border-top on the handle, tonal overlay, no shadow.
 */
const Sheet = DialogPrimitive.Root;
const SheetTrigger = DialogPrimitive.Trigger;
const SheetClose = DialogPrimitive.Close;
const SheetPortal = DialogPrimitive.Portal;

const SheetOverlay = forwardRef<
  React.ComponentRef<typeof DialogPrimitive.Overlay>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Overlay>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Overlay
    ref={ref}
    className={cn("fixed inset-0 z-[var(--z-overlay)] bg-black/50", className)}
    {...props}
  />
));
SheetOverlay.displayName = "SheetOverlay";

const SheetContent = forwardRef<
  React.ComponentRef<typeof DialogPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content> & {
    side?: "bottom" | "right" | "left" | "adaptive";
  }
>(({ className, children, side = "bottom", ...props }, ref) => (
  <SheetPortal>
    <SheetOverlay />
    <DialogPrimitive.Content
      ref={ref}
      className={cn(
        "fixed z-[var(--z-drawer)] flex flex-col gap-4 border border-border bg-surface-raised outline-offset-2",
        side === "bottom" &&
          "inset-x-0 bottom-0 max-h-[85dvh] rounded-t-lg pb-[env(safe-area-inset-bottom)]",
        side === "right" &&
          "inset-y-0 right-0 h-full w-[min(24rem,90vw)] rounded-t-none border-l",
        side === "left" &&
          "inset-y-0 left-0 h-full w-[min(24rem,90vw)] rounded-t-none border-r",
        // Adaptive: bottom sheet by default (mobile), right drawer ≥ sm.
        // Radix animates from CSS custom props — reset them per breakpoint.
        side === "adaptive" &&
          "inset-x-0 bottom-0 max-h-[85dvh] rounded-t-lg pb-[env(safe-area-inset-bottom)] data-[state=open]:sm:inset-x-auto data-[state=closed]:sm:inset-x-auto sm:inset-y-0 sm:right-0 sm:h-full sm:max-h-none sm:w-[min(26rem,90vw)] sm:rounded-t-none sm:rounded-l-lg sm:border-l sm:pb-0",
        className,
      )}
      {...props}
    >
      {(side === "bottom" || side === "adaptive") && (
        <div
          aria-hidden="true"
          className={cn(
            "mx-auto mt-2 h-1 w-10 shrink-0 rounded-pill border border-border-strong bg-surface-muted",
            side === "adaptive" && "sm:hidden",
          )}
        />
      )}
      {children}
      <DialogPrimitive.Close
        aria-label="Close sheet"
        className="absolute top-3 right-3 flex size-8 cursor-pointer items-center justify-center rounded-md text-muted-c transition-colors duration-150 hover:bg-secondary hover:text-text outline-offset-2"
      >
        <X className="size-4" aria-hidden="true" />
      </DialogPrimitive.Close>
    </DialogPrimitive.Content>
  </SheetPortal>
));
SheetContent.displayName = "SheetContent";

const SheetHeader = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn("flex flex-col gap-1.5 px-6 pt-4 pb-2", className)} {...props} />
);

const SheetTitle = forwardRef<
  React.ComponentRef<typeof DialogPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Title
    ref={ref}
    className={cn("text-h4 text-text", className)}
    {...props}
  />
));
SheetTitle.displayName = "SheetTitle";

const SheetDescription = forwardRef<
  React.ComponentRef<typeof DialogPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Description
    ref={ref}
    className={cn("text-body-sm text-muted-c", className)}
    {...props}
  />
));
SheetDescription.displayName = "SheetDescription";

export {
  Sheet,
  SheetTrigger,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
};
