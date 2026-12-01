import { Suspense } from "react";
import { setRequestLocale } from "next-intl/server";
import { Hero, HeroSkeleton } from "@/features/home/sections/hero";
import {
  CategoryTiles,
  CategoryTilesSkeleton,
} from "@/features/home/sections/category-tiles";
import {
  NewArrivals,
  NewArrivalsSkeleton,
} from "@/features/home/sections/new-arrivals";
import {
  BrandStrip,
  BrandStripSkeleton,
} from "@/features/home/sections/brand-strip";
import {
  BestSellers,
  BestSellersSkeleton,
} from "@/features/home/sections/best-sellers";
import { ValueProps } from "@/features/home/sections/value-props";
import { ShopBySize } from "@/features/home/sections/shop-by-size";
import { Testimonials } from "@/features/home/sections/testimonials";
import { Lookbook } from "@/features/home/sections/lookbook";
import type { Locale } from "@/i18n/routing";

/**
 * Home — rendered dynamically (the storefront shell reads D1-backed
 * settings/catalog on every segment) with all data memoized in KV
 * (src/lib/cache/kv-memo.ts, 5-min TTL): the first request computes and
 * caches, later requests serve memoized data instantly. Build-time
 * prerendering is disabled on purpose — the adapter's SSG fallback spawns
 * a miniflare per prerendered page and leaks it (OOM on small boxes).
 */
export const dynamic = "force-dynamic";

export default async function StoreHomePage({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <div className="pb-6">
      <Suspense fallback={<HeroSkeleton />}>
        <Hero />
      </Suspense>
      <Suspense fallback={<CategoryTilesSkeleton />}>
        <CategoryTiles />
      </Suspense>
      <Suspense fallback={<NewArrivalsSkeleton />}>
        <NewArrivals />
      </Suspense>
      <Suspense fallback={<BrandStripSkeleton />}>
        <BrandStrip />
      </Suspense>
      <Suspense fallback={<BestSellersSkeleton />}>
        <BestSellers />
      </Suspense>
      <ValueProps />
      <ShopBySize />
      <Testimonials />
      <Lookbook />
    </div>
  );
}
