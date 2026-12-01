/**
 * Content repository — homepage sections, static pages, navigation items and
 * version snapshots (zero-deploy content platform). Storefront reads use the
 * *published* fields; the admin edits *draft* fields and publishes explicitly
 * (publish = snapshot old published config → apply draft → flip status).
 */
import { and, asc, desc, eq, inArray } from "drizzle-orm";
import type { Db } from "@/lib/db";
import {
	contentPages,
	contentVersions,
	homepageSections,
	navItems,
	type ContentPage,
	type HomepageSection,
	type NavItem,
} from "@/lib/db/schema";

/* ─────────────────────── homepage sections ─────────────────────── */

/** Visible, published, currently-scheduled sections in display order. */
export async function listStorefrontSections(
	db: Db,
	now: Date,
): Promise<HomepageSection[]> {
	const rows = await db
		.select()
		.from(homepageSections)
		.where(eq(homepageSections.status, "published"))
		.orderBy(asc(homepageSections.sort))
		.all();
	return rows.filter(
		(s) =>
			s.isVisible &&
			(s.scheduleStart === null || s.scheduleStart <= now) &&
			(s.scheduleEnd === null || s.scheduleEnd > now),
	);
}

/** Every section row for the builder (drafts included). */
export async function listAllSections(db: Db): Promise<HomepageSection[]> {
	return db
		.select()
		.from(homepageSections)
		.orderBy(asc(homepageSections.sort))
		.all();
}

export async function getSection(
	db: Db,
	sectionId: string,
): Promise<HomepageSection | undefined> {
	return db
		.select()
		.from(homepageSections)
		.where(eq(homepageSections.id, sectionId))
		.get();
}

async function snapshotSection(
	db: Db,
	section: HomepageSection,
	actorId: string | null,
) {
	await db
		.insert(contentVersions)
		.values({
			entity: "home_section",
			entityId: section.id,
			snapshotJson: JSON.stringify({
				type: section.type,
				config: JSON.parse(section.configJson) as unknown,
			}),
			createdBy: actorId,
		})
		.run();
	// Keep the newest 20 snapshots per section.
	const keep = await db
		.select({ id: contentVersions.id })
		.from(contentVersions)
		.where(
			and(
				eq(contentVersions.entity, "home_section"),
				eq(contentVersions.entityId, section.id),
			),
		)
		.orderBy(desc(contentVersions.createdAt))
		.all();
	const stale = keep.slice(20).map((r) => r.id);
	if (stale.length > 0) {
		await db
			.delete(contentVersions)
			.where(inArray(contentVersions.id, stale))
			.run();
	}
}

export async function createSection(
	db: Db,
	input: { type: string; config: unknown; seedKey?: string; actorId?: string },
): Promise<HomepageSection> {
	const config = JSON.stringify(input.config ?? {});
	const row = {
		type: input.type,
		// New sections start published-empty: the builder adds them visible at
		// the end, with the type's default config — an admin previews/publishes
		// by editing the draft. Start as draft so nothing half-configured is live.
		status: "draft" as const,
		configJson: config,
		draftConfigJson: null,
		seedKey: input.seedKey ?? null,
		updatedBy: input.actorId ?? null,
	};
	const rows = await db
		.insert(homepageSections)
		.values({ ...row, sort: 9999 })
		.returning()
		.all();
	const inserted = rows[0];
	if (!inserted) throw new Error("insert_failed");
	return inserted;
}

/** Stage a draft (does not touch the published config). */
export async function saveSectionDraft(
	db: Db,
	sectionId: string,
	config: unknown,
	actorId: string | null,
): Promise<void> {
	await db
		.update(homepageSections)
		.set({
			draftConfigJson: JSON.stringify(config),
			updatedBy: actorId,
			updatedAt: new Date(),
		})
		.where(eq(homepageSections.id, sectionId))
		.run();
}

/** Publish: snapshot → apply draft (or keep config if none) → clear draft. */
export async function publishSection(
	db: Db,
	sectionId: string,
	actorId: string | null,
): Promise<HomepageSection | undefined> {
	const current = await getSection(db, sectionId);
	if (!current) return undefined;
	if (current.configJson !== "{}") await snapshotSection(db, current, actorId);
	const nextConfig = current.draftConfigJson ?? current.configJson;
	await db
		.update(homepageSections)
		.set({
			configJson: nextConfig,
			draftConfigJson: null,
			status: "published",
			updatedBy: actorId,
			updatedAt: new Date(),
		})
		.where(eq(homepageSections.id, sectionId))
		.run();
	return getSection(db, sectionId);
}

export async function discardSectionDraft(
	db: Db,
	sectionId: string,
): Promise<void> {
	await db
		.update(homepageSections)
		.set({ draftConfigJson: null, updatedAt: new Date() })
		.where(eq(homepageSections.id, sectionId))
		.run();
}

export async function deleteSection(db: Db, sectionId: string): Promise<void> {
	await db
		.delete(contentVersions)
		.where(
			and(
				eq(contentVersions.entity, "home_section"),
				eq(contentVersions.entityId, sectionId),
			),
		)
		.run();
	await db
		.delete(homepageSections)
		.where(eq(homepageSections.id, sectionId))
		.run();
}

export async function setSectionVisibility(
	db: Db,
	sectionId: string,
	visible: boolean,
	actorId: string | null,
): Promise<void> {
	await db
		.update(homepageSections)
		.set({ isVisible: visible, updatedBy: actorId, updatedAt: new Date() })
		.where(eq(homepageSections.id, sectionId))
		.run();
}

/** Persist the display order (ids in order). */
export async function reorderSections(
	db: Db,
	ids: string[],
	actorId: string | null,
): Promise<void> {
	for (const [i, sectionId] of ids.entries()) {
		await db
			.update(homepageSections)
			.set({ sort: i, updatedBy: actorId, updatedAt: new Date() })
			.where(eq(homepageSections.id, sectionId))
			.run();
	}
}

export async function scheduleSection(
	db: Db,
	sectionId: string,
	start: Date | null,
	end: Date | null,
	actorId: string | null,
): Promise<void> {
	await db
		.update(homepageSections)
		.set({ scheduleStart: start, scheduleEnd: end, updatedBy: actorId, updatedAt: new Date() })
		.where(eq(homepageSections.id, sectionId))
		.run();
}

export async function listSectionVersions(
	db: Db,
	sectionId: string,
	limit = 20,
) {
	return db
		.select()
		.from(contentVersions)
		.where(
			and(
				eq(contentVersions.entity, "home_section"),
				eq(contentVersions.entityId, sectionId),
			),
		)
		.orderBy(desc(contentVersions.createdAt))
		.limit(limit)
		.all();
}

/** Restore a published config from a snapshot (snapshots current first). */
export async function restoreSectionVersion(
	db: Db,
	sectionId: string,
	versionId: string,
	actorId: string | null,
): Promise<void> {
	const version = await db
		.select()
		.from(contentVersions)
		.where(eq(contentVersions.id, versionId))
		.get();
	if (!version || version.entity !== "home_section" || version.entityId !== sectionId) {
		return;
	}
	const current = await getSection(db, sectionId);
	if (current) await snapshotSection(db, current, actorId);
	await db
		.update(homepageSections)
		.set({
			configJson: version.snapshotJson,
			draftConfigJson: null,
			status: "published",
			updatedBy: actorId,
			updatedAt: new Date(),
		})
		.where(eq(homepageSections.id, sectionId))
		.run();
}

/* ─────────────────────────── static pages ─────────────────────────── */

export interface PageDraft {
	titleBn: string;
	titleEn: string;
	bodyHtmlBn: string;
	bodyHtmlEn: string;
	seoTitleBn?: string;
	seoTitleEn?: string;
	seoDescriptionBn?: string;
	seoDescriptionEn?: string;
}

export async function listPages(db: Db): Promise<ContentPage[]> {
	return db.select().from(contentPages).orderBy(asc(contentPages.slug)).all();
}

export async function getPage(db: Db, pageId: string): Promise<ContentPage | undefined> {
	return db.select().from(contentPages).where(eq(contentPages.id, pageId)).get();
}

export async function getPageBySlug(
	db: Db,
	slug: string,
): Promise<ContentPage | undefined> {
	return db.select().from(contentPages).where(eq(contentPages.slug, slug)).get();
}

export async function createPage(
	db: Db,
	input: PageDraft & { slug: string; actorId?: string },
): Promise<ContentPage> {
	const rows = await db
		.insert(contentPages)
		.values({
			slug: input.slug,
			status: "draft",
			titleBn: input.titleBn,
			titleEn: input.titleEn,
			bodyHtmlBn: input.bodyHtmlBn,
			bodyHtmlEn: input.bodyHtmlEn,
			seoTitleBn: input.seoTitleBn ?? null,
			seoTitleEn: input.seoTitleEn ?? null,
			seoDescriptionBn: input.seoDescriptionBn ?? null,
			seoDescriptionEn: input.seoDescriptionEn ?? null,
			updatedBy: input.actorId ?? null,
		})
		.returning()
		.all();
	const inserted = rows[0];
	if (!inserted) throw new Error("insert_failed");
	return inserted;
}

async function snapshotPage(db: Db, page: ContentPage, actorId: string | null) {
	await db
		.insert(contentVersions)
		.values({
			entity: "page",
			entityId: page.id,
			snapshotJson: JSON.stringify({
				slug: page.slug,
				titleBn: page.titleBn,
				titleEn: page.titleEn,
				bodyHtmlBn: page.bodyHtmlBn,
				bodyHtmlEn: page.bodyHtmlEn,
			}),
			createdBy: actorId,
		})
		.run();
}

export async function savePageDraft(
	db: Db,
	pageId: string,
	draft: PageDraft,
	actorId: string | null,
): Promise<void> {
	await db
		.update(contentPages)
		.set({ draftJson: JSON.stringify(draft), updatedBy: actorId, updatedAt: new Date() })
		.where(eq(contentPages.id, pageId))
		.run();
}

export async function publishPage(
	db: Db,
	pageId: string,
	actorId: string | null,
): Promise<ContentPage | undefined> {
	const current = await getPage(db, pageId);
	if (!current) return undefined;
	const draft = current.draftJson
		? (JSON.parse(current.draftJson) as PageDraft)
		: null;
	await snapshotPage(db, current, actorId);
	await db
		.update(contentPages)
		.set({
			titleBn: draft?.titleBn ?? current.titleBn,
			titleEn: draft?.titleEn ?? current.titleEn,
			bodyHtmlBn: draft?.bodyHtmlBn ?? current.bodyHtmlBn,
			bodyHtmlEn: draft?.bodyHtmlEn ?? current.bodyHtmlEn,
			seoTitleBn: draft?.seoTitleBn ?? current.seoTitleBn,
			seoTitleEn: draft?.seoTitleEn ?? current.seoTitleEn,
			seoDescriptionBn: draft?.seoDescriptionBn ?? current.seoDescriptionBn,
			seoDescriptionEn: draft?.seoDescriptionEn ?? current.seoDescriptionEn,
			draftJson: null,
			status: "published",
			publishedAt: new Date(),
			updatedBy: actorId,
			updatedAt: new Date(),
		})
		.where(eq(contentPages.id, pageId))
		.run();
	return getPage(db, pageId);
}

export async function discardPageDraft(db: Db, pageId: string): Promise<void> {
	await db
		.update(contentPages)
		.set({ draftJson: null, updatedAt: new Date() })
		.where(eq(contentPages.id, pageId))
		.run();
}

export async function deletePage(db: Db, pageId: string): Promise<void> {
	await db
		.delete(contentVersions)
		.where(
			and(
				eq(contentVersions.entity, "page"),
				eq(contentVersions.entityId, pageId),
			),
		)
		.run();
	await db.delete(contentPages).where(eq(contentPages.id, pageId)).run();
}

export async function listPageVersions(db: Db, pageId: string, limit = 20) {
	return db
		.select()
		.from(contentVersions)
		.where(
			and(eq(contentVersions.entity, "page"), eq(contentVersions.entityId, pageId)),
		)
		.orderBy(desc(contentVersions.createdAt))
		.limit(limit)
		.all();
}

export async function restorePageVersion(
	db: Db,
	pageId: string,
	versionId: string,
	actorId: string | null,
): Promise<void> {
	const version = await db
		.select()
		.from(contentVersions)
		.where(eq(contentVersions.id, versionId))
		.get();
	if (!version || version.entity !== "page" || version.entityId !== pageId) return;
	const current = await getPage(db, pageId);
	if (current) await snapshotPage(db, current, actorId);
	const snap = JSON.parse(version.snapshotJson) as Partial<PageDraft> & {
		slug?: string;
	};
	await db
		.update(contentPages)
		.set({
			titleBn: snap.titleBn ?? current?.titleBn ?? "",
			titleEn: snap.titleEn ?? current?.titleEn ?? "",
			bodyHtmlBn: snap.bodyHtmlBn ?? current?.bodyHtmlBn ?? "",
			bodyHtmlEn: snap.bodyHtmlEn ?? current?.bodyHtmlEn ?? "",
			draftJson: null,
			status: "published",
			updatedBy: actorId,
			updatedAt: new Date(),
		})
		.where(eq(contentPages.id, pageId))
		.run();
}

/* ────────────────────────── navigation items ────────────────────────── */

export async function listNavItems(
	db: Db,
	location?: "header" | "footer",
): Promise<NavItem[]> {
	const base = db.select().from(navItems);
	const rows = location
		? await base.where(eq(navItems.location, location)).orderBy(asc(navItems.sort)).all()
		: await base.orderBy(asc(navItems.location), asc(navItems.sort)).all();
	return rows;
}

export async function createNavItem(
	db: Db,
	input: Omit<NavItem, "id" | "updatedAt" | "seedKey"> & { seedKey?: string },
): Promise<NavItem> {
	const rows = await db
		.insert(navItems)
		.values({ ...input, seedKey: input.seedKey ?? null, updatedAt: new Date() })
		.returning()
		.all();
	const inserted = rows[0];
	if (!inserted) throw new Error("insert_failed");
	return inserted;
}

export async function updateNavItem(
	db: Db,
	itemId: string,
	input: Partial<Pick<NavItem, "labelBn" | "labelEn" | "href" | "isVisible" | "sort">>,
): Promise<void> {
	await db
		.update(navItems)
		.set({ ...input, updatedAt: new Date() })
		.where(eq(navItems.id, itemId))
		.run();
}

export async function deleteNavItem(db: Db, itemId: string): Promise<void> {
	await db.delete(navItems).where(eq(navItems.id, itemId)).run();
}

export async function reorderNavItems(
	db: Db,
	location: "header" | "footer",
	ids: string[],
): Promise<void> {
	for (const [i, itemId] of ids.entries()) {
		await db
			.update(navItems)
			.set({ sort: i, updatedAt: new Date() })
			.where(and(eq(navItems.id, itemId), eq(navItems.location, location)))
			.run();
	}
}
