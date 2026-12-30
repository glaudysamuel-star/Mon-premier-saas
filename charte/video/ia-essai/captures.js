// Captures pour la vidéo « L'aide par l'IA : 3 essais gratuits » (données fictives, base LOCALE seulement).
// Il faut les serveurs locaux (voir AGENTS.md) : node captures.js
// Compte : dev:8 (TRAORÉ Awa), EN ESSAI GRATUIT. Trois classes fictives : CM1 A (fiche de leçon de sciences), GS A (préscolaire),
// CE1 A (plan de session et fiche de réflexion). L'aide par l'IA est SIMULÉE dans le navigateur (page.route sur /api/ia/lecon) :
// aucun appel à Anthropic, aucune clé ; les propositions montrées sont des exemples écrits pour la vidéo (EXEMPLES ci-dessous).
// À la fin : classes supprimées, compte remis comme avant.
const path = require("path");
const { chromium } = require("playwright");
const { B, J, sql, session, appel, sansLimite } = require("../../../tests/outils");
const ICI = __dirname;
const JOURS = ["lundi", "mardi", "jeudi", "vendredi"];

const S2 = (o, a, s, m, d) => ({ obj: o, act: a, strat: s, mat: m, duree: d });
const EXEMPLES = {
  lecon: {
    habiletes: [
      { h: "Identifier", c: "les vertébrés ovipares et les vertébrés vivipares" },
      { h: "Connaître", c: "les deux modes de reproduction des vertébrés" },
      { h: "Classer", c: "des animaux familiers selon leur mode de reproduction" },
    ],
    situation: "Au village, la poule de Koffi vient de couver ses œufs et douze poussins sont nés. Le même jour, la chèvre de sa voisine a mis bas deux chevreaux. Koffi se demande pourquoi certains animaux pondent des œufs et d’autres non. Avec tes camarades, observe des animaux de ton entourage et classe-les selon leur mode de reproduction.",
    deroulement: [
      { phase: "Présentation – Rappel", ens: "Qu’est-ce qu’un vertébré ? Citez trois vertébrés de votre entourage.", strat: "TC", elev: "Un animal qui a une colonne vertébrale : la poule, la chèvre, le chat." },
      { phase: "Présentation – Motivation", ens: "Lecture de la situation. Que se demande Koffi ?", strat: "TC", elev: "Pourquoi certains animaux pondent des œufs et d’autres non." },
      { phase: "Développement – Observation", ens: "Observez les images : poule, chèvre, tilapia, chat, lézard. Comment naissent leurs petits ?", strat: "TG", elev: "Les petits de la poule, du tilapia et du lézard sortent d’un œuf." },
      { phase: "Développement – Synthèse", ens: "Que retenez-vous ? Écriture du résumé au tableau.", strat: "TC", elev: "Les ovipares pondent des œufs. Les vivipares donnent naissance à des petits." },
      { phase: "Évaluation", ens: "Écris O pour ovipare ou V pour vivipare : canard, mouton, crocodile, lapin.", strat: "TI", elev: "Canard O, mouton V, crocodile O, lapin V." },
    ],
  },
  presco: { habiletes: [], situation: "", materiel: "Pâte à modeler, planchettes, chiffons humides, quelques vrais fruits (orange, mangue)", deroulement: [
    { phase: "Présentation – Rappel des prérequis", ens: "« Montrez-moi comment on roule la pâte entre les mains. »", strat: "Travail collectif", elev: "Ils roulent un morceau de pâte." },
    { phase: "Présentation – Découverte de la situation", ens: "Dit la situation : la fête approche, nous allons fabriquer des fruits pour décorer la classe.", strat: "Questionnement", elev: "Ils écoutent et répondent." },
    { phase: "Développement – Démonstration", ens: "Montre une orange. Roule la pâte entre les paumes et forme une boule.", strat: "Observation", elev: "Ils observent la maîtresse." },
    { phase: "Développement – Réalisation par groupes", ens: "« Chaque groupe fabrique trois boules : une petite, une moyenne, une grosse. »", strat: "Travail de groupes", elev: "Ils réalisent des boules de différentes tailles." },
    { phase: "Évaluation – Réalisation individuelle", ens: "« Fabrique une orange pour notre fête. » Apprécie les productions avec la classe.", strat: "Travail individuel", elev: "Ils réalisent une boule et applaudissent." },
    { phase: "Évaluation – Rangement et hygiène", ens: "« Rangeons la pâte et lavons-nous les mains. »", strat: "Travail collectif", elev: "Ils rangent le matériel et se lavent les mains." } ] },
  plan: { jours: {
    lundi: [S2("Compter de 1 en 1 jusqu'à 20", "Comptage collectif avec les bâtonnets.\nChaque élève compte sa collection.", "Travail collectif", "Bâtonnets, bande numérique", "30 min"),
            S2("Lire et écrire les nombres de 11 à 20", "Lecture sur la bande numérique.\nÉcriture sur l'ardoise sous la dictée.", "Travail individuel", "Ardoises, craies", "30 min")],
    mardi: [S2("Compter de 2 en 2 jusqu'à 20", "Bonds de 2 en 2 sur la bande numérique.", "Travail en groupes", "Bande numérique, capsules", "30 min"),
            S2("Comparer deux nombres jusqu'à 20", "Deux collections de capsules : où y en a-t-il le plus ?", "Travail en groupes", "Capsules, ardoises", "30 min")],
    jeudi: [S2("Ranger des nombres jusqu'à 20", "Ranger des cartes-nombres du plus petit au plus grand.", "Travail en groupes", "Cartes-nombres", "30 min"),
            S2("Décomposer les nombres de 11 à 20", "15, c'est 10 et 5 : paquets de 10 bâtonnets et bâtonnets seuls.", "Travail individuel", "Bâtonnets, élastiques", "30 min")],
    vendredi: [S2("Évaluer : compter, lire et écrire jusqu'à 20", "Exercices sur l'ardoise : écrire le nombre dicté, compléter la suite.", "Travail individuel", "Ardoises, craies", "30 min"),
               S2("Remédiation", "Les élèves en difficulté recomptent avec les bâtonnets ; les autres font un jeu de dés.", "Travail en groupes", "Bâtonnets, dés", "30 min")] } },
  reflexion: { rep: {
    japprends: { pos: "Les élèves ont bien manipulé les bâtonnets pour former les dizaines.", ame: "Le temps de recherche a été trop court pour certains groupes.", sug: "Allonger le temps de recherche et passer dans les groupes en demandant « Comment as-tu fait ? »." },
  } },
};

(async () => {
  sql(`DELETE FROM sessions WHERE user_id = 'dev:8'`); sql(`DELETE FROM classes WHERE user_id = 'dev:8'`); sql(`DELETE FROM users WHERE id = 'dev:8'`);
  const T = await session(8);
  sansLimite();
  const nav = await chromium.launch();
  const IDS = { cm: "vidiacm1", gs: "vidiags1", ce: "vidiace1" };
  try {
    await appel(T, "/api/me/inscription", "POST", { nom: "TRAORÉ Awa", whatsapp: "0708080808", drena: "Divo", iepp: "Divo 3", secteur: "Les Palmiers", cgu: true, profil: "enseignant", typeEcole: "public" });
    sql(`UPDATE users SET essai_fin = ${Date.now() + 14 * J}, abonne_jusqua = NULL WHERE id = 'dev:8'`);
    const commun = { annee: "2026-2027", enseignant: "TRAORÉ Awa", ecole: "EPP Les Flamboyants", iepp: "Divo 3", drena: "Divo", secteur: "Les Palmiers", eleves: [], tests: {} };
    const lecon = { id: "lc1", creeLe: Date.now(), discipline: "sciences", date: "2026-12-14", semaine: null, semaineAuto: true, lecon: "", leconAuto: true,
      seance: "Les modes de reproduction des vertébrés (1)", materiel: "Images d’animaux, tableau, craie", documentation: "Guide pédagogique", duree: "45 min", habiletes: [{ h: "", c: "" }], situation: "", deroulement: [{ phase: "", ens: "", strat: "", elev: "" }] };
    const prepa = { id: "pr1", creeLe: Date.now(), date: "2027-01-11", discipline: "aec", theme: "ARTS PLASTIQUES", lecon: "MODELAGE", seance: "Séance 1/3 : les boules",
      materiel: "", documentation: "Programme éducatif et guide d’exécution", duree: "20 min", habiletes: [["Identifier", "la pâte à modeler\nles outils du modelage"], ["Réaliser", "des boules"]],
      situation: "Les élèves de la grande section préparent la fête de fin d'année. Pour décorer la classe, ils décident de fabriquer des fruits en pâte à modeler.", etapes: [{ etape: "", maitre: "", strategie: "", enfants: "" }] };
    const vide = () => Object.fromEntries(JOURS.map((j) => [j, [0, 1].map(() => ({ obj: "", act: "", strat: "", mat: "", duree: "", com: "" }))]));
    const plan = { id: "pl1", creeLe: Date.now(), semaine: "17", du: "2027-01-11", au: "2027-01-15", niveau: "CE1", objMensuel: "Les nombres jusqu'à 100", objSemaine: "Compter, lire, écrire et comparer les nombres jusqu'à 20", jours: vide() };
    for (const [id, data] of [[IDS.cm, { niveau: "CM1", classe: "CM1 A", lecons: [lecon] }], [IDS.gs, { niveau: "GS", classe: "GS A", presco: { prepas: [prepa] } }], [IDS.ce, { niveau: "CE1", classe: "CE1 A", plans: [plan], reflexions: [] }]]) {
      const r = await appel(T, `/api/classes/${id}`, "PUT", { data: { creeLe: Date.now(), ...commun, ...data }, updatedAt: Date.now() });
      if (r.s >= 300) throw new Error("classe : " + r.t);
    }

    // Aide par l'IA simulée : essai gratuit, 3 essais, puis l'exemple du modèle demandé après une courte attente
    let restantes = 3;
    const contexte = async (l = 360, h = 740) => {
      const ctx = await nav.newContext({ viewport: { width: l, height: h }, deviceScaleFactor: 2, locale: "fr-FR" });
      await ctx.addCookies([{ name: T.split("=")[0], value: T.split("=").slice(1).join("="), url: B }]);
      const p = await ctx.newPage(); p.on("pageerror", (e) => console.error("JS :", e.message));
      await p.addInitScript(() => { window.print = () => {}; });
      await p.route("**/api/ia/lecon", async (route) => {
        const etat = { actif: true, abonne: false, essai: true, essaiRestantes: restantes, essaiTotal: 3, restantes, parJour: 5 };
        if (route.request().method() === "GET") return route.fulfill({ json: etat });
        const m = JSON.parse(route.request().postData() || "{}").modele;
        await new Promise((ok) => setTimeout(ok, 1500)); restantes = Math.max(0, restantes - 1);
        return route.fulfill({ json: { fiche: EXEMPLES[m] || EXEMPLES.lecon, restantes, parJour: 5 } });
      });
      p.on("dialog", (d) => d.accept());
      return p;
    };
    const nettoie = (p) => p.evaluate(() => document.querySelectorAll(".sheet-bg").forEach((x) => x.remove()));
    const cap = async (p, nom) => { await p.waitForTimeout(1200); await nettoie(p); await p.screenshot({ path: path.join(ICI, nom + ".png") }); };
    const haut = async (p, sel, y) => { await p.evaluate(([s, y]) => { const e = document.querySelector(s); window.scrollTo(0, e.getBoundingClientRect().top + scrollY - y); }, [sel, y]); await p.waitForTimeout(500); };
    const aller = async (p, h, sel) => { await p.goto(B + "/app/?noel=0#" + h); await p.waitForSelector(sel); await p.waitForTimeout(1200); };

    let p = await contexte();
    await aller(p, "/", `a[href="#/classe/${IDS.cm}"]`);
    // 1. Fiche de leçon (CM1, sciences)
    await aller(p, `/classe/${IDS.cm}/lecon/lc1`, "#lcIABtn");
    await haut(p, "#lcIA", 330); await cap(p, "cap-lecon-bouton");
    await p.click("#lcIABtn"); await p.waitForSelector("#lcIAMsg", { timeout: 15000 });
    await haut(p, "#lcSit", 120); await cap(p, "cap-lecon-situation");
    await p.evaluate(() => document.querySelectorAll("#lcDer details").forEach((d, i) => { d.open = i === 2; }));
    await haut(p, "#lcDer", 90); await cap(p, "cap-lecon-deroulement");
    // 2. Préscolaire (GS, AEC, modelage)
    restantes = 3; // chaque fiche est montrée comme un premier essai
    await aller(p, `/classe/${IDS.gs}/prepa/pr1`, "#prIABtn");
    await haut(p, "#prIA", 330); await cap(p, "cap-presco-bouton");
    await p.click("#prIABtn"); await p.waitForSelector("#prIAMsg", { timeout: 15000 });
    await haut(p, "#prEtapes", 60); await cap(p, "cap-presco-rempli");
    // 3. Plan de session (CE1)
    restantes = 3; // chaque fiche est montrée comme un premier essai
    await aller(p, `/classe/${IDS.ce}/plan/pl1`, "#iaBtn");
    await haut(p, "#iaZ", 380); await cap(p, "cap-plan-bouton");
    await p.click("#iaBtn"); await p.waitForSelector("#iaMsg", { timeout: 15000 });
    await p.evaluate(() => { const d = document.querySelector('details[data-j="lundi"]'); d.open = true; });
    await haut(p, 'details[data-j="lundi"]', 70); await cap(p, "cap-plan-lundi");
    await p.waitForTimeout(1500);
    // 4. Fiche de réflexion (CE1, mathématiques) : notes rapides, puis mises au propre
    restantes = 1; // dernier essai : la fin de la vidéo montre « abonnez-vous »
    await aller(p, `/classe/${IDS.ce}/reflexions`, "#newRef"); await p.click("#newRef"); await p.waitForSelector("#iaBtn");
    await p.selectOption('[data-h="niveau"]', "CE1"); await p.fill('[data-h="matiere"]', "Mathématiques");
    await p.evaluate(() => { document.querySelectorAll("details.day").forEach((d) => { d.open = d.dataset.l === "japprends"; }); });
    await p.fill('textarea[data-l="japprends"][data-c="pos"]', "bonne manipulation des batonnets");
    await p.fill('textarea[data-l="japprends"][data-c="ame"]', "pas assez de temps pr la recherche");
    await haut(p, 'details[data-l="japprends"] .seance', 90); await cap(p, "cap-ref-notes");
    await p.click("#iaBtn"); await p.waitForSelector("#iaMsg", { timeout: 15000 });
    await haut(p, "#iaZ", 200); await cap(p, "cap-ref-fin-essais");
    await p.evaluate(() => { document.querySelectorAll("details.day").forEach((d) => { d.open = d.dataset.l === "japprends"; }); });
    await haut(p, 'details[data-l="japprends"] .seance', 90); await cap(p, "cap-ref-propre");
    await p.waitForTimeout(1500);
    await p.context().close();
    // 5. Fiche du plan à imprimer (A4)
    p = await contexte(1400, 1000);
    await aller(p, "/", `a[href="#/classe/${IDS.ce}"]`);
    await aller(p, `/classe/${IDS.ce}/plan/pl1/fiche`, "#fiche"); await nettoie(p);
    await p.locator("#fiche").screenshot({ path: path.join(ICI, "cap-plan-a4.png") });
    await p.context().close();
    console.log("ok");
  } finally {
    for (const id of Object.values(IDS)) sql(`DELETE FROM classes WHERE id = '${id}'`);
    sql(`UPDATE users SET abonne_jusqua = NULL, profil = 'enseignant', type_ecole = 'public' WHERE id = 'dev:8'`);
    await nav.close();
  }
})().catch((e) => { console.error(e); process.exit(1); });
