/**
 * Dev/preview media fixtures — deterministic product art for R2 keys that
 * have no uploaded object (fresh local install without media).
 *
 * Production serves the real seeded WebP files from R2; the fallback only
 * engages when the R2 lookup misses AND APP_ENV is not "production". The
 * scenes come from the same parametric library (shoe-art.ts) that renders
 * the seeded media, so a missing object still looks like the catalog.
 */
import { colorwayFor, shoeArtSvg, typeForSlug, type ShoeView } from "./shoe-art";

/* ─────────────── bundled public assets ─────────────── */

const PUBLIC_MAP: [RegExp, string][] = [
	[/^content\/hero-1200\.webp$/, "/hero/hero-1200.webp"],
	[/^content\/look([1-4])\.webp$/, "/lookbook/look$1.webp"],
];

/** Public asset for a key, or null when the key has no bundled file. */
export function publicAssetFor(key: string): string | null {
	for (const [pattern, target] of PUBLIC_MAP) {
		if (pattern.test(key)) return key.replace(pattern, target);
	}
	return null;
}

/** Product key views: -1 side · -2 mirrored · -3 top · -4 detail. */
const VIEW_BY_SUFFIX: Record<number, ShoeView> = { 1: "side", 2: "three-quarter", 3: "top", 4: "detail" };

const GROUNDS = ["#f5f4f0", "#f4f2ee", "#f3f4f1", "#f6f3ef"];
const ACCENTS = ["#c36500", "#b3273c", "#2f6f6a", "#28324d"];

export function hashString(input: string): number {
	let h = 0;
	for (let i = 0; i < input.length; i += 1) h = (h * 31 + input.charCodeAt(i)) | 0;
	return Math.abs(h);
}

/**
 * Flat product scene for a media key — "products/<slug>/<color>-<1-4>.webp"
 * renders the matching art view; "categories/<slug>.webp" renders the
 * category's shoe type in a side view. Deterministic per key.
 */
export function flatShoeScene(key: string): string | null {
	const product = /^products\/([a-z0-9-]+)\/([a-z0-9]+)-([1-4])\.webp$/.exec(key);
	if (product) {
		const [, slug, color, n] = product;
		return shoeArtSvg({
			type: typeForSlug(slug!),
			view: VIEW_BY_SUFFIX[Number(n)] ?? "side",
			colorway: colorwayFor(color!),
		});
	}
	const category = /^categories\/([a-z0-9-]+)\.webp$/.exec(key);
	if (category) {
		const slug = category[1]!;
		const h = hashString(slug);
		return shoeArtSvg({
			type: typeForSlug(slug),
			view: "side",
			colorway: colorwayFor(slug),
			ground: GROUNDS[h % GROUNDS.length],
			accent: ACCENTS[h % ACCENTS.length],
		});
	}
	return null;
}
