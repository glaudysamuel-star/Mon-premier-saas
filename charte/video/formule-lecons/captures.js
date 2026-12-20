// Captures pour le tutoriel « La formule Fiches de leçon + IA » (données fictives, base LOCALE seulement).
// Il faut les serveurs locaux (voir AGENTS.md) : node captures.js
// Compte : dev:8 (TRAORÉ Awa, CM1 A, EPP Les Flamboyants). La date du 7 janvier 2027 est avancée par le réglage de
// développement « dev.lecons.bascule » (lu seulement si DEV_LOGIN=1), retiré à la fin. La liste des offres est simulée
// dans le navigateur (page.route) pour afficher le bouton « Payer » ; AUCUN PRIX n'est montré (masqués : règle des vidéos).
// À la fin : classe supprimée, compte remis comme avant.
const path = require("path");
const { chromium } = require("playwright");
const { B, J, sql, session, appel, sansLimite } = require("../../../tests/outils");
const ICI = __dirname;
const ID = "vidformlec01";

(async () => {
  sql("DELETE FROM rate");
  sql(`DELETE FROM sessions WHERE user_id = 'dev:8'`); sql(`DELETE FROM classes WHERE user_id = 'dev:8'`); sql(`DELETE FROM users WHERE id = 'dev:8'`);
  sql("DELETE FROM essai_lecons WHERE user_id = 'dev:8'"); sql("DELETE FROM fiches_debloquees WHERE user_id = 'dev:8'"); sql("DELETE FROM droits WHERE user_id = 'dev:8'");
  const T = await session(8);
  sansLimite();
  const nav = await chromium.launch();
  const maintenant = Date.now();
  sql(`INSERT OR REPLACE INTO reglages (cle, valeur) VALUES ('dev.lecons.bascule', '${maintenant - 60_000}')`);
  try {
    await appel(T, "/api/me/inscription", "POST", { nom: "TRAORÉ Awa", whatsapp: "0708080808", drena: "Divo", iepp: "Divo 3", secteur: "Les Palmiers", cgu: true, profil: "enseignant", typeEcole: "public" });
    const vide = (id, discipline, date, lecon, seance) => ({ id, creeLe: Date.now(), discipline, date, semaine: null, semaineAuto: true, lecon, leconAuto: false,
      seance, materiel: "Images d’animaux, tableau, craie", documentation: "Guide pédagogique", duree: "45 min",
      habiletes: [{ h: "Identifier", c: "les vertébrés ovipares et les vertébrés vivipares" }, { h: "Classer", c: "des animaux familiers selon leur mode de reproduction" }],
      situation: "Au village, la poule de Koffi vient de couver ses œufs et douze poussins sont nés. Le même jour, la chèvre de sa voisine a mis bas deux chevreaux. Koffi se demande pourquoi certains animaux pondent des œufs et d’autres non.",
      deroulement: [{ phase: "Présentation", ens: "Qu’est-ce qu’un vertébré ?", strat: "TC", elev: "Un animal qui a une colonne vertébrale." },
        { phase: "Développement", ens: "Observez les images : comment naissent les petits ?", strat: "TG", elev: "Certains sortent d’un œuf, d’autres du ventre de leur mère." },
        { phase: "Évaluation", ens: "Écris O ou V : canard, mouton, crocodile.", strat: "TI", elev: "Canard O, mouton V, crocodile O." }] });
    const lecons = [vide("lcvf1", "sciences", "2026-12-14", "La reproduction des vertébrés", "Les modes de reproduction des vertébrés (1)"),
      vide("lcvf2", "sciences", "2026-12-15", "La reproduction des vertébrés", "Les modes de reproduction des vertébrés (2)")];
    const r = await appel(T, `/api/classes/${ID}`, "PUT", { data: { creeLe: Date.now(), niveau: "CM1", classe: "CM1 A", annee: "2026-2027", enseignant: "TRAORÉ Awa", ecole: "EPP Les Flamboyants",
      iepp: "Divo 3", drena: "Divo", secteur: "Les Palmiers", eleves: [], tests: {}, lecons }, updatedAt: Date.now() });
    if (r.s >= 300) throw new Error("classe : " + r.t);

    const contexte = async () => {
      const ctx = await nav.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, locale: "fr-FR" });
      await ctx.addCookies([{ name: T.split("=")[0], value: T.split("=").slice(1).join("="), url: B }]);
      const p = await ctx.newPage(); p.on("pageerror", (e) => console.error("JS :", e.message));
      await p.addInitScript(() => { window.print = () => {}; });
      // Offres : celles du serveur, paiement présenté comme ouvert (le vrai paiement n'est pas utilisé)
      await p.route("**/api/paiement/offres", async (route) => { const res = await route.fetch(); const j = await res.json(); return route.fulfill({ json: { ...j, ouvert: true, modeTest: false } }); });
      // Aucun prix à l'écran
      await p.addInitScript(() => document.addEventListener("DOMContentLoaded", () => {
        const s = document.createElement("style"); s.textContent = ".offre .prix,.promo-offre{display:none!important}"; document.head.appendChild(s);
      }));
      return p;
    };
    const nettoie = (p) => p.evaluate(() => {
      document.querySelectorAll(".sheet-bg").forEach((x) => x.remove());
      const b = document.querySelector("#payer"); if (b && /Payer/.test(b.textContent)) b.textContent = "Payer";
      document.querySelectorAll(".print-locked-msg + p, .row-actions p.muted").forEach((x) => { if (/\d+\s?F\b/.test(x.textContent)) x.remove(); });
    });
    const cap = async (p, nom) => { await p.waitForTimeout(1200); await nettoie(p); await p.screenshot({ path: path.join(ICI, nom + ".png") }); };
    const haut = async (p, sel, y) => { await p.evaluate(([s, y]) => { const e = document.querySelector(s); window.scrollTo(0, e.getBoundingClientRect().top + scrollY - y); }, [sel, y]); await p.waitForTimeout(500); };
    const aller = async (p, h, sel) => { await p.goto(B + "/app/?noel=0#" + h); await p.waitForSelector(sel); await p.waitForTimeout(1200); };

    // 1. Abonnée à l'année (payée après le 6 janvier) : fiche de leçon en aperçu, à débloquer
    sql(`UPDATE users SET essai_fin = ${maintenant - J}, abonne_jusqua = ${maintenant + 200 * J} WHERE id = 'dev:8'`);
    let p = await contexte();
    await aller(p, "/", `a[href="#/classe/${ID}"]`);
    await aller(p, `/classe/${ID}/lecon/lcvf1/fiche`, "#fiche");
    await haut(p, ".alert-warning", 330); await cap(p, "cap-verrou");
    // 2. Page Abonnement, formule « Fiches de leçon + IA » choisie
    await p.click('a[href="#/abonnement/lecons"]'); await p.waitForSelector('.offre[data-o="lecons_mois"][aria-pressed="true"]');
    await haut(p, '.offre[data-o="lecons_mois"]', 230); await cap(p, "cap-offres");
    await haut(p, ".moyens", 300); await cap(p, "cap-payer");
    await p.context().close();
    // 3. Formule en cours : impression libre
    sql(`UPDATE users SET lecons_jusqua = ${maintenant + 30 * J}, abonne_jusqua = NULL WHERE id = 'dev:8'`);
    p = await contexte();
    await aller(p, "/", `a[href="#/classe/${ID}"]`);
    await aller(p, `/classe/${ID}/lecon/lcvf1/fiche`, "#fiche"); await cap(p, "cap-libre");
    await aller(p, "/abonnement", "#offres .offre"); await cap(p, "cap-active");
    await p.context().close();
    // 4. Essai gratuit : une fiche de leçon par matière
    sql(`UPDATE users SET essai_fin = ${maintenant + 10 * J}, abonne_jusqua = NULL, lecons_jusqua = NULL WHERE id = 'dev:8'`);
    p = await contexte();
    await aller(p, "/", `a[href="#/classe/${ID}"]`);
    await aller(p, `/classe/${ID}/lecon/lcvf1/fiche`, "#fiche"); await cap(p, "cap-essai");
    await p.context().close();
    console.log("ok");
  } finally {
    sql("DELETE FROM reglages WHERE cle = 'dev.lecons.bascule'");
    sql(`DELETE FROM classes WHERE id = '${ID}'`); sql("DELETE FROM essai_lecons WHERE user_id = 'dev:8'");
    sql(`UPDATE users SET abonne_jusqua = NULL, lecons_jusqua = NULL, profil = 'enseignant', type_ecole = 'public' WHERE id = 'dev:8'`);
    await nav.close();
  }
})().catch((e) => { console.error(e); process.exit(1); });
