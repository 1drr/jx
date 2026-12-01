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
