"use client";

import { useTranslations } from "next-intl";
import { ShoppingCart } from "lucide-react";
import { MediaImage } from "@/components/media/media-image";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Price } from "@/components/ui/price";
import { QuantityStepper } from "@/components/ui/quantity-stepper";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useCart } from "./cart-context";

/**
 * Cart drawer — right-side panel on desktop, bottom sheet on mobile
 * (adaptive Sheet). Live line editing; checkout wiring arrives with the
 * cart milestone, so the CTA stays disabled with an honest hint.
 */
export function CartDrawer() {
  const t = useTranslations("cart");
  const { lines, drawerOpen, closeCart, setQuantity, removeLine, subtotalPaisa, count } =
    useCart();

  return (
    <Sheet open={drawerOpen} onOpenChange={(open) => (!open ? closeCart() : null)}>
      <SheetContent side="adaptive" aria-describedby={undefined} className="gap-0">
        <SheetHeader className="border-b px-5 pb-3 pt-4">
          <SheetTitle>
            {t("title")} {count > 0 && <span className="text-muted-c">({count})</span>}
          </SheetTitle>
          <SheetDescription>{t("subtitle")}</SheetDescription>
        </SheetHeader>

        {lines.length === 0 ? (
          <div className="flex flex-1 items-center justify-center px-6 py-10">
            <EmptyState
              icon={ShoppingCart}
              title={t("emptyTitle")}
              description={t("emptyBody")}
            />
          </div>
        ) : (
          <>
            <ul className="flex-1 divide-y overflow-y-auto px-5">
              {lines.map((line) => (
                <li key={line.variantId} className="flex gap-3 py-4">
                  <MediaImage
                    src={line.imageKey ? `/api/media/${line.imageKey}` : null}
                    alt={line.nameEn}
                    className="h-20 w-20 shrink-0 rounded-tile border"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-body-sm font-semibold">
                      <span lang="bn">{line.nameBn}</span>
                      {" / "}
                      {line.nameEn}
                    </p>
                    <p className="mt-0.5 flex items-center gap-2 text-caption text-muted-c">
                      <span
                        aria-hidden="true"
                        className="size-3 rounded-full border border-border-strong"
                        style={{ backgroundColor: line.colorHex }}
                      />
                      {line.colorName} · UK {line.size}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                      <QuantityStepper
                        value={line.quantity}
                        onChange={(q) => setQuantity(line.variantId, q)}
                        label={`${line.nameEn} ${line.colorName} UK ${line.size}`}
                        size="sm"
                      />
                      <Price price={line.unitPrice * line.quantity} size="sm" />
                    </div>
                    <button
                      type="button"
                      onClick={() => removeLine(line.variantId)}
                      className="mt-1 cursor-pointer rounded-pill px-1 text-caption text-muted-c outline-offset-2 transition-colors hover:text-destructive"
                    >
                      {t("remove")}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
            <div className="border-t px-5 pb-[max(env(safe-area-inset-bottom),1rem)] pt-4">
              <div className="flex items-center justify-between text-body font-semibold">
                <span>{t("subtotal")}</span>
                <Price price={subtotalPaisa} size="md" />
              </div>
              <Button size="lg" block className="mt-4" disabled>
                {t("checkout")}
              </Button>
              <p className="mt-2 text-center text-caption text-muted-c">{t("checkoutHint")}</p>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
