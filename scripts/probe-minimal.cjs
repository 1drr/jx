// Minimal repro: same class pattern as the category snap row.
const { chromium } = require("playwright");
const html = `<!doctype html><html><head><style>
  .wrap{max-width:1152px;margin:0 auto;padding:16px}
  ul{-webkit-margin-start:-16px;margin-inline:-16px;display:flex;gap:12px;overflow-x:auto;padding-inline:16px;padding-bottom:8px;list-style:none;margin-block:24px 0}
  li{flex-shrink:0;width:144px;height:180px;border:1px solid #ccc}
</style></head><body>
<div style="min-height:100dvh;display:flex;flex-direction:column">
  <main style="flex:1">
    <div class="wrap"><ul>
      ${Array.from({length:6},(_,i)=>`<li>tile ${i}</li>`).join("")}
    </ul></div>
  </main>
</div>
</body></html>`;

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 375, height: 812 } });
  await page.setContent(html);
  const r = await page.evaluate(() => ({
    vw: document.documentElement.clientWidth,
    docW: document.documentElement.scrollWidth,
    bodyW: document.body.scrollWidth,
  }));
  console.log(r);
  await browser.close();
})();
