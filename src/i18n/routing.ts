import { defineRouting } from "next-intl/routing";
import { createNavigation } from "next-intl/navigation";

export const locales = ["bn", "en"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "bn";

/** Bangla is the default locale; English is a first-class switch. */
export const routing = defineRouting({
  locales,
  defaultLocale,
  localePrefix: "as-needed",
});

export type AppRouting = typeof routing;

// Typed navigation helpers (Link, redirect, useRouter, getPathname)
export const { Link, redirect, useRouter, usePathname, getPathname } =
  createNavigation(routing);
