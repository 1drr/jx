/**
 * Content revalidation — the single purge path every admin content mutation
 * must call after a successful DB write (zero-deploy content updates).
 *
 * Three coordinated layers, so changes are live within seconds:
 *  1. KV memo purge (src/lib/cache/kv-memo.ts) — the storefront renders
 *     dynamically and memoizes DATA in KV; purging makes the next request
 *     recompute from D1. This is the mechanism the 5-second guarantee rests on.
 *  2. Next tag revalidation (revalidateTag) — invalidates any ISR/segment
 *     cache entries in the OpenNext incremental cache (R2) via the D1 tag
 *     cache, for the tags listed in TAGS.
 *  3. Purge bookkeeping — last_cache_purge_at setting for the admin health
 *     page ("last cache purge" indicator).
 *
 * Must run inside a server action or route handler (revalidateTag context).
 */
import { revalidateTag } from "next/cache";
import { getDb } from "@/lib/db";
import { setSetting } from "@/lib/db/repos/settings";
import { purgeMemo } from "@/lib/cache/kv-memo";

/** Canonical cache tags. Keep in sync with ADMIN_GUIDE.md. */
export const TAGS = {
  homepage: "homepage",
  settings: "settings",
  nav: "nav",
  productsList: "products-list",
  page: (slug: string) => `page:${slug}`,
  product: (id: string) => `product:${id}`,
  category: (id: string) => `category:${id}`,
} as const;

/**
 * Purge everything content-related and revalidate the given tags. Cheap by
 * design: the memo namespace holds a few dozen small JSON values.
 */
export async function revalidateContent(tags: readonly string[]): Promise<void> {
  await purgeMemo();
  for (const tag of tags) {
    try {
      // Next 16 signature: (tag, cacheLife profile). "max" revalidates every
      // entry tagged, regardless of the profile it was cached with.
      revalidateTag(tag, "max");
    } catch {
      /* outside action/route context — KV purge above still applies */
    }
  }
  try {
    const db = await getDb();
    await setSetting(db, "last_cache_purge_at", new Date().toISOString());
  } catch {
    /* health-page timestamp is best-effort */
  }
}

/** Convenience wrapper: revalidate the tag list of a whole content class. */
export function revalidateTags(...tagLists: readonly (readonly string[])[]): Promise<void> {
  return revalidateContent(tagLists.flat());
}
