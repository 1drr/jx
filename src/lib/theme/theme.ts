/**
 * Brand theme — safe, admin-editable design tokens (zero-deploy theming).
 *
 * The storefront's Tailwind theme (globals.css) consumes CSS variables
 * (--color-accent-*, --radius-*, --font-sans). The root layout injects a
 * small <style> overriding those variables from the settings table at
 * REQUEST time, so color/radius/font changes are live within seconds —
 * no rebuild. Accent scales are derived with CSS color-mix(in oklch, …)
 * so the browser keeps everything in a perceptually even space.
 *
 * Contrast is validated server-side (WCAG AA, 4.5:1) BEFORE a save is
 * accepted, per the design rule that accent surfaces carry white or near-
 * black text and accent-700 carries body text on light backgrounds. The
 * flat-design rule (no shadows) is untouched: tokens here are colors,
 * radii and fonts only.
 */

export const FONT_ALLOWLIST = [
	{ id: "hind-siliguri", labelBn: "হিন্দ শিলিগুড়ি", labelEn: "Hind Siliguri", cssVar: "var(--font-hind-siliguri)" },
	{ id: "inter", labelBn: "ইন্টার", labelEn: "Inter", cssVar: "var(--font-inter)" },
	{ id: "noto-serif-bengali", labelBn: "নোটো সেরিফ বাংলা", labelEn: "Noto Serif Bengali", cssVar: "var(--font-noto-serif-bengali)" },
] as const;

export const RADIUS_ALLOWLIST = [
	{ id: "sharp", labelBn: "শার্প", labelEn: "Sharp" },
	{ id: "soft", labelBn: "সফট (ডিফল্ট)", labelEn: "Soft (default)" },
	{ id: "round", labelBn: "রাউন্ড", labelEn: "Round" },
] as const;

export type ThemeFontId = (typeof FONT_ALLOWLIST)[number]["id"];
export type ThemeRadiusId = (typeof RADIUS_ALLOWLIST)[number]["id"];
export type ThemePref = "light" | "dark";
export type ThemeSettings = {
	accentHex: string;
	radius: ThemeRadiusId;
	font: ThemeFontId;
	logoMediaKey: string | null;
	faviconMediaKey: string | null;
	/** Fallback for visitors without an explicit choice (owner-set, zero-deploy). */
	defaultTheme: ThemePref;
};

export const THEME_DEFAULTS: ThemeSettings = {
	accentHex: "#b3641c", // bronze — matches the bundled oklch(60% 0.185 70) accent
	radius: "soft",
	font: "hind-siliguri",
	logoMediaKey: null,
	faviconMediaKey: null,
	defaultTheme: "light",
};

/* ───────────────────── light/dark preference ───────────────────── */

/**
 * Cookie holding the visitor's explicit light/dark choice. Read on the
 * SERVER in the root layout so <html> ships with the right class — no
 * flash of wrong theme — and written by the theme toggles.
 */
export const THEME_COOKIE = "theme";
export const THEME_COOKIE_MAX_AGE = 60 * 60 * 24 * 365; // 1 year

/**
 * Resolve the effective theme: the visitor's saved choice (cookie) wins,
 * otherwise the owner-configured default (settings table, light default).
 * The OS preference is intentionally NEVER consulted (enableSystem=false):
 * unknown clients always get the configured default, light.
 */
export function resolveTheme(cookieValue: string | undefined, defaultTheme: ThemePref): ThemePref {
	return cookieValue === "dark" || cookieValue === "light" ? cookieValue : defaultTheme;
}

/* ───────────────────────── contrast math ───────────────────────── */

function parseHex(hex: string): [number, number, number] | null {
	const m = /^#(?:([0-9a-f]{3})|([0-9a-f]{6}))$/i.exec(hex.trim());
	if (!m) return null;
	const triplet = m[1];
	const sextet = m[2];
	if (!triplet && !sextet) return null;
	const h = triplet
		? triplet.split("").map((c) => c + c).join("")
		: (sextet ?? "");
	return [
		Number.parseInt(h.slice(0, 2), 16),
		Number.parseInt(h.slice(2, 4), 16),
		Number.parseInt(h.slice(4, 6), 16),
	];
}

function channelLuminance(c: number): number {
	const s = c / 255;
	return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

/** WCAG relative luminance. */
function luminance(rgb: [number, number, number]): number {
	return (
		0.2126 * channelLuminance(rgb[0]) +
		0.7152 * channelLuminance(rgb[1]) +
		0.0722 * channelLuminance(rgb[2])
	);
}

/** WCAG contrast ratio (1–21). */
export function contrastRatio(a: [number, number, number], b: [number, number, number]): number {
	const la = luminance(a);
	const lb = luminance(b);
	return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** Mix a hex color toward black/white by `amount` (0–1), sRGB channel-wise. */
function mix(hex: string, target: [number, number, number], amount: number): string {
	const rgb = parseHex(hex) ?? [0, 0, 0];
	const out = rgb.map((c, i) =>
		Math.round(c * (1 - amount) + (target[i] ?? 0) * amount),
	);
	return `#${out.map((c) => c.toString(16).padStart(2, "0")).join("")}`;
}

const WHITE: [number, number, number] = [255, 255, 255];
const NEAR_BLACK: [number, number, number] = [23, 18, 14];
const BG_LIGHT: [number, number, number] = [250, 250, 250]; // --color-background

export interface AccentValidation {
	ok: boolean;
	/** Text color to place on accent surfaces (auto-picked, WCAG AA). */
	onAccent: "#ffffff" | "#17120e";
	/** The failing ratio(s) when !ok — shown in the admin form. */
	failures: string[];
}

/**
 * Validate a candidate accent color against WCAG AA (4.5:1):
 *  - accent surface vs white text AND vs near-black text — at least one must
 *    pass (the theme then auto-picks the passing text color);
 *  - the darker accent-700 variant (text/links on light backgrounds) vs the
 *    light background must pass.
 */
export function validateAccent(hex: string): AccentValidation {
	const failures: string[] = [];
	const rgb = parseHex(hex);
	if (!rgb) {
		return { ok: false, onAccent: "#ffffff", failures: ["invalid_hex"] };
	}
	const vsWhite = contrastRatio(rgb, WHITE);
	const vsBlack = contrastRatio(rgb, NEAR_BLACK);
	if (vsWhite < 4.5 && vsBlack < 4.5) {
		failures.push(
			`accent_text: white ${vsWhite.toFixed(2)}:1, black ${vsBlack.toFixed(2)}:1 — need 4.5:1 on at least one`,
		);
	}
	const onAccent = vsWhite >= vsBlack ? "#ffffff" : "#17120e";
	const dark = mix(hex, [0, 0, 0], 0.18);
	const darkRgb = parseHex(dark)!;
	const darkVsBg = contrastRatio(darkRgb, BG_LIGHT);
	if (darkVsBg < 4.5) {
		failures.push(`accent_link_text: ${darkVsBg.toFixed(2)}:1 vs background — need 4.5:1`);
	}
	return { ok: failures.length === 0, onAccent, failures };
}

/* ─────────────────────────── CSS output ─────────────────────────── */

const RADIUS_PRESETS: Record<ThemeRadiusId, Record<string, string>> = {
	sharp: { sm: "0.125rem", md: "0.25rem", lg: "0.375rem", tile: "0.25rem", card: "0.25rem" },
	soft: { sm: "0.375rem", md: "0.625rem", lg: "0.875rem", tile: "0.75rem", card: "0.75rem" },
	round: { sm: "0.625rem", md: "0.875rem", lg: "1.25rem", tile: "1rem", card: "1rem" },
};

/**
 * Build the CSS variable overrides injected at request time. Uses
 * color-mix(in oklch, …) so the derived ramp stays perceptually even for
 * any base hue (supported in all evergreen browsers).
 */
export function themeCss(settings: ThemeSettings): string {
	const validation = validateAccent(settings.accentHex);
	const base = validation.ok ? settings.accentHex : THEME_DEFAULTS.accentHex;
	const onAccent = validation.ok ? validation.onAccent : "#ffffff";
	const radii = RADIUS_PRESETS[validation.ok ? settings.radius : THEME_DEFAULTS.radius];
	const font =
		FONT_ALLOWLIST.find((f) => f.id === settings.font)?.cssVar ??
		FONT_ALLOWLIST[0].cssVar;
	const cm = (t: "white" | "black", pct: number) =>
		`color-mix(in oklch, ${base}, ${t} ${pct}%)`;
	return [
		`:root{`,
		`--color-accent-50:${cm("white", 92)};`,
		`--color-accent-100:${cm("white", 84)};`,
		`--color-accent-200:${cm("white", 70)};`,
		`--color-accent-300:${cm("white", 54)};`,
		`--color-accent-400:${cm("white", 34)};`,
		`--color-accent-500:${cm("white", 15)};`,
		`--color-accent-600:${base};`,
		`--color-accent-700:${cm("black", 16)};`,
		`--color-accent-800:${cm("black", 28)};`,
		`--color-accent-900:${cm("black", 42)};`,
		`--color-text-on-accent:${onAccent};`,
		`--color-primary:${base};`,
		`--color-primary-foreground:${onAccent};`,
		`--radius-sm:${radii.sm};`,
		`--radius-md:${radii.md};`,
		`--radius-lg:${radii.lg};`,
		`--radius-tile:${radii.tile};`,
		`--radius-card:${radii.card};`,
		`--font-sans:${font},ui-sans-serif,system-ui,sans-serif;`,
		`}`,
	].join("");
}
