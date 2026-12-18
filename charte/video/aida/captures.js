// Captures pour la vidéo de vente « Vos fiches prêtes en quelques minutes » (méthode AIDA ; données fictives, base LOCALE seulement).
// Il faut les serveurs locaux (voir tests/lancer.sh) : node captures.js
// Compte : dev:8 (TRAORÉ Awa, CE1 A de 32 élèves, EPP Les Flamboyants). À la fin : classe supprimée, compte rendu au profil enseignant.
const path = require("path");
const { chromium } = require("playwright");
const { B, J, sql, session, appel, sansLimite } = require("../../../tests/outils");
const ICI = __dirname;
const annee = (() => { const d = new Date(), y = d.getUTCMonth() >= 7 ? d.getUTCFullYear() : d.getUTCFullYear() - 1; return `${y}-${y + 1}`; })();
const NOMS = ["KOUADIO", "KONAN", "TRAORÉ", "YAO", "BAMBA", "DIARRA", "KONE"], PF = ["Awa", "Marie", "Fanta", "Aïcha", "Grâce"], PG = ["Paul", "Koffi", "Issa", "Jean", "Ali"];
const MAX = { exp_texte: 30, eveil_milieu: 30, dictee: 10, maths: 30, lecture: 10, poes_chant: 10 };
const ID = "vidaidaficheo01";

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
    const m = {};
    for (const [mat, max] of Object.entries(MAX)) { m[mat] = {}; eleves.forEach((e, i) => { m[mat][e.id] = Math.round(Math.min(1, 0.35 + ((i * 37) % 55) / 100) * max * 2) / 2; }); }
    // Plan de session hebdomadaire (lundi, mardi, jeudi, vendredi : pas de classe le mercredi)
    const seance = (obj, act, strat, mat, duree) => ({ obj, act, strat, mat, duree, com: "" });
    const jours = {
      lundi: [seance("Identifier le son [ou]", "Lecture du tableau syllabique", "Travail collectif", "Tableau, ardoises", "30 min"), seance("Compter jusqu'à 100", "Jeu du furet", "Travail en groupes", "Bâtonnets", "30 min")],
      mardi: [seance("Lire des mots avec [ou]", "Lecture de mots au tableau", "Travail individuel", "Étiquettes-mots", "30 min"), seance("Additionner sans retenue", "Calcul sur l'ardoise", "Travail collectif", "Ardoises", "30 min")],
      jeudi: [seance("Identifier le son [on]", "Chasse aux mots", "Travail en groupes", "Images", "30 min"), seance("Résoudre un petit problème", "Problème au marché", "Travail en groupes", "Objets du marché", "30 min")],
      vendredi: [seance("Écrire une phrase avec [ou] et [on]", "Dictée de mots", "Travail individuel", "Cahiers", "30 min"), seance("Bilan de la semaine", "Évaluation rapide", "Travail individuel", "Fiches", "30 min")],
    };
    const plans = [{ id: "planvideo01", creeLe: Date.now(), semaine: "15", du: "2027-01-11", au: "2027-01-15", niveau: "CE1", objMensuel: "Lire et écrire des sons complexes", objSemaine: "Lire et écrire les sons [ou] et [on]", jours }];
    const r = await appel(T, `/api/classes/${ID}`, "PUT", { data: { creeLe: Date.now(), niveau: "CE1", classe: "CE1 A", annee, enseignant: "TRAORÉ Awa", ecole: "EPP Les Flamboyants",
      iepp: "Divo 3", drena: "Divo", secteur: "Les Palmiers", eleves, plans, tests: {}, notes: { compositions: { 1: { date: `${annee.slice(0, 4)}-12-10`, m } } } }, updatedAt: Date.now() });
    if (r.s >= 300) throw new Error("classe : " + r.t);

    const contexte = async (l = 360, h = 740) => {
      const ctx = await nav.newContext({ viewport: { width: l, height: h }, deviceScaleFactor: 2, locale: "fr-FR" });
      await ctx.addCookies([{ name: T.split("=")[0], value: T.split("=").slice(1).join("="), url: B }]);
      const p = await ctx.newPage(); p.on("pageerror", (e) => console.error("JS :", e.message));
      await p.addInitScript(() => { window.print = () => {}; });
      return p;
    };
    const nettoie = (p) => p.evaluate(() => document.querySelectorAll(".sheet-bg").forEach((x) => x.remove()));
    const cap = async (p, nom) => { await nettoie(p); await p.screenshot({ path: path.join(ICI, nom + ".png") }); };
    const haut = async (p, sel, y) => { await p.evaluate(([s, y]) => { const e = document.querySelector(s); window.scrollTo(0, e.getBoundingClientRect().top + scrollY - y); }, [sel, y]); await p.waitForTimeout(500); };
    const aller = async (p, h, sel) => { await p.goto(B + "/app/?noel=0#" + h); await p.waitForSelector(sel); await p.waitForTimeout(1200); };

    let p = await contexte();
    await aller(p, "/", `a[href="#/classe/${ID}"]`);
    await aller(p, `/classe/${ID}`, "#printList");
    await haut(p, "#pupils", 150); await cap(p, "cap-eleves");
    await haut(p, `a[href="#/classe/${ID}/notes"]`, 150); await cap(p, "cap-classe");
    await aller(p, `/classe/${ID}/aser`, "#view .card"); await cap(p, "cap-aser");
    await aller(p, `/classe/${ID}/notes`, "#bulletins"); await cap(p, "cap-notes");
    const auj = new Date().toISOString().slice(0, 10);
    await aller(p, `/classe/${ID}/presences/${auj}`, ".pr-nav");
    for (const k of [2, 5]) { const b = p.locator(".pr-b").nth(k); if (await b.count()) await b.click(); }
    await p.waitForTimeout(800); await cap(p, "cap-presences");
    await p.context().close();
    // Fiches A4 en grand
    p = await contexte(1000, 1400);
    await aller(p, "/", `a[href="#/classe/${ID}"]`);
    await aller(p, `/classe/${ID}/plan/planvideo01/fiche`, "#fiche"); await nettoie(p);
    await p.locator("#fiche").screenshot({ path: path.join(ICI, "cap-plan.png") });
    await p.evaluate((c) => sessionStorage.setItem("ficheo:bulletin:" + c, "e" + Array.from({ length: 32 }, (_, i) => i).sort((a, b) => ((b * 37) % 55) - ((a * 37) % 55))[0]), ID);
    await aller(p, `/classe/${ID}/bulletins/1`, "#fiche .bn-page"); await nettoie(p);
    await p.locator("#fiche .bn-page").first().screenshot({ path: path.join(ICI, "cap-bulletin.png") });
    await p.context().close();
    console.log("ok");
  } finally {
    sql(`DELETE FROM classes WHERE id = '${ID}'`);
    sql(`UPDATE users SET profil = 'enseignant', type_ecole = 'public' WHERE id = 'dev:8'`);
    await nav.close();
  }
})().catch((e) => { console.error(e); process.exit(1); });
