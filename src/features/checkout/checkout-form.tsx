"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { Banknote, Loader2, Lock, Smartphone, Wallet } from "lucide-react";
import { Price } from "@/components/ui/price";
import { MediaImage } from "@/components/media/media-image";
import { useRouter as useI18nRouter } from "@/i18n/routing";
import { cn } from "@/lib/utils";
import { useCart } from "@/features/cart/cart-context";
import { placeOrderAction } from "@/lib/orders/order-actions";

interface ZoneView {
  name: string;
  districts: string[];
  fee: number;
  freeShippingThreshold: number | null;
  estimatedDays: number;
}

type PaymentMethod = "cod" | "bkash" | "nagad";

const DIVISIONS = [
  "Dhaka", "Chattogram", "Khulna", "Rajshahi", "Sylhet", "Barishal", "Rangpur", "Mymensingh",
];

/** Hydration gate helper — no store, just server-vs-client snapshots. */
const noopSubscribe = () => () => {};

/**
 * Checkout form — contact + shipping + payment (COD, or manual bKash/Nagad
 * transfer with sender number + transaction id) and an order summary with a
 * zone-based fee estimate. Placement goes through the server action wrapping
 * the catalog order repo; the cart clears only on success.
 */
export function CheckoutForm({ zones }: { zones: ZoneView[] }) {
  const t = useTranslations("checkout");
  const tc = useTranslations("cart");
  const locale = useLocale();
  const i18nRouter = useI18nRouter();
  const router = useRouter();
  const { lines, clearCart } = useCart();
  // Hydration gate without a setState-in-effect cascade (react-hooks rule).
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);

  const [form, setForm] = useState({
    name: "",
    phone: "",
    email: "",
    division: "Dhaka",
    district: "Dhaka",
    area: "",
    addressLine: "",
    postcode: "",
    note: "",
    couponCode: "",
  });
  const [payment, setPayment] = useState<PaymentMethod>("cod");
  const [senderNumber, setSenderNumber] = useState("");
  const [txnId, setTxnId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const districts = useMemo(() => {
    const all = new Set<string>();
    for (const z of zones) for (const d of z.districts) all.add(d);
    return [...all].sort((a, b) => a.localeCompare(b));
  }, [zones]);

  const zoneForDistrict = useMemo(
    () => zones.find((z) => z.districts.includes(form.district)) ?? null,
    [zones, form.district],
  );

  const subtotal = lines.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0);
  const discount = 0; // coupon entry is validated server-side at placement
  const feeEstimate =
    zoneForDistrict == null
      ? null
      : zoneForDistrict.freeShippingThreshold != null &&
          subtotal - discount >= zoneForDistrict.freeShippingThreshold
        ? 0
        : zoneForDistrict.fee;
  const estimatedTotal = subtotal - discount + (feeEstimate ?? 0);

  const set = (key: keyof typeof form) => (value: string) =>
    setForm((f) => ({ ...f, [key]: value }));

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting || lines.length === 0) return;
    setError(null);
    setSubmitting(true);
    try {
      const result = await placeOrderAction({
        contact: { name: form.name, phone: form.phone, email: form.email },
        shipping: {
          recipient: form.name,
          phone: form.phone,
          division: form.division,
          district: form.district,
          area: form.area,
          addressLine: form.addressLine,
          postcode: form.postcode || undefined,
        },
        paymentMethod: payment,
        paymentSenderNumber: senderNumber || undefined,
        paymentTransactionId: txnId || undefined,
        couponCode: form.couponCode || undefined,
        note: form.note || undefined,
        items: lines.map((l) => ({ variantId: l.variantId, quantity: l.quantity })),
      });
      if (!result.ok) {
        const code = result.code;
        const message =
          code === "VALIDATION"
            ? `${t("errorValidation")}${"message" in result ? `: ${result.message}` : ""}`
            : code === "OUT_OF_STOCK"
              ? t("errorOutOfStock")
              : code === "NO_SHIPPING_ZONE"
                ? t("errorShippingZone")
                : code === "COUPON_INVALID"
                  ? t("errorCoupon")
                  : code === "EMPTY_ORDER"
                    ? t("errorEmpty")
                    : t("errorServer");
        setError(message);
        return;
      }
      clearCart();
      router.refresh();
      i18nRouter.push(
        `/checkout/success?order=${encodeURIComponent(result.orderNumber)}&total=${result.grandTotal}`,
      );
    } catch {
      setError(t("errorServer"));
    } finally {
      setSubmitting(false);
    }
  };

  if (mounted && lines.length === 0) {
    return (
      <div className="mt-10 rounded-card border border-dashed px-6 py-14 text-center">
        <p className="text-body text-muted-c">{tc("emptyBody")}</p>
        <button
          type="button"
          onClick={() => i18nRouter.push("/products")}
          className="focus-visible:focus-flat mt-5 inline-flex min-h-11 cursor-pointer items-center rounded-pill bg-accent-600 px-6 font-medium text-primary-foreground outline-offset-2 transition-colors hover:bg-accent-700"
        >
          {tc("browse")}
        </button>
      </div>
    );
  }

  const inputClass =
    "h-11 w-full rounded-md border border-border bg-surface-raised px-3 text-body text-text outline-none transition-colors placeholder:text-muted-c focus:border-accent-600";

  return (
    <form onSubmit={submit} className="mt-6 grid gap-8 lg:grid-cols-[1fr_20rem]">
      {/* Details */}
      <div className="space-y-6">
        <section className="rounded-card border bg-surface-raised p-5">
          <h2 className="text-h4">{t("sectionContact")}</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1">
              <span className="text-caption font-semibold text-muted-c">{t("fullName")}</span>
              <input required value={form.name} onChange={(e) => set("name")(e.target.value)} className={inputClass} autoComplete="name" />
            </label>
            <label className="grid gap-1">
              <span className="text-caption font-semibold text-muted-c">{t("phone")}</span>
              <input
                required
                inputMode="tel"
                pattern="01[3-9][0-9]{8}"
                title="01XXXXXXXXX"
                value={form.phone}
                onChange={(e) => set("phone")(e.target.value)}
                className={cn(inputClass, "tnum")}
                autoComplete="tel"
              />
            </label>
            <label className="grid gap-1 sm:col-span-2">
              <span className="text-caption font-semibold text-muted-c">
                {t("email")} <span className="font-normal">({t("optional")})</span>
              </span>
              <input type="email" value={form.email} onChange={(e) => set("email")(e.target.value)} className={inputClass} autoComplete="email" />
            </label>
          </div>
        </section>

        <section className="rounded-card border bg-surface-raised p-5">
          <h2 className="text-h4">{t("sectionShipping")}</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1">
              <span className="text-caption font-semibold text-muted-c">{t("division")}</span>
              <select value={form.division} onChange={(e) => set("division")(e.target.value)} className={inputClass}>
                {DIVISIONS.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </label>
            <label className="grid gap-1">
              <span className="text-caption font-semibold text-muted-c">{t("district")}</span>
              <select
                value={form.district}
                onChange={(e) => set("district")(e.target.value)}
                className={inputClass}
              >
                {districts.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </label>
            <label className="grid gap-1">
              <span className="text-caption font-semibold text-muted-c">{t("area")}</span>
              <input required value={form.area} onChange={(e) => set("area")(e.target.value)} className={inputClass} />
            </label>
            <label className="grid gap-1">
              <span className="text-caption font-semibold text-muted-c">
                {t("postcode")} <span className="font-normal">({t("optional")})</span>
              </span>
              <input inputMode="numeric" value={form.postcode} onChange={(e) => set("postcode")(e.target.value)} className={cn(inputClass, "tnum")} />
            </label>
            <label className="grid gap-1 sm:col-span-2">
              <span className="text-caption font-semibold text-muted-c">{t("address")}</span>
              <input required value={form.addressLine} onChange={(e) => set("addressLine")(e.target.value)} className={inputClass} autoComplete="street-address" />
            </label>
          </div>
          {zoneForDistrict && (
            <p className="mt-3 text-caption text-muted-c">
              {t("zoneEstimate", {
                zone: zoneForDistrict.name,
                days: locale === "bn" ? "" : zoneForDistrict.estimatedDays,
                fee: locale === "en" ? `৳${(zoneForDistrict.fee / 100).toFixed(0)}` : `৳${zoneForDistrict.fee / 100}`,
              })}
            </p>
          )}
        </section>

        <section className="rounded-card border bg-surface-raised p-5">
          <h2 className="text-h4">{t("sectionPayment")}</h2>
          <div className="mt-4 space-y-2.5">
            {(
              [
                ["cod", t("payCod"), t("payCodHint"), Banknote],
                ["bkash", t("payBkash"), t("payManualHint"), Smartphone],
                ["nagad", t("payNagad"), t("payManualHint"), Wallet],
              ] as const
            ).map(([value, label, hint, Icon]) => (
              <label
                key={value}
                className={cn(
                  "focus-within:border-accent-600 flex cursor-pointer items-center gap-3 rounded-md border px-4 py-3 transition-colors",
                  payment === value ? "border-accent-600 bg-accent-100" : "border-border bg-surface-raised hover:border-border-strong",
                )}
              >
                <input
                  type="radio"
                  name="payment"
                  value={value}
                  checked={payment === value}
                  onChange={() => setPayment(value)}
                  className="accent-accent-600"
                />
                <Icon className="size-5 text-accent-700" aria-hidden="true" />
                <span>
                  <span className="block text-body-sm font-semibold">{label}</span>
                  <span className="block text-caption text-muted-c">{hint}</span>
                </span>
              </label>
            ))}
            {payment !== "cod" && (
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="grid gap-1">
                  <span className="text-caption font-semibold text-muted-c">{t("senderNumber")}</span>
                  <input
                    inputMode="tel"
                    value={senderNumber}
                    onChange={(e) => setSenderNumber(e.target.value)}
                    className={cn(inputClass, "tnum")}
                    placeholder="01XXXXXXXXX"
                  />
                </label>
                <label className="grid gap-1">
                  <span className="text-caption font-semibold text-muted-c">{t("txnId")}</span>
                  <input value={txnId} onChange={(e) => setTxnId(e.target.value)} className={inputClass} />
                </label>
                <p className="text-caption text-muted-c sm:col-span-2">{t("manualNote")}</p>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Summary */}
      <aside className="lg:sticky lg:top-32 lg:self-start">
        <div className="rounded-card border bg-surface-raised p-5">
          <h2 className="text-h4">{t("summary")}</h2>
          <ul className="mt-4 space-y-3">
            {lines.map((l) => (
              <li key={l.variantId} className="flex items-center gap-3">
                <span className="w-10 shrink-0 overflow-hidden rounded-md border bg-surface-muted">
                  <MediaImage
                    src={l.imageKey ? `/api/media/${l.imageKey}` : null}
                    alt=""
                    fit="contain"
                    className="aspect-square w-full"
                  />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-body-sm font-medium">
                    <span lang={locale === "bn" ? "bn" : undefined}>{l.nameBn}</span>
                  </span>
                  <span className="block text-caption text-muted-c tnum">
                    {l.colorName} · {l.size} × {l.quantity}
                  </span>
                </span>
                <span className="text-body-sm font-semibold tnum">
                  <Price price={l.unitPrice * l.quantity} locale={locale === "en" ? "en" : "bn"} size="sm" />
                </span>
              </li>
            ))}
          </ul>
          <dl className="mt-4 space-y-2 border-t pt-4 text-body-sm">
            <div className="flex justify-between">
              <dt className="text-muted-c">{tc("subtotal")}</dt>
              <dd className="tnum">
                <Price price={subtotal - discount} locale={locale === "en" ? "en" : "bn"} size="sm" />
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-c">{tc("delivery")}</dt>
              <dd className="tnum text-muted-c">
                {feeEstimate == null ? t("feeUnknown") : feeEstimate === 0 ? t("feeFree") : <Price price={feeEstimate} locale={locale === "en" ? "en" : "bn"} size="sm" />}
              </dd>
            </div>
            <div className="flex justify-between border-t pt-3 text-h4">
              <dt>{t("total")}</dt>
              <dd className="tnum">
                <Price price={estimatedTotal} locale={locale === "en" ? "en" : "bn"} size="md" />
              </dd>
            </div>
          </dl>

          {error && (
            <p role="alert" className="mt-4 rounded-md border border-danger-600/40 bg-danger-50 px-3 py-2 text-body-sm text-danger-700">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting || lines.length === 0}
            className={cn(
              "focus-visible:focus-flat mt-5 inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-md px-6 font-semibold outline-offset-2 transition-colors",
              submitting || lines.length === 0
                ? "cursor-not-allowed bg-surface-muted text-muted-c"
                : "bg-accent-600 text-primary-foreground hover:bg-accent-700",
            )}
          >
            {submitting ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                {t("placing")}
              </>
            ) : (
              <>
                <Lock className="size-4" aria-hidden="true" />
                {t("placeOrder")}
              </>
            )}
          </button>
          <p className="mt-3 text-center text-caption text-muted-c">{t("termsNote")}</p>
        </div>
      </aside>
    </form>
  );
}
