/**
 * Cloudflare Turnstile server-side verification. The widget script and
 * site key come from the server (no NEXT_PUBLIC needed); the client
 * component renders the challenge and posts the token with the form.
 *
 * Fail-closed policy: with TURNSTILE_SECRET_KEY configured, every login /
 * checkout / contact submission must carry a valid token. With NO secret
 * configured the check is skipped — but only outside production; a
 * production deployment without Turnstile configured refuses protected
 * submissions rather than silently shipping without bot protection.
 */

interface TurnstileResponse {
  success: boolean;
  "error-codes"?: string[];
}

export async function verifyTurnstile(
  secret: string | undefined,
  token: string | undefined,
  remoteIp?: string | null,
): Promise<{ ok: boolean; reason?: string }> {
  if (!secret) {
    // No secret configured: allowed outside production only.
    const appEnv = (globalThis as { APP_ENV?: string }).APP_ENV;
    if (appEnv === "production") {
      return { ok: false, reason: "Turnstile is not configured" };
    }
    return { ok: true, reason: "dev-no-secret" };
  }
  if (!token) return { ok: false, reason: "missing-token" };

  const body = new FormData();
  body.set("secret", secret);
  body.set("response", token);
  if (remoteIp) body.set("remoteip", remoteIp);

  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body,
    });
    if (!res.ok) return { ok: false, reason: `verify-http-${res.status}` };
    const data = (await res.json()) as TurnstileResponse;
    return data.success
      ? { ok: true }
      : { ok: false, reason: (data["error-codes"] ?? ["invalid"]).join(",") };
  } catch {
    return { ok: false, reason: "verify-network-error" };
  }
}
