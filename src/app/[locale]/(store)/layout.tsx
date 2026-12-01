import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { CartProvider } from "@/features/cart/cart-context";
import { CartDrawer } from "@/features/cart/cart-drawer";
import { QuickSizeSheet } from "@/features/cart/quick-size-sheet";
import { AnnouncementBar } from "@/features/store/announcement-bar";
import { StoreFooter } from "@/features/store/footer/store-footer";
import { StoreHeader } from "@/features/store/header/store-header";
import { BottomNav } from "@/features/store/nav/bottom-nav";
import { getStoreSettings } from "@/features/store/data";
import { getHomeCategories, getNewArrivals } from "@/features/home/queries";
import { routing, type Locale } from "@/i18n/routing";

/** Mega-menu featured tiles: two newest featured products (best-effort). */
async function MegaMenuTiles() {
  const products = await getNewArrivals();
  return products.slice(0, 2);
}

/**
 * Storefront shell: announcement bar → sticky header (mega menu / mobile
 * drawer) → content → footer, plus the mobile bottom nav and the cart
 * (adaptive drawer) + quick-size sheets. Everything content-visible is
 * settings/catalog driven; the shell itself stays chrome.
 *
 * Dynamic on purpose: the segment reads D1 (settings/categories) on every
 * page, data is memoized in KV (features/store/data + features/home/queries,
 * 5-min TTL), and build-time prerendering is disabled because the adapter's
 * SSG fallback spawns (and leaks) a miniflare per prerendered page — OOM on
 * small build boxes.
 */
export const dynamic = "force-dynamic";

export default async function StoreLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  if (!hasLocale(routing.locales, rawLocale)) notFound();
  const locale = rawLocale as Locale;
  setRequestLocale(locale);

  const [settings, categoryGroups, tiles] = await Promise.all([
    getStoreSettings(),
    getHomeCategories(),
    MegaMenuTiles(),
  ]);

  const navCategories = categoryGroups.map(({ category, children }) => ({
    category: { slug: category.slug, nameBn: category.nameBn, nameEn: category.nameEn },
    children: children.map((c) => ({
      slug: c.slug,
      nameBn: c.nameBn,
      nameEn: c.nameEn,
    })),
  }));

  return (
    <CartProvider>
      <div className="flex min-h-dvh flex-col">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[var(--z-max)] focus:rounded-tile focus:border focus:bg-background focus:px-4 focus:py-2"
        >
          Skip to content
        </a>
        {/* Announcement scrolls away; the header below is sticky. */}
        <AnnouncementBar settings={settings} />
        <StoreHeader
          categories={navCategories}
          featured={tiles.map((p) => ({
            slug: p.slug,
            nameBn: p.nameBn,
            nameEn: p.nameEn,
            imageKey: p.imageKey,
          }))}
          shopNameBn={settings.shopNameBn}
          shopNameEn={settings.shopNameEn}
        />
        <main
          id="main"
          className="flex-1 pb-[calc(env(safe-area-inset-bottom)+1rem)] lg:pb-0"
        >
          {children}
        </main>
        <StoreFooter settings={settings} />
        <BottomNav />
        <CartDrawer />
        <QuickSizeSheet />
      </div>
    </CartProvider>
  );
}
