import { expect, test, type Page } from "@playwright/test";

/**
 * Storefront shell + home page smoke (mobile-first).
 * DB-dependent assertions are derived at runtime from the variants API so
 * the suite survives seed changes.
 */

const BOTTOM_NAV = "nav.fixed";

async function firstVariant(page: Page) {
  const res = await page.request.get("/api/products/urban-runner/variants");
  expect(res.ok()).toBeTruthy();
  const data = (await res.json()) as {
    variants: { size: string; colorName: string; stock: string }[];
  };
  const inStock = data.variants.find((v) => v.stock !== "out");
  expect(inStock, "urban-runner has an in-stock variant").toBeTruthy();
  return inStock!;
}

test("home renders hero, categories, arrivals and best sellers", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  // Sections stream in per-Suspense; on a cold worker (fresh CI runner)
  // the first full render can take several seconds — allow for it.
  await expect(page.getByText("আরবান রানার").first()).toBeVisible({ timeout: 20000 });
  await expect(page.getByRole("heading", { name: "বেস্ট সেলার" })).toBeVisible({ timeout: 20000 });
  await expect(page.getByRole("heading", { name: "নতুন আগমন" })).toBeVisible({ timeout: 20000 });
  // Announcement bar (free-delivery threshold) — admin-editable
  await expect(page.getByText(/ডেলিভারি ফ্রি|Free delivery/).first()).toBeVisible();
});

test("mobile bottom nav is visible with safe-area bar; desktop hides it", async ({ page }) => {
  await page.goto("/");
  const nav = page.locator(BOTTOM_NAV);
  if ((page.viewportSize()?.width ?? 0) >= 1024) {
    await expect(nav).toBeHidden();
  } else {
    await expect(nav).toBeVisible();
    // The cart tile now navigates to the full cart page (drawer stays
    // reachable from the header icon).
    await expect(nav.getByRole("link", { name: "কার্ট" })).toBeVisible();
  }
});

test("mobile hamburger opens the full-height category drawer", async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 0) >= 1024, "drawer is a mobile-only affordance");
  await page.goto("/");
  await page.getByRole("button", { name: "মেনু খুলুন" }).click();
  await expect(page.getByText("ক্যাটাগরি দেখুন")).toBeVisible();
  await expect(page.getByRole("link", { name: /স্নিকার্স|ফরমাল জুতা|স্যান্ডেল/ }).first()).toBeVisible();
});

test("desktop mega menu lists categories and featured tiles", async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 0) < 1024, "mega menu is desktop-only");
  await page.goto("/");
  await page.getByRole("button", { name: "শপ" }).hover();
  await expect(page.getByText("বাছাইকৃত")).toBeVisible();
  await expect(page.getByRole("link", { name: "স্নিকার্স" }).first()).toBeVisible();
});

test("quick choose-size flow adds a line and updates cart badges", async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 0) >= 640, "choose-size button is mobile-only");
  await firstVariant(page); // sanity: the product has an in-stock variant via API
  await page.goto("/");
  const card = page.locator("article", { hasText: "আরবান রানার" }).first();
  await expect(card).toBeVisible({ timeout: 20000 }); // cold-worker stream
  await card.getByRole("button", { name: "সাইজ বাছুন" }).click();

  // The sheet enables the sizes that are in stock for its default color —
  // pick any enabled UK size (which exact one depends on admin-editable stock).
  const sizeButton = page.getByRole("dialog").locator("button:enabled", { hasText: /UK \d/ }).first();
  await expect(sizeButton).toBeVisible();
  await sizeButton.click();
  await page.getByRole("button", { name: "কার্টে যোগ করুন" }).click();

  // Cart drawer opens with the line and the count badge shows 1
  await expect(page.getByText("আপনার কার্ট")).toBeVisible();
  await expect(page.getByText(/সাবটোটাল|Subtotal/)).toBeVisible();
  await expect(page.locator("header").getByText(/^1$/, { exact: true })).toBeVisible();
});

test("search sheet opens on mobile and search page returns results", async ({ page }) => {
  await page.goto("/");
  if ((page.viewportSize()?.width ?? 0) < 768) {
    await page.getByRole("button", { name: "প্রোডাক্ট খুঁজুন" }).click();
    await expect(page.getByText("জনপ্রিয় সার্চ")).toBeVisible();
    await page.keyboard.press("Escape");
  }
  await page.goto("/search?q=%E0%A6%B8%E0%A7%8D%E0%A6%A8%E0%A6%BF%E0%A6%95%E0%A6%BE%E0%A6%B0%E0%A7%8D%E0%A6%B8");
  await expect(page.getByText(/টি প্রোডাক্ট পাওয়া গেছে/)).toBeVisible();
});

test("PDP lists per-variant color/size rows", async ({ page }) => {
  const variant = await firstVariant(page);
  await page.goto("/products/urban-runner");
  // The retail buy box: a color swatch (aria-labeled) and a size grid
  // button per variant size, with live stock states.
  await expect(page.getByRole("button", { name: variant.colorName })).toBeVisible();
  await expect(page.getByRole("button", { name: variant.size, exact: true }).first()).toBeVisible();
});

test("language switcher flips to English and back", async ({ page }) => {
  await page.goto("/");
  // The switcher lives in the utility bar (≥md) and in the category
  // drawer on mobile — open the drawer first there.
  if ((page.viewportSize()?.width ?? 0) < 768) {
    await page.getByRole("button", { name: "মেনু খুলুন" }).click();
  }
  await page.getByRole("button", { name: "ভাষা পরিবর্তন" }).click();
  await page.getByRole("menuitem", { name: /English/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Best sellers" })).toBeVisible({ timeout: 20000 });
});

test("no horizontal scroll at mobile width", async ({ page }) => {
  await page.goto("/");
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});
