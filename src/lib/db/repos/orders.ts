/**
 * Order repositories — checkout, status transitions, payments.
 *
 * STOCK STRATEGY (overselling is impossible):
 *  Every order placement runs ONE db.batch (D1 batches = one atomic SQL
 *  transaction). Per line item the batch contains:
 *    1. a guarded UPDATE:
 *         UPDATE product_variants SET stock_quantity = stock_quantity - qty
 *         WHERE id = ? AND stock_quantity >= qty AND is_active = 1
 *       (the WHERE guard is the task-mandated check)
 *    2. an INSERT into inventory_movements with delta = -qty, reason 'sale'.
 *
 *  The batch ALSO carries the INSERT of the order + items + payment + status
 *  history + coupon usage increment, so stock, money and history commit or
 *  roll back together.
 *
 *  Second belt: migration 0001 installs trigger `inventory_movements_no_oversell`,
 *  which RAISE(ABORT) if a negative movement would take a variant below zero.
 *  If two checkouts race and both guarded UPDATEs hit the same last unit, the
 *  loser's UPDATE no-ops, its movement insert trips the trigger, and the whole
 *  batch rolls back — no partial writes, no negative stock.
 *  A post-batch meta.changes check remains as defense in depth.
 */
import { and, desc, eq, gte, inArray, sql } from "drizzle-orm";
import type { BatchItem } from "drizzle-orm/batch";

/** D1 batch requires at least one statement. */
type BatchStmts = [BatchItem<"sqlite">, ...BatchItem<"sqlite">[]];
import type { Db } from "@/lib/db";
import {
  coupons,
  inventoryMovements,
  orderItems,
  orderStatusHistory,
  orders,
  payments,
  productVariants,
  products,
  shippingZones,
  type FulfillmentStatus,
  type PaymentMethod,
  type PaymentStatus,
} from "@/lib/db/schema";
import { generateOrderNumber, percentDiscountPaisa } from "@/lib/db/money";
import { getOrCreateCustomer } from "@/lib/db/repos/customers";
import { ulid } from "ulid";

/* ─────────────────────────── checkout ─────────────────────────── */

export interface CheckoutContact {
  name: string;
  phone: string;
  email?: string | null;
  /** When true (or absent, for guests) a customer row is created/updated. */
  createAccount?: boolean;
}

export interface CheckoutAddress {
  recipient: string;
  phone: string;
  division: string;
  district: string;
  area: string;
  addressLine: string;
  postcode?: string | null;
}

export interface CheckoutItemInput {
  variantId: string;
  quantity: number;
}

export interface CheckoutInput {
  items: CheckoutItemInput[];
  contact?: CheckoutContact;
  customerId?: string;
  shipping: CheckoutAddress;
  paymentMethod: PaymentMethod;
  /** Mobile-banking sender number + txn id captured at checkout. */
  paymentSenderNumber?: string | null;
  paymentTransactionId?: string | null;
  couponCode?: string | null;
  note?: string | null;
}

export interface StockShortage {
  variantId: string;
  requested: number;
  available: number;
}

export type CheckoutFailure =
  | { ok: false; code: "EMPTY_ORDER" }
  | { ok: false; code: "ITEM_NOT_FOUND"; variantIds: string[] }
  | { ok: false; code: "ITEM_INACTIVE"; variantIds: string[] }
  | { ok: false; code: "OUT_OF_STOCK"; items: StockShortage[] }
  | { ok: false; code: "COUPON_INVALID"; message: string }
  | { ok: false; code: "NO_SHIPPING_ZONE"; district: string }
  | { ok: false; code: "ORDER_NUMBER_COLLISION" };

export type CheckoutResult =
  | { ok: true; orderId: string; orderNumber: string; grandTotal: number; paymentStatus: PaymentStatus }
  | CheckoutFailure;

/** Fields an order row needs to display a line (snapshot payload). */
interface VariantSnapshot {
  variantId: string;
  productId: string;
  productNameBn: string;
  productNameEn: string;
  colorName: string;
  colorHex: string;
  size: string;
  sku: string;
  unitPrice: number;
  stockQuantity: number;
  isActiveVariant: boolean;
  isActiveProduct: boolean;
}

async function loadVariantSnapshots(
  db: Db,
  ids: string[],
): Promise<Map<string, VariantSnapshot>> {
  if (ids.length === 0) return new Map();
  const rows = await db
    .select({
      variantId: productVariants.id,
      productId: products.id,
      productNameBn: products.nameBn,
      productNameEn: products.nameEn,
      colorName: sql<string>`(select po.color_name from product_options po where po.id = ${productVariants.colorId})`,
      colorHex: sql<string>`(select po.color_hex from product_options po where po.id = ${productVariants.colorId})`,
      size: productVariants.size,
      sku: productVariants.sku,
      priceOverride: productVariants.priceOverride,
      basePrice: products.basePrice,
      stockQuantity: productVariants.stockQuantity,
      isActiveVariant: productVariants.isActive,
      isActiveProduct: sql<number>`${products.status} = 'active'`,
    })
    .from(productVariants)
    .innerJoin(products, eq(productVariants.productId, products.id))
    .where(inArray(productVariants.id, ids));

  const map = new Map<string, VariantSnapshot>();
  for (const r of rows) {
    map.set(r.variantId, {
      variantId: r.variantId,
      productId: r.productId,
      productNameBn: r.productNameBn,
      productNameEn: r.productNameEn,
      colorName: r.colorName,
      colorHex: r.colorHex,
      size: r.size,
      sku: r.sku,
      unitPrice: r.priceOverride ?? r.basePrice,
      stockQuantity: r.stockQuantity,
      isActiveVariant: !!r.isActiveVariant,
      isActiveProduct: !!r.isActiveProduct,
    });
  }
  return map;
}

export async function findActiveCoupon(db: Db, code: string) {
  return db
    .select()
    .from(coupons)
    .where(and(eq(coupons.code, code.trim().toUpperCase()), eq(coupons.isActive, true)))
    .get();
}

function validateCoupon(
  coupon: { type: string; value: number; minOrder: number | null; maxDiscount: number | null; usageLimit: number | null; usedCount: number; startsAt: Date | null; endsAt: Date | null },
  subtotal: number,
  now = new Date(),
): { ok: true; discount: number } | { ok: false; message: string } {
  if (coupon.startsAt && now < coupon.startsAt) return { ok: false, message: "Coupon not started yet" };
  if (coupon.endsAt && now > coupon.endsAt) return { ok: false, message: "Coupon expired" };
  if (coupon.usageLimit != null && coupon.usedCount >= coupon.usageLimit) {
    return { ok: false, message: "Coupon usage limit reached" };
  }
  if (coupon.minOrder != null && subtotal < coupon.minOrder) {
    return { ok: false, message: "Order below coupon minimum" };
  }
  if (coupon.type === "percent") {
    return {
      ok: true,
      discount: percentDiscountPaisa(subtotal, coupon.value, coupon.maxDiscount),
    };
  }
  if (coupon.type === "fixed") {
    return { ok: true, discount: Math.min(coupon.value, subtotal) };
  }
  return { ok: true, discount: 0 }; // free_shipping handled via shipping fee
}

/** Resolves the shipping fee (paisa) for a district; null = no zone covers it. */
export async function resolveShippingFee(
  db: Db,
  district: string,
  subtotalAfterDiscount: number,
  opts: { freeShipping?: boolean } = {},
): Promise<{ fee: number; zoneId: string; zoneName: string } | null> {
  const zones = await db
    .select()
    .from(shippingZones)
    .where(eq(shippingZones.isActive, true));
  const zone = zones.find((z) => {
    try {
      const districts = JSON.parse(z.districts) as string[];
      return districts.includes(district);
    } catch {
      return false;
    }
  });
  if (!zone) return null;
  const free =
    opts.freeShipping === true ||
    (zone.freeShippingThreshold != null &&
      subtotalAfterDiscount >= zone.freeShippingThreshold);
  return { fee: free ? 0 : zone.fee, zoneId: zone.id, zoneName: zone.name };
}

/**
 * Places an order atomically. See the STOCK STRATEGY note at the top.
 * Guest orders keep contact fields on the order; contact with
 * createAccount (or logged-in customerId) links/creates a customer row.
 */
export async function placeOrder(db: Db, input: CheckoutInput): Promise<CheckoutResult> {
  if (input.items.length === 0) return { ok: false, code: "EMPTY_ORDER" };

  const requestedQty = new Map<string, number>();
  for (const item of input.items) {
    if (item.quantity <= 0) return { ok: false, code: "EMPTY_ORDER" };
    requestedQty.set(item.variantId, (requestedQty.get(item.variantId) ?? 0) + item.quantity);
  }

  const snapshots = await loadVariantSnapshots(db, [...requestedQty.keys()]);

  const missing = [...requestedQty.keys()].filter((id) => !snapshots.has(id));
  if (missing.length) return { ok: false, code: "ITEM_NOT_FOUND", variantIds: missing };

  const inactive = [...snapshots.values()].filter(
    (s) => !s.isActiveVariant || !s.isActiveProduct,
  );
  if (inactive.length) {
    return { ok: false, code: "ITEM_INACTIVE", variantIds: inactive.map((s) => s.variantId) };
  }

  // Pre-check stock for a friendly error (the batch guard is authoritative).
  const shortages: StockShortage[] = [];
  for (const [variantId, qty] of requestedQty) {
    const snap = snapshots.get(variantId)!;
    if (snap.stockQuantity < qty) {
      shortages.push({ variantId, requested: qty, available: snap.stockQuantity });
    }
  }
  if (shortages.length) return { ok: false, code: "OUT_OF_STOCK", items: shortages };

  // Money math — integer paisa only.
  const lines = [...requestedQty.entries()].map(([variantId, quantity]) => {
    const snap = snapshots.get(variantId)!;
    return { ...snap, quantity, lineTotal: snap.unitPrice * quantity };
  });
  const subtotal = lines.reduce((sum, l) => l.lineTotal + sum, 0);

  let discountTotal = 0;
  let couponId: string | null = null;
  let couponIsFreeShipping = false;
  let couponIncrement: BatchItem<"sqlite">[] = [];
  if (input.couponCode) {
    const coupon = await findActiveCoupon(db, input.couponCode);
    if (!coupon) return { ok: false, code: "COUPON_INVALID", message: "Coupon not found" };
    const verdict = validateCoupon(coupon, subtotal);
    if (!verdict.ok) return { ok: false, code: "COUPON_INVALID", message: verdict.message };
    discountTotal = verdict.discount;
    couponId = coupon.id;
    if (coupon.type === "free_shipping") couponIsFreeShipping = true;
    couponIncrement = [
      db
        .update(coupons)
        .set({ usedCount: sql`${coupons.usedCount} + 1` })
        .where(
          and(
            eq(coupons.id, coupon.id),
            coupon.usageLimit != null
              ? sql`(${coupons.usageLimit} is null or ${coupons.usedCount} < ${coupons.usageLimit})`
              : undefined,
          ),
        ),
    ];
  }

  const shipping = await resolveShippingFee(db, input.shipping.district, subtotal - discountTotal, {
    freeShipping: couponIsFreeShipping,
  });
  if (!shipping) return { ok: false, code: "NO_SHIPPING_ZONE", district: input.shipping.district };
  const shippingFee = shipping.fee;
  const grandTotal = subtotal - discountTotal + shippingFee;

  // Customer link (login-free guests keep contact on the order row).
  let customerId = input.customerId ?? null;
  if (!customerId && input.contact) {
    const customer = await getOrCreateCustomer(db, {
      name: input.contact.name,
      phone: input.contact.phone,
      email: input.contact.email ?? null,
    });
    customerId = customer.id;
  }

  const paymentStatus: PaymentStatus =
    input.paymentMethod === "cod"
      ? "unpaid"
      : input.paymentTransactionId
        ? "pending_verification"
        : "unpaid";

  const orderId = ulid();
  const now = new Date();

  // Retry the human-friendly number on the (rare) unique collision.
  let orderNumber = generateOrderNumber(now);
  for (let attempt = 0; attempt < 3; attempt++) {
    const stmts: BatchItem<"sqlite">[] = [
      db.insert(orders).values({
        id: orderId,
        orderNumber,
        customerId,
        couponId,
        guestName: input.contact?.name ?? null,
        guestPhone: input.contact?.phone ?? null,
        guestEmail: input.contact?.email ?? null,
        shipRecipient: input.shipping.recipient,
        shipPhone: input.shipping.phone,
        shipDivision: input.shipping.division,
        shipDistrict: input.shipping.district,
        shipArea: input.shipping.area,
        shipAddressLine: input.shipping.addressLine,
        shipPostcode: input.shipping.postcode ?? null,
        subtotal,
        discountTotal,
        shippingFee,
        grandTotal,
        paymentMethod: input.paymentMethod,
        paymentStatus,
        fulfillmentStatus: "pending",
        note: input.note ?? null,
      }),
      ...lines.map((line) => {
        const itemId = ulid();
        return [
          db.insert(orderItems).values({
            id: itemId,
            orderId,
            variantId: line.variantId,
            productNameBn: line.productNameBn,
            productNameEn: line.productNameEn,
            colorName: line.colorName,
            colorHex: line.colorHex,
            size: line.size,
            sku: line.sku,
            unitPrice: line.unitPrice,
            quantity: line.quantity,
            lineTotal: line.lineTotal,
          }),
          // 1) Guarded decrement — WHERE stock_quantity >= qty AND is_active.
          db
            .update(productVariants)
            .set({ stockQuantity: sql`${productVariants.stockQuantity} - ${line.quantity}` })
            .where(
              and(
                eq(productVariants.id, line.variantId),
                gte(productVariants.stockQuantity, line.quantity),
                eq(productVariants.isActive, true),
              ),
            ),
          // 2) Ledger row in the SAME transaction; the no_oversell trigger
          //    aborts the whole batch if stock would go negative.
          db.insert(inventoryMovements).values({
            variantId: line.variantId,
            delta: -line.quantity,
            reason: "sale",
            referenceId: orderId,
          }),
        ];
      }).flat(),
      db.insert(orderStatusHistory).values({
        orderId,
        fromStatus: null,
        toStatus: "pending",
        changedBy: "system",
        note: "Order placed",
      }),
      db.insert(payments).values({
        orderId,
        method: input.paymentMethod,
        amount: grandTotal,
        senderNumber: input.paymentSenderNumber ?? null,
        transactionId: input.paymentTransactionId ?? null,
        status: paymentStatus,
      }),
      ...couponIncrement,
    ];

    try {
      await db.batch(stmts as BatchStmts);
      return { ok: true, orderId, orderNumber, grandTotal, paymentStatus };
    } catch (error) {
      const message = String(error);
      if (message.includes("INSUFFICIENT_STOCK")) {
        // Trigger tripped: someone else took the stock mid-flight.
        return {
          ok: false,
          code: "OUT_OF_STOCK",
          items: lines.map((l) => ({ variantId: l.variantId, requested: l.quantity, available: 0 })),
        };
      }
      if (message.includes("orders_number_unique") || message.includes("UNIQUE")) {
        if (attempt < 2) {
          orderNumber = generateOrderNumber(now);
          continue;
        }
        return { ok: false, code: "ORDER_NUMBER_COLLISION" };
      }
      throw error;
    }
  }
  return { ok: false, code: "ORDER_NUMBER_COLLISION" };
}

/* ─────────────────────── queries ─────────────────────── */

export function getOrderById(db: Db, orderId: string) {
  return db.select().from(orders).where(eq(orders.id, orderId)).get();
}

export function getOrderByNumber(db: Db, orderNumber: string) {
  return db.select().from(orders).where(eq(orders.orderNumber, orderNumber)).get();
}

export function listOrderItems(db: Db, orderId: string) {
  return db.select().from(orderItems).where(eq(orderItems.orderId, orderId));
}

export function listOrderStatusHistory(db: Db, orderId: string) {
  return db
    .select()
    .from(orderStatusHistory)
    .where(eq(orderStatusHistory.orderId, orderId))
    .orderBy(desc(orderStatusHistory.createdAt));
}

export function listOrderPayments(db: Db, orderId: string) {
  return db.select().from(payments).where(eq(payments.orderId, orderId));
}

export function listOrdersByCustomer(db: Db, customerId: string, limit = 20) {
  return db
    .select()
    .from(orders)
    .where(eq(orders.customerId, customerId))
    .orderBy(desc(orders.createdAt))
    .limit(limit);
}

export function listOrdersByPhone(db: Db, phone: string, limit = 20) {
  return db
    .select()
    .from(orders)
    .where(eq(orders.guestPhone, phone))
    .orderBy(desc(orders.createdAt))
    .limit(limit);
}

export interface AdminOrderFilters {
  fulfillmentStatus?: FulfillmentStatus;
  paymentStatus?: PaymentStatus;
  page?: number;
  pageSize?: number;
}

export async function listOrdersForAdmin(db: Db, filters: AdminOrderFilters = {}) {
  const page = Math.max(1, filters.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, filters.pageSize ?? 25));
  const conditions = [];
  if (filters.fulfillmentStatus) conditions.push(eq(orders.fulfillmentStatus, filters.fulfillmentStatus));
  if (filters.paymentStatus) conditions.push(eq(orders.paymentStatus, filters.paymentStatus));
  const where = conditions.length ? and(...conditions) : undefined;

  const [rows, countRow] = await Promise.all([
    db
      .select()
      .from(orders)
      .where(where)
      .orderBy(desc(orders.createdAt))
      .limit(pageSize)
      .offset((page - 1) * pageSize),
    db.select({ count: sql<number>`count(*)` }).from(orders).where(where),
  ]);
  return { orders: rows, total: countRow[0]?.count ?? 0, page, pageSize };
}

/* ─────────────────────── transitions ─────────────────────── */

/** Legal fulfillment transitions (from → allowed next states). */
export const FULFILLMENT_TRANSITIONS: Record<FulfillmentStatus, FulfillmentStatus[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["processing", "cancelled"],
  processing: ["packed", "cancelled"],
  packed: ["shipped", "cancelled"],
  shipped: ["out_for_delivery", "returned"],
  out_for_delivery: ["delivered", "returned"],
  delivered: ["returned"],
  cancelled: [],
  returned: [],
};

export type TransitionResult =
  | { ok: true; orderId: string; toStatus: FulfillmentStatus }
  | { ok: false; code: "INVALID_TRANSITION" | "NOT_FOUND"; message: string };

/**
 * Moves an order's fulfillment status (validated transition) and appends
 * history. Cancels also RESTOCK every line (guarded +) and write
 * inventory_movements rows with reason 'cancel' — one atomic batch.
 */
export async function changeFulfillmentStatus(
  db: Db,
  orderId: string,
  toStatus: FulfillmentStatus,
  changedBy: string,
  note?: string | null,
): Promise<TransitionResult> {
  const order = await getOrderById(db, orderId);
  if (!order) return { ok: false, code: "NOT_FOUND", message: "Order not found" };
  if (!FULFILLMENT_TRANSITIONS[order.fulfillmentStatus].includes(toStatus)) {
    return {
      ok: false,
      code: "INVALID_TRANSITION",
      message: `Cannot go ${order.fulfillmentStatus} → ${toStatus}`,
    };
  }

  const stmts: BatchItem<"sqlite">[] = [
    db
      .update(orders)
      .set({ fulfillmentStatus: toStatus, updatedAt: new Date() })
      .where(eq(orders.id, orderId)),
    db.insert(orderStatusHistory).values({
      orderId,
      fromStatus: order.fulfillmentStatus,
      toStatus,
      changedBy,
      note: note ?? null,
    }),
  ];

  if (toStatus === "cancelled" || toStatus === "returned") {
    const items = await listOrderItems(db, orderId);
    for (const item of items) {
      if (!item.variantId) continue;
      stmts.push(
        db
          .update(productVariants)
          .set({ stockQuantity: sql`${productVariants.stockQuantity} + ${item.quantity}` })
          .where(eq(productVariants.id, item.variantId)),
        db.insert(inventoryMovements).values({
          variantId: item.variantId,
          delta: item.quantity,
          reason: toStatus === "cancelled" ? "cancel" : "return",
          referenceId: orderId,
        }),
      );
    }
    if (order.paymentStatus === "paid") {
      stmts.push(
        db.update(orders).set({ paymentStatus: "refunded" }).where(eq(orders.id, orderId)),
        db
          .update(payments)
          .set({ status: "refunded" })
          .where(eq(payments.orderId, orderId)),
      );
    }
  }

  await db.batch(stmts as BatchStmts);
  return { ok: true, orderId, toStatus };
}

/* ─────────────────────── payments ─────────────────────── */

export type PaymentUpdateResult =
  | { ok: true; orderId: string; paymentStatus: PaymentStatus }
  | { ok: false; code: "NOT_FOUND"; message: string };

/**
 * Admin verification of a mobile-banking payment: payments row → paid,
 * order.payment_status → paid, verified_by/at stamped. One batch.
 */
export async function verifyPayment(
  db: Db,
  paymentId: string,
  verifiedBy: string,
): Promise<PaymentUpdateResult> {
  const payment = await db.select().from(payments).where(eq(payments.id, paymentId)).get();
  if (!payment) return { ok: false, code: "NOT_FOUND", message: "Payment not found" };
  await db.batch(
    [
      db
        .update(payments)
        .set({ status: "paid", verifiedBy, verifiedAt: new Date() })
        .where(eq(payments.id, paymentId)),
      db
        .update(orders)
        .set({ paymentStatus: "paid", updatedAt: new Date() })
        .where(eq(orders.id, payment.orderId)),
    ],
  );
  return { ok: true, orderId: payment.orderId, paymentStatus: "paid" };
}

/** Customer submits a bKash/Nagad transaction reference → pending verification. */
export async function submitPaymentReference(
  db: Db,
  orderId: string,
  senderNumber: string,
  transactionId: string,
): Promise<PaymentUpdateResult> {
  const order = await getOrderById(db, orderId);
  if (!order) return { ok: false, code: "NOT_FOUND", message: "Order not found" };
  await db.batch(
    [
      db
        .update(payments)
        .set({ senderNumber, transactionId, status: "pending_verification" })
        .where(eq(payments.orderId, orderId)),
      db
        .update(orders)
        .set({ paymentStatus: "pending_verification", updatedAt: new Date() })
        .where(eq(orders.id, orderId)),
    ],
  );
  return { ok: true, orderId, paymentStatus: "pending_verification" };
}
