// Captures pour le tutoriel « L'aide par l'IA » (données fictives, base LOCALE seulement).
// Il faut les serveurs locaux (voir AGENTS.md) : node captures.js
// Compte : dev:8 (TRAORÉ Awa, CM1 A, EPP Les Flamboyants). Fiche de leçon de sciences du lundi 14 décembre 2026 (semaine 13 :
// « La reproduction des vertébrés », leçon du guide). L'aide par l'IA est SIMULÉE dans le navigateur (page.route sur /api/ia/lecon) :
// aucun appel à Anthropic, aucune clé ; la proposition montrée est l'exemple PROPOSITION ci-dessous, écrit pour la vidéo.
// À la fin : classe supprimée.
const path = require("path");
const { chromium } = require("playwright");
const { B, J, sql, session, appel, sansLimite } = require("../../../tests/outils");
const ICI = __dirname;
const ID = "vidaideia01", LID = "lcvideo01";

const PROPOSITION = {
  habiletes: [
    { h: "Identifier", c: "les vertébrés ovipares et les vertébrés vivipares" },
    { h: "Connaître", c: "les deux modes de reproduction des vertébrés : l’oviparité et la viviparité" },
    { h: "Classer", c: "des animaux familiers selon leur mode de reproduction" },
    { h: "Expliquer", c: "le développement du petit dans l’œuf ou dans le ventre de sa mère" },
  ],
  situation: "Au village, la poule de Koffi vient de couver ses œufs et douze poussins sont nés. Le même jour, la chèvre de sa voisine a mis bas deux chevreaux. Koffi se demande pourquoi certains animaux pondent des œufs et d’autres non. Avec tes camarades, observe des animaux de ton entourage, compare leur façon de se reproduire et classe-les.",
  deroulement: [
    { phase: "Présentation – Rappel", ens: "Qu’est-ce qu’un vertébré ? Citez trois vertébrés de votre entourage.", strat: "TC", elev: "Un vertébré est un animal qui a une colonne vertébrale : la poule, la chèvre, le poisson." },
    { phase: "Présentation – Motivation", ens: "Lecture de la situation d’apprentissage. Que se demande Koffi ?", strat: "TC", elev: "Koffi se demande pourquoi certains animaux pondent des œufs et d’autres non." },
    { phase: "Développement – Observation", ens: "Observez les images : poule, chèvre, tilapia, chat, lézard. Comment naissent leurs petits ?", strat: "TG", elev: "Les petits de la poule, du tilapia et du lézard sortent d’un œuf ; ceux de la chèvre et du chat naissent du ventre de leur mère." },
    { phase: "Développement – Analyse et échanges", ens: "Classez ces animaux en deux groupes. Comment appelle-t-on chaque groupe ?", strat: "TG", elev: "Groupe 1 : poule, tilapia, lézard (ovipares). Groupe 2 : chèvre, chat (vivipares)." },
    { phase: "Développement – Synthèse", ens: "Que retenez-vous ? Écriture du résumé au tableau.", strat: "TC", elev: "Les ovipares pondent des œufs. Les vivipares donnent naissance à des petits déjà formés." },
    { phase: "Évaluation", ens: "Écris O pour ovipare ou V pour vivipare : canard, mouton, crocodile, lapin.", strat: "TI", elev: "Canard O, mouton V, crocodile O, lapin V." },
  ],
};

(async () => {
  sql("DELETE FROM rate");
  sql(`DELETE FROM sessions WHERE user_id = 'dev:8'`); sql(`DELETE FROM classes WHERE user_id = 'dev:8'`); sql(`DELETE FROM users WHERE id = 'dev:8'`);
  const T = await session(8);
  sansLimite();
  const nav = await chromium.launch();
  try {
    await appel(T, "/api/me/inscription", "POST", { nom: "TRAORÉ Awa", whatsapp: "0708080808", drena: "Divo", iepp: "Divo 3", secteur: "Les Palmiers", cgu: true, profil: "enseignant", typeEcole: "public" });
    sql(`UPDATE users SET essai_fin = ${Date.now() + 14 * J}, abonne_jusqua = ${Date.now() + 200 * J} WHERE id = 'dev:8'`);
    const lecon = { id: LID, creeLe: Date.now(), discipline: "sciences", date: "2026-12-14", semaine: null, semaineAuto: true, lecon: "", leconAuto: true,
      seance: "", materiel: "", documentation: "Guide pédagogique", duree: "", habiletes: [{ h: "", c: "" }], situation: "", deroulement: [{ phase: "", ens: "", strat: "", elev: "" }] };
    const r = await appel(T, `/api/classes/${ID}`, "PUT", { data: { creeLe: Date.now(), niveau: "CM1", classe: "CM1 A", annee: "2026-2027", enseignant: "TRAORÉ Awa", ecole: "EPP Les Flamboyants",
      iepp: "Divo 3", drena: "Divo", secteur: "Les Palmiers", eleves: [], tests: {}, lecons: [lecon] }, updatedAt: Date.now() });
    if (r.s >= 300) throw new Error("classe : " + r.t);

    const contexte = async (l = 360, h = 740) => {
      const ctx = await nav.newContext({ viewport: { width: l, height: h }, deviceScaleFactor: 2, locale: "fr-FR" });
      await ctx.addCookies([{ name: T.split("=")[0], value: T.split("=").slice(1).join("="), url: B }]);
      const p = await ctx.newPage(); p.on("pageerror", (e) => console.error("JS :", e.message));
      await p.addInitScript(() => { window.print = () => {}; });
      // Aide par l'IA simulée : 5 propositions, puis la proposition d'exemple après une courte attente (pour capturer « L'IA prépare… »)
      let restantes = 5;
      await p.route("**/api/ia/lecon", async (route) => {
        if (route.request().method() === "GET") return route.fulfill({ json: { actif: true, abonne: true, restantes, parJour: 5 } });
        await new Promise((ok) => setTimeout(ok, 4000)); restantes--;
        return route.fulfill({ json: { fiche: PROPOSITION, restantes, parJour: 5 } });
      });
      return p;
    };
    const nettoie = (p) => p.evaluate(() => document.querySelectorAll(".sheet-bg").forEach((x) => x.remove()));
    const cap = async (p, nom) => { await p.waitForTimeout(1200); await nettoie(p); await p.screenshot({ path: path.join(ICI, nom + ".png") }); };
    const haut = async (p, sel, y) => { await p.evaluate(([s, y]) => { const e = document.querySelector(s); window.scrollTo(0, e.getBoundingClientRect().top + scrollY - y); }, [sel, y]); await p.waitForTimeout(500); };
    const aller = async (p, h, sel) => { await p.goto(B + "/app/?noel=0#" + h); await p.waitForSelector(sel); await p.waitForTimeout(1200); };

    let p = await contexte();
    await aller(p, "/", `a[href="#/classe/${ID}"]`);
    await aller(p, `/classe/${ID}`, "#niveau");
    await haut(p, `a[href="#/classe/${ID}/lecons"]`, 260); await cap(p, "cap-classe");
    await aller(p, `/classe/${ID}/lecon/${LID}`, "#lcLecon");
    await p.fill('[data-k="seance"]', "Les modes de reproduction des vertébrés (1)");
    await p.fill('[data-k="materiel"]', "Images d’animaux, tableau, craie");
    await p.fill('[data-k="duree"]', "45 min");
    await p.waitForSelector("#lcIABtn");
    await haut(p, "#lcLecon", 250); await cap(p, "cap-entete");
    await haut(p, "#lcIA", 330); await cap(p, "cap-bouton");
    await p.click("#lcIABtn"); await p.waitForTimeout(600);
    await nettoie(p); await p.screenshot({ path: path.join(ICI, "cap-attente.png") });
    await p.waitForSelector("#lcIAMsg", { timeout: 15000 });
    await haut(p, "#lcIA", 90); await cap(p, "cap-rempli");
    await haut(p, "#lcSit", 120); await cap(p, "cap-situation");
    await p.evaluate(() => document.querySelectorAll("#lcDer details").forEach((d, i) => { d.open = i === 2; }));
    await haut(p, "#lcDer", 90); await cap(p, "cap-deroulement");
    await p.evaluate(() => { document.querySelectorAll("#lcDer details").forEach((d, i) => { d.open = i === 5; }); });
    await p.fill('[data-der="ens"][data-i="5"]', "Écris O pour ovipare ou V pour vivipare : canard, mouton, crocodile, lapin, margouillat.");
    await p.fill('[data-der="elev"][data-i="5"]', "Canard O, mouton V, crocodile O, lapin V, margouillat O.");
    await haut(p, "#lcDer details:nth-child(6)", 120); await cap(p, "cap-corriger");
    await p.waitForTimeout(1500);
    await aller(p, `/classe/${ID}/lecon/${LID}/fiche`, "#fiche"); await cap(p, "cap-fiche-tel");
    await p.context().close();
    p = await contexte(1400, 1000);
    await aller(p, "/", `a[href="#/classe/${ID}"]`);
    await aller(p, `/classe/${ID}/lecon/${LID}/fiche`, "#fiche"); await nettoie(p);
    await p.locator("#fiche").screenshot({ path: path.join(ICI, "cap-fiche-a4.png") });
    await p.context().close();
    console.log("ok");
  } finally {
    sql(`DELETE FROM classes WHERE id = '${ID}'`);
    sql(`UPDATE users SET abonne_jusqua = NULL, profil = 'enseignant', type_ecole = 'public' WHERE id = 'dev:8'`);
    await nav.close();
  }
})().catch((e) => { console.error(e); process.exit(1); });
