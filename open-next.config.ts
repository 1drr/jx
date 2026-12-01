// OpenNext adapter config for Cloudflare Workers.
// The NEXT_INC_CACHE_KV binding (wrangler.jsonc) backs Next.js ISR caching;
// DB (D1) is the app database; MEDIA (R2) stores product images;
// SESSIONS (KV) will back admin auth sessions.
import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import kvIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/kv-incremental-cache";

export default defineCloudflareConfig({
  incrementalCache: kvIncrementalCache,
});
