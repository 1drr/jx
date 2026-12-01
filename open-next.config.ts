// OpenNext adapter config for Cloudflare Workers.
// The NEXT_INC_CACHE_KV binding (wrangler.jsonc) backs Next.js ISR caching;
// DB (D1) is the app database; MEDIA (R2) stores product images;
// SESSIONS (KV) backs auth sessions and the login rate limiter.
import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import kvIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/kv-incremental-cache";

export default {
  ...defineCloudflareConfig({
    incrementalCache: kvIncrementalCache,
  }),
  // The adapter defaults to `bun run build` when a bun.lock exists; bun
  // ignores NODE_OPTIONS, so the inner `next build` has no heap cap and gets
  // OOM-killed on 4GB boxes. npm → node honors the cap.
  buildCommand: "npm run build",
};
