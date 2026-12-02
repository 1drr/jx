-- 0004: demo-mode content + media credits.
-- is_demo flags mark seeded demo rows (products, images, homepage sections)
-- so the owner can purge them in one action without touching real content.
-- product_reviews: per-product customer reviews (seeded as demo).
-- media_credits: photographer/source/license provenance for marketing media.
ALTER TABLE `products` ADD COLUMN `is_demo` integer DEFAULT 0 NOT NULL;
ALTER TABLE `product_images` ADD COLUMN `is_demo` integer DEFAULT 0 NOT NULL;
ALTER TABLE `homepage_sections` ADD COLUMN `is_demo` integer DEFAULT 0 NOT NULL;
CREATE TABLE `product_reviews` (
	`id` text PRIMARY KEY NOT NULL,
	`product_id` text NOT NULL REFERENCES `products`(`id`) ON DELETE CASCADE,
	`author_bn` text DEFAULT '' NOT NULL,
	`author_en` text DEFAULT '' NOT NULL,
	`city_bn` text DEFAULT '' NOT NULL,
	`city_en` text DEFAULT '' NOT NULL,
	`rating` integer DEFAULT 5 NOT NULL,
	`text_bn` text DEFAULT '' NOT NULL,
	`text_en` text DEFAULT '' NOT NULL,
	`is_demo` integer DEFAULT 1 NOT NULL,
	`created_at` integer NOT NULL,
	CONSTRAINT `product_reviews_rating_check` CHECK (`rating` between 1 and 5)
);
CREATE INDEX `product_reviews_product_idx` ON `product_reviews` (`product_id`);
CREATE TABLE `media_credits` (
	`id` text PRIMARY KEY NOT NULL,
	`r2_key` text NOT NULL UNIQUE,
	`title` text DEFAULT '' NOT NULL,
	`photographer` text DEFAULT '' NOT NULL,
	`source_url` text DEFAULT '' NOT NULL,
	`license` text DEFAULT '' NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
