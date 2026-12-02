/**
 * Home page section queries. Sections render through the registry
 * (src/features/home/sections/registry.tsx); each fetches its own slice so
 * the page can stream (Suspense per section). Reads go through the catalog
 * repository and are memoized in KV (5 min TTL, purged on every admin
 * content write — see src/lib/cache/revalidate.ts).
 */
import { cache } from "react";
import { getDb } from "@/lib/db";
import { kvMemo } from "@/lib/cache/kv-memo";
import {
	listBrands,
	listProducts,
	type ProductCard,
} from "@/lib/db/repos/catalog";
import { listActiveCategories } from "@/lib/db/repos/catalog";
import {
	listAllSections,
	listStorefrontSections,
} from "@/lib/db/repos/content";
import type { Category, Brand } from "@/lib/db/schema";

export type ProductList = Awaited<ReturnType<typeof listProducts>>;
export type { ProductCard, Category, Brand };

export interface CategoryGroup {
	category: Category;
	children: Category[];
}

/** Active top-level categories with their children, ordered for display. */
export const getHomeCategories = cache(async (): Promise<CategoryGroup[]> => {
	return kvMemo("home-categories", 300, async () => {
		const db = await getDb();
		const all = await listActiveCategories(db);
		const tops = all.filter((c) => c.parentId === null);
		return tops.map((category) => ({
			category,
			children: all.filter((c) => c.parentId === category.id),
		}));
	});
});

/** New Arrivals: newest active products first (mega-menu tiles + default). */
export const getNewArrivals = cache(async (): Promise<ProductCard[]> => {
	return kvMemo("new-arrivals", 300, async () => {
		const db = await getDb();
		const { items } = await listProducts(db, { pageSize: 8, sort: "newest" });
		return items;
	});
});

/**
 * Section product slice for a Homepage Builder source string:
 * newest | featured | sale | gender:<g> | category:<slug>.
 */
export const getSectionProducts = cache(
	async (source: string, limit: number): Promise<ProductCard[]> => {
		return kvMemo(`section-products:${source}:${limit}`, 300, async () => {
			const db = await getDb();
			type Filters = Parameters<typeof listProducts>[1];
			const filters: Filters = { pageSize: limit };
			if (source === "featured") {
				filters.sort = "featured";
				filters.featuredOnly = true;
			} else if (source === "sale") {
				filters.sort = "newest";
				filters.onSaleOnly = true;
			} else if (source.startsWith("gender:")) {
				filters.sort = "featured";
				filters.gender = source.slice("gender:".length) as "men" | "women" | "kids";
			} else if (source.startsWith("category:")) {
				filters.sort = "newest";
				filters.categorySlug = source.slice("category:".length);
			} else {
				filters.sort = "newest";
			}
			const { items } = await listProducts(db, filters);
			return items;
		});
	},
);

/** Brands strip (admin-managed catalog brands). */
export const getHomeBrands = cache(async (): Promise<Brand[]> => {
	return kvMemo("home-brands", 300, async () => {
		const db = await getDb();
		return listBrands(db);
	});
});

/** Storefront home sections — published (or draft, when previewing). */
export interface StorefrontSection {
	id: string;
	type: string;
	config: Record<string, unknown>;
}

export const getHomeSections = cache(
	async (preview = false): Promise<StorefrontSection[]> => {
		const load = async (): Promise<StorefrontSection[]> => {
			const db = await getDb();
			const now = new Date();
			const rows = preview
				? (await listAllSections(db)).filter(
						(s) =>
							s.isVisible &&
							(s.scheduleStart === null || s.scheduleStart <= now) &&
							(s.scheduleEnd === null || s.scheduleEnd > now),
					)
				: await listStorefrontSections(db, now);
			return rows.map((s) => ({
				id: s.id,
				type: s.type,
				config:
					preview && s.draftConfigJson
						? (JSON.parse(s.draftConfigJson) as Record<string, unknown>)
						: (JSON.parse(s.configJson) as Record<string, unknown>),
			}));
		};
		// Draft previews must never come from the memo.
		if (preview) return load();
		return kvMemo("home-sections", 300, load);
	},
);
