/**
 * SEED SCRIPT — realistic demo data for Juta Ghor (local D1 by default).
 *
 * Usage:
 *   ADMIN_PASSWORD=… npm run db:seed             # local (.wrangler state)
 *   ADMIN_PASSWORD=… npm run db:seed -- --remote # remote D1
 *
 * The owner admin password is read from ADMIN_PASSWORD — NEVER hard-coded,
 * hashed with scrypt before insert.
 *
 * Contents: 3 brands, 5 top categories (+1 child), 12 shoe products with
 * 2–4 colors and 5–8 sizes each (variant total clamped to 40–100),
 * placeholder images, BD shipping zones, coupons, settings, 2 demo
 * customers + addresses, 2 sample orders (snapshots + status history +
 * payments + inventory movements), one owner admin, one demo cart.
 *
 * The script emits SQL and executes it through `wrangler d1 execute`
 * (works for both local and remote; no direct sqlite driver needed).
 */
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ulid } from "ulid";
import { hashPassword } from "@/lib/auth/password";
import { COLORWAYS, hashString } from "@/lib/media/shoe-art";
/* ─────────────────────────── utilities ─────────────────────────── */

/** Deterministic PRNG so seeding twice produces the same shop. */
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(20261201);
const randInt = (min: number, max: number) => min + Math.floor(rand() * (max - min + 1));

/** SQL string literal. */
const q = (v: string): string => `'${v.replace(/'/g, "''")}'`;
const qn = (v: string | null | undefined): string => (v == null ? "null" : q(v));
const qInt = (v: number | null | undefined): string => (v == null ? "null" : String(v));
/** Money: whole taka (input) → paisa (storage). */
const paisa = (taka: number): number => Math.round(taka * 100);
const daysAgoSec = (days: number, hourOffset = 0): number =>
  Math.floor(Date.now() / 1000) - days * 86400 + hourOffset;

/* ─────────────────────────── static data ─────────────────────────── */

/** Swatch hexes for product_options — straight from the art colorways. */
const COLORS: Record<string, string> = Object.fromEntries(
  COLORWAYS.map((c) => [c.nameEn, c.primary]),
);

const BRANDS = [
  { slug: "duronto", name: "Duronto" },
  { slug: "rupali", name: "Rupali Shoes" },
  { slug: "meghna", name: "Meghna Footwear" },
];

const CATEGORIES = [
  { slug: "sneakers", nameEn: "Sneakers", nameBn: "স্নিকার্স" },
  { slug: "formal", nameEn: "Formal Shoes", nameBn: "ফরমাল জুতা" },
  { slug: "sandals", nameEn: "Sandals", nameBn: "স্যান্ডেল" },
  { slug: "boots", nameEn: "Boots", nameBn: "বুটস" },
  { slug: "sports", nameEn: "Sports", nameBn: "স্পোর্টস" },
];
const CHILD_CATEGORIES = [
  { slug: "running", nameEn: "Running", nameBn: "রানিং", parent: "sports" },
];

import { type ProductSpec, PRODUCTS, ADULT_SIZES, KID_SIZES } from "./demo-catalog";

const SIZE_CHART_ROWS: { brand: string | null; cat: string | null; rows: [string, string, string, number][] }[] = [
  // shop-wide default (adult)
  { brand: null, cat: null, rows: [["5", "38", "5.5", 235], ["6", "39", "6.5", 245], ["7", "40", "7.5", 250], ["8", "41.5", "8.5", 260], ["9", "42.5", "9.5", 265], ["10", "44", "10.5", 275], ["11", "45", "11.5", 285]] },
  // kids
  { brand: null, cat: "sneakers", rows: [["1", "33", "1.5", 205], ["2", "34", "2.5", 215], ["3", "35", "3.5", 220], ["4", "36", "4.5", 230], ["5", "37", "5.5", 235]] },
  // Rupali formal runs a touch long
  { brand: "rupali", cat: "formal", rows: [["6", "40", "7", 250], ["7", "41", "8", 255], ["8", "42", "9", 265], ["9", "43", "10", 270], ["10", "44", "11", 280], ["11", "45", "12", 290]] },
];

const ZONES = [
  { name: "Inside Dhaka", districts: ["Dhaka"], feeTaka: 60, thresholdTaka: 3000, days: 2 },
  { name: "Dhaka Sub-urban", districts: ["Gazipur", "Narayanganj", "Narsingdi", "Manikganj", "Munshiganj"], feeTaka: 100, thresholdTaka: 4000, days: 3 },
  { name: "Outside Dhaka", districts: ["Chattogram", "Sylhet", "Khulna", "Rajshahi", "Barishal", "Rangpur", "Mymensingh", "Cumilla", "Bogura", "Jessore", "Cox's Bazar", "Dinajpur", "Faridpur", "Tangail", "Pabna"], feeTaka: 130, thresholdTaka: 5000, days: 5 },
];

const COUPONS = [
  { code: "WELCOME10", type: "percent", value: 10, minTaka: 2000, maxTaka: 500, limit: 500, used: 0 },
  { code: "EID500", type: "fixed", value: 50000, minTaka: 3000, maxTaka: null, limit: 200, used: 1 },
  { code: "FREESHIP", type: "free_shipping", value: 0, minTaka: 1500, maxTaka: null, limit: null, used: 0 },
];

const SETTINGS: Record<string, string> = {
  shop_name: "Juta Ghor",
  shop_name_bn: "জুতা ঘর",
  logo_r2_key: "brand/logo.svg",
  // Announcement bar: custom copy overrides the free-delivery default when set.
  announcement_enabled: "1",
  contact_phone: "+8801700-000000",
  contact_email: "hello@jutaghor.test",
  facebook_url: "https://facebook.com/jutaghor",
  instagram_url: "https://instagram.com/jutaghor",
  whatsapp_number: "+8801700-000000",
  payment_instructions:
    "bKash (Send Money): 01700-000000 (Personal)\nNagad: 01700-000000\nOrder number লিখে টাকা পাঠান, transaction ID ক্যাশিয়ারকে দিন।",
  low_stock_default: "4",
  currency: "BDT",
  currency_symbol: "৳",
  free_shipping_threshold: "300000",
  invoice_footer: "ধন্যবাদ! আবার আসবেন — Juta Ghor",
};

/* ─────────────────────────── generated data ─────────────────────────── */

interface VariantRow {
  id: string;
  productId: string;
  colorId: string;
  size: string;
  sku: string;
  barcode: string;
  priceOverride: number | null;
  stock: number;
  threshold: number;
}

const brandIds = new Map(BRANDS.map((b) => [b.slug, ulid()]));
const categoryIds = new Map(
  [...CATEGORIES, ...CHILD_CATEGORIES].map((c) => [c.slug, ulid()]),
);
const productIds = new Map(PRODUCTS.map((p) => [p.slug, ulid()]));

const optionRows: {
  id: string;
  productId: string;
  colorName: string;
  colorHex: string;
  sortOrder: number;
}[] = [];
const variantRows: VariantRow[] = [];
const imageRows: {
  id: string;
  productId: string;
  colorId: string | null;
  r2Key: string;
  alt: string;
  sortOrder: number;
  isPrimary: boolean;
}[] = [];

/** Not every color ships in every size — restock patterns differ. */
for (const spec of PRODUCTS) {
  const productId = productIds.get(spec.slug)!;
  spec.colorNames.forEach((colorName, colorIdx) => {
    const optionId = ulid();
    optionRows.push({
      id: optionId,
      productId,
      colorName,
      colorHex: COLORS[colorName]!,
      sortOrder: colorIdx,
    });

    const colorSlug = colorName.toLowerCase();
    // sizes per color: a varying slice of the product's size list (5–8 range)
    const sizeCount = Math.min(
      spec.sizes.length,
      Math.max(2, Math.round(spec.sizes.length * (0.55 + rand() * 0.4))),
    );
    const chosen = spec.sizes.slice(0, sizeCount);
    for (const size of chosen) {
      // Stock mix: ~12% out (0), ~18% low (1–3), rest 4–30.
      const roll = rand();
      const stock = roll < 0.12 ? 0 : roll < 0.3 ? randInt(1, 3) : randInt(4, 30);
      variantRows.push({
        id: ulid(),
        productId,
        colorId: optionId,
        size,
        sku: `${spec.slug.slice(0, 3).toUpperCase()}-${colorSlug.slice(0, 3).toUpperCase()}-${size}-${hashString(spec.slug).toString(36).slice(0, 4).toUpperCase()}`,
        barcode: `880${randInt(1000000000, 9999999999)}`,
        priceOverride: rand() < 0.12 ? paisa(spec.priceTaka + randInt(-3, 3) * 100) : null,
        stock,
        threshold: 4,
      });
    }
    // Four gallery images per color, rendered by the parametric art library:
    // -1 side · -2 mirrored · -3 top · -4 detail (macro crop).
    const views: [number, string, string][] = [
      [1, `${spec.nameEn} — ${colorName}`, "side"],
      [2, `${spec.nameEn} — ${colorName} (mirrored view)`, "mirrored"],
      [3, `${spec.nameEn} — ${colorName} (top view)`, "top"],
      [4, `${spec.nameEn} — ${colorName} (stitch detail)`, "detail"],
    ];
    for (const [n, alt] of views) {
      imageRows.push({
        id: ulid(),
        productId,
        colorId: optionId,
        r2Key: `products/${spec.slug}/${colorSlug}-${n}.webp`,
        alt,
        sortOrder: (colorIdx + 1) * 10 + n,
        isPrimary: colorIdx === 0 && n === 1,
      });
    }
  });
}

// Variant count now scales with the 24-product catalog — cap per product so
// no single product dominates (the old 40–100 total band was for 12 items).
{
  const byProduct = new Map<string, VariantRow[]>();
  for (const v of variantRows) {
    const list = byProduct.get(v.productId) ?? [];
    list.push(v);
    byProduct.set(v.productId, list);
  }
  for (const list of byProduct.values()) {
    if (list.length > 30) list.length = 30;
  }
  variantRows.length = 0;
  for (const list of byProduct.values()) variantRows.push(...list);
}

/* Demo customers + addresses */
const customerA = { id: ulid(), name: "Rafiq Ahmed", phone: "01712345678", email: "rafiq@example.test", createdAt: daysAgoSec(120) };
const customerB = { id: ulid(), name: "Nusrat Jahan", phone: "01898765432", createdAt: daysAgoSec(60) };
const addressA = {
  id: ulid(),
  customerId: customerA.id,
  label: "Home",
  recipient: customerA.name,
  phone: customerA.phone,
  division: "Dhaka",
  district: "Dhaka",
  area: "Dhanmondi",
  addressLine: "House 27, Road 5, Dhanmondi",
  createdAt: daysAgoSec(120),
};

/** Sample orders reference existing variants (first stock>0 rows). */
function firstVariantWithStock(productId: string, minQty: number): VariantRow {
  const row = variantRows.find((v) => v.productId === productId && v.stock >= minQty);
  if (!row) throw new Error(`no variant with stock >= ${minQty} for ${productId}`);
  return row;
}

interface DemoOrderItem {
  variant: VariantRow;
  quantity: number;
}
function orderSnapshot(item: DemoOrderItem) {
  const spec = PRODUCTS.find((p) => productIds.get(p.slug) === item.variant.productId)!;
  const color = optionRows.find((o) => o.id === item.variant.colorId)!;
  return {
    productNameBn: spec.nameBn,
    productNameEn: spec.nameEn,
    colorName: color.colorName,
    colorHex: color.colorHex,
    size: item.variant.size,
    sku: item.variant.sku,
    imageKey: `products/${spec.slug}/${color.colorName.toLowerCase()}-1.webp`,
    unitPrice: item.variant.priceOverride ?? paisa(spec.priceTaka),
    quantity: item.quantity,
  };
}

const orderA_items: DemoOrderItem[] = [
  { variant: firstVariantWithStock(productIds.get("urban-runner")!, 5), quantity: 2 },
  { variant: firstVariantWithStock(productIds.get("street-canvas")!, 3), quantity: 1 },
];
const orderA_subtotal = orderA_items.reduce(
  (s, i) => s + orderSnapshot(i).unitPrice * i.quantity,
  0,
);
const orderA = {
  id: ulid(),
  orderNumber: "JG-260115-DEMO",
  customerId: customerA.id,
  contact: customerA,
  address: addressA,
  subtotal: orderA_subtotal,
  discountTotal: 0,
  shippingFee: paisa(60),
  grandTotal: orderA_subtotal + paisa(60),
  paymentMethod: "cod",
  paymentStatus: "paid",
  fulfillment: "delivered",
  note: "Deliver after 6pm please",
  createdAt: daysAgoSec(20),
};

const orderB_items: DemoOrderItem[] = [
  { variant: firstVariantWithStock(productIds.get("classic-derby")!, 2), quantity: 1 },
];
const orderB_subtotal = orderB_items.reduce(
  (s, i) => s + orderSnapshot(i).unitPrice * i.quantity,
  0,
);
const orderB = {
  id: ulid(),
  orderNumber: "JG-260118-DEMO",
  customerId: null as string | null,
  contact: customerB,
  ship: {
    recipient: customerB.name,
    phone: customerB.phone,
    division: "Dhaka",
    district: "Gazipur",
    area: "Tongi",
    addressLine: "Sector 4, Road 11, Uttara Extension",
  },
  subtotal: orderB_subtotal,
  discountTotal: paisa(500),
  couponCode: "EID500",
  shippingFee: paisa(100),
  grandTotal: orderB_subtotal - paisa(500) + paisa(100),
  paymentMethod: "bkash",
  paymentStatus: "pending_verification",
  fulfillment: "confirmed",
  note: null as string | null,
  createdAt: daysAgoSec(3),
};

/* ─────────────────────────── SQL emission ─────────────────────────── */

const stmts: string[] = [];

// Clean slate (children first — FKs are enforced).
for (const table of [
  "cart_items", "carts", "order_items", "order_status_history", "payments",
  "orders", "inventory_movements", "product_images", "product_variants",
  "product_options", "product_search", "products", "size_charts",
  "addresses", "customers", "categories", "brands", "coupons",
  "shipping_zones", "admin_users", "audit_logs", "settings",
]) {
  stmts.push(`DELETE FROM ${table};`);
}

// Brands / categories / products
for (const b of BRANDS) {
  stmts.push(
    `INSERT INTO brands (id, slug, name, logo) VALUES (${q(brandIds.get(b.slug)!)}, ${q(b.slug)}, ${q(b.name)}, ${qn(`brand/${b.slug}.svg`)});`,
  );
}
CATEGORIES.forEach((c, i) => {
  stmts.push(
    `INSERT INTO categories (id, parent_id, slug, name_bn, name_en, image, sort_order, is_active) VALUES (${q(categoryIds.get(c.slug)!)}, null, ${q(c.slug)}, ${q(c.nameBn)}, ${q(c.nameEn)}, ${qn(`categories/${c.slug}.webp`)}, ${i}, 1);`,
  );
});
CHILD_CATEGORIES.forEach((c, i) => {
  stmts.push(
    `INSERT INTO categories (id, parent_id, slug, name_bn, name_en, image, sort_order, is_active) VALUES (${q(categoryIds.get(c.slug)!)}, ${q(categoryIds.get(c.parent)!)}, ${q(c.slug)}, ${q(c.nameBn)}, ${q(c.nameEn)}, null, ${i}, 1);`,
  );
});
PRODUCTS.forEach((p, i) => {
  stmts.push(
    `INSERT INTO products (id, slug, name_bn, name_en, description_bn, description_en, brand_id, category_id, gender, material, tags, base_price, compare_at_price, status, is_featured, is_demo, seo_title, seo_description, created_at, updated_at) VALUES (${q(productIds.get(p.slug)!)}, ${q(p.slug)}, ${q(p.nameBn)}, ${q(p.nameEn)}, ${q(p.descBn)}, ${q(p.descEn)}, ${q(brandIds.get(p.brand)!)}, ${q(categoryIds.get(p.category)!)}, ${q(p.gender)}, ${q(p.material)}, ${q(p.tags)}, ${paisa(p.priceTaka)}, ${p.compareAtTaka ? paisa(p.compareAtTaka) : "null"}, ${q("active")}, ${p.featured ? 1 : 0}, 1, ${qn(`${p.nameEn} | Juta Ghor`)}, ${qn(`Buy ${p.nameEn} (${p.nameBn}) online in Bangladesh. Free delivery over ৳3000 inside Dhaka.`)}, ${daysAgoSec(90 - i * 5)}, ${daysAgoSec(2)});`,
  );
});

// Options / variants / images
for (const o of optionRows) {
  stmts.push(
    `INSERT INTO product_options (id, product_id, color_name, color_hex, sort_order) VALUES (${q(o.id)}, ${q(o.productId)}, ${q(o.colorName)}, ${q(o.colorHex)}, ${o.sortOrder});`,
  );
}
for (const v of variantRows) {
  stmts.push(
    `INSERT INTO product_variants (id, product_id, color_id, size, sku, barcode, price_override, stock_quantity, low_stock_threshold, is_active) VALUES (${q(v.id)}, ${q(v.productId)}, ${q(v.colorId)}, ${q(v.size)}, ${q(v.sku)}, ${q(v.barcode)}, ${qInt(v.priceOverride)}, ${v.stock}, ${v.threshold}, 1);`,
  );
}
for (const img of imageRows) {
  stmts.push(
    `INSERT INTO product_images (id, product_id, color_id, r2_key, alt, sort_order, is_primary, is_demo) VALUES (${q(img.id)}, ${q(img.productId)}, ${img.colorId ? q(img.colorId) : "null"}, ${q(img.r2Key)}, ${q(img.alt)}, ${img.sortOrder}, ${img.isPrimary ? 1 : 0}, 1);`,
  );
}

// Size charts
for (const chart of SIZE_CHART_ROWS) {
  for (const [uk, eu, us, cmX10] of chart.rows) {
    stmts.push(
      `INSERT INTO size_charts (id, brand_id, category_id, uk, eu, us, cm_x10) VALUES (${q(ulid())}, ${chart.brand ? q(brandIds.get(chart.brand)!) : "null"}, ${chart.cat ? q(categoryIds.get(chart.cat)!) : "null"}, ${q(uk)}, ${q(eu)}, ${q(us)}, ${cmX10});`,
    );
  }
}

// Customers + addresses
stmts.push(
  `INSERT INTO customers (id, name, phone, email, created_at) VALUES (${q(customerA.id)}, ${q(customerA.name)}, ${q(customerA.phone)}, ${customerA.email ? q(customerA.email) : "null"}, ${customerA.createdAt});`,
);
stmts.push(
  `INSERT INTO customers (id, name, phone, email, created_at) VALUES (${q(customerB.id)}, ${q(customerB.name)}, ${q(customerB.phone)}, null, ${customerB.createdAt});`,
);
stmts.push(
  `INSERT INTO addresses (id, customer_id, label, recipient, phone, division, district, area, address_line, is_default, created_at) VALUES (${q(addressA.id)}, ${q(addressA.customerId)}, ${q(addressA.label)}, ${q(addressA.recipient)}, ${q(addressA.phone)}, ${q(addressA.division)}, ${q(addressA.district)}, ${q(addressA.area)}, ${q(addressA.addressLine)}, 1, ${addressA.createdAt});`,
);

// Coupons / zones
for (const c of COUPONS) {
  stmts.push(
    `INSERT INTO coupons (id, code, type, value, min_order, max_discount, usage_limit, used_count, starts_at, ends_at, is_active, created_at) VALUES (${q(ulid())}, ${q(c.code)}, ${q(c.type)}, ${c.value}, ${c.minTaka ? paisa(c.minTaka) : "null"}, ${c.maxTaka ? paisa(c.maxTaka) : "null"}, ${c.limit ?? "null"}, ${c.used}, null, null, 1, ${daysAgoSec(30)});`,
  );
}
for (const z of ZONES) {
  stmts.push(
    `INSERT INTO shipping_zones (id, name, districts, fee, free_shipping_threshold, estimated_days, is_active) VALUES (${q(ulid())}, ${q(z.name)}, ${q(JSON.stringify(z.districts))}, ${paisa(z.feeTaka)}, ${paisa(z.thresholdTaka)}, ${z.days}, 1);`,
  );
}

// Orders + items + history + payments + movements. Variant stock values
// above are the FINAL levels; the movements ledger documents the sales.
function emitOrder(
  o: typeof orderA | typeof orderB,
  items: DemoOrderItem[],
  history: { from: string | null; to: string; by: string; note: string | null; at: number }[],
) {
  const couponSubquery = "couponCode" in o && o.couponCode ? `(SELECT id FROM coupons WHERE code = ${q(o.couponCode)})` : "null";
  const ship = "address" in o ? o.address : o.ship;
  stmts.push(
    `INSERT INTO orders (id, order_number, customer_id, coupon_id, guest_name, guest_phone, guest_email, ship_recipient, ship_phone, ship_division, ship_district, ship_area, ship_address_line, ship_postcode, subtotal, discount_total, shipping_fee, grand_total, payment_method, payment_status, fulfillment_status, note, admin_note, created_at, updated_at) VALUES (${q(o.id)}, ${q(o.orderNumber)}, ${o.customerId ? q(o.customerId) : "null"}, ${couponSubquery}, ${q(o.contact.name)}, ${q(o.contact.phone)}, null, ${q(ship.recipient)}, ${q(ship.phone)}, ${q(ship.division)}, ${q(ship.district)}, ${q(ship.area)}, ${q(ship.addressLine)}, null, ${o.subtotal}, ${o.discountTotal}, ${o.shippingFee}, ${o.grandTotal}, ${q(o.paymentMethod)}, ${q(o.paymentStatus)}, ${q(o.fulfillment)}, ${o.note ? q(o.note) : "null"}, null, ${o.createdAt}, ${o.createdAt + 3600});`,
  );
  for (const item of items) {
    const s = orderSnapshot(item);
    stmts.push(
      `INSERT INTO order_items (id, order_id, variant_id, product_name_bn, product_name_en, color_name, color_hex, size, sku, image_key, unit_price, quantity, line_total) VALUES (${q(ulid())}, ${q(o.id)}, ${q(item.variant.id)}, ${q(s.productNameBn)}, ${q(s.productNameEn)}, ${q(s.colorName)}, ${q(s.colorHex)}, ${q(s.size)}, ${q(s.sku)}, ${q(s.imageKey)}, ${s.unitPrice}, ${s.quantity}, ${s.unitPrice * s.quantity});`,
    );
  }
  for (const h of history) {
    stmts.push(
      `INSERT INTO order_status_history (id, order_id, from_status, to_status, changed_by, note, created_at) VALUES (${q(ulid())}, ${q(o.id)}, ${h.from ? q(h.from) : "null"}, ${q(h.to)}, ${q(h.by)}, ${h.note ? q(h.note) : "null"}, ${h.at});`,
    );
  }
  stmts.push(
    `INSERT INTO payments (id, order_id, method, amount, sender_number, transaction_id, status, verified_by, verified_at, created_at) VALUES (${q(ulid())}, ${q(o.id)}, ${q(o.paymentMethod)}, ${o.grandTotal}, ${o.paymentMethod === "cod" ? "null" : q(o.contact.phone)}, ${o.paymentMethod === "cod" ? "null" : q(`TXN${o.orderNumber.slice(-4)}DEMO`)}, ${q(o.paymentStatus)}, ${o.paymentStatus === "paid" ? q("system-demo") : "null"}, ${o.paymentStatus === "paid" ? o.createdAt + 7200 : "null"}, ${o.createdAt});`,
  );
  for (const item of items) {
    stmts.push(
      `INSERT INTO inventory_movements (id, variant_id, delta, reason, reference_id, actor_id, created_at) VALUES (${q(ulid())}, ${q(item.variant.id)}, ${-item.quantity}, 'sale', ${q(o.id)}, null, ${o.createdAt});`,
    );
  }
}

emitOrder(orderA, orderA_items, [
  { from: null, to: "pending", by: "system", note: "Order placed", at: orderA.createdAt },
  { from: "pending", to: "confirmed", by: "system-demo", note: null, at: orderA.createdAt + 3600 },
  { from: "confirmed", to: "packed", by: "system-demo", note: null, at: orderA.createdAt + 86400 },
  { from: "packed", to: "shipped", by: "system-demo", note: "Courier DS-1182", at: orderA.createdAt + 172800 },
  { from: "shipped", to: "delivered", by: "system-demo", note: null, at: orderA.createdAt + 259200 },
]);
emitOrder(orderB, orderB_items, [
  { from: null, to: "pending", by: "system", note: "Order placed", at: orderB.createdAt },
  { from: "pending", to: "confirmed", by: "system-demo", note: "bKash txn received", at: orderB.createdAt + 5400 },
]);

// One demo session cart with two lines.
{
  const cartId = ulid();
  stmts.push(
    `INSERT INTO carts (id, session_id, customer_id, created_at, updated_at, expires_at) VALUES (${q(cartId)}, ${q("demo-session-0001")}, null, ${daysAgoSec(1)}, ${daysAgoSec(1)}, ${Math.floor(Date.now() / 1000) + 30 * 86400});`,
  );
  for (const v of variantRows.filter((x) => x.stock > 5).slice(0, 2)) {
    stmts.push(
      `INSERT INTO cart_items (id, cart_id, variant_id, quantity, added_at) VALUES (${q(ulid())}, ${q(cartId)}, ${q(v.id)}, 1, ${daysAgoSec(1)});`,
    );
  }
}

// Owner admin (password from env, scrypt-hashed — never stored raw).
{
  const email = (process.env.ADMIN_EMAIL ?? "admin@jutaghor.test").toLowerCase();
  const hash = await hashPassword(process.env.ADMIN_PASSWORD!);
  stmts.push(
    `INSERT INTO admin_users (id, name, email, password_hash, role, is_active, last_login_at, created_at) VALUES (${q(ulid())}, ${q("Shop Owner")}, ${q(email)}, ${q(hash)}, 'owner', 1, null, ${daysAgoSec(180)});`,
  );
}

// Settings
for (const [key, value] of Object.entries(SETTINGS)) {
  stmts.push(
    `INSERT INTO settings (key, value, updated_at) VALUES (${q(key)}, ${q(value)}, ${daysAgoSec(1)});`,
  );
}

// Audit rows for realism.
stmts.push(
  `INSERT INTO audit_logs (id, actor_id, action, entity, entity_id, diff_json, created_at) VALUES (${q(ulid())}, null, 'seed.database', 'system', 'seed', null, ${daysAgoSec(0)});`,
);
stmts.push(
  `INSERT INTO audit_logs (id, actor_id, action, entity, entity_id, diff_json, created_at) VALUES (${q(ulid())}, null, 'coupon.created', 'coupon', 'EID500', ${q('{"value":[null,50000]}')}, ${daysAgoSec(30)});`,
);

/* ───────────────── zero-deploy content platform ───────────────── */

// Homepage sections (Homepage Builder) — idempotent via seed_key.
const SECTION_SEEDS: { key: string; type: string; config: Record<string, unknown> }[] = [
  {
    key: "hero",
    type: "hero",
    config: {
      imageKey: "content/hero-1200.webp",
      slides: [
        {
          eyebrowBn: "নতুন সিজন · নতুন আগমন", eyebrowEn: "New season · New arrivals",
          titleBn: "আরামে হাঁটুন, গর্বে হাঁটুন", titleEn: "Walk comfortable, walk proud",
          subtitleBn: "প্রতিটি মডেল প্রতিটি রঙ ও সাইজে — লাইভ স্টক আর ক্যাশ অন ডেলিভারি সুবিধায়।",
          subtitleEn: "Every model in every color and size — with live stock and cash on delivery.",
          ctaLabelBn: "শপিং শুরু করুন", ctaLabelEn: "Shop now",
          href: "/products", imageKey: "content/hero-1-1600.webp", mobileImageKey: "content/hero-1-960.webp",
        },
        {
          eyebrowBn: "ঈদ কালেকশন ২০২৬", eyebrowEn: "Eid Collection 2026",
          titleBn: "উৎসবের জন্য প্রিমিয়াম ফরমাল", titleEn: "Premium formal for the festive season",
          subtitleBn: "চামড়ার ফিনিশ, আরামদায়ক ফিট — ঈদের প্রতিটি মুহূর্তের জন্য।",
          subtitleEn: "Leather finishes and a comfortable fit for every Eid moment.",
          ctaLabelBn: "কালেকশন দেখুন", ctaLabelEn: "Shop the collection",
          href: "/products?category=formal", imageKey: "content/hero-2-1600.webp", mobileImageKey: "content/hero-2-960.webp",
        },
        {
          eyebrowBn: "স্ট্রিট স্টাইল", eyebrowEn: "Street style",
          titleBn: "প্রতিদিনের স্নিকার্স", titleEn: "Everyday sneakers, every color",
          subtitleBn: "ক্যানভাস থেকে রানিং — স্টক লাইভ, সাইজ সব আছে।",
          subtitleEn: "Canvas to running — live stock, every size.",
          ctaLabelBn: "স্নিকার্স দেখুন", ctaLabelEn: "Shop sneakers",
          href: "/products?category=sneakers", imageKey: "content/hero-3-1600.webp", mobileImageKey: "content/hero-3-960.webp",
        },
      ],
    },
  },
  {
    key: "promo-tiles",
    type: "promo_tiles",
    config: {
      tiles: [
        { titleBn: "মেন", titleEn: "Men", href: "/products?gender=men", imageKey: "content/tile-men.webp" },
        { titleBn: "উমেন", titleEn: "Women", href: "/products?gender=women", imageKey: "content/tile-women.webp" },
        { titleBn: "কিডস", titleEn: "Kids", href: "/products?gender=kids", imageKey: "content/tile-kids.webp" },
        { titleBn: "সেল", titleEn: "Sale", href: "/products?sale=1", imageKey: "content/tile-sale.webp" },
      ],
    },
  },
  {
    key: "value-props",
    type: "value_props",
    config: {
      items: [
        { icon: "cod", labelBn: "ক্যাশ অন ডেলিভারি", labelEn: "Cash on Delivery", hintBn: "পণ্য হাতে পেয়ে পেমেন্ট", hintEn: "Pay when it arrives" },
        { icon: "exchange", labelBn: "সহজ এক্সচেঞ্জ", labelEn: "Easy exchange", hintBn: "৭ দিনের এক্সচেঞ্জ", hintEn: "7-day exchange" },
        { icon: "truck", labelBn: "দ্রুত ডেলিভারি", labelEn: "Fast delivery", hintBn: "সারাদেশে ২৪–৭২ ঘণ্টা", hintEn: "24–72h nationwide" },
      ],
    },
  },
  { key: "category-tiles", type: "category_tiles", config: {} },
  {
    key: "new-arrivals",
    type: "product_carousel",
    config: { eyebrowBn: "নতুন", eyebrowEn: "New", titleBn: "নতুন আগমন", titleEn: "New arrivals", source: "newest", layout: "carousel", limit: 8 },
  },
  {
    key: "banner-eid",
    type: "banner",
    config: {
      titleBn: "ঈদ কালেকশন ২০২৬", titleEn: "Eid Collection 2026",
      bodyBn: "প্রিমিয়াম ফরমাল ও স্নিকার্স — আপনার পছন্দের রঙে।", bodyEn: "Premium formal & sneakers — in your color.",
      ctaLabelBn: "কালেকশন দেখুন", ctaLabelEn: "Shop the collection",
      href: "/products?category=formal", imageKey: "content/banner-eid-1600.webp",
    },
  },
  {
    key: "best-sellers",
    type: "product_carousel",
    config: {
      eyebrowBn: "জনপ্রিয়", eyebrowEn: "Popular",
      titleBn: "বেস্ট সেলার", titleEn: "Best sellers",
      source: "featured", layout: "grid", limit: 8,
      tabs: [
        { labelBn: "মেন", labelEn: "Men", source: "gender:men", limit: 8 },
        { labelBn: "উমেন", labelEn: "Women", source: "gender:women", limit: 8 },
        { labelBn: "কিডস", labelEn: "Kids", source: "gender:kids", limit: 8 },
      ],
    },
  },
  { key: "brand-strip", type: "brand_strip", config: {} },
  {
    key: "testimonials",
    type: "testimonials",
    config: {
      titleBn: "কাস্টমার রিভিউ", titleEn: "Customer reviews",
      items: [
        { authorBn: "তানজিল আহমেদ", authorEn: "Tanzil Ahmed", cityBn: "ঢাকা", cityEn: "Dhaka", textBn: "জুতার কোয়ালিটি দুর্দান্ত, ডেলিভারিও দ্রুত ছিল।", textEn: "Excellent quality and quick delivery.", rating: 5 },
        { authorBn: "নুসরাত জাহান", authorEn: "Nusrat Jahan", cityBn: "চট্টগ্রাম", cityEn: "Chattogram", textBn: "সাইজ পারফেক্ট ছিল, ধন্যবাদ!", textEn: "Perfect fit, thank you!", rating: 5 },
        { authorBn: "রাফি হাসান", authorEn: "Rafi Hassan", cityBn: "সিলেট", cityEn: "Sylhet", textBn: "ভালো লাগল, এক্সচেঞ্জও সহজ ছিল।", textEn: "Liked it; exchange was easy too.", rating: 4 },
      ],
    },
  },
  { key: "shop-by-size", type: "shop_by_size", config: {} },
  {
    key: "lookbook",
    type: "lookbook",
    config: {
      titleBn: "লুকবুক", titleEn: "Lookbook",
      images: [
        { key: "content/look1.webp", altBn: "রাস্তার স্টাইল", altEn: "Street style" },
        { key: "content/look2.webp", altBn: "সাদা স্নিকার্স", altEn: "White sneakers" },
        { key: "content/look3.webp", altBn: "লেদার কারুকাজ", altEn: "Leather craftsmanship" },
        { key: "content/look4.webp", altBn: "জুতার কালেকশন", altEn: "Shoe collection flat lay" },
      ],
    },
  },
  {
    key: "rich-text-about",
    type: "rich_text",
    config: {
      titleBn: "জুতা ঘর সম্পর্কে", titleEn: "About Juta Ghor",
      bodyHtmlBn: "<p>জুতা ঘর — বাংলাদেশের প্রিমিয়াম জুতার অনলাইন শপ। আমরা ক্যাশ অন ডেলিভারি, bKash ও Nagad-এ পেমেন্ট নিই এবং সারাদেশে দ্রুত ডেলিভারি করি।</p>",
      bodyHtmlEn: "<p>Juta Ghor — a premium footwear shop in Bangladesh. We accept Cash on Delivery, bKash and Nagad, and deliver fast nationwide.</p>",
    },
  },
];
SECTION_SEEDS.forEach((s, i) => {
  stmts.push(
    `INSERT INTO homepage_sections (id, seed_key, type, sort, is_visible, status, is_demo, config_json, updated_at) VALUES (${q(ulid())}, ${q(s.key)}, ${q(s.type)}, ${i}, 1, 'published', 1, ${q(JSON.stringify(s.config))}, ${daysAgoSec(1)}) ON CONFLICT(seed_key) DO NOTHING;`,
  );
});

/* ───────────── demo reviews (is_demo=1; removed with demo data) ───────────── */

const REVIEW_SEEDS: {
  productSlug: string;
  authorBn: string;
  authorEn: string;
  cityBn: string;
  cityEn: string;
  rating: number;
  textBn: string;
  textEn: string;
  days: number;
}[] = [
  { productSlug: "urban-runner", authorBn: "তানভীর হাসান", authorEn: "Tanvir Hasan", cityBn: "ধানমন্ডি, ঢাকা", cityEn: "Dhanmondi, Dhaka", rating: 5, textBn: "প্রতিদিন অফিস ফেরাগামি দৌড়াই — এক মাস পরেও সোল দুর্দান্ত, পা ব্যথা হয় না।", textEn: "I jog home from work daily — a month in, the sole is holding up and my feet feel great.", days: 12 },
  { productSlug: "urban-runner", authorBn: "শাকিল আহমেদ", authorEn: "Shakil Ahmed", cityBn: "উত্তরা, ঢাকা", cityEn: "Uttara, Dhaka", rating: 4, textBn: "সাইজ এক নম্বর বড় নিলে পারফেক্ট ফিট। মেশ সত্যিই হালকা।", textEn: "Go one size up for a perfect fit. The mesh is genuinely light.", days: 25 },
  { productSlug: "urban-runner", authorBn: "মিম আক্তার", authorEn: "Mim Akter", cityBn: "সিলেট", cityEn: "Sylhet", rating: 5, textBn: "ডেলিভারি দুই দিনে পেয়েছি, রঙ ছবির মতোই। দামের তুলনায় সেরা।", textEn: "Delivered in two days and the color matches the photos. Best value at this price.", days: 40 },
  { productSlug: "street-canvas", authorBn: "রাফসান জাহিদ", authorEn: "Rafsan Zahid", cityBn: "চট্টগ্রাম", cityEn: "Chattogram", rating: 5, textBn: "ভার্সিটির সাথে ক্লাসিক লুক — ক্যানভাসের মান ভালো, এক্সচেঞ্জও সহজ ছিল।", textEn: "Classic look with any university outfit — good canvas quality and an easy exchange.", days: 9 },
  { productSlug: "street-canvas", authorBn: "নাজমুল ইসলাম", authorEn: "Nazmul Islam", cityBn: "খুলনা", cityEn: "Khulna", rating: 4, textBn: "সাদা রঙটা একটু তাড়াতাড়ি নোংরা হয়, তবে ধুলে আবার নতুন।", textEn: "The white pair picks up dirt fast, but a wash brings it right back.", days: 33 },
  { productSlug: "classic-derby", authorBn: "ফারহান চৌধুরী", authorEn: "Farhan Chowdhury", cityBn: "গুলশান, ঢাকা", cityEn: "Gulshan, Dhaka", rating: 5, textBn: "বিয়ের জন্য নিয়েছিলাম — লেদারের ফিনিশ অসাধারণ, সবাই জিজ্ঞেস করছিল কোথা থেকে।", textEn: "Bought it for a wedding — the leather finish is superb, everyone asked where from.", days: 18 },
  { productSlug: "classic-derby", authorBn: "ইমরান কবির", authorEn: "Imran Kabir", cityBn: "রাজশাহী", cityEn: "Rajshahi", rating: 4, textBn: "অফিসে রোজ পরি; প্রথম সপ্তাহে একটু কড়া ছিল, এখন আরামদায়ক।", textEn: "Daily office wear; stiff the first week, comfortable since.", days: 50 },
  { productSlug: "sky-pop", authorBn: "সাদিয়া রহমান", authorEn: "Sadia Rahman", cityBn: "মিরপুর, ঢাকা", cityEn: "Mirpur, Dhaka", rating: 5, textBn: "নিট আপার এত নরম যে বাসে দাঁড়িয়ে থাকাও আরাম। ক্রিম রঙ প্রিমিয়াম লাগে।", textEn: "The knit is so soft that even the bus ride feels comfortable. Cream looks premium.", days: 7 },
  { productSlug: "sky-pop", authorBn: "তাসনিম হক", authorEn: "Tasnim Haque", cityBn: "বরিশাল", cityEn: "Barishal", rating: 4, textBn: "সোল আরেকটু মোটা হলে পারফেক্ট হতো, তবু দামের তুলনায় ভালো।", textEn: "A thicker sole would make it perfect, but still good value.", days: 21 },
  { productSlug: "comfy-slide", authorBn: "জুনায়েদ আলম", authorEn: "Junaid Alam", cityBn: "মালিবাগ, ঢাকা", cityEn: "Malibagh, Dhaka", rating: 5, textBn: "ঘরে ভ্রমণে সব জায়গায় সাথে; EVA ফুটবেড বাস্তবেই নরম।", textEn: "Worn indoors and on trips alike; the EVA footbed really is soft.", days: 15 },
  { productSlug: "comfy-slide", authorBn: "রিয়া চৌধুরী", authorEn: "Riya Chowdhury", cityBn: "কক্সবাজার", cityEn: "Cox's Bazar", rating: 4, textBn: "সমুদ্রে নিয়ে গিয়েছিলাম — পানিতে ভালোই চলে, দ্রুত শুকায়।", textEn: "Took it to the beach — handled the water fine and dries fast.", days: 28 },
  { productSlug: "monsoon-trek", authorBn: "আরিফুল ইসলাম", authorEn: "Ariful Islam", cityBn: "রংপুর", cityEn: "Rangpur", rating: 5, textBn: "বর্ষায় কাদা-জলে প্রতিদিন হাঁটি — ভেতরে এক ফোঁটা পানিও ঢুকেনি।", textEn: "Daily walks through monsoon slush — not a drop got inside.", days: 35 },
  { productSlug: "velvet-loafer", authorBn: "মেহজাবিন কারিম", authorEn: "Mehzabin Karim", cityBn: "বনানী, ঢাকা", cityEn: "Banani, Dhaka", rating: 5, textBn: "গাউনের সাথে ভেলভেটটা জমে গেছে; ইনসোলে সারারাত দাঁড়ানো সহজ লেগেছে।", textEn: "The velvet pairs beautifully with gowns; the insole made a whole evening of standing easy.", days: 11 },
  { productSlug: "jute-twin-strap", authorBn: "সুমাইয়া ইসলাম", authorEn: "Sumaiya Islam", cityBn: "যশোর", cityEn: "Jashore", rating: 5, textBn: "পাটের ফুটবেড দেখতে ও পরতে দুটোই ভালো; দেশি-মডার্ন লুক পেয়েছি।", textEn: "The jute footbed looks and wears well — a proper desi-modern look.", days: 30 },
];
for (const r of REVIEW_SEEDS) {
  const productId = productIds.get(r.productSlug);
  if (!productId) continue;
  stmts.push(
    `INSERT INTO product_reviews (id, product_id, author_bn, author_en, city_bn, city_en, rating, text_bn, text_en, is_demo, created_at) VALUES (${q(ulid())}, ${q(productId)}, ${q(r.authorBn)}, ${q(r.authorEn)}, ${q(r.cityBn)}, ${q(r.cityEn)}, ${r.rating}, ${q(r.textBn)}, ${q(r.textEn)}, 1, ${daysAgoSec(r.days)});`,
  );
}

/* ───────────── media credits for the demo marketing media ───────────── */

/** Every demo marketing asset carries a credit row (photographer/source or
 * "generated in code"); admin-uploaded real photos replace these rows. */
const MEDIA_CREDIT_SEEDS: { key: string; title: string; photographer: string; source: string; license: string }[] = [
  ...["1", "2", "3"].flatMap((n) => [
    { key: `content/hero-${n}-1600.webp`, title: `Hero slide ${n} (desktop 16:7)`, photographer: "Juta Ghor studio (in-code art)", source: "generated", license: "In-code artwork — no third-party source" },
    { key: `content/hero-${n}-960.webp`, title: `Hero slide ${n} (mobile 4:5)`, photographer: "Juta Ghor studio (in-code art)", source: "generated", license: "In-code artwork — no third-party source" },
  ]),
  ...["men", "women", "kids", "sale"].map((t) => ({
    key: `content/tile-${t}.webp`, title: `Promo tile — ${t} (4:5)`, photographer: "Juta Ghor studio (in-code art)", source: "generated", license: "In-code artwork — no third-party source",
  })),
  ...["sneakers", "formal", "sandals", "boots", "sports", "running"].map((t) => ({
    key: `categories/${t}.webp`, title: `Category tile — ${t} (4:5)`, photographer: "Juta Ghor studio (in-code art)", source: "generated", license: "In-code artwork — no third-party source",
  })),
  { key: "content/banner-eid-1600.webp", title: "Eid banner (3:1)", photographer: "Juta Ghor studio (in-code art)", source: "generated", license: "In-code artwork — no third-party source" },
  { key: "content/banner-eid-m.webp", title: "Eid banner (mobile 4:5)", photographer: "Juta Ghor studio (in-code art)", source: "generated", license: "In-code artwork — no third-party source" },
];
for (const c of MEDIA_CREDIT_SEEDS) {
  stmts.push(
    `INSERT INTO media_credits (id, r2_key, title, photographer, source_url, license, created_at, updated_at) VALUES (${q(ulid())}, ${q(c.key)}, ${q(c.title)}, ${q(c.photographer)}, ${q(c.source)}, ${q(c.license)}, ${daysAgoSec(1)}, ${daysAgoSec(1)}) ON CONFLICT(r2_key) DO UPDATE SET title=excluded.title, photographer=excluded.photographer, source_url=excluded.source_url, license=excluded.license, updated_at=excluded.updated_at;`,
  );
}

// Static pages (Pages module) — idempotent via slug.
const PAGE_SEEDS: {
  slug: string;
  titleBn: string;
  titleEn: string;
  bodyBn: string;
  bodyEn: string;
}[] = [
  {
    slug: "about",
    titleBn: "আমাদের সম্পর্কে",
    titleEn: "About us",
    bodyBn:
      "<p>জুতা ঘর বাংলাদেশের প্রিমিয়াম জুতার অনলাইন শপ। স্নিকার্স, ফরমাল, স্যান্ডেল, বুট আর স্পোর্টস — প্রতিটি জুতায় রঙ ও সাইজ ভ্যারিয়েন্ট, লাইভ স্টক।</p><p>আমরা ক্যাশ অন ডেলিভারি, bKash ও Nagad-এ পেমেন্ট নিই এবং সারাদেশে দ্রুত ডেলিভারি করি। প্রশ্ন থাকলে WhatsApp-এ নক করুন।</p>",
    bodyEn:
      "<p>Juta Ghor is a premium footwear shop in Bangladesh — sneakers, formal, sandals, boots and sports, each with color and size variants and live stock.</p><p>We accept Cash on Delivery, bKash and Nagad, and deliver fast nationwide. Questions? Knock us on WhatsApp.</p>",
  },
  {
    slug: "shipping",
    titleBn: "শিপিং ও ডেলিভারি",
    titleEn: "Shipping & delivery",
    bodyBn:
      "<p>ঢাকার ভেতরে ২৪–৪৮ ঘণ্টা, ঢাকার বাইরে ৪৮–৭২ ঘণ্টায় ডেলিভারি। নির্দিষ্ট অর্ডার মূল্যের উপরে ডেলিভারি ফ্রি — বর্তমান থ্রেশহোল্ড চেকআউটে দেখানো হয়।</p><p>সব পার্সেল কুরিয়ারে ফোন-ভেরিফিকেশন সহ পাঠানো হয়।</p>",
    bodyEn:
      "<p>Dhaka city: 24–48 hours; outside Dhaka: 48–72 hours. Delivery is free above the current threshold, shown at checkout.</p><p>All parcels ship with courier phone verification.</p>",
  },
  {
    slug: "returns",
    titleBn: "রিটার্ন ও এক্সচেঞ্জ",
    titleEn: "Returns & exchange",
    bodyBn:
      "<p>পণ্য হাতে পাওয়ার ৭ দিনের মধ্যে সাইজ বা রঙ বদলে এক্সচেঞ্জ করা যায় — জুতা অব্যবহৃত ও বক্সসহ থাকলে।</p><p>উৎপাদন ত্রুটি হলে সম্পূর্ণ রিটার্ন বা বদলি করা হয়, কোনো অতিরিক্ত খরচ ছাড়াই।</p>",
    bodyEn:
      "<p>Exchange size or color within 7 days of delivery, provided the shoes are unused and in their box.</p><p>Manufacturing defects are fully replaced or returned at no extra cost.</p>",
  },
  {
    slug: "privacy",
    titleBn: "প্রাইভেসি পলিসি",
    titleEn: "Privacy policy",
    bodyBn:
      "<p>আমরা শুধুমাত্র অর্ডার প্রসেস করতে প্রয়োজনীয় তথ্য (নাম, ফোন, ঠিকানা) সংগ্রহ করি এবং তৃতীয় পক্ষের সাথে শেয়ার করি না — শুধু ডেলিভারি কুরিয়ারের সাথে।</p><p>পেমেন্ট তথ্য আমাদের সার্ভারে জমা থাকে না।</p>",
    bodyEn:
      "<p>We collect only what an order needs (name, phone, address) and never sell or share it beyond the delivery courier.</p><p>Payment details are never stored on our servers.</p>",
  },
  {
    slug: "terms",
    titleBn: "শর্তাবলী",
    titleEn: "Terms of service",
    bodyBn:
      "<p>অর্ডার করলে আপনি এই শর্তগুলো মানছেন: দাম ও স্টক যেকোনো সময় পরিবর্তন হতে পারে; ফোন-ভেরিফিকেশনে সাড়া না মিললে অর্ডার বাতিল হতে পারে।</p><p>বিরোধ হলে ফোন/WhatsApp-এ যোগাযোগ করুন — আমরা সবসময় সমাধানে রাজি।</p>",
    bodyEn:
      "<p>By ordering you accept: prices and stock can change at any time; orders may be cancelled if phone verification fails.</p><p>For disputes, reach us by phone or WhatsApp — we always aim to resolve.</p>",
  },
];
for (const page of PAGE_SEEDS) {
  stmts.push(
    `INSERT INTO content_pages (id, slug, status, title_bn, title_en, body_html_bn, body_html_en, published_at, updated_at) VALUES (${q(ulid())}, ${q(page.slug)}, 'published', ${q(page.titleBn)}, ${q(page.titleEn)}, ${q(page.bodyBn)}, ${q(page.bodyEn)}, ${daysAgoSec(1)}, ${daysAgoSec(1)}) ON CONFLICT(slug) DO NOTHING;`,
  );
}

// Navigation (Navigation module) — idempotent via seed_key.
const NAV_SEEDS: { key: string; location: "header" | "footer"; labelBn: string; labelEn: string; href: string }[] = [
  { key: "header-new", location: "header", labelBn: "নতুন আগমন", labelEn: "New arrivals", href: "/products?sort=newest" },
  { key: "header-sale", location: "header", labelBn: "সেল", labelEn: "Sale", href: "/products?sale=1" },
  { key: "header-about", location: "header", labelBn: "আমাদের সম্পর্কে", labelEn: "About us", href: "/p/about" },
  { key: "footer-about", location: "footer", labelBn: "আমাদের সম্পর্কে", labelEn: "About us", href: "/p/about" },
  { key: "footer-shipping", location: "footer", labelBn: "শিপিং ও ডেলিভারি", labelEn: "Shipping & delivery", href: "/p/shipping" },
  { key: "footer-returns", location: "footer", labelBn: "রিটার্ন ও এক্সচেঞ্জ", labelEn: "Returns & exchange", href: "/p/returns" },
  { key: "footer-privacy", location: "footer", labelBn: "প্রাইভেসি পলিসি", labelEn: "Privacy policy", href: "/p/privacy" },
  { key: "footer-terms", location: "footer", labelBn: "শর্তাবলী", labelEn: "Terms of service", href: "/p/terms" },
];
NAV_SEEDS.forEach((item, i) => {
  stmts.push(
    `INSERT INTO nav_items (id, seed_key, location, label_bn, label_en, href, sort, is_visible, updated_at) VALUES (${q(ulid())}, ${q(item.key)}, ${q(item.location)}, ${q(item.labelBn)}, ${q(item.labelEn)}, ${q(item.href)}, ${i}, 1, ${daysAgoSec(1)}) ON CONFLICT(seed_key) DO NOTHING;`,
  );
});

// Theme defaults + ops metadata (OR REPLACE keeps this idempotent).
const THEME_SETTINGS: [string, string][] = [
  ["theme_accent_hex", "#b3641c"],
  ["theme_radius", "soft"],
  ["theme_font", "hind-siliguri"],
  ["logo_media_key", ""],
  ["favicon_media_key", ""],
];
for (const [key, value] of THEME_SETTINGS) {
  stmts.push(
    `INSERT INTO settings (key, value, updated_at) VALUES (${q(key)}, ${q(value)}, ${daysAgoSec(1)}) ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated_at=excluded.updated_at;`,
  );
}

/* ─────────────────────────── run ─────────────────────────── */

async function main() {
  if (!process.env.ADMIN_PASSWORD) {
    console.error(
      "✖ ADMIN_PASSWORD is required (owner login). Never hard-coded:\n" +
        "  ADMIN_PASSWORD='…' npm run db:seed",
    );
    process.exit(1);
  }

  const remote = process.argv.includes("--remote");
  // Optional named-environment passthrough: `npm run db:seed -- --remote --env production`
  const envFlag =
    process.argv.indexOf("--env") !== -1
      ? ["--env", process.argv[process.argv.indexOf("--env") + 1] ?? "production"]
      : [];
  const tmpDir = mkdtempSync(join(tmpdir(), "jg-seed-"));
  const sqlFile = join(tmpDir, "seed.sql");
  writeFileSync(sqlFile, stmts.join("\n"));

  const baseArgs = ["d1", "execute", "DB", remote ? "--remote" : "--local", ...envFlag, "-y"];
  console.log(`→ ${remote ? "remote" : "local"} D1: ${stmts.length} statements…`);
  try {
    const output = execFileSync("npx", ["wrangler", ...baseArgs, "--file", sqlFile], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
      maxBuffer: 64 * 1024 * 1024,
    });
    const lines = output
      .split("\n")
      .filter((l) => /Execute|✅|🐢|error/i.test(l))
      .join("\n");
    console.log(lines || "(done)");
  } finally {
    rmSync(tmpDir, { recursive: true, force: true });
  }

  // Verification queries.
  const verify: [string, string][] = [
    [
      "counts",
      "SELECT (SELECT count(*) FROM brands) brands, (SELECT count(*) FROM categories) categories, (SELECT count(*) FROM products) products, (SELECT count(*) FROM product_options) colors, (SELECT count(*) FROM product_variants) variants, (SELECT count(*) FROM product_images) images;",
    ],
    [
      "ops",
      "SELECT (SELECT count(*) FROM orders) orders, (SELECT count(*) FROM order_items) order_items, (SELECT count(*) FROM inventory_movements) movements, (SELECT count(*) FROM coupons) coupons, (SELECT count(*) FROM shipping_zones) zones, (SELECT count(*) FROM admin_users) admins, (SELECT count(*) FROM settings) settings, (SELECT count(*) FROM product_search) search_rows;",
    ],
    [
      "fts-bangla",
      "SELECT p.slug, round(bm25(product_search_fts), 2) rank FROM product_search_fts fts JOIN product_search ps ON ps.rowid = fts.rowid JOIN products p ON p.id = ps.product_id WHERE product_search_fts MATCH '\"ফরমাল\"' AND p.status='active' LIMIT 3;",
    ],
  ];
  console.log("\n→ verification:");
  for (const [label, cmd] of verify) {
    try {
      const out = execFileSync(
        "npx",
        ["wrangler", ...baseArgs, "--command", cmd, "--json"],
        { encoding: "utf8", maxBuffer: 16 * 1024 * 1024 },
      );
      const parsed = JSON.parse(out) as { results?: unknown[] }[];
      console.log(`  ${label}: ${JSON.stringify(parsed[0]?.results ?? [])}`);
    } catch (err) {
      console.warn(`  ${label} failed: ${String(err).slice(0, 300)}`);
    }
  }

  console.log(
    `\n✅ Seed complete — ${variantRows.length} variants (${optionRows.length} colors across ${PRODUCTS.length} products).` +
      `\n   Owner login: ${(process.env.ADMIN_EMAIL ?? "admin@jutaghor.test").toLowerCase()} — password from ADMIN_PASSWORD`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
