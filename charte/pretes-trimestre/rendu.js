// Rendu de l'affiche « Fiches toutes prêtes au trimestre » : node rendu.js
// Publication 1080 × 1350, statut 1080 × 1920, A4 en PNG (300 ppp) et en PDF pour l'imprimeur.
const { chromium } = require("playwright"), path = require("path");
const url = (f) => "file://" + path.join(__dirname, "visuel.html") + "?f=" + f;
(async () => {
  const nav = await chromium.launch();
  for (const [f, h, nom] of [["post", 1350, "ficheo-pretes-trimestre-publication.png"], ["story", 1920, "ficheo-pretes-trimestre-statut.png"]]) {
    const p = await nav.newPage({ viewport: { width: 1080, height: h }, deviceScaleFactor: 1 });
    await p.goto(url(f)); await p.waitForTimeout(800);
    await p.screenshot({ path: path.join(__dirname, nom) }); await p.close();
  }
  // A4 : 2480 × 3508 px (300 ppp) et PDF
  const p = await nav.newPage({ viewport: { width: 1080, height: 1527 }, deviceScaleFactor: 2480 / 1080 });
  await p.goto(url("a4")); await p.waitForTimeout(800);
  await p.screenshot({ path: path.join(__dirname, "ficheo-pretes-trimestre-A4.png") });
  await p.pdf({ path: path.join(__dirname, "ficheo-pretes-trimestre-A4.pdf"), width: "1080px", height: "1527px", printBackground: true, pageRanges: "1" });
  await nav.close();
})();
