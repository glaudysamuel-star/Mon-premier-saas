// Captures pour le tutoriel « La formule Fiches toutes prêtes au trimestre » (données fictives, base LOCALE seulement).
// Il faut les serveurs locaux (voir AGENTS.md) : node captures.js
// Compte : dev:8 (TRAORÉ Awa), ABONNÉ À L'ANNÉE, sans la formule au trimestre. La date du 7 janvier est avancée par le réglage
// de développement dev.lecons.bascule (retiré à la fin). Paiement en mode test (clé d'imitation sk_test_, serveur tests/mock-saspay.js).
// Les PRIX sont masqués sur les captures (règle des vidéos publiques : aucun prix). Le paiement est simulé : après l'écran des formules,
// pretes_jusqua est posé en base comme le ferait le serveur après un paiement réussi. Classe et fiches fictives retirées à la fin.
const path = require("path");
const { chromium } = require("playwright");
const { B, J, sql, session, appel, sansLimite } = require("../../../tests/outils");
const ICI = __dirname, t0 = Date.now(), CL = "vidprcp1";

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
  sql(`DELETE FROM commandes WHERE user_id = 'dev:8'`); sql(`DELETE FROM droits WHERE user_id = 'dev:8'`);
  const A = await session(1), T = await session(8);
  sansLimite();
  const nav = await chromium.launch();
  try {
    sql(`INSERT OR REPLACE INTO reglages (cle, valeur) VALUES ('dev.lecons.bascule', '${Date.now() - J}')`);
    await appel(T, "/api/me/inscription", "POST", { nom: "TRAORÉ Awa", whatsapp: "0708080808", drena: "Divo", iepp: "Divo 3", secteur: "Les Palmiers", cgu: true, profil: "enseignant", typeEcole: "public" });
    sql(`UPDATE users SET essai_fin = ${Date.now() - 20 * J}, abonne_jusqua = ${Date.UTC(2027, 8, 1)}, pretes_jusqua = NULL, lecons_jusqua = NULL WHERE id = 'dev:8'`);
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
    // Aucun prix à l'écran : montants masqués, bouton « Payer » sans montant
    const sansPrix = (p) => p.evaluate(() => {
      document.querySelectorAll(".sheet-bg").forEach((x) => x.remove());
      document.querySelectorAll(".offre .prix").forEach((x) => x.remove());
      // Une seule offre à l'écran : la formule au trimestre (l'année porte une promotion datée, hors sujet ici)
      document.querySelectorAll(".offre:not([data-o=pretes_trimestre])").forEach((x) => x.remove());
      const b = document.querySelector("#payer"); if (b) b.textContent = "Payer";
      document.querySelectorAll("#modeTest, .testbar").forEach((x) => x.remove());
    });
    const cap = async (p, nom) => { await p.waitForTimeout(1200); await sansPrix(p); await p.screenshot({ path: path.join(ICI, nom + ".png") }); };
    const aller = async (p, h, sel) => { await p.goto(B + "/app/?noel=0#" + h); await p.waitForSelector(sel); await p.waitForTimeout(1200); };
    const haut = async (p, sel, y) => { await p.evaluate(([s, y]) => { const e = document.querySelector(s); window.scrollTo(0, e.getBoundingClientRect().top + scrollY - y); }, [sel, y]); await p.waitForTimeout(500); };

    let p = await contexte();
    await aller(p, "/", `a[href="#/classe/${CL}"]`);
    // 1. Classe → fiches pratiques → « Fiches toutes prêtes »
    await aller(p, `/classe/${CL}/pnapas`, ".bq-carte"); await cap(p, "cap-carte");
    // 2. Abonné à l'année sans la formule : « Voir la formule »
    await p.click(".bq-carte"); await p.waitForSelector(`a[href="#/abonnement/pretes"]`); await cap(p, "cap-refus");
    // 3. La formule au trimestre est déjà choisie
    await p.click(`a[href="#/abonnement/pretes"]`); await p.waitForSelector(".offre[data-o=pretes_trimestre].on");
    await p.waitForFunction(() => document.querySelector("#payer").textContent !== "Chargement…", null, { timeout: 15000 });
    await haut(p, "#offres", 90); await cap(p, "cap-offre");
    // 4. Moyens de paiement et bouton « Payer »
    await haut(p, ".moyens", 260); await cap(p, "cap-payer");
    // 5. Après le paiement (simulé) : la formule court jusqu'à la fin du trimestre
    sql(`UPDATE users SET pretes_jusqua = ${Date.UTC(2027, 2, 1)} WHERE id = 'dev:8'`);
    // (rechargement, comme au retour de la page de paiement)
    await aller(p, "/abonnement", "#offres"); await p.reload(); await p.waitForSelector("#offres"); await p.waitForTimeout(1500);
    await p.evaluate(() => { const a = [...document.querySelectorAll(".alert-success")].find((x) => /Fiches toutes prêtes jusqu/.test(x.textContent)); window.scrollTo(0, a.getBoundingClientRect().top + scrollY - 150); });
    await cap(p, "cap-bandeau");
    // 6. Fiches toutes prêtes : un bouton par mois
    await aller(p, `/classe/${CL}/banque`, ".bq-telecharger"); await cap(p, "cap-mois");
    // 7. Tout le mois d'un coup, avec l'en-tête de la classe
    await p.click(".bq-telecharger[href]"); await p.waitForTimeout(3000); await cap(p, "cap-imprimer");
    await p.context().close();
    console.log("ok");
  } finally {
    sql(`DELETE FROM classes WHERE id = '${CL}'`); sql(`DELETE FROM commandes WHERE user_id = 'dev:8'`);
    sql(`UPDATE users SET abonne_jusqua = NULL, pretes_jusqua = NULL WHERE id = 'dev:8'`);
    sql(`DELETE FROM reglages WHERE cle = 'dev.lecons.bascule' `);
    sql(`DELETE FROM banque_fiches WHERE id LIKE 'bqvidcp1%'`);
    await nav.close();
  }
})().catch((e) => { console.error(e); process.exit(1); });
