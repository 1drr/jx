"use client";

import { useRef } from "react";
import { useTranslations } from "next-intl";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { IconButton } from "@/components/ui/icon-button";
import { ProductCard } from "@/features/catalog/components/product-card";
import type { ProductCard as ProductCardData } from "@/features/home/queries";

/**
 * Horizontal snap carousel: free scroll on touch, arrow buttons on pointer
 * devices. Cards keep a uniform width; the row never wraps.
 */
export function NewArrivalsCarousel({ products }: { products: ProductCardData[] }) {
  const t = useTranslations("home.newArrivals");
  const trackRef = useRef<HTMLUListElement>(null);

  const scrollBy = (direction: 1 | -1) => {
    const track = trackRef.current;
    if (!track) return;
    const card = track.firstElementChild;
    const step = card ? card.clientWidth + 16 : 240;
    track.scrollBy({ left: direction * step, behavior: "smooth" });
  };

  return (
    <div className="relative mt-6">
      <div className="pointer-events-none absolute -top-12 right-0 hidden gap-2 sm:flex">
        <div className="pointer-events-auto">
          <IconButton icon={ChevronLeft} label={t("prev")} variant="outline" size="sm" onClick={() => scrollBy(-1)} />
        </div>
        <div className="pointer-events-auto">
          <IconButton icon={ChevronRight} label={t("next")} variant="outline" size="sm" onClick={() => scrollBy(1)} />
        </div>
      </div>
      <ul
        ref={trackRef}
        className="relative -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 sm:[scrollbar-width:thin]"
      >
        {products.map((p) => (
          <li key={p.id} className="w-44 shrink-0 snap-start sm:w-56">
            <ProductCard product={p} className="h-full" />
          </li>
        ))}
      </ul>
    </div>
  );
}
