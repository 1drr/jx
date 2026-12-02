import { setRequestLocale } from "next-intl/server";
import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { getCustomerSession } from "@/lib/auth/session";
import { listOrdersByCustomer } from "@/lib/db/repos/orders";
import { logoutCustomerAction } from "@/lib/auth/customer-actions";
import { Link } from "@/i18n/routing";
import type { Locale } from "@/i18n/routing";

/** Customer account: order history. Guests are redirected to login. */
export default async function AccountPage({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const session = await getCustomerSession();
  if (!session) redirect("/account/login");

  const db = await getDb();
  const history = await listOrdersByCustomer(db, session.uid, 20);
  const bn = locale === "bn";

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-12">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b pb-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {bn ? "আমার অ্যাকাউন্ট" : "My account"}
          </h1>
          <p className="mt-1 text-sm text-muted-c">{session.name}</p>
        </div>
        <form action={logoutCustomerAction}>
          <button
            type="submit"
            className="focus-visible:focus-flat min-h-11 rounded-pill border px-4 text-sm font-medium hover:bg-muted"
          >
            {bn ? "লগ আউট" : "Log out"}
          </button>
        </form>
      </header>

      <section className="mt-8">
        <h2 className="text-lg font-semibold">{bn ? "অর্ডার হিস্ট্রি" : "Order history"}</h2>
        {history.length === 0 ? (
          <p className="mt-4 text-sm text-muted-c">
            {bn ? "এখনো কোনো অর্ডার নেই।" : "No orders yet."}{" "}
            <Link href="/" className="underline hover:bg-muted">
              {bn ? "শপিং শুরু করুন" : "Start shopping"}
            </Link>
          </p>
        ) : (
          <ul className="mt-4 space-y-2">
            {history.map((o) => (
              <li
                key={o.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-tile border px-4 py-3"
              >
                <span className="font-medium">{o.orderNumber}</span>
                <span className="text-sm text-muted-c">
                  {new Date(o.createdAt).toISOString().slice(0, 10)} · {o.fulfillmentStatus}
                </span>
                <span className="font-medium">
                  ৳{(o.grandTotal / 100).toLocaleString("en-IN")}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
