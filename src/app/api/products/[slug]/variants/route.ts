/**
 * GET /api/products/[slug]/variants — active variants for the quick-add
 * size sheet: id, color, size, effective unit price and stock state.
 * Short shared cache; stock is freshness-sensitive.
 */
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import {
  effectiveUnitPrice,
  getProductBySlug,
  stockStatus,
} from "@/lib/db/repos/catalog";

const SlugParam = z.object({ slug: z.string().min(1).max(120) });

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  const parsed = SlugParam.safeParse(await params);
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid slug" }, { status: 400 });
  }

  const db = await getDb();
  const data = await getProductBySlug(db, parsed.data.slug);
  if (!data || data.product.status !== "active") {
    return NextResponse.json({ error: "not found" }, { status: 404 });
  }

  const colorById = new Map(data.options.map((o) => [o.id, o]));
  return NextResponse.json(
    {
      product: {
        slug: data.product.slug,
        nameBn: data.product.nameBn,
        nameEn: data.product.nameEn,
        basePrice: data.product.basePrice,
        compareAtPrice: data.product.compareAtPrice,
        imageKey: data.images[0]?.r2Key ?? null,
      },
      variants: data.variants.map((v) => {
        const color = colorById.get(v.colorId);
        return {
          id: v.id,
          size: v.size,
          colorName: color?.colorName ?? "",
          colorHex: color?.colorHex ?? "",
          unitPrice: effectiveUnitPrice(v, data.product),
          stock: stockStatus(v),
          stockQuantity: v.stockQuantity,
        };
      }),
    },
    {
      headers: {
        "Cache-Control": "public, max-age=0, s-maxage=60, stale-while-revalidate=300",
      },
    },
  );
}
