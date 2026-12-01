import { NextRequest, NextResponse } from "next/server";
import createIntlMiddleware from "next-intl/middleware";
import { routing } from "@/i18n/routing";
import { ADMIN_COOKIE } from "@/lib/auth/session";
import {
  adminHeaders,
  nonceFromRequest,
  securityHeaders,
} from "@/lib/security/headers";

// Next.js 16: middleware.ts is now proxy.ts (same signature/semantics).
const intlMiddleware = createIntlMiddleware(routing);

/** Strip the locale prefix to get the bare app path. */
function barePath(pathname: string): string {
  return pathname.replace(/^\/(?:bn|en)(?=\/|$)/, "");
}

function localePrefix(pathname: string, bare: string): string {
  return pathname.slice(0, pathname.length - bare.length);
}

export default async function proxy(request: NextRequest) {
  const nonce = nonceFromRequest(request);
  const isProd = process.env.NODE_ENV === "production";
  const headers = securityHeaders({ nonce, isProd });

  // Next.js reads the CSP request header and applies the nonce to its own
  // bootstrap scripts — set both the nonce and the policy on the request.
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("content-security-policy", headers["Content-Security-Policy"]!);

  const { pathname } = request.nextUrl;
  const bare = barePath(pathname);
  const isAdminArea = bare === "/admin" || bare.startsWith("/admin/");
  const isApi = bare === "/api" || bare.startsWith("/api/");

  // ── Admin gate (cheap check here; full session validation happens in the
  //    (panel) layout, actions and handlers — the cookie alone never grants
  //    access, it only avoids a pointless round trip).
  if (isAdminArea && bare !== "/admin/login" && !request.cookies.get(ADMIN_COOKIE)) {
    const url = request.nextUrl.clone();
    url.pathname = `${localePrefix(pathname, bare)}/admin/login`;
    const redirect = NextResponse.redirect(url);
    applyHeaders(redirect, { ...headers, ...adminHeaders() });
    return redirect;
  }

  const response = isApi
    ? NextResponse.next({ request: { headers: requestHeaders } })
    : intlMiddleware(new NextRequest(request, { headers: requestHeaders }));

  applyHeaders(response, headers);
  if (isAdminArea) applyHeaders(response, adminHeaders());
  return response;
}

function applyHeaders(response: NextResponse, headers: Record<string, string>): void {
  for (const [key, value] of Object.entries(headers)) {
    response.headers.set(key, value);
  }
}

export const config = {
  // Run on everything except Next internals and static files; /api is
  // included so route handlers also carry the security headers.
  matcher: ["/((?!_next|_vercel|.*\\..*).*)"],
};
