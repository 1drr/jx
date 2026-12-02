import { setRequestLocale } from "next-intl/server";
import { redirect } from "next/navigation";
import { getAdminSession, ADMIN_COOKIE } from "@/lib/auth/session";
import { can, type AdminRole } from "@/lib/auth/permissions";
import { logoutAdminAction, logoutEverywhereAdminAction } from "@/lib/auth/admin-actions";
import { getCurrentThemePref } from "@/lib/theme/server";
import { hasDemoData } from "@/lib/db/repos/demo";
import { ThemeToggle } from "@/features/theme/theme-toggle";
import type { Locale } from "@/i18n/routing";

/**
 * Real admin gate. The middleware only avoids round trips by checking the
 * cookie's existence — THIS layout validates the KV session server-side
 * and redirects to login otherwise. /admin/login lives outside this group.
 */
export const dynamic = "force-dynamic";

export default async function AdminPanelLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  // Next 16's generated validator types route params as plain strings;
  // the locale is narrowed for next-intl below.
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);

  const session = await getAdminSession();
  if (!session) redirect("/admin/login");
  const themePref = await getCurrentThemePref();

  const bn = locale === "bn";
  const roleLabel: Record<AdminRole, string> = {
    owner: bn ? "মালিক" : "Owner",
    manager: bn ? "ম্যানেজার" : "Manager",
    staff: bn ? "স্টাফ" : "Staff",
  };

  const showDemoBanner = await hasDemoData();

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-10">
      {showDemoBanner && (
        <aside className="mb-6 rounded-card border border-accent-600 bg-accent-50 px-4 py-3 text-body-sm" role="status">
          <p className="font-semibold text-accent-800">{bn ? "ডেমো ডেটা লোড আছে" : "Demo data is loaded"}</p>
          <p className="mt-1 text-muted-c">
            {bn
              ? "ক্যাটালগ, হোমপেজ কনটেন্ট ও রিভিউ ডেমো প্লেসহোল্ডার — Settings > Demo data থেকে মুছুন।"
              : "Catalog, homepage content and reviews are demo placeholders — remove them in Settings > Demo data."}
          </p>
        </aside>
      )}
      <header className="flex flex-wrap items-center justify-between gap-4 border-b pb-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {bn ? "অ্যাডমিন প্যানেল" : "Admin Panel"}
          </h1>
          <p className="mt-1 text-sm text-muted-c">
            {session.name} · {session.email} ·{" "}
            <span className="rounded-pill border px-2 py-0.5 text-caption font-semibold">
              {roleLabel[session.role]}
            </span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {/* Light/dark choice — cookie-persisted, overrides the owner default. */}
          <ThemeToggle
            initial={themePref}
            labels={{
              toDark: bn ? "ডার্ক মোড" : "Dark mode",
              toLight: bn ? "লাইট মোড" : "Light mode",
            }}
            className="border"
          />
          <form action={logoutAdminAction}>
            <button
              type="submit"
              className="focus-visible:focus-flat min-h-11 rounded-pill border px-4 text-sm font-medium hover:bg-muted"
            >
              {bn ? "লগ আউট" : "Log out"}
            </button>
          </form>
          <form action={logoutEverywhereAdminAction}>
            <button
              type="submit"
              className="focus-visible:focus-flat min-h-11 rounded-pill border border-danger-600/40 px-4 text-sm font-medium text-danger-700 hover:bg-danger-50"
              title={bn ? "সব ডিভাইস থেকে লগ আউট" : "Invalidate every session"}
            >
              {bn ? "সব ডিভাইস লগ আউট" : "Log out everywhere"}
            </button>
          </form>
        </div>
      </header>
      {/* Module navigation — permission-filtered server-side. */}
      <nav aria-label="admin modules" className="mt-6 flex flex-wrap gap-2">
        {[
          { href: "/admin", label: bn ? "ড্যাশবোর্ড" : "Dashboard", show: true },
          { href: "/admin/orders", label: bn ? "অর্ডার" : "Orders", show: can(session, "orders:read") },
          { href: "/admin/products", label: bn ? "প্রোডাক্ট" : "Products", show: can(session, "products:read") },
          { href: "/admin/homepage", label: bn ? "হোমপেজ বিল্ডার" : "Homepage", show: can(session, "content:read") },
          { href: "/admin/pages", label: bn ? "পেজ" : "Pages", show: can(session, "content:read") },
          { href: "/admin/navigation", label: bn ? "নেভিগেশন" : "Navigation", show: can(session, "content:read") },
          { href: "/admin/settings", label: bn ? "সেটিংস ও থিম" : "Settings & Theme", show: can(session, "settings:read") },
          { href: "/admin/health", label: bn ? "হেলথ" : "Health", show: can(session, "settings:read") },
          { href: "/admin/audit", label: bn ? "অডিট লগ" : "Audit log", show: can(session, "audit:read") },
        ]
          .filter((item) => item.show)
          .map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="focus-visible:focus-flat rounded-pill border px-4 py-2 text-sm font-medium outline-offset-2 hover:bg-muted"
            >
              {item.label}
            </a>
          ))}
      </nav>
      <main className="mt-8">{children}</main>
      {/* Cookie name surfaced for debugging; not a security boundary. */}
      <p className="sr-only">{ADMIN_COOKIE}</p>
    </div>
  );
}
