import { drizzle } from "drizzle-orm/d1";
import { getCloudflareContext } from "@/lib/env";
import * as schema from "./schema";

/**
 * Single place where D1 is opened. Every feature goes through this helper so
 * the binding name is declared once (wrangler.jsonc `DB`).
 */
export async function getDb() {
  const { env } = await getCloudflareContext();
  return drizzle(env.DB, { schema });
}

export type Db = Awaited<ReturnType<typeof getDb>>;
