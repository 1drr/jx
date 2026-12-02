"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getAdminSession } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";
import { getDb } from "@/lib/db";
import { changeFulfillmentStatus } from "@/lib/db/repos/orders";
import type { ActionState } from "@/lib/auth/content-actions";
import type { FulfillmentStatus } from "@/lib/db/schema";

/**
 * Admin order transitions — permission-gated (orders:manage) wrappers
 * around the repo's validated state machine. Legal transitions and
 * cancel-restocking live in the repo; this only checks the session.
 */

const StatusSchema = z.object({
  orderId: z.string().min(6).max(64),
  toStatus: z.enum([
    "confirmed",
    "processing",
    "packed",
    "shipped",
    "out_for_delivery",
    "delivered",
    "cancelled",
    "returned",
  ]),
  note: z.string().trim().max(200).optional(),
});

export async function updateOrderStatusAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const session = await getAdminSession();
    if (!session || !can(session, "orders:manage")) return { error: "forbidden" };
    const parsed = StatusSchema.safeParse({
      orderId: String(formData.get("orderId") ?? ""),
      toStatus: String(formData.get("toStatus") ?? ""),
      note: String(formData.get("note") ?? "").trim() || undefined,
    });
    if (!parsed.success) return { error: "bad_input" };
    const db = await getDb();
    const result = await changeFulfillmentStatus(
      db,
      parsed.data.orderId,
      parsed.data.toStatus as FulfillmentStatus,
      session.uid,
      parsed.data.note ?? null,
    );
    if (!result.ok) return { error: result.code };
    revalidatePath("/admin/orders");
    return { ok: true, message: "status_updated" };
  } catch (error) {
    return { error: String(error).includes("forbidden") ? "forbidden" : "server_error" };
  }
}
