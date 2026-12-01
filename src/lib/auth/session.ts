/**
 * Server-side sessions in the SESSIONS KV namespace, used by both the
 * admin area and customer accounts (separate cookie + audience).
 *
 * Design:
 *  - The cookie carries a random 256-bit token (crypto.getRandomValues).
 *  - KV keys store SHA-256(token) — a KV dump never yields usable tokens.
 *  - Sliding expiry: each request may refresh the 8h idle TTL, throttled to
 *    one KV write per 5 minutes; absolute lifetime capped at 30 days.
 *  - "Log out everywhere": every session embeds a per-user version counter
 *    (`v:<aud>:<uid>`); bumping it instantly invalidates all sessions.
 */
import { cookies } from "next/headers";
import type { AdminRole } from "@/lib/auth/permissions";

export const ADMIN_COOKIE = "jg_admin";
export const CUSTOMER_COOKIE = "jg_cust";

const IDLE_TTL_SEC = 8 * 60 * 60; // 8 hours of inactivity
const ABS_TTL_SEC = 30 * 24 * 60 * 60; // 30-day absolute cap
const SLIDE_EVERY_SEC = 5 * 60; // throttle KV writes for sliding expiry
const VERSION_PREFIX = "v:";

export type SessionAudience = "admin" | "customer";

export interface SessionRecord {
  aud: SessionAudience;
  uid: string;
  /** role — admin sessions only */
  role?: AdminRole;
  email?: string;
  name?: string;
  /** per-user session version (logout-everywhere) */
  ver: string;
  /** issued at / last seen — unix seconds */
  iat: number;
  last: number;
}

type KvLike = {
  get(key: string): Promise<string | null>;
  put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>;
  delete(key: string): Promise<void>;
};

async function sha256Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function randomToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32)); // 256 bits
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function currentVersion(kv: KvLike, aud: SessionAudience, uid: string): Promise<string> {
  return (await kv.get(`${VERSION_PREFIX}${aud}:${uid}`)) ?? "0";
}

export async function createSession(
  kv: KvLike,
  input: Omit<SessionRecord, "ver" | "iat" | "last">,
): Promise<{ token: string; record: SessionRecord }> {
  const token = randomToken();
  const now = Math.floor(Date.now() / 1000);
  const record: SessionRecord = {
    ...input,
    ver: await currentVersion(kv, input.aud, input.uid),
    iat: now,
    last: now,
  };
  await kv.put(await sessionKey(token), JSON.stringify(record), {
    expirationTtl: IDLE_TTL_SEC,
  });
  return { token, record };
}

async function sessionKey(token: string): Promise<string> {
  return `s:${await sha256Hex(token)}`;
}

function parseRecord(raw: string | null): SessionRecord | null {
  if (!raw) return null;
  try {
    const rec = JSON.parse(raw) as SessionRecord;
    if (typeof rec.uid !== "string" || typeof rec.iat !== "number") return null;
    return rec;
  } catch {
    return null;
  }
}

export async function getSession(
  kv: KvLike,
  token: string | undefined,
): Promise<SessionRecord | null> {
  if (!token) return null;
  const now = Math.floor(Date.now() / 1000);
  const record = parseRecord(await kv.get(await sessionKey(token)));
  if (!record) return null;
  // Absolute lifetime cap.
  if (now - record.iat > ABS_TTL_SEC) {
    await destroySession(kv, token);
    return null;
  }
  // "Log out everywhere": version mismatch invalidates immediately.
  if (record.ver !== (await currentVersion(kv, record.aud, record.uid))) {
    await destroySession(kv, token);
    return null;
  }
  return record;
}

/** Sliding expiry: refresh the idle TTL (throttled) after activity. */
export async function touchSession(kv: KvLike, token: string): Promise<void> {
  if (!token) return;
  const key = await sessionKey(token);
  const record = parseRecord(await kv.get(key));
  if (!record) return;
  const now = Math.floor(Date.now() / 1000);
  if (now - record.last < SLIDE_EVERY_SEC) return;
  record.last = now;
  await kv.put(key, JSON.stringify(record), { expirationTtl: IDLE_TTL_SEC });
}

export async function destroySession(kv: KvLike, token: string | undefined): Promise<void> {
  if (!token) return;
  await kv.delete(await sessionKey(token));
}

/** Invalidates every session of one user across all devices. */
export async function logoutEverywhere(kv: KvLike, aud: SessionAudience, uid: string): Promise<void> {
  await kv.put(`${VERSION_PREFIX}${aud}:${uid}`, String(Math.floor(Date.now() / 1000)));
}

/* ─────────────────────── cookie plumbing ─────────────────────── */

const COOKIE_BASE = {
  httpOnly: true,
  secure: true,
  sameSite: "lax",
  path: "/",
} as const;

export async function setSessionCookie(name: string, token: string): Promise<void> {
  const jar = await cookies();
  jar.set(name, token, { ...COOKIE_BASE, maxAge: IDLE_TTL_SEC });
}

export async function clearSessionCookie(name: string): Promise<void> {
  const jar = await cookies();
  jar.set(name, "", { ...COOKIE_BASE, maxAge: 0 });
}

async function kvFromContext(): Promise<KvLike> {
  const { getCloudflareContext } = await import("@/lib/env");
  const { env } = await getCloudflareContext();
  return env.SESSIONS as unknown as KvLike;
}

export async function readCookieToken(name: string): Promise<string | undefined> {
  const jar = await cookies();
  return jar.get(name)?.value;
}

export async function getValidSession(
  aud: SessionAudience,
  cookieName: string,
): Promise<SessionRecord | null> {
  const kv = await kvFromContext();
  const token = await readCookieToken(cookieName);
  const record = await getSession(kv, token);
  if (!record || record.aud !== aud) return null;
  await touchSession(kv, token!);
  return record;
}

export async function createSessionFor(
  aud: SessionAudience,
  input: Omit<SessionRecord, "ver" | "iat" | "last" | "aud">,
): Promise<void> {
  const kv = await kvFromContext();
  const { token } = await createSession(kv, { aud, ...input });
  await setSessionCookie(aud === "admin" ? ADMIN_COOKIE : CUSTOMER_COOKIE, token);
}

export async function destroyCurrentSession(aud: SessionAudience): Promise<void> {
  const kv = await kvFromContext();
  const cookieName = aud === "admin" ? ADMIN_COOKIE : CUSTOMER_COOKIE;
  const token = await readCookieToken(cookieName);
  await destroySession(kv, token);
  await clearSessionCookie(cookieName);
}

export async function logoutEverywhereFor(aud: SessionAudience, uid: string): Promise<void> {
  const kv = await kvFromContext();
  await logoutEverywhere(kv, aud, uid);
  await destroyCurrentSession(aud);
}

/* ─────────────────────── admin helpers ─────────────────────── */

export interface AdminSession extends SessionRecord {
  role: AdminRole;
}

export async function getAdminSession(): Promise<AdminSession | null> {
  const record = await getValidSession("admin", ADMIN_COOKIE);
  return record && record.role ? (record as AdminSession) : null;
}

export async function getCustomerSession(): Promise<SessionRecord | null> {
  return getValidSession("customer", CUSTOMER_COOKIE);
}
