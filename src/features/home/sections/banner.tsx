import { ArrowRight } from "lucide-react";
import { MediaImage } from "@/components/media/media-image";
import { Link } from "@/i18n/routing";
import { pick } from "./registry-types";
import { Skeleton } from "@/components/ui/skeleton";
import type { SectionComponentProps } from "./registry";

/**
 * Promo banner — flat tonal panel with optional image, copy and CTA,
 * fully config-driven (Homepage Builder).
 */
export function Banner({ config, locale }: SectionComponentProps) {
	const c = config as {
		titleBn?: string; titleEn?: string;
		bodyBn?: string; bodyEn?: string;
		ctaLabelBn?: string; ctaLabelEn?: string;
		href?: string; imageKey?: string | null; mobileImageKey?: string | null;
	};
	const title = pick(locale, c.titleBn, c.titleEn);
	if (!title && !c.imageKey) return null;
	const body = pick(locale, c.bodyBn, c.bodyEn);
	const cta = pick(locale, c.ctaLabelBn, c.ctaLabelEn);
	const href = c.href && c.href.startsWith("/") ? c.href : "/products";

	return (
		<section className="border-b" aria-label={title}>
			<div className="mx-auto w-full max-w-7xl px-4 py-8 md:py-12">
				<div className="grid items-center gap-6 overflow-hidden rounded-card border bg-surface-muted md:grid-cols-[1.3fr_1fr]">
					<div className="order-2 px-6 py-6 md:order-1 md:px-10 md:py-10">
						{title && <h2 className="text-h3 text-balance">{title}</h2>}
						{body && <p className="mt-3 max-w-md text-body text-muted-c">{body}</p>}
						{cta && (
							<Link
								href={href}
								className="focus-visible:focus-flat mt-5 inline-flex h-12 items-center gap-2 rounded-md border border-transparent bg-primary px-6 text-body font-medium text-primary-foreground outline-offset-2 transition-colors hover:bg-accent-700"
							>
								{cta}
								<ArrowRight className="size-4" aria-hidden="true" />
							</Link>
						)}
					</div>
					<div className="order-1 h-full md:order-2">
						{/* 16:7-ish desktop art with a dedicated 4:5 mobile crop */}
						<div className="h-full md:hidden">
							<MediaImage
								src={(c.mobileImageKey ?? c.imageKey) ? `/api/media/${c.mobileImageKey ?? c.imageKey}` : null}
								alt={title}
								className="aspect-[4/5] w-full"
							/>
						</div>
						<div className="hidden h-full md:block">
							<MediaImage
								src={c.imageKey ? `/api/media/${c.imageKey}` : null}
								alt={title}
								className="aspect-[3/1] w-full md:aspect-auto md:min-h-56"
							/>
						</div>
					</div>
				</div>
			</div>
		</section>
	);
}

export function BannerSkeleton() {
	return (
		<section className="border-b" aria-hidden="true">
			<div className="mx-auto w-full max-w-7xl px-4 py-8 md:py-12">
				<Skeleton className="aspect-[16/9] w-full rounded-card md:h-64" />
			</div>
		</section>
	);
}
