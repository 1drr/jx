"use client";

import { useLocale, useTranslations } from "next-intl";
import { ShoppingBag } from "lucide-react";
import { Price } from "@/components/ui/price";
import { useCart } from "@/features/cart/cart-context";

/**
 * Sticky mobile purchase bar — price + Add to cart, sitting above the
 * bottom navigation with safe-area awareness. Opens the quick size sheet
 * (live variant data) so the pick stays honest and light.
 */
export function MobilePurchaseBar({
  slug,
  nameBn,
  nameEn,
  price,
  compareAtPrice,
}: {
  slug: string;
  nameBn: string;
  nameEn: string;
  price: number;
  compareAtPrice: number | null;
}) {
  const t = useTranslations("pdp");
  const locale = useLocale();
  const { openQuickAdd } = useCart();

  return (
    <div className="fixed inset-x-0 bottom-[calc(3.75rem+env(safe-area-inset-bottom))] z-[var(--z-sticky)] border-t bg-background/95 backdrop-blur lg:hidden">
      <div className="container-x flex h-16 items-center gap-3 py-2">
        <Price
          price={price}
          originalPrice={compareAtPrice ?? undefined}
          locale={locale === "en" ? "en" : "bn"}
          size="md"
          className="tnum"
        />
        <button
          type="button"
          onClick={() =>
            openQuickAdd({ slug, nameBn, nameEn, compareAtPrice })
          }
          className="focus-visible:focus-flat ml-auto inline-flex h-11 min-w-40 cursor-pointer items-center justify-center gap-2 rounded-md bg-accent-600 px-5 text-body font-semibold text-primary-foreground outline-offset-2 transition-colors hover:bg-accent-700"
        >
          <ShoppingBag className="size-4" aria-hidden="true" />
          {t("addToCart")}
        </button>
      </div>
    </div>
  );
}
