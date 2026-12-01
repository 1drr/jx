import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/routing";
import { getHomeBrands } from "@/features/home/queries";
import { Skeleton } from "@/components/ui/skeleton";

/** Brand strip — admin-managed brand marks (logo or typographic tile). */
export async function BrandStrip() {
  const t = await getTranslations("home.brands");
  const brands = await getHomeBrands();
  if (brands.length === 0) return null;

  return (
    <section className="border-b" aria-labelledby="brands-title">
      <div className="mx-auto w-full max-w-6xl px-4 py-8 md:py-10">
        <h2 id="brands-title" className="text-center text-overline uppercase text-muted-c">
          {t("title")}
        </h2>
        <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {brands.map((brand) => (
            <li
              key={brand.id}
              className="flex h-16 items-center justify-center rounded-tile border bg-surface-raised px-3 text-center"
            >
              <Link
                href={`/products?brand=${brand.slug}`}
                className="focus-flat-inset block w-full rounded-sm text-body-sm font-semibold tracking-wide text-text outline-offset-2 transition-colors hover:text-accent-700"
              >
                <span lang="bn">{brand.name}</span>
                <span className="sr-only">{brand.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function BrandStripSkeleton() {
  return (
    <section className="border-b" aria-hidden="true">
      <div className="mx-auto w-full max-w-6xl px-4 py-8 md:py-10">
        <Skeleton className="mx-auto h-3 w-24" />
        <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <li key={i}>
              <Skeleton className="h-16 w-full rounded-tile" />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
