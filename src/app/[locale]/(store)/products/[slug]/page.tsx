import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { Link } from "@/i18n/routing";
import { getDb } from "@/lib/db";
import { getProductBySlug, getRelatedProducts, listProductReviews } from "@/lib/db/repos/catalog";
import { ProductCard } from "@/features/catalog/components/product-card";
import { ProductGallery } from "@/features/catalog/components/product-gallery";
import { ProductBuyBox } from "@/features/catalog/components/product-buy-box";
import { MobilePurchaseBar } from "@/features/catalog/components/mobile-purchase-bar";
import type { Locale } from "@/i18n/routing";

/**
 * Product page — retail layout: breadcrumb; desktop gallery left + sticky
 * buy box right (colors → sizes, quantity, Add to Cart / Buy Now, delivery
 * trust points); below: description/delivery tabs and related products.
 * Mobile: swipe gallery, inline buy box and a sticky bottom purchase bar.
 */
export default async function ProductPage({
  params,
}: {
  params: Promise<{ locale: Locale; slug: string }>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("pdp");

  const db = await getDb();
  const product = await getProductBySlug(db, slug);
  if (!product) notFound();

  const { product: p, brand, category, options, images } = product;
  const related = await getRelatedProducts(db, p.id, p.categoryId, 4);
  const bn = locale === "bn";

  // Gallery: uploaded images first; otherwise one generated scene per color
  // (the media route renders deterministic flat art for missing keys).
  const gallery = (
    images.length > 0
      ? images.map((img) => ({
          src: `/api/media/${img.r2Key}`,
          alt: `${bn ? p.nameBn : p.nameEn} — ${img.r2Key.split("/").slice(-1)[0]}`,
        }))
      : options.flatMap((o, i) =>
          i < 4
            ? [
                {
                  src: `/api/media/products/${p.slug}/${o.colorName.toLowerCase().replace(/\s+/g, "-")}-1.webp`,
                  alt: `${bn ? p.nameBn : p.nameEn} — ${o.colorName}`,
                },
                {
                  src: `/api/media/products/${p.slug}/${o.colorName.toLowerCase().replace(/\s+/g, "-")}-2.webp`,
                  alt: `${bn ? p.nameBn : p.nameEn} — ${o.colorName} (2)`,
                },
              ]
            : [],
        )
  ).slice(0, 8);

  const description = bn ? p.descriptionBn : p.descriptionEn;
  const namePrimary = bn ? p.nameBn : p.nameEn;
  const nameSecondary = bn ? p.nameEn : p.nameBn;

  const reviews = await listProductReviews(db, p.id);

  const tabs = [
    { id: "description", label: t("tabDescription"), body: description ?? "" },
    { id: "delivery", label: t("tabDelivery"), body: t("deliveryBody") },
    { id: "returns", label: t("tabReturns"), body: t("returnsBody") },
  ];

  return (
    <div className="container-x py-6 pb-32 md:py-10 lg:pb-10">
      {/* Breadcrumb */}
      <nav aria-label={t("breadcrumb")} className="flex flex-wrap items-center gap-1 text-caption text-muted-c">
        <Link href="/" className="focus-visible:focus-flat-inset rounded-sm outline-offset-2 hover:text-text">
          {t("breadcrumbHome")}
        </Link>
        <ChevronRight className="size-3" aria-hidden="true" />
        <Link href="/products" className="focus-visible:focus-flat-inset rounded-sm outline-offset-2 hover:text-text">
          {t("breadcrumbShop")}
        </Link>
        {category && (
          <>
            <ChevronRight className="size-3" aria-hidden="true" />
            <Link
              href={`/products?category=${category.slug}`}
              className="focus-visible:focus-flat-inset rounded-sm outline-offset-2 hover:text-text"
            >
              <span lang={bn ? "bn" : undefined}>{bn ? category.nameBn : category.nameEn}</span>
            </Link>
          </>
        )}
        <ChevronRight className="size-3" aria-hidden="true" />
        <span className="truncate font-medium text-text">{namePrimary}</span>
      </nav>

      {/* Gallery + buy box */}
      <div className="mt-5 grid gap-8 lg:grid-cols-[minmax(0,44rem)_minmax(0,1fr)] xl:gap-12">
        <div>
          <ProductGallery images={gallery} />
        </div>

        <div className="lg:sticky lg:top-32 lg:self-start">
          <p className="text-overline uppercase text-muted-c">{brand?.name ?? "—"}</p>
          <h1 className="mt-1.5 text-h2 font-bold tracking-tight text-balance">
            <span lang={bn ? "bn" : undefined}>{namePrimary}</span>
            <span className="mt-0.5 block text-body-lg font-normal text-muted-c">
              <span lang={bn ? undefined : "bn"}>{nameSecondary}</span>
            </span>
          </h1>
          <p className="mt-3 text-caption text-muted-c">
            {[category ? (bn ? category.nameBn : category.nameEn) : null, p.gender]
              .filter(Boolean)
              .join(" · ")}
          </p>

          <div className="mt-5">
            <ProductBuyBox
              product={{
                slug: p.slug,
                nameBn: p.nameBn,
                nameEn: p.nameEn,
                brandName: brand?.name ?? null,
                basePrice: p.basePrice,
                compareAtPrice: p.compareAtPrice,
                imageKey: gallery[0]?.src.startsWith("/api/media/")
                  ? gallery[0].src.replace("/api/media/", "")
                  : null,
              }}
            />
          </div>
        </div>
      </div>

      {/* Tabs: description / delivery / returns */}
      <section className="mt-12 border-t pt-8 md:mt-16">
        <details open className="group rounded-card border md:hidden">
          {tabs.map((tab) => (
            <details key={tab.id} className="group border-b last:border-b-0">
              <summary className="focus-visible:focus-flat-inset flex cursor-pointer list-none items-center justify-between px-4 py-3.5 text-body-sm font-semibold outline-offset-2 [&::-webkit-details-marker]:hidden">
                {tab.label}
                <ChevronRight className="size-4 rotate-90 text-muted-c transition-transform group-open:-rotate-90" aria-hidden="true" />
              </summary>
              <p className="px-4 pb-4 text-body leading-relaxed text-muted-c">
                <span lang={bn ? "bn" : undefined}>{tab.body}</span>
              </p>
            </details>
          ))}
        </details>
        <div className="hidden gap-8 md:grid md:grid-cols-3">
          {tabs.map((tab) => (
            <div key={tab.id}>
              <h2 className="text-h4">{tab.label}</h2>
              <p className="mt-3 text-body leading-relaxed text-muted-c">
                <span lang={bn ? "bn" : undefined}>{tab.body}</span>
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Customer reviews (seeded demo reviews included) */}
      <section className="mt-12 border-t pt-8 md:mt-16" aria-label={t("reviewsTitle")}>
        <div className="flex items-end justify-between gap-4">
          <h2 className="text-h3">{t("reviewsTitle")}</h2>
          {reviews.length > 0 && (
            <p className="text-caption text-muted-c tnum">
              {reviews.length} {t("reviewsFrom")} {reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length}/5
            </p>
          )}
        </div>
        {reviews.length === 0 ? (
          <p className="mt-4 text-body-sm text-muted-c">{t("reviewsEmpty")}</p>
        ) : (
          <ul className="mt-5 grid gap-4 md:grid-cols-2">
            {reviews.map((r) => (
              <li key={r.id} className="rounded-card border p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-body-sm font-semibold">
                    <span lang={bn ? "bn" : undefined}>{bn ? r.authorBn : r.authorEn}</span>
                    <span className="ml-2 font-normal text-caption text-muted-c">
                      {bn ? r.cityBn : r.cityEn}
                    </span>
                  </p>
                  <p className="tnum text-caption font-semibold" aria-label={`${r.rating}/5`}>
                    {r.rating}/5
                  </p>
                </div>
                <p className="mt-2 text-body-sm leading-relaxed text-muted-c">
                  <span lang={bn ? "bn" : undefined}>{bn ? r.textBn : r.textEn}</span>
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Related products */}
      {related.length > 0 && (
        <section className="mt-12 border-t pt-8 md:mt-16" aria-label={t("relatedTitle")}>
          <div className="flex items-end justify-between gap-4">
            <h2 className="text-h3">{t("relatedTitle")}</h2>
            <Link
              href="/products"
              className="focus-visible:focus-flat hidden items-center gap-1 rounded-pill text-body-sm font-medium text-accent-700 outline-offset-2 hover:underline sm:inline-flex"
            >
              {t("viewAll")}
            </Link>
          </div>
          <ul className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {related.map((rel) => (
              <li key={rel.id}>
                <ProductCard product={rel} className="h-full" />
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Sticky mobile purchase bar */}
      <MobilePurchaseBar
        slug={p.slug}
        nameBn={p.nameBn}
        nameEn={p.nameEn}
        price={p.basePrice}
        compareAtPrice={p.compareAtPrice}
      />
    </div>
  );
}
