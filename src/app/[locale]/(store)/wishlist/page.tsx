"use client";

import { useLocale, useTranslations } from "next-intl";
import { Heart, ShoppingBag } from "lucide-react";
import { MediaImage } from "@/components/media/media-image";
import { Price } from "@/components/ui/price";
import { Link } from "@/i18n/routing";
import { useCart } from "@/features/cart/cart-context";
import {
  useWishlist,
  type WishItem,
} from "@/features/wishlist/use-wishlist";
import { ProductCardSkeleton } from "@/features/catalog/components/product-card";

/**
 * Wishlist page — client-rendered from the localStorage snapshot (the
 * lib stores display data with each save). Flat empty state; every line
 * can move straight into the size picker (same flow as the cards).
 */
export default function WishlistPage() {
  const t = useTranslations("wishlist");
  const locale = useLocale();
  const { items, ready, remove } = useWishlist();
  const { openQuickAdd } = useCart();

  if (!ready) {
    return (
      <main className="container-x section-y">
        <h1 className="text-h2 font-bold tracking-tight">{t("title")}</h1>
        <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <ProductCardSkeleton key={i} />
          ))}
        </div>
      </main>
    );
  }

  return (
    <main className="container-x section-y">
      <h1 className="text-h2 font-bold tracking-tight">{t("title")}</h1>
      <p className="mt-1 text-body-sm text-muted-c tnum">
        {items.length} {t("count")}
      </p>

      {items.length === 0 ? (
        <div className="mt-10 flex flex-col items-center rounded-card border border-dashed px-6 py-16 text-center">
          <span className="flex size-14 items-center justify-center rounded-full border border-border bg-surface-muted">
            <Heart className="size-6 text-muted-c" aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-h4 font-semibold">{t("empty")}</h2>
          <p className="mt-1 max-w-sm text-body-sm text-muted-c">{t("emptyHint")}</p>
          <Link
            href="/products"
            className="focus-visible:focus-flat mt-6 inline-flex min-h-11 items-center gap-2 rounded-pill bg-accent-600 px-6 font-medium text-primary-foreground outline-offset-2 transition-colors hover:bg-accent-700"
          >
            <ShoppingBag className="size-4" aria-hidden="true" />
            {t("browse")}
          </Link>
        </div>
      ) : (
        <ul className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {items.map((item: WishItem) => (
            <li
              key={item.slug}
              className="group relative flex flex-col overflow-hidden rounded-card border bg-surface-raised"
            >
              <Link
                href={`/products/${item.slug}`}
                className="focus-visible:focus-flat-inset block overflow-hidden"
                aria-label={locale === "bn" ? item.nameBn : item.nameEn}
              >
                <div className="aspect-square w-full bg-surface-muted p-4">
                  <MediaImage
                    src={item.imageKey ? `/api/media/${item.imageKey}` : null}
                    alt={item.nameEn}
                    fit="contain"
                    className="h-full w-full"
                  />
                </div>
              </Link>
              <div className="flex flex-1 flex-col gap-1.5 p-4">
                <p className="text-caption uppercase tracking-wide text-muted-c">
                  {item.brandName ?? "—"}
                </p>
                <h2 className="text-body-sm font-semibold leading-snug">
                  <Link
                    href={`/products/${item.slug}`}
                    className="focus-visible:focus-flat-inset line-clamp-2 rounded-sm outline-offset-2 hover:text-accent-700"
                  >
                    <span lang={locale === "bn" ? "bn" : undefined}>
                      {locale === "bn" ? item.nameBn : item.nameEn}
                    </span>
                  </Link>
                </h2>
                <Price
                  price={item.basePrice}
                  originalPrice={
                    item.compareAtPrice && item.compareAtPrice > item.basePrice
                      ? item.compareAtPrice
                      : undefined
                  }
                  locale={locale === "en" ? "en" : "bn"}
                  size="sm"
                  className="tnum"
                />
                <div className="mt-auto flex items-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() =>
                      openQuickAdd({
                        slug: item.slug,
                        nameBn: item.nameBn,
                        nameEn: item.nameEn,
                        compareAtPrice: item.compareAtPrice,
                      })
                    }
                    className="focus-visible:focus-flat-inset inline-flex min-h-10 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-md border border-border bg-surface-muted px-3 text-body-sm font-medium text-text outline-offset-2 transition-colors hover:border-accent-600 hover:bg-accent-100 hover:text-accent-800"
                  >
                    <ShoppingBag className="size-4" aria-hidden="true" />
                    {t("add")}
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(item.slug)}
                    aria-label={t("remove")}
                    className="focus-visible:focus-flat-inset inline-flex size-10 cursor-pointer items-center justify-center rounded-md text-muted-c outline-offset-2 transition-colors hover:bg-danger-50 hover:text-danger-700"
                  >
                    <Heart className="size-4 fill-accent-600 text-accent-700" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
