"use client";

import { useTranslations } from "next-intl";
import { Home, Search, ShoppingCart, Store, UserRound } from "lucide-react";
import { Link, usePathname } from "@/i18n/routing";
import { cn } from "@/lib/utils";
import { useCart } from "@/features/cart/cart-context";

/**
 * Mobile sticky bottom navigation (Home, Shop, Search, Cart, Account).
 * Fixed bar with safe-area padding; hidden ≥ lg where the header nav owns
 * navigation. Cart badge mirrors the live cart count.
 */
export function BottomNav() {
  const t = useTranslations("nav");
  const pathname = usePathname();
  const { count, openCart } = useCart();

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  const item = (
    label: string,
    href: string,
    Icon: typeof Home,
    active: boolean,
    badge?: number,
    onClick?: () => void,
  ) => {
    const content = (
      <>
        <span className="relative">
          <Icon className="size-5" aria-hidden="true" />
          {badge != null && badge > 0 && (
            <span
              aria-hidden="true"
              className="absolute -right-2 -top-1.5 flex size-4 min-w-4 items-center justify-center rounded-full border border-accent-700/40 bg-accent-500 px-0.5 text-[0.5625rem] font-bold leading-none text-primary-foreground tabular-nums"
            >
              {badge > 9 ? "9+" : badge}
            </span>
          )}
        </span>
        <span className="text-[0.6875rem] leading-tight">{label}</span>
      </>
    );
    const className = cn(
      "flex min-h-11 flex-1 flex-col items-center justify-center gap-0.5 px-1 pt-1.5 pb-1 outline-offset-[-2px] transition-colors duration-150",
      active ? "text-accent-700" : "text-muted-c hover:text-text",
    );
    if (onClick) {
      return (
        <button key={href} type="button" className={cn(className, "cursor-pointer")} onClick={onClick}>
          {content}
          <span className="sr-only">{label}</span>
        </button>
      );
    }
    return (
      <Link key={href} href={href} className={className} aria-current={active ? "page" : undefined}>
        {content}
      </Link>
    );
  };

  return (
    <nav
      aria-label={t("storeNav")}
      className="fixed inset-x-0 bottom-0 z-[var(--z-sticky)] grid grid-cols-5 border-t bg-surface-raised pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      {item(t("home"), "/", Home, isActive("/"))}
      {item(t("shop"), "/products", Store, isActive("/products"))}
      {item(t("searchLabel"), "/search", Search, isActive("/search"))}
      {item(t("cart"), "#cart", ShoppingCart, false, count, () => openCart())}
      {item(t("account"), "/account", UserRound, isActive("/account"))}
    </nav>
  );
}
