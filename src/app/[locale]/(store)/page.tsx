import { Suspense } from "react";
import { setRequestLocale } from "next-intl/server";
import { getHomeSections } from "@/features/home/queries";
import { getSectionEntry } from "@/features/home/sections/registry";
import { PreviewBanner } from "@/features/store/preview-banner";
import { isPreviewTokenValid } from "@/lib/security/preview";
import type { Locale } from "@/i18n/routing";

/**
 * Home — fully data-driven: the homepage_sections table (Homepage Builder)
 * supplies order, visibility, schedule and per-section config; the registry
 * maps each type to its component. Rendered dynamically with data memoized
 * in KV (5-min TTL, purged on every admin content write) so owner edits go
 * live within seconds — no rebuild, no redeploy. ?preview=<token> renders
 * draft configs (30-min signed preview grant).
 */
export const dynamic = "force-dynamic";

type SearchParams = Record<string, string | string[] | undefined>;

export default async function StoreHomePage({
	params,
	searchParams,
}: {
	params: Promise<{ locale: Locale }>;
	searchParams: Promise<SearchParams>;
}) {
	const { locale } = await params;
	setRequestLocale(locale);
	const sp = await searchParams;
	const previewToken = typeof sp.preview === "string" ? sp.preview : undefined;
	const previewing = await isPreviewTokenValid(previewToken);

	const sections = await getHomeSections(previewing);

	return (
		<div className="pb-6">
			{previewing && <PreviewBanner />}
			{sections.map((section, i) => {
				const entry = getSectionEntry(section.type);
				if (!entry) return null; // unknown type (e.g. older deploy) — skip
				const { Component, Skeleton } = entry;
				// Retail rhythm: alternate white / light-gray section grounds
				// (content separation without shadows).
				return (
					<div key={section.id} className={i % 2 === 1 ? "bg-surface" : undefined}>
						<Suspense fallback={<Skeleton />}>
							<Component config={section.config} locale={locale} />
						</Suspense>
					</div>
				);
			})}
		</div>
	);
}
