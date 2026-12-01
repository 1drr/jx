import { cn } from "@/lib/utils";

const neutralSteps = [
  ["50", "bg-neutral-50"],
  ["100", "bg-neutral-100"],
  ["200", "bg-neutral-200"],
  ["300", "bg-neutral-300"],
  ["400", "bg-neutral-400"],
  ["500", "bg-neutral-500"],
  ["600", "bg-neutral-600"],
  ["700", "bg-neutral-700"],
  ["800", "bg-neutral-800"],
  ["900", "bg-neutral-900"],
  ["950", "bg-neutral-950"],
] as const;

const accentSteps = [
  ["50", "bg-accent-50"],
  ["100", "bg-accent-100"],
  ["200", "bg-accent-200"],
  ["300", "bg-accent-300"],
  ["400", "bg-accent-400"],
  ["500", "bg-accent-500"],
  ["600", "bg-accent-600"],
  ["700", "bg-accent-700"],
  ["800", "bg-accent-800"],
  ["900", "bg-accent-900"],
] as const;

const semantic = [
  { label: "success", steps: [50, 100, 500, 600, 700] as const, cls: (n: number) => `bg-success-${n}` },
  { label: "warning", steps: [50, 100, 500, 600, 700] as const, cls: (n: number) => `bg-warning-${n}` },
  { label: "danger", steps: [50, 100, 300, 500, 600, 700] as const, cls: (n: number) => `bg-danger-${n}` },
  { label: "info", steps: [50, 100, 500, 600, 700] as const, cls: (n: number) => `bg-info-${n}` },
];

export function ColorTokens() {
  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-3">
        <h3 className="text-caption font-semibold tracking-widest text-muted-c uppercase">
          Neutral
        </h3>
        <div className="flex overflow-hidden rounded-md border border-border">
          {neutralSteps.map(([step, cls]) => (
            <div key={step} className="flex flex-1 flex-col items-center">
              <div className={cn("h-14 w-full border-r border-border last:border-r-0", cls)} />
              <span className="py-1.5 text-[10px] text-muted-c">{step}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-3">
        <h3 className="text-caption font-semibold tracking-widest text-muted-c uppercase">
          Accent (brand)
        </h3>
        <div className="flex overflow-hidden rounded-md border border-border">
          {accentSteps.map(([step, cls]) => (
            <div key={step} className="flex flex-1 flex-col items-center">
              <div className={cn("h-14 w-full border-r border-border last:border-r-0", cls)} />
              <span className="py-1.5 text-[10px] text-muted-c">{step}</span>
            </div>
          ))}
        </div>
      </div>
      {semantic.map((s) => (
        <div key={s.label} className="flex flex-col gap-3">
          <h3 className="text-caption font-semibold tracking-widest text-muted-c uppercase">
            {s.label}
          </h3>
          <div className="flex flex-wrap gap-2">
            {s.steps.map((n) => (
              <div key={n} className="flex flex-col items-center gap-1">
                <div className={cn("size-14 rounded-md border border-border", s.cls(n))} />
                <span className="text-[10px] text-muted-c">{n}</span>
              </div>
            ))}
          </div>
        </div>
      ))}
      <div className="flex flex-col gap-3">
        <h3 className="text-caption font-semibold tracking-widest text-muted-c uppercase">
          Surface / border / text
        </h3>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {[
            ["surface", "bg-surface"],
            ["surface-muted", "bg-surface-muted"],
            ["surface-raised", "bg-surface-raised"],
            ["surface-inset", "bg-surface-inset"],
          ].map(([name, cls]) => (
            <div key={name} className="flex flex-col items-center gap-1">
              <div className={cn("size-20 rounded-md border border-border-strong", cls)} />
              <span className="text-[10px] text-muted-c">{name}</span>
            </div>
          ))}
          <div className="flex flex-col items-center gap-1">
            <div className="size-20 rounded-md border border-border" style={{ background: "var(--color-border)" }} />
            <span className="text-[10px] text-muted-c">border</span>
          </div>
          <div className="flex flex-col items-center gap-1">
            <div className="size-20 rounded-md border border-border-strong" style={{ background: "var(--color-border-strong)" }} />
            <span className="text-[10px] text-muted-c">border-strong</span>
          </div>
        </div>
      </div>
    </div>
  );
}

const typeSamples = [
  ["display", "text-display", "জুতা ঘর — Juta Ghor"],
  ["h1", "text-h1", "Premium footwear"],
  ["h2", "text-h2", "প্রিমিয়াম ফুটওয়্যার"],
  ["h3", "text-h3", "Color and size variants"],
  ["h4", "text-h4", "রঙ ও সাইজ বাছাই"],
  ["body-lg", "text-body-lg", "Everyday cushioned running shoes for city miles."],
  ["body", "text-body", "প্রতিদিনের কুশনড রানিং জুতা, শহরের পথের জন্য।"],
  ["body-sm", "text-body-sm", "Cash on Delivery available nationwide."],
  ["caption", "text-caption", "ক্যাশ অন ডেলিভারি সারাদেশে উপলব্ধ।"],
  ["overline", "text-overline text-muted-c uppercase", "New collection"],
] as const;

export function TypeTokens() {
  return (
    <div className="flex flex-col divide-y divide-border">
      {typeSamples.map(([name, cls, sample]) => (
        <div key={name} className="grid grid-cols-1 gap-2 py-4 sm:grid-cols-[120px_1fr] sm:gap-6">
          <span className="text-caption font-medium text-muted-c">{name}</span>
          <p className={cn(cls, "text-text")}>{sample}</p>
        </div>
      ))}
    </div>
  );
}

export function ScaleTokens() {
  const spacing = [1, 2, 3, 4, 6, 8, 12, 16, 24];
  const radii: [string, string][] = [
    ["sm (0.375rem)", "rounded-sm"],
    ["md (0.625rem)", "rounded-md"],
    ["lg (0.875rem)", "rounded-lg"],
    ["full (pill)", "rounded-pill"],
  ];
  const z: [string, string][] = [
    ["base / raised", "0 / 10"],
    ["sticky / header", "100 / 200"],
    ["drawer / overlay", "300 / 400"],
    ["modal / popover", "500 / 600"],
    ["toast / tooltip", "700 / 800"],
  ];
  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-3">
        <h3 className="text-caption font-semibold tracking-widest text-muted-c uppercase">
          Spacing — 4px grid
        </h3>
        <div className="flex flex-col gap-2">
          {spacing.map((s) => (
            <div key={s} className="flex items-center gap-3">
              <span className="w-14 text-right text-caption tabular-nums text-muted-c">
                {s * 4}px
              </span>
              <div className="h-4 rounded-sm bg-accent-300" style={{ width: `${s * 4}px` }} />
            </div>
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-3">
        <h3 className="text-caption font-semibold tracking-widest text-muted-c uppercase">
          Radius
        </h3>
        <div className="flex flex-wrap gap-4">
          {radii.map(([name, cls]) => (
            <div key={name} className="flex flex-col items-center gap-2">
              <div className={cn("size-16 border border-border-strong bg-accent-200", cls)} />
              <span className="text-[10px] text-muted-c">{name}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-3">
        <h3 className="text-caption font-semibold tracking-widest text-muted-c uppercase">
          Z-index scale
        </h3>
        <table className="w-full max-w-md border-collapse text-body-sm">
          <tbody className="divide-y divide-border">
            {z.map(([name, value]) => (
              <tr key={name}>
                <td className="py-2 text-muted-c">{name}</td>
                <td className="py-2 text-right font-medium tabular-nums text-text">{value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
