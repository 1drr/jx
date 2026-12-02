import { setRequestLocale } from "next-intl/server";
import { redirect } from "next/navigation";
import { getCloudflareContext } from "@/lib/env";
import { getCustomerSession } from "@/lib/auth/session";
import { CustomerRegisterForm } from "@/components/security/customer-auth-forms";
import { Link } from "@/i18n/routing";
import type { Locale } from "@/i18n/routing";

export default async function AccountRegisterPage({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  if (await getCustomerSession()) redirect("/account");

  const { env } = await getCloudflareContext();
  const siteKey = env.TURNSTILE_SITE_KEY || undefined;
  const bn = locale === "bn";

  return (
    <div className="mx-auto w-full max-w-sm px-4 py-16">
      <h1 className="text-2xl font-bold tracking-tight">
        {bn ? "অ্যাকাউন্ট খুলুন" : "Create account"}
      </h1>
      <p className="mt-2 text-sm text-muted-c">
        {bn
          ? "আগের গেস্ট অর্ডার (একই ফোন) নতুন অ্যাকাউন্টে দেখা যাবে।"
          : "Earlier guest orders on the same phone appear in your new account."}
      </p>
      <CustomerRegisterForm locale={locale} siteKey={siteKey} />
      <p className="mt-6 text-center text-sm text-muted-c">
        {bn ? "অ্যাকাউন্ট আছে?" : "Already registered?"}{" "}
        <Link href="/account/login" className="focus-visible:focus-flat rounded-pill px-1 underline hover:bg-muted">
          {bn ? "লগ ইন" : "Log in"}
        </Link>
      </p>
    </div>
  );
}
