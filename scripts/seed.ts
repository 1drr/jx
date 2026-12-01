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

const COLORS: Record<string, string> = {
  Black: "#1a1a1a",
  White: "#f5f5f0",
  Tan: "#c19a6b",
  Olive: "#556b2f",
  Navy: "#1f2a44",
  Crimson: "#b01e2e",
  Brown: "#6b4226",
  Grey: "#8a8a8a",
  Beige: "#d9c8a9",
  Sky: "#7fb3d5",
};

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

interface ProductSpec {
  slug: string;
  nameEn: string;
  nameBn: string;
  brand: string;
  category: string;
  gender: "men" | "women" | "kids" | "unisex";
  priceTaka: number;
  compareAtTaka?: number;
  material: string;
  tags: string;
  featured?: boolean;
  colorNames: string[];
  /** Canonical UK size list for the product. */
  sizes: string[];
}

const ADULT_SIZES = ["6", "7", "8", "9", "10", "11"];
const KID_SIZES = ["1", "2", "3", "4", "5"];

const PRODUCTS: ProductSpec[] = [
  { slug: "urban-runner", nameEn: "Urban Runner", nameBn: "আরবান রানার", brand: "duronto", category: "running", gender: "men", priceTaka: 4200, compareAtTaka: 4900, material: "Engineered mesh upper, EVA midsole, rubber outsole", tags: "running দৌড় sports sneakers comfort আরাম daily", featured: true, colorNames: ["Black", "Grey", "Navy"], sizes: ADULT_SIZES },
  { slug: "cloud-stride", nameEn: "Cloud Stride", nameBn: "ক্লাউড স্ট্রাইড", brand: "duronto", category: "running", gender: "women", priceTaka: 4600, material: "Knit upper, memory-foam insole", tags: "running দৌড় women মহিলা lightweight", colorNames: ["White", "Sky", "Beige"], sizes: ADULT_SIZES },
  { slug: "street-canvas", nameEn: "Street Canvas", nameBn: "স্ট্রিট ক্যানভাস", brand: "meghna", category: "sneakers", gender: "unisex", priceTaka: 2400, compareAtTaka: 2800, material: "Cotton canvas, vulcanized rubber sole", tags: "canvas casual ক্যাজুয়াল college everyday", featured: true, colorNames: ["Black", "White", "Olive", "Crimson"], sizes: ADULT_SIZES },
  { slug: "classic-derby", nameEn: "Classic Derby", nameBn: "ক্লাসিক ডার্বি", brand: "rupali", category: "formal", gender: "men", priceTaka: 5500, compareAtTaka: 6200, material: "Full-grain leather upper, leather-lined footbed", tags: "formal ফরমাল office অফিস leather wedding বিয়ে", featured: true, colorNames: ["Black", "Brown"], sizes: ADULT_SIZES },
  { slug: "oxford-elite", nameEn: "Oxford Elite", nameBn: "অক্সফোর্ড এলিট", brand: "rupali", category: "formal", gender: "men", priceTaka: 6800, material: "Calfskin leather, stitched leather sole", tags: "formal ফরমাল premium oxford wedding বিয়ে", colorNames: ["Black", "Brown", "Tan"], sizes: ADULT_SIZES },
  { slug: "monsoon-trek", nameEn: "Monsoon Trek", nameBn: "মনসুন ট্রেক", brand: "duronto", category: "boots", gender: "men", priceTaka: 5900, compareAtTaka: 6500, material: "Waterproof coated leather, lugged rubber outsole", tags: "boots বুট monsoon বর্ষা waterproof trek", colorNames: ["Olive", "Brown"], sizes: ADULT_SIZES },
  { slug: "comfy-slide", nameEn: "Comfy Slide", nameBn: "কামফি স্লাইড", brand: "meghna", category: "sandals", gender: "unisex", priceTaka: 1200, compareAtTaka: 1500, material: "Soft EVA strap and footbed", tags: "sandals স্যান্ডেল slide home casual গরম", colorNames: ["Black", "Navy", "Grey"], sizes: ADULT_SIZES },
  { slug: "leather-sandal-pro", nameEn: "Leather Sandal Pro", nameBn: "লেদার স্যান্ডেল প্রো", brand: "rupali", category: "sandals", gender: "men", priceTaka: 2200, material: "Vegetable-tanned leather straps", tags: "leather sandals স্যান্ডেল summer গরম", colorNames: ["Tan", "Brown"], sizes: ADULT_SIZES },
  { slug: "trail-blaze", nameEn: "Trail Blaze", nameBn: "ট্রেইল ব্লেজ", brand: "duronto", category: "sports", gender: "men", priceTaka: 5200, compareAtTaka: 5800, material: "Ripstop upper, aggressive trail outsole", tags: "trail ট্রেইল hiking sports খেলা outdoor", colorNames: ["Olive", "Black", "Crimson"], sizes: ADULT_SIZES },
  { slug: "campus-low", nameEn: "Campus Low", nameBn: "ক্যাম্পাস লো", brand: "meghna", category: "sneakers", gender: "kids", priceTaka: 1800, compareAtTaka: 2100, material: "Synthetic leather, flexible kids sole", tags: "kids বাচ্চা school স্কুল sneakers velcro", colorNames: ["White", "Sky"], sizes: KID_SIZES },
  { slug: "prime-court", nameEn: "Prime Court", nameBn: "প্রাইম কোর্ট", brand: "meghna", category: "sneakers", gender: "unisex", priceTaka: 3200, compareAtTaka: 3800, material: "PU leather upper, cupsole", tags: "sneakers basketball court unisex", colorNames: ["White", "Navy", "Grey"], sizes: ADULT_SIZES },
  { slug: "velvet-loafer", nameEn: "Velvet Loafer", nameBn: "ভেলভেট লোফার", brand: "rupali", category: "formal", gender: "women", priceTaka: 4800, material: "Velvet upper, padded insole", tags: "loafer লোফার women মহিলা party formal", colorNames: ["Black", "Crimson", "Navy"], sizes: ADULT_SIZES },
];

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
        sku: `${spec.slug.slice(0, 3).toUpperCase()}-${colorSlug.slice(0, 3).toUpperCase()}-${size}`,
        barcode: `880${randInt(1000000000, 9999999999)}`,
        priceOverride: rand() < 0.12 ? paisa(spec.priceTaka + randInt(-3, 3) * 100) : null,
        stock,
        threshold: 4,
      });
    }
    // one color-level image per color + a second angle sometimes
    imageRows.push({
      id: ulid(),
      productId,
      colorId: optionId,
      r2Key: `products/${spec.slug}/${colorSlug}-1.webp`,
      alt: `${spec.nameEn} — ${colorName}`,
      sortOrder: colorIdx,
      isPrimary: colorIdx === 0,
    });
    if (rand() < 0.6) {
      imageRows.push({
        id: ulid(),
        productId,
        colorId: optionId,
        r2Key: `products/${spec.slug}/${colorSlug}-2.webp`,
        alt: `${spec.nameEn} — ${colorName} side view`,
        sortOrder: 10 + colorIdx,
        isPrimary: false,
      });
    }
  });
}

// Clamp the variant total into the required 40–100 band.
{
  const byProduct = new Map<string, VariantRow[]>();
  for (const v of variantRows) {
    const list = byProduct.get(v.productId) ?? [];
    list.push(v);
    byProduct.set(v.productId, list);
  }
  if (variantRows.length > 100) {
    let overflow = variantRows.length - 100;
    for (const list of [...byProduct.values()].sort((a, b) => b.length - a.length)) {
      while (overflow > 0 && list.length > 3) {
        list.pop();
        overflow--;
      }
      if (overflow === 0) break;
    }
  } else if (variantRows.length < 40) {
    // Under 40: add missing color×size combos deterministically.
    const existing = new Set(variantRows.map((v) => `${v.productId}:${v.colorId}:${v.size}`));
    outer: for (const spec of PRODUCTS) {
      const productId = productIds.get(spec.slug)!;
      const colors = optionRows.filter((o) => o.productId === productId);
      for (const color of colors) {
        for (const size of spec.sizes) {
          if (variantRows.length >= 45) break outer;
          const key = `${productId}:${color.id}:${size}`;
          if (existing.has(key)) continue;
          variantRows.push({
            id: ulid(),
            productId,
            colorId: color.id,
            size,
            sku: `${spec.slug.slice(0, 3).toUpperCase()}-${color.colorName.slice(0, 3).toUpperCase()}-${size}`,
            barcode: `880${randInt(1000000000, 9999999999)}`,
            priceOverride: null,
            stock: randInt(4, 20),
            threshold: 4,
          });
        }
      }
    }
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
    `INSERT INTO products (id, slug, name_bn, name_en, description_bn, description_en, brand_id, category_id, gender, material, tags, base_price, compare_at_price, status, is_featured, seo_title, seo_description, created_at, updated_at) VALUES (${q(productIds.get(p.slug)!)}, ${q(p.slug)}, ${q(p.nameBn)}, ${q(p.nameEn)}, ${q(`${p.nameBn} — ${p.material}। সারাদেশে ক্যাশ অন ডেলিভারি।`)}, ${q(`${p.nameEn} — ${p.material}. Cash on delivery nationwide.`)}, ${q(brandIds.get(p.brand)!)}, ${q(categoryIds.get(p.category)!)}, ${q(p.gender)}, ${q(p.material)}, ${q(p.tags)}, ${paisa(p.priceTaka)}, ${p.compareAtTaka ? paisa(p.compareAtTaka) : "null"}, ${q("active")}, ${p.featured ? 1 : 0}, ${qn(`${p.nameEn} | Juta Ghor`)}, ${qn(`Buy ${p.nameEn} (${p.nameBn}) online in Bangladesh. Free delivery over ৳3000 inside Dhaka.`)}, ${daysAgoSec(90 - i * 5)}, ${daysAgoSec(2)});`,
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
    `INSERT INTO product_images (id, product_id, color_id, r2_key, alt, sort_order, is_primary) VALUES (${q(img.id)}, ${q(img.productId)}, ${img.colorId ? q(img.colorId) : "null"}, ${q(img.r2Key)}, ${q(img.alt)}, ${img.sortOrder}, ${img.isPrimary ? 1 : 0});`,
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
