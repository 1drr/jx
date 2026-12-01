"use server";

/**
 * Admin authentication + sensitive admin mutations, as server actions.
 * Every action re-derives the session server-side and checks permissions
 * with can() — the UI is never trusted.
 */
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getCloudflareContext } from "@/lib/env";
import { getDb } from "@/lib/db";
import {
  loginSchema,
  orderTransitionSchema,
  paymentVerifySchema,
} from "@/lib/validation/schemas";
import {
  hashPassword,
  passwordNeedsUpgrade,
  verifyPassword,
} from "@/lib/auth/password";
import { can, type Permission } from "@/lib/auth/permissions";
import {
  createSessionFor,
  destroyCurrentSession,
  getAdminSession,
  logoutEverywhereFor,
} from "@/lib/auth/session";
import {
  clearLoginFailures,
  isLockedOut,
  lockoutKeyFor,
  recordLoginFailure,
  slidingWindowRateLimit,
  type RateLimitKv,
} from "@/lib/security/rate-limit";
import { verifyTurnstile } from "@/lib/security/turnstile";
import { touchLastLogin, writeAuditLog } from "@/lib/db/repos/admin";
import {
  adminUsers,
  type AdminUser,
} from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { changeFulfillmentStatus, verifyPayment } from "@/lib/db/repos/orders";

async function kv(): Promise<RateLimitKv> {
  const { env } = await getCloudflareContext();
  return env.SESSIONS as unknown as RateLimitKv;
}

async function requestIp(): Promise<string | null> {
  const h = await headers();
  return (
    h.get("cf-connecting-ip") ??
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    null
  );
}

async function turnstileSecret(): Promise<string | undefined> {
  const { env } = await getCloudflareContext();
  return env.TURNSTILE_SECRET_KEY || undefined;
}

/* ─────────────────────────── login ─────────────────────────── */

export interface AdminLoginState {
  error?: "invalid" | "locked" | "rate_limited" | "turnstile" | "server";
  retryAfterSec?: number;
}

/** Generic failure message — never reveals whether the email exists. */
function fail(error: AdminLoginState["error"], retryAfterSec?: number): AdminLoginState {
  return { error, retryAfterSec };
}

export async function loginAdminAction(
  _prev: AdminLoginState,
  formData: FormData,
): Promise<AdminLoginState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email") ?? "",
    password: formData.get("password") ?? "",
    turnstileToken: (formData.get("turnstileToken") ?? "") || undefined,
  });
  if (!parsed.success) return fail("invalid");

  const { email, password, turnstileToken } = parsed.data;
  const emailKey = lockoutKeyFor(email);
  const store = await kv();
  const ip = await requestIp();

  // 1) Account lockout (per email).
  const lock = await isLockedOut(store, emailKey);
  if (lock.locked) return fail("locked", lock.retryAfterSec);

  // 2) IP rate limit: 10 login POSTs / 5 min (sliding window in KV).
  const ipLimit = await slidingWindowRateLimit(
    store,
    `rl:login:ip:${ip ?? "unknown"}`,
    { limit: 10, windowSec: 5 * 60 },
  );
  if (!ipLimit.allowed) return fail("rate_limited", ipLimit.retryAfterSec);

  // 3) Turnstile challenge.
  const turnstile = await verifyTurnstile(await turnstileSecret(), turnstileToken, ip);
  if (!turnstile.ok) return fail("turnstile");

  // 4) Verify credentials (constant-time KDF comparison).
  const db = await getDb();
  const admin: AdminUser | undefined = await db
    .select()
    .from(adminUsers)
    .where(eq(adminUsers.email, email))
    .get();

  const ok = admin ? admin.isActive && (await verifyPassword(password, admin.passwordHash)) : false;
  if (!admin || !ok) {
    const afterFailure = await recordLoginFailure(store, emailKey);
    await writeAuditLog(db, {
      action: admin ? "auth.login_failed" : "auth.login_failed_unknown_email",
      entity: "admin",
      entityId: admin?.id ?? emailKey,
      diffJson: JSON.stringify({ ip, locked: afterFailure.locked }),
    });
    // Same generic message for unknown emails and wrong passwords.
    return afterFailure.locked ? fail("locked", afterFailure.retryAfterSec) : fail("invalid");
  }

  // 5) Success: reset failures, upgrade legacy hashes, session, audit.
  await clearLoginFailures(store, emailKey);
  if (passwordNeedsUpgrade(admin.passwordHash)) {
    const upgraded = await hashPassword(password);
    await db
      .update(adminUsers)
      .set({ passwordHash: upgraded })
      .where(eq(adminUsers.id, admin.id))
      .run();
    await writeAuditLog(db, {
      actorId: admin.id,
      action: "auth.password_upgraded",
      entity: "admin",
      entityId: admin.id,
    });
  }
  await createSessionFor("admin", {
    uid: admin.id,
    role: admin.role,
    email: admin.email,
    name: admin.name,
  });
  await touchLastLogin(db, admin.id);
  await writeAuditLog(db, {
    actorId: admin.id,
    action: "auth.login",
    entity: "admin",
    entityId: admin.id,
    diffJson: JSON.stringify({ ip }),
  });

  redirect("/admin");
}

/* ─────────────────────────── logout ─────────────────────────── */

export async function logoutAdminAction(): Promise<void> {
  const session = await getAdminSession();
  if (session) {
    const db = await getDb();
    await writeAuditLog(db, {
      actorId: session.uid,
      action: "auth.logout",
      entity: "admin",
      entityId: session.uid,
    });
  }
  await destroyCurrentSession("admin");
  redirect("/admin/login");
}

export async function logoutEverywhereAdminAction(): Promise<void> {
  const session = await getAdminSession();
  if (session) {
    const db = await getDb();
    await writeAuditLog(db, {
      actorId: session.uid,
      action: "auth.logout_everywhere",
      entity: "admin",
      entityId: session.uid,
    });
  }
  await destroyCurrentSession("admin");
  if (session) await logoutEverywhereFor("admin", session.uid);
  redirect("/admin/login");
}

/* ─────────────────────── guarded mutations ─────────────────────── */

export interface AdminActionResult {
  ok: boolean;
  message: string;
}

async function requireAdmin(permission: Permission) {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");
  if (!can(session, permission)) {
    return null;
  }
  return session;
}

/** Order fulfillment transition — orders:manage, audited. */
export async function transitionOrderAction(input: {
  orderId: string;
  toStatus: string;
  note?: string;
}): Promise<AdminActionResult> {
  const session = await requireAdmin("orders:manage");
  if (!session) return { ok: false, message: "Permission denied" };

  const parsed = orderTransitionSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Invalid input" };

  const db = await getDb();
  const result = await changeFulfillmentStatus(
    db,
    parsed.data.orderId,
    parsed.data.toStatus,
    session.uid,
    parsed.data.note ?? null,
  );
  await writeAuditLog(db, {
    actorId: session.uid,
    action: result.ok ? "order.status_changed" : "order.status_change_rejected",
    entity: "order",
    entityId: parsed.data.orderId,
    diffJson: JSON.stringify({ to: parsed.data.toStatus, ok: result.ok }),
  });
  if (result.ok) revalidatePath("/admin");
  return result.ok
    ? { ok: true, message: `Order → ${parsed.data.toStatus}` }
    : { ok: false, message: `Invalid transition: ${result.message}` };
}

/** Mobile-banking payment verification — orders:manage, audited. */
export async function verifyPaymentAction(input: {
  paymentId: string;
}): Promise<AdminActionResult> {
  const session = await requireAdmin("orders:manage");
  if (!session) return { ok: false, message: "Permission denied" };

  const parsed = paymentVerifySchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Invalid input" };

  const db = await getDb();
  const result = await verifyPayment(db, parsed.data.paymentId, session.uid);
  await writeAuditLog(db, {
    actorId: session.uid,
    action: "payment.verified",
    entity: "payment",
    entityId: parsed.data.paymentId,
    diffJson: JSON.stringify({ orderId: result.ok ? result.orderId : null }),
  });
  if (result.ok) revalidatePath("/admin");
  return result.ok
    ? { ok: true, message: "Payment verified" }
    : { ok: false, message: result.message };
}

/** Form-friendly wrappers (server-action forms pass FormData). */
export async function transitionOrderFormAction(formData: FormData): Promise<void> {
  await transitionOrderAction({
    orderId: String(formData.get("orderId") ?? ""),
    toStatus: String(formData.get("toStatus") ?? ""),
    note: (formData.get("note") as string) || undefined,
  });
}

export async function verifyPaymentFormAction(formData: FormData): Promise<void> {
  await verifyPaymentAction({ paymentId: String(formData.get("paymentId") ?? "") });
}
