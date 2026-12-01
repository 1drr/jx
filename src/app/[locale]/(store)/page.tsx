import { getTranslations, setRequestLocale } from "next-intl/server";
import { listActiveProducts } from "@/features/catalog/queries";
import {
  ProductGrid,
  ProductGridSkeleton,
} from "@/features/catalog/components/product-grid";
import type { Locale } from "@/i18n/routing";

export default async function StoreHomePage({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("home");

  // Query first; rendering errors belong to the error boundary, not try/catch.
  let products: Awaited<ReturnType<typeof listActiveProducts>> | null = null;
  try {
    products = await listActiveProducts();
  } catch {
    products = null;
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10">
      <section className="border-b pb-10">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
          {t("title")}
        </h1>
        <p className="mt-4 max-w-xl text-lg text-muted-foreground">
          {t("subtitle")}
        </p>
      </section>
      <section className="mt-10">
        <h2 className="mb-6 text-lg font-semibold text-muted-foreground">
          {t("productsFromD1")}
        </h2>
        {products === null ? (
          <p className="rounded-card border border-destructive/40 p-6 text-destructive">
            {t("dbError")}
          </p>
        ) : products.length > 0 ? (
          <ProductGrid products={products} />
        ) : (
          <ProductGridSkeleton />
        )}
      </section>
    </div>
  );
}
