import { setRequestLocale } from "next-intl/server";
import { getDb } from "@/lib/db";
import { products, variants } from "@/lib/db/schema";
import type { Locale } from "@/i18n/routing";

/** Minimal admin shell — auth and role checks land in the next milestone. */
export default async function AdminPage({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const db = await getDb();
  const productCount = await db.$count(products);
  const variantCount = await db.$count(variants);

  const labels =
    locale === "bn"
      ? { title: "অ্যাডমিন প্যানেল", products: "প্রোডাক্ট", variants: "ভ্যারিয়েন্ট", note: "এই পেজ প্রোটেক্টেড — অথেনটিকেশন পরবর্তী ধাপে যুক্ত হবে" }
      : { title: "Admin Panel", products: "Products", variants: "Variants", note: "This page is protected — authentication lands in a later milestone" };

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-10">
      <h1 className="text-3xl font-bold tracking-tight">{labels.title}</h1>
      <dl className="mt-8 grid grid-cols-2 gap-4">
        <div className="rounded-card border p-6">
          <dt className="text-sm text-muted-foreground">{labels.products}</dt>
          <dd className="mt-2 text-3xl font-bold">{productCount}</dd>
        </div>
        <div className="rounded-card border p-6">
          <dt className="text-sm text-muted-foreground">{labels.variants}</dt>
          <dd className="mt-2 text-3xl font-bold">{variantCount}</dd>
        </div>
      </dl>
      <p className="mt-8 rounded-card border border-dashed p-4 text-sm text-muted-foreground">
        {labels.note}
      </p>
    </div>
  );
}
