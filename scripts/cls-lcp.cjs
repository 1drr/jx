/* Layout-shift + LCP proxy for the retail quality gate.
 * Usage: node scripts/cls-lcp.cjs <base> — walks home / PDP / listing,
 * reports CLS and LCP per page (Lighthouse-style budgets: CLS < 0.1,
 * LCP < 2.5s on a throttled-ish local preview). */
const { chromium } = require("playwright");

const BASE = process.argv[2] ?? "http://localhost:8787";

async function measure(browser, url, viewport) {
  const page = await browser.newPage({ viewport });
  await page.addInitScript(() => {
    window.__cls = 0;
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) {
        if (!e.hadRecentInput) window.__cls += e.value;
      }
    }).observe({ type: "layout-shift", buffered: true });
    window.__lcp = 0;
    new PerformanceObserver((list) => {
      const entries = list.getEntries();
      const last = entries[entries.length - 1];
      if (last) window.__lcp = last.renderTime || last.loadTime;
    }).observe({ type: "largest-contentful-paint", buffered: true });
  });
  await page.goto(url, { waitUntil: "load", timeout: 30000 });
  await page.waitForTimeout(2500);
  const m = await page.evaluate(() => ({
    cls: Math.round((window.__cls ?? 0) * 1000) / 1000,
    lcp: Math.round((window.__lcp ?? 0)),
  }));
  await page.close();
  return m;
}

(async () => {
  const browser = await chromium.launch();
  const productHref = await (async () => {
    const p = await browser.newPage();
    await p.goto(`${BASE}/en/products`, { waitUntil: "load" });
    const href = await p
      .locator('a[href^="/en/products/"]:visible')
      .first()
      .getAttribute("href");
    await p.close();
    return href;
  })();

  const targets = [
    ["home", `${BASE}/en`],
    ["listing", `${BASE}/en/products`],
    ["product", `${BASE}${productHref}`],
  ];
  let pass = true;
  for (const [name, url] of targets) {
    const m = await measure(browser, url, { width: 360, height: 800 });
    const ok = m.cls < 0.1 && m.lcp < 2500;
    pass = pass && ok;
    console.log(`${ok ? "✓" : "✗"} ${name}: CLS=${m.cls} LCP=${m.lcp}ms (mobile 360)`);
  }
  await browser.close();
  process.exit(pass ? 0 : 1);
})();
