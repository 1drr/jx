import { Banknote } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Flat payment method badges (bKash, Nagad, Rocket, cash on delivery).
 * Inline SVG-free: typographic marks with brand-adjacent colors on 1px
 * bordered pills — recognizable, zero image weight.
 */
const BADGES = [
  { label: "bKash", fg: "#d12053", bg: "#ffe8ee" },
  { label: "Nagad", fg: "#f6921e", bg: "#fff3e2" },
  { label: "Rocket", fg: "#8c3494", bg: "#f7e9f9" },
  { label: "Upay", fg: "#00a99d", bg: "#e0f5f3" },
] as const;

export function PaymentIcons({ className }: { className?: string }) {
  return (
    <ul
      aria-label="Payment methods"
      className={cn("flex flex-wrap items-center gap-2", className)}
    >
      {BADGES.map((b) => (
        <li
          key={b.label}
          className="rounded-md border px-2.5 py-1 text-caption font-bold tracking-wide"
          style={{ color: b.fg, backgroundColor: b.bg, borderColor: `${b.fg}55` }}
        >
          {b.label}
        </li>
      ))}
      <li
        className="flex items-center gap-1.5 rounded-md border border-neutral-400 bg-neutral-100 px-2.5 py-1 text-caption font-bold text-neutral-700"
      >
        <Banknote className="size-4" aria-hidden="true" />
        <span>Cash on Delivery</span>
      </li>
    </ul>
  );
}
