/**
 * Product search over the FTS5 index (Bangla + English).
 * The index is maintained by triggers (see migration 0001).
 */
import { sql } from "drizzle-orm";
import type { Db } from "@/lib/db";

export interface SearchHit {
  id: string;
  slug: string;
  nameBn: string;
  nameEn: string;
  basePrice: number;
  compareAtPrice: number | null;
  imageKey: string | null;
  rank: number;
}

/**
 * Builds a safe FTS MATCH expression from user input:
 * strips FTS operators, keeps unicode letters/digits, quotes every token
 * (implicit AND). Empty/whitespace input → null.
 */
export function buildFtsQuery(input: string): string | null {
  const tokens = input
    // Keep unicode letters, COMBINING MARKS (Bangla vowel signs like া ু ে
    // are \p{M}, not \p{L} — dropping them would split words mid-character),
    // digits and whitespace; everything else (FTS operators, quotes) is dropped.
    .replace(/[^\p{L}\p{M}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter((t) => t.length > 0)
    // FTS boolean keywords would otherwise match as literal words.
    .filter((t) => !/^(or|and|not|near)$/i.test(t))
    .slice(0, 8); // cap query complexity
  if (tokens.length === 0) return null;
  return tokens.map((t) => `"${t}"`).join(" ");
}

export interface SearchOptions {
  limit?: number;
  offset?: number;
}

/**
 * Full-text product search. Matches Bangla and English names, descriptions,
 * tags, and brand/category names; ranked by bm25 (lower = better).
 * Only active products are returned.
 */
export async function searchProducts(
  db: Db,
  query: string,
  opts: SearchOptions = {},
): Promise<SearchHit[]> {
  const match = buildFtsQuery(query);
  if (!match) return [];
  const { limit = 20, offset = 0 } = opts;

  const rows = await db.all<{
    id: string;
    slug: string;
    name_bn: string;
    name_en: string;
    base_price: number;
    compare_at_price: number | null;
    image_key: string | null;
    rank: number;
  }>(sql`
    select
      p.id, p.slug, p.name_bn, p.name_en,
      p.base_price, p.compare_at_price,
      (select pi.r2_key from product_images pi
        where pi.product_id = p.id and pi.is_primary = 1
        order by pi.sort_order limit 1) as image_key,
      bm25(product_search_fts) as rank
    from product_search_fts fts
    join product_search ps on ps.rowid = fts.rowid
    join products p on p.id = ps.product_id
    where product_search_fts match ${match}
      and p.status = 'active'
    order by rank
    limit ${limit} offset ${offset}
  `);

  return rows.map((r) => ({
    id: r.id,
    slug: r.slug,
    nameBn: r.name_bn,
    nameEn: r.name_en,
    basePrice: r.base_price,
    compareAtPrice: r.compare_at_price,
    imageKey: r.image_key,
    rank: r.rank,
  }));
}

/**
 * Rebuilds the whole search index from scratch (admin/seed utility).
 * Cheap at shop scale; called by the seed script.
 */
export async function rebuildSearchIndex(db: Db): Promise<void> {
  await db.run(sql`
    insert into product_search (product_id, search_text)
    select
      p.id,
      p.name_bn || ' ' || p.name_en || ' ' ||
      p.description_bn || ' ' || p.description_en || ' ' || p.tags || ' ' ||
      coalesce(b.name, '') || ' ' ||
      coalesce((select name_bn from categories where id = p.category_id), '') || ' ' ||
      coalesce((select name_en from categories where id = p.category_id), '')
    from products p
    left join brands b on b.id = p.brand_id
    on conflict(product_id) do update set search_text = excluded.search_text
  `);
}

/** Number of rows currently tracked by the search index (smoke check). */
export async function searchIndexSize(db: Db): Promise<number> {
  const row = await db
    .select({ count: sql<number>`count(*)` })
    .from(sql`product_search`)
    .get();
  return row?.count ?? 0;
}
