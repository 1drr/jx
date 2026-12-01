/**
 * Inventory repositories — the stock ledger. Every stock change goes
 * through here so product_variants.stock_quantity and inventory_movements
 * always agree. Negative deltas rely on the migration-0001 trigger
 * `inventory_movements_no_oversell` as the last line of defense.
 */
import { and, desc, eq, lte, sql } from "drizzle-orm";
import type { BatchItem } from "drizzle-orm/batch";

/** D1 batch requires at least one statement. */
type BatchStmts = [BatchItem<"sqlite">, ...BatchItem<"sqlite">[]];
import type { Db } from "@/lib/db";
import {
  inventoryMovements,
  productOptions,
  productVariants,
  products,
  type InventoryReason,
} from "@/lib/db/schema";

export function listMovements(db: Db, variantId: string, limit = 50) {
  return db
    .select()
    .from(inventoryMovements)
    .where(eq(inventoryMovements.variantId, variantId))
    .orderBy(desc(inventoryMovements.createdAt))
    .limit(limit);
}

export type MovementResult =
  | { ok: true; variantId: string; newStock: number }
  | { ok: false; code: "INSUFFICIENT_STOCK"; available: number; requested: number }
  | { ok: false; code: "NOT_FOUND" };

/**
 * Applies a signed delta atomically:
 *  - guarded UPDATE (new stock never below zero for sales/adjustments)
 *  - ledger row in the SAME db.batch (one transaction)
 *  - trigger `inventory_movements_no_oversell` aborts the batch if a race
 *    slips past the guard.
 */
export async function applyStockDelta(
  db: Db,
  variantId: string,
  delta: number,
  reason: InventoryReason,
  actorId?: string | null,
  referenceId?: string | null,
): Promise<MovementResult> {
  if (delta === 0) {
    const current = await db
      .select({ stock: productVariants.stockQuantity })
      .from(productVariants)
      .where(eq(productVariants.id, variantId))
      .get();
    if (!current) return { ok: false, code: "NOT_FOUND" };
    return { ok: true, variantId, newStock: current.stock };
  }

  if (delta > 0) {
    // Restocks/returns/cancels cannot oversell — plain guarded add.
    await db.batch(
      [
        db
          .update(productVariants)
          .set({ stockQuantity: sql`${productVariants.stockQuantity} + ${delta}` })
          .where(eq(productVariants.id, variantId)),
        db.insert(inventoryMovements).values({
          variantId,
          delta,
          reason,
          actorId: actorId ?? null,
          referenceId: referenceId ?? null,
        }),
      ],
    );
  } else {
    // Guarded decrement + ledger row in one transaction.
    const result = await db.batch(
      [
        db
          .update(productVariants)
          .set({ stockQuantity: sql`${productVariants.stockQuantity} + ${delta}` })
          .where(
            and(
              eq(productVariants.id, variantId),
              sql`${productVariants.stockQuantity} + ${delta} >= 0`,
            ),
          ),
        db.insert(inventoryMovements).values({
          variantId,
          delta,
          reason,
          actorId: actorId ?? null,
          referenceId: referenceId ?? null,
        }),
      ],
    );

    // Defense in depth: a no-op UPDATE means the guard rejected the change.
    const changes = (result[0] as { meta?: { changes?: number } }).meta?.changes ?? 0;
    if (changes === 0) {
      const current = await db
        .select({ stock: productVariants.stockQuantity })
        .from(productVariants)
        .where(eq(productVariants.id, variantId))
        .get();
      return {
        ok: false,
        code: "INSUFFICIENT_STOCK",
        available: current?.stock ?? 0,
        requested: -delta,
      };
    }
  }

  const after = await db
    .select({ stock: productVariants.stockQuantity })
    .from(productVariants)
    .where(eq(productVariants.id, variantId))
    .get();
  if (!after) return { ok: false, code: "NOT_FOUND" };
  return { ok: true, variantId, newStock: after.stock };
}

/** Bulk restock across variants (one batch per call). */
export async function restockMany(
  db: Db,
  entries: { variantId: string; qty: number }[],
  actorId: string | null,
  referenceId?: string | null,
): Promise<void> {
  const stmts: BatchItem<"sqlite">[] = [];
  for (const e of entries) {
    if (e.qty <= 0) continue;
    stmts.push(
      db
        .update(productVariants)
        .set({ stockQuantity: sql`${productVariants.stockQuantity} + ${e.qty}` })
        .where(eq(productVariants.id, e.variantId)),
      db.insert(inventoryMovements).values({
        variantId: e.variantId,
        delta: e.qty,
        reason: "restock",
        actorId,
        referenceId: referenceId ?? null,
      }),
    );
  }
  if (stmts.length) await db.batch(stmts as BatchStmts);
}

/** Variants at/below their low-stock threshold (admin dashboard). */
export function listLowStockVariants(db: Db, limit = 50) {
  return db
    .select({
      variantId: productVariants.id,
      sku: productVariants.sku,
      size: productVariants.size,
      stockQuantity: productVariants.stockQuantity,
      lowStockThreshold: productVariants.lowStockThreshold,
      colorName: productOptions.colorName,
      productNameBn: products.nameBn,
      productNameEn: products.nameEn,
      productSlug: products.slug,
    })
    .from(productVariants)
    .innerJoin(productOptions, eq(productVariants.colorId, productOptions.id))
    .innerJoin(products, eq(productVariants.productId, products.id))
    .where(
      and(
        lte(productVariants.stockQuantity, productVariants.lowStockThreshold),
        eq(productVariants.isActive, true),
      ),
    )
    .orderBy(productVariants.stockQuantity)
    .limit(limit);
}
