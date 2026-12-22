// Captures pour la vidéo « Enseignants du Burkina Faso » (données fictives, base LOCALE seulement).
// Il faut les serveurs locaux (voir tests/lancer.sh) : node captures.js
// Compte : dev:8 inscrit au Burkina Faso, CM2 de 30 élèves, matières écrites par l'enseignant, évaluation 1 notée. À la fin : classe supprimée.
const path = require("path");
const { chromium } = require("playwright");
const { B, J, sql, session, appel, sansLimite } = require("../../../tests/outils");
const ICI = __dirname;
const annee = (() => { const d = new Date(), y = d.getUTCMonth() >= 7 ? d.getUTCFullYear() : d.getUTCFullYear() - 1; return `${y}-${y + 1}`; })();
const NOMS = ["OUÉDRAOGO", "SAWADOGO", "KABORÉ", "ZONGO", "COMPAORÉ", "TRAORÉ", "ILBOUDO"], PF = ["Awa", "Mariam", "Fatimata", "Aïcha", "Salimata"], PG = ["Paul", "Issa", "Ali", "Moussa", "Jean"];
const LIBRES = [["l1", "Calcul", 20], ["l2", "Dictée", 10], ["l3", "Rédaction", 10], ["l4", "Histoire-Géo", 10], ["l5", "Sciences", 10]];
const ID = "vidburkina01";

(async () => {
  sql("DELETE FROM rate");
  sql(`DELETE FROM sessions WHERE user_id = 'dev:8'`); sql(`DELETE FROM classes WHERE user_id = 'dev:8'`); sql(`DELETE FROM users WHERE id = 'dev:8'`);
  const T = await session(8);
  sansLimite();
  const nav = await chromium.launch();
  try {
    const ins = await appel(T, "/api/me/inscription", "POST", { pays: "BF", nom: "SAWADOGO Awa", whatsapp: "70080808", iepp: "Les Karités", cgu: true, profil: "enseignant", typeEcole: "public" });
    if (ins.s >= 300) throw new Error("inscription : " + ins.t);
    sql(`UPDATE users SET essai_fin = ${Date.now() + 14 * J}, abonne_jusqua = NULL WHERE id = 'dev:8'`);
    const eleves = Array.from({ length: 30 }, (_, i) => { const f = i % 2 === 1; return { id: `e${i}`, nom: `${NOMS[i % 7]} ${(f ? PF : PG)[Math.floor(i / 7) % 5]}`, sexe: f ? "F" : "G", ajouteLe: Date.now() }; });
    const m = {};
    for (const [id, , max] of LIBRES) { m[id] = {}; eleves.forEach((e, i) => { const niv = 0.35 + ((i * 37) % 60) / 100; m[id][e.id] = Math.round(Math.min(1, niv + ((i * 13 + max) % 9 - 4) / 100) * max * 2) / 2; }); }
    const r = await appel(T, `/api/classes/${ID}`, "PUT", { data: { creeLe: Date.now(), niveau: "CM2", classe: "CM2", annee, enseignant: "SAWADOGO Awa", ecole: "École Les Karités",
      iepp: "Les Karités", drena: "", eleves, tests: {}, notes: { bareme: "perso", perso: { libres: LIBRES.map(([id, nom, max]) => ({ id, nom, max })), sur: 10 }, compositions: { 1: { date: `${annee.slice(5)}-01-15`, m } } } }, updatedAt: Date.now() });
    if (r.s >= 300) throw new Error("classe : " + r.t);

    const contexte = async (l = 360, h = 740) => {
      const ctx = await nav.newContext({ viewport: { width: l, height: h }, deviceScaleFactor: 2, locale: "fr-FR" });
      await ctx.addCookies([{ name: T.split("=")[0], value: T.split("=").slice(1).join("="), url: B }]);
      const p = await ctx.newPage(); p.on("pageerror", (e) => console.error("JS :", e.message));
      await p.addInitScript(() => { window.print = () => {}; });
      return p;
    };
    const nettoie = (p) => p.evaluate(() => document.querySelectorAll(".sheet-bg").forEach((x) => x.remove()));
    const cap = async (p, nom) => { await nettoie(p); await p.screenshot({ path: path.join(ICI, nom + ".png") }); };
    const haut = async (p, sel, y) => { await p.evaluate(([s, y]) => { const e = document.querySelector(s); window.scrollTo(0, e.getBoundingClientRect().top + scrollY - y); }, [sel, y]); await p.waitForTimeout(500); };
    const aller = async (p, h, sel) => { await p.goto(B + "/app/?noel=0#" + h); await p.waitForSelector(sel); await p.waitForTimeout(1200); };

    let p = await contexte();
    await aller(p, "/", `a[href="#/classe/${ID}"]`);
    await aller(p, `/classe/${ID}/notes`, "#carteBareme"); await haut(p, "#carteBareme", 20); await cap(p, "cap-matieres");
    await aller(p, `/classe/${ID}/notes/1`, ".tabs"); await cap(p, "cap-saisie");
    await aller(p, `/classe/${ID}/notes/1/resultats`, ".tabs"); await cap(p, "cap-resultats");
    await p.context().close();
    p = await contexte(1000, 1400);
    await aller(p, "/", `a[href="#/classe/${ID}"]`);
    await aller(p, `/classe/${ID}/notes/1/fiche`, "#fiche"); await nettoie(p);
    await p.locator("#fiche").screenshot({ path: path.join(ICI, "cap-fiche.png") });
    await p.evaluate((id) => sessionStorage.setItem(`ficheo:bulletin:${id}`, "e8"), ID); // SAWADOGO Issa, 1er de la classe
    await aller(p, `/classe/${ID}/bulletins/1`, ".cs-head"); await nettoie(p);
    await p.locator(".bn-page").first().screenshot({ path: path.join(ICI, "cap-bulletin.png") });
    await p.context().close();
    console.log("ok");
  } finally {
    sql(`DELETE FROM classes WHERE id = '${ID}'`);
    await nav.close();
  }
})().catch((e) => { console.error(e); process.exit(1); });
