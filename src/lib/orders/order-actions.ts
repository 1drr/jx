"use server";

import { z } from "zod";
import { getDb } from "@/lib/db";
import { placeOrder } from "@/lib/db/repos/orders";
import type { CheckoutResult } from "@/lib/db/repos/orders";

/**
 * Checkout server actions — thin wrappers around the catalog order repo
 * (src/lib/db/repos/orders.ts), which owns the atomic placement, coupon
 * validation, shipping-zone fees and the stock guard. The client sends
 * variant ids + quantities only; every price/stock decision is server-side.
 */

const PhoneBd = z.string().trim().regex(/^01[3-9]\d{8}$/, "invalid_phone");

const PlaceOrderSchema = z.object({
  contact: z.object({
    name: z.string().trim().min(2).max(80),
    phone: PhoneBd,
    email: z.union([z.literal(""), z.string().email().max(120)]).optional(),
  }),
  shipping: z.object({
    recipient: z.string().trim().min(2).max(80),
    phone: PhoneBd,
    division: z.string().trim().min(2).max(60),
    district: z.string().trim().min(2).max(60),
    area: z.string().trim().min(2).max(80),
    addressLine: z.string().trim().min(5).max(200),
    postcode: z.string().trim().max(10).optional(),
  }),
  paymentMethod: z.enum(["cod", "bkash", "nagad"]),
  paymentSenderNumber: z.string().trim().max(30).optional(),
  paymentTransactionId: z.string().trim().max(60).optional(),
  couponCode: z.string().trim().max(24).optional(),
  note: z.string().trim().max(300).optional(),
  items: z
    .array(
      z.object({
        variantId: z.string().min(6).max(64),
        quantity: z.number().int().min(1).max(10),
      }),
    )
    .min(1)
    .max(30),
});

export type PlaceOrderActionInput = z.infer<typeof PlaceOrderSchema>;

export async function placeOrderAction(
  raw: unknown,
): Promise<CheckoutResult | { ok: false; code: "VALIDATION"; message: string }> {
  const parsed = PlaceOrderSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, code: "VALIDATION", message: parsed.error.issues[0]?.message ?? "invalid" };
  }
  const db = await getDb();
  const { contact, shipping, items, ...rest } = parsed.data;
  return placeOrder(db, {
    items,
    contact: { name: contact.name, phone: contact.phone, email: contact.email || null },
    shipping,
    ...rest,
  });
}
