import { useTranslations } from "next-intl";
import type { ProductWithVariants } from "@/features/catalog/queries";
import { Link } from "@/i18n/routing";

export function ProductGrid({ products }: { products: ProductWithVariants[] }) {
  const t = useTranslations("home");
  return (
    <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {products.map((p) => (
        <li
          key={p.id}
          className="rounded-card border p-6 transition-colors duration-200 hover:bg-muted/50"
        >
          <div className="flex h-40 items-center justify-center rounded-tile border bg-muted text-4xl" aria-hidden="true">
            👟
          </div>
          <h2 className="mt-4 text-lg font-semibold">
            {p.nameBn} <span className="text-muted-foreground">/ {p.nameEn}</span>
          </h2>
          <p className="mt-1 text-2xl font-bold">
            {t("currency")}
            {p.basePriceTaka.toLocaleString("bn-BD")}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("variantCount", { count: p.variants.length })}
          </p>
          <Link
            href={`/products/${p.slug}`}
            className="focus-flat mt-4 inline-flex min-h-11 items-center rounded-pill border px-6 font-medium hover:bg-muted"
          >
            {t("viewProduct")}
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function ProductGridSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true" aria-label="Loading products">
      {[0, 1, 2].map((i) => (
        <div key={i} className="rounded-card border p-6">
          <div className="h-40 animate-pulse rounded-tile bg-muted" />
          <div className="mt-4 h-5 w-2/3 animate-pulse rounded-tile bg-muted" />
          <div className="mt-2 h-6 w-1/3 animate-pulse rounded-tile bg-muted" />
          <div className="mt-4 h-11 w-28 animate-pulse rounded-pill bg-muted" />
        </div>
      ))}
    </div>
  );
}
