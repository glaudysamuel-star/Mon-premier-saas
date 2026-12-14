// Fabrique les visuels publicitaires à partir des pages HTML :
//   affiche.html → affiche-ficheo.jpg (2428 px de large)   statut.html → statut-whatsapp.jpg (1080 × 1920)   carre.html → carre-facebook.jpg (1080 × 1080)
//   couverture.html → couverture-facebook.jpg (1640 × 624)   et la photo de profil profil-facebook.png (720 × 720, depuis le logo)
const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch();
  for (const [page, sortie, l, h, echelle] of [["affiche.html", "affiche-ficheo.jpg", 1214, 800, 2], ["statut.html", "statut-whatsapp.jpg", 1080, 1920, 1], ["carre.html", "carre-facebook.jpg", 1080, 1080, 1], ["couverture.html", "couverture-facebook.jpg", 1640, 624, 1]]) {
    const p = await b.newPage({ viewport: { width: l, height: h }, deviceScaleFactor: echelle });
    await p.goto("file://" + __dirname + "/" + page); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
    await p.screenshot({ path: __dirname + "/" + sortie, fullPage: page === "affiche.html", type: "jpeg", quality: 92 }); await p.close();
  }
  // Photo de profil : Facebook l'affiche en rond. Fond plein bleu, document du logo au centre (dans le cercle).
  const doc = '<g transform="translate(9.6 8) scale(.7)"><path d="M14 4H40L54 18V56a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4V8a4 4 0 0 1 4-4Z" fill="#FFFFFF"/><path d="M40 4V14a4 4 0 0 0 4 4H54Z" fill="#8FA8F0"/><path d="M21 37l8 8 15-17" fill="none" stroke="#F4A621" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></g>';
  const p = await b.newPage({ viewport: { width: 720, height: 720 } });
  await p.setContent(`<style>html,body{margin:0}svg{display:block;width:720px;height:720px}</style><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#243B7A"/><g transform="translate(32 32) scale(.92) translate(-32 -32)">${doc}</g></svg>`);
  await p.screenshot({ path: __dirname + "/profil-facebook.png" }); await p.close();
  await b.close();
})();
