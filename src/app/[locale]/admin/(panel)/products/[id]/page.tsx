import { eq } from "drizzle-orm";
import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { getDb } from "@/lib/db";
import { getAdminSession } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";
import { productImages, productOptions, products } from "@/lib/db/schema";
import { saveColorImageAction } from "@/lib/auth/demo-actions";
import { ActionForm } from "@/components/admin/action-form";
import { ImageField } from "@/components/admin/image-field";
import type { Locale } from "@/i18n/routing";
import { getTranslations } from "next-intl/server";

export const dynamic = "force-dynamic";

/**
 * Product media — attach a real photo per color. Each color's demo
 * placeholder rows (and their R2 objects) are replaced the moment an
 * owner-uploaded image is saved. The image grid scrolls horizontally
 * inside its own container on narrow screens; the page never overflows.
 */
export default async function AdminProductMediaPage({
	params,
}: {
	params: Promise<{ locale: Locale; id: string }>;
}) {
	const { locale, id } = await params;
	const bn = locale === "bn";
	setRequestLocale(locale);
	const t = await getTranslations("admin");

	const session = await getAdminSession();
	if (!session || !can(session, "products:read")) {
		return <p className="text-body text-destructive">{bn ? "অনুমতি নেই।" : "Forbidden."}</p>;
	}

	const db = await getDb();
	const [product] = await db
		.select({
			id: products.id,
			slug: products.slug,
			nameBn: products.nameBn,
			nameEn: products.nameEn,
			isDemo: products.isDemo,
		})
		.from(products)
		.where(eq(products.id, id))
		.limit(1);
	if (!product) notFound();

	const options = await db
		.select()
		.from(productOptions)
		.where(eq(productOptions.productId, product.id));
	const images = await db
		.select()
		.from(productImages)
		.where(eq(productImages.productId, product.id));

	const byColor = new Map<string, typeof images>();
	for (const img of images) {
		const key = img.colorId ?? "product";
		const list = byColor.get(key) ?? [];
		list.push(img);
		byColor.set(key, list);
	}

	return (
		<div className="grid gap-6">
			<header>
				<p className="text-overline uppercase text-muted-c">{bn ? "প্রোডাক্ট মিডিয়া" : "Product media"}</p>
				<h2 className="mt-1 text-xl font-bold tracking-tight">
					<span lang={bn ? "bn" : undefined}>{bn ? product.nameBn : product.nameEn}</span>
				</h2>
				<p className="mt-1 max-w-2xl text-body-sm text-muted-c">{t("mediaBody")}</p>
			</header>

			<div className="grid gap-4">
				{options.map((o) => {
					const list = byColor.get(o.id) ?? [];
					return (
						<section key={o.id} className="rounded-card border p-4">
							<div className="flex flex-wrap items-center gap-2">
								<span
									className="size-4 rounded-full border border-border"
									style={{ backgroundColor: o.colorHex }}
									aria-hidden="true"
								/>
								<h3 className="text-body font-semibold">
									<span lang={bn ? "bn" : undefined}>{o.colorName}</span>
								</h3>
							</div>

							<div className="mt-3 overflow-x-auto pb-1">
								<ul className="flex min-w-max gap-2">
									{list.map((img) => (
										<li key={img.id} className="relative">
											{/* eslint-disable-next-line @next/next/no-img-element -- admin thumb */}
											<img
												src={`/api/media/${img.r2Key}`}
												alt={img.alt || o.colorName}
												className="size-24 rounded-md border bg-surface-muted object-cover"
												loading="lazy"
											/>
											{img.isDemo && (
												<span className="absolute right-1 top-1 rounded-sm bg-accent-700 px-1 text-[11px] font-semibold text-white">
													{t("demoBadge")}
												</span>
											)}
										</li>
									))}
									{list.length === 0 && <li className="grid size-24 place-items-center rounded-md border border-dashed text-caption text-muted-c">—</li>}
								</ul>
							</div>

							<ActionForm action={saveColorImageAction} submitLabel={t("mediaSave")} className="mt-4 max-w-md">
								<input type="hidden" name="productId" value={product.id} />
								<input type="hidden" name="colorId" value={o.id} />
								<ImageField name="imageKey" label={`${t("mediaUpload")} — ${o.colorName}`} />
							</ActionForm>
						</section>
					);
				})}
			</div>
		</div>
	);
}
