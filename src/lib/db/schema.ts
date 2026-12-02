/**
 * JUTA GHOR — full D1 (SQLite) schema, Drizzle ORM.
 *
 * Conventions (enforced everywhere):
 *  - IDs are ULID text primary keys, generated in the app ($defaultFn).
 *  - Money is ALWAYS an integer of minor units: paisa (1 taka = 100 paisa).
 *    Never floats. Display helpers live in src/lib/db/money.ts.
 *  - Timestamps are integer Unix seconds in UTC (drizzle mode "timestamp").
 *  - Enum-like columns are text + SQLite CHECK constraints.
 *  - Every FK declares an ON DELETE action; deletion of business records
 *    that carry history (orders, order_items) is RESTRICTed — archive instead.
 *  - Indexes cover every FK column and every hot query path.
 */
import { sql } from "drizzle-orm";
import {
  type AnySQLiteColumn,
  check,
  index,
  integer,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";
import { ulid } from "ulid";

const now = () => new Date();
const id = () => ulid();

/* ─────────────────────────── CATALOG ─────────────────────────── */

export const brands = sqliteTable(
  "brands",
  {
    id: text("id").primaryKey().$defaultFn(id),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    /** R2 key or external URL for the brand logo. */
    logo: text("logo"),
  },
  (t) => [uniqueIndex("brands_slug_unique").on(t.slug)],
);

export const categories = sqliteTable(
  "categories",
  {
    id: text("id").primaryKey().$defaultFn(id),
    /** Self-reference: one level of nesting (e.g. Sports → Running). */
    parentId: text("parent_id").references(
      (): AnySQLiteColumn => categories.id,
      { onDelete: "set null" },
    ),
    slug: text("slug").notNull(),
    nameBn: text("name_bn").notNull(),
    nameEn: text("name_en").notNull(),
    image: text("image"),
    sortOrder: integer("sort_order").notNull().default(0),
    isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  },
  (t) => [
    uniqueIndex("categories_slug_unique").on(t.slug),
    index("categories_parent_idx").on(t.parentId),
    index("categories_active_sort_idx").on(t.isActive, t.sortOrder),
  ],
);

/** Gender audience for a product. */
export type Gender = "men" | "women" | "kids" | "unisex";
export type ProductStatus = "draft" | "active" | "archived";

export const products = sqliteTable(
  "products",
  {
    id: text("id").primaryKey().$defaultFn(id),
    slug: text("slug").notNull(),
    nameBn: text("name_bn").notNull(),
    nameEn: text("name_en").notNull(),
    descriptionBn: text("description_bn").notNull().default(""),
    descriptionEn: text("description_en").notNull().default(""),
    brandId: text("brand_id").references(() => brands.id, {
      onDelete: "restrict",
    }),
    categoryId: text("category_id").references(() => categories.id, {
      onDelete: "restrict",
    }),
    gender: text("gender")
      .$type<Gender>()
      .notNull()
      .default("unisex"),
    /** e.g. "Full-grain leather upper, EVA midsole". */
    material: text("material"),
    /** Space-separated keywords (both languages) — indexed by FTS5. */
    tags: text("tags").notNull().default(""),
    /** Money: integer paisa (1 taka = 100 paisa). */
    basePrice: integer("base_price").notNull(),
    /** Money: "was" price for strikethrough, paisa; null = no discount. */
    compareAtPrice: integer("compare_at_price"),
    status: text("status")
      .$type<ProductStatus>()
      .notNull()
      .default("draft"),
    isFeatured: integer("is_featured", { mode: "boolean" })
      .notNull()
      .default(false),
    /** Demo-catalog row (purgeable as one block from Admin > Demo data). */
    isDemo: integer("is_demo", { mode: "boolean" }).notNull().default(false),
    seoTitle: text("seo_title"),
    seoDescription: text("seo_description"),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(now),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(now)
      .$onUpdate(() => now()),
  },
  (t) => [
    uniqueIndex("products_slug_unique").on(t.slug),
    index("products_category_idx").on(t.categoryId),
    index("products_brand_idx").on(t.brandId),
    index("products_status_featured_idx").on(t.status, t.isFeatured),
    index("products_created_idx").on(t.createdAt),
    check(
      "products_gender_check",
      sql`${t.gender} in ('men','women','kids','unisex')`,
    ),
    check(
      "products_status_check",
      sql`${t.status} in ('draft','active','archived')`,
    ),
    check(
      "products_price_check",
      sql`${t.basePrice} >= 0 and (${t.compareAtPrice} is null or ${t.compareAtPrice} > ${t.basePrice})`,
    ),
  ],
);

/** A color option of a product (which colors exist). */
export const productOptions = sqliteTable(
  "product_options",
  {
    id: text("id").primaryKey().$defaultFn(id),
    productId: text("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    colorName: text("color_name").notNull(),
    colorHex: text("color_hex").notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [
    uniqueIndex("product_options_product_color_unique").on(
      t.productId,
      t.colorName,
    ),
    index("product_options_product_idx").on(t.productId),
  ],
);

export const productVariants = sqliteTable(
  "product_variants",
  {
    id: text("id").primaryKey().$defaultFn(id),
    productId: text("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    colorId: text("color_id")
      .notNull()
      .references(() => productOptions.id, { onDelete: "restrict" }),
    /** Size label in the product's canonical system (UK for BD shops). */
    size: text("size").notNull(),
    sku: text("sku").notNull(),
    barcode: text("barcode"),
    /** Money: paisa; null = inherit products.base_price. */
    priceOverride: integer("price_override"),
    stockQuantity: integer("stock_quantity").notNull().default(0),
    lowStockThreshold: integer("low_stock_threshold").notNull().default(4),
    isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  },
  (t) => [
    uniqueIndex("product_variants_sku_unique").on(t.sku),
    uniqueIndex("product_variants_product_color_size_unique").on(
      t.productId,
      t.colorId,
      t.size,
    ),
    index("product_variants_product_idx").on(t.productId),
    index("product_variants_color_idx").on(t.colorId),
    index("product_variants_stock_idx").on(t.stockQuantity),
    check(
      "product_variants_stock_check",
      sql`${t.stockQuantity} >= 0`,
    ),
    check(
      "product_variants_threshold_check",
      sql`${t.lowStockThreshold} >= 0`,
    ),
  ],
);

export const productImages = sqliteTable(
  "product_images",
  {
    id: text("id").primaryKey().$defaultFn(id),
    productId: text("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    /** null = product-level image (all colors). */
    colorId: text("color_id").references(() => productOptions.id, {
      onDelete: "set null",
    }),
    /** R2 object key under the MEDIA bucket. */
    r2Key: text("r2_key").notNull(),
    alt: text("alt").notNull().default(""),
    sortOrder: integer("sort_order").notNull().default(0),
    isPrimary: integer("is_primary", { mode: "boolean" })
      .notNull()
      .default(false),
    /** Demo placeholder — replaced (and its R2 objects deleted) when the
     *  owner attaches a real photo to the color. */
    isDemo: integer("is_demo", { mode: "boolean" }).notNull().default(false),
  },
  (t) => [
    index("product_images_product_idx").on(t.productId),
    index("product_images_color_idx").on(t.colorId),
    index("product_images_sort_idx").on(t.productId, t.sortOrder),
  ],
);

/**
 * Size chart row: one row maps one size across UK / EU / US / CM.
 * Scoped optionally to a category and/or brand (null = shop-wide default).
 * cm is stored as cm×10 integer (265 = 26.5 cm) — integers only, no floats.
 */
export const sizeCharts = sqliteTable(
  "size_charts",
  {
    id: text("id").primaryKey().$defaultFn(id),
    brandId: text("brand_id").references(() => brands.id, {
      onDelete: "cascade",
    }),
    categoryId: text("category_id").references(() => categories.id, {
      onDelete: "cascade",
    }),
    uk: text("uk").notNull(),
    eu: text("eu").notNull(),
    us: text("us").notNull(),
    cmX10: integer("cm_x10").notNull(),
  },
  (t) => [
    index("size_charts_brand_idx").on(t.brandId),
    index("size_charts_category_idx").on(t.categoryId),
  ],
);

/* ─────────────────────── CUSTOMERS & CARTS ─────────────────────── */

export const customers = sqliteTable(
  "customers",
  {
    id: text("id").primaryKey().$defaultFn(id),
    name: text("name").notNull(),
    /** BD mobile number, unique — the shop's login-free identity key. */
    phone: text("phone").notNull(),
    email: text("email"),
    /**
     * Optional account credential: null = guest (phone-only identity),
     * set = registered account (PBKDF2 hash, see lib/auth/password.ts).
     */
    passwordHash: text("password_hash"),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(now),
  },
  (t) => [
    uniqueIndex("customers_phone_unique").on(t.phone),
    index("customers_email_idx").on(t.email),
    // Registered accounts own their email (guests may share a contact email).
    uniqueIndex("customers_email_unique_for_accounts")
      .on(t.email)
      .where(sql`${t.email} is not null and ${t.passwordHash} is not null`),
  ],
);

export const addresses = sqliteTable(
  "addresses",
  {
    id: text("id").primaryKey().$defaultFn(id),
    customerId: text("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "cascade" }),
    label: text("label").notNull().default("Home"),
    recipient: text("recipient").notNull(),
    phone: text("phone").notNull(),
    division: text("division").notNull(),
    district: text("district").notNull(),
    area: text("area").notNull(),
    addressLine: text("address_line").notNull(),
    isDefault: integer("is_default", { mode: "boolean" })
      .notNull()
      .default(false),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(now),
  },
  (t) => [
    index("addresses_customer_idx").on(t.customerId),
    // Exactly one default address per customer (partial unique index).
    uniqueIndex("addresses_one_default_per_customer")
      .on(t.customerId)
      .where(sql`${t.isDefault} = 1`),
  ],
);

/** A cart belongs to an anonymous session OR a signed-in customer. */
export const carts = sqliteTable(
  "carts",
  {
    id: text("id").primaryKey().$defaultFn(id),
    sessionId: text("session_id"),
    customerId: text("customer_id").references(() => customers.id, {
      onDelete: "cascade",
    }),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(now),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(now)
      .$onUpdate(() => now()),
    /** Sessions expire after 30 days; a cleanup job can purge them. */
    expiresAt: integer("expires_at", { mode: "timestamp" }).notNull(),
  },
  (t) => [
    index("carts_session_idx").on(t.sessionId),
    index("carts_customer_idx").on(t.customerId),
    index("carts_expires_idx").on(t.expiresAt),
    check(
      "carts_owner_check",
      sql`${t.sessionId} is not null or ${t.customerId} is not null`,
    ),
  ],
);

export const cartItems = sqliteTable(
  "cart_items",
  {
    id: text("id").primaryKey().$defaultFn(id),
    cartId: text("cart_id")
      .notNull()
      .references(() => carts.id, { onDelete: "cascade" }),
    variantId: text("variant_id")
      .notNull()
      .references(() => productVariants.id, { onDelete: "restrict" }),
    quantity: integer("quantity").notNull().default(1),
    addedAt: integer("added_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(now),
  },
  (t) => [
    uniqueIndex("cart_items_cart_variant_unique").on(t.cartId, t.variantId),
    index("cart_items_cart_idx").on(t.cartId),
    check("cart_items_qty_check", sql`${t.quantity} > 0`),
  ],
);

/* ─────────────────────────── ORDERS ─────────────────────────── */

export type PaymentMethod = "cod" | "bkash" | "nagad";
export type PaymentStatus =
  | "unpaid"
  | "pending_verification"
  | "paid"
  | "refunded"
  | "failed";
export type FulfillmentStatus =
  | "pending"
  | "confirmed"
  | "processing"
  | "packed"
  | "shipped"
  | "out_for_delivery"
  | "delivered"
  | "cancelled"
  | "returned";

export const coupons = sqliteTable(
  "coupons",
  {
    id: text("id").primaryKey().$defaultFn(id),
    /** Stored uppercase, unique. */
    code: text("code").notNull(),
    type: text("type")
      .$type<"percent" | "fixed" | "free_shipping">()
      .notNull(),
    /**
     * percent: 1–100. fixed: paisa. free_shipping: unused (0).
     */
    value: integer("value").notNull(),
    /** Money: paisa; minimum order grand total to qualify. */
    minOrder: integer("min_order"),
    /** Money: paisa; cap for percent coupons. */
    maxDiscount: integer("max_discount"),
    usageLimit: integer("usage_limit"),
    usedCount: integer("used_count").notNull().default(0),
    startsAt: integer("starts_at", { mode: "timestamp" }),
    endsAt: integer("ends_at", { mode: "timestamp" }),
    isActive: integer("is_active", { mode: "boolean" })
      .notNull()
      .default(true),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(now),
  },
  (t) => [
    uniqueIndex("coupons_code_unique").on(t.code),
    index("coupons_active_idx").on(t.isActive),
    check(
      "coupons_type_check",
      sql`${t.type} in ('percent','fixed','free_shipping')`,
    ),
    check(
      "coupons_value_check",
      sql`(${t.type} = 'percent' and ${t.value} between 1 and 100) or (${t.type} <> 'percent' and ${t.value} >= 0)`,
    ),
  ],
);

export const orders = sqliteTable(
  "orders",
  {
    id: text("id").primaryKey().$defaultFn(id),
    /** Human-friendly unique number, e.g. "JG-260123-8F3K". */
    orderNumber: text("order_number").notNull(),
    /** null for guest orders. */
    customerId: text("customer_id").references(() => customers.id, {
      onDelete: "set null",
    }),
    couponId: text("coupon_id").references(() => coupons.id, {
      onDelete: "set null",
    }),
    /* Guest contact snapshot. */
    guestName: text("guest_name"),
    guestPhone: text("guest_phone"),
    guestEmail: text("guest_email"),
    /* Shipping address SNAPSHOT (survives address edits/deletes). */
    shipRecipient: text("ship_recipient").notNull(),
    shipPhone: text("ship_phone").notNull(),
    shipDivision: text("ship_division").notNull(),
    shipDistrict: text("ship_district").notNull(),
    shipArea: text("ship_area").notNull(),
    shipAddressLine: text("ship_address_line").notNull(),
    shipPostcode: text("ship_postcode"),
    /* Money: paisa. */
    subtotal: integer("subtotal").notNull(),
    discountTotal: integer("discount_total").notNull().default(0),
    shippingFee: integer("shipping_fee").notNull().default(0),
    grandTotal: integer("grand_total").notNull(),
    paymentMethod: text("payment_method")
      .$type<PaymentMethod>()
      .notNull(),
    paymentStatus: text("payment_status")
      .$type<PaymentStatus>()
      .notNull()
      .default("unpaid"),
    fulfillmentStatus: text("fulfillment_status")
      .$type<FulfillmentStatus>()
      .notNull()
      .default("pending"),
    /** Customer note. */
    note: text("note"),
    /** Internal staff note. */
    adminNote: text("admin_note"),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(now),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(now)
      .$onUpdate(() => now()),
  },
  (t) => [
    uniqueIndex("orders_number_unique").on(t.orderNumber),
    index("orders_customer_idx").on(t.customerId),
    index("orders_guest_phone_idx").on(t.guestPhone),
    index("orders_payment_status_idx").on(t.paymentStatus),
    index("orders_fulfillment_status_idx").on(t.fulfillmentStatus),
    index("orders_created_idx").on(t.createdAt),
    check(
      "orders_payment_method_check",
      sql`${t.paymentMethod} in ('cod','bkash','nagad')`,
    ),
    check(
      "orders_payment_status_check",
      sql`${t.paymentStatus} in ('unpaid','pending_verification','paid','refunded','failed')`,
    ),
    check(
      "orders_fulfillment_status_check",
      sql`${t.fulfillmentStatus} in ('pending','confirmed','processing','packed','shipped','out_for_delivery','delivered','cancelled','returned')`,
    ),
    check("orders_totals_check", sql`${t.grandTotal} >= 0 and ${t.subtotal} >= 0`),
  ],
);

/**
 * Line items carry a FULL snapshot (name, color, size, sku, image, unit
 * price) so order history survives later product/variant edits or deletes.
 */
export const orderItems = sqliteTable(
  "order_items",
  {
    id: text("id").primaryKey().$defaultFn(id),
    orderId: text("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    /** RESTRICT: variants with order history must be archived, not deleted. */
    variantId: text("variant_id").references(() => productVariants.id, {
      onDelete: "restrict",
    }),
    /* Snapshot fields. */
    productNameBn: text("product_name_bn").notNull(),
    productNameEn: text("product_name_en").notNull(),
    colorName: text("color_name").notNull(),
    colorHex: text("color_hex").notNull(),
    size: text("size").notNull(),
    sku: text("sku").notNull(),
    imageKey: text("image_key"),
    /* Money: paisa. unitPrice is what was actually charged. */
    unitPrice: integer("unit_price").notNull(),
    quantity: integer("quantity").notNull(),
    lineTotal: integer("line_total").notNull(),
  },
  (t) => [
    index("order_items_order_idx").on(t.orderId),
    index("order_items_variant_idx").on(t.variantId),
    index("order_items_sku_idx").on(t.sku),
    check("order_items_qty_check", sql`${t.quantity} > 0`),
    check(
      "order_items_total_check",
      sql`${t.lineTotal} = ${t.unitPrice} * ${t.quantity}`,
    ),
  ],
);

export const orderStatusHistory = sqliteTable(
  "order_status_history",
  {
    id: text("id").primaryKey().$defaultFn(id),
    orderId: text("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    fromStatus: text("from_status").$type<FulfillmentStatus>(),
    toStatus: text("to_status").$type<FulfillmentStatus>().notNull(),
    /** Admin user id, "system", or "guest". */
    changedBy: text("changed_by").notNull().default("system"),
    note: text("note"),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(now),
  },
  (t) => [index("order_status_history_order_idx").on(t.orderId, t.createdAt)],
);

export const payments = sqliteTable(
  "payments",
  {
    id: text("id").primaryKey().$defaultFn(id),
    orderId: text("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    method: text("method").$type<PaymentMethod>().notNull(),
    /** Money: paisa. */
    amount: integer("amount").notNull(),
    /** For mobile banking: the customer's number that sent money. */
    senderNumber: text("sender_number"),
    transactionId: text("transaction_id"),
    status: text("status")
      .$type<PaymentStatus>()
      .notNull()
      .default("unpaid"),
    verifiedBy: text("verified_by"),
    verifiedAt: integer("verified_at", { mode: "timestamp" }),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(now),
  },
  (t) => [
    index("payments_order_idx").on(t.orderId),
    index("payments_status_idx").on(t.status),
    index("payments_transaction_idx").on(t.transactionId),
    check("payments_amount_check", sql`${t.amount} >= 0`),
  ],
);

/* ──────────────────────── SHIPPING ──────────────────────── */

export const shippingZones = sqliteTable(
  "shipping_zones",
  {
    id: text("id").primaryKey().$defaultFn(id),
    name: text("name").notNull(),
    /** JSON array of district names covered by the zone. */
    districts: text("districts").notNull().default("[]"),
    /** Money: paisa. */
    fee: integer("fee").notNull(),
    /** Money: paisa; grand total at/above this ships free; null = never. */
    freeShippingThreshold: integer("free_shipping_threshold"),
    estimatedDays: integer("estimated_days").notNull().default(3),
    isActive: integer("is_active", { mode: "boolean" })
      .notNull()
      .default(true),
  },
  (t) => [
    uniqueIndex("shipping_zones_name_unique").on(t.name),
    check("shipping_zones_fee_check", sql`${t.fee} >= 0`),
  ],
);

/* ──────────────────── ADMIN / OPS / SETTINGS ──────────────────── */

export const adminUsers = sqliteTable(
  "admin_users",
  {
    id: text("id").primaryKey().$defaultFn(id),
    name: text("name").notNull(),
    email: text("email").notNull(),
    /** scrypt hash: "scrypt$N$r$p$saltHex$hashHex" (see lib/auth/password.ts). */
    passwordHash: text("password_hash").notNull(),
    role: text("role")
      .$type<"owner" | "manager" | "staff">()
      .notNull()
      .default("staff"),
    isActive: integer("is_active", { mode: "boolean" })
      .notNull()
      .default(true),
    lastLoginAt: integer("last_login_at", { mode: "timestamp" }),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(now),
  },
  (t) => [
    uniqueIndex("admin_users_email_unique").on(t.email),
    check(
      "admin_users_role_check",
      sql`${t.role} in ('owner','manager','staff')`,
    ),
  ],
);

export const auditLogs = sqliteTable(
  "audit_logs",
  {
    id: text("id").primaryKey().$defaultFn(id),
    actorId: text("actor_id").references(() => adminUsers.id, {
      onDelete: "set null",
    }),
    action: text("action").notNull(),
    /** e.g. "order", "product", "coupon". */
    entity: text("entity").notNull(),
    entityId: text("entity_id"),
    /** JSON diff { field: [before, after], … }. */
    diffJson: text("diff_json"),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(now),
  },
  (t) => [
    index("audit_logs_entity_idx").on(t.entity, t.entityId),
    index("audit_logs_actor_idx").on(t.actorId),
    index("audit_logs_created_idx").on(t.createdAt),
  ],
);

/** Key/value store: shop name, logo, contact, socials, payment instructions… */
export const settings = sqliteTable("settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(now)
    .$onUpdate(() => now()),
});

export type InventoryReason =
  | "sale"
  | "restock"
  | "adjustment"
  | "return"
  | "cancel";

export const inventoryMovements = sqliteTable(
  "inventory_movements",
  {
    id: text("id").primaryKey().$defaultFn(id),
    variantId: text("variant_id")
      .notNull()
      .references(() => productVariants.id, { onDelete: "cascade" }),
    /** Signed delta in units. Negative = out of the warehouse. */
    delta: integer("delta").notNull(),
    reason: text("reason").$type<InventoryReason>().notNull(),
    /** Order id, PO id, or free-form reference. */
    referenceId: text("reference_id"),
    actorId: text("actor_id").references(() => adminUsers.id, {
      onDelete: "set null",
    }),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(now),
  },
  (t) => [
    index("inventory_movements_variant_idx").on(t.variantId, t.createdAt),
    index("inventory_movements_reference_idx").on(t.referenceId),
    index("inventory_movements_actor_idx").on(t.actorId),
    check("inventory_movements_delta_check", sql`${t.delta} != 0`),
    check(
      "inventory_movements_reason_check",
      sql`${t.reason} in ('sale','restock','adjustment','return','cancel')`,
    ),
  ],
);

/* ─────────────────────────── REVIEWS + MEDIA CREDITS ─────────────────────────── */

/** Per-product customer reviews. Seeded reviews are demo-marked. */
export const productReviews = sqliteTable(
	"product_reviews",
	{
		id: text("id").primaryKey().$defaultFn(id),
		productId: text("product_id")
			.notNull()
			.references(() => products.id, { onDelete: "cascade" }),
		authorBn: text("author_bn").notNull().default(""),
		authorEn: text("author_en").notNull().default(""),
		cityBn: text("city_bn").notNull().default(""),
		cityEn: text("city_en").notNull().default(""),
		rating: integer("rating").notNull().default(5),
		textBn: text("text_bn").notNull().default(""),
		textEn: text("text_en").notNull().default(""),
		isDemo: integer("is_demo", { mode: "boolean" }).notNull().default(true),
		createdAt: integer("created_at", { mode: "timestamp" })
			.notNull()
			.$defaultFn(now),
	},
	(t) => [index("product_reviews_product_idx").on(t.productId, t.createdAt)],
);

/** Provenance for every marketing media object (photographer/source/license),
 *  or an in-code credit for generated compositions. */
export const mediaCredits = sqliteTable("media_credits", {
	id: text("id").primaryKey().$defaultFn(id),
	r2Key: text("r2_key").notNull().unique(),
	title: text("title").notNull().default(""),
	photographer: text("photographer").notNull().default(""),
	sourceUrl: text("source_url").notNull().default(""),
	license: text("license").notNull().default(""),
	createdAt: integer("created_at", { mode: "timestamp" })
		.notNull()
		.$defaultFn(now),
	updatedAt: integer("updated_at", { mode: "timestamp" })
		.notNull()
		.$defaultFn(now)
		.$onUpdate(() => now()),
});

/* ─────────────────────────── TYPES ─────────────────────────── */

export type Brand = typeof brands.$inferSelect;
export type NewBrand = typeof brands.$inferInsert;
export type Category = typeof categories.$inferSelect;
export type NewCategory = typeof categories.$inferInsert;
export type Product = typeof products.$inferSelect;
export type NewProduct = typeof products.$inferInsert;
export type ProductOption = typeof productOptions.$inferSelect;
export type NewProductOption = typeof productOptions.$inferInsert;
export type ProductVariant = typeof productVariants.$inferSelect;
export type NewProductVariant = typeof productVariants.$inferInsert;
export type ProductReview = typeof productReviews.$inferSelect;
export type NewProductReview = typeof productReviews.$inferInsert;
export type MediaCredit = typeof mediaCredits.$inferSelect;
export type NewMediaCredit = typeof mediaCredits.$inferInsert;
export type ProductImage = typeof productImages.$inferSelect;
export type NewProductImage = typeof productImages.$inferInsert;
export type SizeChartRow = typeof sizeCharts.$inferSelect;
export type NewSizeChartRow = typeof sizeCharts.$inferInsert;
export type Customer = typeof customers.$inferSelect;
export type NewCustomer = typeof customers.$inferInsert;
export type Address = typeof addresses.$inferSelect;
export type NewAddress = typeof addresses.$inferInsert;
export type Cart = typeof carts.$inferSelect;
export type CartItem = typeof cartItems.$inferSelect;
export type Order = typeof orders.$inferSelect;
export type NewOrder = typeof orders.$inferInsert;
export type OrderItem = typeof orderItems.$inferSelect;
export type NewOrderItem = typeof orderItems.$inferInsert;
export type OrderStatusHistoryRow = typeof orderStatusHistory.$inferSelect;
export type PaymentRow = typeof payments.$inferSelect;
export type Coupon = typeof coupons.$inferSelect;
export type NewCoupon = typeof coupons.$inferInsert;
export type ShippingZone = typeof shippingZones.$inferSelect;
export type AdminUser = typeof adminUsers.$inferSelect;
export type AuditLog = typeof auditLogs.$inferSelect;
export type Setting = typeof settings.$inferSelect;
export type InventoryMovement = typeof inventoryMovements.$inferSelect;

/* ── zero-deploy content platform ────────────────────────────────────── */

/**
 * Homepage Builder row. `configJson` is the PUBLISHED config the storefront
 * renders; `draftConfigJson` holds pending edits until "Publish" copies it
 * over (snapshotting the previous published config into content_versions).
 * The section registry (src/features/home/sections/registry.tsx) maps `type`
 * to a component; config shapes are declared there per type.
 */
export const homepageSections = sqliteTable(
	"homepage_sections",
	{
		id: text("id").primaryKey().$defaultFn(id),
		/** Stable key for idempotent seeding; null for owner-created rows. */
		seedKey: text("seed_key").unique(),
		/** Demo section — purgeable from Admin > Demo data. */
		isDemo: integer("is_demo", { mode: "boolean" }).notNull().default(false),
		type: text("type").notNull(),
		sort: integer("sort").notNull().default(0),
		isVisible: integer("is_visible", { mode: "boolean" }).notNull().default(true),
		status: text("status", { enum: ["draft", "published"] })
			.notNull()
			.default("draft"),
		configJson: text("config_json").notNull().default("{}"),
		draftConfigJson: text("draft_config_json"),
		scheduleStart: integer("schedule_start", { mode: "timestamp" }),
		scheduleEnd: integer("schedule_end", { mode: "timestamp" }),
		updatedBy: text("updated_by"),
		updatedAt: integer("updated_at", { mode: "timestamp" })
			.notNull()
			.$defaultFn(now),
	},
	(t) => [
		index("homepage_sections_sort_idx").on(t.sort),
		index("homepage_sections_status_idx").on(t.status, t.isVisible),
	],
);

/**
 * Admin-authored static page (About, Privacy, Returns, Terms, …). Published
 * fields are live; `draftJson` (same shape, nullable) holds pending edits.
 * Body HTML is sanitized at save time (src/lib/security/sanitize.ts).
 */
export const contentPages = sqliteTable(
	"content_pages",
	{
		id: text("id").primaryKey().$defaultFn(id),
		slug: text("slug").notNull().unique(),
		status: text("status", { enum: ["draft", "published"] })
			.notNull()
			.default("draft"),
		titleBn: text("title_bn").notNull(),
		titleEn: text("title_en").notNull(),
		bodyHtmlBn: text("body_html_bn").notNull().default(""),
		bodyHtmlEn: text("body_html_en").notNull().default(""),
		seoTitleBn: text("seo_title_bn"),
		seoTitleEn: text("seo_title_en"),
		seoDescriptionBn: text("seo_description_bn"),
		seoDescriptionEn: text("seo_description_en"),
		draftJson: text("draft_json"),
		publishedAt: integer("published_at", { mode: "timestamp" }),
		updatedBy: text("updated_by"),
		updatedAt: integer("updated_at", { mode: "timestamp" })
			.notNull()
			.$defaultFn(now),
	},
	(t) => [index("content_pages_status_idx").on(t.status)],
);

/** Header/footer navigation entry (Navigation module). */
export const navItems = sqliteTable(
	"nav_items",
	{
		id: text("id").primaryKey().$defaultFn(id),
		seedKey: text("seed_key").unique(),
		location: text("location", { enum: ["header", "footer"] }).notNull(),
		labelBn: text("label_bn").notNull(),
		labelEn: text("label_en").notNull(),
		href: text("href").notNull(),
		sort: integer("sort").notNull().default(0),
		isVisible: integer("is_visible", { mode: "boolean" }).notNull().default(true),
		updatedAt: integer("updated_at", { mode: "timestamp" })
			.notNull()
			.$defaultFn(now),
	},
	(t) => [index("nav_items_location_idx").on(t.location, t.sort)],
);

/** Publish-time snapshot of a home section or page (one-click rollback). */
export const contentVersions = sqliteTable(
	"content_versions",
	{
		id: text("id").primaryKey().$defaultFn(id),
		entity: text("entity", { enum: ["home_section", "page"] }).notNull(),
		entityId: text("entity_id").notNull(),
		snapshotJson: text("snapshot_json").notNull(),
		createdBy: text("created_by"),
		createdAt: integer("created_at", { mode: "timestamp" })
			.notNull()
			.$defaultFn(now),
	},
	(t) => [index("content_versions_entity_idx").on(t.entity, t.entityId)],
);

export type HomepageSection = typeof homepageSections.$inferSelect;
export type NewHomepageSection = typeof homepageSections.$inferInsert;
export type ContentPage = typeof contentPages.$inferSelect;
export type NewContentPage = typeof contentPages.$inferInsert;
export type NavItem = typeof navItems.$inferSelect;
export type NewNavItem = typeof navItems.$inferInsert;
export type ContentVersion = typeof contentVersions.$inferSelect;
