// Captures pour la vidéo promo « Fiches de leçon + IA : abonnez-vous avant le 6 janvier » (données fictives, base LOCALE seulement).
// Il faut les serveurs locaux (voir AGENTS.md) : node captures.js
// Compte : dev:8 (TRAORÉ Awa, CM1 A, EPP Les Flamboyants). Avant le 7 janvier 2027 (date réelle, pas de réglage de dev).
// AUCUN PRIX à l'écran (masqués : règle des vidéos). À la fin : classe supprimée, compte remis comme avant.
// cap-ia.png et cap-fiche-a4.png viennent de ../aide-ia/ ; cap-verrou.png de ../formule-lecons/ (après le 6 janvier).
const path = require("path");
const { chromium } = require("playwright");
const { B, J, sql, session, appel, sansLimite } = require("../../../tests/outils");
const ICI = __dirname, ID = "vidpromo01";

(async () => {
  sql("DELETE FROM rate");
  sql(`DELETE FROM sessions WHERE user_id = 'dev:8'`); sql(`DELETE FROM classes WHERE user_id = 'dev:8'`); sql(`DELETE FROM users WHERE id = 'dev:8'`);
  sql("DELETE FROM essai_lecons WHERE user_id = 'dev:8'"); sql("DELETE FROM droits WHERE user_id = 'dev:8'");
  const T = await session(8); sansLimite();
  const nav = await chromium.launch(), maintenant = Date.now();
  try {
    await appel(T, "/api/me/inscription", "POST", { nom: "TRAORÉ Awa", whatsapp: "0708080808", drena: "Divo", iepp: "Divo 3", secteur: "Les Palmiers", cgu: true, profil: "enseignant", typeEcole: "public" });
    const l = { id: "lcp1", creeLe: Date.now(), discipline: "sciences", date: "2026-12-14", semaine: null, semaineAuto: true, lecon: "La reproduction des vertébrés", leconAuto: false,
      seance: "", seanceAuto: true, materiel: "", materielAuto: true, documentation: "Guide pédagogique", duree: "45 min",
      habiletes: [0, 1, 2].map(() => ({ h: "", c: "" })), situation: "", deroulement: ["Présentation", "Développement", "Évaluation"].map((phase) => ({ phase, ens: "", strat: "", elev: "" })) };
    const r = await appel(T, `/api/classes/${ID}`, "PUT", { data: { creeLe: Date.now(), niveau: "CM1", classe: "CM1 A", annee: "2026-2027", enseignant: "TRAORÉ Awa", ecole: "EPP Les Flamboyants",
      iepp: "Divo 3", drena: "Divo", secteur: "Les Palmiers", eleves: [], tests: {}, lecons: [l] }, updatedAt: Date.now() });
    if (r.s >= 300) throw new Error("classe : " + r.t);
    const contexte = async () => {
      const ctx = await nav.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, locale: "fr-FR" });
      await ctx.addCookies([{ name: T.split("=")[0], value: T.split("=").slice(1).join("="), url: B }]);
      const p = await ctx.newPage(); p.on("pageerror", (e) => console.error("JS :", e.message));
      await p.route("**/api/paiement/offres", async (route) => { const res = await route.fetch(); const j = await res.json(); return route.fulfill({ json: { ...j, ouvert: true, modeTest: false } }); });
      await p.addInitScript(() => document.addEventListener("DOMContentLoaded", () => {
        const s = document.createElement("style"); s.textContent = ".offre .prix,.promo-offre{display:none!important}"; document.head.appendChild(s);
      }));
      return p;
    };
    const cap = async (p, nom) => { await p.waitForTimeout(1200); await p.evaluate(() => { const b = document.querySelector("#payer"); if (b && /Payer/.test(b.textContent)) b.textContent = "Payer"; });
      await p.screenshot({ path: path.join(ICI, nom + ".png") }); };
    const haut = async (p, sel, y) => { await p.evaluate(([s, y]) => { const e = document.querySelector(s); window.scrollTo(0, e.getBoundingClientRect().top + scrollY - y); }, [sel, y]); await p.waitForTimeout(500); };
    const aller = async (p, h, sel) => { await p.goto(B + "/app/?noel=0#" + h); await p.waitForSelector(sel); await p.waitForTimeout(1200); };

    // 1. Essai terminé : page Abonnement, « Avantage des premiers abonnés »
    sql(`UPDATE users SET essai_fin = ${maintenant - J}, abonne_jusqua = NULL WHERE id = 'dev:8'`);
    let p = await contexte();
    await aller(p, "/", `a[href="#/classe/${ID}"]`);
    await aller(p, "/abonnement", "#offres .offre");
    await haut(p, ".alert-info", 150); await cap(p, "cap-avantage");
    await p.context().close();
    // 2. Abonnée : fiche de leçon, séance et matériel remplis, bouton de l'IA
    sql(`UPDATE users SET abonne_jusqua = ${maintenant + 200 * J} WHERE id = 'dev:8'`);
    p = await contexte();
    await aller(p, "/", `a[href="#/classe/${ID}"]`);
    await aller(p, `/classe/${ID}/lecon/lcp1`, "#lcSeance");
    await p.waitForSelector("#lcIABtn").catch(() => {});
    await haut(p, "#lcLecon", 120); await cap(p, "cap-lecon");
    await haut(p, "#lcIA", 200); await cap(p, "cap-bouton-ia");
    await p.context().close();
    console.log("ok");
  } finally {
    sql(`DELETE FROM classes WHERE id = '${ID}'`);
    sql(`UPDATE users SET abonne_jusqua = NULL WHERE id = 'dev:8'`);
    await nav.close();
  }
})().catch((e) => { console.error(e); process.exit(1); });
