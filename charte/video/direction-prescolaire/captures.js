// Captures pour la vidéo « Espace directeur du préscolaire » (données fictives, base LOCALE seulement, comptes dev:3, dev:4, dev:5).
// Il faut le serveur local (wrangler dev) : node captures.js (depuis ce dossier, dans une copie du dépôt).
const path = require("path");
const { chromium } = require("playwright");
const { B, sql, session, appel, sansLimite } = require("../../../tests/outils");
const O = (n) => path.join(__dirname, n);
(async () => {
  sql("DELETE FROM rate"); sql("DELETE FROM membres"); sql("DELETE FROM ecoles");
  sql("DELETE FROM classes WHERE user_id IN ('dev:3', 'dev:4', 'dev:5')"); sql("DELETE FROM sessions WHERE user_id IN ('dev:3', 'dev:4', 'dev:5')"); sql("DELETE FROM users WHERE id IN ('dev:3', 'dev:4', 'dev:5')");
  const D = await session(3), T1 = await session(4), T2 = await session(5); sansLimite();
  const inscrire = (qui, nom, wa, profil) => appel(qui, "/api/me/inscription", "POST", { nom, whatsapp: wa, drena: "Divo", iepp: "Divo 3", secteur: "Boudoukou", cgu: true, typeEcole: "public", profil });
  await inscrire(D, "KOUAMÉ Christelle", "0701010101", "directeur"); await inscrire(T1, "KOUADIO Marie", "0702020202", "enseignant"); await inscrire(T2, "KONAN Jeanne", "0703030303", "enseignant");
  const nav = await chromium.launch();
  const ctx = await nav.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, locale: "fr-FR", serviceWorkers: "block" });
  await ctx.addCookies([{ name: D.split("=")[0], value: D.split("=").slice(1).join("="), url: B }]);
  const p = await ctx.newPage();
  await p.goto(`${B}/app/?noel=0#/ecole`); await p.waitForSelector("#formEcole", { timeout: 60000 });
  const cacher = () => p.addStyleTag({ content: "#btnAide,.toast,#toast{display:none!important}" }); await cacher();
  await p.fill("#formEcole [name=nom]", "EPP Les Palmiers (préscolaire)"); await p.fill("#formEcole [name=secteur]", "Boudoukou");
  await p.click('[data-ordre="prescolaire"]'); await p.waitForTimeout(400);
  await p.$eval("#e-ordre", (x) => window.scrollTo(0, x.getBoundingClientRect().top + scrollY - 260)); await p.waitForTimeout(300);
  await p.screenshot({ path: O("cap-creer.png") });
  await p.click("#formEcole button[type=submit]"); await p.waitForSelector(".page-head h1"); await p.waitForTimeout(900);
  const code = (await appel(D, "/api/ecole")).j.ecole.code;
  await p.screenshot({ path: O("cap-ecole.png") });
  for (const T of [T1, T2]) { await appel(T, "/api/ecole/rejoindre", "POST", { code }); for (const m of (await appel(D, "/api/ecole")).j.ecole.demandes) await appel(D, `/api/ecole/membres/${m.id}/accepter`, "POST"); }
  const annee = (() => { const d = new Date(), y = d.getUTCMonth() >= 7 ? d.getUTCFullYear() : d.getUTCFullYear() - 1; return `${y}-${y + 1}`; })(), now = Date.now();
  const DOM = ["langage", "prelecture", "graphisme", "premath", "eveil", "motricite", "comptine", "arts", "vivre"];
  let g = 7; const h = () => ((g = (g * 48271) % 2147483647) / 2147483647);
  const classe = (nom, niv, n) => { const eleves = Array.from({ length: n }, (_, i) => ({ id: "e" + i, nom: "ENFANT " + i, sexe: h() < 0.5 ? "G" : "F", ajouteLe: now }));
    const ev = { 1: Object.fromEntries(eleves.map((e) => [e.id, Object.fromEntries(DOM.map((k) => [k, (x => x < 0.62 ? "A" : x < 0.88 ? "EC" : "NA")(h())]))])) };
    return { classe: nom, niveau: niv, annee, eleves, presco: { eval: ev } }; };
  await appel(D, "/api/classes/capDirPS01", "PUT", { updatedAt: now, data: classe("PS A", "PS", 24) });
  await appel(T2, "/api/classes/capDirMS01", "PUT", { updatedAt: now, data: classe("MS A", "MS", 28) });
  await appel(T1, "/api/classes/capDirGS01", "PUT", { updatedAt: now, data: classe("GS A", "GS", 31) });
  await p.reload(); await p.waitForSelector(".page-head h1"); await cacher(); await p.waitForTimeout(900);
  const ens = await p.$("text=KONAN Jeanne"); if (ens) await ens.evaluate((x) => window.scrollTo(0, x.getBoundingClientRect().top + scrollY - 300));
  await p.waitForTimeout(300); await p.screenshot({ path: O("cap-enseignants.png") });
  await p.evaluate(() => { location.hash = "#/ecole/tableau"; }); await p.waitForSelector(".tb-tuiles"); await p.waitForTimeout(900);
  await p.screenshot({ path: O("cap-tableau.png") });
  await p.click('[data-vue="ps1"]'); await p.waitForSelector("#tbVue .tb-classe"); await p.waitForTimeout(600);
  await p.$eval("#tbVue", (x) => window.scrollTo(0, x.getBoundingClientRect().top + scrollY - 70)); await p.waitForTimeout(300);
  await p.screenshot({ path: O("cap-eval-ecole.png") });
  await p.$eval("#tbVue .tb-niveau", (x) => window.scrollTo(0, x.getBoundingClientRect().top + scrollY - 70)); await p.waitForTimeout(300);
  await p.screenshot({ path: O("cap-eval-classe.png") });
  sql("DELETE FROM classes WHERE user_id IN ('dev:3', 'dev:4', 'dev:5')"); sql("DELETE FROM membres"); sql("DELETE FROM ecoles");
  await nav.close(); console.log("ok captures");
})().catch((e) => { console.error(e.message.slice(0, 300)); process.exit(1); });
