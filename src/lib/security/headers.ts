/**
 * Security headers for every response, built in middleware.
 *
 * CSP: production uses a per-request nonce + 'strict-dynamic' for scripts
 * (NO script unsafe-inline); styles keep 'unsafe-inline' because React
 * inline style attributes (e.g. color swatch hex values) require it.
 * Dev needs 'unsafe-eval'/'unsafe-inline' for React refresh.
 */
export interface SecurityHeaderOptions {
  /** Per-request nonce for script-src (production). */
  nonce?: string;
  isProd: boolean;
}

const TURNSTILE_HOST = "https://challenges.cloudflare.com";

export function buildContentSecurityPolicy(opts: SecurityHeaderOptions): string {
  if (!opts.isProd) {
    // Development: React refresh/HMR needs eval + inline. Keep the same
    // frame/object restrictions so dev still catches CSP regressions.
    return [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob:",
      "font-src 'self'",
      "connect-src 'self'",
      `frame-src ${TURNSTILE_HOST}`,
      `script-src-elem 'self' 'unsafe-inline' ${TURNSTILE_HOST}`,
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "object-src 'none'",
    ].join("; ");
  }

  const scriptSrc = [
    "'self'",
    opts.nonce ? `'nonce-${opts.nonce}'` : "",
    "'strict-dynamic'",
    // strict-dynamic disables host allowlists for scripts; Turnstile loads
    // itself via the nonce'd bootstrap in practice. Fallback host for
    // engines without strict-dynamic support:
    TURNSTILE_HOST,
  ]
    .filter(Boolean)
    .join(" ");

  return [
    "default-src 'self'",
    `script-src ${scriptSrc}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    "connect-src 'self'",
    `frame-src ${TURNSTILE_HOST}`,
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
    "upgrade-insecure-requests",
  ].join("; ");
}

export function securityHeaders(opts: SecurityHeaderOptions): Record<string, string> {
  return {
    "Content-Security-Policy": buildContentSecurityPolicy(opts),
    "Strict-Transport-Security": "max-age=63072000; includeSubDomains",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=()",
    "X-Frame-Options": "DENY",
  };
}

/** Extra headers for the whole /admin area: never cached, never indexed. */
export function adminHeaders(): Record<string, string> {
  return {
    "X-Robots-Tag": "noindex, nofollow",
    "Cache-Control": "no-store, max-age=0, must-revalidate",
  };
}

/** Reads/creates the per-request nonce and mirrors it for Next.js. */
export function nonceFromRequest(request: Request): string {
  const existing = request.headers.get("x-nonce");
  if (existing) return existing;
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
}
