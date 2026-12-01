import { getTranslations } from "next-intl/server";
import { ArrowRight, Sparkles } from "lucide-react";
import { MediaImage } from "@/components/media/media-image";
import { Link } from "@/i18n/routing";
import { getStoreSettings } from "@/features/store/data";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Hero — large display typography, one strong image (responsive srcset via
 * pre-sized WebP variants), two CTAs. Copy is admin-editable through
 * `hero_title_*` / `hero_subtitle_*` settings with i18n defaults.
 */
export async function Hero() {
  const t = await getTranslations("home.hero");
  const settings = await getStoreSettings();

  const titleBn = settings.heroTitleBn || t("title");
  const titleEn = settings.heroTitleEn || t("title");
  const subtitleBn = settings.heroSubtitleBn || t("subtitle");
  const subtitleEn = settings.heroSubtitleEn || t("subtitle");

  return (
    <section className="border-b bg-surface-muted">
      <div className="mx-auto grid w-full max-w-6xl items-center gap-6 px-4 py-8 md:grid-cols-2 md:gap-10 md:py-16">
        <div className="order-2 md:order-1">
          <p className="text-overline uppercase text-accent-700">
            <Sparkles className="mr-1 inline size-3.5" aria-hidden="true" />
            {t("eyebrow")}
          </p>
          <h1 className="mt-3 text-display text-balance">
            <span lang="bn">{titleBn}</span>
            <span className="sr-only">{titleEn}</span>
          </h1>
          <p className="mt-4 max-w-lg text-body-lg text-muted-c">
            <span lang="bn">{subtitleBn}</span>
            <span className="sr-only">{subtitleEn}</span>
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/products"
              className="inline-flex h-13 items-center gap-2 rounded-md border border-transparent bg-primary px-6 text-body font-medium text-primary-foreground transition-colors duration-150 outline-offset-2 hover:bg-accent-700"
            >
              {t("shopNow")}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <Link
              href="/products?sort=newest"
              className="inline-flex h-13 items-center gap-2 rounded-md border border-border-strong bg-surface-raised px-6 text-body font-medium text-text transition-colors duration-150 outline-offset-2 hover:border-accent-600 hover:text-accent-700"
            >
              {t("newArrivals")}
            </Link>
          </div>
        </div>

        <div className="order-1 md:order-2">
          <MediaImage
            src="/hero/hero-1200.webp"
            srcSet="/hero/hero-480.webp 480w, /hero/hero-768.webp 768w, /hero/hero-1200.webp 1200w"
            sizes="(max-width: 768px) 100vw, 44vw"
            width={1200}
            height={800}
            priority
            alt={t("imageAlt")}
            className="aspect-[3/2] w-full rounded-card border"
          />
        </div>
      </div>
    </section>
  );
}

export function HeroSkeleton() {
  return (
    <section className="border-b bg-surface-muted" aria-hidden="true">
      <div className="mx-auto grid w-full max-w-6xl items-center gap-6 px-4 py-8 md:grid-cols-2 md:gap-10 md:py-16">
        <div className="order-2 space-y-4 md:order-1">
          <Skeleton className="h-3 w-28" />
          <Skeleton className="h-12 w-4/5" />
          <Skeleton className="h-5 w-full max-w-lg" />
          <div className="flex gap-3 pt-2">
            <Skeleton className="h-13 w-36 rounded-md" />
            <Skeleton className="h-13 w-36 rounded-md" />
          </div>
        </div>
        <Skeleton className="order-1 aspect-[3/2] w-full rounded-card md:order-2" />
      </div>
    </section>
  );
}
