import { randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scrypt = promisify(scryptCb) as (
  password: string,
  salt: Buffer,
  keylen: number,
) => Promise<Buffer>;

const N = 16384;
const KEYLEN = 64;

/**
 * scrypt password hashing, usable in Workers (nodejs_compat) and Node.
 * Stored format: "scrypt$16384$<saltHex>$<hashHex>".
 */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const hash = await scrypt(password.normalize("NFKC"), salt, KEYLEN);
  return `scrypt$${N}$${salt.toString("hex")}$${hash.toString("hex")}`;
}

/** Constant-time verification of a password against a stored hash. */
export async function verifyPassword(
  password: string,
  stored: string,
): Promise<boolean> {
  const parts = stored.split("$");
  if (parts.length !== 4 || parts[0] !== "scrypt") return false;
  const salt = Buffer.from(parts[2]!, "hex");
  const expected = Buffer.from(parts[3]!, "hex");
  const actual = await scrypt(password.normalize("NFKC"), salt, expected.length);
  return timingSafeEqual(actual, expected);
}
