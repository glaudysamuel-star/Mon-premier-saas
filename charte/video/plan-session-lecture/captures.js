// Captures de l'application pour la vidéo « Plan de session en lecture » (données fictives, base LOCALE seulement).
// Il faut les serveurs locaux (voir tests/lancer.sh) : node captures.js
// Le contenu du plan est écrit pour la vidéo (exemple fictif) ; aucun contenu de fiche extérieure n'est repris.
const path = require("path");
const { chromium } = require("playwright");
const { B, J, sql, session, appel, sansLimite } = require("../../../tests/outils");
const ICI = __dirname;
const annee = (() => { const d = new Date(), y = d.getUTCMonth() >= 7 ? d.getUTCFullYear() : d.getUTCFullYear() - 1; return `${y}-${y + 1}`; })();
const s = (obj, act, strat, mat, duree) => ({ obj, act, strat, mat, duree });
const T2 = "Travail collectif, en petits groupes, individuel";
const plan = {
  id: "vidplan1", creeLe: Date.now(), modele: "groupes", discipline: "lecture", semaine: "15", du: "2027-01-11", au: "2027-01-15", mois: "Janvier",
  groupes: [
    { nom: "Débutant-Lettre-Mot", objMois: "Lire les lettres et les syllabes étudiées", objSem: "Lire les syllabes avec m et n" },
    { nom: "Paragraphe-Histoire-Compréhension", objMois: "Lire un court texte et le comprendre", objSem: "Répondre à des questions sur un texte" },
  ],
  jours: {
    lundi: [s("Reconnaître les syllabes étudiées", "Jeu des cartes cachées", "Travail collectif", "Cartes de syllabes", "15 min"),
      s("Lire les syllabes ma, me, mi, mo, mu", "Lecture au tableau", T2, "Tableau des syllabes, ardoises", "30 min"),
      s("Lire un court texte à haute voix", "Lecture à deux", T2, "Livret de textes", "30 min")],
    mardi: [s("Écouter et redire une courte histoire", "Histoire racontée", "Travail collectif", "Histoire de l'enseignant", "15 min"),
      s("Lire les syllabes na, ne, ni, no, nu", "Lecture au tableau", T2, "Tableau des syllabes", "30 min"),
      s("Trouver les personnages d'un texte", "Questions sur le texte", T2, "Texte au tableau, craie", "30 min")],
    jeudi: [s("Lire des mots de deux syllabes", "Course aux mots", "Travail collectif", "Étiquettes de mots", "15 min"),
      s("Lire des mots avec m et n", "Lecture des étiquettes", T2, "Étiquettes de mots", "30 min"),
      s("Dire ce qui se passe dans le texte", "Discussion sur le texte", T2, "Livret de textes", "30 min")],
    vendredi: [s("Revoir les syllabes de la semaine", "Jeu de la marelle", "Travail collectif", "Syllabes tracées au sol", "15 min"),
      s("Écrire les syllabes de la semaine", "Dictée de syllabes", T2, "Ardoises, craie", "30 min"),
      s("Répondre par écrit à deux questions", "Petit questionnaire", T2, "Cahier, texte", "30 min")],
  },
};

(async () => {
  sql("DELETE FROM rate");
  sql("DELETE FROM sessions WHERE user_id = 'dev:7'"); sql("DELETE FROM classes WHERE user_id = 'dev:7'"); sql("DELETE FROM membres WHERE user_id = 'dev:7'"); sql("DELETE FROM users WHERE id = 'dev:7'");
  const T = await session(7);
  sansLimite(["dev:7"]);
  await appel(T, "/api/me/inscription", "POST", { nom: "TRAORÉ Awa", whatsapp: "0707070707", drena: "Divo", iepp: "Divo 3", secteur: "Les Palmiers", cgu: true, profil: "enseignant" });
  sql(`UPDATE users SET essai_fin = ${Date.now() + 10 * J} WHERE id = 'dev:7'`);
  const id = "vidplanclasse";
  const eleves = Array.from({ length: 40 }, (_, i) => ({ id: `e${i}`, nom: `ÉLÈVE ${i + 1}`, sexe: i % 2 ? "F" : "G" }));
  const r = await appel(T, `/api/classes/${id}`, "PUT", { data: { creeLe: Date.now(), niveau: "CE1", classe: "CE1 A", annee, ecole: "EPP Les Flamboyants", iepp: "Divo 3", drena: "Divo", enseignant: "TRAORÉ Awa", eleves, tests: {}, notes: {}, plans: [plan] }, updatedAt: Date.now() });
  if (r.s >= 300) throw new Error("classe : " + JSON.stringify(r));
  const nav = await chromium.launch();
  const ctx = await nav.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, locale: "fr-FR" });
  await ctx.addCookies([{ name: T.split("=")[0], value: T.split("=").slice(1).join("="), url: B }]);
  const p = await ctx.newPage();
  const pose = () => p.waitForTimeout(1300);
  const cap = (nom, opts = {}) => p.screenshot({ path: path.join(ICI, nom + ".png"), ...opts });
  const boites = {};
  const boite = async (sel, nom) => { const b = await p.locator(sel).first().boundingBox(); boites[nom] = b && Object.fromEntries(Object.entries(b).map(([k, v]) => [k, Math.round(v)])); };

  await p.goto(B + "/app/"); await p.waitForSelector(`a[href="#/classe/${id}"]`);
  // 1. Ma classe : carte « Plans de session »
  await p.setViewportSize({ width: 360, height: 740 });
  await p.goto(B + "/app/#/classe/" + id); await p.waitForSelector(`a[href="#/classe/${id}/plans"]`); await pose();
  await p.evaluate((id) => { const a = document.querySelector(`a[href="#/classe/${id}/plans"]`); window.scrollTo(0, a.getBoundingClientRect().top + scrollY - 300); }, id);
  await p.waitForTimeout(500);
  await boite(`a[href="#/classe/${id}/plans"]`, "carte-plans");
  await cap("cap-classe");
  // 2. Nouveau plan : choix du modèle
  await p.setViewportSize({ width: 360, height: 740 });
  await p.goto(B + "/app/#/classe/" + id + "/plans"); await p.waitForSelector("#newPlan"); await pose();
  await p.click("#newPlan"); await p.waitForSelector(".choix-plan"); await p.waitForTimeout(900);
  await boite('[data-type="groupes:lecture"]', "choix-lecture");
  await cap("cap-choix");
  // 3. En-tête et objectifs des groupes
  await p.goto(B + "/app/#/classe/" + id + "/plan/vidplan1"); await p.waitForSelector("[data-g]"); await pose();
  await p.addStyleTag({ content: ".pass-nav { display: none !important; }" });
  await p.evaluate(() => document.querySelectorAll("details.day").forEach((d) => (d.open = false)));
  await p.evaluate(() => document.querySelectorAll('input[type="date"]').forEach((i) => { const v = i.value.split("-").reverse().join("/"); i.type = "text"; i.value = v; }));
  await boite('[data-g="0"][data-gf="objMois"]', "objectifs");
  await cap("cap-entete", { fullPage: true });
  // 4. Lundi ouvert : 3 lignes
  await p.evaluate(() => { const d = document.querySelector('details.day[data-j="lundi"]'); d.open = true; window.scrollTo(0, d.offsetTop - 70); });
  await p.waitForTimeout(600);
  await p.locator('details.day[data-j="lundi"]').screenshot({ path: path.join(ICI, "cap-lundi.png") });
  // 5. Fiche à imprimer (téléphone : bouton ; grand écran : la fiche)
  await p.goto(B + "/app/#/classe/" + id + "/plan/vidplan1/fiche"); await p.waitForSelector("#fiche .pg"); await pose();
  await boite("#print", "imprimer");
  await cap("cap-fiche-tel");
  const c2 = await nav.newContext({ viewport: { width: 1200, height: 900 }, deviceScaleFactor: 2 });
  await c2.addCookies([{ name: T.split("=")[0], value: T.split("=").slice(1).join("="), url: B }]);
  const p2 = await c2.newPage();
  await p2.goto(B + "/app/"); await p2.waitForSelector(`a[href="#/classe/${id}"]`);
  await p2.goto(B + "/app/#/classe/" + id + "/plan/vidplan1/fiche"); await p2.waitForSelector("#fiche .pg"); await p2.waitForTimeout(1500);
  await p2.locator("#fiche .pg-page").first().screenshot({ path: path.join(ICI, "cap-fiche-p1.png") });
  await nav.close();
  console.log("ok", JSON.stringify(boites));
})().catch((e) => { console.error(e); process.exit(1); });
