import { cn } from "@/lib/utils";

/** Numbered section wrapper with anchor + grid layout. */
export function Section({
  id,
  title,
  description,
  children,
  className,
}: {
  id: string;
  title: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      id={id}
      className={cn(
        "scroll-mt-24 border-t border-border pt-10 first:border-t-0 first:pt-0",
        className,
      )}
    >
      <div className="mb-8">
        <h2 className="text-h3 text-text">{title}</h2>
        {description && (
          <p className="mt-2 max-w-2xl text-body-sm text-muted-c">{description}</p>
        )}
      </div>
      {children}
    </section>
  );
}

/** Sub-group inside a section (e.g. "Primary", "Sizes"). */
export function SubGroup({
  title,
  children,
  className,
}: {
  title: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-4", className)}>
      <h3 className="text-caption font-semibold tracking-widest text-muted-c uppercase">
        {title}
      </h3>
      <div>{children}</div>
    </div>
  );
}

/** Card container for demo content inside sections. */
export function Demo({
  children,
  className,
  label,
}: {
  children: React.ReactNode;
  className?: string;
  label?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-4 rounded-lg border border-border bg-surface-raised p-6",
        className,
      )}
    >
      {label && (
        <span className="sr-only">{label}</span>
      )}
      {children}
    </div>
  );
}

/** Two-column label+example row (mobile: stacked). */
export function ExampleRow({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid grid-cols-1 gap-3 border-b border-border py-5 last:border-b-0 sm:grid-cols-[200px_1fr] sm:gap-6">
      <span className="text-body-sm font-medium text-muted-c">{label}</span>
      <div className="flex flex-wrap items-center gap-4">{children}</div>
    </div>
  );
}
