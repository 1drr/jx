import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/routing";
import { Chip } from "@/components/ui/chip";
import { pick } from "./registry-types";
import { Skeleton } from "@/components/ui/skeleton";
import type { SectionComponentProps } from "./registry";

/** Shop-by-size quick filters — config-driven size chips → size-filtered PLP. */
export async function ShopBySize({ config, locale }: SectionComponentProps) {
	const t = await getTranslations("home.shopBySize");
	const c = config as {
		titleBn?: string; titleEn?: string;
		subtitleBn?: string; subtitleEn?: string;
		sizes?: string[];
	};
	const sizes = (c.sizes ?? []).filter((s) => typeof s === "string" && s.trim() !== "").slice(0, 12);
	if (sizes.length === 0) return null;

	const title = pick(locale, c.titleBn, c.titleEn) || t("title");

	return (
		<section className="border-b" aria-label={title}>
			<div className="mx-auto w-full max-w-7xl px-4 py-8 md:py-10">
				<h2 className="text-h4">{title}</h2>
				<p className="mt-1 text-body-sm text-muted-c">
					{pick(locale, c.subtitleBn, c.subtitleEn) || t("subtitle")}
				</p>
				<ul className="mt-4 flex flex-wrap gap-2">
					{sizes.map((size) => (
						<li key={size}>
							<Link
								href={`/products?size=${size}`}
								className="focus-visible:focus-flat rounded-pill outline-offset-2"
							>
								<Chip className="h-10 px-5">{t("sizeLabel", { size })}</Chip>
							</Link>
						</li>
					))}
				</ul>
			</div>
		</section>
	);
}

export function ShopBySizeSkeleton() {
	return (
		<section className="border-b" aria-hidden="true">
			<div className="mx-auto w-full max-w-7xl px-4 py-8 md:py-10">
				<Skeleton className="h-6 w-40" />
				<ul className="mt-4 flex flex-wrap gap-2">
					{Array.from({ length: 8 }).map((_, i) => (
						<li key={i}>
							<Skeleton className="h-10 w-20 rounded-pill" />
						</li>
					))}
				</ul>
			</div>
		</section>
	);
}
