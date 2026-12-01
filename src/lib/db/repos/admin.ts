/**
 * Admin/ops repositories — admin users, settings, coupons, shipping zones,
 * audit log.
 */
import { and, desc, eq, sql } from "drizzle-orm";
import type { BatchItem } from "drizzle-orm/batch";

/** D1 batch requires at least one statement. */
type BatchStmts = [BatchItem<"sqlite">, ...BatchItem<"sqlite">[]];
import type { Db } from "@/lib/db";
import {
  adminUsers,
  auditLogs,
  coupons,
  shippingZones,
  settings,
  type AdminUser,
} from "@/lib/db/schema";

/* ─────────────────────────── admin users ─────────────────────────── */

export function getAdminByEmail(db: Db, email: string) {
  return db
    .select()
    .from(adminUsers)
    .where(eq(adminUsers.email, email.toLowerCase().trim()))
    .get();
}

export function getActiveAdminByEmail(db: Db, email: string) {
  return db
    .select()
    .from(adminUsers)
    .where(
      and(
        eq(adminUsers.email, email.toLowerCase().trim()),
        eq(adminUsers.isActive, true),
      ),
    )
    .get();
}

export function listAdmins(db: Db) {
  return db.select().from(adminUsers).orderBy(desc(adminUsers.createdAt));
}

export function createAdmin(db: Db, values: typeof adminUsers.$inferInsert) {
  return db
    .insert(adminUsers)
    .values({ ...values, email: values.email.toLowerCase().trim() })
    .returning()
    .get();
}

export function touchLastLogin(db: Db, adminId: string) {
  return db
    .update(adminUsers)
    .set({ lastLoginAt: new Date() })
    .where(eq(adminUsers.id, adminId))
    .run();
}

export function getAdminById(db: Db, id: string): Promise<AdminUser | undefined> {
  return db.select().from(adminUsers).where(eq(adminUsers.id, id)).get();
}

/* ─────────────────────────── settings ─────────────────────────── */

export function getSetting(db: Db, key: string) {
  return db.select().from(settings).where(eq(settings.key, key)).get();
}

export async function getSettings(db: Db, keys: string[]): Promise<Record<string, string>> {
  if (keys.length === 0) return {};
  const rows = await db
    .select()
    .from(settings)
    .where(sql`${settings.key} in ${sql.raw(`(${keys.map((k) => `'${k.replace(/'/g, "''")}'`).join(",")})`)}`);
  return Object.fromEntries(rows.map((r) => [r.key, r.value]));
}

/** Upserts one or many settings in a single batch. */
export function setSettings(db: Db, entries: Record<string, string>) {
  const stmts = Object.entries(entries).map(
    ([key, value]) =>
      db
        .insert(settings)
        .values({ key, value })
        .onConflictDoUpdate({ target: settings.key, set: { value } }) as BatchItem<"sqlite">,
  );
  if (stmts.length === 0) return Promise.resolve();
  return db.batch(stmts as BatchStmts);
}

/* ─────────────────────────── coupons ─────────────────────────── */

export function listCoupons(db: Db) {
  return db.select().from(coupons).orderBy(desc(coupons.createdAt));
}

export function getCouponByCode(db: Db, code: string) {
  return db
    .select()
    .from(coupons)
    .where(eq(coupons.code, code.toUpperCase().trim()))
    .get();
}

export function createCoupon(db: Db, values: typeof coupons.$inferInsert) {
  return db
    .insert(coupons)
    .values({ ...values, code: values.code.toUpperCase().trim() })
    .returning()
    .get();
}

export function setCouponActive(db: Db, couponId: string, isActive: boolean) {
  return db.update(coupons).set({ isActive }).where(eq(coupons.id, couponId)).run();
}

/* ─────────────────────────── shipping zones ─────────────────────────── */

export function listShippingZones(db: Db) {
  return db.select().from(shippingZones).orderBy(shippingZones.name);
}

export async function findShippingZoneForDistrict(db: Db, district: string) {
  const zones = await db
    .select()
    .from(shippingZones)
    .where(eq(shippingZones.isActive, true));
  return (
    zones.find((z) => {
      try {
        return (JSON.parse(z.districts) as string[]).includes(district);
      } catch {
        return false;
      }
    }) ?? null
  );
}

export function upsertShippingZone(db: Db, values: typeof shippingZones.$inferInsert) {
  return db
    .insert(shippingZones)
    .values(values)
    .onConflictDoUpdate({
      target: shippingZones.name,
      set: {
        districts: values.districts,
        fee: values.fee,
        freeShippingThreshold: values.freeShippingThreshold ?? null,
        estimatedDays: values.estimatedDays,
        isActive: values.isActive ?? true,
      },
    })
    .returning()
    .get();
}

/* ─────────────────────────── audit log ─────────────────────────── */

export interface AuditEntry {
  actorId?: string | null;
  action: string;
  entity: string;
  entityId?: string | null;
  diffJson?: string | null;
}

export function writeAuditLog(db: Db, entry: AuditEntry) {
  return db
    .insert(auditLogs)
    .values({
      actorId: entry.actorId ?? null,
      action: entry.action,
      entity: entry.entity,
      entityId: entry.entityId ?? null,
      diffJson: entry.diffJson ?? null,
    })
    .run();
}

export function listRecentAuditLogs(db: Db, limit = 100) {
  return db
    .select()
    .from(auditLogs)
    .orderBy(desc(auditLogs.createdAt))
    .limit(limit);
}

export function listAuditLogsForEntity(db: Db, entity: string, entityId: string) {
  return db
    .select()
    .from(auditLogs)
    .where(and(eq(auditLogs.entity, entity), eq(auditLogs.entityId, entityId)))
    .orderBy(desc(auditLogs.createdAt));
}
