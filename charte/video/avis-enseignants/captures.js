// Capture de la page d'accueil du site (base LOCALE) : la bande des avis, en haut de la page.
// La réponse de /api/avis/publics est remplacée dans le navigateur par les avis de gen.py (avis réels publiés, relevés le 19/12/2026),
// puisque la base locale n'en a pas. Pas de barre d'adresse : aucune adresse de site n'apparaît.
// Il faut le serveur local (voir AGENTS.md). Utilisation : node captures.js → cap-site-avis.png (la section des avis). Pas le haut de la page : il peut montrer une promotion avec des prix (aucun prix dans les vidéos).
const path = require("path");
const fs = require("fs");
const { chromium } = require("playwright");
const B = "http://127.0.0.1:8787";
const src = fs.readFileSync(path.join(__dirname, "gen.py"), "utf8");
const avis = [...src.matchAll(/^\s*\("(.*)", "(.*)", "(.*)"\),$/gm)].map(([, t, nom, lieu]) => ({ note: 5, texte: t.replace(/\\n/g, "\n"), nom, lieu }));
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, locale: "fr-FR", reducedMotion: "reduce" });
  await ctx.route("**/api/avis/publics", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ avis }) }));
  const p = await ctx.newPage();
  await p.goto(B + "/");
  await p.waitForSelector("#avis:not([hidden])");
  await p.waitForTimeout(1200);
  const y = await p.evaluate(() => document.querySelector("#avis").getBoundingClientRect().top + scrollY);
  await p.evaluate((y) => scrollTo(0, y - 90), y); await p.waitForTimeout(600);
  await p.screenshot({ path: path.join(__dirname, "cap-site-avis.png") });
  console.log("ok, section avis à", Math.round(y), "px", avis.length, "avis");
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
