"use client";

import { useLocale, useTranslations } from "next-intl";
import { Plus, Ruler } from "lucide-react";
import { MediaImage } from "@/components/media/media-image";
import { Price } from "@/components/ui/price";
import { Skeleton } from "@/components/ui/skeleton";
import { useCart } from "@/features/cart/cart-context";
import { WishlistButton } from "@/features/wishlist/wishlist-button";
import { Link } from "@/i18n/routing";
import { cn } from "@/lib/utils";
import type { ProductCard as ProductCardData } from "@/features/home/queries";

const DOT_LIMIT = 4;
const NEW_WINDOW_MS = 1000 * 60 * 60 * 24 * 30; // 30 days
/** Import-time clock (not render-time) for the "new arrivals" badge. */
const NOW_MS = Date.now();

/**
 * Storefront product card — the most visible component, retail-grade:
 * tonal #f5f5f5-style image area (1:1, object-contain, centered), hover
 * swap to the second image on desktop, New/Sale badges top-left, wishlist
 * heart top-right, color dots with "+N", two-line name clamp, category
 * label, bold price with struck compare price and an unobtrusive mobile
 * quick-add. Fixed structure keeps every grid row at identical heights
 * with zero layout shift while images load.
 */
export function ProductCard({
  product,
  priority = false,
  className,
}: {
  product: ProductCardData;
  /** Above-the-fold images get eager loading (home hero-adjacent grid). */
  priority?: boolean;
  className?: string;
}) {
  const locale = useLocale();
  const t = useTranslations("productCard");
  const { openQuickAdd } = useCart();

  const namePrimary = locale === "bn" ? product.nameBn : product.nameEn;
  const nameSecondary = locale === "bn" ? product.nameEn : product.nameBn;
  const categoryLabel =
    product.categoryNameBn && product.categoryNameEn
      ? locale === "bn"
        ? product.categoryNameBn
        : product.categoryNameEn
      : null;
  const hasDiscount =
    product.compareAtPrice != null && product.compareAtPrice > product.basePrice;
  const discountPct = hasDiscount
    ? Math.round(
        ((product.compareAtPrice! - product.basePrice) / product.compareAtPrice!) * 100,
      )
    : 0;
  // One clock read per module load — Date.now() during render is impure
  // (react-hooks/purity) and "new" is approximate by design anyway.
  const isNew =
    NOW_MS - new Date(product.createdAt).getTime() < NEW_WINDOW_MS;
  const colorDots = (product.colors ?? "")
    .split(",")
    .map((hex) => hex.trim())
    .filter(Boolean);
  const extraColors = Math.max(0, colorDots.length - DOT_LIMIT);

  return (
    <article
      className={cn(
        "group relative flex h-full flex-col overflow-hidden rounded-card border bg-surface-raised transition-colors duration-200 hover:border-border-strong",
        className,
      )}
    >
      <Link
        href={`/products/${product.slug}`}
        className="focus-visible:focus-flat-inset relative block overflow-hidden rounded-t-[calc(var(--radius-card)-1px)]"
        aria-label={namePrimary}
      >
        <div className="relative aspect-square w-full bg-surface-muted p-4">
          <MediaImage
            src={product.imageKey ? `/api/media/${product.imageKey}` : null}
            alt={product.nameEn}
            priority={priority}
            fit="contain"
            className="h-full w-full"
            imgClassName="transition-transform duration-300 group-hover:scale-[1.04]"
          />
          {product.imageKey2 && (
            <MediaImage
              src={`/api/media/${product.imageKey2}`}
              alt=""
              fit="contain"
              className="absolute inset-0 h-full w-full p-4 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
            />
          )}
        </div>
        {/* Badges — top-left stack (New above Sale) */}
        <div className="absolute left-3 top-3 flex flex-col items-start gap-1.5">
          {isNew && (
            <span className="rounded-pill border border-accent-700/40 bg-accent-100 px-2 py-0.5 text-caption font-semibold uppercase tracking-wide text-accent-800">
              {t("new")}
            </span>
          )}
          {hasDiscount && (
            <span className="rounded-pill border border-danger-600/40 bg-danger-50 px-2 py-0.5 text-caption font-semibold text-danger-700">
              −{discountPct}%
            </span>
          )}
        </div>
        <WishlistButton
          item={{
            slug: product.slug,
            nameBn: product.nameBn,
            nameEn: product.nameEn,
            brandName: product.brandName,
            basePrice: product.basePrice,
            compareAtPrice: product.compareAtPrice,
            imageKey: product.imageKey,
          }}
        />
      </Link>

      <div className="flex flex-1 flex-col gap-1.5 p-4 pt-3.5">
        <p className="text-caption uppercase tracking-wide text-muted-c">
          {product.brandName ?? "—"}
          {categoryLabel ? ` · ${categoryLabel}` : ""}
        </p>
        <h3 className="text-body-sm font-semibold leading-snug">
          <Link
            href={`/products/${product.slug}`}
            className="focus-visible:focus-flat-inset line-clamp-2 rounded-sm outline-offset-2 transition-colors hover:text-accent-700"
          >
            <span lang={locale === "bn" ? "bn" : undefined}>{namePrimary}</span>
          </Link>
          {nameSecondary !== namePrimary && (
            <span
              lang={locale === "bn" ? undefined : "bn"}
              className="line-clamp-1 block font-normal text-muted-c"
            >
              {nameSecondary}
            </span>
          )}
        </h3>

        {colorDots.length > 0 && (
          <ul className="mt-0.5 flex items-center gap-1.5" aria-label={t("colors")}>
            {colorDots.slice(0, DOT_LIMIT).map((hex, i) => (
              <li
                key={`${hex}-${i}`}
                title={hex}
                aria-hidden="true"
                className="size-3.5 rounded-full border border-border-strong"
                style={{ backgroundColor: hex }}
              />
            ))}
            {extraColors > 0 && (
              <li className="text-caption font-medium text-muted-c" aria-label={`+${extraColors}`}>
                +{extraColors}
              </li>
            )}
          </ul>
        )}

        <div className="mt-auto flex flex-col gap-2 pt-2">
          <Price
            price={product.basePrice}
            originalPrice={hasDiscount ? product.compareAtPrice! : undefined}
            locale={locale === "en" ? "en" : "bn"}
            size="sm"
            className="tnum"
          />
          <button
            type="button"
            onClick={() =>
              openQuickAdd({
                slug: product.slug,
                nameBn: product.nameBn,
                nameEn: product.nameEn,
                compareAtPrice: product.compareAtPrice,
              })
            }
            className="inline-flex min-h-10 w-full cursor-pointer items-center justify-center gap-1.5 rounded-md border border-border bg-surface-muted px-4 text-body-sm font-medium text-text transition-colors duration-150 outline-offset-2 hover:border-accent-600 hover:bg-accent-100 hover:text-accent-800 sm:hidden"
          >
            <Ruler className="size-4" aria-hidden="true" />
            {t("chooseSize")}
          </button>
        </div>
      </div>
      {/* Desktop hover quick-add — appears on hover, never clutters the grid. */}
      <button
        type="button"
        onClick={() =>
          openQuickAdd({
            slug: product.slug,
            nameBn: product.nameBn,
            nameEn: product.nameEn,
            compareAtPrice: product.compareAtPrice,
          })
        }
        tabIndex={-1}
        aria-hidden="true"
        className="absolute bottom-24 right-3 hidden size-9 translate-y-1 cursor-pointer items-center justify-center rounded-full border border-border bg-surface-raised text-text opacity-0 transition-all duration-200 outline-offset-2 hover:border-accent-600 hover:text-accent-700 group-hover:translate-y-0 group-hover:opacity-100 sm:flex"
      >
        <Plus className="size-4" aria-hidden="true" />
      </button>
    </article>
  );
}

export function ProductCardSkeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "flex flex-col rounded-card border bg-surface-raised p-0",
        className,
      )}
    >
      <Skeleton className="aspect-square w-full rounded-b-none rounded-t-[calc(var(--radius-card)-1px)]" />
      <div className="flex flex-col gap-2 p-4">
        <Skeleton className="h-3 w-20" />
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-3.5 w-10" />
        <Skeleton className="h-5 w-24" />
      </div>
    </div>
  );
}
