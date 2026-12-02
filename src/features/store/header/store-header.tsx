"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  ChevronRight,
  Heart,
  MapPin,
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
import { Link } from "@/i18n/routing";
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
 * Retail-grade sticky header, three rows:
 *   1. utility bar (≥md): track order · language · theme
 *   2. main row: logo · wide search · wishlist/account/cart
 *   3. category bar (≥lg): mega-menu trigger + categories + accent Sale
 * On scroll the utility and category rows collapse and the main row
 * compacts — depth stays flat (border emphasis, never shadows).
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
  const { count, openCart } = useCart();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [saleActive, setSaleActive] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    // Sale highlight follows the query param after mount (no SSR mismatch);
    // one-frame defer avoids a sync setState inside the effect body.
    const raf = requestAnimationFrame(() =>
      setSaleActive(window.location.search.includes("sale=1")),
    );
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <>
      <header className="sticky top-0 z-[var(--z-header)] border-b bg-background transition-colors duration-200 data-[scrolled=true]:border-border-strong">
        {/* 1 · Utility bar */}
        <div
          className={cn(
            "hidden overflow-hidden border-b border-border bg-surface transition-all duration-200 md:block",
            scrolled ? "max-h-0 border-b-0 opacity-0" : "max-h-10 opacity-100",
          )}
        >
          <div className="container-x flex h-9 items-center justify-end gap-1 text-caption">
            <Link
              href="/account"
              className="focus-visible:focus-flat-inset inline-flex h-7 items-center gap-1.5 rounded-sm px-2 text-muted-c outline-offset-2 transition-colors hover:text-text"
            >
              <MapPin className="size-3.5" aria-hidden="true" />
              {t("trackOrder")}
            </Link>
            <span aria-hidden="true" className="h-4 w-px bg-border" />
            <LanguageSwitcher />
            <span aria-hidden="true" className="h-4 w-px bg-border" />
            <ThemeToggle
              initial={initialTheme}
              labels={{ toDark: t("themeToDark"), toLight: t("themeToLight") }}
              className="size-7"
            />
          </div>
        </div>

        {/* 2 · Main row */}
        <div
          className={cn(
            "container-x flex items-center gap-1 transition-[height] duration-200 md:gap-2",
            scrolled ? "h-13 md:h-14" : "h-14 md:h-16",
          )}
        >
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
            className="focus-visible:focus-flat mr-1 flex shrink-0 items-center gap-2 rounded-md outline-offset-2"
          >
            {logoKey ? (
              <MediaImage
                src={`/api/media/${logoKey}`}
                alt={locale === "bn" ? shopNameBn : shopNameEn}
                className="size-8 rounded-md border bg-surface-inset md:size-9"
                placeholderGlyph={false}
              />
            ) : (
              <span className="flex size-8 items-center justify-center rounded-md border border-border bg-surface-inset text-sm font-bold text-accent-700 md:size-9">
                জু
              </span>
            )}
            <span className="text-base font-bold tracking-tight md:text-lg">
              <span lang={locale === "bn" ? "bn" : undefined}>
                {locale === "bn" ? shopNameBn : shopNameEn}
              </span>
              <span className="sr-only">
                {locale === "bn" ? shopNameEn : shopNameBn}
              </span>
            </span>
          </Link>

          {/* Prominent search (≥md) — the retail pattern: wide, centered. */}
          <div className="hidden min-w-0 flex-1 justify-center px-2 md:flex">
            <SearchBox />
          </div>

          <div className="flex-1 md:hidden" />

          <SearchBox />
          <Link
            href="/wishlist"
            aria-label={t("wishlist")}
            title={t("wishlist")}
            className="inline-flex size-10 items-center justify-center rounded-md text-text outline-offset-2 transition-colors hover:bg-secondary"
          >
            <Heart className="size-5" aria-hidden="true" />
          </Link>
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
                className="absolute -right-0.5 -top-0.5 flex size-5 items-center justify-center rounded-full border border-accent-700/40 bg-accent-500 px-1 text-[0.625rem] font-bold leading-none text-primary-foreground tnum"
              >
                {count > 9 ? "9+" : count}
              </span>
            )}
          </span>
        </div>

        {/* 3 · Category bar (≥lg) */}
        <div
          className={cn(
            "hidden overflow-hidden transition-all duration-200 lg:block",
            scrolled ? "max-h-0 opacity-0" : "max-h-12 opacity-100",
          )}
        >
          <nav
            aria-label={t("categoryBar")}
            className="container-x flex h-11 items-center gap-1 border-t border-border"
          >
            <div className="group">
              <button
                type="button"
                className="flex h-11 cursor-pointer items-center gap-1 rounded-md px-3 text-body-sm font-semibold text-text outline-offset-2 transition-colors hover:bg-secondary"
              >
                {t("shop")}
                <ChevronRight className="size-4 rotate-90 text-muted-c" aria-hidden="true" />
              </button>
              {/* Mega panel — visible on hover and keyboard focus */}
              <div className="invisible absolute inset-x-0 top-full hidden border-b bg-surface-raised opacity-0 transition-opacity duration-150 group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100 lg:block">
                <div className="container-x grid grid-cols-[1fr_18rem] gap-6 py-6">
                  <ul className="grid grid-cols-3 gap-x-6 gap-y-1">
                    {categories.map(({ category, children }) => (
                      <li key={category.slug} className="py-2">
                        <Link
                          href={`/products?category=${category.slug}`}
                          className="focus-visible:focus-flat-inset rounded-sm text-body-sm font-semibold text-text outline-offset-2 hover:text-accent-700"
                        >
                          {locale === "bn" ? category.nameBn : category.nameEn}
                        </Link>
                        {children.length > 0 && (
                          <ul className="mt-1.5 space-y-1 border-l pl-3">
                            {children.map((child) => (
                              <li key={child.slug}>
                                <Link
                                  href={`/products?category=${child.slug}`}
                                  className="focus-visible:focus-flat-inset rounded-sm text-body-sm text-muted-c outline-offset-2 hover:text-accent-700"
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
                            className="focus-visible:focus-flat-inset group/tile block overflow-hidden rounded-tile border outline-offset-2"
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
            {categories.slice(0, 6).map(({ category }) => (
              <Link
                key={category.slug}
                href={`/products?category=${category.slug}`}
                className="flex h-11 items-center rounded-md px-3 text-body-sm text-text outline-offset-2 transition-colors hover:bg-secondary hover:text-accent-700"
              >
                {locale === "bn" ? category.nameBn : category.nameEn}
              </Link>
            ))}
            <Link
              href="/products?sort=newest"
              className="flex h-11 items-center rounded-md px-3 text-body-sm text-text outline-offset-2 transition-colors hover:bg-secondary hover:text-accent-700"
            >
              {t("new")}
            </Link>
            <Link
              href="/products?sale=1"
              aria-current={saleActive ? "page" : undefined}
              className={cn(
                "flex h-11 items-center gap-1.5 rounded-md px-3 text-body-sm font-semibold outline-offset-2 transition-colors hover:bg-secondary",
                saleActive ? "bg-accent-100 text-accent-800" : "text-accent-700",
              )}
            >
              {t("sale")}
            </Link>
            <div className="flex-1" />
            {navLinks.slice(0, 2).map((item) => (
              <Link
                key={item.id}
                href={item.href}
                className="flex h-11 items-center rounded-md px-3 text-body-sm text-muted-c outline-offset-2 transition-colors hover:bg-secondary hover:text-text"
              >
                {locale === "bn" ? item.labelBn : item.labelEn}
              </Link>
            ))}
          </nav>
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
                  className="focus-visible:focus-flat-inset block rounded-md px-3 py-3 text-body font-medium text-text outline-offset-2 hover:bg-secondary"
                >
                  {t("home")}
                </Link>
              </li>
              {categories.map(({ category, children }) => (
                <li key={category.slug} className="rounded-md py-0.5">
                  <Link
                    href={`/products?category=${category.slug}`}
                    onClick={() => setMenuOpen(false)}
                    className="focus-visible:focus-flat-inset flex items-center justify-between rounded-md px-3 py-3 text-body font-medium text-text outline-offset-2 hover:bg-secondary"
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
                            className="focus-visible:focus-flat-inset block rounded-md px-3 py-2 text-body-sm text-muted-c outline-offset-2 hover:bg-secondary hover:text-text"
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
                  className="focus-visible:focus-flat-inset block rounded-md px-3 py-3 text-body font-medium text-text outline-offset-2 hover:bg-secondary"
                >
                  {locale === "bn" ? item.labelBn : item.labelEn}
                </Link>
              ))}
              <Link
                href="/products?sale=1"
                onClick={() => setMenuOpen(false)}
                className="focus-visible:focus-flat-inset block rounded-md px-3 py-3 text-body font-semibold text-accent-700 outline-offset-2 hover:bg-secondary"
              >
                {t("sale")}
              </Link>
              <Link
                href="/wishlist"
                onClick={() => setMenuOpen(false)}
                className="focus-visible:focus-flat-inset block rounded-md px-3 py-3 text-body font-medium text-text outline-offset-2 hover:bg-secondary"
              >
                {t("wishlist")}
              </Link>
              <Link
                href="/account"
                onClick={() => setMenuOpen(false)}
                className="focus-visible:focus-flat-inset block rounded-md px-3 py-3 text-body font-medium text-text outline-offset-2 hover:bg-secondary"
              >
                {t("account")}
              </Link>
              <div className="flex items-center justify-between px-3 py-2">
                <LanguageSwitcher />
                <ThemeToggle
                  initial={initialTheme}
                  labels={{ toDark: t("themeToDark"), toLight: t("themeToLight") }}
                  variant="row"
                  className="w-auto"
                />
              </div>
            </div>
          </nav>
        </SheetContent>
      </Sheet>
    </>
  );
}
