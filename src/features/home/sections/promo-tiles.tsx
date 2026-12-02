import { MediaImage } from "@/components/media/media-image";
import { Link } from "@/i18n/routing";
import { pick } from "./registry-types";
import { Skeleton } from "@/components/ui/skeleton";
import type { SectionComponentProps } from "./registry";

interface PromoTile {
	titleBn?: string;
	titleEn?: string;
	href?: string;
	imageKey?: string | null;
}

/**
 * Promo tile grid — 2–4 image tiles right under the hero (Men / Women /
 * Kids / Sale pattern). Flat text overlays on consistent 4:5 crops,
 * 2-up on mobile and 4-up on desktop. Fully Builder-config-driven.
 */
export function PromoTiles({ config, locale }: SectionComponentProps) {
	const c = config as { tiles?: PromoTile[] };
	const tiles = (c.tiles ?? []).slice(0, 4).filter((t) => t.imageKey || t.titleBn || t.titleEn);
	if (tiles.length === 0) return null;

	return (
		<section aria-label="promo tiles" className="border-b">
			<div className="container-x py-8 md:py-12">
				<ul
					className="grid grid-cols-2 gap-3 md:gap-4"
					style={{ gridTemplateColumns: undefined }}
				>
					{tiles.map((tile, i) => {
						const title = pick(locale, tile.titleBn, tile.titleEn);
						const href =
							tile.href && tile.href.startsWith("/") ? tile.href : "/products";
						return (
							<li key={i} className={tiles.length === 3 && i === 0 ? "row-span-2" : undefined}>
								<Link
									href={href}
									className="focus-visible:focus-flat-inset group relative block overflow-hidden rounded-card border outline-offset-2"
									aria-label={title}
								>
									<div className="relative aspect-[4/5] w-full bg-surface-muted sm:aspect-[16/10] lg:aspect-[4/5]">
										<MediaImage
											src={tile.imageKey ? `/api/media/${tile.imageKey}` : null}
											alt={title}
											sizes="(max-width: 768px) 50vw, 25vw"
											className="h-full w-full"
											imgClassName="transition-transform duration-300 group-hover:scale-[1.03]"
										/>
										{/* Flat overlay chip — tonal surface, 1px border, no shadow */}
										<span className="absolute bottom-3 left-3 rounded-md border border-border bg-surface-raised/95 px-3 py-1.5 text-body-sm font-semibold text-text">
											<span lang={locale === "bn" ? "bn" : undefined}>{title}</span>
										</span>
									</div>
								</Link>
							</li>
						);
					})}
				</ul>
			</div>
		</section>
	);
}

export function PromoTilesSkeleton() {
	return (
		<section className="border-b" aria-hidden="true">
			<div className="container-x py-8 md:py-12">
				<ul className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
					{[0, 1, 2, 3].map((i) => (
						<li key={i}>
							<Skeleton className="aspect-[4/5] w-full rounded-card" />
						</li>
					))}
				</ul>
			</div>
		</section>
	);
}
