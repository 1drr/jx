import { expect, test } from "@playwright/test";

// Golden path smoke: home renders D1 products, PDP shows variant stock,
// and the no-horizontal-scroll rule holds in both viewports.
test("storefront home lists D1 products", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  // Seeded products appear (Bangla default)
  await expect(page.getByText("আরবান রানার")).toBeVisible();
});

test("PDP shows per-variant stock status", async ({ page }) => {
  await page.goto("/products/urban-runner");
  await expect(page.getByText("Black / 40")).toBeVisible();
  // White / 40 is seeded with 0 stock
  await expect(page.getByText("Out of stock").first()).toBeVisible();
});

test("no horizontal scroll at mobile width", async ({ page }) => {
  await page.goto("/");
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});
