"use server";

/**
 * Demo-data admin actions. Purge is OWNER-only (settings:manage is held by
 * the owner role exclusively), requires an explicit confirmation field and
 * writes an audit-log entry — the storefront never shows demo markers.
 */
import { revalidatePath } from "next/cache";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { getDb } from "@/lib/db";
import { getAdminSession } from "@/lib/auth/session";
import { requirePermission } from "@/lib/auth/permissions";
import { writeAuditLog } from "@/lib/db/repos/admin";
import { demoCounts, purgeDemoRows } from "@/lib/db/repos/demo";
import { saveColorImageRow } from "@/lib/db/repos/catalog";
import type { ActionState } from "@/lib/auth/content-actions";

/** Replace a color's demo placeholder images with an owner-uploaded photo. */
export async function saveColorImageAction(
	_prev: ActionState,
	formData: FormData,
): Promise<ActionState> {
	const session = await getAdminSession();
	if (!session) return { error: "forbidden" };
	requirePermission(session, "products:manage");

	const productId = String(formData.get("productId") ?? "");
	const colorId = String(formData.get("colorId") ?? "");
	const key = String(formData.get("imageKey") ?? "").trim();
	if (!productId || !colorId || !key) return { error: "missing_fields" };
	if (!/^[a-z0-9][a-z0-9/._-]+\.(webp|png|jpe?g|svg)$/i.test(key)) {
		return { error: "invalid_key" };
	}

	const db = await getDb();
	const { env } = await getCloudflareContext();
	const removed = await saveColorImageRow(db, productId, colorId, key);
	// The replaced demo placeholders' objects are no longer referenced.
	for (const oldKey of removed) {
		if (!oldKey.startsWith("products/")) continue;
		await env.MEDIA.delete(oldKey);
	}

	revalidatePath(`/admin/products/${productId}`);
	revalidatePath(`/products`);
	return { ok: true, message: "saved" };
}

/** Remove ALL demo data (owner only) — rows + their R2 objects + audit. */
export async function removeDemoDataAction(
	_prev: ActionState,
	formData: FormData,
): Promise<ActionState> {
	const session = await getAdminSession();
	if (!session) return { error: "forbidden" };
	requirePermission(session, "settings:manage");

	if (String(formData.get("confirm") ?? "") !== "DELETE") {
		return { error: "confirm_required" };
	}

	const db = await getDb();
	const counts = await demoCounts(db);
	const keys = await purgeDemoRows(db);

	const { env } = await getCloudflareContext();
	for (const key of keys) {
		await env.MEDIA.delete(key);
	}

	writeAuditLog(db, {
		actorId: session.uid,
		action: "demo.purged",
		entity: "system",
		entityId: "demo-data",
		diffJson: JSON.stringify({
			products: counts.products,
			images: counts.images,
			reviews: counts.reviews,
			sections: counts.sections,
			r2Objects: keys.length,
		}),
	});

	revalidatePath("/admin", "layout");
	revalidatePath("/", "layout");
	return { ok: true, message: "purged" };
}
