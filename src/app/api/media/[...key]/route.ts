/**
 * Media route — serves R2 (MEDIA bucket) objects: product images, category
 * images, brand logos, admin uploads. Keys are R2 object keys (e.g.
 * "products/urban-runner/black-1.webp"); the storefront references them as
 * /api/media/<key>.
 *
 * Hardened: allow-listed content types, path traversal rejected, immutable-
 * style caching keyed on the R2 ETag, and a sandboxing CSP on every response
 * so a malicious SVG/PDF upload can never execute in the site's origin.
 */
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getCloudflareContext } from "@/lib/env";
import { flatShoeScene, publicAssetFor } from "@/lib/media/fixture";

const CONTENT_TYPES: Record<string, string> = {
  webp: "image/webp",
  avif: "image/avif",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  gif: "image/gif",
  svg: "image/svg+xml",
  ico: "image/x-icon",
  pdf: "application/pdf",
};

const CACHE_CONTROL = "public, max-age=86400, stale-while-revalidate=604800";

/** "products/a/b.webp" → "image/webp"; unknown extension → null (rejected). */
function contentTypeFor(key: string): string | null {
  const ext = key.slice(key.lastIndexOf(".") + 1).toLowerCase();
  return CONTENT_TYPES[ext] ?? null;
}

function sanitizeKey(segments: string[]): string | null {
  const key = segments.map(decodeURIComponent).join("/");
  if (
    key.length === 0 ||
    key.length > 512 ||
    key.includes("..") ||
    key.includes("\0") ||
    key.startsWith("/") ||
    key.endsWith("/")
  ) {
    return null;
  }
  return key;
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ key: string[] }> },
) {
  const { key: segments } = await params;
  const key = sanitizeKey(segments ?? []);
  if (!key) return new NextResponse(null, { status: 400 });

  const type = contentTypeFor(key);
  if (!type) return new NextResponse(null, { status: 415 });

  const { env } = await getCloudflareContext();
  const object = await env.MEDIA.get(key);

  if (!object) {
    // 1) Bundled brand photos ship with the repo — stream them through the
    //    ASSETS binding (a redirect hangs some browser contexts, so the
    //    bytes are served from this route instead).
    const bundled = publicAssetFor(key);
    if (bundled && env.ASSETS) {
      const assetRes = await env.ASSETS.fetch(new Request(new URL(bundled, request.url)));
      if (assetRes.ok && assetRes.body) {
        return new Response(assetRes.body, {
          status: 200,
          headers: {
            "Content-Type": assetRes.headers.get("Content-Type") ?? type,
            "Cache-Control": CACHE_CONTROL,
            ETag: assetRes.headers.get("ETag") ?? `"bundled-${key}"`,
            "X-Content-Type-Options": "nosniff",
            "Content-Security-Policy": "default-src 'none'; sandbox",
          },
        });
      }
    }

    // 2) Outside production, unuploaded product keys render a deterministic
    //    flat scene so the storefront never shows a broken layout. Admin
    //    uploads replace these the moment a real object exists.
    const scene =
      env.APP_ENV !== "production" ? flatShoeScene(key) : null;
    if (scene) {
      return new NextResponse(scene, {
        status: 200,
        headers: {
          "Content-Type": "image/svg+xml",
          "Cache-Control": CACHE_CONTROL,
          "X-Content-Type-Options": "nosniff",
          "Content-Security-Policy": "default-src 'none'; sandbox",
        },
      });
    }
    return new NextResponse(null, { status: 404 });
  }

  const etag = object.httpEtag;
  if (request.headers.get("if-none-match") === etag) {
    return new NextResponse(null, {
      status: 304,
      headers: {
        ETag: etag,
        "Cache-Control": CACHE_CONTROL,
        "Content-Security-Policy": "default-src 'none'; sandbox",
      },
    });
  }

  return new NextResponse(object.body, {
    status: 200,
    headers: {
      "Content-Type": type,
      "Content-Length": String(object.size),
      ETag: etag,
      "Cache-Control": CACHE_CONTROL,
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
    },
  });
}
