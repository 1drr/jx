import { eq } from "drizzle-orm";
import { setRequestLocale } from "next-intl/server";
import { getDb } from "@/lib/db";
import { orderItems, orderStatusHistory, orders } from "@/lib/db/schema";
import { Price } from "@/components/ui/price";
import { Link } from "@/i18n/routing";
import type { Locale } from "@/i18n/routing";
import { getTranslations } from "next-intl/server";

export const dynamic = "force-dynamic";

/**
 * Order tracking — public lookup by order number (the number itself is the
 * secret; no personal data beyond status timeline and item names/counts).
 */
export default async function TrackOrderPage({
	params,
	searchParams,
}: {
	params: Promise<{ locale: Locale }>;
	searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
	const { locale } = await params;
	const sp = await searchParams;
	setRequestLocale(locale);
	const t = await getTranslations("track");
	const bn = locale === "bn";

	const orderNo = typeof sp.order === "string" ? sp.order.trim().toUpperCase() : "";
	let result: null | {
		id: string;
		status: string;
		createdAt: Date;
		total: number;
		items: { name: string; qty: number; color: string; size: string }[];
		history: { toStatus: string; at: Date }[];
	} = null;
	let notFound = false;

	if (orderNo) {
		const db = await getDb();
		const [order] = await db.select().from(orders).where(eq(orders.id, orderNo)).limit(1);
		if (order) {
			const items = await db
				.select({ nameBn: orderItems.productNameBn, nameEn: orderItems.productNameEn, qty: orderItems.quantity, color: orderItems.colorName, size: orderItems.size })
				.from(orderItems)
				.where(eq(orderItems.orderId, order.id));
			const history = await db
				.select({ toStatus: orderStatusHistory.toStatus, at: orderStatusHistory.createdAt })
				.from(orderStatusHistory)
				.where(eq(orderStatusHistory.orderId, order.id))
				.orderBy(orderStatusHistory.createdAt);
			result = {
				id: order.id,
				status: order.fulfillmentStatus,
				createdAt: order.createdAt,
				total: order.grandTotal,
				items: items.map((i) => ({
					name: bn ? i.nameBn : i.nameEn,
					qty: i.qty,
					color: i.color,
					size: i.size,
				})),
				history: history.map((h) => ({ toStatus: h.toStatus, at: h.at })),
			};
		} else {
			notFound = true;
		}
	}

	return (
		<main className="container-x section-y">
			<h1 className="text-h2 font-bold tracking-tight">{t("title")}</h1>
			<p className="mt-2 max-w-xl text-body text-muted-c">{t("body")}</p>

			<form method="GET" className="mt-6 flex max-w-md flex-wrap gap-2">
				<label htmlFor="order-no" className="sr-only">
					{t("orderNumber")}
				</label>
				<input
					id="order-no"
					name="order"
					defaultValue={orderNo}
					placeholder="JG-XXXXXX"
					className="min-h-11 flex-1 rounded-md border bg-surface-raised px-3 text-body-sm outline-offset-2 focus:outline-2 focus:outline-accent-600"
				/>
				<button
					type="submit"
					className="focus-visible:focus-flat inline-flex min-h-11 cursor-pointer items-center rounded-md border border-transparent bg-primary px-5 text-body-sm font-semibold text-primary-foreground outline-offset-2 transition-colors hover:bg-accent-700"
				>
					{t("track")}
				</button>
			</form>

			{notFound && <p className="mt-6 text-body-sm text-destructive">{t("notFound", { order: orderNo })}</p>}

			{result && (
				<section className="mt-8 max-w-2xl rounded-card border p-5" aria-label={t("title")}>
					<div className="flex flex-wrap items-center justify-between gap-2">
						<p className="text-body font-semibold tnum">{result.id}</p>
						<p className="rounded-pill border px-3 py-1 text-caption font-semibold uppercase">
							<span lang={bn ? "bn" : undefined}>{bn ? statusBn(result.status) : result.status}</span>
						</p>
					</div>
					<p className="mt-1 text-caption text-muted-c tnum">
						{new Date(result.createdAt).toLocaleDateString(bn ? "bn-BD" : "en-GB")} ·{" "}
						<Price price={result.total} locale={locale} />
					</p>

					<ul className="mt-4 grid gap-1.5">
						{result.items.map((i, idx) => (
							<li key={idx} className="text-body-sm">
								<span lang={bn ? "bn" : undefined}>{i.name}</span>
								<span className="text-muted-c"> · {i.color} · UK {i.size} × {i.qty}</span>
							</li>
						))}
					</ul>

					<h2 className="mt-6 text-h4">{t("timeline")}</h2>
					<ol className="mt-3 grid gap-2">
						{result.history.map((h, idx) => (
							<li key={idx} className="flex items-center justify-between gap-3 border-b border-border pb-2 text-body-sm last:border-b-0">
								<span lang={bn ? "bn" : undefined}>{bn ? statusBn(h.toStatus) : h.toStatus}</span>
								<span className="text-caption text-muted-c tnum">
									{new Date(h.at).toLocaleString(bn ? "bn-BD" : "en-GB", { dateStyle: "medium", timeStyle: "short" })}
								</span>
							</li>
						))}
					</ol>
				</section>
			)}

			<p className="mt-8 text-body-sm text-muted-c">
				<Link href="/products" className="focus-visible:focus-flat rounded-sm font-medium text-accent-700 outline-offset-2 hover:underline">
					{t("continueShopping")}
				</Link>
			</p>
		</main>
	);
}

const STATUS_BN: Record<string, string> = {
	pending: "পেন্ডিং",
	confirmed: "কনফার্মড",
	packed: "প্যাক হয়েছে",
	shipped: "শিপড",
	delivered: "ডেলিভারড",
	cancelled: "বাতিল",
	returned: "ফেরত",
};

function statusBn(status: string): string {
	return STATUS_BN[status] ?? status;
}
