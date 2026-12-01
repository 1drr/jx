import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { products } from "@/lib/db/schema";

export const dynamic = "force-dynamic";

/** Liveness + D1 binding check, one route that proves the wiring. */
export async function GET() {
  try {
    const db = await getDb();
    const count = await db.$count(products);
    return NextResponse.json({ ok: true, db: "up", products: count });
  } catch (error) {
    return NextResponse.json(
      { ok: false, db: "down", error: String(error) },
      { status: 500 },
    );
  }
}
