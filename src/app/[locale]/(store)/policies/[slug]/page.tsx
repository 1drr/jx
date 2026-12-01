import { redirect } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import type { Locale } from "@/i18n/routing";

/**
 * Legacy policy URL → content_pages renderer. Policy content moved to the
 * Pages module (content_pages table); old /policies/* links redirect to
 * /p/<slug> so nothing breaks.
 */
export const dynamic = "force-dynamic";

export default async function PolicyRedirectPage({
	params,
}: {
	params: Promise<{ locale: Locale; slug: string }>;
}) {
	const { locale, slug } = await params;
	setRequestLocale(locale);
	redirect(`/${locale}/p/${slug}`);
}
