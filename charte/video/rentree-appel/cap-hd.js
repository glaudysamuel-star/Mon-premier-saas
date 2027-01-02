// Registre d'appel en haute définition (zooms de la publicité « Rentrée du 4 janvier », 02/01/2027). Mêmes données fictives que ../registre-appel/captures.js, base LOCALE.
// Il faut les serveurs locaux (voir AGENTS.md) : node captures.js
// Compte : dev:8 (TRAORÉ Awa, CE1 A de 32 élèves, EPP Les Flamboyants). L'appel montré est celui du vendredi 18 décembre 2026 (adresse …/presences/2026-12-18) ;
// l'application prend l'heure du serveur, donc la ligne « Revenir à aujourd'hui » est remplacée par « Aujourd'hui » dans la capture.
// Absences fictives du mois de décembre déjà notées ; l'appel du jour est fait dans la capture (touches « Matin » / « Après-midi »).
// À la fin : classe supprimée, compte rendu au profil enseignant.
const path = require("path");
const { chromium } = require("playwright");
const { B, J, sql, session, appel, sansLimite } = require("../../../tests/outils");
const ICI = __dirname;
const ID = "vidregistre01", JOUR = "2026-12-18";
const NOMS = ["KOUADIO", "KONAN", "TRAORÉ", "YAO", "BAMBA", "DIARRA", "KONE"], PF = ["Awa", "Marie", "Fanta", "Aïcha", "Grâce"], PG = ["Paul", "Koffi", "Issa", "Jean", "Ali"];

(async () => {
  sql("DELETE FROM rate");
  sql(`DELETE FROM sessions WHERE user_id = 'dev:8'`); sql(`DELETE FROM classes WHERE user_id = 'dev:8'`); sql(`DELETE FROM users WHERE id = 'dev:8'`);
  const T = await session(8);
  sansLimite();
  const nav = await chromium.launch();
  try {
    await appel(T, "/api/me/inscription", "POST", { nom: "TRAORÉ Awa", whatsapp: "0708080808", drena: "Divo", iepp: "Divo 3", secteur: "Les Palmiers", cgu: true, profil: "enseignant", typeEcole: "public" });
    sql(`UPDATE users SET essai_fin = ${Date.now() + 14 * J}, abonne_jusqua = NULL WHERE id = 'dev:8'`);
    const eleves = Array.from({ length: 32 }, (_, i) => { const f = i % 2 === 1; return { id: `e${i}`, nom: `${NOMS[i % 7]} ${(f ? PF : PG)[Math.floor(i / 7) % 5]}`, sexe: f ? "F" : "G", ajouteLe: Date.now() }; });
    const presences = { semaine: { 1: "j", 2: "j", 3: "", 4: "j", 5: "j", 6: "" }, semaineV: 2, mois: { "2026-12": { jours: {},
      abs: { e6: { 8: "j", 10: "j" }, e11: { 14: "m" }, e15: { 4: "a", 15: "m" }, e20: { 17: "j" }, e27: { 11: "a" } },
      motifs: { e6: "Maladie", e20: "Voyage" } } } };
    const r = await appel(T, `/api/classes/${ID}`, "PUT", { data: { creeLe: Date.now(), niveau: "CE1", classe: "CE1 A", annee: "2026-2027", enseignant: "TRAORÉ Awa", ecole: "EPP Les Flamboyants",
      iepp: "Divo 3", drena: "Divo", secteur: "Les Palmiers", eleves, tests: {}, presences }, updatedAt: Date.now() });
    if (r.s >= 300) throw new Error("classe : " + r.t);

    const ctx = await nav.newContext({ viewport: { width: 1400, height: 1000 }, deviceScaleFactor: 3, locale: "fr-FR" });
    await ctx.addCookies([{ name: T.split("=")[0], value: T.split("=").slice(1).join("="), url: B }]);
    const p = await ctx.newPage(); await p.addInitScript(() => { window.print = () => {}; });
    await p.goto(B + "/app/?noel=0#/"); await p.waitForSelector(`a[href="#/classe/${ID}"]`); await p.waitForTimeout(1000);
    await p.goto(B + `/app/?noel=0#/classe/${ID}/presences/fiche/2026-12`); await p.waitForSelector("#fiche"); await p.waitForTimeout(1500);
    await p.evaluate(() => document.querySelectorAll(".sheet-bg").forEach((x) => x.remove()));
    await p.locator("#fiche").screenshot({ path: path.join(ICI, "cap-fiche-hd.png") });
    console.log("ok");
  } finally {
    sql(`DELETE FROM classes WHERE id = '${ID}'`);
    await nav.close();
  }
})().catch((e) => { console.error(e); process.exit(1); });
