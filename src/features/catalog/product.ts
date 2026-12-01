import { notFound } from "next/navigation";
import { getDb } from "@/lib/db";
import { getProductBySlug } from "@/lib/db/repos/catalog";

/**
 * One product (by slug) with brand/category, color options, images and
 * active variants — the full PDP payload from the catalog repository.
 */
export async function getStoreProductBySlug(slug: string) {
  const db = await getDb();
  return getProductBySlug(db, slug);
}

export async function requireProductBySlug(slug: string) {
  const product = await getStoreProductBySlug(slug);
  if (!product) notFound();
  return product;
}

export type StoreProduct = NonNullable<
  Awaited<ReturnType<typeof getStoreProductBySlug>>
>;
