import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { products, variants, type Product, type Variant } from "@/lib/db/schema";

export type ProductWithVariants = Product & { variants: Variant[] };

/** All active products with their variants, for the storefront grid. */
export async function listActiveProducts(): Promise<ProductWithVariants[]> {
  const db = await getDb();
  const rows = await db
    .select()
    .from(products)
    .leftJoin(variants, eq(variants.productId, products.id))
    .where(eq(products.isActive, true));

  const byId = new Map<string, ProductWithVariants>();
  for (const row of rows) {
    const existing = byId.get(row.products.id) ?? {
      ...row.products,
      variants: [],
    };
    if (row.variants) existing.variants.push(row.variants);
    byId.set(row.products.id, existing);
  }
  return [...byId.values()];
}
