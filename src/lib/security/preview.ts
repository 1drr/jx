/**
 * "Preview as customer" tokens — signed-ish, time-limited, stored in the
 * SESSIONS KV. A token grants reading DRAFT content (homepage sections,
 * pages) on the storefront for 30 minutes. The token value itself is random
 * (unguessable); KV is the single authority, so revocation == delete.
 */
import { randomBytes } from "node:crypto";
import { getCloudflareContext } from "@/lib/env";

const PREFIX = "content-preview:";
export const PREVIEW_TTL_SECONDS = 1800; // 30 minutes

async function sessionsKv(): Promise<KVNamespace | null> {
	try {
		const { env } = await getCloudflareContext();
		return env.SESSIONS ?? null;
	} catch {
		return null;
	}
}

/** Mint a fresh preview token (30-min TTL). */
export async function createPreviewToken(): Promise<string> {
	const token = randomBytes(24).toString("base64url");
	const kv = await sessionsKv();
	if (kv) {
		await kv.put(`${PREFIX}${token}`, "1", { expirationTtl: PREVIEW_TTL_SECONDS });
	}
	return token;
}

/** Is this token an active preview grant? */
export async function isPreviewTokenValid(token: string | undefined | null): Promise<boolean> {
	if (!token || token.length < 16 || token.length > 128) return false;
	const kv = await sessionsKv();
	if (!kv) return false;
	try {
		return (await kv.get(`${PREFIX}${token}`)) === "1";
	} catch {
		return false;
	}
}
