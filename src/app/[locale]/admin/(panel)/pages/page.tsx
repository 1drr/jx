import { setRequestLocale } from "next-intl/server";
import { getDb } from "@/lib/db";
import { listPages } from "@/lib/db/repos/content";
import { savePageAction } from "@/lib/auth/content-actions";
import { ActionForm } from "@/components/admin/action-form";
import { getAdminSession } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";
import type { Locale } from "@/i18n/routing";

export const dynamic = "force-dynamic";

/** Pages module — list of content_pages rows + create form. */
export default async function AdminPagesPage({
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
	const pages = await listPages(db);

	return (
		<div className="grid gap-6">
			<header>
				<h2 className="text-xl font-bold tracking-tight">
					{bn ? "স্ট্যাটিক পেজ" : "Static pages"}
				</h2>
				<p className="mt-1 max-w-2xl text-body-sm text-muted-c">
					{bn
						? "About, Privacy, Returns, Terms — সব পেজ ডেটাবেজে (বাংলা + ইংরেজি রিচ টেক্সট, SEO, প্রকাশ টগল)। প্রকাশের সাথে সাথে /p/<slug> লাইভ হয়।"
						: "About, Privacy, Returns, Terms — all live in the database (bn/en rich text, SEO, publish toggle). /p/<slug> goes live on publish."}
				</p>
			</header>

			<ul className="grid gap-2">
				{pages.map((page) => (
					<li key={page.id} className="flex flex-wrap items-center gap-3 rounded-card border bg-surface-raised px-3 py-2.5">
						<a
							href={`/admin/pages/${page.id}`}
							className="focus-visible:focus-flat rounded-sm font-semibold text-text outline-offset-2 hover:text-accent-700"
						>
							{page.titleEn} · <span lang="bn">{page.titleBn}</span>
						</a>
						<code className="rounded-sm bg-surface-inset px-1.5 py-0.5 text-caption text-muted-c">/p/{page.slug}</code>
						<span className="rounded-pill border px-2 py-0.5 text-caption">
							{page.status === "published" ? (bn ? "প্রকাশিত" : "Published") : bn ? "খসড়া" : "Draft"}
						</span>
						{page.draftJson && (
							<span className="rounded-pill border border-accent-600/50 bg-accent-100 px-2 py-0.5 text-caption font-medium text-accent-800">
								{bn ? "অপ্রকাশিত পরিবর্তন" : "Unpublished changes"}
							</span>
						)}
					</li>
				))}
			</ul>

			{canManage && (
				<section className="rounded-card border bg-surface-raised p-5">
					<h3 className="text-h4">{bn ? "নতুন পেজ" : "New page"}</h3>
					<ActionForm action={savePageAction} submitLabel={bn ? "খসড়া তৈরি করুন" : "Create draft"} className="mt-4 grid gap-3">
						<div className="grid gap-3 sm:grid-cols-3">
							<div className="grid gap-1">
								<label htmlFor="np-slug" className="text-caption font-semibold text-muted-c">
									Slug (URL)
								</label>
								<input id="np-slug" name="slug" type="text" placeholder="about-us" className="min-h-11 rounded-md border bg-surface-raised px-3 text-body-sm outline-offset-2 focus:outline-2 focus:outline-accent-600" />
							</div>
							<div className="grid gap-1">
								<label htmlFor="np-title-bn" className="text-caption font-semibold text-muted-c">
									শিরোনাম (বাংলা)
								</label>
								<input id="np-title-bn" name="titleBn" type="text" className="min-h-11 rounded-md border bg-surface-raised px-3 text-body-sm outline-offset-2 focus:outline-2 focus:outline-accent-600" />
							</div>
							<div className="grid gap-1">
								<label htmlFor="np-title-en" className="text-caption font-semibold text-muted-c">
									Title (EN)
								</label>
								<input id="np-title-en" name="titleEn" type="text" className="min-h-11 rounded-md border bg-surface-raised px-3 text-body-sm outline-offset-2 focus:outline-2 focus:outline-accent-600" />
							</div>
						</div>
						<div className="grid gap-3 sm:grid-cols-2">
							<div className="grid gap-1">
								<label htmlFor="np-body-bn" className="text-caption font-semibold text-muted-c">
									কনটেন্ট HTML (বাংলা)
								</label>
								<textarea id="np-body-bn" name="bodyHtmlBn" rows={5} className="min-h-11 rounded-md border bg-surface-raised px-3 text-body-sm outline-offset-2 focus:outline-2 focus:outline-accent-600" />
							</div>
							<div className="grid gap-1">
								<label htmlFor="np-body-en" className="text-caption font-semibold text-muted-c">
									Content HTML (EN)
								</label>
								<textarea id="np-body-en" name="bodyHtmlEn" rows={5} className="min-h-11 rounded-md border bg-surface-raised px-3 text-body-sm outline-offset-2 focus:outline-2 focus:outline-accent-600" />
							</div>
						</div>
					</ActionForm>
				</section>
			)}
		</div>
	);
}
