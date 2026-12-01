import { useLocale, useTranslations } from "next-intl";
import { Truck } from "lucide-react";
import type { StoreSettings } from "./data";
import { formatPaisaBn, formatPaisaEn } from "@/lib/db/money";

/**
 * Announcement bar — admin-editable via settings (announcement_text_*,
 * announcement_enabled). Falls back to the free-delivery threshold message
 * from `free_shipping_threshold` so a fresh install still reads complete.
 * Sits above the sticky header and scrolls away with the page.
 */
export function AnnouncementBar({ settings }: { settings: StoreSettings }) {
  const t = useTranslations("announcement");
  const locale = useLocale();
  if (!settings.announcementEnabled) return null;

  const amount =
    locale === "bn"
      ? formatPaisaBn(settings.freeShippingThresholdPaisa ?? 300000)
      : formatPaisaEn(settings.freeShippingThresholdPaisa ?? 300000);
  const custom =
    locale === "bn" ? settings.announcementTextBn : settings.announcementTextEn;

  return (
    <div className="border-b border-accent-700/30 bg-accent-100 text-text">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-center gap-2 px-4 py-2 text-center text-caption font-medium">
        <Truck className="size-4 shrink-0 text-accent-800" aria-hidden="true" />
        <span lang={locale === "bn" ? "bn" : undefined}>
          {custom || t("freeDelivery", { amount })}
        </span>
      </div>
    </div>
  );
}
