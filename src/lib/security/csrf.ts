/**
 * CSRF protection for route handlers. Next.js Server Actions already
 * reject cross-origin posts (framework-level Origin/Host check); route
 * handlers (POST/PATCH/DELETE under /api) get this explicit check.
 */
const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

function allowedHosts(request: Request): string[] {
  const hosts: string[] = [];
  const host = request.headers.get("host");
  if (host) hosts.push(host);
  const forwarded = request.headers.get("x-forwarded-host");
  if (forwarded) hosts.push(...forwarded.split(",").map((h) => h.trim()));
  return hosts;
}

/**
 * Throws on cross-origin state-changing requests: the Origin header (when
 * present) must match the serving host. Requests without Origin (curl,
 * same-origin form posts from older agents) fall through to the host check
 * only when no Origin exists — same-origin fetch always sends Origin.
 */
export function assertSameOrigin(request: Request): void {
  if (SAFE_METHODS.has(request.method)) return;
  const origin = request.headers.get("origin");
  if (!origin) return; // non-browser clients; auth/permission checks still apply
  const hosts = allowedHosts(request);
  if (hosts.length === 0) return;
  let originHost: string;
  try {
    originHost = new URL(origin).host;
  } catch {
    throw new Error("CSRF_CHECK_FAILED");
  }
  if (!hosts.includes(originHost)) {
    throw new Error("CSRF_CHECK_FAILED");
  }
}

/** Client IP for rate limiting (Workers set CF-Connecting-IP). */
export function clientIp(request: Request): string | null {
  return (
    request.headers.get("cf-connecting-ip") ??
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    null
  );
}
