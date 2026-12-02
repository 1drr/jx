/**
 * Dev/preview media fixtures — deterministic FLAT imagery for R2 keys that
 * have no uploaded object (fresh local install without media).
 *
 * Production is untouched: the fallbacks only engage when the R2 lookup
 * misses AND (for generated scenes) APP_ENV is not "production". Bundled
 * public assets (hero/lookbook/categories photos) are exposed in every
 * environment via redirect — they are the brand's own bundled media.
 *
 * Everything is flat design: tonal surfaces, 1px-free composition, no
 * shadows. Shoe scenes are simple vector silhouettes tinted by the color
 * slug embedded in the key (products/<slug>/<color>-<n>.webp).
 */

/* ─────────────── bundled public assets ─────────────── */

const PUBLIC_MAP: [RegExp, string][] = [
  [/^content\/hero-1200\.webp$/, "/hero/hero-1200.webp"],
  [/^content\/look([1-4])\.webp$/, "/lookbook/look$1.webp"],
  [/^categories\/([a-z0-9-]+)\.webp$/, "/categories/$1.webp"],
];

/** Public asset for a key, or null when the key has no bundled file. */
export function publicAssetFor(key: string): string | null {
	for (const [pattern, target] of PUBLIC_MAP) {
		if (pattern.test(key)) return key.replace(pattern, target);
	}
	return null;
}

/* ─────────────── generated flat scenes ─────────────── */

/** Color slug → tint hex (matches the seeded color names). */
const COLOR_HEX: Record<string, string> = {
	black: "#1f1f23",
	grey: "#8e8e96",
	gray: "#8e8e96",
	navy: "#25304a",
	white: "#f2f2f0",
	sky: "#8fb8d8",
	beige: "#d8c9ad",
	olive: "#6b7245",
	crimson: "#b3273c",
	brown: "#6e4a2e",
	tan: "#b98a54",
	red: "#b3273c",
	green: "#3f6f4f",
	maroon: "#6e2436",
	mustard: "#c69a3a",
	teal: "#2f6f6a",
};

function hashString(input: string): number {
	let h = 0;
	for (let i = 0; i < input.length; i += 1) {
		h = (h * 31 + input.charCodeAt(i)) | 0;
	}
	return Math.abs(h);
}

/** "products/velvet-loafer/crimson-2.webp" → { slug, color, variant }. */
function parseProductKey(key: string): { slug: string; color: string; variant: number } | null {
	const m = /^products\/([a-z0-9-]+)\/([a-z0-9]+)-([12])\.webp$/.exec(key);
	if (!m) return null;
	return { slug: m[1] ?? "", color: m[2] ?? "", variant: Number(m[3] ?? 1) };
}

/** "categories/sneakers.webp" → generic scene for a category tile. */
function parseCategoryKey(key: string): { slug: string; color: string; variant: number } | null {
	const m = /^categories\/([a-z0-9-]+)\.webp$/.exec(key);
	if (!m) return null;
	return { slug: m[1] ?? "", color: "", variant: 1 };
}

function shoeSilhouette(slug: string, body: string, line: string, mirrored: boolean): string {
	const formal = /derby|oxford|loafer|formal|heel/.test(slug);
	const sandal = /slide|sandal/.test(slug);
	const boot = /boot|trek|monsoon/.test(slug);
	// Scenes are drawn facing right; variant 2 mirrors for a hover swap.
	const flip = mirrored ? 'transform="translate(1200,0) scale(-1,1)"' : "";
	if (sandal) {
		return `<g ${flip}>
			<path d="M300 700 L900 700 Q960 700 960 760 L960 800 Q960 860 900 860 L300 860 Q240 860 240 800 L240 760 Q240 700 300 700 Z" fill="${line}"/>
			<path d="M320 700 Q470 560 560 640 Q640 700 700 700" fill="none" stroke="${body}" stroke-width="46" stroke-linecap="round"/>
			<path d="M520 690 Q680 540 780 660 Q830 700 880 700" fill="none" stroke="${body}" stroke-width="40" stroke-linecap="round"/>
		</g>`;
	}
	if (formal) {
		return `<g ${flip}>
			<path d="M250 760 Q245 640 330 610 Q420 580 500 570 Q600 555 700 590 Q810 630 900 660 Q955 680 955 720 L955 740 Q955 765 915 765 L290 765 Q252 765 250 760 Z" fill="${body}"/>
			<path d="M470 585 Q560 560 640 580 L660 700 L500 705 Z" fill="${line}" opacity="0.35"/>
			<path d="M480 615 L640 635 M478 650 L645 668" stroke="${line}" stroke-width="10" stroke-linecap="round"/>
			<path d="M245 765 L958 765 L958 805 Q958 840 915 840 L288 840 Q245 840 245 805 Z" fill="${line}"/>
			<path d="M890 700 Q950 715 955 730 L955 745 L880 745 Z" fill="${line}" opacity="0.5"/>
		</g>`;
	}
	if (boot) {
		return `<g ${flip}>
			<path d="M330 500 Q325 430 400 415 Q470 405 480 470 L490 560 Q560 545 640 570 Q760 610 870 660 Q950 695 955 730 L955 745 Q955 765 915 765 L360 765 Q330 765 330 740 Z" fill="${body}"/>
			<path d="M345 480 Q350 440 400 435 L460 440 Q478 445 476 470 L470 520 L352 520 Z" fill="${line}" opacity="0.35"/>
			<path d="M330 765 L958 765 L958 810 Q958 845 915 845 L345 845 Q330 845 330 810 Z" fill="${line}"/>
			<path d="M490 570 L640 610 M520 545 L680 595" stroke="${line}" stroke-width="12" stroke-linecap="round"/>
		</g>`;
	}
	// Sneaker — the default silhouette.
	return `<g ${flip}>
		<path d="M255 745 Q250 660 320 630 Q400 595 470 560 Q540 528 620 528 Q700 530 770 570 Q850 615 910 645 Q958 668 958 705 L958 730 Q958 752 922 752 L292 752 Q257 752 255 745 Z" fill="${body}"/>
		<path d="M470 560 Q545 528 620 528 Q690 532 745 565 L690 660 Q600 640 520 655 Z" fill="${line}" opacity="0.22"/>
		<path d="M520 575 L700 640 M505 610 L690 672" stroke="${line}" stroke-width="14" stroke-linecap="round" opacity="0.75"/>
		<path d="M255 700 Q330 690 420 705 L958 700 L958 730 Q958 752 922 752 L292 752 Q257 752 255 745 Z" fill="${line}" opacity="0.28"/>
		<path d="M255 752 L958 752 L958 795 Q958 830 915 830 L298 830 Q255 830 255 795 Z" fill="${line}"/>
		<path d="M620 528 Q640 505 668 505 Q695 505 705 528 L745 565 Q700 545 660 548 Z" fill="${line}" opacity="0.5"/>
	</g>`;
}

/**
 * A flat, tonal product scene — light-gray ground, tinted silhouette,
 * soft accent shape. Deterministic per key; variant 2 mirrors the shoe.
 */
export function flatShoeScene(key: string): string | null {
	const parsed = parseProductKey(key) ?? parseCategoryKey(key);
	if (!parsed) return null;
	const { slug, color, variant } = parsed;
	const h = hashString(`${slug}/${color}`);
	const body = COLOR_HEX[color.toLowerCase()] ?? "#3f3f46";
	const line = "#2f2f35";
	const grounds = ["#f5f5f4", "#f4f2ef", "#f2f4f3"];
	const ground = grounds[h % grounds.length] ?? "#f5f5f4";
	const accent = ["#c36500", "#b3273c", "#2f6f6a", "#25304a"][h % 4] ?? "#c36500";
	const mirrored = variant === 2;
	const accentShape = mirrored
		? `<circle cx="880" cy="420" r="150" fill="${accent}" opacity="0.10"/>`
		: `<rect x="180" y="360" width="300" height="300" rx="24" fill="${accent}" opacity="0.08"/><circle cx="820" cy="760" r="90" fill="${accent}" opacity="0.12"/>`;
	return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 1200">
		<rect width="1200" height="1200" fill="${ground}"/>
		${accentShape}
		<rect x="200" y="856" width="800" height="6" rx="3" fill="${line}" opacity="0.08"/>
		${shoeSilhouette(slug, body, line, mirrored)}
	</svg>`;
}
