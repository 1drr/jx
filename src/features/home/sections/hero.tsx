import { getTranslations } from "next-intl/server";
import { ArrowRight, Sparkles } from "lucide-react";
import { MediaImage } from "@/components/media/media-image";
import { Link } from "@/i18n/routing";
import { getStoreSettings } from "@/features/store/data";
import { pick } from "./registry-types";
import { HeroSlider, type HeroSlide } from "./hero-slider";
import { Skeleton } from "@/components/ui/skeleton";
import type { SectionComponentProps } from "./registry";

/**
 * Hero — full-width slider (Homepage Builder `slides` JSON; autoplay with
 * pause, swipe, dots, per-slide CTA and optional mobile crop) with a
 * single-slide fallback. Copy comes from the section config, falling back
 * to the settings overrides and i18n defaults; images are R2 media keys.
 */
export async function Hero({ config, locale }: SectionComponentProps) {
	const t = await getTranslations("home.hero");
	const settings = await getStoreSettings();
	const c = config as {
		eyebrowBn?: string; eyebrowEn?: string;
		titleBn?: string; titleEn?: string;
		subtitleBn?: string; subtitleEn?: string;
		imageKey?: string | null;
		slides?: HeroSlide[];
	};

	// Multi-slide mode — the Builder can pass any number of slides.
	const slides = Array.isArray(c.slides) ? c.slides.filter((s) => s && (s.titleBn || s.titleEn)) : [];

	const titleBn = c.titleBn || settings.heroTitleBn || t("title");
	const titleEn = c.titleEn || settings.heroTitleEn || t("title");
	const subtitleBn = c.subtitleBn || settings.heroSubtitleBn || t("subtitle");
	const subtitleEn = c.subtitleEn || settings.heroSubtitleEn || t("subtitle");
	const eyebrow = pick(locale, c.eyebrowBn, c.eyebrowEn) || t("eyebrow");
	const imageSrc = c.imageKey ? `/api/media/${c.imageKey}` : "/hero/hero-1200.webp";

	if (slides.length > 1) {
		return (
			<section className="border-b bg-surface-muted" aria-label={t("imageAlt")}>
				<div className="container-x section-y">
					<HeroSlider slides={slides} />
				</div>
			</section>
		);
	}

	return (
		<section className="border-b bg-surface-muted">
			<div className="container-x section-y grid items-center gap-6 md:grid-cols-2 md:gap-10">
				<div className="order-2 md:order-1">
					<p className="text-overline uppercase text-accent-700">
						<Sparkles className="mr-1 inline size-3.5" aria-hidden="true" />
						{eyebrow}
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
							className="focus-visible:focus-flat inline-flex h-12 items-center gap-2 rounded-md border border-transparent bg-primary px-6 text-body font-medium text-primary-foreground outline-offset-2 transition-colors duration-150 hover:bg-accent-700"
						>
							{t("shopNow")}
							<ArrowRight className="size-4" aria-hidden="true" />
						</Link>
						<Link
							href="/products?sort=newest"
							className="focus-visible:focus-flat inline-flex h-12 items-center gap-2 rounded-md border border-border-strong bg-surface-raised px-6 text-body font-medium text-text outline-offset-2 transition-colors duration-150 hover:border-accent-600 hover:text-accent-700"
						>
							{t("newArrivals")}
						</Link>
					</div>
				</div>

				<div className="order-1 md:order-2">
					<MediaImage
						src={imageSrc}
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
			<div className="container-x section-y grid items-center gap-6 md:grid-cols-2 md:gap-10">
				<div className="order-2 space-y-4 md:order-1">
					<Skeleton className="h-3 w-28" />
					<Skeleton className="h-12 w-4/5" />
					<Skeleton className="h-5 w-full max-w-lg" />
					<div className="flex gap-3 pt-2">
						<Skeleton className="h-12 w-36 rounded-md" />
						<Skeleton className="h-12 w-36 rounded-md" />
					</div>
				</div>
				<Skeleton className="order-1 aspect-[3/2] w-full rounded-card md:order-2" />
			</div>
		</section>
	);
}
