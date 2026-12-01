// Hide-map: hide each home-page section one at a time; report doc scrollWidth.
const { chromium } = require("playwright");

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 375, height: 812 }, locale: "bn-BD" });
  await page.goto("http://localhost:8787/", { waitUntil: "networkidle" });
  const map = await page.evaluate(() => {
    const root = document.documentElement;
    const out = [];
    const sections = [
      ...document.querySelectorAll("main > div > section, main > div > [aria-labelledby]"),
      document.querySelector("header"),
      document.querySelector("footer"),
      document.querySelector('[aria-label="স্টোর নেভিগেশন"].fixed'),
    ].filter(Boolean);
    for (const el of sections) {
      const prev = el.style.display;
      el.style.display = "none";
      const w = root.scrollWidth;
      el.style.display = prev;
      out.push(
        `${el.tagName}[${String(el.getAttribute("aria-labelledby") ?? el.getAttribute("aria-label") ?? el.className).slice(0, 30)}] hide→${w}`,
      );
    }
    return { docW: root.scrollWidth, out };
  });
  console.log(map.docW);
  for (const l of map.out) console.log(" ", l);
  await browser.close();
})();
