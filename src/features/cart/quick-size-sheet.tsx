"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { useCart } from "./cart-context";

interface VariantDto {
  id: string;
  size: string;
  colorName: string;
  colorHex: string;
  unitPrice: number;
  stock: "in" | "low" | "out";
  stockQuantity: number;
}

/**
 * Mobile "choose size" quick action: bottom sheet listing the product's
 * in-stock variants grouped by size (color dots per size group). Adding a
 * line goes through the cart context; variant data is fetched live so the
 * stock states shown are real.
 */
export function QuickSizeSheet() {
  const t = useTranslations("cart");
  const { quickAdd, closeQuickAdd, addLine } = useCart();
  const [variants, setVariants] = useState<VariantDto[] | null>(null);
  const [selected, setSelected] = useState<VariantDto | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!quickAdd) {
      // Sheet closed — clear stale variant state.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setVariants(null);
      setSelected(null);
      return;
    }
    let alive = true;
    setLoading(true);
    fetch(`/api/products/${encodeURIComponent(quickAdd.slug)}/variants`)
      .then((r) => (r.ok ? (r.json() as Promise<{ variants: VariantDto[] }>) : Promise.reject(new Error(String(r.status)))))
      .then((data) => {
        if (!alive) return;
        setVariants(data.variants);
      })
      .catch(() => {
        if (alive) setVariants([]);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [quickAdd]);

  // Group by size — one button per (size, color) pair keeps colors honest.
  const sizeRows = variants
    ? [...variants]
        .sort((a, b) => Number(a.size) - Number(b.size) || a.colorName.localeCompare(b.colorName))
        .map((v) => ({ variant: v }))
    : null;

  return (
    <Sheet open={quickAdd !== null} onOpenChange={(open) => (!open ? closeQuickAdd() : null)}>
      <SheetContent side="bottom" aria-describedby={undefined}>
        <SheetHeader className="pb-0">
          <SheetTitle>
            {quickAdd && (
              <>
                <span lang="bn">{quickAdd.nameBn}</span>
                <span className="text-muted-c"> / {quickAdd.nameEn}</span>
              </>
            )}
          </SheetTitle>
        </SheetHeader>

        <div className="px-6 pb-[max(env(safe-area-inset-bottom),1.5rem)]">
          <p className="text-caption text-muted-c">{t("chooseSize")}</p>
          {loading ? (
            <div className="mt-6 flex items-center justify-center gap-2 py-6 text-muted-c">
              <Loader2 className="size-5 animate-spin" aria-hidden="true" />
              <span className="text-body-sm">{t("loading")}</span>
            </div>
          ) : !sizeRows || sizeRows.length === 0 ? (
            <p className="mt-6 py-6 text-center text-body-sm text-muted-c">{t("noVariants")}</p>
          ) : (
            <div className="mt-3 grid max-h-[40dvh] grid-cols-4 gap-2 overflow-y-auto pb-2 sm:grid-cols-6">
              {sizeRows.map(({ variant }) => (
                <button
                  key={variant.id}
                  type="button"
                  disabled={variant.stock === "out"}
                  onClick={() => setSelected(variant)}
                  aria-pressed={selected?.id === variant.id}
                  className={cn(
                    "flex cursor-pointer flex-col items-center gap-1 rounded-tile border px-2 py-2 transition-colors duration-150 outline-offset-2 disabled:pointer-events-none disabled:opacity-40",
                    selected?.id === variant.id
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-surface-raised hover:border-border-strong hover:bg-secondary",
                  )}
                >
                  <span className="text-body-sm font-semibold">UK {variant.size}</span>
                  <span
                    aria-hidden="true"
                    className="size-3 rounded-full border border-border-strong"
                    style={{ backgroundColor: variant.colorHex }}
                  />
                </button>
              ))}
            </div>
          )}

          <Button
            size="lg"
            block
            className="mt-4"
            disabled={!selected}
            onClick={() =>
              selected &&
              quickAdd &&
              addLine({
                variantId: selected.id,
                productSlug: quickAdd.slug,
                nameBn: quickAdd.nameBn,
                nameEn: quickAdd.nameEn,
                colorName: selected.colorName,
                colorHex: selected.colorHex,
                size: selected.size,
                unitPrice: selected.unitPrice,
                imageKey: null,
              })
            }
          >
            {t("addToCart")}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
