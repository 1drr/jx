import { useTranslations } from "next-intl";
import { Price } from "@/components/ui/price";
import type { ProductCard } from "@/features/catalog/queries";
import { Link } from "@/i18n/routing";

export function ProductGrid({ products }: { products: ProductCard[] }) {
  const t = useTranslations("home");
  return (
    <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {products.map((p) => (
        <li
          key={p.id}
          className="rounded-card border p-6 transition-colors duration-200 hover:bg-muted/50"
        >
          <div
            className="flex h-40 items-center justify-center rounded-tile border bg-muted text-4xl"
            aria-hidden="true"
          >
            👟
          </div>
          <h2 className="mt-4 text-lg font-semibold">
            {p.nameBn}{" "}
            <span className="text-muted-foreground">/ {p.nameEn}</span>
          </h2>
          {p.brandName && (
            <p className="mt-1 text-caption text-muted-c">{p.brandName}</p>
          )}
          <div className="mt-2">
            <Price
              price={p.basePrice}
              originalPrice={p.compareAtPrice ?? undefined}
              showPercentOff
            />
          </div>
          <Link
            href={`/products/${p.slug}`}
            className="focus-visible:focus-flat mt-4 inline-flex min-h-11 items-center rounded-pill border px-6 font-medium hover:bg-muted"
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
    <ul
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
      aria-hidden="true"
    >
      {[0, 1, 2].map((i) => (
        <li key={i} className="rounded-card border p-6">
          <div className="h-40 animate-pulse rounded-tile bg-muted" />
          <div className="mt-4 h-5 w-3/4 animate-pulse rounded-sm bg-muted" />
          <div className="mt-2 h-7 w-24 animate-pulse rounded-sm bg-muted" />
          <div className="mt-6 h-11 w-full animate-pulse rounded-pill bg-muted" />
        </li>
      ))}
    </ul>
  );
}
