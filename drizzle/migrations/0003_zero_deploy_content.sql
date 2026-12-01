-- 0003: zero-deploy content platform.
-- homepage_sections: Homepage Builder rows rendered by the section registry.
-- content_pages: admin-authored static pages (bn/en rich text + SEO).
-- nav_items: header/footer menu entries (Navigation module).
-- content_versions: publish-time snapshots for one-click rollback.
-- revalidations: OpenNext D1 tag cache (official d1NextTagCache table).
CREATE TABLE `homepage_sections` (
	`id` text PRIMARY KEY NOT NULL,
	`seed_key` text UNIQUE,
	`type` text NOT NULL,
	`sort` integer DEFAULT 0 NOT NULL,
	`is_visible` integer DEFAULT 1 NOT NULL,
	`status` text DEFAULT 'draft' NOT NULL,
	`config_json` text DEFAULT '{}' NOT NULL,
	`draft_config_json` text,
	`schedule_start` integer,
	`schedule_end` integer,
	`updated_by` text,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `homepage_sections_sort_idx` ON `homepage_sections` (`sort`);
--> statement-breakpoint
CREATE INDEX `homepage_sections_status_idx` ON `homepage_sections` (`status`,`is_visible`);
--> statement-breakpoint
CREATE TABLE `content_pages` (
	`id` text PRIMARY KEY NOT NULL,
	`slug` text NOT NULL UNIQUE,
	`status` text DEFAULT 'draft' NOT NULL,
	`title_bn` text NOT NULL,
	`title_en` text NOT NULL,
	`body_html_bn` text DEFAULT '' NOT NULL,
	`body_html_en` text DEFAULT '' NOT NULL,
	`seo_title_bn` text,
	`seo_title_en` text,
	`seo_description_bn` text,
	`seo_description_en` text,
	`draft_json` text,
	`published_at` integer,
	`updated_by` text,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `content_pages_status_idx` ON `content_pages` (`status`);
--> statement-breakpoint
CREATE TABLE `nav_items` (
	`id` text PRIMARY KEY NOT NULL,
	`seed_key` text UNIQUE,
	`location` text NOT NULL,
	`label_bn` text NOT NULL,
	`label_en` text NOT NULL,
	`href` text NOT NULL,
	`sort` integer DEFAULT 0 NOT NULL,
	`is_visible` integer DEFAULT 1 NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `nav_items_location_idx` ON `nav_items` (`location`,`sort`);
--> statement-breakpoint
CREATE TABLE `content_versions` (
	`id` text PRIMARY KEY NOT NULL,
	`entity` text NOT NULL,
	`entity_id` text NOT NULL,
	`snapshot_json` text NOT NULL,
	`created_by` text,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `content_versions_entity_idx` ON `content_versions` (`entity`,`entity_id`);
--> statement-breakpoint
-- OpenNext d1NextTagCache table (docs.opennextjs.org/cloudflare/caching):
CREATE TABLE IF NOT EXISTS `revalidations` (
	`tag` text PRIMARY KEY NOT NULL,
	`revalidatedAt` integer,
	`stale` integer,
	`expire` integer DEFAULT NULL
);
