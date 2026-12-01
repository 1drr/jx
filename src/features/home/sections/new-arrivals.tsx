import { getTranslations } from "next-intl/server";
import { ArrowRight } from "lucide-react";
import { Link } from "@/i18n/routing";
import { getNewArrivals } from "@/features/home/queries";
import { NewArrivalsCarousel } from "./new-arrivals-carousel";
import { ProductCardSkeleton } from "@/features/catalog/components/product-card";
import { Skeleton } from "@/components/ui/skeleton";

/** New Arrivals — snap carousel of the newest active products. */
export async function NewArrivals() {
  const t = await getTranslations("home.newArrivals");
  const products = await getNewArrivals();

  if (products.length === 0) return null;

  return (
    <section className="border-b" aria-labelledby="new-arrivals-title">
      <div className="mx-auto w-full max-w-6xl px-4 py-8 md:py-12">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-overline uppercase text-accent-700">{t("eyebrow")}</p>
            <h2 id="new-arrivals-title" className="mt-1 text-h3">
              {t("title")}
            </h2>
          </div>
          <Link
            href="/products?sort=newest"
            className="focus-flat hidden items-center gap-1 rounded-pill text-body-sm font-medium text-accent-700 outline-offset-2 hover:underline sm:inline-flex"
          >
            {t("viewAll")}
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
        <NewArrivalsCarousel products={products} />
        <Link
          href="/products?sort=newest"
          className="focus-flat mt-4 inline-flex items-center gap-1 rounded-pill text-body-sm font-medium text-accent-700 outline-offset-2 hover:underline sm:hidden"
        >
          {t("viewAll")}
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}

export function NewArrivalsSkeleton() {
  return (
    <section className="border-b" aria-hidden="true">
      <div className="mx-auto w-full max-w-6xl px-4 py-8 md:py-12">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="mt-2 h-7 w-48" />
        <ul className="mt-6 flex gap-4 overflow-hidden">
          {Array.from({ length: 4 }).map((_, i) => (
            <li key={i} className="w-44 shrink-0 sm:w-56">
              <ProductCardSkeleton />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
