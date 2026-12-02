import { getAdminSession } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";
import { redirect } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { getDb } from "@/lib/db";
import { FULFILLMENT_TRANSITIONS, listOrdersForAdmin } from "@/lib/db/repos/orders";
import { formatPaisaBn, formatPaisaEn } from "@/lib/db/money";
import { updateOrderStatusAction } from "@/lib/orders/admin-order-actions";
import type { Locale } from "@/i18n/routing";

/**
 * Admin orders — recent orders with payment/fulfillment state and the
 * legal next-status transition per row (state machine lives in the repo;
 * cancels restock automatically). Staff sees the list; managers move it.
 */
export default async function AdminOrdersPage({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");
  if (!can(session, "orders:read")) redirect("/admin");

  const db = await getDb();
  const { orders: rows, total } = await listOrdersForAdmin(db, { pageSize: 25 });
  const bn = locale === "bn";
  const fmt = bn ? formatPaisaBn : formatPaisaEn;
  const manage = can(session, "orders:manage");

  const statusBn: Record<string, string> = {
    pending: "অপেক্ষমাণ", confirmed: "কনফার্মড", processing: "প্রসেসিং", packed: "প্যাকড",
    shipped: "শিপড", out_for_delivery: "ডেলিভারিতে", delivered: "ডেলিভার্ড",
    cancelled: "বাতিল", returned: "রিটার্নড", unpaid: "আনপেইড",
    pending_verification: "ভেরিফিকেশনে", paid: "পেইড", refunded: "রিফান্ডেড",
  };

  const paymentBadge = (method: string, status: string) => {
    const tone =
      status === "paid" ? "border-success-600/40 bg-success-50 text-success-700"
      : status === "pending_verification" ? "border-warning-600/40 bg-warning-100 text-warning-700"
      : "border-border bg-surface-muted text-muted-c";
    return (
      <span className={`inline-flex items-center rounded-pill border px-2 py-0.5 text-caption font-semibold ${tone}`}>
        {method.toUpperCase()} · {statusBn[status] ?? status}
      </span>
    );
  };

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 className="text-h3">{bn ? "অর্ডার" : "Orders"}</h2>
        <p className="text-body-sm text-muted-c tnum">
          {bn ? `মোট ${total} টি অর্ডার` : `${total} orders total`}
        </p>
      </div>

      {rows.length === 0 ? (
        <p className="mt-8 rounded-card border border-dashed px-6 py-12 text-center text-body text-muted-c">
          {bn ? "এখনো কোনো অর্ডার নেই — প্রথম চেকআউটে এখানে দেখা যাবে।" : "No orders yet — the first checkout lands here."}
        </p>
      ) : (
        <div className="mt-6 space-y-4">
          {rows.map((o) => {
            const nextStates = FULFILLMENT_TRANSITIONS[o.fulfillmentStatus] ?? [];
            return (
              <div key={o.id} className="rounded-card border bg-surface-raised p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-body-sm font-bold tnum">{o.orderNumber}</p>
                    <p className="mt-0.5 text-caption text-muted-c">
                      {o.shipRecipient} · <span className="tnum">{o.shipPhone}</span> ·{" "}
                      {o.shipDistrict} ·{" "}
                      <span className="tnum">
                        {new Date(o.createdAt).toLocaleDateString(bn ? "bn-BD" : "en-GB")}
                      </span>
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {paymentBadge(o.paymentMethod, o.paymentStatus)}
                    <span className="rounded-pill border border-border bg-surface-muted px-2 py-0.5 text-caption font-semibold text-text">
                      {statusBn[o.fulfillmentStatus] ?? o.fulfillmentStatus}
                    </span>
                    <span className="text-body font-bold tnum">{fmt(o.grandTotal)}</span>
                  </div>
                </div>

                {manage && nextStates.length > 0 && (
                  <form
                    action={async (formData: FormData) => {
                      "use server";
                      await updateOrderStatusAction({}, formData);
                    }}
                    className="mt-3 flex flex-wrap items-center gap-2 border-t pt-3"
                  >
                    <input type="hidden" name="orderId" value={o.id} />
                    <label className="sr-only" htmlFor={`st-${o.id}`}>
                      {bn ? "পরবর্তী স্ট্যাটাস" : "Next status"}
                    </label>
                    <select
                      id={`st-${o.id}`}
                      name="toStatus"
                      className="h-10 rounded-md border border-border bg-surface-raised px-2 text-body-sm"
                    >
                      {nextStates.map((s) => (
                        <option key={s} value={s}>
                          {bn ? `→ ${statusBn[s] ?? s}` : `→ ${s}`}
                        </option>
                      ))}
                    </select>
                    <button
                      type="submit"
                      className="focus-visible:focus-flat min-h-10 cursor-pointer rounded-md border border-accent-600 bg-accent-600 px-4 text-body-sm font-semibold text-primary-foreground outline-offset-2 transition-colors hover:bg-accent-700"
                    >
                      {bn ? "আপডেট" : "Update"}
                    </button>
                  </form>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
