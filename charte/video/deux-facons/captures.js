// Captures pour le tutoriel « Deux façons de créer votre fiche » (données fictives, base LOCALE seulement).
// Il faut les serveurs locaux (voir AGENTS.md) : node captures.js
// Compte : dev:8 (TRAORÉ Awa), abonné fictif. Une classe fictive CP1 A avec une fiche PNAPAS déjà faite.
// L'aide par l'IA est SIMULÉE dans le navigateur (page.route sur /api/ia/lecon) : aucun appel à Anthropic, aucune clé ;
// la proposition montrée est un exemple écrit pour la vidéo (EXEMPLE ci-dessous). À la fin : classe supprimée.
const path = require("path");
const { chromium } = require("playwright");
const { B, J, sql, session, appel, sansLimite } = require("../../../tests/outils");
const ICI = __dirname;

const R = (phase, mod, strat, ens, elev, ill) => ({ phase, mod, strat, ens, elev, ...(ill ? { ill } : {}) });
const EXEMPLE = {
  competence: "", theme: "", situation: "",
  habiletes: [{ h: "Former", c: "les syllabes avec « n » : na ; no ; ni ; nu ; né" }, { h: "Lire", c: "les syllabes na ; no ; ni ; nu ; né" }, { h: "Écrire", c: "les syllabes na ; no ; ni" }],
  deroulement: [
    R("Présentation – Routine de lecture", "Je fais", "TC", "-Pointe les lettres « a-i-o-u-é-l-m-n » sur la bande de lecture et les lit 2 fois.", "-Les apprenants observent et suivent.", { t: "etiquettes", d: "a | i | o | u | é | l | m | n" }),
    R("Présentation – Routine de lecture", "Nous faisons", "TC", "-« Nous allons lire ensemble les lettres 2 fois. »", "-Les apprenants lisent ensemble les lettres."),
    R("Présentation – Routine de lecture", "Tu fais", "TI", "-« Y, lis les lettres en les pointant. »", "-Y lit les lettres de la bande."),
    R("Développement – Formation de syllabes", "Je fais", "TC", "-Écrit « n » puis « a », les rapproche et dit : « n et a, ça fait na. »", "-Les apprenants observent et écoutent.", { t: "syllabes", d: "n+a=na ; n+o=no ; n+i=ni ; n+u=nu ; n+é=né" }),
    R("Développement – Formation de syllabes", "Nous faisons", "TC", "-« Ensemble : n et o, ça fait… »", "-Les apprenants forment : na, no, ni, nu, né."),
    R("Développement – Formation de syllabes", "Tu fais", "TI", "-« X, forme la syllabe avec n et i. »", "-X : « n et i, ça fait ni. »"),
    R("Développement – Lecture de syllabes", "Tu fais", "TI", "-« Lisez les syllabes dans votre Décodable. »", "-Chaque apprenant lit les syllabes.", { t: "etiquettes", d: "na | no | ni | nu | né" }),
    R("Évaluation – Lire et écrire des syllabes", "Tu fais", "TI", "-« Écrivez « na » sur vos ardoises. »", "-Chaque apprenant écrit « na »."),
  ],
};

(async () => {
  sql(`DELETE FROM sessions WHERE user_id = 'dev:8'`); sql(`DELETE FROM classes WHERE user_id = 'dev:8'`); sql(`DELETE FROM users WHERE id = 'dev:8'`);
  const T = await session(8);
  sansLimite();
  const nav = await chromium.launch({ env: { ...process.env, LANG: "fr_FR.UTF-8" } });
  const ID = "viddeuxfacons1";
  try {
    await appel(T, "/api/me/inscription", "POST", { nom: "TRAORÉ Awa", whatsapp: "0708080808", drena: "Divo", iepp: "Divo 3", secteur: "Les Palmiers", cgu: true, profil: "enseignant", typeEcole: "public" });
    sql(`UPDATE users SET essai_fin = ${Date.now() + 14 * J}, abonne_jusqua = ${Date.now() + 300 * J} WHERE id = 'dev:8'`);
    const ancienne = { id: "lcm1", creeLe: Date.now() - 864e5, modele: "pnapas", discipline: "lecture", date: "2026-12-15", semaine: 14, semaineAuto: false,
      lecon: "La lettre m / M", leconAuto: false, seanceNo: "1", competence: "", competenceAuto: true, themeAuto: true, theme: "", materiel: "", materielAuto: true,
      documentation: "Décodable CP1", duree: "30 min", habiletes: [], situation: "", deroulement: [] };
    const data = { creeLe: Date.now(), annee: "2026-2027", enseignant: "TRAORÉ Awa", ecole: "EPP Exemple fictif", iepp: "Divo 3", drena: "Divo", secteur: "Les Palmiers",
      eleves: [], tests: {}, niveau: "CP1", classe: "CP1 A", lecons: [ancienne] };
    const r = await appel(T, `/api/classes/${ID}`, "PUT", { data, updatedAt: Date.now() });
    if (r.s >= 300) throw new Error("classe : " + r.t);

    const ctx = await nav.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, locale: "fr-FR" });
    await ctx.addCookies([{ name: T.split("=")[0], value: T.split("=").slice(1).join("="), url: B }]);
    const p = await ctx.newPage(); p.on("pageerror", (e) => console.error("JS :", e.message));
    await p.addInitScript(() => { window.print = () => {}; });
    await p.route("**/api/ia/lecon", async (route) => {
      if (route.request().method() === "GET") return route.fulfill({ json: { actif: true, abonne: true, essai: false, restantes: 5, parJour: 5 } });
      await new Promise((ok) => setTimeout(ok, 6000));
      return route.fulfill({ json: { fiche: EXEMPLE, restantes: 4, parJour: 5 } });
    });
    p.on("dialog", (d) => d.accept());
    const nettoie = () => p.evaluate(() => { document.querySelectorAll(".toast").forEach((x) => x.remove());
      if (!document.querySelector("#capStyle")) { const s = document.createElement("style"); s.id = "capStyle"; s.textContent = ".filigrane,.toast{display:none!important}"; document.head.appendChild(s); } });
    const cap = async (nom) => { await p.waitForTimeout(900); await nettoie(); await p.screenshot({ path: path.join(ICI, nom + ".png") }); };
    const haut = async (sel, y) => { await p.evaluate(([s, y]) => { const e = document.querySelector(s); window.scrollTo(0, e.getBoundingClientRect().top + scrollY - y); }, [sel, y]); await p.waitForTimeout(500); };
    const aller = async (h, sel) => { await p.evaluate((x) => { location.hash = x; }, h); await p.waitForSelector(sel); await p.waitForTimeout(1200); };

    await p.goto(B + "/app/?noel=0"); await p.waitForSelector(`a[href="#/classe/${ID}"]`); await p.waitForTimeout(1000);
    await aller(`#/classe/${ID}`, "#view"); await aller(`#/classe/${ID}/pnapas`, "#lcCmd");
    // La page des fiches : les deux façons
    await haut("#view a.class-card", 90); await cap("cap-liste");
    // 1. Demandez votre fiche
    await p.fill("#lcCmd", "Lecture, la lettre n, séance 2"); await haut(".lc-cmd", 120); await cap("cap-demande");
    await p.click("#lcCmdBtn"); await p.waitForSelector("#lcLecon"); await p.waitForTimeout(400);
    await haut("#lcLecon", 330); await cap("cap-entete");
    await p.waitForSelector("#lcIAMsg", { timeout: 15000 }); await p.waitForTimeout(800);
    await haut("#lcRevoir", 80); await cap("cap-revoir");
    await haut("#lcDer", 80); await p.evaluate(() => document.querySelectorAll("#lcDer details").forEach((d, i) => { d.open = i === 3; })); await haut("#lcDer details:nth-of-type(4)", 80); await cap("cap-ia-rempli");
    await p.click("#lcImprimer"); await p.waitForSelector("#lcVerOk"); await p.waitForTimeout(500); await cap("cap-cocher");
    await p.click("#lcVerNon"); await p.waitForTimeout(500);
    // 2. Nouvelle fiche pratique PNAPAS
    await aller(`#/classe/${ID}/pnapas`, "#newLecon");
    await p.click("#newLecon"); await p.waitForSelector("#lcLecon"); await p.waitForTimeout(1200);
    await haut("#lcDisc", 160); await cap("cap-nouvelle");
    await p.selectOption("#lcSeaNo", "3"); await p.waitForTimeout(500); await haut("#lcLecon", 120); await cap("cap-nouvelle-seance");
    await haut("#lcIA", 220); await cap("cap-bouton-ia");
    await ctx.close();
    console.log("ok");
  } finally {
    sql(`DELETE FROM classes WHERE id = '${ID}'`);
    await nav.close();
  }
})().catch((e) => { console.error(e); process.exit(1); });
