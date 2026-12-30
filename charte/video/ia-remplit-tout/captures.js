// Captures pour la vidéo « L'IA remplit vos fiches de fond en comble » (données fictives, base LOCALE seulement).
// Il faut les serveurs locaux (voir AGENTS.md) : node captures.js
// Compte : dev:8 (TRAORÉ Awa), en essai gratuit. Une classe fictive CE1 A : plan hebdomadaire VIDE, plan de lecture
// par groupes de niveau VIDE, fiche de réflexion VIDE. L'aide par l'IA est SIMULÉE dans le navigateur (page.route sur /api/ia/lecon) :
// aucun appel à Anthropic, aucune clé ; les propositions montrées sont des exemples écrits pour la vidéo (EXEMPLES ci-dessous).
// À la fin : classe supprimée.
const path = require("path");
const { chromium } = require("playwright");
const { B, J, sql, session, appel, sansLimite } = require("../../../tests/outils");
const ICI = __dirname;
const JOURS = ["lundi", "mardi", "jeudi", "vendredi"];

const S2 = (o, a, s, m, d) => ({ obj: o, act: a, strat: s, mat: m, duree: d });
const G = (o, a, s, m) => ({ obj: o, act: a, strat: s, mat: m });
const EXEMPLES = {
  plan: {
    objMensuel: "Lire et écrire des phrases simples",
    objSemaine: "Écrire une phrase simple avec un sujet et un verbe",
    jours: {
      lundi: [S2("Repérer le sujet et le verbe dans une phrase", "L'enseignant écrit au tableau : « Le chat dort. »\nLes élèves lisent la phrase et montrent qui fait l'action.", "Travail collectif", "Tableau, craies", "30 min"),
              S2("Écrire des mots à partir de syllabes", "Les élèves forment des mots avec des cartes-syllabes (ma, la, ri, to) et les écrivent sur l'ardoise.", "Travail en groupes", "Cartes-syllabes, ardoises", "30 min")],
      mardi: [S2("Écrire une phrase avec une majuscule et un point", "Dictée de trois phrases courtes. Correction ensemble : la majuscule au début, le point à la fin.", "Travail individuel", "Cahiers, crayons", "30 min"),
              S2("Écrire une phrase à partir d'une image", "Chaque groupe observe une image (un enfant, un arbre) et écrit une phrase.", "Travail en groupes", "Images, ardoises", "30 min")],
      jeudi: [S2("Compléter une phrase avec un verbe", "« Awa … de l'eau. » Les élèves choisissent le verbe qui convient.", "Travail individuel", "Ardoises, craies", "30 min"),
              S2("Remettre les mots d'une phrase dans l'ordre", "Cartes-mots mélangées : « dort / bébé / Le ». Les élèves reconstruisent la phrase.", "Travail en groupes", "Cartes-mots", "30 min")],
      vendredi: [S2("Évaluer : écrire une phrase simple", "Chaque élève écrit une phrase sur une image donnée. L'enseignant vérifie le sujet, le verbe, la majuscule et le point.", "Travail individuel", "Cahiers, images", "30 min"),
                 S2("Remédiation", "Les élèves en difficulté reconstruisent des phrases avec les cartes-mots ; les autres écrivent une deuxième phrase.", "Travail en groupes", "Cartes-mots, cahiers", "30 min")],
    },
  },
  planG: {
    groupes: [{ objMois: "Lire des syllabes et des mots simples", objSem: "Lire les syllabes avec m, l et r" }, { objMois: "Lire et comprendre une courte histoire", objSem: "Répondre à des questions sur un paragraphe" }],
    jours: Object.fromEntries(JOURS.map((j, n) => [j, [
      G("Chanter et lire ensemble l'alphabet", "Chant de l'alphabet, puis lecture des lettres au tableau.", "Travail collectif", "Tableau, cartes-lettres"),
      G(["Lire les syllabes ma, me, mi", "Lire les syllabes la, le, li", "Lire les syllabes ra, re, ri", "Lire des mots avec m, l et r"][n], "Lecture des cartes-syllabes, puis jeu : « Montre-moi la syllabe… ».", "En petits groupes", "Cartes-syllabes, ardoises"),
      G(["Lire un paragraphe à voix haute", "Répondre à des questions sur le texte", "Raconter l'histoire avec ses mots", "Répondre par écrit à deux questions"][n], "Lecture du texte « Le marché de Koffi », puis questions : qui ? où ? quoi ?", "En petits groupes", "Livre de lecture, ardoises"),
    ]])),
  },
  reflexion: { rep: Object.fromEntries([
    ["routine", "Les élèves ont bien participé au calcul mental.", "Quelques élèves répondent toujours en retard.", "Interroger d'abord les élèves les plus lents."],
    ["prerequis", "Les élèves se souvenaient des nombres jusqu'à 10.", "Le passage à la dizaine reste difficile pour certains.", "Revoir la dizaine avec des paquets de 10 bâtonnets."],
    ["situation", "La situation du marché a intéressé les élèves.", "Certains n'ont pas compris la consigne.", "Faire reformuler la consigne par un élève."],
    ["japprends", "La manipulation des bâtonnets a bien aidé à former les dizaines.", "Le temps de recherche a été trop court pour certains groupes.", "Allonger le temps de recherche et demander « Comment as-tu fait ? »."],
    ["point", "Le résumé au tableau a été bien compris.", "Peu d'élèves ont pris la parole.", "Faire dire le résumé par plusieurs élèves."],
    ["capable", "La plupart des élèves ont réussi l'exercice.", "Quelques élèves confondent encore 12 et 21.", "Prévoir un exercice de lecture des nombres."],
    ["renforcement", "Les exercices ont été faits dans le calme.", "Les plus rapides ont attendu.", "Préparer un exercice de plus pour les plus rapides."],
    ["recuperation", "Les élèves en difficulté ont été regroupés.", "Le groupe était trop grand.", "Travailler avec 4 ou 5 élèves à la fois."],
    ["revision", "La révision des nombres a été utile.", "Le temps a manqué pour finir.", "Commencer la révision plus tôt."],
    ["remediation", "Les erreurs ont été corrigées ensemble.", "Certaines erreurs reviennent chaque semaine.", "Noter les erreurs fréquentes et les reprendre lundi."],
    ["lecture-voix", "Chaque élève a lu au moins une phrase.", "La lecture est encore hésitante.", "Faire relire la même phrase deux fois."],
    ["lecture-correction", "Les erreurs de lecture ont été reprises.", "La correction a pris beaucoup de temps.", "Corriger en petits groupes."],
    ["lecture-mots", "Les mots nouveaux ont été expliqués avec des images.", "Quelques mots restent mal compris.", "Utiliser les mots nouveaux dans des phrases."],
    ["maths-manipulation", "Tous les élèves ont manipulé le matériel.", "Le matériel manquait pour un groupe.", "Préparer le matériel la veille."],
    ["maths-schematisation", "Les élèves ont dessiné les paquets de 10.", "Les dessins étaient parfois trop longs.", "Montrer un schéma simple au tableau."],
    ["maths-questionnement", "Les élèves ont expliqué leur méthode.", "Les questions « pourquoi ? » restent rares.", "Poser « Pourquoi ? » après chaque réponse."],
  ].map(([k, pos, ame, sug]) => [k, { pos, ame, sug }])) },
};

(async () => {
  sql(`DELETE FROM sessions WHERE user_id = 'dev:8'`); sql(`DELETE FROM classes WHERE user_id = 'dev:8'`); sql(`DELETE FROM users WHERE id = 'dev:8'`);
  const T = await session(8);
  sansLimite();
  const nav = await chromium.launch({ env: { ...process.env, LANG: "fr_FR.UTF-8" } });
  const ID = "vidiatout1";
  try {
    await appel(T, "/api/me/inscription", "POST", { nom: "TRAORÉ Awa", whatsapp: "0708080808", drena: "Divo", iepp: "Divo 3", secteur: "Les Palmiers", cgu: true, profil: "enseignant", typeEcole: "public" });
    sql(`UPDATE users SET essai_fin = ${Date.now() + 14 * J}, abonne_jusqua = NULL WHERE id = 'dev:8'`);
    const vide = (n) => Object.fromEntries(JOURS.map((j) => [j, Array.from({ length: n }, (_, i) => ({ obj: "", act: "", strat: "", mat: "", duree: n === 3 ? (i ? "30 min" : "15 min") : "", ...(n === 2 ? { com: "" } : {}) }))]));
    const plan = { id: "pl1", creeLe: Date.now(), semaine: "17", du: "2027-01-11", au: "2027-01-15", niveau: "CE1", objMensuel: "", objSemaine: "", jours: vide(2) };
    const planG = { id: "pg1", creeLe: Date.now() - 1, modele: "groupes", discipline: "lecture", semaine: "17", du: "2027-01-11", au: "2027-01-15", mois: "Janvier",
      groupes: [{ nom: "Débutant-Lettre-Mot", objMois: "", objSem: "" }, { nom: "Paragraphe-Histoire-Compréhension", objMois: "", objSem: "" }], jours: vide(3) };
    const data = { creeLe: Date.now(), annee: "2026-2027", enseignant: "TRAORÉ Awa", ecole: "EPP Les Flamboyants", iepp: "Divo 3", drena: "Divo", secteur: "Les Palmiers",
      eleves: [], tests: {}, niveau: "CE1", classe: "CE1 A", plans: [plan, planG], reflexions: [] };
    const r = await appel(T, `/api/classes/${ID}`, "PUT", { data, updatedAt: Date.now() });
    if (r.s >= 300) throw new Error("classe : " + r.t);

    const contexte = async (l = 360, h = 740) => {
      const ctx = await nav.newContext({ viewport: { width: l, height: h }, deviceScaleFactor: 2, locale: "fr-FR" });
      await ctx.addCookies([{ name: T.split("=")[0], value: T.split("=").slice(1).join("="), url: B }]);
      const p = await ctx.newPage(); p.on("pageerror", (e) => console.error("JS :", e.message));
      await p.addInitScript(() => { window.print = () => {}; });
      await p.addStyleTag?.({ content: "" }).catch(() => {});
      await p.route("**/api/ia/lecon", async (route) => {
        const etat = { actif: true, abonne: true, essai: false, restantes: 5, parJour: 5 };
        if (route.request().method() === "GET") return route.fulfill({ json: etat });
        const m = JSON.parse(route.request().postData() || "{}").modele;
        await new Promise((ok) => setTimeout(ok, 1500));
        return route.fulfill({ json: { fiche: EXEMPLES[m], restantes: 4, parJour: 5 } });
      });
      p.on("dialog", (d) => d.accept());
      return p;
    };
    const nettoie = (p) => p.evaluate(() => { document.querySelectorAll(".sheet-bg,.toast").forEach((x) => x.remove());
      if (!document.querySelector("#capStyle")) { const s = document.createElement("style"); s.id = "capStyle"; s.textContent = ".filigrane,.toast{display:none!important}"; document.head.appendChild(s); } });
    const cap = async (p, nom) => { await p.waitForTimeout(1200); await nettoie(p); await p.screenshot({ path: path.join(ICI, nom + ".png") }); };
    const haut = async (p, sel, y) => { await p.evaluate(([s, y]) => { const e = document.querySelector(s); window.scrollTo(0, e.getBoundingClientRect().top + scrollY - y); }, [sel, y]); await p.waitForTimeout(500); };
    const aller = async (p, h, sel) => { await p.evaluate((x) => { location.hash = x; }, h); await p.waitForSelector(sel); await p.waitForTimeout(1200); };
    const ouvrir = (p, attr, val) => p.evaluate(([a, v]) => document.querySelectorAll("details.day").forEach((d) => { d.open = d.dataset[a] === v; }), [attr, val]);

    let p = await contexte();
    await p.goto(B + "/app/?noel=0"); await p.waitForSelector(`a[href="#/classe/${ID}"]`); await p.waitForTimeout(1000);
    // 1. Plan hebdomadaire vide → tout rempli
    await aller(p, `#/classe/${ID}/plan/pl1`, "#iaBtn"); await ouvrir(p, "j", "");
    await haut(p, '[data-h="objMensuel"]', 250); await cap(p, "cap-plan-vide");
    await p.click("#iaBtn"); await p.waitForSelector("#iaMsg", { timeout: 15000 }); await ouvrir(p, "j", "");
    await haut(p, '[data-h="objMensuel"]', 250); await cap(p, "cap-plan-objectifs");
    await ouvrir(p, "j", "lundi"); await haut(p, 'details[data-j="lundi"]', 70); await cap(p, "cap-plan-lundi");
    // 2. Plan de lecture par groupes de niveau
    await aller(p, `#/classe/${ID}/plans`, "#newPlan");
    await aller(p, `#/classe/${ID}/plan/pg1`, "#iaBtn"); await ouvrir(p, "j", "");
    await haut(p, "#iaZ", 380); await cap(p, "cap-pg-vide");
    await p.click("#iaBtn"); await p.waitForSelector("#iaMsg", { timeout: 15000 });
    await ouvrir(p, "j", "lundi"); await haut(p, 'details[data-j="lundi"] .seance:nth-of-type(2)', 70); await cap(p, "cap-pg-lundi");
    // 3. Fiche de réflexion vide → toutes les rubriques
    await aller(p, `#/classe/${ID}/reflexions`, "#newRef"); await p.click("#newRef"); await p.waitForSelector("#iaBtn");
    await p.selectOption('[data-h="niveau"]', "CE1"); await p.fill('[data-h="matiere"]', "Mathématiques"); await p.waitForTimeout(800);
    await ouvrir(p, "l", ""); await haut(p, "#iaZ", 300); await cap(p, "cap-ref-vide");
    await p.click("#iaBtn"); await p.waitForSelector("#iaMsg", { timeout: 15000 });
    await ouvrir(p, "l", "japprends"); await haut(p, 'details[data-l="japprends"] .seance', 90); await cap(p, "cap-ref-rempli");
    const rid = (await p.evaluate(() => location.hash)).match(/reflexion\/([A-Za-z0-9]+)/)[1];
    await p.waitForTimeout(1500);
    await p.context().close();
    // 4. Fiches à imprimer (A4)
    p = await contexte(1400, 1000);
    await p.goto(B + "/app/?noel=0"); await p.waitForSelector(`a[href="#/classe/${ID}"]`); await p.waitForTimeout(1000);
    for (const [h, nom, sel] of [[`#/classe/${ID}/plan/pl1/fiche`, "cap-plan-a4", ".pg-page"], [`#/classe/${ID}/plan/pg1/fiche`, "cap-pg-a4", ".pg-page"], [`#/classe/${ID}/reflexion/${rid}/fiche`, "cap-ref-a4", "#fiche"]]) {
      await aller(p, h, "#fiche"); await nettoie(p); await p.waitForTimeout(600);
      if (await p.isVisible("#identiteFiche")) throw new Error("identité manquante sur " + nom);
      await p.locator(sel).first().screenshot({ path: path.join(ICI, nom + ".png") });
    }
    await p.context().close();
    console.log("ok");
  } finally {
    sql(`DELETE FROM classes WHERE id = '${ID}'`);
    await nav.close();
  }
})().catch((e) => { console.error(e); process.exit(1); });
