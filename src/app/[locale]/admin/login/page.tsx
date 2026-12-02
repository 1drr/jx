import { getTranslations, setRequestLocale } from "next-intl/server";
import { redirect } from "next/navigation";
import { getCloudflareContext } from "@/lib/env";
import { getAdminSession } from "@/lib/auth/session";
import { AdminLoginForm } from "@/components/security/admin-login-form";
import { Link } from "@/i18n/routing";
import type { Locale } from "@/i18n/routing";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("admin");

  // Already signed in → straight to the panel.
  if (await getAdminSession()) redirect("/admin");

  const { env } = await getCloudflareContext();
  const siteKey = env.TURNSTILE_SITE_KEY || undefined;

  return (
    <div className="mx-auto w-full max-w-sm px-4 py-16">
      <h1 className="text-2xl font-bold tracking-tight">{t("login")}</h1>
      <p className="mt-1 text-sm text-muted-c">{t("subtitle")}</p>
      <AdminLoginForm locale={locale} siteKey={siteKey} />
      <p className="mt-6 text-center text-sm">
        <Link href="/" className="focus-visible:focus-flat rounded-pill px-2 py-1 underline hover:bg-muted">
          {t("backToStore")}
        </Link>
      </p>
    </div>
  );
}
