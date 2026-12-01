/**
 * Storefront catalog queries — thin wrappers over the catalog repository,
 * resolved against the request's D1 binding.
 */
import { getDb } from "@/lib/db";
import { listProducts, type ProductCard } from "@/lib/db/repos/catalog";

export type { ProductCard };

/** All active products for the storefront grid (first page, newest first). */
export async function listActiveProducts(): Promise<ProductCard[]> {
  const db = await getDb();
  const { items } = await listProducts(db, { pageSize: 24, sort: "newest" });
  return items;
}
