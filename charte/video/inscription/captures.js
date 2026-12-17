// Captures pour la vidéo « Commencer l'essai gratuit : choisir son profil » (données fictives, base LOCALE seulement).
// Il faut les serveurs locaux (voir tests/lancer.sh) : node captures.js
// L'écran de connexion Google n'est pas filmé (la vidéo l'explique en texte).
const path = require("path");
const { chromium } = require("playwright");
const { B, J, sql, session, appel, sansLimite } = require("../../../tests/outils");
const ICI = __dirname;
const annee = (() => { const d = new Date(), y = d.getUTCMonth() >= 7 ? d.getUTCFullYear() : d.getUTCFullYear() - 1; return `${y}-${y + 1}`; })();
const NOMS = ["KOUADIO", "KONAN", "TRAORÉ", "YAO", "BAMBA", "DIARRA"], PRENOMS_F = ["Awa", "Marie", "Fanta", "Aïcha", "Grâce"], PRENOMS_G = ["Paul", "Koffi", "Issa", "Jean", "Moussa"];

(async () => {
  sql("DELETE FROM rate");
  sql("DELETE FROM rattachements"); sql("DELETE FROM secteurs"); sql("DELETE FROM membres"); sql("DELETE FROM ecoles");
  const ids = "'dev:4', 'dev:5', 'dev:6', 'dev:7'";
  sql(`DELETE FROM sessions WHERE user_id IN (${ids})`); sql(`DELETE FROM classes WHERE user_id IN (${ids})`); sql(`DELETE FROM users WHERE id IN (${ids})`);
  const C = await session(4), D = await session(5), N = await session(6), T = await session(7);
  sansLimite(["dev:4", "dev:5", "dev:6", "dev:7"]);
  const inscrire = (qui, nom, wa, profil, extra = {}) => appel(qui, "/api/me/inscription", "POST", { nom, whatsapp: wa, drena: "Divo", iepp: "Divo 3", secteur: "Les Palmiers", cgu: true, profil, ...extra });
  await inscrire(C, "BAMBA Issa", "0704040404", "conseiller");
  await inscrire(D, "KONAN Paul", "0705050505", "directeur", { tientClasse: false });
  await inscrire(T, "TRAORÉ Awa", "0707070707", "enseignant");
  sql(`UPDATE users SET essai_fin = ${Date.now() + 14 * J} WHERE id IN ('dev:4', 'dev:5', 'dev:7')`);
  await appel(D, "/api/ecole", "POST", { nom: "EPP Les Flamboyants", drena: "Divo", iepp: "Divo 3", secteur: "Les Palmiers" });
  await appel(C, "/api/secteur", "POST", { nom: "Les Palmiers", drena: "Divo", iepp: "Divo 3" });
  const eleves = Array.from({ length: 30 }, (_, i) => { const f = i % 2 === 1; return { id: `e${i}`, nom: `${NOMS[i % 6]} ${(f ? PRENOMS_F : PRENOMS_G)[Math.floor(i / 6) % 5]}`, sexe: f ? "F" : "G" }; });
  const r = await appel(T, "/api/classes/vidinscription1", "PUT", { data: { creeLe: Date.now(), niveau: "CE1", classe: "CE1 A", annee, ecole: "EPP Les Flamboyants", iepp: "Divo 3", drena: "Divo", secteur: "Les Palmiers", eleves, tests: {}, notes: {} }, updatedAt: Date.now() });
  if (r.s >= 300) throw new Error("classe : " + r.t);

  const nav = await chromium.launch();
  const boites = {};
  const contexte = async (qui) => {
    const ctx = await nav.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, locale: "fr-FR" });
    if (qui) await ctx.addCookies([{ name: qui.split("=")[0], value: qui.split("=").slice(1).join("="), url: B }]);
    return ctx.newPage();
  };
  const boite = async (p, sel, nom) => { const b = await p.locator(sel).first().boundingBox(); boites[nom] = b && Object.fromEntries(Object.entries(b).map(([k, v]) => [k, Math.round(v)])); };
  const cap = (p, nom, opts = {}) => p.screenshot({ path: path.join(ICI, nom + ".png"), ...opts });

  // 1. Le site : « Essai gratuit 14 jours »
  let p = await contexte(null);
  await p.goto(B + "/?noel=0"); await p.waitForSelector("#go"); await p.waitForTimeout(1500);
  await boite(p, "#go", "site-essai");
  await cap(p, "cap-site");
  await p.context().close();
  // 2. Inscription : choix du profil (compte qui n'a pas encore fini)
  p = await contexte(N);
  await p.goto(B + "/app/?noel=0#/"); await p.waitForSelector("#bienvenue"); await p.waitForTimeout(1300);
  await p.evaluate(() => { document.querySelector(".page-head h1").textContent = "Bienvenue !"; });
  await boite(p, '[data-profil="enseignant"]', "profil-enseignant"); await boite(p, '[data-profil="directeur"]', "profil-directeur"); await boite(p, '[data-profil="conseiller"]', "profil-conseiller");
  await cap(p, "cap-profils");
  await p.click('[data-profil="directeur"]'); await p.waitForTimeout(400);
  await p.locator("#f-profil").screenshot({ path: path.join(ICI, "cap-directeur.png") });
  await p.click('[data-profil="enseignant"]');
  await p.fill("[name=nom]", "TRAORÉ Awa"); await p.fill("[name=whatsapp]", "07 07 07 07 07");
  await p.fill("[name=drena]", "Divo"); await p.fill("[name=iepp]", "Divo 3"); await p.fill("[name=secteur]", "Les Palmiers"); await p.check("[name=cgu]");
  await p.evaluate(() => { const b = document.querySelector("#bienvenue button[type=submit]"); window.scrollTo(0, b.getBoundingClientRect().top + scrollY - 640); }); await p.waitForTimeout(500);
  await boite(p, "#bienvenue button[type=submit]", "commencer");
  await cap(p, "cap-form");
  await p.context().close();
  // 3. Enseignant : la classe et tous ses élèves
  p = await contexte(T);
  await p.goto(B + "/app/?noel=0#/"); await p.waitForSelector('a[href="#/classe/vidinscription1"]');
  await p.goto(B + "/app/?noel=0#/classe/vidinscription1"); await p.waitForSelector("#exportList"); await p.waitForTimeout(1300);
  await p.evaluate(() => { const e = document.querySelector(".pupil"); if (e) window.scrollTo(0, e.getBoundingClientRect().top + scrollY - 200); }); await p.waitForTimeout(500);
  await cap(p, "cap-eleves");
  await p.evaluate(() => { const e = document.querySelector("#exportList"); window.scrollTo(0, e.getBoundingClientRect().top + scrollY - 420); }); await p.waitForTimeout(500);
  await boite(p, "#exportList", "export");
  await cap(p, "cap-export");
  await p.context().close();
  // 4. Directeur : le code de l'école
  p = await contexte(D);
  await p.goto(B + "/app/?noel=0#/ecole"); await p.waitForSelector("#codeEcole"); await p.waitForTimeout(1300);
  await p.locator(".card", { has: p.locator("#codeEcole") }).screenshot({ path: path.join(ICI, "cap-code-ecole.png") });
  await p.goto(B + "/app/?noel=0#/"); await p.waitForSelector("#carteEcole"); await p.waitForTimeout(1300);
  await cap(p, "cap-accueil-directeur");
  await p.context().close();
  // 5. Conseiller : le code du secteur
  p = await contexte(C);
  await p.goto(B + "/app/?noel=0#/secteur"); await p.waitForSelector("#codeSecteur"); await p.waitForTimeout(1300);
  await p.locator(".card", { has: p.locator("#codeSecteur") }).screenshot({ path: path.join(ICI, "cap-code-secteur.png") });
  await p.context().close();
  await nav.close();
  console.log("ok", JSON.stringify(boites));
})().catch((e) => { console.error(e); process.exit(1); });
