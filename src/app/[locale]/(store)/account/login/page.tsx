import { setRequestLocale } from "next-intl/server";
import { redirect } from "next/navigation";
import { getCloudflareContext } from "@/lib/env";
import { getCustomerSession } from "@/lib/auth/session";
import { CustomerLoginForm } from "@/components/security/customer-auth-forms";
import { Link } from "@/i18n/routing";
import type { Locale } from "@/i18n/routing";

export default async function AccountLoginPage({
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
        {bn ? "অ্যাকাউন্ট লগ ইন" : "Account login"}
      </h1>
      <p className="mt-2 text-sm text-muted-c">
        {bn
          ? "অ্যাকাউন্ট ছাড়াও অর্ডার করা যায় — লগ ইন শুধু অর্ডার হিস্ট্রি দেখার জন্য।"
          : "Ordering works without an account — logging in is only for order history."}
      </p>
      <CustomerLoginForm locale={locale} siteKey={siteKey} />
      <p className="mt-6 text-center text-sm text-muted-c">
        {bn ? "নতুন?" : "New here?"}{" "}
        <Link href="/account/register" className="focus-visible:focus-flat rounded-pill px-1 underline hover:bg-muted">
          {bn ? "অ্যাকাউন্ট খুলুন" : "Create an account"}
        </Link>
      </p>
    </div>
  );
}
