import { cookies } from "next/headers";
import { getTheme } from "@/features/store/data";
import { resolveTheme, THEME_COOKIE, type ThemePref } from "@/lib/theme/theme";

/**
 * Server-side theme resolution — the single source of truth for what the
 * root layout puts on <html>. Combines the visitor's explicit cookie choice
 * with the owner-configured default (Admin → Settings & Theme). The OS
 * preference is ignored by design, so a fresh visitor with a dark-mode OS
 * still gets light on first paint.
 */
export async function getCurrentThemePref(): Promise<ThemePref> {
	const [cookieStore, theme] = await Promise.all([cookies(), getTheme()]);
	return resolveTheme(cookieStore.get(THEME_COOKIE)?.value, theme.defaultTheme);
}

/**
 * theme-color matching the resolved theme (used in generateViewport so the
 * browser chrome matches the page instead of the OS preference).
 * Hex equivalents of the token backgrounds:
 *   light --color-background oklch(98.5% 0.002 260) → #f9fafb
 *   dark  --color-background oklch(17% 0.012 260)  → #0c1015
 */
export const THEME_COLOR: Record<ThemePref, string> = {
	light: "#f9fafb",
	dark: "#0c1015",
};
