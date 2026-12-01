"use client";

import { useLocale, useTranslations } from "next-intl";
import { Ruler } from "lucide-react";
import { MediaImage } from "@/components/media/media-image";
import { Price } from "@/components/ui/price";
import { Skeleton } from "@/components/ui/skeleton";
import { useCart } from "@/features/cart/cart-context";
import { Link } from "@/i18n/routing";
import { cn } from "@/lib/utils";
import type { ProductCard as ProductCardData } from "@/features/home/queries";

/**
 * Storefront product card — flat, 1px border, tonal hover.
 * Desktop: second image swaps in on hover. Mobile: quick "choose size"
 * action opens the bottom-sheet size picker. Color dots, discount badge
 * and struck-through compare price are all data-driven.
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
  const hasDiscount =
    product.compareAtPrice != null && product.compareAtPrice > product.basePrice;
  const discountPct = hasDiscount
    ? Math.round(
        ((product.compareAtPrice! - product.basePrice) / product.compareAtPrice!) * 100,
      )
    : 0;
  const colorDots = (product.colors ?? "")
    .split(",")
    .map((hex) => hex.trim())
    .filter(Boolean);

  return (
    <article
      className={cn(
        "group relative flex flex-col rounded-card border bg-surface-raised transition-colors duration-200 hover:border-border-strong",
        className,
      )}
    >
      <Link
        href={`/products/${product.slug}`}
        className="focus-flat-inset block overflow-hidden rounded-t-[calc(var(--radius-card)-1px)]"
        aria-label={namePrimary}
      >
        <div className="relative aspect-square bg-surface-muted">
          <MediaImage
            src={product.imageKey ? `/api/media/${product.imageKey}` : null}
            alt={product.nameEn}
            priority={priority}
            className="h-full w-full"
            imgClassName="transition-opacity duration-300 group-hover:opacity-0"
          />
          {product.imageKey2 && (
            <MediaImage
              src={`/api/media/${product.imageKey2}`}
              alt=""
              className="absolute inset-0 h-full w-full opacity-0 transition-opacity duration-300 group-hover:opacity-100"
            />
          )}
          {hasDiscount && (
            <span className="absolute left-3 top-3 rounded-pill border border-danger-600/40 bg-danger-50 px-2 py-0.5 text-caption font-semibold text-danger-700">
              −{discountPct}%
            </span>
          )}
        </div>
      </Link>

      <div className="flex flex-1 flex-col gap-1.5 p-4">
        {product.brandName && (
          <p className="text-caption text-muted-c">{product.brandName}</p>
        )}
        <h3 className="text-body-sm font-semibold leading-snug">
          <Link href={`/products/${product.slug}`} className="focus-flat-inset">
            <span lang={locale === "bn" ? "bn" : undefined}>{namePrimary}</span>
            {nameSecondary !== namePrimary && (
              <span className="font-normal text-muted-c"> / {nameSecondary}</span>
            )}
          </Link>
        </h3>

        {colorDots.length > 0 && (
          <ul className="mt-0.5 flex items-center gap-1.5" aria-label={t("colors")}>
            {colorDots.map((hex, i) => (
              <li
                key={`${hex}-${i}`}
                title={hex}
                aria-hidden="true"
                className="size-3.5 rounded-full border border-border-strong"
                style={{ backgroundColor: hex }}
              />
            ))}
          </ul>
        )}

        <div className="mt-auto flex flex-col gap-2 pt-1">
          <Price
            price={product.basePrice}
            originalPrice={hasDiscount ? product.compareAtPrice! : undefined}
            locale={locale === "en" ? "en" : "bn"}
            size="sm"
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
            className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-pill border border-border-strong bg-surface-raised px-4 text-body-sm font-medium text-text transition-colors duration-150 outline-offset-2 hover:border-accent-600 hover:text-accent-700 sm:hidden"
          >
            <Ruler className="size-4" aria-hidden="true" />
            {t("chooseSize")}
          </button>
        </div>
      </div>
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
        <Skeleton className="h-3 w-16" />
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-3.5 w-8" />
        <Skeleton className="h-5 w-24" />
        <Skeleton className="h-11 w-full rounded-pill sm:hidden" />
      </div>
    </div>
  );
}
