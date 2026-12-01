"use client";

import { cva, type VariantProps } from "class-variance-authority";
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from "lucide-react";
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export type ToastVariant = "neutral" | "success" | "warning" | "danger" | "info";

export interface ToastItem {
  id: number;
  title: string;
  description?: string;
  variant: ToastVariant;
  duration?: number;
}

const toastVariants = cva(
  "pointer-events-auto flex w-full items-start gap-3 rounded-md border bg-surface-raised p-4",
  {
    variants: {
      variant: {
        neutral: "border-border",
        success: "border-success-600/50",
        warning: "border-warning-600/50",
        danger: "border-danger-600/50",
        info: "border-info-600/50",
      },
    },
    defaultVariants: { variant: "neutral" },
  },
);

const iconByVariant: Record<
  ToastVariant,
  React.ComponentType<{ className?: string }>
> = {
  neutral: Info,
  success: CheckCircle2,
  warning: AlertTriangle,
  danger: XCircle,
  info: Info,
};

const iconColor: Record<ToastVariant, string> = {
  neutral: "text-info-600",
  success: "text-success-600",
  warning: "text-warning-600",
  danger: "text-danger-600",
  info: "text-info-600",
};

interface ToastContextValue {
  toast: (t: Omit<ToastItem, "id">) => void;
  dismiss: (id: number) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextId = useRef(1);

  const dismiss = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback(
    (t: Omit<ToastItem, "id">) => {
      const id = nextId.current++;
      setToasts((prev) => [...prev, { ...t, id }]);
      const duration = t.duration ?? 5000;
      if (duration > 0) {
        setTimeout(() => dismiss(id), duration);
      }
    },
    [dismiss],
  );

  const value = useMemo(() => ({ toast, dismiss }), [toast, dismiss]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      {/* Toast viewport — fixed bottom-center on mobile, bottom-right ≥ sm */}
      <ol
        aria-live="polite"
        aria-label="Notifications"
        className="pointer-events-none fixed inset-x-4 bottom-4 z-[var(--z-toast)] flex flex-col gap-2 sm:inset-x-auto sm:right-4 sm:w-96"
      >
        {toasts.map((t) => {
          const Icon = iconByVariant[t.variant];
          return (
            <li key={t.id} className={cn(toastVariants({ variant: t.variant }))}>
              <Icon className={cn("mt-0.5 size-5 shrink-0", iconColor[t.variant])} aria-hidden="true" />
              <div className="flex-1">
                <p className="text-body-sm font-semibold text-text">{t.title}</p>
                {t.description && (
                  <p className="mt-0.5 text-caption text-muted-c">{t.description}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismiss(t.id)}
                aria-label="Dismiss notification"
                className="ml-2 flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-sm text-muted-c transition-colors duration-150 hover:bg-secondary hover:text-text outline-offset-2"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </li>
          );
        })}
      </ol>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within ToastProvider");
  return ctx;
}

/** Declarative single toast (design-system showcase). */
export function Toast({
  variant = "neutral",
  title,
  description,
  onDismiss,
  className,
}: VariantProps<typeof toastVariants> & {
  title: string;
  description?: string;
  onDismiss?: () => void;
  className?: string;
}) {
  const Icon = iconByVariant[variant ?? "neutral"];
  return (
    <div className={cn(toastVariants({ variant }), "pointer-events-auto", className)} role="status">
      <Icon
        className={cn("mt-0.5 size-5 shrink-0", iconColor[variant ?? "neutral"])}
        aria-hidden="true"
      />
      <div className="flex-1">
        <p className="text-body-sm font-semibold text-text">{title}</p>
        {description && (
          <p className="mt-0.5 text-caption text-muted-c">{description}</p>
        )}
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="ml-2 flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-sm text-muted-c transition-colors duration-150 hover:bg-secondary hover:text-text outline-offset-2"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
