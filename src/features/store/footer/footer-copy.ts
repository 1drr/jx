/** Locale pick helper for footer copy (Bangla default). */
export function pickLocale(locale: "bn" | "en", bn: string, en: string): string {
	return locale === "bn" ? bn : en;
}
