"use client";

import { useLocale, useTranslations } from "next-intl";
import { useSyncExternalStore } from "react";
import { Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { MediaImage } from "@/components/media/media-image";
import { Price } from "@/components/ui/price";
import { Link } from "@/i18n/routing";
import { useCart } from "@/features/cart/cart-context";
import { ProductCardSkeleton } from "@/features/catalog/components/product-card";

/** Hydration gate helper — no store, just server-vs-client snapshots. */
const noopSubscribe = () => () => {};

/**
 * Cart page — full cart with live line editing (the drawer is the quick
 * view; this is the review-and-checkout step). Client-rendered from the
 * cart context (localStorage preview persistence; the server re-validates
 * every line at placement).
 */
export default function CartPage() {
  const t = useTranslations("cart");
  const locale = useLocale();
  const { lines, setQuantity, removeLine, count } = useCart();
  // Hydration gate without a setState-in-effect cascade (react-hooks rule):
  // server snapshot renders the skeleton, the client snapshot flips to the
  // live cart right after hydration.
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);

  if (!mounted) {
    return (
      <main className="container-x section-y">
        <h1 className="text-h2 font-bold tracking-tight">{t("title")}</h1>
        <div className="mt-8 grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-4">
            {[0, 1].map((i) => (
              <ProductCardSkeleton key={i} />
            ))}
          </div>
        </div>
      </main>
    );
  }

  const subtotal = lines.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0);

  return (
    <main className="container-x py-6 md:py-10">
      <h1 className="text-h2 font-bold tracking-tight">{t("title")}</h1>
      <p className="mt-1 text-body-sm text-muted-c tnum">
        {count} {t("itemsCount")}
      </p>

      {lines.length === 0 ? (
        <div className="mt-10 flex flex-col items-center rounded-card border border-dashed px-6 py-16 text-center">
          <span className="flex size-14 items-center justify-center rounded-full border border-border bg-surface-muted">
            <ShoppingBag className="size-6 text-muted-c" aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-h4 font-semibold">{t("emptyTitle")}</h2>
          <p className="mt-1 max-w-sm text-body-sm text-muted-c">{t("emptyBody")}</p>
          <Link
            href="/products"
            className="focus-visible:focus-flat mt-6 inline-flex min-h-11 items-center gap-2 rounded-pill bg-accent-600 px-6 font-medium text-primary-foreground outline-offset-2 transition-colors hover:bg-accent-700"
          >
            {t("browse")}
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_20rem]">
          {/* Lines */}
          <ul className="space-y-4">
            {lines.map((line) => (
              <li
                key={line.variantId}
                className="flex gap-4 rounded-card border bg-surface-raised p-4"
              >
                <Link
                  href={`/products/${line.productSlug}`}
                  className="focus-visible:focus-flat-inset block w-20 shrink-0 overflow-hidden rounded-md border bg-surface-muted sm:w-24"
                  aria-hidden="true"
                  tabIndex={-1}
                >
                  <MediaImage
                    src={line.imageKey ? `/api/media/${line.imageKey}` : null}
                    alt=""
                    fit="contain"
                    className="aspect-square w-full"
                  />
                </Link>
                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="text-body-sm font-semibold">
                        <Link
                          href={`/products/${line.productSlug}`}
                          className="focus-visible:focus-flat-inset rounded-sm outline-offset-2 hover:text-accent-700"
                        >
                          <span lang={locale === "bn" ? "bn" : undefined}>{line.nameBn}</span>
                          <span className="sr-only"> {line.nameEn}</span>
                        </Link>
                      </h2>
                      <p className="mt-0.5 text-caption text-muted-c">
                        {line.colorName} · {t("sizeLabel")} {line.size}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeLine(line.variantId)}
                      aria-label={t("remove")}
                      className="focus-visible:focus-flat-inset inline-flex size-9 cursor-pointer items-center justify-center rounded-md text-muted-c outline-offset-2 transition-colors hover:bg-danger-50 hover:text-danger-700"
                    >
                      <Trash2 className="size-4" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="mt-auto flex items-end justify-between gap-3 pt-3">
                    <div className="flex items-center rounded-md border border-border">
                      <button
                        type="button"
                        onClick={() => setQuantity(line.variantId, Math.max(1, line.quantity - 1))}
                        aria-label={t("qtyDecrease")}
                        className="focus-visible:focus-flat-inset inline-flex size-9 cursor-pointer items-center justify-center rounded-l-md outline-offset-2 transition-colors hover:bg-secondary"
                      >
                        <Minus className="size-3.5" aria-hidden="true" />
                      </button>
                      <span className="w-9 text-center text-body-sm font-semibold tnum">
                        {line.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => setQuantity(line.variantId, Math.min(10, line.quantity + 1))}
                        aria-label={t("qtyIncrease")}
                        className="focus-visible:focus-flat-inset inline-flex size-9 cursor-pointer items-center justify-center rounded-r-md outline-offset-2 transition-colors hover:bg-secondary"
                      >
                        <Plus className="size-3.5" aria-hidden="true" />
                      </button>
                    </div>
                    <Price
                      price={line.unitPrice * line.quantity}
                      locale={locale === "en" ? "en" : "bn"}
                      size="sm"
                      className="tnum"
                    />
                  </div>
                </div>
              </li>
            ))}
          </ul>

          {/* Summary */}
          <aside className="lg:sticky lg:top-32 lg:self-start">
            <div className="rounded-card border bg-surface-raised p-5">
              <h2 className="text-h4">{t("summary")}</h2>
              <dl className="mt-4 space-y-2 text-body-sm">
                <div className="flex justify-between">
                  <dt className="text-muted-c">{t("subtotal")}</dt>
                  <dd className="font-semibold tnum">
                    <Price price={subtotal} locale={locale === "en" ? "en" : "bn"} size="sm" />
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-c">{t("delivery")}</dt>
                  <dd className="text-muted-c">{t("deliveryAtCheckout")}</dd>
                </div>
              </dl>
              <Link
                href="/checkout"
                className="focus-visible:focus-flat mt-5 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-md bg-accent-600 px-6 font-semibold text-primary-foreground outline-offset-2 transition-colors hover:bg-accent-700"
              >
                {t("checkout")}
              </Link>
              <Link
                href="/products"
                className="focus-visible:focus-flat mt-3 block text-center text-body-sm font-medium text-accent-700 outline-offset-2 hover:underline"
              >
                {t("continueShopping")}
              </Link>
            </div>
          </aside>
        </div>
      )}
    </main>
  );
}
