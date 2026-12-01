// OpenNext adapter config for Cloudflare Workers.
//
// Production caching per the official docs (docs.opennextjs.org/cloudflare/caching):
//  - Incremental cache on R2 (NEXT_INC_CACHE_R2_BUCKET), fronted by a regional
//    (isolate-memory) cache in long-lived mode.
//  - Tag cache in D1 (NEXT_TAG_CACHE_D1, `revalidations` table) so
//    revalidateTag/revalidatePath work in production. Admin mutations call
//    revalidateTag with the tags in src/lib/cache/revalidate.ts.
//  - DO queue (doQueue) for time-based ISR revalidation.
//
// On top of that, the storefront renders dynamically and memoizes DATA in KV
// with explicit purge-on-write (src/lib/cache/kv-memo.ts + revalidate.ts) —
// the deterministic path behind the "changes live within seconds" guarantee.
// MEDIA (R2) stores product/content images; SESSIONS (KV) backs auth sessions.
import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import r2IncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/r2-incremental-cache";
import { withRegionalCache } from "@opennextjs/cloudflare/overrides/incremental-cache/regional-cache";
import doQueue from "@opennextjs/cloudflare/overrides/queue/do-queue";
import d1NextTagCache from "@opennextjs/cloudflare/overrides/tag-cache/d1-next-tag-cache";

export default {
  ...defineCloudflareConfig({
    incrementalCache: withRegionalCache(r2IncrementalCache, { mode: "long-lived" }),
    queue: doQueue,
    tagCache: d1NextTagCache,
  }),
  // The adapter defaults to `bun run build` when a bun.lock exists; bun
  // ignores NODE_OPTIONS, so the inner `next build` has no heap cap and gets
  // OOM-killed on 4GB boxes. npm → node honors the cap.
  buildCommand: "npm run build",
};
