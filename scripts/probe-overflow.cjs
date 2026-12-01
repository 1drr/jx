// One-off probe: find elements wider than the viewport at 375px.
const { chromium } = require("playwright");

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 375, height: 812 }, locale: "bn-BD" });
  await page.goto("http://localhost:8787/", { waitUntil: "networkidle" });
  const wide = await page.evaluate(() => {
    const vw = document.documentElement.clientWidth;
    const doc = document.documentElement;
    const out = [];
    let maxEl = null;
    let maxRight = 0;
    for (const el of document.querySelectorAll("body *")) {
      const r = el.getBoundingClientRect();
      if (r.right > maxRight) {
        maxRight = r.right;
        maxEl = el;
      }
    }
    const chain = [];
    for (let a = maxEl; a && a.nodeType === 1; a = a.parentElement) {
      const s = getComputedStyle(a);
      chain.push(
        `${a.tagName}.${String(a.className).slice(0, 60)} ovX=${s.overflowX} w=${Math.round(a.getBoundingClientRect().width)}`,
      );
    }
    const detail = [];
    for (const el of [document.body, ...document.body.children, ...document.documentElement.children]) {
      if (el === document.body || el.parentElement === document.body || el.parentElement === document.documentElement) {
        const r = el.getBoundingClientRect();
        detail.push(
          `${el.tagName}.${String(el.className).slice(0, 50)} rect=[${Math.round(r.left)},${Math.round(r.right)}] scrollW=${el.scrollWidth} w=${Math.round(r.width)} pos=${getComputedStyle(el).position}`,
        );
      }
    }
    const scrollers = [...document.querySelectorAll("*")]
      .filter((el) => {
        const s = getComputedStyle(el);
        return /(auto|scroll)/.test(s.overflowX) && el.scrollWidth > el.clientWidth + 2;
      })
      .slice(0, 8)
      .map((el) => `${el.tagName}.${String(el.className).slice(0, 60)} scrollW=${el.scrollWidth} clientW=${el.clientWidth} rect=[${Math.round(el.getBoundingClientRect().left)},${Math.round(el.getBoundingClientRect().right)}]`);
    // Binary-search the culprit: hide subtrees one at a time, recursing into
    // whichever subtree keeps the document wide.
    const root = document.documentElement;
    const trail = [];
    let node = document.body;
    while (true) {
      const kids = [...node.children].filter((el) => el.tagName !== "SCRIPT");
      const offender = kids.find((el) => {
        const prev = el.style.display;
        el.style.display = "none";
        const next = root.scrollWidth;
        el.style.display = prev;
        return next <= root.clientWidth;
      });
      if (!offender) break;
      trail.push(
        `${offender.tagName}.${String(offender.className).slice(0, 70)} rect=[${Math.round(offender.getBoundingClientRect().left)},${Math.round(offender.getBoundingClientRect().right)}] scrollW=${offender.scrollWidth}`,
      );
      node = offender;
      if (trail.length > 12) break;
    }
    // Class bisect on the offender found above.
    const root2 = document.documentElement;
    const target = [...document.querySelectorAll("ul")].find((el) =>
      String(el.className).includes("snap-mandatory") && String(el.className).includes("gap-3"),
    );
    const trials = [];
    if (target) {
      const variants = {
        full: target.className,
        "no-snap": target.className.replace(/snap-x snap-mandatory/g, "").trim(),
        "no-negmx": target.className.replace(/-mx-4/g, "").trim(),
        "no-px": target.className.replace(/(?<!-)px-4/g, "").trim(),
      };
      for (const [label, cls] of Object.entries(variants)) {
        const prev = target.className;
        target.className = cls;
        trials.push(`${label} → docScrollW=${root2.scrollWidth}`);
        target.className = prev;
      }
    }
    return {
      vw,
      scrollW: root.scrollWidth,
      clientW: root.clientWidth,
      trail,
      trials,
      count: out.length,
    };
  });
  console.log(JSON.stringify(wide, null, 1));
  await browser.close();
})();
