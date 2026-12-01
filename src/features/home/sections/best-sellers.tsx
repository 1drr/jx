import { getTranslations } from "next-intl/server";
import { ArrowRight } from "lucide-react";
import { Link } from "@/i18n/routing";
import { getBestSellers } from "@/features/home/queries";
import { ProductCard } from "@/features/catalog/components/product-card";
import { ProductCardSkeleton } from "@/features/catalog/components/product-card";
import { Skeleton } from "@/components/ui/skeleton";

/** Best Sellers — featured products in a responsive grid. */
export async function BestSellers() {
  const t = await getTranslations("home.bestSellers");
  const products = await getBestSellers();
  if (products.length === 0) return null;

  return (
    <section className="border-b" aria-labelledby="best-sellers-title">
      <div className="mx-auto w-full max-w-6xl px-4 py-8 md:py-12">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-overline uppercase text-accent-700">{t("eyebrow")}</p>
            <h2 id="best-sellers-title" className="mt-1 text-h3">
              {t("title")}
            </h2>
          </div>
          <Link
            href="/products?sort=featured"
            className="focus-flat hidden items-center gap-1 rounded-pill text-body-sm font-medium text-accent-700 outline-offset-2 hover:underline sm:inline-flex"
          >
            {t("viewAll")}
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
        <ul className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {products.slice(0, 8).map((p, i) => (
            <li key={p.id}>
              <ProductCard product={p} priority={i < 4} className="h-full" />
            </li>
          ))}
        </ul>
        <Link
          href="/products?sort=featured"
          className="focus-flat mt-4 inline-flex items-center gap-1 rounded-pill text-body-sm font-medium text-accent-700 outline-offset-2 hover:underline sm:hidden"
        >
          {t("viewAll")}
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}

export function BestSellersSkeleton() {
  return (
    <section className="border-b" aria-hidden="true">
      <div className="mx-auto w-full max-w-6xl px-4 py-8 md:py-12">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="mt-2 h-7 w-44" />
        <ul className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <li key={i}>
              <ProductCardSkeleton />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
