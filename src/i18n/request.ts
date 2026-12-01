import { getRequestConfig } from "next-intl/server";
import { defaultLocale, type Locale } from "./routing";

/** Loads messages per request; Bangla is the default. */
export default getRequestConfig(async ({ requestLocale }) => {
  const locale = (await requestLocale) ?? defaultLocale;
  if (!["bn", "en"].includes(locale)) {
    throw new Error(`Unknown locale: ${locale}`);
  }
  const messages = (await import(`../../messages/${locale}.json`)).default;
  return { locale: locale as Locale, messages };
});
