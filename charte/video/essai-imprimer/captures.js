// Captures pour le tutoriel « Imprimer une fiche préconçue pendant l'essai » (données fictives, base LOCALE seulement).
// Il faut les serveurs locaux (voir AGENTS.md) : node captures.js
// Compte : dev:8 (TRAORÉ Awa), EN ESSAI GRATUIT. Une classe fictive CP1 A ; quatre fiches toutes prêtes fictives (lecture et
// mathématiques, janvier, semaines 14 et 15), ajoutées pour la vidéo puis retirées à la fin, comme la classe.
const path = require("path");
const { chromium } = require("playwright");
const { B, J, sql, session, appel, sansLimite } = require("../../../tests/outils");
const ICI = __dirname, t0 = Date.now(), CL = "vidbqcp1";

const lecture = (son, mots) => ({
  theme: "La vie à l'école", support: "Planche illustrée, tableau",
  habiletes: [{ h: "Identifier", c: `le son [${son}] dans des mots` }, { h: "Lire", c: `des syllabes et des mots avec ${son}` }],
  situation: `À [ÉCOLE], la maîtresse montre une image : ${mots}. Les élèves veulent savoir lire ces mots. Aide-les à trouver le son qui revient.`,
  deroulement: [
    { phase: "Présentation – Rappel", ens: "Lecture des sons de la semaine passée au tableau.", strat: "TC", elev: "Les élèves lisent les sons." },
    { phase: "Développement – Découverte", ens: `Présente l'image et dit les mots : ${mots}. « Quel son entendez-vous ? »`, strat: "TC", elev: `On entend [${son}].` },
    { phase: "Développement – Lecture", ens: "Écrit les syllabes au tableau et les fait lire.", strat: "TI", elev: "Lecture individuelle des syllabes." },
    { phase: "Évaluation", ens: `Entoure les mots où tu entends [${son}].`, strat: "TI", elev: "Les élèves entourent les mots." },
  ],
});
const maths = (titre, obj) => ({
  theme: "Les nombres", support: "Capsules, bâtonnets, ardoises",
  habiletes: [{ h: "Compter", c: obj }, { h: "Écrire", c: "les nombres étudiés" }],
  situation: `À [ÉCOLE], les élèves ramassent des capsules pour la fête. Ils veulent savoir combien ils en ont. Aide-les à ${obj}.`,
  deroulement: [
    { phase: "Présentation – Calcul mental", ens: "Comptine numérique de 1 à 10.", strat: "TC", elev: "Les élèves récitent la comptine." },
    { phase: "Développement – Manipulation", ens: `${titre} avec les capsules, par groupes.`, strat: "TG", elev: "Les groupes comptent leurs capsules." },
    { phase: "Développement – Synthèse", ens: "Fait dire et écrire le nombre trouvé.", strat: "TC", elev: "Ils écrivent le nombre sur l'ardoise." },
    { phase: "Évaluation", ens: "Dessine autant de ronds que le nombre dicté.", strat: "TI", elev: "Les élèves dessinent." },
  ],
});
const FICHES = [
  ["bqvidcp1l1", "lecture", 14, 1, "Le son [a]", "25 min", lecture("a", "un ananas, une salade, un cartable")],
  ["bqvidcp1m1", "maths", 14, 1, "Les nombres de 1 à 5", "30 min", maths("Compter jusqu'à 5", "compter une collection jusqu'à 5")],
  ["bqvidcp1l2", "lecture", 15, 1, "Le son [i]", "25 min", lecture("i", "un lit, un ami, une tirelire")],
  ["bqvidcp1m2", "maths", 15, 1, "Les nombres de 6 à 9", "30 min", maths("Compter jusqu'à 9", "compter une collection jusqu'à 9")],
];

(async () => {
  sql(`DELETE FROM sessions WHERE user_id = 'dev:8'`); sql(`DELETE FROM classes WHERE user_id = 'dev:8'`); sql(`DELETE FROM users WHERE id = 'dev:8'`);
  sql(`DELETE FROM banque_essai WHERE user_id = 'dev:8'`);
  const T = await session(8);
  sansLimite();
  const nav = await chromium.launch();
  try {
    await appel(T, "/api/me/inscription", "POST", { nom: "TRAORÉ Awa", whatsapp: "0708080808", drena: "Divo", iepp: "Divo 3", secteur: "Les Palmiers", cgu: true, profil: "enseignant", typeEcole: "public" });
    sql(`UPDATE users SET essai_fin = ${Date.now() + 14 * J}, abonne_jusqua = NULL, pretes_jusqua = NULL, lecons_jusqua = NULL WHERE id = 'dev:8'`);
    for (const [id, d, s, se, l, du, f] of FICHES)
      sql(`INSERT OR REPLACE INTO banque_fiches (id,niveau,discipline,volet,semaine,seance,lecon,duree,fiche,statut,maj,cree_le) VALUES ('${id}','CP1','${d}','',${s},${se},'${l.replace(/'/g, "''")}','${du}','${JSON.stringify(f).replace(/'/g, "''")}','publiee',${t0},${t0})`);
    const r = await appel(T, `/api/classes/${CL}`, "PUT", { data: { creeLe: Date.now(), annee: "2026-2027", enseignant: "TRAORÉ Awa", ecole: "EPP Les Flamboyants", iepp: "Divo 3", drena: "Divo",
      secteur: "Les Palmiers", eleves: [], tests: {}, niveau: "CP1", classe: "CP1 A", lecons: [] }, updatedAt: Date.now() });
    if (r.s >= 300) throw new Error("classe : " + r.t);

    const contexte = async (l = 360, h = 740) => {
      const ctx = await nav.newContext({ viewport: { width: l, height: h }, deviceScaleFactor: 2, locale: "fr-FR" });
      await ctx.addCookies([{ name: T.split("=")[0], value: T.split("=").slice(1).join("="), url: B }]);
      const p = await ctx.newPage(); p.on("pageerror", (e) => console.error("JS :", e.message));
      await p.addInitScript(() => { window.print = () => {}; });
      p.on("dialog", (d) => d.accept());
      return p;
    };
    const nettoie = (p) => p.evaluate(() => document.querySelectorAll(".sheet-bg").forEach((x) => x.remove()));
    const cap = async (p, nom) => { await p.waitForTimeout(1200); await nettoie(p); await p.screenshot({ path: path.join(ICI, nom + ".png") }); };
    const aller = async (p, h, sel) => { await p.goto(B + "/app/?noel=0#" + h); await p.waitForSelector(sel); await p.waitForTimeout(1200); };

    let p = await contexte();
    await aller(p, "/", `a[href="#/classe/${CL}"]`);
    // 1. Fiches pratiques PNAPAS de la classe : carte « Fiches toutes prêtes »
    await aller(p, `/classe/${CL}/pnapas`, ".bq-carte"); await cap(p, "cap-carte");
    // 2. Écran d'essai : une fiche par matière, choisir un mois
    await p.click(".bq-carte"); await p.waitForSelector(".bq-essai"); await cap(p, "cap-essai");
    // 3. Janvier : bouton « Imprimer » sur chaque fiche
    await p.click(".bq-essai-mois[href$='/banque/01']"); await p.waitForSelector(".bq-imprimer-une"); await cap(p, "cap-liste");
    // 4. La fiche de lecture seule, prête à imprimer
    await p.click(`a[href$="/imprimer/f/bqvidcp1l1"]`); await p.waitForSelector(".bq-page"); await cap(p, "cap-fiche");
    // 5. Retour à la liste : l'autre fiche de lecture est « déjà prise », les mathématiques restent libres
    await aller(p, `/classe/${CL}/banque/01`, ".bq-ligne"); await cap(p, "cap-prise");
    await p.context().close();
    // 6. La fiche imprimée (A4)
    p = await contexte(1400, 1000);
    await aller(p, "/", `a[href="#/classe/${CL}"]`);
    await aller(p, `/classe/${CL}/banque/01/imprimer/f/bqvidcp1l1`, ".bq-page"); await nettoie(p);
    await p.locator(".bq-page").first().screenshot({ path: path.join(ICI, "cap-a4.png") });
    await p.context().close();
    console.log("ok");
  } finally {
    sql(`DELETE FROM classes WHERE id = '${CL}'`); sql(`DELETE FROM banque_essai WHERE user_id = 'dev:8'`);
    sql(`DELETE FROM banque_fiches WHERE id LIKE 'bqvidcp1%'`);
    await nav.close();
  }
})().catch((e) => { console.error(e); process.exit(1); });
