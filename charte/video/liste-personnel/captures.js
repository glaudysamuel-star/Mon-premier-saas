// Captures pour la vidéo « Liste du personnel » (données fictives, base LOCALE seulement, comptes dev:3 et dev:4).
// Il faut le serveur local (wrangler dev) : node captures.js (depuis ce dossier, dans une copie du dépôt).
const path = require("path");
const { chromium } = require("playwright");
const { B, sql, session, appel, sansLimite } = require("../../../tests/outils");
const O = (n) => path.join(__dirname, n);
(async () => {
  sql("DELETE FROM rate"); sql("DELETE FROM membres"); sql("DELETE FROM personnel"); sql("DELETE FROM ecoles");
  sql("DELETE FROM sessions WHERE user_id IN ('dev:3', 'dev:4')"); sql("DELETE FROM users WHERE id IN ('dev:3', 'dev:4')");
  const D = await session(3), T = await session(4); sansLimite();
  const ins = (q, n, w, p) => appel(q, "/api/me/inscription", "POST", { nom: n, whatsapp: w, drena: "Divo", iepp: "Divo 3", secteur: "Boudoukou", cgu: true, typeEcole: "public", profil: p });
  await ins(D, "KONAN Paul", "0701010101", "directeur"); await ins(T, "KOUADIO Marie", "0702020202", "enseignant");
  await appel(D, "/api/ecole", "POST", { nom: "EPP Les Flamboyants", drena: "Divo", iepp: "Divo 3", secteur: "Boudoukou" });
  for (const [n, c, w] of [["KOUADIO Marie", "CE1 A", "0702020202"], ["BAMBA Issa", "CM2", "0103030303"], ["KONAN Jeanne", "CP2", "0707070707"]]) await appel(D, "/api/ecole/personnel", "POST", { nom: n, classe: c, whatsapp: w });
  const nav = await chromium.launch();
  const ctx = (who) => nav.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, locale: "fr-FR", serviceWorkers: "block" }).then(async (c) => { await c.addCookies([{ name: who.split("=")[0], value: who.split("=").slice(1).join("="), url: B }]); return c; });
  const cacher = (p) => p.addStyleTag({ content: "#btnAide,.toast,#toast{display:none!important}" });
  const haut = (p, sel, m = 70) => p.$eval(sel, (x, m) => window.scrollTo(0, x.getBoundingClientRect().top + scrollY - m), m);
  // 1. Le directeur tape un nom
  const cd = await ctx(D), p = await cd.newPage();
  await p.goto(`${B}/app/?noel=0#/ecole`); await p.waitForSelector("#cartePersonnel", { timeout: 60000 }); await cacher(p);
  await p.fill("#formPersonnel [name=nom]", "KONE Ali"); await p.fill("#formPersonnel [name=classe]", "CP1"); await p.fill("#formPersonnel [name=whatsapp]", "05 05 05 05 05");
  await haut(p, "#formPersonnel", 120); await p.waitForTimeout(400); await p.screenshot({ path: O("cap-saisie.png") });
  await p.click("#pe-ok"); await p.waitForFunction(() => document.querySelector("#cartePersonnel").textContent.includes("KONE Ali")); await p.waitForTimeout(600);
  await haut(p, "#cartePersonnel"); await p.waitForTimeout(400); await p.screenshot({ path: O("cap-liste.png") });
  // 2. Le message d'invitation (texte du lien WhatsApp)
  const msg = decodeURIComponent((await p.getAttribute("#cartePersonnel a.wa", "href")).split("?text=")[1]);
  require("fs").writeFileSync(O("message-invitation.txt"), msg);
  // 3. L'enseignante voit l'invitation et rejoint
  const ct = await ctx(T), q = await ct.newPage();
  await q.goto(`${B}/app/?noel=0#/compte`); await q.waitForSelector("[data-inv]", { timeout: 60000 }); await cacher(q);
  await q.evaluate(() => document.querySelectorAll(".card").forEach((c) => { if (/Inviter des collègues|127\.0\.0\.1/.test(c.textContent) && !c.querySelector("[data-inv]")) c.style.display = "none"; }));
  await haut(q, "[data-inv]", 330); await q.waitForTimeout(400); await q.screenshot({ path: O("cap-rejoindre.png") });
  await q.click("[data-inv]"); await q.waitForFunction(() => document.body.textContent.includes("Vous êtes membre de")); await q.waitForTimeout(600);
  // 4. Le directeur voit « A rejoint l'école »
  await p.reload(); await p.waitForSelector("#cartePersonnel"); await cacher(p); await haut(p, "#cartePersonnel"); await p.waitForTimeout(500);
  await p.screenshot({ path: O("cap-statuts.png") });
  // 5. La fiche A4
  await p.setViewportSize({ width: 800, height: 1200 });
  await p.evaluate(() => { location.hash = "#/ecole/personnel/fiche"; }); await p.waitForSelector("#fiche table"); await p.waitForTimeout(800);
  await (await p.$("#fiche")).screenshot({ path: O("cap-fiche-a4.png") });
  sql("DELETE FROM membres"); sql("DELETE FROM personnel"); sql("DELETE FROM ecoles"); await nav.close(); console.log("ok captures");
})().catch((e) => { console.error(e.message.slice(0, 300)); process.exit(1); });
