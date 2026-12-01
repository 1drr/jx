import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { products, variants } from "@/lib/db/schema";
import type { ProductWithVariants } from "@/features/catalog/queries";

/** One active product (by slug) with its variants for the PDP. */
export async function getProductBySlug(
  slug: string,
): Promise<ProductWithVariants | null> {
  const db = await getDb();
  const rows = await db
    .select()
    .from(products)
    .leftJoin(variants, eq(variants.productId, products.id))
    .where(eq(products.slug, slug))
    .limit(50);

  const productRow = rows.at(0)?.products;
  if (!productRow) return null;

  const list: ProductWithVariants = { ...productRow, variants: [] };
  for (const row of rows) {
    if (row.variants) list.variants.push(row.variants);
  }
  return list;
}

export async function requireProductBySlug(slug: string) {
  const product = await getProductBySlug(slug);
  if (!product) notFound();
  return product;
}
