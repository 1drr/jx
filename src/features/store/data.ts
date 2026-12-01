/**
 * Storefront content data — admin-editable via the settings table, with
 * defaults so a fresh database renders a complete store. Per-request
 * deduped with React cache(); the pages/layout that use it are ISR-cached
 * (revalidate), so this runs at most once per regeneration window.
 */
import { cache } from "react";
import { getDb } from "@/lib/db";
import { kvMemo } from "@/lib/cache/kv-memo";
import { getSettings, paisaSetting } from "@/lib/db/repos/settings";

export interface StoreSettings {
  shopNameBn: string;
  shopNameEn: string;
  announcementEnabled: boolean;
  /** Empty string = fall back to the free-delivery threshold message. */
  announcementTextBn: string;
  announcementTextEn: string;
  /** Hero copy overrides (empty = i18n defaults). */
  heroTitleBn: string;
  heroTitleEn: string;
  heroSubtitleBn: string;
  heroSubtitleEn: string;
  contactPhone: string;
  contactEmail: string;
  whatsappNumber: string;
  facebookUrl: string;
  instagramUrl: string;
  paymentInstructions: string;
  /** Paisa (300000 = ৳3000). */
  freeShippingThresholdPaisa: number | null;
}

const DEFAULTS: StoreSettings = {
  shopNameBn: "জুতা ঘর",
  shopNameEn: "Juta Ghor",
  announcementEnabled: true,
  announcementTextBn: "",
  announcementTextEn: "",
  heroTitleBn: "",
  heroTitleEn: "",
  heroSubtitleBn: "",
  heroSubtitleEn: "",
  contactPhone: "+880 1700-000000",
  contactEmail: "hello@jutaghor.test",
  whatsappNumber: "+880 1700-000000",
  facebookUrl: "https://facebook.com/jutaghor",
  instagramUrl: "https://instagram.com/jutaghor",
  paymentInstructions: "",
  freeShippingThresholdPaisa: 300000,
};

function bool(raw: string | undefined, fallback = true): boolean {
  if (raw === undefined) return fallback;
  return raw === "1" || raw === "true";
}

function str(raw: string | undefined, fallback = ""): string {
  return raw !== undefined && raw.trim() !== "" ? raw : fallback;
}

/** Settings read once per request; memoized in KV for 5 min otherwise. */
export const getStoreSettings = cache(async (): Promise<StoreSettings> => {
  return kvMemo("store-settings", 300, async () => {
    const db = await getDb();
    const raw = await getSettings(db);
    return {
      shopNameBn: str(raw["shop_name_bn"], DEFAULTS.shopNameBn),
      shopNameEn: str(raw["shop_name_en"], DEFAULTS.shopNameEn),
      announcementEnabled: bool(raw["announcement_enabled"]),
      announcementTextBn: str(raw["announcement_text_bn"]),
      announcementTextEn: str(raw["announcement_text_en"]),
      heroTitleBn: str(raw["hero_title_bn"]),
      heroTitleEn: str(raw["hero_title_en"]),
      heroSubtitleBn: str(raw["hero_subtitle_bn"]),
      heroSubtitleEn: str(raw["hero_subtitle_en"]),
      contactPhone: str(raw["contact_phone"], DEFAULTS.contactPhone),
      contactEmail: str(raw["contact_email"], DEFAULTS.contactEmail),
      whatsappNumber: str(raw["whatsapp_number"], DEFAULTS.whatsappNumber),
      facebookUrl: str(raw["facebook_url"], DEFAULTS.facebookUrl),
      instagramUrl: str(raw["instagram_url"], DEFAULTS.instagramUrl),
      paymentInstructions: str(raw["payment_instructions"], DEFAULTS.paymentInstructions),
      freeShippingThresholdPaisa: paisaSetting(raw["free_shipping_threshold"]) ??
        DEFAULTS.freeShippingThresholdPaisa,
    };
  });
});
