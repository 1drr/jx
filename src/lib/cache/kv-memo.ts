/**
 * KV memoization for storefront data (the "via KV" caching path).
 *
 * The adapter's SSG fallback spawns a miniflare per prerendered page that
 * touches D1 — leaking workerd processes until small build boxes OOM — so
 * the storefront renders dynamically and caches DATA in KV instead:
 * first request computes + stores, later requests read the memo (~ms).
 *
 * No-ops when the KV binding is unavailable or in dev (freshness while
 * iterating). Values are JSON-serialized (Date fields become strings across
 * a cache hit — keep memoized shapes Date-free); failures degrade to the
 * producer.
 */
import { getCloudflareContext } from "@/lib/env";

const PREFIX = "jg:memo:";

export async function kvMemo<T>(
  key: string,
  ttlSeconds: number,
  produce: () => Promise<T>,
): Promise<T> {
  let kv: KVNamespace | null = null;
  try {
    const { env } = await getCloudflareContext();
    if (env.APP_ENV !== "development") {
      kv = env.NEXT_INC_CACHE_KV ?? null;
    }
  } catch {
    return produce();
  }
  if (!kv) return produce();

  try {
    const hit = await kv.get(`${PREFIX}${key}`, "json");
    if (hit !== null) return hit as T;
  } catch {
    /* cache read failure — recompute */
  }

  const value = await produce();
  try {
    await kv.put(`${PREFIX}${key}`, JSON.stringify(value), {
      expirationTtl: ttlSeconds,
    });
  } catch {
    /* cache write failure — value still returned */
  }
  return value;
}

/**
 * Purge memoized data keys. Every admin content mutation calls this (via
 * src/lib/cache/revalidate.ts) so storefront pages reflect the change on
 * the very next request — no rebuild, no redeploy. Returns the number of
 * keys deleted; failures are non-fatal (TTL is the backstop).
 */
export async function purgeMemo(): Promise<number> {
  let kv: KVNamespace | null = null;
  try {
    const { env } = await getCloudflareContext();
    kv = env.NEXT_INC_CACHE_KV ?? null;
  } catch {
    return 0;
  }
  if (!kv) return 0;

  let deleted = 0;
  try {
    let cursor: string | undefined;
    do {
      const page = await kv.list({ prefix: PREFIX, cursor });
      for (const key of page.keys) {
        await kv.delete(key.name);
        deleted += 1;
      }
      cursor = page.list_complete ? undefined : page.cursor;
    } while (cursor);
  } catch {
    /* list/delete failure — TTL backstop applies */
  }
  return deleted;
}
