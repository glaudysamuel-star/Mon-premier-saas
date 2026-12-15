// Rendu du visuel en PNG (1080 × 1350) : node rendu.js
const { chromium } = require("playwright"), path = require("path");
(async () => {
  const nav = await chromium.launch();
  const p = await nav.newPage({ viewport: { width: 1080, height: 1350 } });
  await p.goto("file://" + path.join(__dirname, "visuel.html")); await p.waitForTimeout(800);
  await p.screenshot({ path: path.join(__dirname, "ficheo-promo-noel.png") });
  await nav.close();
})();
