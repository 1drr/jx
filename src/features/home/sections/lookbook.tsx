import { Camera } from "lucide-react";
import { MediaImage } from "@/components/media/media-image";
import { getStoreSettings } from "@/features/store/data";
import { pick } from "./registry-types";
import { Skeleton } from "@/components/ui/skeleton";
import type { SectionComponentProps } from "./registry";

interface LookbookImage {
	key?: string | null;
	altBn?: string;
	altEn?: string;
}

/**
 * Lookbook — Instagram-style flat image tiles linking to the shop's social
 * gallery. Images come from the section config (R2 keys, uploaded in the
 * Homepage Builder); the social URL stays settings-driven.
 */
export async function Lookbook({ config, locale }: SectionComponentProps) {
	const settings = await getStoreSettings();
	const c = config as { titleBn?: string; titleEn?: string; images?: LookbookImage[] };
	const images = (c.images ?? []).filter((i) => i.key).slice(0, 8);
	if (images.length === 0) return null;

	const title = pick(locale, c.titleBn, c.titleEn) || "লুকবুক";

	return (
		<section className="border-b" aria-label={title}>
			<div className="mx-auto w-full max-w-7xl px-4 py-8 md:py-12">
				<div className="flex items-center justify-between gap-4">
					<h2 className="text-h3">{title}</h2>
					<a
						href={settings.instagramUrl}
						target="_blank"
						rel="noopener noreferrer"
						className="focus-visible:focus-flat inline-flex items-center gap-1.5 rounded-pill border border-border bg-surface-raised px-3 py-1.5 text-body-sm font-medium outline-offset-2 hover:border-accent-600 hover:text-accent-700"
					>
						<Camera className="size-4" aria-hidden="true" />
						Instagram
					</a>
				</div>
				<ul className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
					{images.map(({ key, altBn, altEn }, i) => (
						<li key={`${key}-${i}`} className="group overflow-hidden rounded-card border">
							<a
								href={settings.instagramUrl}
								target="_blank"
								rel="noopener noreferrer"
								className="focus-visible:focus-flat-inset block outline-offset-2"
								aria-label={pick(locale, altBn, altEn)}
							>
								<MediaImage
									src={`/api/media/${key}`}
									alt={pick(locale, altBn, altEn)}
									className="aspect-square w-full bg-surface-muted"
									imgClassName="transition-transform duration-300 group-hover:scale-[1.03]"
								/>
							</a>
						</li>
					))}
				</ul>
			</div>
		</section>
	);
}

export function LookbookSkeleton() {
	return (
		<section className="border-b" aria-hidden="true">
			<div className="mx-auto w-full max-w-7xl px-4 py-8 md:py-12">
				<Skeleton className="h-7 w-32" />
				<ul className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
					{Array.from({ length: 4 }).map((_, i) => (
						<li key={i}>
							<Skeleton className="aspect-square w-full rounded-card" />
						</li>
					))}
				</ul>
			</div>
		</section>
	);
}
