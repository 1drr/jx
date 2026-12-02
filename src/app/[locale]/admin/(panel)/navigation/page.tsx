import { setRequestLocale } from "next-intl/server";
import { getDb } from "@/lib/db";
import { listNavItems } from "@/lib/db/repos/content";
import {
	deleteNavItemAction,
	moveNavItemAction,
	saveNavItemAction,
} from "@/lib/auth/content-actions";
import { ActionForm } from "@/components/admin/action-form";
import { getAdminSession } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";
import type { Locale } from "@/i18n/routing";
import type { NavItem } from "@/lib/db/schema";

export const dynamic = "force-dynamic";

const inputClass =
	"min-h-11 w-full rounded-md border bg-surface-raised px-3 text-body-sm outline-offset-2 focus:outline-2 focus:outline-accent-600";

function ItemForm({ item, bn }: { item: NavItem; bn: boolean }) {
	return (
		<ActionForm action={saveNavItemAction} submitLabel={bn ? "সংরক্ষণ" : "Save"} className="grid gap-2">
			<input type="hidden" name="id" value={item.id} />
			<input type="hidden" name="location" value={item.location} />
			<div className="grid gap-2 sm:grid-cols-[1fr_1fr_1.4fr_auto]">
				<input name="labelBn" defaultValue={item.labelBn} aria-label={bn ? "লেবেল (বাংলা)" : "Label (BN)"} placeholder="লেবেল (বাংলা)" className={inputClass} />
				<input name="labelEn" defaultValue={item.labelEn} aria-label={bn ? "লেবেল (EN)" : "Label (EN)"} placeholder="Label (EN)" className={inputClass} />
				<input name="href" defaultValue={item.href} aria-label="href" placeholder="/products?sale=1" className={inputClass} />
				<label className="flex items-center gap-2 text-caption">
					<input type="checkbox" name="isVisible" defaultChecked={item.isVisible} />
					{bn ? "দৃশ্যমান" : "Visible"}
				</label>
			</div>
		</ActionForm>
	);
}

/**
 * Navigation module — header/footer menu entries live in nav_items and are
 * rendered by the storefront shell on every request (purged on save).
 */
export default async function AdminNavigationPage({
	params,
}: {
	params: Promise<{ locale: Locale }>;
}) {
	const { locale } = await params;
	const bn = locale === "bn";
	setRequestLocale(locale);

	const session = await getAdminSession();
	if (!session || !can(session, "content:read")) {
		return <p className="text-body text-destructive">{bn ? "অনুমতি নেই।" : "Forbidden."}</p>;
	}
	const canManage = can(session, "content:manage");
	const db = await getDb();
	const items = await listNavItems(db);

	const locations = [
		{ id: "header" as const, title: bn ? "হেডার মেনু" : "Header menu", hint: bn ? "ডেস্কটপ হেডারে ক্যাটাগরি মেনুর পাশে ও মোবাইল ড্রয়ারে দেখা যায়।" : "Shown beside the category menu on desktop and in the mobile drawer." },
		{ id: "footer" as const, title: bn ? "ফুটার মেনু" : "Footer menu", hint: bn ? "ফুটারের লিংক কলাম — পলিসি পেজগুলো এখান থেকে আসে।" : "Footer link column — policy pages come from here." },
	];

	return (
		<div className="grid gap-8">
			<header>
				<h2 className="text-xl font-bold tracking-tight">{bn ? "নেভিগেশন" : "Navigation"}</h2>
				<p className="mt-1 max-w-2xl text-body-sm text-muted-c">
					{bn ? "মেনু আইটেম ডেটাবেজে থাকে; সংরক্ষণের সাথে সাথেই স্টোরফ্রন্টে লাইভ হয়।" : "Menu items live in the database; saves go live within seconds."}
				</p>
			</header>

			{locations.map((loc) => {
				const rows = items.filter((i) => i.location === loc.id).sort((a, b) => a.sort - b.sort);
				return (
					<section key={loc.id} className="rounded-card border p-5">
						<h3 className="text-h4">{loc.title}</h3>
						<p className="mt-1 text-caption text-muted-c">{loc.hint}</p>
						<ul className="mt-4 grid gap-3">
							{rows.map((item, index) => (
								<li key={item.id} className="grid gap-2 rounded-md border bg-surface-raised p-3">
									<ItemForm item={item} bn={bn} />
									{canManage && (
										<div className="flex flex-wrap items-center gap-2">
											<form action={moveNavItemAction}>
												<input type="hidden" name="id" value={item.id} />
												<input type="hidden" name="dir" value="up" />
												<button type="submit" disabled={index === 0} className="focus-visible:focus-flat rounded-pill border px-3 py-1.5 text-caption font-medium outline-offset-2 hover:bg-muted disabled:opacity-40">▲</button>
											</form>
											<form action={moveNavItemAction}>
												<input type="hidden" name="id" value={item.id} />
												<input type="hidden" name="dir" value="down" />
												<button type="submit" disabled={index === rows.length - 1} className="focus-visible:focus-flat rounded-pill border px-3 py-1.5 text-caption font-medium outline-offset-2 hover:bg-muted disabled:opacity-40">▼</button>
											</form>
											<form
												action={deleteNavItemAction}
												onSubmit={(e) => {
													if (!confirm("মুছবেন?")) e.preventDefault();
												}}
											>
												<input type="hidden" name="id" value={item.id} />
												<button type="submit" className="focus-visible:focus-flat rounded-pill border border-danger-600/40 px-3 py-1.5 text-caption font-medium text-danger-700 outline-offset-2 hover:bg-danger-50">
													{bn ? "মুছুন" : "Delete"}
												</button>
											</form>
										</div>
									)}
								</li>
							))}
						</ul>
						{canManage && (
							<details className="mt-4">
								<summary className="cursor-pointer text-caption font-semibold text-accent-700">
									+ {bn ? "নতুন আইটেম" : "New item"}
								</summary>
								<div className="mt-3 rounded-md border p-3">
									<ActionForm action={saveNavItemAction} submitLabel={bn ? "যোগ করুন" : "Add"} className="grid gap-2">
										<input type="hidden" name="location" value={loc.id} />
										<div className="grid gap-2 sm:grid-cols-[1fr_1fr_1.4fr]">
											<input name="labelBn" placeholder="লেবেল (বাংলা)" aria-label={bn ? "লেবেল (বাংলা)" : "Label (BN)"} className={inputClass} />
											<input name="labelEn" placeholder="Label (EN)" aria-label={bn ? "লেবেল (EN)" : "Label (EN)"} className={inputClass} />
											<input name="href" placeholder="/p/about-us" aria-label="href" className={inputClass} />
										</div>
									</ActionForm>
								</div>
							</details>
						)}
					</section>
				);
			})}
		</div>
	);
}
