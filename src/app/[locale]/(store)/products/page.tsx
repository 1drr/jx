import { getTranslations, setRequestLocale } from "next-intl/server";
import { z } from "zod";
import { ProductCard } from "@/features/catalog/components/product-card";
import { LinkPagination } from "@/features/catalog/components/link-pagination";
import { EmptyState } from "@/components/ui/empty-state";
import { Chip } from "@/components/ui/chip";
import { Link } from "@/i18n/routing";
import { getDb } from "@/lib/db";
import { listProducts, type ProductListSort } from "@/lib/db/repos/catalog";
import type { Gender } from "@/lib/db/schema";
import type { Locale } from "@/i18n/routing";

/**
 * Product listing (Shop) — category / brand / gender / size / sale filters,
 * sort and pagination, all driven by search params and validated with Zod.
 * Dynamic rendering: filter combinations are unbounded; results stay fresh
 * (stock-sensitive).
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
  const { items, total, page, pageSize } = await listProducts(db, {
    categorySlug: filters.category,
    brandSlug: filters.brand,
    gender: filters.gender as Gender | undefined,
    size: filters.size,
    onSaleOnly: filters.sale === "1",
    sort: (filters.sort as ProductListSort | undefined) ?? "newest",
    page: filters.page,
    pageSize: 12,
  });

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const activeChips = [
    filters.category ? { label: t("chipCategory", { value: filters.category }), clear: "category" } : null,
    filters.brand ? { label: t("chipBrand", { value: filters.brand }), clear: "brand" } : null,
    filters.gender ? { label: t("chipGender", { value: filters.gender }), clear: "gender" } : null,
    filters.size ? { label: t("chipSize", { value: filters.size }), clear: "size" } : null,
    filters.sale === "1" ? { label: t("chipSale"), clear: "sale" } : null,
  ].filter((c): c is { label: string; clear: string } => c !== null);

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 md:py-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-h2">{t("title")}</h1>
          <p className="mt-1 text-body-sm text-muted-c">
            {t("resultCount", { count: total })}
          </p>
        </div>
        <nav aria-label={t("sortLabel")} className="flex flex-wrap gap-2">
          {(
            [
              ["newest", t("sortNewest")],
              ["featured", t("sortFeatured")],
              ["price_asc", t("sortPriceAsc")],
              ["price_desc", t("sortPriceDesc")],
            ] as const
          ).map(([value, label]) => (
            <Link
              key={value}
              href={`/products${filterQueryString(filters, { sort: value, page: 1 })}`}
              className="focus-flat rounded-pill outline-offset-2"
            >
              <Chip selected={(filters.sort ?? "newest") === value}>{label}</Chip>
            </Link>
          ))}
        </nav>
      </div>

      {activeChips.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {activeChips.map((chip) => (
            <Link
              key={chip.clear}
              href={`/products${filterQueryString(filters, { [chip.clear]: undefined, page: 1 })}`}
              className="focus-flat rounded-pill outline-offset-2"
            >
              <Chip removable>{chip.label}</Chip>
            </Link>
          ))}
        </div>
      )}

      {items.length === 0 ? (
        <div className="mt-8">
          <EmptyState title={t("emptyTitle")} description={t("emptyBody")} />
        </div>
      ) : (
        <ul className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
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
  );
}
