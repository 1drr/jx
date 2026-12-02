"use client";

import { useEffect, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import {
  ArrowLeftRight,
  Banknote,
  Check,
  Loader2,
  Minus,
  Plus,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { Price } from "@/components/ui/price";
import { StockBadge } from "@/components/shoe/stock-badge";
import { cn } from "@/lib/utils";
import { useCart } from "@/features/cart/cart-context";
import { WishlistButton } from "@/features/wishlist/wishlist-button";

interface VariantDto {
  id: string;
  size: string;
  colorName: string;
  colorHex: string;
  unitPrice: number;
  stock: "in" | "low" | "out";
  stockQuantity: number;
}

export interface BuyBoxProduct {
  slug: string;
  nameBn: string;
  nameEn: string;
  brandName: string | null;
  basePrice: number;
  compareAtPrice: number | null;
  imageKey: string | null;
}

/**
 * PDP buy box — color swatches drive the size grid (live variant data,
 * honest stock states), quantity stepper, Add to Cart + Buy Now. Sticky
 * on desktop; the mobile page renders the same box inline above a sticky
 * purchase bar that opens the quick-add sheet.
 */
export function ProductBuyBox({ product }: { product: BuyBoxProduct }) {
  const t = useTranslations("pdp");
  const locale = useLocale();
  const router = useRouter();
  const { addLine } = useCart();

  const [variants, setVariants] = useState<VariantDto[] | null>(null);
  const [colorName, setColorName] = useState<string | null>(null);
  const [size, setSize] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    let alive = true;
    fetch(`/api/products/${encodeURIComponent(product.slug)}/variants`)
      .then((r) => (r.ok ? (r.json() as Promise<{ variants: VariantDto[] }>) : Promise.reject(new Error(String(r.status)))))
      .then((data) => {
        if (!alive) return;
        setVariants(data.variants);
        const firstAvailable = data.variants.find((v) => v.stockQuantity > 0);
        if (firstAvailable) {
          setColorName(firstAvailable.colorName);
          setSize(firstAvailable.size);
        }
      })
      .catch(() => {
        if (alive) setVariants([]);
      });
    return () => {
      alive = false;
    };
  }, [product.slug]);

  const colors = useMemo(() => {
    const seen = new Map<string, string>();
    for (const v of variants ?? []) seen.set(v.colorName, v.colorHex);
    return [...seen.entries()].map(([name, hex]) => ({ name, hex }));
  }, [variants]);

  const sizesForColor = useMemo(() => {
    if (!variants) return [];
    return variants
      .filter((v) => v.colorName === colorName)
      .sort((a, b) => Number(a.size) - Number(b.size) || a.colorName.localeCompare(b.colorName));
  }, [variants, colorName]);

  const selected = useMemo(
    () =>
      variants?.find((v) => v.colorName === colorName && v.size === size) ?? null,
    [variants, colorName, size],
  );

  const addToCart = async (goToCheckout = false) => {
    if (!selected || adding) return;
    setAdding(true);
    addLine(
      {
        variantId: selected.id,
        productSlug: product.slug,
        nameBn: product.nameBn,
        nameEn: product.nameEn,
        colorName: selected.colorName,
        colorHex: selected.colorHex,
        size: selected.size,
        unitPrice: selected.unitPrice,
        imageKey: product.imageKey,
      },
      qty,
    );
    setAdded(true);
    setAdding(false);
    if (goToCheckout) {
      router.push(`/${locale}/checkout`);
      return;
    }
    window.setTimeout(() => setAdded(false), 2500);
  };

  const unitPrice = selected?.unitPrice ?? product.basePrice;

  return (
    <div className="flex flex-col">
      {/* Colors */}
      {colors.length > 0 && (
        <div className="mt-1">
          <p className="text-caption font-semibold uppercase tracking-wide text-muted-c">
            {t("colorLabel")}
            {colorName && <span className="ml-1 font-medium normal-case text-text">{colorName}</span>}
          </p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {colors.map((c) => (
              <li key={c.name}>
                <button
                  type="button"
                  onClick={() => {
                    setColorName(c.name);
                    const firstInStock = variants?.find(
                      (v) => v.colorName === c.name && v.stockQuantity > 0,
                    );
                    setSize(firstInStock?.size ?? null);
                  }}
                  aria-pressed={colorName === c.name}
                  aria-label={c.name}
                  title={c.name}
                  className={cn(
                    "focus-visible:focus-flat inline-flex size-9 cursor-pointer items-center justify-center rounded-full border-2 outline-offset-2 transition-colors",
                    colorName === c.name ? "border-accent-600" : "border-border hover:border-border-strong",
                  )}
                >
                  <span
                    aria-hidden="true"
                    className="size-6 rounded-full border border-border-strong"
                    style={{ backgroundColor: c.hex }}
                  />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Sizes */}
      <div className="mt-5">
        <div className="flex items-center justify-between">
          <p className="text-caption font-semibold uppercase tracking-wide text-muted-c">
            {t("sizeLabel")}
          </p>
          <span className="text-caption text-muted-c">{t("sizeGuideHint")}</span>
        </div>
        <ul className="mt-2 grid grid-cols-5 gap-1.5 sm:grid-cols-7">
          {(variants ? sizesForColor : []).map((v) => (
            <li key={v.id}>
              <button
                type="button"
                disabled={v.stockQuantity <= 0}
                onClick={() => setSize(v.size)}
                aria-pressed={size === v.size}
                className={cn(
                  "flex h-11 w-full flex-col items-center justify-center rounded-md border text-body-sm font-medium outline-offset-2 transition-colors tnum",
                  v.stockQuantity <= 0 &&
                    "cursor-not-allowed border-border bg-surface-muted text-muted-c line-through",
                  v.stockQuantity > 0 &&
                    size === v.size &&
                    "border-accent-600 bg-accent-600 text-primary-foreground hover:bg-accent-700",
                  v.stockQuantity > 0 &&
                    size !== v.size &&
                    "border-border bg-surface-raised text-text hover:border-border-strong",
                )}
              >
                {v.size}
              </button>
            </li>
          ))}
          {variants === null && (
            <li className="col-span-5 flex h-11 items-center gap-2 text-caption text-muted-c sm:col-span-7">
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              {t("loadingSizes")}
            </li>
          )}
        </ul>
        {selected && (
          <p className="mt-2">
            <StockBadge
              level={selected.stock}
              remaining={selected.stockQuantity}
            />
          </p>
        )}
      </div>

      {/* Price + quantity + CTAs */}
      <div className="mt-6 flex flex-wrap items-center gap-4">
        <Price
          price={unitPrice}
          originalPrice={product.compareAtPrice ?? undefined}
          size="lg"
          showPercentOff
          locale={locale === "en" ? "en" : "bn"}
          className="tnum"
        />
        <div className="ml-auto flex items-center rounded-md border border-border">
          <button
            type="button"
            onClick={() => setQty((q) => Math.max(1, q - 1))}
            aria-label={t("qtyDecrease")}
            className="focus-visible:focus-flat-inset inline-flex size-11 cursor-pointer items-center justify-center rounded-l-md outline-offset-2 transition-colors hover:bg-secondary"
          >
            <Minus className="size-4" aria-hidden="true" />
          </button>
          <span aria-live="polite" className="w-10 text-center text-body font-semibold tnum">
            {qty}
          </span>
          <button
            type="button"
            onClick={() => setQty((q) => Math.min(5, q + 1))}
            aria-label={t("qtyIncrease")}
            className="focus-visible:focus-flat-inset inline-flex size-11 cursor-pointer items-center justify-center rounded-r-md outline-offset-2 transition-colors hover:bg-secondary"
          >
            <Plus className="size-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <button
          type="button"
          disabled={!selected || adding}
          onClick={() => addToCart(false)}
          className={cn(
            "focus-visible:focus-flat inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-md border px-6 text-body font-semibold outline-offset-2 transition-colors duration-150",
            !selected || adding
              ? "cursor-not-allowed border-border bg-surface-muted text-muted-c"
              : added
                ? "border-success-600 bg-success-50 text-success-700"
                : "border-accent-600 bg-accent-600 text-primary-foreground hover:bg-accent-700",
          )}
        >
          {added ? (
            <>
              <Check className="size-4" aria-hidden="true" />
              {t("addedToCart")}
            </>
          ) : (
            t("addToCart")
          )}
        </button>
        <button
          type="button"
          disabled={!selected || adding}
          onClick={() => addToCart(true)}
          className={cn(
            "focus-visible:focus-flat inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-md border px-6 text-body font-semibold outline-offset-2 transition-colors duration-150",
            !selected || adding
              ? "cursor-not-allowed border-border bg-surface-muted text-muted-c"
              : "border-accent-800 bg-surface-raised text-accent-800 hover:bg-accent-100",
          )}
        >
          {t("buyNow")}
        </button>
      </div>

      {/* Wishlist row */}
      <div className="mt-2 flex">
        <WishlistButton
          variant="row"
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
      </div>

      {/* Delivery estimate + trust points */}
      <ul className="mt-5 space-y-2.5 border-t pt-5 text-body-sm text-muted-c">
        <li className="flex items-center gap-2.5">
          <Truck className="size-4 shrink-0 text-accent-700" aria-hidden="true" />
          {t("deliveryEstimate")}
        </li>
        <li className="flex items-center gap-2.5">
          <Banknote className="size-4 shrink-0 text-accent-700" aria-hidden="true" />
          {t("trustCod")}
        </li>
        <li className="flex items-center gap-2.5">
          <ArrowLeftRight className="size-4 shrink-0 text-accent-700" aria-hidden="true" />
          {t("trustExchange")}
        </li>
        <li className="flex items-center gap-2.5">
          <ShieldCheck className="size-4 shrink-0 text-accent-700" aria-hidden="true" />
          {t("trustGenuine")}
        </li>
      </ul>
    </div>
  );
}
