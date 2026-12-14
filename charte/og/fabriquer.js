// Fabrique l'image d'aperçu des liens partagés (public/og.png, 1200 × 630) à partir de og.html
const { chromium } = require("playwright"), path = require("path");
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
  await p.goto("file://" + path.join(__dirname, "og.html")); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(800);
  await p.screenshot({ path: path.join(__dirname, "..", "..", "public", "og.png") }); await b.close();
})();
