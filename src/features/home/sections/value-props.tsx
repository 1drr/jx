import { ArrowLeftRight, Banknote, LifeBuoy, ShieldCheck, Truck, type LucideIcon } from "lucide-react";
import { pick } from "./registry-types";
import { Skeleton } from "@/components/ui/skeleton";
import type { SectionComponentProps } from "./registry";

interface ValuePropItem {
	icon?: string;
	labelBn?: string; labelEn?: string;
	hintBn?: string; hintEn?: string;
}

/** Icon allow-list (code chrome) — content comes from the section config. */
const ICONS: Record<string, LucideIcon> = {
	cod: Banknote,
	exchange: ArrowLeftRight,
	truck: Truck,
	shield: ShieldCheck,
	support: LifeBuoy,
};

/** Value props — compact flat icon row, fully config-driven. */
export async function ValueProps({ config, locale }: SectionComponentProps) {
	const c = config as { items?: ValuePropItem[] };
	const items = (c.items ?? []).slice(0, 4).filter((i) => i.labelBn || i.labelEn);
	if (items.length === 0) return null;

	return (
		<section className="border-b" aria-label="value props">
			<ul className="container-x grid grid-cols-2 gap-x-6 gap-y-4 py-6 lg:grid-cols-4">
				{items.map(({ icon, labelBn, labelEn, hintBn, hintEn }, i) => {
					const Icon = (ICONS[icon ?? ""] ?? ICONS.truck) as LucideIcon;
					return (
						<li key={i} className="flex items-center gap-3">
							<span className="flex size-11 shrink-0 items-center justify-center rounded-full border border-border bg-surface-raised text-accent-700">
								<Icon className="size-5" aria-hidden="true" />
							</span>
							<span>
								<span className="block text-body-sm font-semibold">
									{pick(locale, labelBn, labelEn)}
								</span>
								{(hintBn || hintEn) && (
									<span className="block text-caption text-muted-c">
										{pick(locale, hintBn, hintEn)}
									</span>
								)}
							</span>
						</li>
					);
				})}
			</ul>
		</section>
	);
}

export function ValuePropsSkeleton() {
	return (
		<section className="border-b" aria-hidden="true">
			<ul className="container-x grid grid-cols-2 gap-x-6 gap-y-4 py-6 lg:grid-cols-4">
				{Array.from({ length: 4 }).map((_, i) => (
					<li key={i} className="flex items-center gap-3">
						<Skeleton className="size-11 rounded-full" />
						<Skeleton className="h-4 w-28" />
					</li>
				))}
			</ul>
		</section>
	);
}
