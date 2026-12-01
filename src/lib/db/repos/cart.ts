/**
 * Cart repositories — session/customer carts with stock-aware quantities.
 */
import { and, eq, sql } from "drizzle-orm";
import type { Db } from "@/lib/db";
import {
  cartItems,
  carts,
  productOptions,
  productVariants,
  products,
  type Cart,
} from "@/lib/db/schema";

const CART_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

export async function getOrCreateCart(
  db: Db,
  owner: { sessionId?: string; customerId?: string },
): Promise<Cart> {
  if (!owner.sessionId && !owner.customerId) {
    throw new Error("cart requires a sessionId or customerId");
  }
  const existing = await db
    .select()
    .from(carts)
    .where(
      owner.customerId
        ? eq(carts.customerId, owner.customerId)
        : eq(carts.sessionId, owner.sessionId!),
    )
    .get();
  if (existing) return existing;

  const expiresAt = new Date(Date.now() + CART_TTL_MS);
  const inserted = await db
    .insert(carts)
    .values({
      sessionId: owner.customerId ? null : owner.sessionId!,
      customerId: owner.customerId ?? null,
      expiresAt,
    })
    .onConflictDoNothing()
    .returning()
    .get();
  if (inserted) return inserted;

  // Lost a race — re-read.
  const cart = await db
    .select()
    .from(carts)
    .where(
      owner.customerId
        ? eq(carts.customerId, owner.customerId)
        : eq(carts.sessionId, owner.sessionId!),
    )
    .get();
  if (!cart) throw new Error("failed to create cart");
  return cart;
}

export interface CartLine {
  itemId: string;
  variantId: string;
  quantity: number;
  sku: string;
  size: string;
  colorName: string;
  colorHex: string;
  productSlug: string;
  productNameBn: string;
  productNameEn: string;
  unitPrice: number;
  lineTotal: number;
  stockQuantity: number;
  lowStockThreshold: number;
  isActiveVariant: boolean;
}

/** Cart with joined variant/product data and effective prices (paisa). */
export async function getCartWithItems(
  db: Db,
  cartId: string,
): Promise<{ cart: Cart; lines: CartLine[] }> {
  const cart = await db.select().from(carts).where(eq(carts.id, cartId)).get();
  if (!cart) throw new Error(`cart ${cartId} not found`);

  const rows = await db
    .select({
      itemId: cartItems.id,
      quantity: cartItems.quantity,
      variant: productVariants,
      option: productOptions,
      product: products,
    })
    .from(cartItems)
    .innerJoin(productVariants, eq(cartItems.variantId, productVariants.id))
    .innerJoin(productOptions, eq(productVariants.colorId, productOptions.id))
    .innerJoin(products, eq(productVariants.productId, products.id))
    .where(eq(cartItems.cartId, cartId))
    .orderBy(cartItems.addedAt);

  const lines: CartLine[] = rows.map((r) => {
    const unitPrice = r.variant.priceOverride ?? r.product.basePrice;
    return {
      itemId: r.itemId,
      variantId: r.variant.id,
      quantity: r.quantity,
      sku: r.variant.sku,
      size: r.variant.size,
      colorName: r.option.colorName,
      colorHex: r.option.colorHex,
      productSlug: r.product.slug,
      productNameBn: r.product.nameBn,
      productNameEn: r.product.nameEn,
      unitPrice,
      lineTotal: unitPrice * r.quantity,
      stockQuantity: r.variant.stockQuantity,
      lowStockThreshold: r.variant.lowStockThreshold,
      isActiveVariant: r.variant.isActive && r.product.status === "active",
    };
  });

  return { cart, lines };
}

export function cartTotals(lines: CartLine[]) {
  const subtotal = lines.reduce((sum, l) => sum + l.lineTotal, 0);
  const itemCount = lines.reduce((sum, l) => sum + l.quantity, 0);
  return { subtotal, itemCount };
}

export type AddToCartResult =
  | { ok: true; cartId: string }
  | { ok: false; code: "OUT_OF_STOCK" | "INACTIVE_VARIANT" | "NOT_FOUND"; message: string };

/** Adds a variant, capped to available stock (never above stock_quantity). */
export async function addToCart(
  db: Db,
  owner: { sessionId?: string; customerId?: string },
  variantId: string,
  requestedQty: number,
): Promise<AddToCartResult> {
  const qty = Math.max(1, Math.floor(requestedQty));
  const variantRow = await db
    .select({ variant: productVariants, productStatus: products.status })
    .from(productVariants)
    .innerJoin(products, eq(productVariants.productId, products.id))
    .where(eq(productVariants.id, variantId))
    .get();

  if (!variantRow) return { ok: false, code: "NOT_FOUND", message: "Variant not found" };
  if (!variantRow.variant.isActive || variantRow.productStatus !== "active") {
    return { ok: false, code: "INACTIVE_VARIANT", message: "This item is unavailable" };
  }

  const cart = await getOrCreateCart(db, owner);
  const existing = await db
    .select()
    .from(cartItems)
    .where(and(eq(cartItems.cartId, cart.id), eq(cartItems.variantId, variantId)))
    .get();

  const targetQty = Math.min(
    variantRow.variant.stockQuantity,
    (existing?.quantity ?? 0) + qty,
  );
  if (targetQty <= 0) {
    return { ok: false, code: "OUT_OF_STOCK", message: "This size is out of stock" };
  }

  if (existing) {
    await db
      .update(cartItems)
      .set({ quantity: targetQty, addedAt: new Date() })
      .where(eq(cartItems.id, existing.id))
      .run();
  } else {
    await db.insert(cartItems).values({ cartId: cart.id, variantId, quantity: targetQty }).run();
  }
  return { ok: true, cartId: cart.id };
}

export type UpdateQtyResult =
  | { ok: true }
  | { ok: false; code: "OUT_OF_STOCK" | "NOT_FOUND"; message: string };

/** Sets a cart line's quantity, clamped to [0, stock]. 0 removes the line. */
export async function setCartItemQuantity(
  db: Db,
  cartId: string,
  itemId: string,
  requestedQty: number,
): Promise<UpdateQtyResult> {
  const line = await db
    .select({ item: cartItems, variant: productVariants })
    .from(cartItems)
    .innerJoin(productVariants, eq(cartItems.variantId, productVariants.id))
    .where(and(eq(cartItems.id, itemId), eq(cartItems.cartId, cartId)))
    .get();
  if (!line) return { ok: false, code: "NOT_FOUND", message: "Cart item not found" };

  const qty = Math.max(0, Math.floor(requestedQty));
  if (qty === 0) {
    await db.delete(cartItems).where(eq(cartItems.id, itemId)).run();
    return { ok: true };
  }
  const capped = Math.min(qty, line.variant.stockQuantity);
  if (capped <= 0) {
    return { ok: false, code: "OUT_OF_STOCK", message: "This size is out of stock" };
  }
  await db.update(cartItems).set({ quantity: capped }).where(eq(cartItems.id, itemId)).run();
  return { ok: true };
}

export function removeCartItem(db: Db, cartId: string, itemId: string) {
  return db
    .delete(cartItems)
    .where(and(eq(cartItems.id, itemId), eq(cartItems.cartId, cartId)))
    .run();
}

export function clearCart(db: Db, cartId: string) {
  return db.delete(cartItems).where(eq(cartItems.cartId, cartId)).run();
}

/**
 * Merges a guest session cart into the customer's cart after login:
 * moves items, summing quantities, capped to stock.
 */
export async function mergeSessionCart(
  db: Db,
  sessionId: string,
  customerId: string,
): Promise<void> {
  const sessionCart = await db
    .select()
    .from(carts)
    .where(eq(carts.sessionId, sessionId))
    .get();
  if (!sessionCart) return;

  const customerCart = await getOrCreateCart(db, { customerId });

  const items = await db
    .select()
    .from(cartItems)
    .where(eq(cartItems.cartId, sessionCart.id));

  for (const item of items) {
    await db
      .insert(cartItems)
      .values({
        cartId: customerCart.id,
        variantId: item.variantId,
        quantity: item.quantity,
      })
      .onConflictDoUpdate({
        target: [cartItems.cartId, cartItems.variantId],
        set: { quantity: sql`min(${cartItems.quantity} + excluded.quantity, (
          select stock_quantity from product_variants where id = excluded.variant_id
        ))` },
      })
      .run();
  }
  await db.delete(carts).where(eq(carts.id, sessionCart.id)).run();
}
