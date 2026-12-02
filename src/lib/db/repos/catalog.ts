/**
 * Catalog repositories — brands, categories, products, options, variants,
 * images, size charts. All SQL lives here; feature code calls these typed
 * functions only.
 */
import { and, asc, desc, eq, gt, inArray, like, ne, or, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/sqlite-core";
import type { Db } from "@/lib/db";
import {
  brands,
  categories,
  productImages,
  productOptions,
  productVariants,
  products,
  sizeCharts,
  type Gender,
  type ProductStatus,
	productReviews,
} from "@/lib/db/schema";

/* ─────────────────────────── categories ─────────────────────────── */

export function listActiveCategories(db: Db) {
  return db
    .select()
    .from(categories)
    .where(eq(categories.isActive, true))
    .orderBy(asc(categories.sortOrder), asc(categories.nameEn));
}

export function getCategoryBySlug(db: Db, slug: string) {
  return db
    .select()
    .from(categories)
    .where(eq(categories.slug, slug))
    .get();
}

export function listChildCategories(db: Db, parentId: string) {
  return db
    .select()
    .from(categories)
    .where(and(eq(categories.parentId, parentId), eq(categories.isActive, true)))
    .orderBy(asc(categories.sortOrder));
}

/* ─────────────────────────── brands ─────────────────────────── */

export function listBrands(db: Db) {
  return db.select().from(brands).orderBy(asc(brands.name));
}

export function getBrandBySlug(db: Db, slug: string) {
  return db.select().from(brands).where(eq(brands.slug, slug)).get();
}

/* ─────────────────────────── products ─────────────────────────── */

/** Primary image via correlated subquery (one row per product). */
const primaryImageSql = sql<string | null>`(
  select pi.r2_key from product_images pi
  where pi.product_id = ${products.id} and pi.is_primary = 1
  order by pi.sort_order limit 1
)`;

/** Second image key (hover-swap target), primary first then sort order. */
const secondImageSql = sql<string | null>`(
  select pi.r2_key from product_images pi
  where pi.product_id = ${products.id}
  order by pi.is_primary desc, pi.sort_order
  limit 1 offset 1
)`;

/** Comma-joined color hex values (up to 6) for the card's color dots. */
const colorDotsSql = sql<string | null>`(
  select group_concat(color_hex, ',') from (
    select po.color_hex from product_options po
    where po.product_id = ${products.id}
    order by po.sort_order limit 6
  )
)`;

const childCategory = alias(categories, "child_category");

export const productCardColumns = {
  id: products.id,
  slug: products.slug,
  nameBn: products.nameBn,
  nameEn: products.nameEn,
  gender: products.gender,
  basePrice: products.basePrice,
  compareAtPrice: products.compareAtPrice,
  status: products.status,
  isFeatured: products.isFeatured,
  brandName: brands.name,
  brandSlug: brands.slug,
  categoryNameBn: childCategory.nameBn,
  categoryNameEn: childCategory.nameEn,
  categorySlug: childCategory.slug,
  imageKey: primaryImageSql,
  imageKey2: secondImageSql,
  colors: colorDotsSql,
  createdAt: products.createdAt,
};

export type ProductCard = {
  id: string;
  slug: string;
  nameBn: string;
  nameEn: string;
  gender: Gender;
  basePrice: number;
  compareAtPrice: number | null;
  status: ProductStatus;
  isFeatured: boolean;
  brandName: string | null;
  brandSlug: string | null;
  categoryNameBn: string | null;
  categoryNameEn: string | null;
  categorySlug: string | null;
  imageKey: string | null;
  imageKey2: string | null;
  /** Comma-separated color hex values (max 6) or null. */
  colors: string | null;
  createdAt: Date;
};

export type ProductListSort = "newest" | "price_asc" | "price_desc" | "featured";

export interface ProductListFilters {
  categorySlug?: string;
  brandSlug?: string;
  gender?: Gender;
  /** UK size label — only products with an in-stock variant in that size. */
  size?: string;
  onSaleOnly?: boolean;
  featuredOnly?: boolean;
  sort?: ProductListSort;
  page?: number;
  pageSize?: number;
  includeDrafts?: boolean;
}

export async function listProducts(
  db: Db,
  filters: ProductListFilters = {},
): Promise<{ items: ProductCard[]; total: number; page: number; pageSize: number }> {
  const page = Math.max(1, filters.page ?? 1);
  const pageSize = Math.min(48, Math.max(1, filters.pageSize ?? 12));

  const conditions = [];
  if (!filters.includeDrafts) conditions.push(eq(products.status, "active"));
  if (filters.categorySlug) conditions.push(eq(childCategory.slug, filters.categorySlug));
  if (filters.brandSlug) conditions.push(eq(brands.slug, filters.brandSlug));
  if (filters.gender) conditions.push(eq(products.gender, filters.gender));
  if (filters.featuredOnly) conditions.push(eq(products.isFeatured, true));
  if (filters.onSaleOnly) conditions.push(gt(products.compareAtPrice, products.basePrice));
  if (filters.size) {
    conditions.push(sql`exists (
      select 1 from product_variants pv
      where pv.product_id = ${products.id}
        and pv.size = ${filters.size}
        and pv.stock_quantity > 0
    )`);
  }

  const where = conditions.length ? and(...conditions) : undefined;

  const orderBy = (() => {
    switch (filters.sort) {
      case "price_asc":
        return [asc(products.basePrice)];
      case "price_desc":
        return [desc(products.basePrice)];
      case "featured":
        return [desc(products.isFeatured), desc(products.createdAt)];
      default:
        return [desc(products.createdAt)];
    }
  })();

  const [items, countRow] = await Promise.all([
    db
      .select(productCardColumns)
      .from(products)
      .leftJoin(brands, eq(products.brandId, brands.id))
      .leftJoin(childCategory, eq(products.categoryId, childCategory.id))
      .where(where)
      .orderBy(...orderBy)
      .limit(pageSize)
      .offset((page - 1) * pageSize),
    db
      .select({ count: sql<number>`count(*)` })
      .from(products)
      .leftJoin(brands, eq(products.brandId, brands.id))
      .leftJoin(childCategory, eq(products.categoryId, childCategory.id))
      .where(where),
  ]);

  return { items: items as ProductCard[], total: countRow[0]?.count ?? 0, page, pageSize };
}

export function featuredProducts(db: Db, limit = 8) {
  return listProducts(db, { featuredOnly: true, sort: "featured", pageSize: limit });
}

/** Full PDP payload: product + brand/category + colors + images + variants. */
export async function getProductBySlug(db: Db, slug: string) {
  const product = await db
    .select({
      product: products,
      brand: brands,
      category: childCategory,
    })
    .from(products)
    .leftJoin(brands, eq(products.brandId, brands.id))
    .leftJoin(childCategory, eq(products.categoryId, childCategory.id))
    .where(eq(products.slug, slug))
    .get();

  if (!product) return null;

  const [options, images, variants] = await Promise.all([
    db
      .select()
      .from(productOptions)
      .where(eq(productOptions.productId, product.product.id))
      .orderBy(asc(productOptions.sortOrder)),
    db
      .select()
      .from(productImages)
      .where(eq(productImages.productId, product.product.id))
      .orderBy(desc(productImages.isPrimary), asc(productImages.sortOrder)),
    db
      .select()
      .from(productVariants)
      .where(
        and(
          eq(productVariants.productId, product.product.id),
          eq(productVariants.isActive, true),
        ),
      )
      .orderBy(asc(productVariants.size)),
  ]);

  return { ...product, options, images, variants };
}

export async function getRelatedProducts(
  db: Db,
  productId: string,
  categoryId: string | null,
  limit = 4,
): Promise<ProductCard[]> {
  const rows = await db
    .select(productCardColumns)
    .from(products)
    .leftJoin(brands, eq(products.brandId, brands.id))
    .leftJoin(childCategory, eq(products.categoryId, childCategory.id))
    .where(
      and(
        eq(products.status, "active"),
        ne(products.id, productId),
        categoryId ? eq(products.categoryId, categoryId) : undefined,
      ),
    )
    .orderBy(desc(products.isFeatured), desc(products.createdAt))
    .limit(limit);
  return rows as ProductCard[];
}

/* ─────────────────────────── variants ─────────────────────────── */

export function getVariantsByIds(db: Db, ids: string[]) {
  if (ids.length === 0) return Promise.resolve([]);
  return db
    .select({
      variant: productVariants,
      option: productOptions,
      product: products,
    })
    .from(productVariants)
    .innerJoin(productOptions, eq(productVariants.colorId, productOptions.id))
    .innerJoin(products, eq(productVariants.productId, products.id))
    .where(inArray(productVariants.id, ids));
}

export function getVariantBySku(db: Db, sku: string) {
  return db
    .select({ variant: productVariants, option: productOptions, product: products })
    .from(productVariants)
    .innerJoin(productOptions, eq(productVariants.colorId, productOptions.id))
    .innerJoin(products, eq(productVariants.productId, products.id))
    .where(eq(productVariants.sku, sku))
    .get();
}

/** Effective unit price in paisa: variant override or product base price. */
export function effectiveUnitPrice(
  variant: { priceOverride: number | null },
  product: { basePrice: number },
): number {
  return variant.priceOverride ?? product.basePrice;
}

/** Derives the storefront stock state used by StockBadge / SizeSelector. */
export function stockStatus(
  variant: { stockQuantity: number; lowStockThreshold: number },
): "in" | "low" | "out" {
  if (variant.stockQuantity <= 0) return "out";
  if (variant.stockQuantity <= variant.lowStockThreshold) return "low";
  return "in";
}

/* ─────────────────────────── size charts ─────────────────────────── */

/** Most specific chart wins: brand+category > brand > category > default. */
export function getSizeChart(
  db: Db,
  opts: { brandId?: string | null; categoryId?: string | null } = {},
) {
  const specific = [
    opts.brandId && opts.categoryId
      ? and(eq(sizeCharts.brandId, opts.brandId), eq(sizeCharts.categoryId, opts.categoryId))
      : undefined,
    opts.brandId ? and(eq(sizeCharts.brandId, opts.brandId), sql`${sizeCharts.categoryId} is null`) : undefined,
    opts.categoryId ? and(eq(sizeCharts.categoryId, opts.categoryId), sql`${sizeCharts.brandId} is null`) : undefined,
    sql`${sizeCharts.brandId} is null and ${sizeCharts.categoryId} is null`,
  ].filter(Boolean);

  return db
    .select()
    .from(sizeCharts)
    .where(or(...specific))
    .orderBy(asc(sizeCharts.cmX10));
}

/* ─────────────────────── admin mutations ─────────────────────── */

export function upsertProduct(db: Db, values: typeof products.$inferInsert) {
  return db
    .insert(products)
    .values(values)
    .onConflictDoUpdate({
      target: products.slug,
      set: {
        nameBn: values.nameBn,
        nameEn: values.nameEn,
        descriptionBn: values.descriptionBn,
        descriptionEn: values.descriptionEn,
        basePrice: values.basePrice,
        compareAtPrice: values.compareAtPrice ?? null,
        status: values.status,
        isFeatured: values.isFeatured,
        updatedAt: new Date(),
      },
    })
    .returning()
    .get();
}

export function setVariantStock(db: Db, variantId: string, quantity: number) {
  if (quantity < 0) {
    return Promise.reject(new Error("stock_quantity cannot be negative"));
  }
  return db
    .update(productVariants)
    .set({ stockQuantity: quantity })
    .where(eq(productVariants.id, variantId))
    .run();
}

export function searchProductsBySkuPrefix(db: Db, prefix: string) {
  return db
    .select({ variant: productVariants, product: products })
    .from(productVariants)
    .innerJoin(products, eq(productVariants.productId, products.id))
    .where(like(productVariants.sku, `${prefix}%`))
    .limit(20);
}

/* ─────────────────────────── listing facets ─────────────────────────── */

export interface FilterFacets {
  categories: { slug: string; nameBn: string; nameEn: string; count: number }[];
  brands: { slug: string; name: string; count: number }[];
  sizes: { size: string; count: number }[];
  genders: { value: string; count: number }[];
}

/**
 * Listing filter facets — per-option product counts (active products only;
 * sizes count products with stock). Powers the desktop filter sidebar and
 * the mobile filter panel with real numbers, not decoration.
 */
export async function getFilterFacets(db: Db): Promise<FilterFacets> {
  const [catRows, brandRows, sizeRows, genderRows] = await Promise.all([
    db
      .select({
        slug: childCategory.slug,
        nameBn: childCategory.nameBn,
        nameEn: childCategory.nameEn,
        n: sql<number>`count(*)`,
      })
      .from(products)
      .innerJoin(childCategory, eq(products.categoryId, childCategory.id))
      .where(eq(products.status, "active"))
      .groupBy(childCategory.slug, childCategory.nameBn, childCategory.nameEn),
    db
      .select({ slug: brands.slug, name: brands.name, n: sql<number>`count(*)` })
      .from(products)
      .innerJoin(brands, eq(products.brandId, brands.id))
      .where(eq(products.status, "active"))
      .groupBy(brands.slug, brands.name),
    db
      .select({
        size: productVariants.size,
        n: sql<number>`count(distinct ${productVariants.productId})`,
      })
      .from(productVariants)
      .innerJoin(products, eq(productVariants.productId, products.id))
      .where(
        and(
          eq(products.status, "active"),
          sql`product_variants.stock_quantity > 0`,
        ),
      )
      .groupBy(productVariants.size),
    db
      .select({ value: products.gender, n: sql<number>`count(*)` })
      .from(products)
      .where(eq(products.status, "active"))
      .groupBy(products.gender),
  ]);

  return {
    categories: catRows.map((r) => ({ slug: r.slug, nameBn: r.nameBn, nameEn: r.nameEn, count: r.n })),
    brands: brandRows.map((r) => ({ slug: r.slug, name: r.name, count: r.n })),
    sizes: sizeRows
      .map((r) => ({ size: r.size, count: r.n }))
      .sort((a, b) => Number.parseFloat(a.size) - Number.parseFloat(b.size)),
    genders: genderRows.map((r) => ({ value: r.value, count: r.n })),
  };
}

/* ─────────────────────────── product reviews ─────────────────────────── */

/** Reviews for a product, newest first (seeded demo reviews included). */
export async function listProductReviews(db: Db, productId: string) {
	return db
		.select({
			id: productReviews.id,
			authorBn: productReviews.authorBn,
			authorEn: productReviews.authorEn,
			cityBn: productReviews.cityBn,
			cityEn: productReviews.cityEn,
			rating: productReviews.rating,
			textBn: productReviews.textBn,
			textEn: productReviews.textEn,
			createdAt: productReviews.createdAt,
		})
		.from(productReviews)
		.where(eq(productReviews.productId, productId))
		.orderBy(desc(productReviews.createdAt))
		.limit(12);
}

/**
 * Attach an owner-uploaded photo to a product color: deletes that color's
 * demo placeholder rows (caller removes their R2 objects) and inserts the
 * real image as the color's primary.
 */
export async function saveColorImageRow(
	db: Db,
	productId: string,
	colorId: string,
	r2Key: string,
): Promise<string[]> {
	const demoRows = await db
		.select({ id: productImages.id, key: productImages.r2Key })
		.from(productImages)
		.where(and(eq(productImages.productId, productId), eq(productImages.colorId, colorId), eq(productImages.isDemo, true)));
	await db.delete(productImages).where(and(eq(productImages.productId, productId), eq(productImages.colorId, colorId)));
	await db.insert(productImages).values({
		productId,
		colorId,
		r2Key,
		alt: "Product photo",
		sortOrder: 1,
		isPrimary: true,
		isDemo: false,
	});
	return demoRows.map((r) => r.key);
}
