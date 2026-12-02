"use client";

import { useState } from "react";
import { useLocale } from "next-intl";
import { Link } from "@/i18n/routing";
import { cn } from "@/lib/utils";
import { NewArrivalsCarousel } from "./new-arrivals-carousel";
import { ProductCard } from "@/features/catalog/components/product-card";
import type { ProductCard as ProductCardData } from "@/lib/db/repos/catalog";

export interface CarouselTab {
  label: string;
  products: ProductCardData[];
  layout: "carousel" | "grid";
  viewAllHref: string;
}

/**
 * Tabbed product groups (Men / Women / Kids…) — all groups are
 * server-rendered upfront; switching a tab is pure client state, so the
 * section stays fast and streaming-friendly. Grid tabs keep identical
 * card heights; carousel tabs reuse the snap-track with arrows.
 */
export function CarouselTabs({ tabs }: { tabs: CarouselTab[] }) {
  const locale = useLocale();
  const [active, setActive] = useState(0);
  const current = tabs[active] ?? tabs[0];

  if (!current) return null;

  return (
    <div>
      <div role="tablist" aria-label="collections" className="mt-4 flex flex-wrap gap-2">
        {tabs.map((tab, i) => (
          <button
            key={`${tab.label}-${i}`}
            type="button"
            role="tab"
            id={`home-tab-${i}`}
            aria-selected={i === active}
            aria-controls={`home-panel-${i}`}
            onClick={() => setActive(i)}
            className={cn(
              "focus-visible:focus-flat min-h-10 cursor-pointer rounded-pill border px-4 text-body-sm font-medium outline-offset-2 transition-colors duration-150",
              i === active
                ? "border-accent-600 bg-accent-600 text-primary-foreground hover:bg-accent-700"
                : "border-border bg-surface-raised text-text hover:border-border-strong hover:bg-secondary",
            )}
          >
            <span lang={locale === "bn" ? "bn" : undefined}>{tab.label}</span>
          </button>
        ))}
      </div>

      <div
        role="tabpanel"
        id={`home-panel-${active}`}
        aria-labelledby={`home-tab-${active}`}
        className="mt-5"
      >
        {current.layout === "carousel" ? (
          <NewArrivalsCarousel products={current.products} />
        ) : (
          <ul className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {current.products.slice(0, 8).map((p, i) => (
              <li key={p.id}>
                <ProductCard product={p} priority={i < 4} className="h-full" />
              </li>
            ))}
          </ul>
        )}
        <Link
          href={current.viewAllHref}
          className="focus-visible:focus-flat mt-4 inline-flex items-center gap-1 rounded-pill text-body-sm font-medium text-accent-700 outline-offset-2 hover:underline sm:hidden"
        >
          View all
        </Link>
      </div>
    </div>
  );
}
