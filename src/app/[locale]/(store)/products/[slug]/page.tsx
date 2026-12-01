import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { Price } from "@/components/ui/price";
import { StockBadge } from "@/components/shoe/stock-badge";
import { getStoreProductBySlug } from "@/features/catalog/product";
import type { Locale } from "@/i18n/routing";

export default async function ProductPage({
  params,
}: {
  params: Promise<{ locale: Locale; slug: string }>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("home");

  const product = await getStoreProductBySlug(slug);
  if (!product) notFound();

  const { product: p, brand, category, options, images, variants } = product;
  const totalStock = variants.reduce((sum, v) => sum + v.stockQuantity, 0);
  const stockLevel =
    variants.length === 0 || totalStock === 0
      ? "out"
      : variants.some((v) => v.stockQuantity > 0 && v.stockQuantity <= v.lowStockThreshold)
        ? "low"
        : "in";

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10">
      <article>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          {p.nameBn}{" "}
          <span className="text-muted-foreground">/ {p.nameEn}</span>
        </h1>
        <p className="mt-2 text-caption text-muted-c">
          {[brand?.name, category?.nameBn, p.gender].filter(Boolean).join(" · ")}
        </p>
        <p className="mt-4 max-w-2xl text-body text-muted-c">
          {locale === "bn" ? p.descriptionBn : p.descriptionEn}
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-4">
          <Price
            price={p.basePrice}
            originalPrice={p.compareAtPrice ?? undefined}
            size="lg"
            showPercentOff
          />
          <StockBadge level={stockLevel} />
        </div>
        <p className="mt-2 text-sm text-muted-foreground">
          {t("inStockCount", { count: totalStock })}
        </p>

        <section className="mt-10">
          <h2 className="mb-4 text-lg font-semibold">
            <span lang="bn">রঙ ও সাইজ</span>
          </h2>
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {variants.map((v) => {
              const option = options.find((o) => o.id === v.colorId);
              return (
                <li
                  key={v.id}
                  className="flex items-center justify-between rounded-tile border px-4 py-3"
                >
                  <span className="flex items-center gap-2 font-medium">
                    <span
                      aria-hidden="true"
                      className="size-4 rounded-full border border-border-strong"
                      style={{ backgroundColor: option?.colorHex }}
                    />
                    {option?.colorName} / {v.size}
                    <span className="text-caption text-muted-c">{v.sku}</span>
                  </span>
                  <StockBadge
                    level={
                      v.stockQuantity <= 0
                        ? "out"
                        : v.stockQuantity <= v.lowStockThreshold
                          ? "low"
                          : "in"
                    }
                    remaining={v.stockQuantity}
                  />
                </li>
              );
            })}
          </ul>
        </section>

        <section className="mt-10">
          <h2 className="mb-4 text-lg font-semibold">
            <span lang="bn">ছবি</span>
          </h2>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {images.slice(0, 8).map((img) => (
              <li
                key={img.id}
                className="flex h-28 items-center justify-center rounded-tile border bg-muted px-2 text-center text-caption text-muted-c"
              >
                {img.r2Key}
              </li>
            ))}
          </ul>
        </section>
      </article>
    </div>
  );
}
