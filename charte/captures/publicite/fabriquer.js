// Fabrique les visuels publicitaires à partir des pages HTML :
//   affiche.html → affiche-ficheo.jpg (2428 px de large)   statut.html → statut-whatsapp.jpg (1080 × 1920)   carre.html → carre-facebook.jpg (1080 × 1080)
const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch();
  for (const [page, sortie, l, h, echelle] of [["affiche.html", "affiche-ficheo.jpg", 1214, 800, 2], ["statut.html", "statut-whatsapp.jpg", 1080, 1920, 1], ["carre.html", "carre-facebook.jpg", 1080, 1080, 1]]) {
    const p = await b.newPage({ viewport: { width: l, height: h }, deviceScaleFactor: echelle });
    await p.goto("file://" + __dirname + "/" + page); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
    await p.screenshot({ path: __dirname + "/" + sortie, fullPage: page === "affiche.html", type: "jpeg", quality: 92 }); await p.close();
  }
  await b.close();
})();
