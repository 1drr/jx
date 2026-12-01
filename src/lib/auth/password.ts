/**
 * Password hashing for admin AND customer accounts.
 *
 * Primary KDF: PBKDF2-HMAC-SHA256 via Web Crypto (native in Workers and
 * Node ≥18) with a per-user random salt and high iteration count.
 * OWASP-recommended 600,000 iterations by default (override with the
 * PBKDF2_ITERATIONS env var if a CPU-limited plan requires it).
 *
 * Stored format: "pbkdf2$<iterations>$<saltB64>$<hashB64>".
 * Legacy format "scrypt$<N>$<saltHex>$<hashHex>" (from the first seed) is
 * still VERIFIED (constant-time) so existing accounts keep working; those
 * accounts are transparently upgraded to PBKDF2 on next login.
 */
const PBKDF2_ITERATIONS_DEFAULT = 600_000;
const HASH_BITS = 256; // 256-bit derived key

function iterations(): number {
  const env = (globalThis as { PBKDF2_ITERATIONS?: string }).PBKDF2_ITERATIONS;
  const parsed = env ? Number.parseInt(env, 10) : NaN;
  return Number.isFinite(parsed) && parsed >= 100_000
    ? parsed
    : PBKDF2_ITERATIONS_DEFAULT;
}

const encoder = new TextEncoder();

function toB64(bytes: ArrayBuffer | Uint8Array): string {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let s = "";
  for (const byte of b) s += String.fromCharCode(byte);
  return btoa(s);
}

function fromB64(s: string): Uint8Array {
  const raw = atob(s);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

/** Constant-time byte comparison (no early exit on mismatch). */
export function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i]! ^ b[i]!;
  return diff === 0;
}

async function pbkdf2DerivedBits(
  password: string,
  salt: Uint8Array,
  iterations: number,
): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password.normalize("NFKC")),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: salt as BufferSource, iterations },
    key,
    HASH_BITS,
  );
  return new Uint8Array(bits);
}

/** Hash a password for storage. Fresh random salt every call. */
export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iter = iterations();
  const hash = await pbkdf2DerivedBits(password, salt, iter);
  return `pbkdf2$${iter}$${toB64(salt)}$${toB64(hash)}`;
}

/** Constant-time verification. Accepts pbkdf2 (current) and scrypt (legacy). */
export async function verifyPassword(
  password: string,
  stored: string,
): Promise<boolean> {
  const parts = stored.split("$");
  if (parts.length !== 4) return false;
  const [scheme, p1, p2, p3] = parts as [string, string, string, string];

  if (scheme === "pbkdf2") {
    const iter = Number.parseInt(p1, 10);
    if (!Number.isFinite(iter) || iter < 1) return false;
    const salt = fromB64(p2);
    const expected = fromB64(p3);
    const actual = await pbkdf2DerivedBits(password, salt, iter);
    return constantTimeEqual(actual, expected);
  }

  if (scheme === "scrypt") {
    // Legacy hashes from the initial seed — verified via node:crypto
    // (available under Workers nodejs_compat). Never used for NEW hashes.
    const { scryptSync, timingSafeEqual } = await import("node:crypto");
    try {
      const salt = Buffer.from(p2, "hex");
      const expected = Buffer.from(p3, "hex");
      const actual = scryptSync(password.normalize("NFKC"), salt, expected.length);
      return timingSafeEqual(actual, expected);
    } catch {
      return false;
    }
  }

  return false;
}

/**
 * True when a stored hash should be transparently re-hashed with the
 * current KDF/parameters after a successful login (legacy scrypt, or
 * PBKDF2 below the configured iteration floor).
 */
export function passwordNeedsUpgrade(stored: string): boolean {
  const parts = stored.split("$");
  if (parts[0] === "scrypt") return true;
  if (parts[0] !== "pbkdf2") return false;
  const iter = Number.parseInt(parts[1] ?? "0", 10);
  return !Number.isFinite(iter) || iter < iterations();
}
