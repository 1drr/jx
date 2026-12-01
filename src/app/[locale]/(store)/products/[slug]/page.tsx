import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { getProductBySlug } from "@/features/catalog/product";
import type { Locale } from "@/i18n/routing";

export default async function ProductPage({
  params,
}: {
  params: Promise<{ locale: Locale; slug: string }>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("home");

  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const totalStock = product.variants.reduce((sum, v) => sum + v.stockQty, 0);

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10">
      <article>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          {product.nameBn} <span className="text-muted-foreground">/ {product.nameEn}</span>
        </h1>
        <p className="mt-4 max-w-2xl text-muted-foreground">
          {locale === "bn" ? product.descriptionBn : product.descriptionEn}
        </p>
        <p className="mt-4 text-3xl font-bold">
          {t("currency")}
          {product.basePriceTaka.toLocaleString("bn-BD")}
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          {t("inStockCount", { count: totalStock })}
        </p>

        <section className="mt-10">
          <h2 className="mb-4 text-lg font-semibold">
            <span lang="bn">ভ্যারিয়েন্ট (রঙ / সাইজ)</span>
          </h2>
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {product.variants.map((v) => (
              <li
                key={v.id}
                className="flex items-center justify-between rounded-tile border px-4 py-3"
              >
                <span className="font-medium">
                  {v.color} / {v.size}
                </span>
                <span
                  className={
                    v.stockQty > 0
                      ? "rounded-pill border px-3 py-1 text-sm"
                      : "rounded-pill border border-destructive/40 px-3 py-1 text-sm text-destructive"
                  }
                >
                  {v.stockQty > 0 ? t("inStock") : t("outOfStock")}
                </span>
              </li>
            ))}
          </ul>
        </section>
      </article>
    </div>
  );
}
