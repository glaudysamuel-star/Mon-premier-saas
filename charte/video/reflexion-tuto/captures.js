// Captures pour la tutoriel « La fiche de réflexion hebdomadaire » (Côte d'Ivoire). Données fictives, base LOCALE seulement.
// Il faut les serveurs locaux (voir AGENTS.md), puis, depuis la racine du dépôt : node charte/video/reflexion-tuto/captures.js
// Compte : dev:7 (enseignante fictive), classe fictive « CE1 A » avec une fiche de réflexion fictive. Aucun prix à l'écran.
// Classe et compte retirés à la fin.
const path = require("path");
const { chromium } = require("playwright");
const { B, sql, session, appel, sansLimite } = require("../../../tests/outils");
const ICI = __dirname, CL = "vidreftu1", RID = "rftuto1", J = 864e5;

(async () => {
  const menage = () => { sql(`DELETE FROM sessions WHERE user_id = 'dev:7'`); sql(`DELETE FROM classes WHERE user_id = 'dev:7' OR id = '${CL}'`); sql(`DELETE FROM users WHERE id = 'dev:7'`); };
  menage();
  const T = await session(7);
  sansLimite();
  const nav = await chromium.launch();
  try {
    const r0 = await appel(T, "/api/me/inscription", "POST", { pays: "CI", nom: "KOUASSI Aya", whatsapp: "0701020304", iepp: "Exemple", drena: "Exemple", secteur: "Exemple", cgu: true, profil: "enseignant", typeEcole: "public" });
    if (r0.s >= 300) throw new Error("inscription : " + r0.t);
    sql(`UPDATE users SET essai_fin = ${Date.now() + 14 * J}, abonne_jusqua = ${Date.now() + 200 * J} WHERE id = 'dev:7'`);
    const prenoms = ["Aya", "Koffi", "Adjoua", "Yao", "Amenan", "Kouamé", "Affoué", "N'Guessan", "Akissi", "Konan"];
    const eleves = Array.from({ length: 40 }, (_, i) => ({ id: "e" + i, nom: `ÉLÈVE ${prenoms[i % 10]} ${i + 1}`, sexe: i % 2 ? "F" : "G", ajouteLe: Date.now() }));
    const R = (pos, ame, sug) => ({ pos, ame, sug });
    const reflexion = { id: RID, creeLe: Date.now(), modele: "ce-maths", niveau: "CE1", matiere: "Mathématiques", semaine: "13", du: "2027-01-04", au: "2027-01-08", rep: {
      routine: R("Calcul mental rapide, élèves attentifs.", "Quelques élèves lents au départ.", "Varier les jeux de calcul."),
      prerequis: R("Les tables de 2 et 3 sont sues.", "Table de 4 fragile.", "Réviser la table de 4 chaque matin."),
      situation: R("Situation du marché bien comprise.", "Consigne trop longue.", "Lire la consigne en deux temps."),
      japprends: R("Bons échanges en groupes.", "Validation un peu rapide.", "Laisser chaque groupe expliquer."),
      point: R("La plupart réussissent l'exercice.", "6 élèves en difficulté.", "Prévoir une remédiation."),
      capable: R("Exercices faits en autonomie.", "Temps trop court.", "Donner 5 minutes de plus."),
      remediation: R("Petit groupe de 6 élèves.", "Matériel insuffisant.", "Préparer des bâtonnets."),
      "maths-manipulation": R("Chaque élève a manipulé les bâtonnets.", "Rangement trop long.", "Préparer les sachets à l'avance."),
      "maths-questionnement": R("Les élèves expliquent leur méthode.", "Toujours les mêmes répondent.", "Interroger les plus timides."),
    } };
    const r = await appel(T, `/api/classes/${CL}`, "PUT", { data: { creeLe: Date.now(), annee: "2026-2027", enseignant: "KOUASSI Aya", ecole: "EPP Exemple fictive", iepp: "Exemple", secteur: "Exemple",
      eleves, tests: {}, niveau: "CE1", classe: "CE1 A", lecons: [], reflexions: [reflexion] }, updatedAt: Date.now() });
    if (r.s >= 300) throw new Error("classe : " + r.t);

    const ctx = await nav.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, locale: "fr-FR" });
    await ctx.addCookies([{ name: T.split("=")[0], value: T.split("=").slice(1).join("="), url: B }]);
    const p = await ctx.newPage(); p.on("pageerror", (e) => console.error("JS :", e.message));
    await p.addInitScript(() => { window.print = () => {}; }); p.on("dialog", (d) => d.accept());
    const propre = () => p.evaluate(() => { document.querySelectorAll("#modeTest, .testbar, .sheet-bg, .toast").forEach((x) => x.remove()); const b = document.querySelector("#btnAide"); if (b) b.style.visibility = "hidden"; });
    const cap = async (nom) => { await p.waitForTimeout(1000); await propre(); await p.screenshot({ path: path.join(ICI, nom + ".png") }); };
    const haut = async (sel, y) => { await p.evaluate(([s, y]) => { const e = document.querySelector(s); window.scrollTo(0, e.getBoundingClientRect().top + scrollY - y); }, [sel, y]); await p.waitForTimeout(500); };
    const aller = async (h, sel) => { await p.goto(B + "/app/?noel=0#" + h); await p.waitForSelector(sel); await p.waitForTimeout(1200); };

    await aller("/", `a[href="#/classe/${CL}"]`);
    // 1. La carte « Fiches de réflexion » dans la classe
    await aller(`/classe/${CL}`, `a[href="#/classe/${CL}/reflexions"]`); await haut(`a[href="#/classe/${CL}/reflexions"]`, 300); await cap("cap-classe");
    // 2. La liste des fiches, avec « Nouvelle fiche de réflexion »
    await aller(`/classe/${CL}/reflexions`, "#newRef"); await cap("cap-liste");
    // 3. L'en-tête : rempli d'après la classe ; niveau, matière, semaine
    await aller(`/classe/${CL}/reflexion/${RID}`, "#rfv"); await cap("cap-entete");
    // 4. Une rubrique ouverte et remplie
    await haut("h2.part", 90); await cap("cap-saisie");
    // 5. Partie 2 : mes pratiques enseignantes, domaines et rubriques modifiables
    await p.evaluate(() => { document.querySelectorAll("details.day").forEach((x) => (x.open = false)); });
    await haut("#p2blocs", 150); await cap("cap-p2");
    // 6. « Fiche à imprimer », puis la feuille A4
    await aller(`/classe/${CL}/reflexion/${RID}/fiche`, "#fiche"); await cap("cap-imprimer");
    await p.setViewportSize({ width: 860, height: 1200 }); await p.waitForTimeout(1200); await propre();
    const f = await p.$("#fiche"), bx = await f.boundingBox();
    await p.screenshot({ path: path.join(ICI, "cap-fiche.png"), clip: { x: bx.x, y: bx.y, width: bx.width, height: Math.round(bx.width * 1.0) } });
    await ctx.close();
    console.log("ok");
  } finally {
    menage(); await nav.close();
  }
})().catch((e) => { console.error(e); process.exit(1); });
