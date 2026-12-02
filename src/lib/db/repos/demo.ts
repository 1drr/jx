/**
 * Demo-data repository — counts, purgeable R2 keys and the purge itself.
 * Everything keys on the is_demo columns (migration 0004); real owner
 * content (is_demo = 0) is never touched.
 */
import { eq, inArray, sql } from "drizzle-orm";
import { getDb, type Db } from "@/lib/db";
import { homepageSections, mediaCredits, productImages, productReviews, products } from "@/lib/db/schema";

export interface DemoCounts {
	products: number;
	images: number;
	reviews: number;
	sections: number;
}

export async function demoCounts(db: Db): Promise<DemoCounts> {
	const [p] = await db
		.select({ n: sql<number>`count(*)` })
		.from(products)
		.where(eq(products.isDemo, true));
	const [i] = await db
		.select({ n: sql<number>`count(*)` })
		.from(productImages)
		.where(eq(productImages.isDemo, true));
	const [r] = await db
		.select({ n: sql<number>`count(*)` })
		.from(productReviews)
		.where(eq(productReviews.isDemo, true));
	const [s] = await db
		.select({ n: sql<number>`count(*)` })
		.from(homepageSections)
		.where(eq(homepageSections.isDemo, true));
	return {
		products: Number(p?.n ?? 0),
		images: Number(i?.n ?? 0),
		reviews: Number(r?.n ?? 0),
		sections: Number(s?.n ?? 0),
	};
}

/** Every R2 object key referenced by demo rows (images + section media). */
export async function demoR2Keys(db: Db): Promise<string[]> {
	const keys: string[] = [];
	const imgs = await db
		.select({ key: productImages.r2Key })
		.from(productImages)
		.where(eq(productImages.isDemo, true));
	keys.push(...imgs.map((r) => r.key));
	const sections = await db
		.select({ config: homepageSections.configJson })
		.from(homepageSections)
		.where(eq(homepageSections.isDemo, true));
	for (const s of sections) {
		try {
			const cfg = JSON.parse(s.config) as {
				imageKey?: string;
				mobileImageKey?: string;
				slides?: { imageKey?: string; mobileImageKey?: string }[];
				tiles?: { imageKey?: string }[];
				images?: { key?: string }[];
			};
			if (cfg.imageKey) keys.push(cfg.imageKey);
			if (cfg.mobileImageKey) keys.push(cfg.mobileImageKey);
			for (const slide of cfg.slides ?? []) {
				if (slide.imageKey) keys.push(slide.imageKey);
				if (slide.mobileImageKey) keys.push(slide.mobileImageKey);
			}
			for (const tile of cfg.tiles ?? []) {
				if (tile.imageKey) keys.push(tile.imageKey);
			}
			for (const img of cfg.images ?? []) {
				if (img.key) keys.push(img.key);
			}
		} catch {
			// malformed config — skip its media
		}
	}
	return [...new Set(keys.filter((k) => k && !k.startsWith("/")))];
}

/**
 * Delete every demo row (products cascade their options/variants/images;
 * reviews and sections delete directly) plus demo media_credits rows.
 * Returns the R2 keys the caller must delete from the MEDIA bucket.
 */
export async function purgeDemoRows(db: Db): Promise<string[]> {
	const keys = await demoR2Keys(db);
	await db.delete(productReviews).where(eq(productReviews.isDemo, true));
	await db.delete(productImages).where(eq(productImages.isDemo, true));
	await db.delete(products).where(eq(products.isDemo, true));
	await db.delete(homepageSections).where(eq(homepageSections.isDemo, true));
	const creditKeys = keys.filter((k) => !k.startsWith("products/"));
	if (creditKeys.length > 0) {
		await db.delete(mediaCredits).where(inArray(mediaCredits.r2Key, creditKeys));
	}
	return keys;
}

/** Cheap server-side check for the admin demo banner. */
export async function hasDemoData(): Promise<boolean> {
	const db = await getDb();
	const [row] = await db
		.select({ n: sql<number>`count(*)` })
		.from(products)
		.where(eq(products.isDemo, true));
	return Number(row?.n ?? 0) > 0;
}
