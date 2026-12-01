import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import type { Metadata } from "next";
import { getDb } from "@/lib/db";
import { getPageBySlug } from "@/lib/db/repos/content";
import { sanitizeHtml } from "@/lib/security/sanitize";
import { isPreviewTokenValid } from "@/lib/security/preview";
import { PreviewBanner } from "@/features/store/preview-banner";
import type { Locale } from "@/i18n/routing";

/**
 * Static pages renderer — every page lives in the content_pages table
 * (Admin → Pages: bn/en rich text, SEO, draft/publish, versions). The old
 * hardcoded /policies/[slug] i18n pages were migrated to rows and now
 * redirect here. ?preview=<token> renders the draft for owners.
 */
export const dynamic = "force-dynamic";

interface PageParams {
	params: Promise<{ locale: Locale; slug: string }>;
	searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export async function generateMetadata({ params }: PageParams): Promise<Metadata> {
	const { locale, slug } = await params;
	const db = await getDb();
	const page = await getPageBySlug(db, slug);
	if (!page || page.status !== "published") return {};
	return {
		title: (locale === "bn" ? page.seoTitleBn : page.seoTitleEn) ?? page.titleEn,
		description:
			(locale === "bn" ? page.seoDescriptionBn : page.seoDescriptionEn) ?? undefined,
	};
}

export default async function ContentPageView({ params, searchParams }: PageParams) {
	const { locale, slug } = await params;
	setRequestLocale(locale);
	const sp = await searchParams;
	const previewToken = typeof sp.preview === "string" ? sp.preview : undefined;
	const previewing = await isPreviewTokenValid(previewToken);

	const db = await getDb();
	const page = await getPageBySlug(db, slug);
	if (!page) notFound();
	if (page.status !== "published" && !previewing) notFound();

	const draft = page.draftJson
		? (JSON.parse(page.draftJson) as {
				titleBn?: string; titleEn?: string;
				bodyHtmlBn?: string; bodyHtmlEn?: string;
			})
		: null;

	const title =
		(locale === "bn"
			? draft?.titleBn ?? page.titleBn
			: draft?.titleEn ?? page.titleEn) || page.titleEn;
	const html = sanitizeHtml(
		(locale === "bn" ? draft?.bodyHtmlBn ?? page.bodyHtmlBn : draft?.bodyHtmlEn ?? page.bodyHtmlEn) ?? "",
	);

	return (
		<div>
			{previewing && <PreviewBanner />}
			<article className="mx-auto w-full max-w-3xl px-4 py-10">
				<h1 className="text-h2">{title}</h1>
				{html ? (
					<div
						className="prose-flat mt-6 space-y-5 [&_a]:font-medium [&_a]:text-accent-700 [&_a]:underline [&_h2]:mt-8 [&_h2]:text-h3 [&_h3]:mt-6 [&_h3]:text-h4 [&_li]:ml-5 [&_ol]:list-decimal [&_p]:leading-relaxed [&_ul]:list-disc"
						dangerouslySetInnerHTML={{ __html: html }}
					/>
				) : (
					<p className="mt-6 text-body text-muted-c">
						{locale === "bn" ? "এই পাতায় এখনো লেখা যোগ করা হয়নি।" : "No content yet on this page."}
					</p>
				)}
			</article>
		</div>
	);
}
