/**
 * Customer + address repositories. The phone number is the identity key
 * (login-free checkout); addresses are mutable, orders snapshot them.
 */
import { and, desc, eq } from "drizzle-orm";
import type { BatchItem } from "drizzle-orm/batch";

/** D1 batch requires at least one statement. */
type BatchStmts = [BatchItem<"sqlite">, ...BatchItem<"sqlite">[]];
import type { Db } from "@/lib/db";
import {
  addresses,
  customers,
  type Address,
  type Customer,
} from "@/lib/db/schema";

export async function getOrCreateCustomer(
  db: Db,
  input: { name: string; phone: string; email?: string | null },
): Promise<Customer> {
  const existing = await db
    .select()
    .from(customers)
    .where(eq(customers.phone, input.phone))
    .get();
  if (existing) {
    // Keep contact details fresh.
    await db
      .update(customers)
      .set({ name: input.name, email: input.email ?? existing.email })
      .where(eq(customers.id, existing.id))
      .run();
    return { ...existing, name: input.name, email: input.email ?? existing.email };
  }
  const inserted = await db
    .insert(customers)
    .values({
      name: input.name,
      phone: input.phone,
      email: input.email ?? null,
    })
    .onConflictDoNothing()
    .returning()
    .get();
  if (inserted) return inserted;
  const again = await db
    .select()
    .from(customers)
    .where(eq(customers.phone, input.phone))
    .get();
  if (!again) throw new Error("failed to create customer");
  return again;
}

export function getCustomerByPhone(db: Db, phone: string) {
  return db.select().from(customers).where(eq(customers.phone, phone)).get();
}

export function getCustomerById(db: Db, id: string) {
  return db.select().from(customers).where(eq(customers.id, id)).get();
}

export function listAddresses(db: Db, customerId: string) {
  return db
    .select()
    .from(addresses)
    .where(eq(addresses.customerId, customerId))
    .orderBy(desc(addresses.isDefault), desc(addresses.createdAt));
}

export interface NewAddressInput {
  customerId: string;
  label?: string;
  recipient: string;
  phone: string;
  division: string;
  district: string;
  area: string;
  addressLine: string;
  isDefault?: boolean;
}

/** Creates an address; if default, demotes the previous default (one batch). */
export async function addAddress(db: Db, input: NewAddressInput): Promise<Address> {
  const makeDefault = input.isDefault ?? false;
  const stmts: BatchItem<"sqlite">[] = [];
  if (makeDefault) {
    stmts.push(
      db.update(addresses).set({ isDefault: false }).where(eq(addresses.customerId, input.customerId)),
    );
  }
  stmts.push(
    db.insert(addresses).values({
      customerId: input.customerId,
      label: input.label ?? "Home",
      recipient: input.recipient,
      phone: input.phone,
      division: input.division,
      district: input.district,
      area: input.area,
      addressLine: input.addressLine,
      isDefault: makeDefault,
    }),
  );
  await db.batch(stmts as BatchStmts);
  const created = await db
    .select()
    .from(addresses)
    .where(eq(addresses.customerId, input.customerId))
    .orderBy(desc(addresses.createdAt))
    .get();
  if (!created) throw new Error("failed to create address");
  return created;
}

export function setDefaultAddress(db: Db, customerId: string, addressId: string) {
  return db.batch(
    [
      db
        .update(addresses)
        .set({ isDefault: false })
        .where(eq(addresses.customerId, customerId)),
      db
        .update(addresses)
        .set({ isDefault: true })
        .where(and(eq(addresses.id, addressId), eq(addresses.customerId, customerId))),
    ],
  );
}

export function deleteAddress(db: Db, customerId: string, addressId: string) {
  return db
    .delete(addresses)
    .where(and(eq(addresses.id, addressId), eq(addresses.customerId, customerId)))
    .run();
}
