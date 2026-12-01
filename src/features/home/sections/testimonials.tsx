import { getTranslations } from "next-intl/server";
import { Quote } from "lucide-react";
import { RatingStars } from "@/components/ui/rating-stars";
import { pick } from "./registry-types";
import { Skeleton } from "@/components/ui/skeleton";
import type { SectionComponentProps } from "./registry";

interface TestimonialItem {
	authorBn?: string; authorEn?: string;
	cityBn?: string; cityEn?: string;
	textBn?: string; textEn?: string;
	rating?: number;
}

/** Customer reviews — section-config driven testimonial cards. */
export async function Testimonials({ config, locale }: SectionComponentProps) {
	const c = config as { titleBn?: string; titleEn?: string; items?: TestimonialItem[] };
	const items = (c.items ?? []).slice(0, 6).filter((i) => i.textBn || i.textEn);
	if (items.length === 0) return null;

	const title = pick(locale, c.titleBn, c.titleEn) || "রিভিউ";

	return (
		<section className="border-b bg-surface-muted" aria-label={title}>
			<div className="mx-auto w-full max-w-6xl px-4 py-8 md:py-12">
				<h2 className="text-h3">{title}</h2>
				<ul className="mt-6 grid gap-4 md:grid-cols-3">
					{items.map((item, i) => {
						const rating = Math.min(5, Math.max(1, item.rating ?? 5));
						return (
							<li key={i} className="rounded-card border bg-surface-raised p-5">
								<Quote className="size-5 text-accent-500" aria-hidden="true" />
								<p className="mt-3 text-body-sm leading-relaxed">
									<span lang="bn">{pick(locale, item.textBn, item.textEn)}</span>
								</p>
								<div className="mt-4 flex items-center justify-between gap-2 border-t pt-3">
									<RatingStars
										value={rating}
										label={`${rating}/5`}
										size="sm"
									/>
									<p className="text-caption font-medium">
										{pick(locale, item.authorBn, item.authorEn)}
										{item.cityBn || item.cityEn ? (
											<span className="text-muted-c">
												{" · "}
												{pick(locale, item.cityBn, item.cityEn)}
											</span>
										) : null}
									</p>
								</div>
							</li>
						);
					})}
				</ul>
			</div>
		</section>
	);
}

export function TestimonialsSkeleton() {
	return (
		<section className="border-b bg-surface-muted" aria-hidden="true">
			<div className="mx-auto w-full max-w-6xl px-4 py-8 md:py-12">
				<Skeleton className="h-7 w-36" />
				<ul className="mt-6 grid gap-4 md:grid-cols-3">
					{Array.from({ length: 3 }).map((_, i) => (
						<li key={i}>
							<Skeleton className="h-40 w-full rounded-card" />
						</li>
					))}
				</ul>
			</div>
		</section>
	);
}
