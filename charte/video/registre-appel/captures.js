// Captures pour le tutoriel « Le registre d'appel » (données fictives, base LOCALE seulement).
// Il faut les serveurs locaux (voir AGENTS.md) : node captures.js
// Compte : dev:8 (TRAORÉ Awa, CE1 A de 32 élèves, EPP Les Flamboyants). L'appel montré est celui du vendredi 18 décembre 2026 (adresse …/presences/2026-12-18) ;
// l'application prend l'heure du serveur, donc la ligne « Revenir à aujourd'hui » est remplacée par « Aujourd'hui » dans la capture.
// Absences fictives du mois de décembre déjà notées ; l'appel du jour est fait dans la capture (touches « Matin » / « Après-midi »).
// À la fin : classe supprimée, compte rendu au profil enseignant.
const path = require("path");
const { chromium } = require("playwright");
const { B, J, sql, session, appel, sansLimite } = require("../../../tests/outils");
const ICI = __dirname;
const ID = "vidregistre01", JOUR = "2026-12-18";
const NOMS = ["KOUADIO", "KONAN", "TRAORÉ", "YAO", "BAMBA", "DIARRA", "KONE"], PF = ["Awa", "Marie", "Fanta", "Aïcha", "Grâce"], PG = ["Paul", "Koffi", "Issa", "Jean", "Ali"];

(async () => {
  sql("DELETE FROM rate");
  sql(`DELETE FROM sessions WHERE user_id = 'dev:8'`); sql(`DELETE FROM classes WHERE user_id = 'dev:8'`); sql(`DELETE FROM users WHERE id = 'dev:8'`);
  const T = await session(8);
  sansLimite();
  const nav = await chromium.launch();
  try {
    await appel(T, "/api/me/inscription", "POST", { nom: "TRAORÉ Awa", whatsapp: "0708080808", drena: "Divo", iepp: "Divo 3", secteur: "Les Palmiers", cgu: true, profil: "enseignant", typeEcole: "public" });
    sql(`UPDATE users SET essai_fin = ${Date.now() + 14 * J}, abonne_jusqua = NULL WHERE id = 'dev:8'`);
    const eleves = Array.from({ length: 32 }, (_, i) => { const f = i % 2 === 1; return { id: `e${i}`, nom: `${NOMS[i % 7]} ${(f ? PF : PG)[Math.floor(i / 7) % 5]}`, sexe: f ? "F" : "G", ajouteLe: Date.now() }; });
    const presences = { semaine: { 1: "j", 2: "j", 3: "", 4: "j", 5: "j", 6: "" }, semaineV: 2, mois: { "2026-12": { jours: {},
      abs: { e6: { 8: "j", 10: "j" }, e11: { 14: "m" }, e15: { 4: "a", 15: "m" }, e20: { 17: "j" }, e27: { 11: "a" } },
      motifs: { e6: "Maladie", e20: "Voyage" } } } };
    const r = await appel(T, `/api/classes/${ID}`, "PUT", { data: { creeLe: Date.now(), niveau: "CE1", classe: "CE1 A", annee: "2026-2027", enseignant: "TRAORÉ Awa", ecole: "EPP Les Flamboyants",
      iepp: "Divo 3", drena: "Divo", secteur: "Les Palmiers", eleves, tests: {}, presences }, updatedAt: Date.now() });
    if (r.s >= 300) throw new Error("classe : " + r.t);

    const contexte = async (l = 360, h = 740) => {
      const ctx = await nav.newContext({ viewport: { width: l, height: h }, deviceScaleFactor: 2, locale: "fr-FR" });
      await ctx.addCookies([{ name: T.split("=")[0], value: T.split("=").slice(1).join("="), url: B }]);
      const p = await ctx.newPage(); p.on("pageerror", (e) => console.error("JS :", e.message));
      await p.addInitScript(() => { window.print = () => {}; });
      return p;
    };
    const nettoie = (p) => p.evaluate(() => { document.querySelectorAll(".sheet-bg").forEach((x) => x.remove());
      const j = document.querySelector(".pr-jour .small"); if (j) j.textContent = "Aujourd’hui"; });
    const cap = async (p, nom) => { await p.waitForTimeout(1500); await nettoie(p); await p.screenshot({ path: path.join(ICI, nom + ".png") }); };
    const haut = async (p, sel, y) => { await p.evaluate(([s, y]) => { const e = document.querySelector(s); window.scrollTo(0, e.getBoundingClientRect().top + scrollY - y); }, [sel, y]); await p.waitForTimeout(500); };
    const aller = async (p, h, sel) => { await p.goto(B + "/app/?noel=0#" + h); await p.waitForSelector(sel); await p.waitForTimeout(1200); };

    let p = await contexte();
    await aller(p, "/", `a[href="#/classe/${ID}"]`);
    await aller(p, `/classe/${ID}`, "#printList");
    await haut(p, `a[href="#/classe/${ID}/presences"]`, 200); await cap(p, "cap-classe");
    await aller(p, `/classe/${ID}/presences/${JOUR}`, ".pr-liste"); await cap(p, "cap-appel-vide");
    // L'appel du jour (élèves du haut de la liste) : n° 2 absent le matin, n° 3 l'après-midi, n° 5 toute la journée
    const touche = async (n, m) => { await p.click(`.pr-liste > li:nth-child(${n}) .pr-b[data-m="${m}"]`); await p.waitForTimeout(400); };
    await touche(2, "m"); await touche(3, "a"); await touche(5, "m"); await touche(5, "a");
    await cap(p, "cap-appel");
    await haut(p, ".pr-nav", 70); await cap(p, "cap-appel-haut");
    await haut(p, ".stats", 160); await cap(p, "cap-mois");
    const idDe = (n) => p.getAttribute(`.pr-liste > li:nth-child(${n}) .pr-b`, "data-el");
    const n2 = await idDe(2), n5 = await idDe(5);
    await p.fill(`[data-motif="${n2}"]`, "Maladie"); await p.fill(`[data-motif="${n5}"]`, "Funérailles"); await p.waitForTimeout(600);
    await haut(p, ".pr-motif", 150); await cap(p, "cap-motif");
    await p.click(".pr-semaine summary"); await p.waitForTimeout(400);
    await haut(p, ".pr-semaine", 80); await cap(p, "cap-jours");
    // Un jour férié : le vendredi 25 décembre, « Ce jour » → « Pas de classe »
    await aller(p, `/classe/${ID}/presences/2026-12-25`, "#prType"); await p.selectOption("#prType", ""); await p.waitForTimeout(800);
    await p.waitForTimeout(1500); await nettoie(p); await p.evaluate(() => { const j = document.querySelector(".pr-jour .small"); if (j) j.textContent = ""; });
    await p.screenshot({ path: path.join(ICI, "cap-ferie.png") });
    await aller(p, `/classe/${ID}/presences/fiche/2026-12`, "#fiche"); await cap(p, "cap-fiche-tel");
    await p.context().close();
    p = await contexte(1400, 1000);
    await aller(p, "/", `a[href="#/classe/${ID}"]`);
    await aller(p, `/classe/${ID}/presences/fiche/2026-12`, "#fiche"); await nettoie(p);
    await p.locator("#fiche").screenshot({ path: path.join(ICI, "cap-fiche-a4.png") });
    await p.context().close();
    console.log("ok");
  } finally {
    sql(`DELETE FROM classes WHERE id = '${ID}'`);
    sql(`UPDATE users SET profil = 'enseignant', type_ecole = 'public' WHERE id = 'dev:8'`);
    await nav.close();
  }
})().catch((e) => { console.error(e); process.exit(1); });
