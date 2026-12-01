import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getStoreSettings } from "@/features/store/data";
import { formatPaisaBn, formatPaisaEn } from "@/lib/db/money";
import type { Locale } from "@/i18n/routing";

/** Storefront policy pages — concise, shop-specific content (i18n-managed). */
const SLUGS = ["shipping", "returns", "privacy", "terms"] as const;
type PolicySlug = (typeof SLUGS)[number];

export default async function PolicyPage({
  params,
}: {
  params: Promise<{ locale: Locale; slug: string }>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  if (!SLUGS.includes(slug as PolicySlug)) notFound();

  const t = await getTranslations(`policies.${slug}`);
  const settings = await getStoreSettings();
  const money =
    locale === "bn"
      ? formatPaisaBn(settings.freeShippingThresholdPaisa ?? 300000)
      : formatPaisaEn(settings.freeShippingThresholdPaisa ?? 300000);

  const paragraphs = [1, 2, 3, 4]
    .map((i) => {
      const raw = t.raw(`p${i}`);
      return typeof raw === "string" ? raw.replace("{threshold}", money) : "";
    })
    .filter((p) => p.trim() !== "");

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10">
      <h1 className="text-h2">{t("title")}</h1>
      <div className="mt-6 space-y-5">
        {paragraphs.map((p, i) => (
          <p key={i} className="text-body leading-relaxed">
            {p}
          </p>
        ))}
      </div>
      <div className="mt-8 rounded-card border bg-surface-muted p-5 text-body-sm text-muted-c">
        {t("contact")}
      </div>
    </div>
  );
}
