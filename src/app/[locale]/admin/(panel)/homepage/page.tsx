import { setRequestLocale } from "next-intl/server";
import { getDb } from "@/lib/db";
import { listAllSections } from "@/lib/db/repos/content";
import { SECTION_DEFS, type SectionType } from "@/features/home/sections/registry-types";
import { SectionBoard, type BoardSection } from "@/components/admin/section-board";
import { addHomepageSectionAction } from "@/lib/auth/content-actions";
import { getAdminSession } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";
import type { Locale } from "@/i18n/routing";

export const dynamic = "force-dynamic";

/**
 * Homepage Builder — every home section is a D1 row (homepage_sections):
 * drag-to-reorder, toggle, schedule, draft → publish, versions, preview.
 * The storefront renders whatever is published here within seconds.
 */
export default async function HomepageBuilderPage({
	params,
}: {
	params: Promise<{ locale: Locale }>;
}) {
	const { locale } = await params;
	const bn = locale === "bn";
	setRequestLocale(locale);

	const session = await getAdminSession();
	if (!session || !can(session, "content:read")) {
		return <p className="text-body text-destructive">{bn ? "অনুমতি নেই।" : "Forbidden."}</p>;
	}
	const canManage = can(session, "content:manage");
	const db = await getDb();
	const rows = await listAllSections(db);

	const board: BoardSection[] = rows.map((s) => {
		const def = SECTION_DEFS[s.type as SectionType];
		return {
			id: s.id,
			type: s.type,
			labelBn: def?.labelBn ?? s.type,
			labelEn: def?.labelEn ?? s.type,
			sort: s.sort,
			isVisible: s.isVisible,
			status: s.status,
			hasDraft: Boolean(s.draftConfigJson),
			scheduled: Boolean(s.scheduleStart || s.scheduleEnd),
		};
	});

	return (
		<div className="grid gap-6">
			<header>
				<h2 className="text-xl font-bold tracking-tight">
					{bn ? "হোমপেজ বিল্ডার" : "Homepage Builder"}
				</h2>
				<p className="mt-1 max-w-2xl text-body-sm text-muted-c">
					{bn
						? "হোমপেজের প্রতিটি সেকশন এখানে ডেটাবেজ থেকে আসে। খসড়া সেভ করুন, প্রিভিউ দেখুন, তারপর প্রকাশ করুন — প্রকাশের সাথে সাথেই স্টোরফ্রন্টে লাইভ হয়ে যাবে (কোনো রিবিল্ড/ডিপ্লয় লাগে না)।"
						: "Every home section is a database row. Save drafts, preview, then publish — changes go live on the storefront within seconds, no rebuild or deploy."}
				</p>
			</header>

			<SectionBoard sections={board} locale={locale} canManage={canManage} />

			{canManage && (
				<section className="rounded-card border bg-surface-raised p-5">
					<h3 className="text-h4">{bn ? "নতুন সেকশন যোগ করুন" : "Add a section"}</h3>
					<form action={addHomepageSectionAction} className="mt-4 flex flex-wrap items-end gap-3">
						<div className="grid gap-1">
							<label htmlFor="new-type" className="text-caption font-semibold text-muted-c">
								{bn ? "সেকশন টাইপ" : "Section type"}
							</label>
							<select
								id="new-type"
								name="type"
								className="min-h-11 rounded-md border bg-surface-raised px-3 text-body-sm outline-offset-2 focus:outline-2 focus:outline-accent-600"
							>
								{Object.values(SECTION_DEFS).map((def) => (
									<option key={def.type} value={def.type}>
										{(bn ? def.labelBn : def.labelEn) +
											" — " +
											(bn ? def.descriptionBn : def.descriptionEn)}
									</option>
								))}
							</select>
						</div>
						<button
							type="submit"
							className="focus-visible:focus-flat min-h-11 rounded-pill border border-transparent bg-primary px-5 text-sm font-medium text-primary-foreground outline-offset-2 hover:bg-accent-700"
						>
							{bn ? "যোগ করুন" : "Add"}
						</button>
					</form>
				</section>
			)}
		</div>
	);
}
