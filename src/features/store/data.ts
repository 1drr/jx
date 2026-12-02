/**
 * Storefront content data — admin-editable via the settings table, with
 * defaults so a fresh database renders a complete store. All reads are
 * memoized in KV (5-min TTL) and PURGED on every admin content write
 * (src/lib/cache/revalidate.ts) — that purge is what makes owner edits
 * live within seconds without a rebuild.
 */
import { cache } from "react";
import { getDb, type Db } from "@/lib/db";
import { kvMemo } from "@/lib/cache/kv-memo";
import { getSettings, paisaSetting } from "@/lib/db/repos/settings";
import { listNavItems } from "@/lib/db/repos/content";
import { THEME_DEFAULTS, type ThemeSettings, type ThemeFontId, type ThemeRadiusId } from "@/lib/theme/theme";

export interface StoreSettings {
	shopNameBn: string;
	shopNameEn: string;
	announcementEnabled: boolean;
	/** Empty string = fall back to the free-delivery threshold message. */
	announcementTextBn: string;
	announcementTextEn: string;
	/** Hero copy overrides (empty = section config / i18n defaults). */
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
	/** Footer about paragraph (Bangla/English), admin-editable. */
	footerAboutBn: string;
	footerAboutEn: string;
	/** SEO defaults, admin-editable (per-locale). */
	seoTitleBn: string;
	seoTitleEn: string;
	seoDescriptionBn: string;
	seoDescriptionEn: string;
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
	footerAboutBn:
		"প্রিমিয়াম মানের জুতা — ক্যাশ অন ডেলিভারি, bKash ও Nagad-এ পেমেন্ট, সারাদেশে দ্রুত ডেলিভারি।",
	footerAboutEn:
		"Premium footwear — Cash on Delivery, bKash & Nagad payments, fast nationwide delivery.",
	seoTitleBn: "জুতা ঘর — প্রিমিয়াম জুতার অনলাইন শপ",
	seoTitleEn: "Juta Ghor — Premium footwear online shop",
	seoDescriptionBn:
		"রঙ ও সাইজ ভ্যারিয়েন্টসহ প্রিমিয়াম জুতা, লাইভ স্টক আর ক্যাশ অন ডেলিভারি / bKash / Nagad পেমেন্ট।",
	seoDescriptionEn:
		"Premium footwear with color and size variants, live stock, and Cash on Delivery / bKash / Nagad payments.",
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
			footerAboutBn: str(raw["footer_about_bn"], DEFAULTS.footerAboutBn),
			footerAboutEn: str(raw["footer_about_en"], DEFAULTS.footerAboutEn),
			seoTitleBn: str(raw["seo_title_bn"], DEFAULTS.seoTitleBn),
			seoTitleEn: str(raw["seo_title_en"], DEFAULTS.seoTitleEn),
			seoDescriptionBn: str(raw["seo_description_bn"], DEFAULTS.seoDescriptionBn),
			seoDescriptionEn: str(raw["seo_description_en"], DEFAULTS.seoDescriptionEn),
			freeShippingThresholdPaisa: paisaSetting(raw["free_shipping_threshold"]) ??
				DEFAULTS.freeShippingThresholdPaisa,
		};
	});
});

/**
 * Brand theme tokens — accent color, radius preset, font choice, logo and
 * favicon (all admin-editable with WCAG AA validation in the save action).
 */
export const getTheme = cache(async (): Promise<ThemeSettings> => {
	return kvMemo("theme", 300, async () => {
		const db = await getDb();
		const raw = await getSettings(db);
		const font = str(raw["theme_font"], THEME_DEFAULTS.font) as ThemeFontId;
		const radius = str(raw["theme_radius"], THEME_DEFAULTS.radius) as ThemeRadiusId;
		return {
			accentHex: str(raw["theme_accent_hex"], THEME_DEFAULTS.accentHex),
			radius,
			font,
			logoMediaKey: str(raw["logo_media_key"]) || null,
			faviconMediaKey: str(raw["favicon_media_key"]) || null,
			defaultTheme: raw["default_theme"] === "dark" ? "dark" : "light",
		};
	});
});


/** Active shipping zones for the checkout fee estimate (districts parsed). */
export interface ShippingZoneView {
  name: string;
  districts: string[];
  fee: number;
  freeShippingThreshold: number | null;
  estimatedDays: number;
}

export async function dbListActiveShippingZones(db: Db): Promise<ShippingZoneView[]> {
  const { shippingZones } = await import("@/lib/db/schema");
  const { eq } = await import("drizzle-orm");
  const rows = await db.select().from(shippingZones).where(eq(shippingZones.isActive, true));
  return rows.map((z) => {
    let districts: string[] = [];
    try {
      districts = JSON.parse(z.districts) as string[];
    } catch {
      districts = [];
    }
    return {
      name: z.name,
      districts,
      fee: z.fee,
      freeShippingThreshold: z.freeShippingThreshold,
      estimatedDays: z.estimatedDays,
    };
  });
}

export interface NavLink {
	id: string;
	labelBn: string;
	labelEn: string;
	href: string;
}

/** Header/footer menu entries (Navigation module), visible rows only. */
export const getNavLinks = cache(
	async (location: "header" | "footer"): Promise<NavLink[]> => {
		return kvMemo(`nav:${location}`, 300, async () => {
			const db = await getDb();
			const items = await listNavItems(db, location);
			return items
				.filter((i) => i.isVisible)
				.map((i) => ({ id: i.id, labelBn: i.labelBn, labelEn: i.labelEn, href: i.href }));
		});
	},
);
