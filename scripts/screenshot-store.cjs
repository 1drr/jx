/* Full-page screenshots of the storefront at 360/768/1280 (light default).
 * Usage: node scripts/screenshot-store.js <baseUrl> <outDir>
 * Produces <page>-<width>.png files for the art-director review.
 */
const { chromium } = require("playwright");

const BASE = process.argv[2] ?? "http://localhost:8787";
const OUT = process.argv[3] ?? "/tmp/shots";
const WIDTHS = [360, 768, 1280];

// Listing page is the entry for finding a live product slug.
async function firstProductUrl(page) {
  await page.goto(`${BASE}/en/products`, { waitUntil: "networkidle" });
  const link = page
    .locator('a[href^="/en/products/"]:visible, a[href^="/en/p/"]:visible')
    .first();
  await link.waitFor({ timeout: 15000 });
  return link.getAttribute("href");
}

(async () => {
  const fs = require("fs");
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  const ctx = await browser.newContext({
    viewport: { width: 1280, height: 900 },
    colorScheme: "light",
  });
  const page = await ctx.newPage();

  const productHref = await firstProductUrl(page);
  const pages = [
    ["home", `${BASE}/en`],
    ["listing", `${BASE}/en/products`],
    ["product", `${BASE}${productHref}`],
    ["cart", `${BASE}/en/cart`],
    ["checkout", `${BASE}/en/checkout`],
  ];

  for (const [name, url] of pages) {
    for (const w of WIDTHS) {
      await page.setViewportSize({ width: w, height: 900 });
      try {
        await page.goto(url, { waitUntil: "networkidle", timeout: 30000 });
      } catch {
        await page.goto(url, { waitUntil: "load", timeout: 30000 });
      }
      // Trigger below-the-fold lazy images by walking the page, then wait
      // for every image to decode before shooting.
      await page.evaluate(async () => {
        const step = window.innerHeight;
        for (let y = 0; y < document.body.scrollHeight; y += step) {
          window.scrollTo(0, y);
          await new Promise((r) => setTimeout(r, 140));
        }
        window.scrollTo(0, 0);
      });
      await page
        .waitForFunction(
          () => [...document.images].every((i) => i.complete),
          { timeout: 15000 },
        )
        .catch(() => {});
      await page.waitForTimeout(900);
      await page.screenshot({
        path: `${OUT}/${name}-${w}.png`,
        fullPage: true,
      });
      console.log(`✓ ${name}-${w}.png`);
    }
  }
  await browser.close();
})();
