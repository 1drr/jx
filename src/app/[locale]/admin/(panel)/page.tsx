import { setRequestLocale } from "next-intl/server";
import { desc, eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { adminUsers, auditLogs, orders, payments } from "@/lib/db/schema";
import { listLowStockVariants } from "@/lib/db/repos/inventory";
import { listProducts } from "@/lib/db/repos/catalog";
import {
  FULFILLMENT_TRANSITIONS,
  listOrdersForAdmin,
} from "@/lib/db/repos/orders";
import { can } from "@/lib/auth/permissions";
import { getAdminSession } from "@/lib/auth/session";
import { transitionOrderFormAction, verifyPaymentFormAction } from "@/lib/auth/admin-actions";
import type { Locale } from "@/i18n/routing";

/** Admin dashboard — every section is gated server-side by can(). */
export default async function AdminDashboardPage({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const session = await getAdminSession();
  const bn = locale === "bn";
  const db = await getDb();

  const [catalog, lowStock] = await Promise.all([
    listProducts(db, { includeDrafts: true, pageSize: 1 }),
    can(session, "stock:read") ? listLowStockVariants(db, 5) : Promise.resolve([]),
  ]);

  const canOrders = can(session, "orders:read");
  const canOrdersManage = can(session, "orders:manage");
  const [pendingPayments, recentOrders] = canOrders
    ? await Promise.all([
        db
          .select({
            paymentId: payments.id,
            amount: payments.amount,
            orderNumber: orders.orderNumber,
            method: payments.method,
          })
          .from(payments)
          .innerJoin(orders, eq(payments.orderId, orders.id))
          .where(eq(payments.status, "pending_verification"))
          .limit(5),
        listOrdersForAdmin(db, { pageSize: 5 }),
      ])
    : [[], { orders: [], total: 0, page: 1, pageSize: 5 }];

  const admins = can(session, "staff:read")
    ? await db.select().from(adminUsers).orderBy(desc(adminUsers.createdAt)).limit(5)
    : [];
  const audits = can(session, "audit:read")
    ? await db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(5)
    : [];

  const labels = bn
    ? {
        stats: "ক্যাটালগ",
        payments: "পেমেন্ট ভেরিফিকেশন বাকি",
        orders: "সাম্প্রতিক অর্ডার",
        lowStock: "স্টক কম",
        staff: "অ্যাডমিন ইউজার",
        audit: "অডিট লগ",
        verify: "ভেরিফাই",
        none: "কিছু নেই",
        transition: "পরিবর্তন",
        deny: "অনুমতি নেই",
      }
    : {
        stats: "Catalog",
        payments: "Payments pending verification",
        orders: "Recent orders",
        lowStock: "Low stock",
        staff: "Admin users",
        audit: "Audit log",
        verify: "Verify",
        none: "Nothing here",
        transition: "Apply",
        deny: "Denied",
      };

  return (
    <div className="space-y-10">
      <dl className="grid grid-cols-2 gap-4">
        <div className="rounded-card border p-6">
          <dt className="text-sm text-muted-foreground">{labels.stats}</dt>
          <dd className="mt-2 text-3xl font-bold">{catalog.total}</dd>
        </div>
        <div className="rounded-card border p-6">
          <dt className="text-sm text-muted-foreground">{labels.lowStock}</dt>
          <dd className="mt-2 text-3xl font-bold">{lowStock.length}</dd>
        </div>
      </dl>

      {canOrders && (
        <section className="rounded-card border p-6">
          <h2 className="text-lg font-semibold">{labels.payments}</h2>
          {pendingPayments.length === 0 ? (
            <p className="mt-3 text-sm text-muted-c">{labels.none}</p>
          ) : (
            <ul className="mt-4 space-y-2">
              {pendingPayments.map((p) => (
                <li
                  key={p.paymentId}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-tile border px-4 py-3"
                >
                  <span className="font-medium">
                    {p.orderNumber} · {p.method} · ৳
                    {(p.amount / 100).toLocaleString("en-IN")}
                  </span>
                  {canOrdersManage ? (
                    <form action={verifyPaymentFormAction}>
                      <input type="hidden" name="paymentId" value={p.paymentId} />
                      <button
                        type="submit"
                        className="focus-visible:focus-flat min-h-11 rounded-pill border bg-text px-4 text-sm font-medium text-background hover:bg-muted"
                      >
                        {labels.verify}
                      </button>
                    </form>
                  ) : (
                    <span className="text-caption text-muted-c">{labels.deny}</span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {canOrders && (
        <section className="rounded-card border p-6">
          <h2 className="text-lg font-semibold">{labels.orders}</h2>
          {recentOrders.orders.length === 0 ? (
            <p className="mt-3 text-sm text-muted-c">{labels.none}</p>
          ) : (
            <ul className="mt-4 space-y-2">
              {recentOrders.orders.map((o) => {
                const nexts = FULFILLMENT_TRANSITIONS[o.fulfillmentStatus] ?? [];
                return (
                  <li
                    key={o.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-tile border px-4 py-3"
                  >
                    <span className="font-medium">
                      {o.orderNumber} · {o.fulfillmentStatus}
                    </span>
                    {canOrdersManage && nexts.length > 0 ? (
                      <form action={transitionOrderFormAction} className="flex items-center gap-2">
                        <input type="hidden" name="orderId" value={o.id} />
                        <label className="sr-only" htmlFor={`to-${o.id}`}>
                          {o.orderNumber} {labels.transition}
                        </label>
                        <select
                          id={`to-${o.id}`}
                          name="toStatus"
                          className="min-h-11 rounded-tile border bg-background px-2 text-sm"
                        >
                          {nexts.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                        <button
                          type="submit"
                          className="focus-visible:focus-flat min-h-11 rounded-pill border px-4 text-sm font-medium hover:bg-muted"
                        >
                          {labels.transition}
                        </button>
                      </form>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}

      {lowStock.length > 0 && (
        <section className="rounded-card border p-6">
          <h2 className="text-lg font-semibold">{labels.lowStock}</h2>
          <ul className="mt-4 space-y-2">
            {lowStock.map((v) => (
              <li
                key={v.variantId}
                className="flex items-center justify-between rounded-tile border px-4 py-3"
              >
                <span className="font-medium">
                  {v.productNameEn} · {v.colorName} / {v.size}{" "}
                  <span className="text-caption text-muted-c">{v.sku}</span>
                </span>
                <span className="text-sm text-danger-700">
                  {v.stockQuantity} / {v.lowStockThreshold}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {admins.length > 0 && (
        <section className="rounded-card border p-6">
          <h2 className="text-lg font-semibold">{labels.staff}</h2>
          <ul className="mt-4 space-y-2">
            {admins.map((a) => (
              <li
                key={a.id}
                className="flex items-center justify-between rounded-tile border px-4 py-3"
              >
                <span className="font-medium">
                  {a.name} · {a.email}
                </span>
                <span className="rounded-pill border px-2 py-0.5 text-caption font-semibold">
                  {a.role}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {audits.length > 0 && (
        <section className="rounded-card border p-6">
          <h2 className="text-lg font-semibold">{labels.audit}</h2>
          <ul className="mt-4 space-y-2">
            {audits.map((a) => (
              <li
                key={a.id}
                className="flex items-center justify-between rounded-tile border px-4 py-3 text-sm"
              >
                <span className="font-medium">{a.action}</span>
                <span className="text-caption text-muted-c">
                  {a.entity} · {new Date(a.createdAt).toISOString().slice(0, 16).replace("T", " ")}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
