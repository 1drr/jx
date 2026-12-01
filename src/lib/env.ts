import { getCloudflareContext as getContext } from "@opennextjs/cloudflare";
import type { CloudflareContext } from "@opennextjs/cloudflare";

/**
 * Single access point for Cloudflare bindings (DB, MEDIA, KV namespaces, ASSETS).
 * Features import from "@/lib/env" — never the adapter directly — so bindings
 * are typed and accessed in exactly one place.
 *
 * `env` is typed as the global `CloudflareEnv` interface, which the generated
 * cloudflare-env.d.ts (npm run cf-typegen) fills from wrangler.jsonc.
 * Async form: safe in Server Components, route handlers and server actions.
 */
export async function getCloudflareContext(): Promise<CloudflareContext> {
  return getContext({ async: true });
}

export type AppBindings = CloudflareEnv;
