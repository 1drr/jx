import { desc } from "drizzle-orm";
import { setRequestLocale } from "next-intl/server";
import { getDb } from "@/lib/db";
import { products } from "@/lib/db/schema";
import { saveProductPriceAction } from "@/lib/auth/content-actions";
import { ActionForm } from "@/components/admin/action-form";
import { getAdminSession } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";
import type { Locale } from "@/i18n/routing";

export const dynamic = "force-dynamic";

const inputClass =
	"min-h-11 w-full rounded-md border bg-surface-raised px-3 text-body-sm outline-offset-2 focus:outline-2 focus:outline-accent-600";

/**
 * Products — minimal price editor. Prices live in D1 (paisa); saves
 * revalidate product:{id}, products-list and homepage tags + purge the KV
 * memo, so PLP/home/product pages reflect the change within seconds.
 */
export default async function AdminProductsPage({
	params,
}: {
	params: Promise<{ locale: Locale }>;
}) {
	const { locale } = await params;
	const bn = locale === "bn";
	setRequestLocale(locale);

	const session = await getAdminSession();
	if (!session || !can(session, "products:read")) {
		return <p className="text-body text-destructive">{bn ? "অনুমতি নেই।" : "Forbidden."}</p>;
	}
	const canManage = can(session, "products:manage");
	const db = await getDb();
	const rows = await db
		.select({
			id: products.id,
			slug: products.slug,
			nameBn: products.nameBn,
			nameEn: products.nameEn,
			basePrice: products.basePrice,
			compareAtPrice: products.compareAtPrice,
			status: products.status,
		})
		.from(products)
		.orderBy(desc(products.updatedAt))
		.limit(60);

	return (
		<div className="grid gap-6">
			<header>
				<h2 className="text-xl font-bold tracking-tight">
					{bn ? "প্রোডাক্ট ও দাম" : "Products & prices"}
				</h2>
				<p className="mt-1 max-w-2xl text-body-sm text-muted-c">
					{bn
						? "দাম টাকায় এডিট করুন — সংরক্ষণের ৫ সেকেন্ডের মধ্যে স্টোরফ্রন্টে লাইভ হয়।"
						: "Edit prices in taka — changes go live on the storefront within 5 seconds."}
				</p>
			</header>

			<ul className="grid gap-3">
				{rows.map((p) => (
					<li key={p.id} className="rounded-card border bg-surface-raised p-4">
						<div className="flex flex-wrap items-center justify-between gap-2">
							<a href={`/admin/products/${p.id}`} className="focus-visible:focus-flat rounded-sm font-semibold text-text outline-offset-2">
								<span lang="bn">{p.nameBn}</span> · {p.nameEn}
							</a>
							<span className="rounded-pill border px-2 py-0.5 text-caption text-muted-c">
								{p.slug} · {p.status === "active" ? (bn ? "সক্রিয়" : "active") : p.status}
							</span>
						</div>
						{canManage && (
							<ActionForm action={saveProductPriceAction} submitLabel={bn ? "দাম সংরক্ষণ" : "Save price"} className="mt-3">
								<input type="hidden" name="id" value={p.id} />
								<div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
									<div className="grid gap-1">
										<label htmlFor={`price-${p.id}`} className="text-caption text-muted-c">
											{bn ? "দাম (৳)" : "Price (৳)"}
										</label>
										<input
											id={`price-${p.id}`}
											name="basePriceTaka"
											type="number"
											min={0}
											step="0.01"
											defaultValue={p.basePrice / 100}
											className={inputClass}
										/>
									</div>
									<div className="grid gap-1">
										<label htmlFor={`compare-${p.id}`} className="text-caption text-muted-c">
											{bn ? "কাটা দাম (৳, খালি = নেই)" : "Compare-at (৳, empty = none)"}
										</label>
										<input
											id={`compare-${p.id}`}
											name="compareAtPriceTaka"
											type="number"
											min={0}
											step="0.01"
											defaultValue={p.compareAtPrice === null ? "" : p.compareAtPrice / 100}
											className={inputClass}
										/>
									</div>
								</div>
							</ActionForm>
						)}
					</li>
				))}
			</ul>
		</div>
	);
}
