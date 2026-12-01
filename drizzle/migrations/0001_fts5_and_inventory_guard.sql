-- Custom SQL migration: FTS5 product search (Bangla + English) and the
-- inventory oversell guard. drizzle-kit cannot express virtual tables or
-- triggers, so they live here as raw SQL.

-- ═══════════════════════════════════════════════════════════════════
-- 1) PRODUCT SEARCH — FTS5 over a synced staging table
--
-- products keeps Bangla + English names, descriptions, tags; brand and
-- category names are joined in. A plain staging table `product_search`
-- holds the flattened text; FTS5 indexes it as an EXTERNAL CONTENT table
-- (content_rowid) so the index stores no duplicate payload.
--
-- unicode61 tokenizer treats Bangla conjuncts/characters as letters and
-- splits on whitespace/punctuation — correct for space-separated Bangla.
-- ═══════════════════════════════════════════════════════════════════

CREATE TABLE `product_search` (
	`product_id` text PRIMARY KEY NOT NULL,
	`search_text` text NOT NULL
);

CREATE VIRTUAL TABLE `product_search_fts` USING fts5(
	search_text,
	content='product_search',
	content_rowid='rowid',
	tokenize='unicode61 remove_diacritics 2',
	prefix='2 3'
);

-- Keep the FTS index in sync with the staging table (external-content rules).
CREATE TRIGGER `product_search_ai` AFTER INSERT ON `product_search` BEGIN
	INSERT INTO `product_search_fts` (`rowid`, `search_text`)
	VALUES (new.`rowid`, new.`search_text`);
END;

CREATE TRIGGER `product_search_ad` AFTER DELETE ON `product_search` BEGIN
	INSERT INTO `product_search_fts` (`product_search_fts`, `rowid`, `search_text`)
	VALUES ('delete', old.`rowid`, old.`search_text`);
END;

CREATE TRIGGER `product_search_au` AFTER UPDATE ON `product_search` BEGIN
	INSERT INTO `product_search_fts` (`product_search_fts`, `rowid`, `search_text`)
	VALUES ('delete', old.`rowid`, old.`search_text`);
	INSERT INTO `product_search_fts` (`rowid`, `search_text`)
	VALUES (new.`rowid`, new.`search_text`);
END;

-- Flatten a product (names/descriptions/tags in BOTH languages + brand +
-- category names) into searchable text. Called by the three products
-- triggers below, and available to the app for full re-indexing.
CREATE TRIGGER `products_search_ai` AFTER INSERT ON `products` BEGIN
	INSERT INTO `product_search` (`product_id`, `search_text`)
	VALUES (
		new.`id`,
		new.`name_bn` || ' ' ||
		new.`name_en` || ' ' ||
		new.`description_bn` || ' ' ||
		new.`description_en` || ' ' ||
		new.`tags` || ' ' ||
		COALESCE((SELECT `name` FROM `brands` WHERE `id` = new.`brand_id`), '') || ' ' ||
		COALESCE((SELECT `name_bn` FROM `categories` WHERE `id` = new.`category_id`), '') || ' ' ||
		COALESCE((SELECT `name_en` FROM `categories` WHERE `id` = new.`category_id`), '')
	);
END;

CREATE TRIGGER `products_search_au` AFTER UPDATE ON `products` BEGIN
	DELETE FROM `product_search` WHERE `product_id` = old.`id`;
	INSERT INTO `product_search` (`product_id`, `search_text`)
	VALUES (
		new.`id`,
		new.`name_bn` || ' ' ||
		new.`name_en` || ' ' ||
		new.`description_bn` || ' ' ||
		new.`description_en` || ' ' ||
		new.`tags` || ' ' ||
		COALESCE((SELECT `name` FROM `brands` WHERE `id` = new.`brand_id`), '') || ' ' ||
		COALESCE((SELECT `name_bn` FROM `categories` WHERE `id` = new.`category_id`), '') || ' ' ||
		COALESCE((SELECT `name_en` FROM `categories` WHERE `id` = new.`category_id`), '')
	);
END;

CREATE TRIGGER `products_search_ad` AFTER DELETE ON `products` BEGIN
	DELETE FROM `product_search` WHERE `product_id` = old.`id`;
END;

-- Brand/category renames must also refresh search text: recompute the
-- flattened text for every product of the changed brand/category.
CREATE TRIGGER `brands_search_au` AFTER UPDATE ON `brands` BEGIN
	UPDATE `product_search`
	SET `search_text` = (
		SELECT `p`.`name_bn` || ' ' || `p`.`name_en` || ' ' ||
			`p`.`description_bn` || ' ' || `p`.`description_en` || ' ' || `p`.`tags` || ' ' ||
			COALESCE(`b`.`name`, '') || ' ' ||
			COALESCE((SELECT `name_bn` FROM `categories` WHERE `id` = `p`.`category_id`), '') || ' ' ||
			COALESCE((SELECT `name_en` FROM `categories` WHERE `id` = `p`.`category_id`), '')
		FROM `products` `p`
		LEFT JOIN `brands` `b` ON `b`.`id` = `p`.`brand_id`
		WHERE `p`.`id` = `product_search`.`product_id`
	)
	WHERE `product_id` IN (SELECT `id` FROM `products` WHERE `brand_id` = new.`id`);
END;

CREATE TRIGGER `categories_search_au` AFTER UPDATE ON `categories` BEGIN
	UPDATE `product_search`
	SET `search_text` = (
		SELECT `p`.`name_bn` || ' ' || `p`.`name_en` || ' ' ||
			`p`.`description_bn` || ' ' || `p`.`description_en` || ' ' || `p`.`tags` || ' ' ||
			COALESCE((SELECT `name` FROM `brands` WHERE `id` = `p`.`brand_id`), '') || ' ' ||
			COALESCE(`c`.`name_bn`, '') || ' ' || COALESCE(`c`.`name_en`, '')
		FROM `products` `p`
		LEFT JOIN `categories` `c` ON `c`.`id` = `p`.`category_id`
		WHERE `p`.`id` = `product_search`.`product_id`
	)
	WHERE `product_id` IN (SELECT `id` FROM `products` WHERE `category_id` = new.`id`);
END;

-- ═══════════════════════════════════════════════════════════════════
-- 2) INVENTORY OVERSELL GUARD
--
-- The checkout path decrements stock with a guarded UPDATE
--   … WHERE id = ? AND stock_quantity >= requested AND is_active = 1
-- and writes the negative inventory_movements row IN THE SAME db.batch
-- (D1 batches run as one transaction). This trigger is the second belt:
-- if a negative movement would ever push a variant below zero, the whole
-- batch ABORTs and rolls back — overselling is impossible even if an
-- update's WHERE guard is accidentally dropped by future code.
-- ═══════════════════════════════════════════════════════════════════

CREATE TRIGGER `inventory_movements_no_oversell`
BEFORE INSERT ON `inventory_movements`
WHEN new.`delta` < 0
BEGIN
	SELECT RAISE(ABORT, 'INSUFFICIENT_STOCK')
	WHERE (
		SELECT `stock_quantity` FROM `product_variants` WHERE `id` = new.`variant_id`
	) + new.`delta` < 0;
END;
