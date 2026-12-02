/**
 * Section registry — maps homepage_sections.type to the server component
 * that renders it and its streaming skeleton. Server-only (imports the
 * section components); admin forms use registry-types.ts instead.
 */
import type { ComponentType } from "react";
import type { Locale } from "@/i18n/routing";
import { Hero, HeroSkeleton } from "./hero";
import { PromoTiles, PromoTilesSkeleton } from "./promo-tiles";
import { CategoryTiles, CategoryTilesSkeleton } from "./category-tiles";
import { ProductCarousel, ProductCarouselSkeleton } from "./product-carousel";
import { Banner, BannerSkeleton } from "./banner";
import { BrandStrip, BrandStripSkeleton } from "./brand-strip";
import { Testimonials, TestimonialsSkeleton } from "./testimonials";
import { ValueProps, ValuePropsSkeleton } from "./value-props";
import { ShopBySize, ShopBySizeSkeleton } from "./shop-by-size";
import { Lookbook, LookbookSkeleton } from "./lookbook";
import { RichText, RichTextSkeleton } from "./rich-text";
import type { SectionType } from "./registry-types";

export interface SectionComponentProps {
	config: Record<string, unknown>;
	locale: Locale;
}

export interface SectionEntry {
	Component: ComponentType<SectionComponentProps>;
	Skeleton: ComponentType;
}

export const SECTION_REGISTRY: Record<SectionType, SectionEntry> = {
	hero: { Component: Hero, Skeleton: HeroSkeleton },
	promo_tiles: { Component: PromoTiles, Skeleton: PromoTilesSkeleton },
	category_tiles: { Component: CategoryTiles, Skeleton: CategoryTilesSkeleton },
	product_carousel: { Component: ProductCarousel, Skeleton: ProductCarouselSkeleton },
	banner: { Component: Banner, Skeleton: BannerSkeleton },
	brand_strip: { Component: BrandStrip, Skeleton: BrandStripSkeleton },
	testimonials: { Component: Testimonials, Skeleton: TestimonialsSkeleton },
	value_props: { Component: ValueProps, Skeleton: ValuePropsSkeleton },
	shop_by_size: { Component: ShopBySize, Skeleton: ShopBySizeSkeleton },
	lookbook: { Component: Lookbook, Skeleton: LookbookSkeleton },
	rich_text: { Component: RichText, Skeleton: RichTextSkeleton },
};

export function getSectionEntry(type: string): SectionEntry | null {
	return SECTION_REGISTRY[type as SectionType] ?? null;
}
