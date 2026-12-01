/**
 * Rate limiting + lockout on the KV namespace. KV is eventually
 * consistent and read-modify-write is not atomic, so this is an
 * APPROXIMATE sliding window — sufficient against credential stuffing at
 * shop scale; a Durable Object would be needed for strict guarantees.
 */

export interface RateLimitKv {
  get(key: string): Promise<string | null>;
  put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>;
  delete(key: string): Promise<void>;
}

export interface RateLimitOptions {
  /** Max events inside the sliding window. */
  limit: number;
  /** Window length in seconds. */
  windowSec: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  /** Seconds until the oldest event ages out (only when blocked). */
  retryAfterSec: number;
}

function parseEvents(raw: string | null): number[] {
  if (!raw) return [];
  try {
    const arr = JSON.parse(raw) as unknown;
    return Array.isArray(arr) ? arr.filter((t): t is number => typeof t === "number") : [];
  } catch {
    return [];
  }
}

/**
 * Sliding-window rate limiter. `now` is injectable for tests.
 * Events older than windowSec are pruned; a blocked call does NOT record
 * a new event (so waiters don't extend their own lockout).
 */
export async function slidingWindowRateLimit(
  kv: RateLimitKv,
  key: string,
  opts: RateLimitOptions,
  now = Math.floor(Date.now() / 1000),
): Promise<RateLimitResult> {
  const events = parseEvents(await kv.get(key)).filter((t) => t > now - opts.windowSec);

  if (events.length >= opts.limit) {
    const oldest = Math.min(...events);
    return {
      allowed: false,
      remaining: 0,
      retryAfterSec: Math.max(1, oldest + opts.windowSec - now),
    };
  }

  events.push(now);
  // TTL >= window keeps the key around just long enough; prune handles the rest.
  await kv.put(key, JSON.stringify(events), { expirationTtl: opts.windowSec });
  return { allowed: true, remaining: opts.limit - events.length, retryAfterSec: 0 };
}

/* ─────────────────────── login lockout ─────────────────────── */

export interface LockoutOptions {
  /** Failed attempts within windowSec before the lockout engages. */
  maxFailures: number;
  /** Failure counting window in seconds. */
  windowSec: number;
  /** Lockout duration in seconds once maxFailures is hit. */
  lockoutSec: number;
}

export const DEFAULT_LOCKOUT: LockoutOptions = {
  maxFailures: 5,
  windowSec: 15 * 60,
  lockoutSec: 15 * 60,
};

export interface LockoutState {
  locked: boolean;
  retryAfterSec: number;
}

export async function isLockedOut(
  kv: RateLimitKv,
  emailKey: string,
  now = Math.floor(Date.now() / 1000),
): Promise<LockoutState> {
  const raw = await kv.get(`lock:${emailKey}`);
  if (!raw) return { locked: false, retryAfterSec: 0 };
  const until = Number.parseInt(raw, 10);
  if (!Number.isFinite(until)) return { locked: false, retryAfterSec: 0 };
  if (until <= now) {
    await kv.delete(`lock:${emailKey}`);
    return { locked: false, retryAfterSec: 0 };
  }
  return { locked: true, retryAfterSec: until - now };
}

/**
 * Records one failed attempt; engages the lockout when the failure count
 * inside the window reaches maxFailures. Returns the (possibly new) state.
 */
export async function recordLoginFailure(
  kv: RateLimitKv,
  emailKey: string,
  opts: LockoutOptions = DEFAULT_LOCKOUT,
  now = Math.floor(Date.now() / 1000),
): Promise<LockoutState> {
  const failKey = `fail:${emailKey}`;
  const failures = parseEvents(await kv.get(failKey)).filter(
    (t) => t > now - opts.windowSec,
  );
  failures.push(now);
  await kv.put(failKey, JSON.stringify(failures), { expirationTtl: opts.windowSec });

  if (failures.length >= opts.maxFailures) {
    const until = now + opts.lockoutSec;
    await kv.put(`lock:${emailKey}`, String(until), { expirationTtl: opts.lockoutSec });
    await kv.delete(failKey); // lock replaces the counter
    return { locked: true, retryAfterSec: opts.lockoutSec };
  }
  return { locked: false, retryAfterSec: 0 };
}

/** Clears the failure counter after a successful login. */
export async function clearLoginFailures(kv: RateLimitKv, emailKey: string): Promise<void> {
  await kv.delete(`fail:${emailKey}`);
  await kv.delete(`lock:${emailKey}`);
}

/** Normalizes an identifier for rate-limit/lockout keys (lowercase, trimmed). */
export function lockoutKeyFor(email: string): string {
  return email.trim().toLowerCase();
}
