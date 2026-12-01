import { describe, expect, it } from "vitest";
import {
  clearLoginFailures,
  DEFAULT_LOCKOUT,
  isLockedOut,
  lockoutKeyFor,
  recordLoginFailure,
  slidingWindowRateLimit,
  type RateLimitKv,
} from "@/lib/security/rate-limit";

/** Minimal KV mock backed by a Map (values + TTLs ignored — prune logic is in-code). */
function mockKv() {
  const store = new Map<string, string>();
  const kv: RateLimitKv = {
    async get(key) {
      return store.get(key) ?? null;
    },
    async put(key, value) {
      store.set(key, value);
    },
    async delete(key) {
      store.delete(key);
    },
  };
  return { kv, store };
}

describe("slidingWindowRateLimit", () => {
  it("allows up to the limit, then blocks with retryAfter", async () => {
    const { kv } = mockKv();
    const t0 = 1_000_000;
    const opts = { limit: 3, windowSec: 60 };

    for (let i = 0; i < 3; i++) {
      const r = await slidingWindowRateLimit(kv, "k", opts, t0 + i);
      expect(r.allowed, `attempt ${i + 1}`).toBe(true);
    }
    const blocked = await slidingWindowRateLimit(kv, "k", opts, t0 + 3);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSec).toBeGreaterThan(0);
    expect(blocked.retryAfterSec).toBeLessThanOrEqual(60);
  });

  it("frees up capacity as events age out of the window", async () => {
    const { kv } = mockKv();
    const t0 = 2_000_000;
    const opts = { limit: 2, windowSec: 60 };
    await slidingWindowRateLimit(kv, "k", opts, t0);
    await slidingWindowRateLimit(kv, "k", opts, t0 + 1);
    expect((await slidingWindowRateLimit(kv, "k", opts, t0 + 2)).allowed).toBe(false);

    // After the window passes, both events are pruned → allowed again.
    const later = await slidingWindowRateLimit(kv, "k", opts, t0 + 61);
    expect(later.allowed).toBe(true);
    expect(later.remaining).toBe(1);
  });

  it("blocked attempts do not extend the lockout", async () => {
    const { kv } = mockKv();
    const t0 = 3_000_000;
    const opts = { limit: 1, windowSec: 100 };
    await slidingWindowRateLimit(kv, "k", opts, t0);
    const first = await slidingWindowRateLimit(kv, "k", opts, t0 + 10);
    const second = await slidingWindowRateLimit(kv, "k", opts, t0 + 20);
    // Retry window stays anchored to the FIRST event: it shrinks as time
    // passes instead of being pushed out by the blocked retries.
    expect(first.retryAfterSec).toBe(90);
    expect(second.retryAfterSec).toBe(80);
    expect(second.retryAfterSec).toBeLessThan(first.retryAfterSec);
  });
});

describe("login lockout", () => {
  it("locks after maxFailures inside the window", async () => {
    const { kv } = mockKv();
    const t0 = 5_000_000;
    const key = lockoutKeyFor("Owner@Jutaghor.TEST");
    expect(key).toBe("owner@jutaghor.test");

    for (let i = 0; i < DEFAULT_LOCKOUT.maxFailures - 1; i++) {
      const state = await recordLoginFailure(kv, key, DEFAULT_LOCKOUT, t0 + i);
      expect(state.locked, `failure ${i + 1}`).toBe(false);
    }
    const final = await recordLoginFailure(kv, key, DEFAULT_LOCKOUT, t0 + 99);
    expect(final.locked).toBe(true);
    expect(final.retryAfterSec).toBe(DEFAULT_LOCKOUT.lockoutSec);
  });

  it("isLockedOut blocks and reports remaining seconds", async () => {
    const { kv } = mockKv();
    const t0 = 6_000_000;
    for (let i = 0; i < DEFAULT_LOCKOUT.maxFailures; i++) {
      await recordLoginFailure(kv, "a@b.c", DEFAULT_LOCKOUT, t0 + i);
    }
    const state = await isLockedOut(kv, "a@b.c", t0 + 100);
    expect(state.locked).toBe(true);
    expect(state.retryAfterSec).toBeGreaterThan(0);
    expect(state.retryAfterSec).toBeLessThanOrEqual(DEFAULT_LOCKOUT.lockoutSec);
  });

  it("expired lockouts self-clear", async () => {
    const { kv } = mockKv();
    const t0 = 7_000_000;
    for (let i = 0; i < DEFAULT_LOCKOUT.maxFailures; i++) {
      await recordLoginFailure(kv, "a@b.c", DEFAULT_LOCKOUT, t0 + i);
    }
    // Lock engages at the LAST failure (t0 + maxFailures - 1) → expiry from there.
    const lockEngagedAt = t0 + DEFAULT_LOCKOUT.maxFailures - 1;
    const after = await isLockedOut(kv, "a@b.c", lockEngagedAt + DEFAULT_LOCKOUT.lockoutSec + 1);
    expect(after.locked).toBe(false);
  });

  it("clearLoginFailures resets the counter and lock", async () => {
    const { kv } = mockKv();
    const t0 = 8_000_000;
    for (let i = 0; i < DEFAULT_LOCKOUT.maxFailures; i++) {
      await recordLoginFailure(kv, "a@b.c", DEFAULT_LOCKOUT, t0 + i);
    }
    await clearLoginFailures(kv, "a@b.c");
    expect((await isLockedOut(kv, "a@b.c", t0 + 10)).locked).toBe(false);
    // A fresh failure cycle is required to lock again.
    const next = await recordLoginFailure(kv, "a@b.c", DEFAULT_LOCKOUT, t0 + 20);
    expect(next.locked).toBe(false);
  });

  it("failures older than the window no longer count toward lockout", async () => {
    const { kv } = mockKv();
    const t0 = 9_000_000;
    for (let i = 0; i < DEFAULT_LOCKOUT.maxFailures - 1; i++) {
      await recordLoginFailure(kv, "a@b.c", DEFAULT_LOCKOUT, t0 + i);
    }
    // All previous failures have aged out.
    const fresh = await recordLoginFailure(
      kv,
      "a@b.c",
      DEFAULT_LOCKOUT,
      t0 + DEFAULT_LOCKOUT.windowSec + 5,
    );
    expect(fresh.locked).toBe(false);
  });
});
