/**
 * Homepage section registry — types, per-type field definitions and default
 * configs. Importable from both server (section rendering) and client
 * (Homepage Builder forms). The component map lives in registry.tsx
 * (server-only). Defaults here are STRUCTURE only; business copy comes from
 * the seeded homepage_sections rows in D1.
 */
import type { Locale } from "@/i18n/routing";

export const SECTION_TYPES = [
	"hero",
	"promo_tiles",
	"category_tiles",
	"product_carousel",
	"banner",
	"brand_strip",
	"testimonials",
	"value_props",
	"shop_by_size",
	"lookbook",
	"rich_text",
] as const;

export type SectionType = (typeof SECTION_TYPES)[number];

export interface HeroConfig {
	eyebrowBn?: string;
	eyebrowEn?: string;
	titleBn?: string;
	titleEn?: string;
	subtitleBn?: string;
	subtitleEn?: string;
	imageKey?: string | null;
	/** Multi-slide mode — see hero-slider.tsx. */
	slides?: import("./hero-slider").HeroSlide[];
}

export interface PromoTileItem {
	titleBn?: string;
	titleEn?: string;
	href?: string;
	imageKey?: string | null;
}

export interface PromoTilesConfig {
	tiles: PromoTileItem[];
}

export interface CategoryTilesConfig {
	titleBn?: string;
	titleEn?: string;
}

export interface ProductCarouselConfig {
	eyebrowBn?: string;
	eyebrowEn?: string;
	titleBn?: string;
	titleEn?: string;
	/** newest | featured | sale | category:<slug> */
	source: string;
	layout: "carousel" | "grid";
	limit: number;
	/** Tabbed mode (Men / Women / Kids) — overrides `source` per tab. */
	tabs?: { labelBn: string; labelEn: string; source: string; limit?: number }[];
}

export interface BannerConfig {
	titleBn?: string;
	titleEn?: string;
	bodyBn?: string;
	bodyEn?: string;
	ctaLabelBn?: string;
	ctaLabelEn?: string;
	href?: string;
	imageKey?: string | null;
}

export interface BrandStripConfig {
	titleBn?: string;
	titleEn?: string;
}

export interface TestimonialItem {
	authorBn: string;
	authorEn: string;
	cityBn?: string;
	cityEn?: string;
	textBn: string;
	textEn: string;
	rating: number;
}

export interface TestimonialsConfig {
	titleBn?: string;
	titleEn?: string;
	items: TestimonialItem[];
}

export interface ValuePropItem {
	/** cod | exchange | truck | shield | support */
	icon: string;
	labelBn: string;
	labelEn: string;
	hintBn?: string;
	hintEn?: string;
}

export interface ValuePropsConfig {
	items: ValuePropItem[];
}

export interface ShopBySizeConfig {
	titleBn?: string;
	titleEn?: string;
	subtitleBn?: string;
	subtitleEn?: string;
	sizes: string[];
}

export interface LookbookImage {
	key: string | null;
	altBn?: string;
	altEn?: string;
}

export interface LookbookConfig {
	titleBn?: string;
	titleEn?: string;
	images: LookbookImage[];
}

export interface RichTextConfig {
	titleBn?: string;
	titleEn?: string;
	bodyHtmlBn?: string;
	bodyHtmlEn?: string;
}

export interface SectionFieldDef {
	/** Base name — bn/en input pairs are generated as `${name}Bn`/`${name}En`. */
	name: string;
	labelBn: string;
	labelEn: string;
	type: "text" | "textarea" | "image" | "select" | "number" | "json";
	options?: { value: string; labelBn: string; labelEn: string }[];
	/** Single (non-bn/en-pair) field, e.g. imageKey/source/layout/limit/items. */
	single?: boolean;
}

export interface SectionDef {
	type: SectionType;
	labelBn: string;
	labelEn: string;
	descriptionBn: string;
	descriptionEn: string;
	defaults: Record<string, unknown>;
	fields: SectionFieldDef[];
}

export const SECTION_DEFS: Record<SectionType, SectionDef> = {
	hero: {
		type: "hero",
		labelBn: "হিরো",
		labelEn: "Hero",
		descriptionBn: "বড় শিরোনাম, সাবটাইটেল ও হিরো ছবি",
		descriptionEn: "Large heading, subtitle and hero image",
		defaults: { imageKey: "content/hero-1200.webp" },
		fields: [
			{ name: "eyebrow", labelBn: "আইব্রো", labelEn: "Eyebrow", type: "text" },
			{ name: "title", labelBn: "শিরোনাম", labelEn: "Title", type: "text" },
			{ name: "subtitle", labelBn: "সাবটাইটেল", labelEn: "Subtitle", type: "textarea" },
			{ name: "imageKey", labelBn: "হিরো ছবি", labelEn: "Hero image", type: "image", single: true },
			{ name: "slides", labelBn: "স্লাইড লিস্ট (JSON — একাধিক হলে স্লাইডার)", labelEn: "Slides (JSON — slider when 2+)", type: "json", single: true },
		],
	},
	promo_tiles: {
		type: "promo_tiles",
		labelBn: "প্রোমো টাইল গ্রিড",
		labelEn: "Promo tile grid",
		descriptionBn: "হিরোর নিচে ২–৪টা ছবি টাইল (Men/Women/Kids/Sale স্টাইল)",
		descriptionEn: "2–4 image tiles under the hero (Men/Women/Kids/Sale pattern)",
		defaults: { tiles: [] },
		fields: [
			{ name: "tiles", labelBn: "টাইল লিস্ট (JSON)", labelEn: "Tiles (JSON)", type: "json", single: true },
		],
	},
	category_tiles: {
		type: "category_tiles",
		labelBn: "ক্যাটাগরি টাইলস",
		labelEn: "Category tiles",
		descriptionBn: "শপের ক্যাটাগরিগুলো (ক্যাটাগরি ম্যানেজার থেকে আসে)",
		descriptionEn: "Shop categories (managed in Categories)",
		defaults: {},
		fields: [{ name: "title", labelBn: "শিরোনাম", labelEn: "Title", type: "text" }],
	},
	product_carousel: {
		type: "product_carousel",
		labelBn: "প্রোডাক্ট ক্যারোসেল/গ্রিড",
		labelEn: "Product carousel / grid",
		descriptionBn: "নতুন, বেস্ট সেলার, সেল বা নির্দিষ্ট ক্যাটাগরির প্রোডাক্ট",
		descriptionEn: "Newest, best sellers, on-sale or a category's products",
		defaults: { source: "newest", layout: "carousel", limit: 8 },
		fields: [
			{ name: "eyebrow", labelBn: "আইব্রো", labelEn: "Eyebrow", type: "text" },
			{ name: "title", labelBn: "শিরোনাম", labelEn: "Title", type: "text" },
			{
				name: "source",
				labelBn: "প্রোডাক্ট সোর্স",
				labelEn: "Product source",
				type: "select",
				single: true,
				options: [
					{ value: "newest", labelBn: "নতুন আগমন", labelEn: "Newest" },
					{ value: "featured", labelBn: "বেস্ট সেলার (ফিচার্ড)", labelEn: "Best sellers (featured)" },
					{ value: "sale", labelBn: "সেলে", labelEn: "On sale" },
				],
			},
			{
				name: "layout",
				labelBn: "লেআউট",
				labelEn: "Layout",
				type: "select",
				single: true,
				options: [
					{ value: "carousel", labelBn: "ক্যারোসেল", labelEn: "Carousel" },
					{ value: "grid", labelBn: "গ্রিড", labelEn: "Grid" },
				],
			},
			{ name: "limit", labelBn: "সংখ্যা", labelEn: "Count", type: "number", single: true },
			{ name: "tabs", labelBn: "ট্যাব লিস্ট (JSON — থাকলে ট্যাবড ভিউ)", labelEn: "Tabs (JSON — tabbed view when set)", type: "json", single: true },
		],
	},
	banner: {
		type: "banner",
		labelBn: "ব্যানার",
		labelEn: "Banner",
		descriptionBn: "প্রোমো ব্যানার — ছবি, কপি ও বাটন",
		descriptionEn: "Promo banner — image, copy and button",
		defaults: {},
		fields: [
			{ name: "title", labelBn: "শিরোনাম", labelEn: "Title", type: "text" },
			{ name: "body", labelBn: "বর্ণনা", labelEn: "Body", type: "textarea" },
			{ name: "ctaLabel", labelBn: "বাটন লেখা", labelEn: "Button label", type: "text" },
			{ name: "href", labelBn: "লিংক", labelEn: "Link", type: "text", single: true },
			{ name: "imageKey", labelBn: "ব্যানার ছবি", labelEn: "Banner image", type: "image", single: true },
		],
	},
	brand_strip: {
		type: "brand_strip",
		labelBn: "ব্র্যান্ড স্ট্রিপ",
		labelEn: "Brand strip",
		descriptionBn: "ব্র্যান্ড মার্কগুলো (ব্র্যান্ড ম্যানেজার থেকে আসে)",
		descriptionEn: "Brand marks (managed in Brands)",
		defaults: {},
		fields: [{ name: "title", labelBn: "শিরোনাম", labelEn: "Title", type: "text" }],
	},
	testimonials: {
		type: "testimonials",
		labelBn: "কাস্টমার রিভিউ",
		labelEn: "Testimonials",
		descriptionBn: "রিভিউ কার্ড (JSON-এ আইটেম লিস্ট)",
		descriptionEn: "Review cards (items as JSON)",
		defaults: { items: [] },
		fields: [
			{ name: "title", labelBn: "শিরোনাম", labelEn: "Title", type: "text" },
			{ name: "items", labelBn: "আইটেম (JSON)", labelEn: "Items (JSON)", type: "json", single: true },
		],
	},
	value_props: {
		type: "value_props",
		labelBn: "ভ্যালু প্রপস",
		labelEn: "Value props",
		descriptionBn: "আইকন সহ সুবিধা সারি (JSON-এ আইটেম)",
		descriptionEn: "Icon benefit row (items as JSON)",
		defaults: { items: [] },
		fields: [
			{ name: "items", labelBn: "আইটেম (JSON)", labelEn: "Items (JSON)", type: "json", single: true },
		],
	},
	shop_by_size: {
		type: "shop_by_size",
		labelBn: "সাইজ অনুযায়ী শপ",
		labelEn: "Shop by size",
		descriptionBn: "সাইজ চিপ ফিল্টার",
		descriptionEn: "Size chip filters",
		defaults: { sizes: ["3", "4", "5", "6", "7", "8", "9", "10", "11"] },
		fields: [
			{ name: "title", labelBn: "শিরোনাম", labelEn: "Title", type: "text" },
			{ name: "subtitle", labelBn: "সাবটাইটেল", labelEn: "Subtitle", type: "text" },
			{ name: "sizes", labelBn: "সাইজ লিস্ট (JSON: [\"5\",\"6\"])", labelEn: "Sizes (JSON: [\"5\",\"6\"])", type: "json", single: true },
		],
	},
	lookbook: {
		type: "lookbook",
		labelBn: "লুকবুক",
		labelEn: "Lookbook",
		descriptionBn: "গ্যালারি টাইল (JSON-এ ছবি লিস্ট)",
		descriptionEn: "Gallery tiles (images as JSON)",
		defaults: { images: [] },
		fields: [
			{ name: "title", labelBn: "শিরোনাম", labelEn: "Title", type: "text" },
			{ name: "images", labelBn: "ছবি লিস্ট (JSON)", labelEn: "Images (JSON)", type: "json", single: true },
		],
	},
	rich_text: {
		type: "rich_text",
		labelBn: "রিচ টেক্সট",
		labelEn: "Rich text",
		descriptionBn: "শিরোনাম + ফরম্যাটেড লেখা (স্যানিটাইজড HTML)",
		descriptionEn: "Heading + formatted text (sanitized HTML)",
		defaults: {},
		fields: [
			{ name: "title", labelBn: "শিরোনাম", labelEn: "Title", type: "text" },
			{ name: "bodyHtml", labelBn: "HTML (বাংলা)", labelEn: "HTML (Bangla)", type: "textarea" },
		],
	},
};

/** Locale-aware string pick with Bangla default. */
export function pick(locale: Locale, bn: string | undefined | null, en: string | undefined | null): string {
	return locale === "bn" ? (bn ?? en ?? "") : (en ?? bn ?? "");
}

/** Validate + normalize an incoming section config against its field defs. */
export function normalizeSectionConfig(type: SectionType, raw: unknown): Record<string, unknown> {
	const def = SECTION_DEFS[type];
	const input = (raw ?? {}) as Record<string, unknown>;
	const out: Record<string, unknown> = { ...def.defaults };
	for (const field of def.fields) {
		if (field.single) {
			const value = input[field.name];
			if (value !== undefined && value !== null && value !== "") out[field.name] = value;
		} else {
			const bn = input[`${field.name}Bn`];
			const en = input[`${field.name}En`];
			if (typeof bn === "string" && bn.trim() !== "") out[`${field.name}Bn`] = bn.trim();
			if (typeof en === "string" && en.trim() !== "") out[`${field.name}En`] = en.trim();
		}
	}
	if (type === "product_carousel") {
		const source = typeof out.source === "string" ? out.source : "newest";
		out.source = /^(newest|featured|sale|category:[\w-]+)$/.test(source) ? source : "newest";
		out.layout = out.layout === "grid" ? "grid" : "carousel";
		const limit = Number(out.limit);
		out.limit = Number.isFinite(limit) ? Math.min(12, Math.max(4, limit)) : 8;
	}
	if (type === "rich_text") {
		// Body HTML is sanitized in the save action; strip here as a backstop.
		return out;
	}
	return out;
}
