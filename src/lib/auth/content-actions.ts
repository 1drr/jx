"use server";

/**
 * Content platform server actions — homepage builder, pages, navigation,
 * store settings, theme, products (price), and cache purge. Every action:
 * session + can() check → validate/sanitize → DB write → audit log →
 * revalidateContent(tags) so the storefront reflects the change within
 * seconds, with no rebuild or deploy.
 */
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { asc, eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { products, homepageSections, contentPages } from "@/lib/db/schema";
import { getAdminSession } from "@/lib/auth/session";
import { can, type Permission } from "@/lib/auth/permissions";
import { writeAuditLog } from "@/lib/db/repos/admin";
import { setSetting } from "@/lib/db/repos/settings";
import { revalidateContent, TAGS } from "@/lib/cache/revalidate";
import {
	createNavItem,
	createPage,
	createSection,
	deleteNavItem,
	deletePage,
	deleteSection,
	discardPageDraft,
	discardSectionDraft,
	getPage,
	getPageBySlug,
	listNavItems,
	publishPage,
	publishSection,
	reorderNavItems,
	reorderSections,
	restorePageVersion,
	restoreSectionVersion,
	scheduleSection,
	savePageDraft,
	saveSectionDraft,
	setSectionVisibility,
	updateNavItem,
	type PageDraft,
} from "@/lib/db/repos/content";
import { sanitizeHtml } from "@/lib/security/sanitize";
import { createPreviewToken } from "@/lib/security/preview";
import {
	FONT_ALLOWLIST,
	RADIUS_ALLOWLIST,
	validateAccent,
} from "@/lib/theme/theme";
import {
	normalizeSectionConfig,
	SECTION_DEFS,
	type SectionType,
} from "@/features/home/sections/registry-types";

export interface ActionState {
	error?: string;
	ok?: boolean;
	message?: string;
}

async function require(perm: Permission) {
	const session = await getAdminSession();
	if (!session || !can(session, perm)) throw new Error("forbidden");
	return session;
}

function fail(error: string): ActionState {
	return { error };
}

function slugify(value: string): string {
	return value
		.toLowerCase()
		.replace(/[^\p{L}\p{N}]+/gu, "-")
		.replace(/^-+|-+$/g, "")
		.slice(0, 80);
}

/* ───────────────────── homepage builder ───────────────────── */

/** Parse the per-type field set (bn/en pairs + single fields incl. JSON). */
function parseSectionFields(
	type: SectionType,
	formData: FormData,
): Record<string, unknown> | string {
	const def = SECTION_DEFS[type];
	const out: Record<string, unknown> = {};
	for (const field of def.fields) {
		if (field.single) {
			const raw = formData.get(field.name);
			const value = typeof raw === "string" ? raw.trim() : "";
			if (field.type === "json") {
				if (value === "") continue;
				try {
					out[field.name] = JSON.parse(value);
				} catch {
					return `${field.labelEn} (${field.labelBn}): invalid JSON`;
				}
			} else if (field.type === "number") {
				if (value === "") continue;
				const n = Number(value);
				if (!Number.isFinite(n)) return `${field.labelEn}: not a number`;
				out[field.name] = n;
			} else if (value !== "") {
				out[field.name] = value;
			}
		} else {
			const bn = formData.get(`${field.name}Bn`);
			const en = formData.get(`${field.name}En`);
			if (typeof bn === "string" && bn.trim() !== "") out[`${field.name}Bn`] = bn.trim();
			if (typeof en === "string" && en.trim() !== "") out[`${field.name}En`] = en.trim();
		}
	}
	return out;
}

export async function saveHomepageSectionAction(
	_prev: ActionState,
	formData: FormData,
): Promise<ActionState> {
	try {
		const session = await require("content:manage");
		const id = String(formData.get("id") ?? "");
		const type = String(formData.get("type") ?? "") as SectionType;
		if (!SECTION_DEFS[type]) return fail("unknown_section_type");
		const parsed = parseSectionFields(type, formData);
		if (typeof parsed === "string") return fail(parsed);
		const config = normalizeSectionConfig(type, parsed);
		if (type === "rich_text") {
			config.bodyHtmlBn = sanitizeHtml(String(config.bodyHtmlBn ?? ""));
			config.bodyHtmlEn = sanitizeHtml(String(config.bodyHtmlEn ?? ""));
		}
		const db = await getDb();
		await saveSectionDraft(db, id, config, session.uid);
		const startRaw = String(formData.get("scheduleStart") ?? "");
		const endRaw = String(formData.get("scheduleEnd") ?? "");
		await scheduleSection(
			db,
			id,
			startRaw ? new Date(startRaw) : null,
			endRaw ? new Date(endRaw) : null,
			session.uid,
		);
		await writeAuditLog(db, {
			actorId: session.uid,
			action: "home_section.draft_saved",
			entity: "home_section",
			entityId: id,
		});
		await revalidateContent([TAGS.homepage]);
		revalidatePath(`/admin/homepage/${id}`);
		return { ok: true, message: "draft_saved" };
	} catch (error) {
		return fail(String(error).includes("forbidden") ? "forbidden" : "server_error");
	}
}

export async function addHomepageSectionAction(formData: FormData): Promise<void> {
	const session = await require("content:manage");
	const type = String(formData.get("type") ?? "") as SectionType;
	if (!SECTION_DEFS[type]) return;
	const db = await getDb();
	const section = await createSection(db, {
		type,
		config: SECTION_DEFS[type].defaults,
		actorId: session.uid,
	});
	await writeAuditLog(db, {
		actorId: session.uid,
		action: "home_section.created",
		entity: "home_section",
		entityId: section.id,
		diffJson: JSON.stringify({ type: [null, type] }),
	});
	await revalidateContent([TAGS.homepage]);
	revalidatePath("/admin/homepage");
	redirect(`/admin/homepage/${section.id}`);
}

export async function publishHomepageSectionAction(formData: FormData): Promise<void> {
	const session = await require("content:manage");
	const id = String(formData.get("id") ?? "");
	const db = await getDb();
	await publishSection(db, id, session.uid);
	await writeAuditLog(db, {
		actorId: session.uid,
		action: "home_section.published",
		entity: "home_section",
		entityId: id,
	});
	await revalidateContent([TAGS.homepage]);
	revalidatePath("/admin/homepage");
	revalidatePath(`/admin/homepage/${id}`);
}

export async function discardHomepageSectionDraftAction(formData: FormData): Promise<void> {
	await require("content:manage");
	const id = String(formData.get("id") ?? "");
	const db = await getDb();
	await discardSectionDraft(db, id);
	await revalidateContent([TAGS.homepage]);
	revalidatePath("/admin/homepage");
	revalidatePath(`/admin/homepage/${id}`);
}

export async function toggleHomepageSectionAction(formData: FormData): Promise<void> {
	const session = await require("content:manage");
	const id = String(formData.get("id") ?? "");
	const visible = String(formData.get("visible") ?? "0") === "1";
	const db = await getDb();
	await setSectionVisibility(db, id, visible, session.uid);
	await writeAuditLog(db, {
		actorId: session.uid,
		action: visible ? "home_section.shown" : "home_section.hidden",
		entity: "home_section",
		entityId: id,
	});
	await revalidateContent([TAGS.homepage]);
	revalidatePath("/admin/homepage");
}

export async function deleteHomepageSectionAction(formData: FormData): Promise<void> {
	const session = await require("content:manage");
	const id = String(formData.get("id") ?? "");
	const db = await getDb();
	await deleteSection(db, id);
	await writeAuditLog(db, {
		actorId: session.uid,
		action: "home_section.deleted",
		entity: "home_section",
		entityId: id,
	});
	await revalidateContent([TAGS.homepage]);
	revalidatePath("/admin/homepage");
	redirect("/admin/homepage");
}

export async function reorderHomepageSectionsAction(formData: FormData): Promise<void> {
	const session = await require("content:manage");
	const raw = String(formData.get("order") ?? "[]");
	let ids: string[];
	try {
		ids = JSON.parse(raw) as string[];
	} catch {
		return;
	}
	if (!Array.isArray(ids) || ids.some((v) => typeof v !== "string")) return;
	const db = await getDb();
	await reorderSections(db, ids, session.uid);
	await revalidateContent([TAGS.homepage]);
	revalidatePath("/admin/homepage");
}

export async function restoreHomepageSectionVersionAction(formData: FormData): Promise<void> {
	const session = await require("content:manage");
	const id = String(formData.get("id") ?? "");
	const versionId = String(formData.get("versionId") ?? "");
	const db = await getDb();
	await restoreSectionVersion(db, id, versionId, session.uid);
	await writeAuditLog(db, {
		actorId: session.uid,
		action: "home_section.restored",
		entity: "home_section",
		entityId: id,
		diffJson: JSON.stringify({ version: [null, versionId] }),
	});
	await revalidateContent([TAGS.homepage]);
	revalidatePath("/admin/homepage");
	revalidatePath(`/admin/homepage/${id}`);
}

export async function createPreviewLinkAction(
	_prev: ActionState,
	formData: FormData,
): Promise<ActionState> {
	try {
		await require("content:manage");
		const locale = String(formData.get("locale") ?? "bn");
		// Optional storefront path prefix (e.g. /p/about for a page preview).
		const rawPath = String(formData.get("path") ?? "");
		const path = /^\/[\w\-/.]*$/.test(rawPath) ? rawPath.replace(/\/$/, "") : "";
		const token = await createPreviewToken();
		return { ok: true, message: `/${locale}${path}?preview=${token}` };
	} catch {
		return fail("forbidden");
	}
}

/* ─────────────────────────── pages ─────────────────────────── */

function pageDraftFromForm(formData: FormData): PageDraft | string {
	const titleBn = String(formData.get("titleBn") ?? "").trim();
	const titleEn = String(formData.get("titleEn") ?? "").trim();
	if (!titleBn || !titleEn) return "title_required";
	return {
		titleBn,
		titleEn,
		bodyHtmlBn: sanitizeHtml(String(formData.get("bodyHtmlBn") ?? "")),
		bodyHtmlEn: sanitizeHtml(String(formData.get("bodyHtmlEn") ?? "")),
		seoTitleBn: String(formData.get("seoTitleBn") ?? "").trim() || undefined,
		seoTitleEn: String(formData.get("seoTitleEn") ?? "").trim() || undefined,
		seoDescriptionBn: String(formData.get("seoDescriptionBn") ?? "").trim() || undefined,
		seoDescriptionEn: String(formData.get("seoDescriptionEn") ?? "").trim() || undefined,
	};
}

export async function savePageAction(
	_prev: ActionState,
	formData: FormData,
): Promise<ActionState> {
	try {
		const session = await require("content:manage");
		const id = String(formData.get("id") ?? "");
		const rawSlug = String(formData.get("slug") ?? "").trim();
		const draft = pageDraftFromForm(formData);
		if (typeof draft === "string") return fail(draft);
		const db = await getDb();
		if (id) {
			const page = await getPage(db, id);
			if (!page) return fail("not_found");
			await savePageDraft(db, id, draft, session.uid);
			await writeAuditLog(db, {
				actorId: session.uid,
				action: "page.draft_saved",
				entity: "page",
				entityId: id,
			});
		} else {
			const slug = slugify(rawSlug || draft.titleEn);
			if (!slug) return fail("slug_required");
			const existing = await getPageBySlug(db, slug);
			if (existing) return fail("slug_taken");
			const page = await createPage(db, { ...draft, slug, actorId: session.uid });
			await writeAuditLog(db, {
				actorId: session.uid,
				action: "page.created",
				entity: "page",
				entityId: page.id,
				diffJson: JSON.stringify({ slug: [null, slug] }),
			});
		}
		await revalidateContent([TAGS.nav, TAGS.settings]);
		revalidatePath("/admin/pages");
		return { ok: true, message: "draft_saved" };
	} catch (error) {
		return fail(String(error).includes("forbidden") ? "forbidden" : "server_error");
	}
}

export async function publishPageAction(formData: FormData): Promise<void> {
	const session = await require("content:manage");
	const id = String(formData.get("id") ?? "");
	const db = await getDb();
	const page = await getPage(db, id);
	await publishPage(db, id, session.uid);
	if (page) {
		await writeAuditLog(db, {
			actorId: session.uid,
			action: "page.published",
			entity: "page",
			entityId: id,
		});
		await revalidateContent([TAGS.page(page.slug), TAGS.nav]);
	}
	revalidatePath("/admin/pages");
	revalidatePath(`/admin/pages/${id}`);
}

export async function discardPageDraftAction(formData: FormData): Promise<void> {
	await require("content:manage");
	const id = String(formData.get("id") ?? "");
	const db = await getDb();
	await discardPageDraft(db, id);
	await revalidateContent([]);
	revalidatePath("/admin/pages");
	revalidatePath(`/admin/pages/${id}`);
}

export async function deletePageAction(formData: FormData): Promise<void> {
	const session = await require("content:manage");
	const id = String(formData.get("id") ?? "");
	const db = await getDb();
	await deletePage(db, id);
	await writeAuditLog(db, {
		actorId: session.uid,
		action: "page.deleted",
		entity: "page",
		entityId: id,
	});
	await revalidateContent([]);
	revalidatePath("/admin/pages");
	redirect("/admin/pages");
}

export async function restorePageVersionAction(formData: FormData): Promise<void> {
	const session = await require("content:manage");
	const id = String(formData.get("id") ?? "");
	const versionId = String(formData.get("versionId") ?? "");
	const db = await getDb();
	await restorePageVersion(db, id, versionId, session.uid);
	await writeAuditLog(db, {
		actorId: session.uid,
		action: "page.restored",
		entity: "page",
		entityId: id,
	});
	const page = await getPage(db, id);
	await revalidateContent(page ? [TAGS.page(page.slug)] : []);
	revalidatePath(`/admin/pages/${id}`);
}

/* ───────────────────────── navigation ───────────────────────── */

export async function saveNavItemAction(
	_prev: ActionState,
	formData: FormData,
): Promise<ActionState> {
	try {
		const session = await require("content:manage");
		const id = String(formData.get("id") ?? "");
		const location = String(formData.get("location") ?? "footer");
		if (location !== "header" && location !== "footer") return fail("bad_location");
		const labelBn = String(formData.get("labelBn") ?? "").trim();
		const labelEn = String(formData.get("labelEn") ?? "").trim();
		const href = String(formData.get("href") ?? "").trim();
		if (!labelBn || !labelEn || !href) return fail("required_fields");
		if (!href.startsWith("/") && !/^https?:\/\//.test(href)) return fail("bad_href");
		const db = await getDb();
		if (id) {
			await updateNavItem(db, id, {
				labelBn,
				labelEn,
				href,
				isVisible: formData.get("isVisible") === "on",
			});
			await writeAuditLog(db, {
				actorId: session.uid,
				action: "nav_item.updated",
				entity: "nav_item",
				entityId: id,
			});
		} else {
			const items = await listNavItems(db, location);
			const item = await createNavItem(db, {
				location,
				labelBn,
				labelEn,
				href,
				sort: items.length,
				isVisible: true,
			});
			await writeAuditLog(db, {
				actorId: session.uid,
				action: "nav_item.created",
				entity: "nav_item",
				entityId: item.id,
			});
		}
		await revalidateContent([TAGS.nav]);
		revalidatePath("/admin/navigation");
		return { ok: true, message: "saved" };
	} catch (error) {
		return fail(String(error).includes("forbidden") ? "forbidden" : "server_error");
	}
}

export async function deleteNavItemAction(formData: FormData): Promise<void> {
	const session = await require("content:manage");
	const id = String(formData.get("id") ?? "");
	const db = await getDb();
	await deleteNavItem(db, id);
	await writeAuditLog(db, {
		actorId: session.uid,
		action: "nav_item.deleted",
		entity: "nav_item",
		entityId: id,
	});
	await revalidateContent([TAGS.nav]);
	revalidatePath("/admin/navigation");
}

export async function moveNavItemAction(formData: FormData): Promise<void> {
	await require("content:manage");
	const id = String(formData.get("id") ?? "");
	const dir = String(formData.get("dir") ?? "up") === "down" ? 1 : -1;
	const db = await getDb();
	const items = await listNavItems(db);
	const item = items.find((i) => i.id === id);
	if (!item) return;
	const siblings = items
		.filter((i) => i.location === item.location)
		.sort((a, b) => a.sort - b.sort)
		.map((i) => i.id);
	const index = siblings.indexOf(id);
	const target = index + dir;
	if (target < 0 || target >= siblings.length) return;
	siblings.splice(index, 1);
	siblings.splice(target, 0, id);
	await reorderNavItems(db, item.location, siblings);
	await revalidateContent([TAGS.nav]);
	revalidatePath("/admin/navigation");
}

/* ─────────────────────── settings + theme ─────────────────────── */

export async function saveStoreSettingsAction(
	_prev: ActionState,
	formData: FormData,
): Promise<ActionState> {
	try {
		const session = await require("settings:manage");
		const db = await getDb();
		const updates: Record<string, string> = {
			shop_name_bn: String(formData.get("shopNameBn") ?? "").trim(),
			shop_name_en: String(formData.get("shopNameEn") ?? "").trim(),
			announcement_enabled: formData.get("announcementEnabled") === "on" ? "1" : "0",
			announcement_text_bn: String(formData.get("announcementTextBn") ?? "").trim(),
			announcement_text_en: String(formData.get("announcementTextEn") ?? "").trim(),
			contact_phone: String(formData.get("contactPhone") ?? "").trim(),
			contact_email: String(formData.get("contactEmail") ?? "").trim(),
			whatsapp_number: String(formData.get("whatsappNumber") ?? "").trim(),
			facebook_url: String(formData.get("facebookUrl") ?? "").trim(),
			instagram_url: String(formData.get("instagramUrl") ?? "").trim(),
			payment_instructions: String(formData.get("paymentInstructions") ?? "").trim(),
			footer_about_bn: String(formData.get("footerAboutBn") ?? "").trim(),
			footer_about_en: String(formData.get("footerAboutEn") ?? "").trim(),
			seo_title_bn: String(formData.get("seoTitleBn") ?? "").trim(),
			seo_title_en: String(formData.get("seoTitleEn") ?? "").trim(),
			seo_description_bn: String(formData.get("seoDescriptionBn") ?? "").trim(),
			seo_description_en: String(formData.get("seoDescriptionEn") ?? "").trim(),
		};
		const thresholdTaka = Number(formData.get("freeShippingThresholdTaka"));
		if (Number.isFinite(thresholdTaka) && thresholdTaka >= 0) {
			updates["free_shipping_threshold"] = String(Math.round(thresholdTaka * 100));
		}
		for (const [key, value] of Object.entries(updates)) {
			await setSetting(db, key, value);
		}
		await writeAuditLog(db, {
			actorId: session.uid,
			action: "settings.updated",
			entity: "settings",
			entityId: "store",
			diffJson: JSON.stringify({ keys: [null, Object.keys(updates).join(",")] }),
		});
		await revalidateContent([TAGS.settings, TAGS.nav]);
		revalidatePath("/admin/settings");
		return { ok: true, message: "saved_live" };
	} catch (error) {
		return fail(String(error).includes("forbidden") ? "forbidden" : "server_error");
	}
}

export async function saveThemeSettingsAction(
	_prev: ActionState,
	formData: FormData,
): Promise<ActionState> {
	try {
		const session = await require("settings:manage");
		const accentHex = String(formData.get("accentHex") ?? "").trim();
		const radius = String(formData.get("radius") ?? "");
		const font = String(formData.get("font") ?? "");
		const validation = validateAccent(accentHex);
		if (!validation.ok) {
			return fail(`contrast_failed: ${validation.failures.join(" | ")}`);
		}
		if (!RADIUS_ALLOWLIST.some((r) => r.id === radius)) return fail("bad_radius");
		if (!FONT_ALLOWLIST.some((f) => f.id === font)) return fail("bad_font");
		const defaultTheme = String(formData.get("defaultTheme") ?? "light");
		if (defaultTheme !== "light" && defaultTheme !== "dark") return fail("bad_default_theme");
		const db = await getDb();
		await setSetting(db, "theme_accent_hex", accentHex);
		await setSetting(db, "theme_radius", radius);
		await setSetting(db, "theme_font", font);
		await setSetting(db, "default_theme", defaultTheme);
		await setSetting(db, "logo_media_key", String(formData.get("logoMediaKey") ?? "").trim());
		await setSetting(db, "favicon_media_key", String(formData.get("faviconMediaKey") ?? "").trim());
		await writeAuditLog(db, {
			actorId: session.uid,
			action: "theme.updated",
			entity: "settings",
			entityId: "theme",
			diffJson: JSON.stringify({ accent: [null, accentHex], radius: [null, radius], font: [null, font], defaultTheme: [null, defaultTheme] }),
		});
		await revalidateContent([TAGS.settings, TAGS.homepage]);
		revalidatePath("/admin/settings");
		return { ok: true, message: "saved_live" };
	} catch (error) {
		return fail(String(error).includes("forbidden") ? "forbidden" : "server_error");
	}
}

/* ─────────────────── products (price editing) ─────────────────── */

export async function saveProductPriceAction(
	_prev: ActionState,
	formData: FormData,
): Promise<ActionState> {
	try {
		const session = await require("products:manage");
		const id = String(formData.get("id") ?? "");
		const priceTaka = Number(formData.get("basePriceTaka"));
		const compareTakaRaw = String(formData.get("compareAtPriceTaka") ?? "");
		if (!Number.isFinite(priceTaka) || priceTaka < 0) return fail("bad_price");
		const db = await getDb();
		const before = await db
			.select({ basePrice: products.basePrice, compareAtPrice: products.compareAtPrice })
			.from(products)
			.where(eq(products.id, id))
			.get();
		if (!before) return fail("not_found");
		const compareTaka = compareTakaRaw === "" ? null : Number(compareTakaRaw);
		if (compareTaka !== null && (!Number.isFinite(compareTaka) || compareTaka < 0)) {
			return fail("bad_price");
		}
		await db
			.update(products)
			.set({
				basePrice: Math.round(priceTaka * 100),
				compareAtPrice:
					compareTaka === null ? null : Math.round(compareTaka * 100),
			})
			.where(eq(products.id, id))
			.run();
		await writeAuditLog(db, {
			actorId: session.uid,
			action: "product.price_updated",
			entity: "product",
			entityId: id,
			diffJson: JSON.stringify({
				basePrice: [before.basePrice, Math.round(priceTaka * 100)],
			}),
		});
		await revalidateContent([TAGS.product(id), TAGS.productsList, TAGS.homepage]);
		revalidatePath("/admin/products");
		return { ok: true, message: "saved_live" };
	} catch (error) {
		return fail(String(error).includes("forbidden") ? "forbidden" : "server_error");
	}
}

/* ─────────────────────── cache purge (owner) ─────────────────────── */

export async function purgeAllCachesAction(
	_prev: ActionState,
	_formData: FormData,
): Promise<ActionState> {
	try {
		const session = await require("settings:manage");
		const db = await getDb();
		const sections = await db
			.select({ id: homepageSections.id })
			.from(homepageSections)
			.orderBy(asc(homepageSections.sort))
			.all();
		const pageRows = await db.select({ slug: contentPages.slug }).from(contentPages).all();
		const tags = [
			TAGS.homepage,
			TAGS.settings,
			TAGS.nav,
			TAGS.productsList,
			...pageRows.map((p) => TAGS.page(p.slug)),
			...sections.map(() => TAGS.homepage),
		];
		await revalidateContent(tags);
		await writeAuditLog(db, {
			actorId: session.uid,
			action: "cache.purged_all",
			entity: "system",
			entityId: "cache",
		});
		revalidatePath("/admin/health");
		return { ok: true, message: "purged" };
	} catch (error) {
		return fail(String(error).includes("forbidden") ? "forbidden" : "server_error");
	}
}

// Re-exported helper used by the health page (no server-only deps).