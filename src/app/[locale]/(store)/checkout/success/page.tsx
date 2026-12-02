import { getTranslations } from "next-intl/server";
import { CheckCircle2, Package } from "lucide-react";
import { Price } from "@/components/ui/price";
import { Link } from "@/i18n/routing";

/**
 * Order confirmation — plain, flat, complete: order number, total, what
 * happens next (verification call for COD / manual payment confirmation),
 * and the way back into the shop.
 */
export default async function CheckoutSuccessPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const t = await getTranslations("checkout.success");
  const sp = await searchParams;
  const orderNumber = typeof sp.order === "string" ? sp.order : "";
  const total = typeof sp.total === "string" ? Number.parseInt(sp.total, 10) : NaN;

  return (
    <main className="container-x flex min-h-[60dvh] flex-col items-center justify-center py-16 text-center">
      <span className="flex size-16 items-center justify-center rounded-full border border-success-600/40 bg-success-50">
        <CheckCircle2 className="size-8 text-success-700" aria-hidden="true" />
      </span>
      <h1 className="mt-5 text-h2 font-bold tracking-tight">{t("title")}</h1>
      <p className="mt-2 max-w-md text-body text-muted-c">{t("body")}</p>

      <dl className="mt-8 grid w-full max-w-sm gap-2 rounded-card border bg-surface-raised p-5 text-left text-body-sm">
        <div className="flex justify-between gap-4">
          <dt className="text-muted-c">{t("orderNumber")}</dt>
          <dd className="font-bold tnum">{orderNumber || "—"}</dd>
        </div>
        {Number.isFinite(total) && total > 0 && (
          <div className="flex justify-between gap-4">
            <dt className="text-muted-c">{t("total")}</dt>
            <dd className="font-semibold tnum">
              <Price price={total} size="sm" />
            </dd>
          </div>
        )}
        <div className="flex justify-between gap-4">
          <dt className="text-muted-c">{t("status")}</dt>
          <dd className="font-semibold">{t("statusPending")}</dd>
        </div>
      </dl>

      <p className="mt-5 flex max-w-md items-start gap-2 text-caption text-muted-c">
        <Package className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        {t("nextSteps")}
      </p>

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link
          href="/products"
          className="focus-visible:focus-flat inline-flex min-h-11 items-center rounded-pill bg-accent-600 px-6 font-medium text-primary-foreground outline-offset-2 transition-colors hover:bg-accent-700"
        >
          {t("continueShopping")}
        </Link>
        <Link
          href="/"
          className="focus-visible:focus-flat inline-flex min-h-11 items-center rounded-pill border border-border-strong bg-surface-raised px-6 font-medium text-text outline-offset-2 transition-colors hover:border-accent-600 hover:text-accent-700"
        >
          {t("backHome")}
        </Link>
      </div>
    </main>
  );
}
