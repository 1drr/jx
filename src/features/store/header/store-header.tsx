"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  ChevronRight,
  Menu,
  Package,
  ShoppingCart,
  UserRound,
} from "lucide-react";
import { IconButton } from "@/components/ui/icon-button";
import { MediaImage } from "@/components/media/media-image";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Link, usePathname } from "@/i18n/routing";
import { cn } from "@/lib/utils";
import { useCart } from "@/features/cart/cart-context";
import { ThemeToggle } from "@/features/theme/theme-toggle";
import type { ThemePref } from "@/lib/theme/theme";
import { SearchBox } from "./search-sheet";
import { LanguageSwitcher } from "./language-switcher";
import type { NavLink } from "../data";
import type { NavCategoryGroup } from "../nav-types";

export interface HeaderFeatured {
  slug: string;
  nameBn: string;
  nameEn: string;
  imageKey: string | null;
}

/**
 * Sticky storefront header. Mobile: hamburger → full-height category drawer.
 * Desktop: CSS hover mega-menu with category columns and featured tiles.
 * Quick links come from nav_items (Navigation module); the logo is an
 * admin-uploaded R2 image with the typographic glyph as fallback.
 * Flat chrome: 1px borders, tonal surfaces — no shadows anywhere.
 */
export function StoreHeader({
  categories,
  featured,
  shopNameBn,
  shopNameEn,
  navLinks,
  logoKey,
  initialTheme,
}: {
  categories: NavCategoryGroup[];
  featured: HeaderFeatured[];
  shopNameBn: string;
  shopNameEn: string;
  navLinks: NavLink[];
  logoKey: string | null;
  /** Theme resolved server-side for this request (cookie → owner default). */
  initialTheme: ThemePref;
}) {
  const t = useTranslations("nav");
  const locale = useLocale();
  const pathname = usePathname();
  const { count, openCart } = useCart();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <>
      <header className="sticky top-0 z-[var(--z-header)] border-b bg-background">
        <div className="mx-auto flex h-14 w-full max-w-6xl items-center gap-1 px-3 md:h-16 md:gap-2 md:px-4">
          {/* Mobile hamburger */}
          <IconButton
            icon={Menu}
            label={t("openMenu")}
            className="lg:hidden"
            onClick={() => setMenuOpen(true)}
          />

          {/* Logo */}
          <Link
            href="/"
            className="focus-flat mr-1 flex items-center gap-2 rounded-pill px-1 py-1 outline-offset-2"
          >
            {logoKey ? (
              <MediaImage
                src={`/api/media/${logoKey}`}
                alt={locale === "bn" ? shopNameBn : shopNameEn}
                className="size-8 rounded-md border bg-surface-inset"
                placeholderGlyph={false}
              />
            ) : (
              <span className="flex size-8 items-center justify-center rounded-md border border-border bg-surface-inset text-sm font-bold text-accent-700">
                জু
              </span>
            )}
            <span className="text-base font-semibold tracking-tight md:text-lg">
              <span lang={locale === "bn" ? "bn" : undefined}>
                {locale === "bn" ? shopNameBn : shopNameEn}
              </span>
              <span className="sr-only">
                {locale === "bn" ? shopNameEn : shopNameBn}
              </span>
            </span>
          </Link>

          {/* Desktop nav with mega menu */}
          <nav aria-label={t("storeNav")} className="hidden lg:flex lg:items-center lg:gap-1">
            <div className="group">
              <button
                type="button"
                className="flex h-11 cursor-pointer items-center gap-1 rounded-md px-3 text-body-sm font-medium text-text outline-offset-2 transition-colors hover:bg-secondary"
              >
                {t("shop")}
                <ChevronRight className="size-4 rotate-90 text-muted-c" aria-hidden="true" />
              </button>
              {/* Mega panel — visible on hover and keyboard focus */}
              <div className="invisible absolute inset-x-0 top-full hidden border-b bg-surface-raised opacity-0 transition-opacity duration-150 group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100 lg:block">
                <div className="mx-auto grid w-full max-w-6xl grid-cols-[1fr_18rem] gap-6 px-4 py-6">
                  <ul className="grid grid-cols-3 gap-x-6 gap-y-1">
                    {categories.map(({ category, children }) => (
                      <li key={category.slug} className="py-2">
                        <Link
                          href={`/products?category=${category.slug}`}
                          className="focus-flat-inset rounded-sm text-body-sm font-semibold text-text outline-offset-2 hover:text-accent-700"
                        >
                          {locale === "bn" ? category.nameBn : category.nameEn}
                        </Link>
                        {children.length > 0 && (
                          <ul className="mt-1.5 space-y-1 border-l pl-3">
                            {children.map((child) => (
                              <li key={child.slug}>
                                <Link
                                  href={`/products?category=${child.slug}`}
                                  className="focus-flat-inset rounded-sm text-body-sm text-muted-c outline-offset-2 hover:text-accent-700"
                                >
                                  {locale === "bn" ? child.nameBn : child.nameEn}
                                </Link>
                              </li>
                            ))}
                          </ul>
                        )}
                      </li>
                    ))}
                  </ul>
                  <div className="border-l pl-6">
                    <p className="text-overline uppercase text-muted-c">{t("featured")}</p>
                    <ul className="mt-3 grid grid-cols-2 gap-3">
                      {featured.map((p) => (
                        <li key={p.slug}>
                          <Link
                            href={`/products/${p.slug}`}
                            className="focus-flat-inset group/tile block overflow-hidden rounded-tile border outline-offset-2"
                          >
                            <MediaImage
                              src={p.imageKey ? `/api/media/${p.imageKey}` : null}
                              alt={p.nameEn}
                              className="aspect-square w-full bg-surface-muted"
                            />
                            <span className="block px-2 py-1.5 text-caption font-medium">
                              {locale === "bn" ? p.nameBn : p.nameEn}
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </div>
            {/* Quick links from the Navigation module (nav_items, header). */}
            {navLinks.length > 0 ? (
              navLinks.map((item) => {
                const base = item.href.split("?")[0] ?? item.href;
                const active = base !== "/" && pathname.startsWith(base);
                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    className={cn(
                      "flex h-11 items-center rounded-md px-3 text-body-sm font-medium text-text outline-offset-2 transition-colors hover:bg-secondary",
                      active && "bg-secondary",
                    )}
                  >
                    {locale === "bn" ? item.labelBn : item.labelEn}
                  </Link>
                );
              })
            ) : (
              <>
                <Link
                  href="/products?sort=newest"
                  className="flex h-11 items-center rounded-md px-3 text-body-sm font-medium text-text outline-offset-2 transition-colors hover:bg-secondary"
                >
                  {t("new")}
                </Link>
                <Link
                  href="/products?sale=1"
                  className="flex h-11 items-center rounded-md px-3 text-body-sm font-medium text-text outline-offset-2 transition-colors hover:bg-secondary"
                >
                  {t("sale")}
                </Link>
              </>
            )}
          </nav>

          <div className="flex-1" />

          <SearchBox />
          <LanguageSwitcher />
          <ThemeToggle
            initial={initialTheme}
            labels={{ toDark: t("themeToDark"), toLight: t("themeToLight") }}
            className="hidden sm:inline-flex"
          />
          <Link
            href="/account"
            aria-label={t("account")}
            title={t("account")}
            className="inline-flex size-10 items-center justify-center rounded-md text-text outline-offset-2 transition-colors hover:bg-secondary"
          >
            <UserRound className="size-5" aria-hidden="true" />
          </Link>
          <span className="relative inline-flex">
            <IconButton icon={ShoppingCart} label={t("cart")} onClick={openCart} />
            {count > 0 && (
              <span
                aria-hidden="true"
                className="absolute -right-0.5 -top-0.5 flex size-5 items-center justify-center rounded-full border border-accent-700/40 bg-accent-500 px-1 text-[0.625rem] font-bold leading-none text-primary-foreground tabular-nums"
              >
                {count > 9 ? "9+" : count}
              </span>
            )}
          </span>
        </div>
      </header>

      {/* Mobile full-height category drawer */}
      <Sheet open={menuOpen} onOpenChange={(o) => (!o ? setMenuOpen(false) : null)}>
        <SheetContent
          side="left"
          aria-describedby={undefined}
          className="w-[min(20rem,86vw)] gap-0 overflow-y-auto pb-[env(safe-area-inset-bottom)]"
        >
          <SheetHeader className="border-b px-5 pb-3 pt-5">
            <SheetTitle className="flex items-center gap-2 text-lg">
              <Package className="size-5 text-accent-700" aria-hidden="true" />
              {t("browse")}
            </SheetTitle>
          </SheetHeader>
          <nav aria-label={t("storeNav")} className="flex-1 px-2 py-3">
            <ul className="space-y-1">
              <li>
                <Link
                  href="/"
                  onClick={() => setMenuOpen(false)}
                  className="focus-flat-inset block rounded-md px-3 py-3 text-body font-medium text-text outline-offset-2 hover:bg-secondary"
                >
                  {t("home")}
                </Link>
              </li>
              {categories.map(({ category, children }) => (
                <li key={category.slug} className="rounded-md py-0.5">
                  <Link
                    href={`/products?category=${category.slug}`}
                    onClick={() => setMenuOpen(false)}
                    className="focus-flat-inset flex items-center justify-between rounded-md px-3 py-3 text-body font-medium text-text outline-offset-2 hover:bg-secondary"
                  >
                    <span>{locale === "bn" ? category.nameBn : category.nameEn}</span>
                    <ChevronRight className="size-4 text-muted-c" aria-hidden="true" />
                  </Link>
                  {children.length > 0 && (
                    <ul className="ml-4 space-y-0.5 border-l py-0.5 pl-2">
                      {children.map((child) => (
                        <li key={child.slug}>
                          <Link
                            href={`/products?category=${child.slug}`}
                            onClick={() => setMenuOpen(false)}
                            className="focus-flat-inset block rounded-md px-3 py-2 text-body-sm text-muted-c outline-offset-2 hover:bg-secondary hover:text-text"
                          >
                            {locale === "bn" ? child.nameBn : child.nameEn}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
            <div className="mt-4 border-t pt-4">
              {navLinks.map((item) => (
                <Link
                  key={item.id}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className="focus-flat-inset block rounded-md px-3 py-3 text-body font-medium text-text outline-offset-2 hover:bg-secondary"
                >
                  {locale === "bn" ? item.labelBn : item.labelEn}
                </Link>
              ))}
              <Link
                href="/products?sale=1"
                onClick={() => setMenuOpen(false)}
                className="focus-flat-inset block rounded-md px-3 py-3 text-body font-medium text-destructive outline-offset-2 hover:bg-secondary"
              >
                {t("sale")}
              </Link>
              <Link
                href="/account"
                onClick={() => setMenuOpen(false)}
                className="focus-flat-inset block rounded-md px-3 py-3 text-body font-medium text-text outline-offset-2 hover:bg-secondary"
              >
                {t("account")}
              </Link>
              <ThemeToggle
                initial={initialTheme}
                labels={{ toDark: t("themeToDark"), toLight: t("themeToLight") }}
                variant="row"
              />
            </div>
          </nav>
        </SheetContent>
      </Sheet>
    </>
  );
}
