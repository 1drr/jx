/**
 * Home page section queries. Each section fetches its own slice so the page
 * can stream (Suspense per section). Reads go through the catalog repository
 * and are memoized in KV (5 min TTL) — see src/lib/cache/kv-memo.ts.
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

/** New Arrivals: newest active products first. */
export const getNewArrivals = cache(async (): Promise<ProductCard[]> => {
  return kvMemo("new-arrivals", 300, async () => {
    const db = await getDb();
    const { items } = await listProducts(db, { pageSize: 8, sort: "newest" });
    return items;
  });
});

/**
 * Best Sellers: the admin-curated `is_featured` flag is the ranking signal
 * until an analytics-backed ordering lands. In-stock items surface first.
 */
export const getBestSellers = cache(async (): Promise<ProductCard[]> => {
  return kvMemo("best-sellers", 300, async () => {
    const db = await getDb();
    const { items } = await listProducts(db, {
      pageSize: 8,
      sort: "featured",
      featuredOnly: true,
    });
    return items;
  });
});

/** Brands strip (admin-managed catalog brands). */
export const getHomeBrands = cache(async (): Promise<Brand[]> => {
  return kvMemo("home-brands", 300, async () => {
    const db = await getDb();
    return listBrands(db);
  });
});
