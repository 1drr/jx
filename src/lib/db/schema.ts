import { integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

/**
 * Products = one shoe model. Variants = color × size combos with own SKU,
 * stock and optional price override (in BDT, whole taka).
 */
export const products = sqliteTable("products", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull(),
  nameEn: text("name_en").notNull(),
  nameBn: text("name_bn").notNull(),
  basePriceTaka: integer("base_price_taka").notNull(),
  descriptionEn: text("description_en").notNull().default(""),
  descriptionBn: text("description_bn").notNull().default(""),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const variants = sqliteTable(
  "variants",
  {
    id: text("id").primaryKey(),
    productId: text("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    sku: text("sku").notNull(),
    color: text("color").notNull(),
    size: text("size").notNull(),
    stockQty: integer("stock_qty").notNull().default(0),
    // null = inherit the product's base price
    priceTaka: integer("price_taka"),
  },
  (table) => [
    uniqueIndex("variants_sku_unique").on(table.sku),
    uniqueIndex("variants_product_color_size_unique").on(
      table.productId,
      table.color,
      table.size,
    ),
  ],
);

export type Product = typeof products.$inferSelect;
export type NewProduct = typeof products.$inferInsert;
export type Variant = typeof variants.$inferSelect;
export type NewVariant = typeof variants.$inferInsert;
