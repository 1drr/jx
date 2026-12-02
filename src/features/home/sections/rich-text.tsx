import { sanitizeHtml } from "@/lib/security/sanitize";
import { pick } from "./registry-types";
import { Skeleton } from "@/components/ui/skeleton";
import type { SectionComponentProps } from "./registry";

/**
 * Rich text section — admin-authored formatted copy (About-the-shop blocks,
 * size guides, …). HTML is sanitized at save time AND defensively here.
 */
export function RichText({ config, locale }: SectionComponentProps) {
	const c = config as {
		titleBn?: string; titleEn?: string;
		bodyHtmlBn?: string; bodyHtmlEn?: string;
	};
	const html = sanitizeHtml(
		(locale === "bn" ? c.bodyHtmlBn : c.bodyHtmlEn) ?? "",
	);
	const title = pick(locale, c.titleBn, c.titleEn);
	if (!html && !title) return null;

	return (
		<section className="border-b" aria-label={title}>
			<div className="mx-auto w-full max-w-7xl px-4 py-8 md:py-12">
				{title && <h2 className="text-h3">{title}</h2>}
				{html && (
					<div
						className="prose-flat mt-4 max-w-3xl text-body leading-relaxed [&_a]:font-medium [&_a]:text-accent-700 [&_a]:underline [&_h2]:mt-6 [&_h2]:text-h4 [&_h3]:mt-5 [&_h3]:text-h4 [&_li]:ml-5 [&_ol]:list-decimal [&_p]:mt-3 [&_ul]:list-disc"
						dangerouslySetInnerHTML={{ __html: html }}
					/>
				)}
			</div>
		</section>
	);
}

export function RichTextSkeleton() {
	return (
		<section className="border-b" aria-hidden="true">
			<div className="mx-auto w-full max-w-7xl px-4 py-8 md:py-12">
				<Skeleton className="h-7 w-52" />
				<Skeleton className="mt-4 h-4 w-full max-w-2xl" />
				<Skeleton className="mt-2 h-4 w-full max-w-xl" />
			</div>
		</section>
	);
}
