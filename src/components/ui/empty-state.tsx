import { PackageSearch } from "lucide-react";
import { cn } from "@/lib/utils";

export function EmptyState({
  icon: Icon = PackageSearch,
  title,
  description,
  action,
  className,
}: {
  icon?: React.ComponentType<{ className?: string }>;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-border-strong bg-surface px-6 py-12 text-center",
        className,
      )}
    >
      <span className="flex size-14 items-center justify-center rounded-full border border-border bg-surface-muted">
        <Icon className="size-7 text-muted-c" aria-hidden="true" />
      </span>
      <p className="text-h4 text-text">{title}</p>
      {description && (
        <p className="max-w-sm text-body-sm text-muted-c">{description}</p>
      )}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
