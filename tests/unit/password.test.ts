import { describe, expect, it } from "vitest";
import { randomBytes, scryptSync } from "node:crypto";
import {
  hashPassword,
  passwordNeedsUpgrade,
  verifyPassword,
} from "@/lib/auth/password";

describe("password hashing (PBKDF2 via Web Crypto)", () => {
  it("hashes and verifies", async () => {
    const stored = await hashPassword("correct horse battery staple");
    // pbkdf2$<iterations>$<saltB64(16B)>$<hashB64(32B)>
    const [scheme, iter, saltB64, hashB64] = stored.split("$");
    expect(scheme).toBe("pbkdf2");
    expect(iter).toBe("600000");
    expect(saltB64).toMatch(/^[A-Za-z0-9+/]{22}==$/); // 16 bytes
    expect(hashB64).toMatch(/^[A-Za-z0-9+/]{43}=$/); // 32 bytes
    expect(await verifyPassword("correct horse battery staple", stored)).toBe(true);
    expect(await verifyPassword("wrong password", stored)).toBe(false);
    expect(passwordNeedsUpgrade(stored)).toBe(false);
  });

  it("verifies legacy scrypt hashes and flags them for upgrade", async () => {
    const salt = randomBytes(16);
    const hash = scryptSync("legacy-password", salt, 64);
    const legacy = `scrypt$16384$${salt.toString("hex")}$${hash.toString("hex")}`;
    expect(await verifyPassword("legacy-password", legacy)).toBe(true);
    expect(await verifyPassword("wrong", legacy)).toBe(false);
    expect(passwordNeedsUpgrade(legacy)).toBe(true);
  });

  it("salts every hash uniquely", async () => {
    const a = await hashPassword("same-password");
    const b = await hashPassword("same-password");
    expect(a).not.toBe(b);
  });

  it("rejects malformed stored hashes", async () => {
    expect(await verifyPassword("x", "garbage")).toBe(false);
    expect(await verifyPassword("x", "bcrypt$1$ab$cd")).toBe(false);
  });
});
