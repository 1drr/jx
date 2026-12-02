import { getTranslations, setRequestLocale } from "next-intl/server";
import { SearchX } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { SearchBox } from "@/features/store/header/search-sheet";
import { ProductCard } from "@/features/catalog/components/product-card";
import { Chip } from "@/components/ui/chip";
import { Link } from "@/i18n/routing";
import { getDb } from "@/lib/db";
import { searchProducts } from "@/lib/db/repos/search";
import type { Locale } from "@/i18n/routing";

/**
 * Search results — FTS5 over Bangla+English names/descriptions/tags/brands.
 * The SearchBox renders inline here too (it degrades to the trigger button
 * + sheet on mobile), so results pages keep a search affordance on desktop.
 */

const SUGGESTIONS = ["স্নিকার্স", "sandals", "formal", "running", "kids"] as const;

export default async function SearchPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: Locale }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("search");

  const raw = await searchParams;
  const q = typeof raw.q === "string" ? raw.q.trim().slice(0, 120) : "";

  let hits: Awaited<ReturnType<typeof searchProducts>> = [];
  if (q) {
    const db = await getDb();
    hits = await searchProducts(db, q, { limit: 24 });
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 md:py-10">
      <h1 className="text-h2">
        {q ? t("resultsTitle", { query: q }) : t("title")}
      </h1>
      {q ? (
        <p className="mt-1 text-body-sm text-muted-c">
          {t("resultCount", { count: hits.length })}
        </p>
      ) : (
        <p className="mt-1 text-body-sm text-muted-c">{t("hint")}</p>
      )}

      <div className="mt-4 max-w-xl">
        <SearchBox />
      </div>

      {!q ? (
        <div className="mt-8">
          <p className="text-overline uppercase text-muted-c">{t("popular")}</p>
          <ul className="mt-3 flex flex-wrap gap-2">
            {SUGGESTIONS.map((term) => (
              <li key={term}>
                <Link href={`/search?q=${encodeURIComponent(term)}`} className="focus-visible:focus-flat rounded-pill outline-offset-2">
                  <Chip>{term}</Chip>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ) : hits.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            icon={SearchX}
            title={t("noResults")}
            description={t("noResultsBody")}
          />
        </div>
      ) : (
        <ul className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {hits.map((hit, i) => (
            <li key={hit.id}>
              <ProductCard
                product={{
                  id: hit.id,
                  slug: hit.slug,
                  nameBn: hit.nameBn,
                  nameEn: hit.nameEn,
                  gender: "unisex",
                  basePrice: hit.basePrice,
                  compareAtPrice: hit.compareAtPrice,
                  status: "active",
                  isFeatured: false,
                  brandName: null,
                  brandSlug: null,
                  categoryNameBn: null,
                  categoryNameEn: null,
                  categorySlug: null,
                  imageKey: hit.imageKey,
                  imageKey2: null,
                  colors: null,
                  createdAt: new Date(0),
                }}
                priority={i < 4}
                className="h-full"
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
