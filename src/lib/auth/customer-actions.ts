"use server";

/**
 * Optional customer accounts. Guest checkout remains the default; accounts
 * (email + password) exist purely so customers can see their order history.
 * Security mirrors the admin flow: PBKDF2 hashing, KV rate limiting +
 * lockout, Turnstile, audited-where-sensitive, separate cookie/audience.
 *
 * Guest upgrade: a guest row sharing the email (phone-only identity) is
 * upgraded in place, so any earlier orders linked to that customer id stay
 * in the new account's history.
 */
import { and, eq, isNotNull } from "drizzle-orm";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { getCloudflareContext } from "@/lib/env";
import { getDb } from "@/lib/db";
import { customers } from "@/lib/db/schema";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import {
  createSessionFor,
  destroyCurrentSession,
  getCustomerSession,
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
import {
  loginSchema,
  registerSchema,
} from "@/lib/validation/schemas";
import { mergeSessionCart } from "@/lib/db/repos/cart";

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

/* ─────────────────────────── register ─────────────────────────── */

export interface CustomerAuthState {
  error?:
    | "invalid"
    | "exists"
    | "phone_exists"
    | "locked"
    | "rate_limited"
    | "turnstile"
    | "server";
  retryAfterSec?: number;
}

export async function registerCustomerAction(
  _prev: CustomerAuthState,
  formData: FormData,
): Promise<CustomerAuthState> {
  const parsed = registerSchema.safeParse({
    name: formData.get("name") ?? "",
    phone: formData.get("phone") ?? "",
    email: formData.get("email") ?? "",
    password: formData.get("password") ?? "",
    turnstileToken: (formData.get("turnstileToken") ?? "") || undefined,
  });
  if (!parsed.success) return { error: "invalid" };

  const { name, phone, email, password, turnstileToken } = parsed.data;
  const store = await kv();
  const ip = await requestIp();

  const ipLimit = await slidingWindowRateLimit(
    store,
    `rl:register:ip:${ip ?? "unknown"}`,
    { limit: 5, windowSec: 15 * 60 },
  );
  if (!ipLimit.allowed) return { error: "rate_limited", retryAfterSec: ipLimit.retryAfterSec };

  const turnstile = await verifyTurnstile(await turnstileSecret(), turnstileToken, ip);
  if (!turnstile.ok) return { error: "turnstile" };

  const db = await getDb();

  // Existing account with this email? (Guest rows are upgraded instead.)
  const byEmail = await db
    .select()
    .from(customers)
    .where(and(eq(customers.email, email), isNotNull(customers.passwordHash)))
    .get();
  if (byEmail) return { error: "exists" };

  // Phone is the identity key: a guest with this phone is upgraded.
  const byPhone = await db
    .select()
    .from(customers)
    .where(eq(customers.phone, phone))
    .get();
  if (byPhone && byPhone.passwordHash) return { error: "phone_exists" };

  const passwordHash = await hashPassword(password);
  let customerId: string;
  if (byPhone) {
    // Upgrade in place → order history survives.
    const clash = await db
      .select({ id: customers.id })
      .from(customers)
      .where(and(eq(customers.email, email), isNotNull(customers.passwordHash)))
      .get();
    if (clash) return { error: "exists" };
    await db
      .update(customers)
      .set({ name, email, passwordHash })
      .where(eq(customers.id, byPhone.id))
      .run();
    customerId = byPhone.id;
  } else {
    const inserted = await db
      .insert(customers)
      .values({ name, phone, email, passwordHash })
      .onConflictDoNothing()
      .returning()
      .get();
    if (!inserted) return { error: "phone_exists" };
    customerId = inserted.id;
  }

  // Merge the guest session cart into the new account.
  const jar = await (await import("next/headers")).cookies();
  const sessionId = jar.get("jg_session")?.value;
  if (sessionId) {
    await mergeSessionCart(db, sessionId, customerId);
  }

  await createSessionFor("customer", {
    uid: customerId,
    email,
    name,
  });
  revalidatePath("/account");
  redirect("/account");
}

/* ─────────────────────────── login ─────────────────────────── */

export async function loginCustomerAction(
  _prev: CustomerAuthState,
  formData: FormData,
): Promise<CustomerAuthState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email") ?? "",
    password: formData.get("password") ?? "",
    turnstileToken: (formData.get("turnstileToken") ?? "") || undefined,
  });
  if (!parsed.success) return { error: "invalid" };

  const { email, password, turnstileToken } = parsed.data;
  const emailKey = lockoutKeyFor(email);
  const store = await kv();
  const ip = await requestIp();

  const lock = await isLockedOut(store, `cust:${emailKey}`);
  if (lock.locked) return { error: "locked", retryAfterSec: lock.retryAfterSec };

  const ipLimit = await slidingWindowRateLimit(
    store,
    `rl:custlogin:ip:${ip ?? "unknown"}`,
    { limit: 10, windowSec: 5 * 60 },
  );
  if (!ipLimit.allowed) return { error: "rate_limited", retryAfterSec: ipLimit.retryAfterSec };

  const turnstile = await verifyTurnstile(await turnstileSecret(), turnstileToken, ip);
  if (!turnstile.ok) return { error: "turnstile" };

  const db = await getDb();
  const customer = await db
    .select()
    .from(customers)
    .where(and(eq(customers.email, email), isNotNull(customers.passwordHash)))
    .get();

  const ok = customer
    ? await verifyPassword(password, customer.passwordHash!)
    : false;
  if (!customer || !ok) {
    const after = await recordLoginFailure(store, `cust:${emailKey}`);
    return after.locked
      ? { error: "locked", retryAfterSec: after.retryAfterSec }
      : { error: "invalid" };
  }

  await clearLoginFailures(store, `cust:${emailKey}`);
  await createSessionFor("customer", {
    uid: customer.id,
    email: customer.email ?? email,
    name: customer.name,
  });

  // Guest cart → account cart.
  const jar = await (await import("next/headers")).cookies();
  const sessionId = jar.get("jg_session")?.value;
  if (sessionId) await mergeSessionCart(db, sessionId, customer.id);

  revalidatePath("/account");
  redirect("/account");
}

/* ─────────────────────────── logout ─────────────────────────── */

export async function logoutCustomerAction(): Promise<void> {
  await destroyCurrentSession("customer");
  redirect("/account/login");
}

/** Current customer (null = guest) for the storefront header. */
export async function getCurrentCustomer() {
  return getCustomerSession();
}
