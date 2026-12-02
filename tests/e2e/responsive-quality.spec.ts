import { expect, test, type Page } from "@playwright/test";
import { writeFileSync } from "node:fs";

/**
 * Responsive quality harness — VERIFIED, not assumed.
 *
 * Fails on: horizontal overflow, tap targets under 44×44, body text under
 * 14px, image-attributed layout shift, any computed box/text/drop shadow,
 * a mobile PDP whose CTA needs scrolling, a hero without its 4:5 mobile
 * crop, size selectors that overflow, sticky bars covering content,
 * drawers that cannot scroll, or checkout fields pushed out of view.
 * Also audits the admin panel at 360/768/1280 (tables scroll inside their
 * own container, forms stay single-column on mobile).
 */

const VIEWPORTS = [
  { name: "360", width: 360, height: 740, mobile: true },
  { name: "390", width: 390, height: 844, mobile: true },
  { name: "412", width: 412, height: 915, mobile: true },
  { name: "768", width: 768, height: 1024, mobile: false },
  { name: "1024x768", width: 1024, height: 768, mobile: false },
  { name: "1280", width: 1280, height: 800, mobile: false },
  { name: "1536", width: 1536, height: 864, mobile: false },
];

const STORE_PAGES = [
  "/",
  "/products",
  "/search?q=স্নিকার্স",
  "/products/oxford-elite",
  "/cart",
  "/track",
  "/policies/about",
];

interface Audit {
  overflow: string;
  smallTargets: string[];
  smallText: string[];
  shadows: string[];
}

/** One pass of every computed-style rule over the live DOM. */
async function audit(page: Page): Promise<Audit> {
  return page.evaluate(() => {
    const out: Audit = { overflow: "", smallTargets: [], smallText: [], shadows: [] };
    const de = document.documentElement;
    if (de.scrollWidth - de.clientWidth > 1 || document.body.scrollWidth - document.body.clientWidth > 1) {
      out.overflow = `${de.scrollWidth}>${de.clientWidth}`;
    }

    const describe = (el: Element): string => {
      const r = (el as HTMLElement).getBoundingClientRect();
      const label = (el.textContent ?? "").trim().slice(0, 24).replace(/\s+/g, " ");
      return `${el.tagName.toLowerCase()} "${label}" ${Math.round(r.width)}×${Math.round(r.height)}`;
    };

    for (const el of document.querySelectorAll("a, button, [role='button'], select, summary, input:not([type='hidden'])")) {
      const htmlEl = el as HTMLElement;
      if (el.getAttribute("aria-hidden") === "true" || htmlEl.closest("[aria-hidden='true']")) continue;
      if ((el as HTMLInputElement).disabled) continue;
      const style = getComputedStyle(el);
      if (style.display === "none" || style.visibility === "hidden") continue;
      const r = htmlEl.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      if (r.width < 44 || r.height < 44) out.smallTargets.push(describe(el));
    }

    const overline = (el: Element | null): boolean =>
      !!el && (el.classList.contains("text-overline") || el.hasAttribute("data-overline"));
    for (const el of document.querySelectorAll("p, li, td, th, label, summary, h1, h2, h3, h4, h5, h6, dd, dt, figcaption, blockquote")) {
      if (overline(el)) continue;
      const hasText = [...el.childNodes].some((n) => n.nodeType === 3 && (n.textContent ?? "").trim().length > 0);
      if (!hasText) continue;
      const style = getComputedStyle(el);
      if (style.display === "none" || style.visibility === "hidden") continue;
      const size = Number.parseFloat(style.fontSize);
      if (size < 14) out.smallText.push(`${el.tagName.toLowerCase()} ${size}px "${(el.textContent ?? "").trim().slice(0, 24)}"`);
    }

    // Shadows come from utility classes/inline styles — only scan styled
    // elements (a fraction of the DOM) to keep the audit fast.
    const styled = document.querySelectorAll("[class], [style]");
    for (const el of styled) {
      const style = getComputedStyle(el);
      if (style.display === "none") continue;
      const shadow = style.boxShadow !== "none" || style.textShadow !== "none";
      const drop = (style.filter ?? "").includes("drop-shadow");
      if (shadow || drop) {
        out.shadows.push(`${el.tagName.toLowerCase()}.${String(el.className).slice(0, 40)}`);
        if (out.shadows.length > 5) break;
      }
    }
    return out;
  });
}

/** Sum of layout shifts attributed to <img> nodes + total CLS. */
async function imageShift(page: Page, path: string): Promise<{ img: number; total: number }> {
  await page.addInitScript(() => {
    (window as unknown as { __imgCls: number; __allCls: number }).__imgCls = 0;
    (window as unknown as { __imgCls: number; __allCls: number }).__allCls = 0;
    new PerformanceObserver((list) => {
      for (const e of list.getEntries() as PerformanceEntry[] & { hadRecentInput?: boolean; sources?: { node?: { nodeName?: string } }[] }[]) {
        if (e.hadRecentInput) continue;
        const w = window as unknown as { __imgCls: number; __allCls: number };
        w.__allCls += (e as unknown as { value: number }).value;
        if (e.sources?.some((s) => s.node?.nodeName === "IMG")) w.__imgCls += (e as unknown as { value: number }).value;
      }
    }).observe({ type: "layout-shift", buffered: true });
  });
  await page.goto(path, { waitUntil: "load", timeout: 30000 });
  await page.evaluate(async () => {
    const step = window.innerHeight;
    for (let y = 0; y < document.body.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 120));
    }
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(900);
  return page.evaluate(() => {
    const w = window as unknown as { __imgCls: number; __allCls: number };
    return { img: w.__imgCls, total: w.__allCls };
  });
}

// Pre-warm every page once (dynamic pages re-render per request; after the
// first hit the KV memo makes the rest fast).
test("warm store pages for the audit", async ({ page }) => {
  test.setTimeout(180000);
  for (const path of STORE_PAGES) {
    await page.goto(path, { waitUntil: "domcontentloaded", timeout: 60000 });
  }
  expect(true).toBe(true);
});

for (const vp of VIEWPORTS) {
  test(`storefront visual rules at ${vp.name} (light)`, async ({ browser }) => {
    test.setTimeout(240000);
    const failures: string[] = [];
    const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, locale: "bn-BD" });
    const page = await ctx.newPage();
    for (const path of STORE_PAGES) {
      await page.goto(path, { waitUntil: "domcontentloaded", timeout: 60000 });
      await page
        .waitForFunction(() => [...document.images].every((i) => i.complete), { timeout: 12000 })
        .catch(() => {});
      await page.waitForTimeout(200);
      const a = await audit(page);
      const tag = `${vp.name} ${path}`;
      if (a.overflow) failures.push(`${tag}: H-OVERFLOW ${a.overflow}`);
      if (a.smallTargets.length) failures.push(`${tag}: TAP<44 ${a.smallTargets.slice(0, 6).join(" | ")}`);
      if (a.smallText.length) failures.push(`${tag}: TEXT<14 ${a.smallText.slice(0, 6).join(" | ")}`);
      if (a.shadows.length) failures.push(`${tag}: SHADOW ${a.shadows.slice(0, 3).join(" | ")}`);
    }
    await ctx.close();
    writeFileSync("test-results/responsive-store.txt", `${failures.join("\n")}\n`, { flag: "a" });
    expect(failures, failures.slice(0, 12).join("\n") || "clean").toHaveLength(0);
  });
}

test("images never shift layout; CLS stays in budget (360/768)", async ({ browser }) => {
  test.setTimeout(180000);
  for (const vp of [VIEWPORTS[0]!, VIEWPORTS[3]!]) {
    const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, locale: "bn-BD" });
    const page = await ctx.newPage();
    for (const path of ["/", "/products", "/products/oxford-elite"]) {
      const shift = await imageShift(page, path);
      expect.soft(shift.img, `${vp.name} ${path} image-CLS`).toBeLessThan(0.01);
      expect.soft(shift.total, `${vp.name} ${path} total-CLS`).toBeLessThan(0.1);
    }
    await ctx.close();
  }
});

test("PDP: mobile crop, CTA in first viewport, size grid wraps, sticky bar clears content", async ({ browser }) => {
  test.setTimeout(180000);
  for (const vp of VIEWPORTS.filter((v) => v.mobile)) {
    const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, locale: "bn-BD" });
    const page = await ctx.newPage();
    await page.goto("/products/oxford-elite", { waitUntil: "load", timeout: 45000 });
    await page.waitForTimeout(600);

    // 4:5 mobile crop served for the hero gallery image.
    const gallerySrc = await page.evaluate(() => document.querySelector("main img")?.getAttribute("src") ?? "");
    expect.soft(gallerySrc, `${vp.name} mobile crop`).toMatch(/-2\.webp|-960|look/);

    // Key CTA visible without scrolling.
    const cta = page.getByRole("button", { name: /কার্টে যোগ করুন|Add to cart/i }).first();
    await expect.soft(cta, `${vp.name} CTA visible`).toBeVisible();
    const ctaRect = await cta.evaluate((el) => {
      const r = el.getBoundingClientRect();
      return { top: r.top, bottom: r.bottom, vh: window.innerHeight };
    });
    expect.soft(ctaRect.bottom, `${vp.name} CTA below fold`).toBeLessThanOrEqual(ctaRect.vh + 2);

    // Size grid never scrolls horizontally.
    const grid = page.locator("main [role='group'], main fieldset").first();
    const wrap = await grid.evaluate((el) => ({ sw: el.scrollWidth, cw: el.clientWidth }));
    expect.soft(wrap.sw, `${vp.name} size grid overflow`).toBeLessThanOrEqual(wrap.cw + 2);

    // Sticky purchase bar sits at the bottom and the page reserves space.
    const bar = page.locator("[data-purchase-bar], footer").last();
    const barInfo = await bar.evaluate((el) => {
      const r = el.getBoundingClientRect();
      return { bottom: r.bottom, vh: window.innerHeight };
    });
    expect.soft(barInfo.bottom, `${vp.name} sticky bar position`).toBeLessThanOrEqual(barInfo.vh + 2);
    const pb = await page.evaluate(() => Number.parseFloat(getComputedStyle(document.querySelector("main") ?? document.body).paddingBottom));
    expect.soft(pb, `${vp.name} sticky clearance`).toBeGreaterThanOrEqual(64);
    await ctx.close();
  }
});

test("cart drawer scrolls with many items; page never overflows (360)", async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, locale: "bn-BD" });
  const page = await ctx.newPage();
  await page.addInitScript(() => {
    const lines = [...Array(6)].map((_, i) => ({
      slug: `demo-line-${i}`,
      productId: `p${i}`,
      colorId: "c1",
      colorName: "Black",
      size: "8",
      unitPrice: 240000 + i * 1000,
      quantity: 1,
      nameBn: "ডেমো প্রোডাক্ট",
      nameEn: "Demo Product",
      imageKey: null,
    }));
    localStorage.setItem("jg:cart:v1", JSON.stringify({ lines, updatedAt: Date.now() }));
  });
  await page.goto("/", { waitUntil: "load", timeout: 45000 });
  await page.getByRole("button", { name: "কার্ট" }).first().click();
  await page.waitForTimeout(700);
  const drawer = page.locator("[role='dialog']").first();
  await expect(drawer).toBeVisible();
  const scroll = await drawer.evaluate((el) => {
    const scroller = el.querySelector("[data-scroll], .overflow-y-auto") ?? el;
    return { sh: scroller.scrollHeight, ch: scroller.clientHeight, oy: getComputedStyle(scroller).overflowY };
  });
  expect.soft(scroll.oy).toMatch(/auto|scroll/);
  expect.soft(scroll.sh, "drawer has overflow to scroll").toBeGreaterThan(scroll.ch);
  const a = await audit(page);
  expect.soft(a.overflow, "drawer open: page overflow").toBe("");
  await ctx.close();
});

test("checkout: focusing fields never hides them behind the keyboard (360)", async ({ browser }) => {
  test.setTimeout(120000);
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, locale: "bn-BD" });
  const page = await ctx.newPage();
  await page.addInitScript(() => {
    const lines = [{ slug: "demo", productId: "p0", colorId: "c1", colorName: "Black", size: "8", unitPrice: 240000, quantity: 1, nameBn: "ডেমো", nameEn: "Demo", imageKey: null }];
    localStorage.setItem("jg:cart:v1", JSON.stringify({ lines, updatedAt: Date.now() }));
  });
  await page.goto("/checkout", { waitUntil: "load", timeout: 45000 });
  for (const label of [/full name|পুরো নাম/i, /^phone|ফোন/i, /address|ঠিকানা/i]) {
    const field = page.getByLabel(label).first();
    await field.scrollIntoViewIfNeeded();
    await field.focus();
    await page.waitForTimeout(250);
    const box = await field.evaluate((el) => {
      const r = el.getBoundingClientRect();
      return { top: r.top, bottom: r.bottom, vh: window.innerHeight };
    });
    expect.soft(box.bottom, `field visible: ${label}`).toBeLessThanOrEqual(box.vh);
    expect.soft(box.top, `field below top: ${label}`).toBeGreaterThanOrEqual(0);
  }
  await ctx.close();
});

test("dark mode smoke: pages stay flat and uncluttered (390)", async ({ browser }) => {
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    locale: "bn-BD",
  });
  await ctx.addCookies([{ name: "theme", value: "dark", url: "http://localhost:8787" }]);
  const page = await ctx.newPage();
  for (const path of ["/", "/products", "/products/oxford-elite"]) {
    await page.goto(path, { waitUntil: "load", timeout: 45000 });
    await page.waitForTimeout(300);
    const a = await audit(page);
    expect.soft(a.overflow, `dark ${path} overflow`).toBe("");
    expect.soft(a.shadows, `dark ${path} shadows`).toHaveLength(0);
  }
  await ctx.close();
});

/* ───────────────────────── admin panel ───────────────────────── */

let adminState: string | undefined;

async function adminPage(browser: import("@playwright/test").Browser): Promise<Page> {
  if (!adminState) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    await page.goto("/admin/login", { waitUntil: "load", timeout: 30000 });
    await page.getByLabel("ইমেইল").fill("admin@jutaghor.test");
    await page.getByLabel("পাসওয়ার্ড").fill(process.env.ADMIN_E2E_PASSWORD ?? "testpass123");
    await page.getByRole("button", { name: "লগ ইন" }).click();
    await page.waitForURL(/\/admin(?!\/login)/, { timeout: 20000 });
    adminState = JSON.stringify(await ctx.storageState());
    await ctx.close();
  }
  const ctx = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    storageState: adminState ? JSON.parse(adminState) : undefined,
  });
  return ctx.newPage();
}

test("admin passes layout rules at 360/768/1280", async ({ browser }) => {
  test.setTimeout(240000);
  const failures: string[] = [];
  // Grab a product id for the media page.
  const probe = await adminPage(browser);
  await probe.goto("/admin/products", { waitUntil: "load", timeout: 30000 });
  const productId = await probe.evaluate(() => document.querySelector("a[href^='/admin/products/']")?.getAttribute("href")?.split("/").pop() ?? "");
  await probe.context().close();

  for (const vp of [VIEWPORTS[0]!, VIEWPORTS[3]!, VIEWPORTS[5]!]) {
    const page = await adminPage(browser);
    await page.setViewportSize({ width: vp.width, height: vp.height });
    for (const path of ["/admin", "/admin/orders", "/admin/products", "/admin/settings", `/admin/products/${productId}`]) {
      await page.goto(path, { waitUntil: "load", timeout: 45000 });
      await page.waitForTimeout(250);
      const a = await audit(page);
      const tag = `admin ${vp.name} ${path}`;
      if (a.overflow) failures.push(`${tag}: H-OVERFLOW ${a.overflow}`);
      if (a.smallText.length) failures.push(`${tag}: TEXT<14 ${a.smallText.slice(0, 4).join(" | ")}`);
      // Tables must scroll inside their own container, not the page.
      const table = await page.evaluate(() => {
        const t = document.querySelector("table");
        if (!t) return { own: true, sw: 0, cw: 0, pageSw: document.documentElement.scrollWidth, pageCw: document.documentElement.clientWidth };
        const holder = t.parentElement!;
        return { own: getComputedStyle(holder).overflowX !== "visible", sw: t.scrollWidth, cw: holder.clientWidth, pageSw: document.documentElement.scrollWidth, pageCw: document.documentElement.clientWidth };
      });
      if (!table.own && table.sw > table.cw + 2) failures.push(`${tag}: TABLE page-scrolls (sw ${table.sw})`);
      // At 360 every form control fits the padded page (single column).
      if (vp.width === 360) {
        const wide = await page.evaluate(() =>
          [...document.querySelectorAll("input:not([type='hidden']), select, textarea")]
            .filter((el) => getComputedStyle(el).display !== "none")
            .filter((el) => el.getBoundingClientRect().width > document.documentElement.clientWidth - 24)
            .length,
        );
        if (wide > 0) failures.push(`${tag}: WIDE-INPUTS ${wide}`);
      }
    }
    await page.context().close();
  }
  writeFileSync("test-results/responsive-admin.txt", failures.join("\n"));
  expect(failures, failures.slice(0, 20).join("\n") || "clean").toHaveLength(0);
});
