#!/usr/bin/env node
/** Reset the production owner-admin password to the ADMIN_PASSWORD in
 * .env.deploy (PBKDF2-HMAC-SHA256, same scheme as src/lib/auth/password.ts).
 * Usage: node scripts/reset-prod-admin.mjs
 */
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { webcrypto as crypto } from "node:crypto";

const root = new URL("..", import.meta.url).pathname;
const env = Object.fromEntries(
  readFileSync(`${root}/.env.deploy`, "utf-8")
    .split("\n")
    .filter((l) => l.includes("="))
    .map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).trim()]),
);
const password = env.ADMIN_PASSWORD.normalize("NFKC");
const iterations = 600_000;
const salt = crypto.getRandomValues(new Uint8Array(16));

const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations }, key, 256);
const b64 = (bytes) => Buffer.from(bytes).toString("base64");
const stored = `pbkdf2$${iterations}$${b64(salt)}$${b64(new Uint8Array(bits))}`;

execFileSync("npx", ["wrangler", "d1", "execute", "DB", "--env", "production", "--remote", "-y", "--command",
  `UPDATE admin_users SET password_hash='${stored.replace(/'/g, "''")}' WHERE email='admin@jutaghor.test';`], {
  cwd: root,
  stdio: ["ignore", "pipe", "pipe"],
  env: { ...process.env, CLOUDFLARE_API_TOKEN: env.CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID: env.CLOUDFLARE_ACCOUNT_ID },
});
console.log("✓ production owner admin password reset (admin@jutaghor.test)");
