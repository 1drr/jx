import { getTranslations, setRequestLocale } from "next-intl/server";
import { z } from "zod";
import { ChevronRight, SlidersHorizontal } from "lucide-react";
import { ProductCard } from "@/features/catalog/components/product-card";
import { LinkPagination } from "@/features/catalog/components/link-pagination";
import { EmptyState } from "@/components/ui/empty-state";
import { Chip } from "@/components/ui/chip";
import { MediaImage } from "@/components/media/media-image";
import { Link } from "@/i18n/routing";
import { getDb } from "@/lib/db";
import {
  getCategoryBySlug,
  getFilterFacets,
  listProducts,
  type ProductListSort,
} from "@/lib/db/repos/catalog";
import type { Gender } from "@/lib/db/schema";
import type { Locale } from "@/i18n/routing";
import { cn } from "@/lib/utils";

/**
 * Product listing (Shop) — retail layout: breadcrumb, category banner,
 * desktop filter sidebar (collapsible groups with live counts), active
 * filter chips, sort dropdown and a 2/4-column card grid. All filters are
 * search-param driven and validated with Zod; facets come from the catalog.
 */

const QuerySchema = z.object({
  category: z.string().max(80).optional(),
  brand: z.string().max(80).optional(),
  gender: z.enum(["men", "women", "kids", "unisex"]).optional(),
  size: z.string().max(6).optional(),
  sale: z.string().optional(),
  sort: z.enum(["newest", "price_asc", "price_desc", "featured"]).optional(),
  page: z.coerce.number().int().min(1).max(200).optional(),
});

type Filters = z.infer<typeof QuerySchema>;

function filterQueryString(filters: Filters, overrides: Partial<Filters>): string {
  const params = new URLSearchParams();
  const merged = { ...filters, ...overrides };
  if (merged.category) params.set("category", merged.category);
  if (merged.brand) params.set("brand", merged.brand);
  if (merged.gender) params.set("gender", merged.gender);
  if (merged.size) params.set("size", merged.size);
  if (merged.sale) params.set("sale", "1");
  if (merged.sort) params.set("sort", merged.sort);
  if (merged.page && merged.page > 1) params.set("page", String(merged.page));
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

const SORTS: (ProductListSort | undefined)[] = [
  "newest",
  "featured",
  "price_asc",
  "price_desc",
];

export default async function ProductsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: Locale }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("products");

  const raw = await searchParams;
  const parsed = QuerySchema.safeParse({
    category: typeof raw.category === "string" ? raw.category : undefined,
    brand: typeof raw.brand === "string" ? raw.brand : undefined,
    gender: typeof raw.gender === "string" ? raw.gender : undefined,
    size: typeof raw.size === "string" ? raw.size : undefined,
    sale: typeof raw.sale === "string" ? raw.sale : undefined,
    sort: typeof raw.sort === "string" ? raw.sort : undefined,
    page: typeof raw.page === "string" ? raw.page : undefined,
  });
  const filters: Filters = parsed.success ? parsed.data : {};

  const db = await getDb();
  const [{ items, total, page, pageSize }, facets, activeCategory] = await Promise.all([
    listProducts(db, {
      categorySlug: filters.category,
      brandSlug: filters.brand,
      gender: filters.gender as Gender | undefined,
      size: filters.size,
      onSaleOnly: filters.sale === "1",
      sort: (filters.sort as ProductListSort | undefined) ?? "newest",
      page: filters.page,
      pageSize: 12,
    }),
    getFilterFacets(db),
    filters.category ? getCategoryBySlug(db, filters.category) : Promise.resolve(null),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const sortValue = filters.sort ?? "newest";
  const sortLabel =
    sortValue === "featured" ? t("sortFeatured")
    : sortValue === "price_asc" ? t("sortPriceAsc")
    : sortValue === "price_desc" ? t("sortPriceDesc")
    : t("sortNewest");

  const activeChips = [
    filters.category ? { label: t("chipCategory", { value: filters.category }), clear: "category" } : null,
    filters.brand ? { label: t("chipBrand", { value: filters.brand }), clear: "brand" } : null,
    filters.gender ? { label: t("chipGender", { value: filters.gender }), clear: "gender" } : null,
    filters.size ? { label: t("chipSize", { value: filters.size }), clear: "size" } : null,
    filters.sale === "1" ? { label: t("chipSale"), clear: "sale" } : null,
  ].filter((c): c is { label: string; clear: string } => c !== null);

  const facetLink = (facet: string, value: string | undefined, current: string | undefined) =>
    // Clicking the active facet clears it; clicking a new one applies it.
    current === value
      ? `/products${filterQueryString(filters, { [facet]: undefined, page: 1 })}`
      : `/products${filterQueryString(filters, { [facet]: value, page: 1 })}`;

  const facetHeading = (label: string) => (
    <p className="text-caption font-semibold uppercase tracking-wide text-muted-c">
      {label}
    </p>
  );

  const facetLinkClass = (active: boolean) =>
    cn(
      "focus-visible:focus-flat-inset flex min-h-9 items-center justify-between gap-2 rounded-md px-2 py-1 text-body-sm outline-offset-2 transition-colors",
      active
        ? "bg-accent-100 font-semibold text-accent-800"
        : "text-text hover:bg-secondary",
    );

  /** Shared facet list — desktop sidebar and the mobile collapsible panel. */
  const filterPanel = (
    <div className="space-y-5">
      {/* Sale toggle */}
      <div>
        {facetHeading(t("facetSale"))}
        <Link
          href={facetLink("sale", "1", filters.sale)}
          className={cn(facetLinkClass(filters.sale === "1"), "mt-2")}
        >
          <span className="font-semibold text-accent-700">{t("facetSaleTag")}</span>
        </Link>
      </div>

      {/* Categories */}
      <div>
        {facetHeading(t("facetCategory"))}
        <ul className="mt-2 space-y-0.5">
          {facets.categories.map((c) => (
            <li key={c.slug}>
              <Link href={facetLink("category", c.slug, filters.category)} className={facetLinkClass(filters.category === c.slug)}>
                <span className="truncate">
                  <span lang={locale === "bn" ? "bn" : undefined}>
                    {locale === "bn" ? c.nameBn : c.nameEn}
                  </span>
                </span>
                <span className="text-caption text-muted-c tnum">{c.count}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>

      {/* Gender */}
      <div>
        {facetHeading(t("facetGender"))}
        <ul className="mt-2 space-y-0.5">
          {facets.genders.map((g) => (
            <li key={g.value}>
              <Link
                href={facetLink("gender", g.value, filters.gender)}
                className={facetLinkClass(filters.gender === g.value)}
              >
                <span>{t(`gender_${g.value}`)}</span>
                <span className="text-caption text-muted-c tnum">{g.count}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>

      {/* Brands */}
      <div>
        {facetHeading(t("facetBrand"))}
        <ul className="mt-2 space-y-0.5">
          {facets.brands.map((b) => (
            <li key={b.slug}>
              <Link href={facetLink("brand", b.slug, filters.brand)} className={facetLinkClass(filters.brand === b.slug)}>
                <span className="truncate">{b.name}</span>
                <span className="text-caption text-muted-c tnum">{b.count}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>

      {/* Sizes (in stock) */}
      <div>
        {facetHeading(t("facetSize"))}
        <ul className="mt-2 grid grid-cols-5 gap-1.5 lg:grid-cols-4">
          {facets.sizes.map((s) => (
            <li key={s.size}>
              <Link
                href={facetLink("size", s.size, filters.size)}
                aria-label={t("chipSize", { value: s.size })}
                className={cn(
                  "focus-visible:focus-flat-inset flex min-h-9 cursor-pointer items-center justify-center rounded-md border text-body-sm font-medium outline-offset-2 transition-colors tnum",
                  filters.size === s.size
                    ? "border-accent-600 bg-accent-600 text-primary-foreground"
                    : "border-border bg-surface-raised text-text hover:border-border-strong",
                )}
              >
                {s.size}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );

  return (
    <div className="container-x py-6 md:py-10">
      {/* Breadcrumb */}
      <nav aria-label={t("breadcrumb")} className="flex items-center gap-1 text-caption text-muted-c">
        <Link href="/" className="focus-visible:focus-flat-inset rounded-sm outline-offset-2 hover:text-text">
          {t("breadcrumbHome")}
        </Link>
        <ChevronRight className="size-3" aria-hidden="true" />
        <span className="text-text">{activeCategory ? t("breadcrumbShop") : t("title")}</span>
        {activeCategory && (
          <>
            <ChevronRight className="size-3" aria-hidden="true" />
            <span className="font-medium text-text">
              <span lang={locale === "bn" ? "bn" : undefined}>
                {locale === "bn" ? activeCategory.nameBn : activeCategory.nameEn}
              </span>
            </span>
          </>
        )}
      </nav>

      {/* Category banner */}
      {activeCategory && (
        <div className="relative mt-4 overflow-hidden rounded-card border">
          <div className="absolute inset-0 bg-surface-muted" aria-hidden="true" />
          {activeCategory.image && (
            <MediaImage
              src={`/api/media/${activeCategory.image}`}
              alt=""
              priority
              className="absolute inset-0 h-full w-full opacity-90"
            />
          )}
          <div className="relative flex h-28 flex-col justify-center bg-surface-raised/80 px-6 md:h-36 md:px-10">
            <h1 className="text-h3 md:text-h2">
              <span lang={locale === "bn" ? "bn" : undefined}>
                {locale === "bn" ? activeCategory.nameBn : activeCategory.nameEn}
              </span>
            </h1>
            <p className="mt-1 text-body-sm text-muted-c tnum">
              {t("resultCount", { count: total })}
            </p>
          </div>
        </div>
      )}

      {/* Title + sort row (no category banner case) */}
      <div className={cn("flex flex-wrap items-end justify-between gap-3", activeCategory ? "mt-6" : "mt-4")}>
        <div>
          {!activeCategory && (
            <>
              <h1 className="text-h2">{t("title")}</h1>
              <p className="mt-1 text-body-sm text-muted-c tnum">
                {t("resultCount", { count: total })}
              </p>
            </>
          )}
        </div>

        {/* Mobile: sort dropdown · Desktop: chips */}
        <details className="relative md:hidden">
          <summary className="focus-visible:focus-flat-inset flex min-h-10 cursor-pointer list-none items-center gap-2 rounded-md border border-border bg-surface-raised px-4 text-body-sm font-medium outline-offset-2 [&::-webkit-details-marker]:hidden">
            <SlidersHorizontal className="size-4 text-muted-c" aria-hidden="true" />
            {t("sortLabel")}: {sortLabel}
          </summary>
          <ul className="absolute right-0 z-10 mt-1 w-56 rounded-card border bg-surface-raised p-1.5">
            {SORTS.map((value) => (
              <li key={value ?? "newest"}>
                <Link
                  href={`/products${filterQueryString(filters, { sort: value, page: 1 })}`}
                  className={cn(
                    "focus-visible:focus-flat-inset flex min-h-10 items-center rounded-md px-3 text-body-sm outline-offset-2 transition-colors",
                    sortValue === value ? "bg-accent-100 font-semibold text-accent-800" : "hover:bg-secondary",
                  )}
                >
                  {value === "featured" ? t("sortFeatured")
                    : value === "price_asc" ? t("sortPriceAsc")
                    : value === "price_desc" ? t("sortPriceDesc")
                    : t("sortNewest")}
                </Link>
              </li>
            ))}
          </ul>
        </details>
        <nav aria-label={t("sortLabel")} className="hidden flex-wrap gap-2 md:flex">
          {SORTS.map((value) => (
            <Link
              key={value ?? "newest"}
              href={`/products${filterQueryString(filters, { sort: value, page: 1 })}`}
              className="focus-visible:focus-flat rounded-pill outline-offset-2"
            >
              <Chip selected={sortValue === value}>
                {value === "featured" ? t("sortFeatured")
                  : value === "price_asc" ? t("sortPriceAsc")
                  : value === "price_desc" ? t("sortPriceDesc")
                  : t("sortNewest")}
              </Chip>
            </Link>
          ))}
        </nav>
      </div>

      {/* Active filter chips */}
      {activeChips.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {activeChips.map((chip) => (
            <Link
              key={chip.clear}
              href={`/products${filterQueryString(filters, { [chip.clear]: undefined, page: 1 })}`}
              className="focus-visible:focus-flat rounded-pill outline-offset-2"
            >
              <Chip removable>{chip.label}</Chip>
            </Link>
          ))}
          <Link
            href="/products"
            className="focus-visible:focus-flat-inset rounded-sm text-caption font-medium text-muted-c outline-offset-2 hover:text-text"
          >
            {t("clearAll")}
          </Link>
        </div>
      )}

      {/* Mobile filter panel */}
      <details className="mt-4 rounded-card border px-4 py-3 lg:hidden">
        <summary className="focus-visible:focus-flat-inset flex cursor-pointer list-none items-center justify-between text-body-sm font-semibold outline-offset-2 [&::-webkit-details-marker]:hidden">
          {t("filterHeading")}
          <SlidersHorizontal className="size-4 text-muted-c" aria-hidden="true" />
        </summary>
        <div className="mt-4 border-t pt-4">{filterPanel}</div>
      </details>

      <div className="mt-6 grid gap-8 lg:grid-cols-[14rem_1fr]">
        {/* Desktop filter sidebar */}
        <aside className="hidden lg:block" aria-label={t("filterHeading")}>
          <div className="sticky top-32 max-h-[calc(100dvh-9rem)] overflow-y-auto pr-2">{filterPanel}</div>
        </aside>

        <div>
          {items.length === 0 ? (
            <EmptyState title={t("emptyTitle")} description={t("emptyBody")} />
          ) : (
            <ul className="grid grid-cols-2 gap-4 xl:grid-cols-4 lg:grid-cols-3">
              {items.map((p, i) => (
                <li key={p.id}>
                  <ProductCard product={p} priority={i < 4} className="h-full" />
                </li>
              ))}
            </ul>
          )}

          {totalPages > 1 && (
            <div className="mt-8">
              <LinkPagination
                page={page}
                pageCount={totalPages}
                buildHref={(p) => `/products${filterQueryString(filters, { page: p })}`}
                label={t("pagination")}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
