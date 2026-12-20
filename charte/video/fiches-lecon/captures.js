// Captures pour le tutoriel « Les fiches de leçon » (données fictives, base LOCALE seulement).
// Il faut les serveurs locaux (voir AGENTS.md) : node captures.js
// Compte : dev:8 (TRAORÉ Awa, CM1 A, EPP Les Flamboyants). La fiche est créée avec le bouton « Nouvelle fiche de leçon », puis datée du
// mardi 15 décembre 2026 (semaine 13). D'abord mathématiques (leçon du guide : « Le pourcentage »), puis sciences (« La reproduction des vertébrés »).
// Le contenu (habiletés, situation, déroulement) est tapé dans la capture, comme le ferait l'enseignante.
// L'aide par l'IA est cachée (réponse simulée « hors service » dans le navigateur) : elle a sa propre vidéo (../aide-ia/).
// À la fin : classe supprimée.
const path = require("path");
const { chromium } = require("playwright");
const { B, J, sql, session, appel, sansLimite } = require("../../../tests/outils");
const ICI = __dirname;
const ID = "vidlecons01";

(async () => {
  sql("DELETE FROM rate");
  sql(`DELETE FROM sessions WHERE user_id = 'dev:8'`); sql(`DELETE FROM classes WHERE user_id = 'dev:8'`); sql(`DELETE FROM users WHERE id = 'dev:8'`);
  const T = await session(8);
  sansLimite();
  const nav = await chromium.launch({ args: ["--lang=fr-FR"], env: { ...process.env, LANG: "fr_FR.UTF-8" } }); // champ de date au format français (jj/mm/aaaa)
  try {
    await appel(T, "/api/me/inscription", "POST", { nom: "TRAORÉ Awa", whatsapp: "0708080808", drena: "Divo", iepp: "Divo 3", secteur: "Les Palmiers", cgu: true, profil: "enseignant", typeEcole: "public" });
    sql(`UPDATE users SET essai_fin = ${Date.now() + 14 * J}, abonne_jusqua = NULL WHERE id = 'dev:8'`);
    const r = await appel(T, `/api/classes/${ID}`, "PUT", { data: { creeLe: Date.now(), niveau: "CM1", classe: "CM1 A", annee: "2026-2027", enseignant: "TRAORÉ Awa", ecole: "EPP Les Flamboyants",
      iepp: "Divo 3", drena: "Divo", secteur: "Les Palmiers", eleves: [], tests: {} }, updatedAt: Date.now() });
    if (r.s >= 300) throw new Error("classe : " + r.t);

    const contexte = async (l = 360, h = 740) => {
      const ctx = await nav.newContext({ viewport: { width: l, height: h }, deviceScaleFactor: 2, locale: "fr-FR" });
      await ctx.addCookies([{ name: T.split("=")[0], value: T.split("=").slice(1).join("="), url: B }]);
      const p = await ctx.newPage(); p.on("pageerror", (e) => console.error("JS :", e.message));
      await p.addInitScript(() => { window.print = () => {}; });
      await p.route("**/api/ia/lecon", (route) => route.fulfill({ json: { actif: false, abonne: false, restantes: 0, parJour: 5 } }));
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
    await aller(p, `/classe/${ID}/lecons`, "#newLecon"); await cap(p, "cap-liste-vide");
    await p.click("#newLecon"); await p.waitForSelector("#lcLecon");
    await p.fill("#lcDate", "2026-12-15"); await p.dispatchEvent("#lcDate", "change");
    await p.evaluate(() => document.activeElement?.blur());
    await p.selectOption("#lcDisc", "maths"); await p.evaluate(() => document.activeElement?.blur()); await p.waitForTimeout(500);
    await cap(p, "cap-entete-maths");
    await p.selectOption("#lcDisc", "sciences"); await p.evaluate(() => document.activeElement?.blur()); await p.waitForTimeout(500);
    await cap(p, "cap-entete-sciences");
    await haut(p, "#lcLecon", 260); await cap(p, "cap-lecon-sciences");
    await p.fill('[data-k="seance"]', "Les modes de reproduction des vertébrés (1)");
    await p.fill('[data-k="materiel"]', "Images d’animaux, tableau, craie");
    await p.fill('[data-k="duree"]', "45 min");
    await haut(p, '[data-k="seance"]', 160); await cap(p, "cap-champs");
    const hab = [["Identifier", "les vertébrés ovipares et les vertébrés vivipares"], ["Connaître", "les deux modes de reproduction des vertébrés"], ["Classer", "des animaux familiers selon leur mode de reproduction"]];
    for (const [i, [h, c]] of hab.entries()) { await p.fill(`[data-hab="h"][data-i="${i}"]`, h); await p.fill(`[data-hab="c"][data-i="${i}"]`, c); }
    await haut(p, "#lcHab", 120); await cap(p, "cap-habiletes");
    await p.fill("#lcSit", "La poule de Koffi a couvé ses œufs et des poussins sont nés. Le même jour, la chèvre de sa voisine a mis bas deux chevreaux. Koffi se demande pourquoi certains animaux pondent des œufs et d’autres non. Observe des animaux de ton entourage et classe-les.");
    const der = [
      ["Qu’est-ce qu’un vertébré ? Citez trois vertébrés de votre entourage.", "TC", "La poule, la chèvre, le poisson."],
      ["Observez les images : poule, chèvre, tilapia, chat. Comment naissent leurs petits ? Classez-les en deux groupes.", "TG", "Poule et tilapia pondent des œufs (ovipares) ; chèvre et chat donnent naissance à leurs petits (vivipares)."],
      ["Écris O pour ovipare ou V pour vivipare : canard, mouton, crocodile.", "TI", "Canard O, mouton V, crocodile O."],
    ];
    await p.evaluate(() => document.querySelectorAll("#lcDer details").forEach((d) => { d.open = true; }));
    for (const [i, [e, s, el]] of der.entries()) { await p.fill(`[data-der="ens"][data-i="${i}"]`, e); await p.fill(`[data-der="strat"][data-i="${i}"]`, s); await p.fill(`[data-der="elev"][data-i="${i}"]`, el); }
    await p.evaluate(() => document.querySelectorAll("#lcDer details").forEach((d, i) => { d.open = i === 1; }));
    await haut(p, "#lcSit", 120); await cap(p, "cap-situation");
    await haut(p, "#lcDer details:nth-child(2)", 90); await cap(p, "cap-deroulement");
    await p.waitForTimeout(1500);
    await p.click('.pass-nav a'); await p.waitForSelector("#fiche"); await cap(p, "cap-fiche-tel");
    await aller(p, `/classe/${ID}/lecons`, "#newLecon"); await cap(p, "cap-liste");
    await p.context().close();
    p = await contexte(1400, 1000);
    await aller(p, "/", `a[href="#/classe/${ID}"]`);
    await aller(p, `/classe/${ID}/lecons`, "#newLecon");
    await p.click(`a[href^="#/classe/${ID}/lecon/"]`); await p.waitForSelector("#lcLecon");
    await p.click('.pass-nav a'); await p.waitForSelector("#fiche"); await p.waitForTimeout(1200); await nettoie(p);
    await p.locator("#fiche").screenshot({ path: path.join(ICI, "cap-fiche-a4.png") });
    await p.context().close();
    console.log("ok");
  } finally {
    sql(`DELETE FROM classes WHERE id = '${ID}'`);
    sql(`UPDATE users SET profil = 'enseignant', type_ecole = 'public' WHERE id = 'dev:8'`);
    await nav.close();
  }
})().catch((e) => { console.error(e); process.exit(1); });
