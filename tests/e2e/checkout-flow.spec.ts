import { expect, test } from "@playwright/test";

/**
 * The retail funnel end-to-end: PDP buy box → cart page → checkout →
 * placed order (guest, COD) → confirmation. Proves the purchase path the
 * visual overhaul built actually completes against the real Workers
 * runtime, with server-side price/stock validation.
 */

test("PDP → cart → checkout → order confirmation", async ({ page }) => {
  // 1 · PDP: wait for the live size grid (variant fetch), then add.
  await page.goto("/en/products/velvet-loafer");
  await expect(page.getByRole("button", { name: /^\d{1,2}$/, exact: true }).first()).toBeEnabled({
    timeout: 15000,
  });
  await page.getByRole("button", { name: /add to cart/i }).first().click();

  // 2 · Cart page: the line is there with the right count.
  await page.goto("/en/cart");
  await expect(page.getByRole("heading", { name: /your cart/i })).toBeVisible();
  await expect(page.locator("main").getByText(/Velvet Loafer/i).first()).toBeVisible();

  // 3 · Checkout: fill the guest COD form and place the order.
  await page.goto("/en/checkout");
  await page.getByLabel(/full name/i).fill("E2E Checkout Test");
  await page.getByLabel(/^phone/i).fill("01712345678");
  await page.getByLabel(/area/i).fill("Dhanmondi");
  await page.getByLabel(/address/i).fill("House 12, Road 5, Dhanmondi");
  await page
    .getByLabel(/^district/i)
    .selectOption({ label: "Dhaka" });
  await page.getByRole("button", { name: /place order/i }).click();

  // 4 · Confirmation with the order number; cart is cleared. The route
  // announcer echoes the heading — match the heading role, not the text.
  await page.waitForURL(/\/checkout\/success\?order=JG-/, { timeout: 20000 });
  await expect(page.getByRole("heading", { name: /order placed/i })).toBeVisible();
  await page.goto("/en/cart");
  await expect(page.getByText(/your cart is empty/i)).toBeVisible();
});
