import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { getDb } from "@/lib/db";
import {
	getPage,
	listPageVersions,
	type PageDraft,
} from "@/lib/db/repos/content";
import {
	deletePageAction,
	discardPageDraftAction,
	publishPageAction,
	restorePageVersionAction,
	savePageAction,
} from "@/lib/auth/content-actions";
import { ActionForm, PreviewLinkButton } from "@/components/admin/action-form";
import { getAdminSession } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";
import { Link, type Locale } from "@/i18n/routing";

export const dynamic = "force-dynamic";

const inputClass =
	"min-h-11 w-full rounded-md border bg-surface-raised px-3 text-body-sm outline-offset-2 focus:outline-2 focus:outline-accent-600";

/** Page editor — bn/en rich text + SEO, draft → publish, versions, preview. */
export default async function AdminPageEditor({
	params,
}: {
	params: Promise<{ locale: Locale; id: string }>;
}) {
	const { locale, id } = await params;
	const bn = locale === "bn";
	setRequestLocale(locale);

	const session = await getAdminSession();
	if (!session || !can(session, "content:read")) {
		return <p className="text-body text-destructive">{bn ? "অনুমতি নেই।" : "Forbidden."}</p>;
	}
	const canManage = can(session, "content:manage");
	const db = await getDb();
	const page = await getPage(db, id);
	if (!page) notFound();

	const draft = page.draftJson ? (JSON.parse(page.draftJson) as PageDraft) : null;
	const v = {
		titleBn: draft?.titleBn ?? page.titleBn,
		titleEn: draft?.titleEn ?? page.titleEn,
		bodyHtmlBn: draft?.bodyHtmlBn ?? page.bodyHtmlBn,
		bodyHtmlEn: draft?.bodyHtmlEn ?? page.bodyHtmlEn,
		seoTitleBn: draft?.seoTitleBn ?? page.seoTitleBn ?? "",
		seoTitleEn: draft?.seoTitleEn ?? page.seoTitleEn ?? "",
		seoDescriptionBn: draft?.seoDescriptionBn ?? page.seoDescriptionBn ?? "",
		seoDescriptionEn: draft?.seoDescriptionEn ?? page.seoDescriptionEn ?? "",
	};
	const versions = await listPageVersions(db, id);

	return (
		<div className="grid gap-6">
			<header className="flex flex-wrap items-center justify-between gap-3">
				<div>
					<h2 className="text-xl font-bold tracking-tight">
						<span lang="bn">{page.titleBn}</span> · {page.titleEn}
					</h2>
					<p className="mt-1 text-caption text-muted-c">
						/p/{page.slug} · {page.status === "published" ? (bn ? "প্রকাশিত" : "Published") : bn ? "খসড়া" : "Draft"}
					</p>
				</div>
				<div className="flex flex-wrap items-center gap-2">
					<Link href="/admin/pages" className="focus-visible:focus-flat rounded-pill border px-4 py-2 text-sm font-medium outline-offset-2 hover:bg-muted">
						← {bn ? "পেজ লিস্ট" : "Pages"}
					</Link>
					<PreviewLinkButton locale={locale} path={page.slug} />
				</div>
			</header>

			{canManage && (
				<section className="rounded-card border bg-surface-raised p-5">
					<ActionForm action={savePageAction} submitLabel={bn ? "খসড়া সংরক্ষণ" : "Save draft"} className="grid gap-4">
						<input type="hidden" name="id" value={page.id} />
						<div className="grid gap-3 sm:grid-cols-3">
							<div className="grid gap-1">
								<label htmlFor="p-slug" className="text-caption font-semibold text-muted-c">
									Slug (URL — শুধু নতুন পেজে পরিবর্তনযোগ্য)
								</label>
								<input id="p-slug" name="slug" type="text" defaultValue={page.slug} readOnly={Boolean(page)} className={`${inputClass} read-only:opacity-60`} />
							</div>
							<div className="grid gap-1">
								<label htmlFor="p-title-bn" className="text-caption font-semibold text-muted-c">শিরোনাম (বাংলা)</label>
								<input id="p-title-bn" name="titleBn" type="text" defaultValue={v.titleBn} className={inputClass} />
							</div>
							<div className="grid gap-1">
								<label htmlFor="p-title-en" className="text-caption font-semibold text-muted-c">Title (EN)</label>
								<input id="p-title-en" name="titleEn" type="text" defaultValue={v.titleEn} className={inputClass} />
							</div>
						</div>
						<div className="grid gap-3 sm:grid-cols-2">
							<div className="grid gap-1">
								<label htmlFor="p-body-bn" className="text-caption font-semibold text-muted-c">কনটেন্ট HTML (বাংলা)</label>
								<textarea id="p-body-bn" name="bodyHtmlBn" rows={10} defaultValue={v.bodyHtmlBn} className={`${inputClass} font-mono`} />
							</div>
							<div className="grid gap-1">
								<label htmlFor="p-body-en" className="text-caption font-semibold text-muted-c">Content HTML (EN)</label>
								<textarea id="p-body-en" name="bodyHtmlEn" rows={10} defaultValue={v.bodyHtmlEn} className={`${inputClass} font-mono`} />
							</div>
						</div>
						<details className="rounded-md border px-3 py-2">
							<summary className="cursor-pointer text-caption font-semibold text-muted-c">SEO</summary>
							<div className="mt-3 grid gap-3 sm:grid-cols-2">
								<div className="grid gap-1">
									<label htmlFor="p-seo-t-bn" className="text-caption">SEO টাইটেল (বাংলা)</label>
									<input id="p-seo-t-bn" name="seoTitleBn" type="text" defaultValue={v.seoTitleBn} className={inputClass} />
								</div>
								<div className="grid gap-1">
									<label htmlFor="p-seo-t-en" className="text-caption">SEO title (EN)</label>
									<input id="p-seo-t-en" name="seoTitleEn" type="text" defaultValue={v.seoTitleEn} className={inputClass} />
								</div>
								<div className="grid gap-1">
									<label htmlFor="p-seo-d-bn" className="text-caption">SEO বর্ণনা (বাংলা)</label>
									<textarea id="p-seo-d-bn" name="seoDescriptionBn" rows={2} defaultValue={v.seoDescriptionBn} className={inputClass} />
								</div>
								<div className="grid gap-1">
									<label htmlFor="p-seo-d-en" className="text-caption">SEO description (EN)</label>
									<textarea id="p-seo-d-en" name="seoDescriptionEn" rows={2} defaultValue={v.seoDescriptionEn} className={inputClass} />
								</div>
							</div>
						</details>
					</ActionForm>
				</section>
			)}

			<section className="flex flex-wrap gap-2">
				<form action={publishPageAction}>
					<input type="hidden" name="id" value={page.id} />
					<button type="submit" disabled={!canManage} className="focus-visible:focus-flat min-h-11 rounded-pill border border-transparent bg-primary px-5 text-sm font-medium text-primary-foreground outline-offset-2 hover:bg-accent-700 disabled:opacity-50">
						{bn ? "প্রকাশ করুন (লাইভ)" : "Publish (goes live)"}
					</button>
				</form>
				{draft && (
					<form action={discardPageDraftAction}>
						<input type="hidden" name="id" value={page.id} />
						<button type="submit" disabled={!canManage} className="focus-visible:focus-flat min-h-11 rounded-pill border px-4 text-sm font-medium outline-offset-2 hover:bg-muted disabled:opacity-50">
							{bn ? "খসড়া বাতিল" : "Discard draft"}
						</button>
					</form>
				)}
				<form
					action={deletePageAction}
					onSubmit={(e) => {
						if (!confirm("পেজটি মুছবেন?")) e.preventDefault();
					}}
				>
					<input type="hidden" name="id" value={page.id} />
					<button type="submit" disabled={!canManage} className="focus-visible:focus-flat min-h-11 rounded-pill border border-danger-600/40 px-4 text-sm font-medium text-danger-700 outline-offset-2 hover:bg-danger-50 disabled:opacity-50">
						{bn ? "মুছুন" : "Delete"}
					</button>
				</form>
			</section>

			<section className="rounded-card border p-5">
				<h3 className="text-h4">{bn ? "ভার্সন হিস্ট্রি" : "Version history"}</h3>
				{versions.length === 0 ? (
					<p className="mt-3 text-body-sm text-muted-c">{bn ? "এখনো কোনো স্ন্যাপশট নেই।" : "No snapshots yet."}</p>
				) : (
					<ul className="mt-4 grid gap-2">
						{versions.map((ver) => (
							<li key={ver.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border px-3 py-2">
								<span className="text-body-sm">{new Date(ver.createdAt).toLocaleString(bn ? "bn-BD" : "en-GB")}</span>
								<form action={restorePageVersionAction}>
									<input type="hidden" name="id" value={page.id} />
									<input type="hidden" name="versionId" value={ver.id} />
									<button type="submit" disabled={!canManage} className="focus-visible:focus-flat rounded-pill border px-3 py-1.5 text-caption font-medium outline-offset-2 hover:bg-muted disabled:opacity-50">
										{bn ? "এই ভার্সনে ফিরুন" : "Restore"}
									</button>
								</form>
							</li>
						))}
					</ul>
				)}
			</section>
		</div>
	);
}
