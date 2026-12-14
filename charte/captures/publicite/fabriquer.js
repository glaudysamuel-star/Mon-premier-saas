// Fabrique affiche-ficheo.jpg à partir de affiche.html (photo + bande bleue avec logo et slogan)
const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1214, height: 800 }, deviceScaleFactor: 2 });
  await p.goto("file://" + __dirname + "/affiche.html"); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
  await p.screenshot({ path: __dirname + "/affiche-ficheo.jpg", fullPage: true, type: "jpeg", quality: 92 }); await b.close();
})();
