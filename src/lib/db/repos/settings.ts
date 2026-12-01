/**
 * Settings repository — the persistent key/value store (settings table)
 * behind admin-editable storefront content: announcement bar, contact,
 * socials, payment instructions, free-delivery threshold, …
 *
 * Values are plain strings (numbers stored as decimal text, paisa for money).
 * A row missing from the table means "unset" — feature code supplies a
 * sensible default, so fresh databases render a complete store out of the box.
 */
import { eq, inArray, sql } from "drizzle-orm";
import type { Db } from "@/lib/db";
import { settings } from "@/lib/db/schema";

/** All settings as a plain key → value map (one query). */
export async function getSettings(db: Db): Promise<Record<string, string>> {
  const rows = await db.select().from(settings);
  return Object.fromEntries(rows.map((r) => [r.key, r.value]));
}

/** One setting (or null when unset). */
export async function getSetting(db: Db, key: string): Promise<string | null> {
  const row = await db
    .select({ value: settings.value })
    .from(settings)
    .where(eq(settings.key, key))
    .get();
  return row?.value ?? null;
}

/** Bulk fetch of a known key subset → map (missing keys omitted). */
export async function getSettingsFor(
  db: Db,
  keys: string[],
): Promise<Record<string, string>> {
  if (keys.length === 0) return {};
  const rows = await db
    .select()
    .from(settings)
    .where(inArray(settings.key, keys));
  return Object.fromEntries(rows.map((r) => [r.key, r.value]));
}

/** Upsert one setting (admin settings screen, later milestone). */
export async function setSetting(db: Db, key: string, value: string) {
  await db
    .insert(settings)
    .values({ key, value, updatedAt: new Date() })
    .onConflictDoUpdate({
      target: settings.key,
      set: { value, updatedAt: sql`strftime('%s','now')` },
    })
    .run();
}

/** Money helper: settings value in paisa → taka number, or null. */
export function paisaSetting(value: string | undefined): number | null {
  if (!value) return null;
  const n = Number.parseInt(value, 10);
  return Number.isFinite(n) && n >= 0 ? n : null;
}
