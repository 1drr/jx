import { getCloudflareContext } from "@/lib/env";
import { getDb } from "@/lib/db";
import { getAdminSession } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";
import { assertSameOrigin } from "@/lib/security/csrf";
import { validateImageUpload } from "@/lib/storage/validation";
import { writeAuditLog } from "@/lib/db/repos/admin";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/**
 * Product image upload → R2 MEDIA. Guards, in order:
 * same-origin (CSRF) → admin session → products:manage permission →
 * upload validation (type whitelist, 5 MB cap, magic bytes) → R2 put → audit.
 */
export async function POST(request: Request): Promise<NextResponse> {
  try {
    assertSameOrigin(request);
  } catch {
    return NextResponse.json({ error: "cross_origin_rejected" }, { status: 403 });
  }

  const session = await getAdminSession();
  if (!session || !(can(session, "products:manage") || can(session, "content:manage"))) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const formData = await request.formData();
  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "missing_file" }, { status: 400 });
  }

  const verdict = await validateImageUpload(file);
  if (!verdict.ok) {
    return NextResponse.json({ error: verdict.reason }, { status: 400 });
  }

  const { env } = await getCloudflareContext();
  const bytes = new Uint8Array(await file.arrayBuffer());
  await env.MEDIA.put(verdict.key, bytes, {
    httpMetadata: { contentType: verdict.mime },
  });

  const db = await getDb();
  await writeAuditLog(db, {
    actorId: session.uid,
    action: "media.uploaded",
    entity: "media",
    entityId: verdict.key,
    diffJson: JSON.stringify({ size: file.size, mime: verdict.mime }),
  });

  return NextResponse.json({ ok: true, key: verdict.key });
}
