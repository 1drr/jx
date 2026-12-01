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
			<ul className="mx-auto grid w-full max-w-6xl grid-cols-1 divide-y px-4 py-4 sm:grid-cols-3 sm:divide-x sm:divide-y-0 sm:py-6">
				{items.map(({ icon, labelBn, labelEn, hintBn, hintEn }, i) => {
					const Icon = (ICONS[icon ?? ""] ?? ICONS.truck) as LucideIcon;
					return (
						<li
							key={i}
							className="flex items-center gap-3 py-3 sm:flex-col sm:items-start sm:py-0 sm:px-6 sm:first:pl-0 sm:last:pr-0"
						>
							<span className="flex size-11 shrink-0 items-center justify-center rounded-full border border-border bg-surface-raised text-accent-700">
								<Icon className="size-5" aria-hidden="true" />
							</span>
							<span className="sm:mt-2">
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
			<ul className="mx-auto grid w-full max-w-6xl grid-cols-1 divide-y px-4 py-4 sm:grid-cols-3 sm:divide-x sm:divide-y-0 sm:py-6">
				{Array.from({ length: 3 }).map((_, i) => (
					<li key={i} className="flex items-center gap-3 py-3 sm:flex-col sm:items-start sm:py-0 sm:px-6">
						<Skeleton className="size-11 rounded-full" />
						<Skeleton className="h-4 w-28" />
					</li>
				))}
			</ul>
		</section>
	);
}
