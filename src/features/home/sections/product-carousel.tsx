import { getTranslations } from "next-intl/server";
import { ArrowRight } from "lucide-react";
import { Link } from "@/i18n/routing";
import { getSectionProducts } from "@/features/home/queries";
import { NewArrivalsCarousel } from "./new-arrivals-carousel";
import { CarouselTabs } from "./carousel-tabs";
import { pick } from "./registry-types";
import { ProductCard, ProductCardSkeleton } from "@/features/catalog/components/product-card";
import { Skeleton } from "@/components/ui/skeleton";
import type { SectionComponentProps } from "./registry";

/**
 * Product carousel / grid — one section component for all curated product
 * slices (newest, featured best sellers, on-sale, or a category), plus a
 * tabbed mode (`tabs` config: Men / Women / Kids style groups). Source,
 * layout and copy are section-config driven (Homepage Builder).
 */
export async function ProductCarousel({ config, locale }: SectionComponentProps) {
	const t = await getTranslations("home.newArrivals");
	const c = config as {
		eyebrowBn?: string; eyebrowEn?: string;
		titleBn?: string; titleEn?: string;
		source?: string; layout?: string; limit?: number;
		tabs?: { labelBn?: string; labelEn?: string; source?: string; limit?: number }[];
	};
	const source = c.source ?? "newest";
	const layout = c.layout === "grid" ? "grid" : "carousel";
	const limit = typeof c.limit === "number" ? c.limit : 8;

	const tabs = Array.isArray(c.tabs)
		? c.tabs.filter((tab) => tab && (tab.labelBn || tab.labelEn)).slice(0, 4)
		: [];

	const eyebrow = pick(locale, c.eyebrowBn, c.eyebrowEn) || t("eyebrow");
	const title = pick(locale, c.titleBn, c.titleEn) || t("title");

	const viewAllHrefFor = (src: string) =>
		src === "featured" ? "/products?sort=featured"
		: src === "sale" ? "/products?sale=1"
		: src.startsWith("gender:") ? `/products?gender=${src.slice(7)}`
		: src.startsWith("category:") ? `/products?category=${src.slice(9)}`
		: "/products?sort=newest";

	// Tabbed mode — every group is fetched server-side; switching is client state.
	if (tabs.length > 1) {
		const groups = await Promise.all(
			tabs.map(async (tab) => ({
				label: pick(locale, tab.labelBn, tab.labelEn),
				source: tab.source ?? source,
				limit: typeof tab.limit === "number" ? tab.limit : limit,
			})),
		);
		const productsPerTab = await Promise.all(
			groups.map(({ source: src, limit: l }) => getSectionProducts(src, l)),
		);
		let active = groups.map((g, i) => ({
			label: g.label,
			products: productsPerTab[i] ?? [],
			viewAllHref: viewAllHrefFor(g.source),
		}));
		if (active.every((g) => g.products.length === 0)) {
			// Config drift guard: every tab source came up empty (e.g. the
			// section was configured against categories that no longer exist) —
			// fall back to the base source instead of dropping the section.
			active = [
				{ label: "", products: await getSectionProducts(source, limit), viewAllHref: viewAllHrefFor(source) },
			];
		}
		if (active.every((g) => g.products.length === 0)) return null;
		return (
			<section className="border-b" aria-label={title}>
				<div className="container-x py-8 md:py-12">
					<div className="flex items-end justify-between gap-4">
						<div>
							<p className="text-overline uppercase text-accent-700">{eyebrow}</p>
							<h2 className="mt-1 text-h3">{title}</h2>
						</div>
						<Link
							href={viewAllHrefFor(groups[0]?.source ?? source)}
							className="focus-visible:focus-flat hidden items-center gap-1 rounded-pill text-body-sm font-medium text-accent-700 outline-offset-2 hover:underline sm:inline-flex"
						>
							{t("viewAll")}
							<ArrowRight className="size-4" aria-hidden="true" />
						</Link>
					</div>
					<CarouselTabs
						tabs={active.map((g) => ({ ...g, layout }))}
					/>
				</div>
			</section>
		);
	}

	const products = await getSectionProducts(source, limit);
	if (products.length === 0) return null;

	const href = viewAllHrefFor(source);

	return (
		<section className="border-b" aria-label={title}>
			<div className="mx-auto w-full max-w-7xl px-4 py-8 md:py-12">
				<div className="flex items-end justify-between gap-4">
					<div>
						<p className="text-overline uppercase text-accent-700">{eyebrow}</p>
						<h2 className="mt-1 text-h3">{title}</h2>
					</div>
					<Link
						href={href}
						className="focus-visible:focus-flat hidden items-center gap-1 rounded-pill text-body-sm font-medium text-accent-700 outline-offset-2 hover:underline sm:inline-flex"
					>
						{t("viewAll")}
						<ArrowRight className="size-4" aria-hidden="true" />
					</Link>
				</div>
				{layout === "carousel" ? (
					<NewArrivalsCarousel products={products} />
				) : (
					<ul className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
						{products.slice(0, limit).map((p, i) => (
							<li key={p.id}>
								<ProductCard product={p} priority={i < 4} className="h-full" />
							</li>
						))}
					</ul>
				)}
				<Link
					href={href}
					className="focus-visible:focus-flat mt-4 inline-flex items-center gap-1 rounded-pill text-body-sm font-medium text-accent-700 outline-offset-2 hover:underline sm:hidden"
				>
					{t("viewAll")}
					<ArrowRight className="size-4" aria-hidden="true" />
				</Link>
			</div>
		</section>
	);
}

export function ProductCarouselSkeleton() {
	return (
		<section className="border-b" aria-hidden="true">
			<div className="mx-auto w-full max-w-7xl px-4 py-8 md:py-12">
				<Skeleton className="h-3 w-24" />
				<Skeleton className="mt-2 h-7 w-48" />
				<ul className="mt-6 flex gap-4 overflow-hidden">
					{Array.from({ length: 4 }).map((_, i) => (
						<li key={i} className="w-44 shrink-0 sm:w-56">
							<ProductCardSkeleton />
						</li>
					))}
				</ul>
			</div>
		</section>
	);
}
