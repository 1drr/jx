import { getTranslations } from "next-intl/server";
import { ArrowRight } from "lucide-react";
import { MediaImage } from "@/components/media/media-image";
import { Link } from "@/i18n/routing";
import { getHomeCategories } from "@/features/home/queries";
import { pick } from "./registry-types";
import { Skeleton } from "@/components/ui/skeleton";
import type { SectionComponentProps } from "./registry";

const FALLBACK_IMAGES: Record<string, string> = {
	men: "/categories/men.webp",
	women: "/categories/women.webp",
	kids: "/categories/kids.webp",
	sports: "/categories/sports.webp",
	formal: "/categories/formal.webp",
	sandals: "/categories/sandals.webp",
};

/**
 * Category tiles — snap row on mobile, 6-column grid on desktop. Title comes
 * from the section config; categories/images are admin-managed catalog data
 * (R2 key via /api/media, bundled demo fallback per slug, glyph last resort).
 */
export async function CategoryTiles({ config, locale }: SectionComponentProps) {
	const t = await getTranslations("home.categories");
	const c = config as { titleBn?: string; titleEn?: string };
	const groups = await getHomeCategories();

	const title = pick(locale, c.titleBn, c.titleEn) || t("title");

	return (
		<section className="border-b" aria-label={title}>
			<div className="mx-auto w-full max-w-7xl px-4 py-8 md:py-12">
				<div className="flex items-end justify-between gap-4">
					<h2 className="text-h3">{title}</h2>
					<Link
						href="/products"
						className="focus-visible:focus-flat hidden items-center gap-1 rounded-pill text-body-sm font-medium text-accent-700 outline-offset-2 hover:underline sm:inline-flex"
					>
						{t("viewAll")}
						<ArrowRight className="size-4" aria-hidden="true" />
					</Link>
				</div>

				{/* Mobile: snap row · Desktop: grid. `relative` keeps the scrolled
				    content out of the root scroller's overflow (Chromium quirk with
				    static-positioned scroll containers + negative margins). */}
				<ul className="relative mt-6 -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 sm:[scrollbar-width:thin] md:mx-0 md:grid md:grid-cols-6 md:overflow-visible md:px-0">
					{groups.map(({ category }) => {
						const namePrimary = locale === "bn" ? category.nameBn : category.nameEn;
						const nameSecondary = locale === "bn" ? category.nameEn : category.nameBn;
						const src = category.image
							? `/api/media/${category.image}`
							: FALLBACK_IMAGES[category.slug] ?? null;
						return (
							<li
								key={category.id}
								className="w-36 shrink-0 snap-start sm:w-40 md:w-auto"
							>
								<Link
									href={`/products?category=${category.slug}`}
									className="focus-visible:focus-flat-inset group block overflow-hidden rounded-card border outline-offset-2"
								>
									<MediaImage
										src={src}
										alt={category.nameEn}
										className="aspect-square w-full bg-surface-muted"
										imgClassName="transition-transform duration-300 group-hover:scale-[1.03]"
									/>
									<span className="block px-3 py-2.5 text-center text-body-sm font-semibold">
										<span lang={locale === "bn" ? "bn" : undefined}>{namePrimary}</span>
										<span className="sr-only">{nameSecondary}</span>
									</span>
								</Link>
							</li>
						);
					})}
				</ul>
				<Link
					href="/products"
					className="focus-visible:focus-flat mt-3 inline-flex items-center gap-1 rounded-pill text-body-sm font-medium text-accent-700 outline-offset-2 hover:underline sm:hidden"
				>
					{t("viewAll")}
					<ArrowRight className="size-4" aria-hidden="true" />
				</Link>
			</div>
		</section>
	);
}

export function CategoryTilesSkeleton() {
	return (
		<section className="border-b" aria-hidden="true">
			<div className="mx-auto w-full max-w-7xl px-4 py-8 md:py-12">
				<Skeleton className="h-7 w-40" />
				<ul className="mt-6 -mx-4 flex gap-3 overflow-hidden px-4 md:mx-0 md:grid md:grid-cols-6 md:px-0">
					{Array.from({ length: 6 }).map((_, i) => (
						<li key={i} className="w-36 shrink-0 sm:w-40 md:w-auto">
							<Skeleton className="aspect-square w-full rounded-card" />
							<Skeleton className="mx-auto mt-2 h-4 w-20" />
						</li>
					))}
				</ul>
			</div>
		</section>
	);
}
