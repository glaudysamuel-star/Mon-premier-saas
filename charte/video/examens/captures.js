// Captures pour la vidéo « L'espace examens et concours » (données fictives, base LOCALE seulement).
// Il faut les serveurs locaux (voir tests/lancer.sh) : node captures.js
// Comptes fictifs : YAO Koffi (inspecteur), DIARRA Fanta et KONE Ali (service examens), BAMBA Issa (conseiller),
// KONAN Paul (directeur, EPP Les Flamboyants, publique), KOUADIO Marie (directrice, EPV Les Cocotiers, privée), TRAORÉ Awa (enseignante).
// À la fin, les comptes dev:2 à dev:8 sont rendus au profil enseignant, sans inspection ni école (comme le test 30).
const path = require("path");
const { chromium } = require("playwright");
const { B, J, sql, session, appel, sansLimite } = require("../../../tests/outils");
const ICI = __dirname;
const annee = (() => { const d = new Date(), y = d.getUTCMonth() >= 7 ? d.getUTCFullYear() : d.getUTCFullYear() - 1; return `${y}-${y + 1}`; })();
const NOMS = ["KOUADIO", "KONAN", "TRAORÉ", "YAO", "BAMBA", "DIARRA", "KONE"], PF = ["Awa", "Marie", "Fanta", "Aïcha", "Grâce"], PG = ["Paul", "Koffi", "Issa", "Jean", "Ali"];
// Barèmes de l'évaluation 1 (src/synthese.js)
const MAT = {
  CP1: { graphisme: 10, dessin: 10, edhc: 10, maths: 10, poes_chant: 10 },
  CP2: Object.fromEntries(["dictee", "ecriture", "copie", "exp_ecrite", "dessin", "edhc", "maths", "lecture", "poes_chant"].map((m) => [m, 10])),
  CE1: { exp_texte: 30, eveil_milieu: 30, dictee: 10, maths: 30, lecture: 10, poes_chant: 10 },
  CM1: { exp_texte: 50, eveil_milieu: 50, dictee: 20, maths: 50 },
};
MAT.CE2 = MAT.CE1; MAT.CM2 = MAT.CM1;
let n = 0;
const classe = (ecole, niveau, nom, effectif, graine) => {
  const eleves = Array.from({ length: effectif }, (_, i) => { const f = i % 2 === 1; return { id: `e${graine}x${i}`, nom: `${NOMS[(i + graine) % 7]} ${(f ? PF : PG)[Math.floor(i / 7) % 5]}`, sexe: f ? "F" : "G" }; });
  const d = { creeLe: Date.now(), niveau, classe: nom, annee, ecole, iepp: "Divo 3", drena: "Divo", tests: {}, eleves, notes: {} };
  if (MAT[niveau]) {
    const m = {};
    for (const [mat, max] of Object.entries(MAT[niveau])) { m[mat] = {}; eleves.forEach((e, i) => { m[mat][e.id] = Math.round(Math.min(1, 0.3 + (((i + graine) * 37) % 60) / 100) * max * 2) / 2; }); }
    d.notes.compositions = { 1: { m, absents: [eleves[effectif - 1].id] } };
  }
  if (niveau === "CM2") d.notes.finAnnee = Object.fromEntries(eleves.map((e, i) => [e.id, i === effectif - 1 ? "abandon" : (i * 7 + graine) % 10 < 7 ? "admis" : "redouble"]));
  return d;
};

(async () => {
  sql("DELETE FROM rate");
  sql("DELETE FROM examens_ecoles"); sql("DELETE FROM iepp_membres"); sql("DELETE FROM iepp_secteurs"); sql("DELETE FROM iepps");
  sql("DELETE FROM rattachements"); sql("DELETE FROM secteurs"); sql("DELETE FROM membres"); sql("DELETE FROM ecoles");
  const ids = "'dev:2', 'dev:3', 'dev:4', 'dev:5', 'dev:6', 'dev:7', 'dev:8'";
  sql(`DELETE FROM sessions WHERE user_id IN (${ids})`); sql(`DELETE FROM classes WHERE user_id IN (${ids})`); sql(`DELETE FROM users WHERE id IN (${ids})`);
  const I = await session(2), S1 = await session(3), S2 = await session(4), C = await session(5), DA = await session(6), DB_ = await session(7), T = await session(8);
  sansLimite();

  const nav = await chromium.launch();
  const contexte = async (qui, l = 360, h = 740) => {
    const ctx = await nav.newContext({ viewport: { width: l, height: h }, deviceScaleFactor: 2, locale: "fr-FR" });
    await ctx.addCookies([{ name: qui.split("=")[0], value: qui.split("=").slice(1).join("="), url: B }]);
    const p = await ctx.newPage(); p.on("pageerror", (e) => console.error("JS :", e.message)); return p;
  };
  const cap = async (p, nom) => { await p.evaluate(() => document.querySelectorAll(".sheet-bg").forEach((x) => x.remove())); await p.screenshot({ path: path.join(ICI, nom + ".png") }); };
  const haut = async (p, sel, y) => { await p.evaluate(([s, y]) => { const e = document.querySelector(s); window.scrollTo(0, e.getBoundingClientRect().top + scrollY - y); }, [sel, y]); await p.waitForTimeout(500); };

  try {
    // 1. Inscription : le directeur choisit « École primaire publique »
    sql(`UPDATE users SET name = 'KONAN Paul' WHERE id = 'dev:6'`);
    let p = await contexte(DA);
    await p.goto(B + "/app/?noel=0#/"); await p.waitForSelector("#bienvenue");
    await p.click('[data-profil="directeur"]'); await p.click('[data-type-ecole="public"]'); await p.waitForTimeout(400);
    await haut(p, ".type-ecole", 470);
    await cap(p, "cap-type");
    await p.context().close();

    const insc = (qui, nom, wa, profil, typeEcole, extra = {}) => appel(qui, "/api/me/inscription", "POST", { nom, whatsapp: wa, drena: "Divo", iepp: "Divo 3", secteur: "Les Palmiers", cgu: true, profil, typeEcole, ...extra });
    await insc(DA, "KONAN Paul", "0706060606", "directeur", "public", { tientClasse: false });
    await insc(DB_, "KOUADIO Marie", "0707070707", "directeur", "prive", { tientClasse: false });
    await insc(T, "TRAORÉ Awa", "0708080808", "enseignant", "public");
    await insc(C, "BAMBA Issa", "0705050505", "conseiller");
    for (const [q, nom, wa] of [[I, "YAO Koffi", "0702020202"], [S1, "DIARRA Fanta", "0703030303"], [S2, "KONE Ali", "0704040404"]]) await insc(q, nom, wa, "inspection");
    sql(`UPDATE users SET essai_fin = ${Date.now() + 10 * J}, abonne_jusqua = NULL, classes_max = 10 WHERE id IN (${ids})`);

    const codeA = (await appel(DA, "/api/ecole", "POST", { nom: "EPP Les Flamboyants", drena: "Divo", iepp: "Divo 3", secteur: "Les Palmiers" })).j.ecole.code;
    await appel(DB_, "/api/ecole", "POST", { nom: "EPV Les Cocotiers", drena: "Divo", iepp: "Divo 3", secteur: "Les Palmiers" });
    sql(`UPDATE ecoles SET verif_admin = 'oui'`);
    await appel(T, "/api/ecole/rejoindre", "POST", { code: codeA });
    for (const m of (await appel(DA, "/api/ecole")).j.ecole.demandes) await appel(DA, `/api/ecole/membres/${m.id}/accepter`, "POST");
    const envoyer = async (qui, d) => { const r = await appel(qui, `/api/classes/vidEx${Date.now().toString(36)}${n++}`, "PUT", { data: d, updatedAt: Date.now() }); if (r.s >= 300) throw new Error("classe : " + r.t); };
    let g = 0;
    for (const [niv, nom, eff] of [["GS", "Grande section", 28], ["CP1", "CP1 A", 42], ["CP2", "CP2 A", 40], ["CE1", "CE1 A", 38], ["CE2", "CE2 A", 36]]) await envoyer(DA, classe("EPP Les Flamboyants", niv, nom, eff, g++));
    for (const [niv, nom, eff] of [["CM1", "CM1 A", 35], ["CM2", "CM2 A", 33]]) await envoyer(T, classe("EPP Les Flamboyants", niv, nom, eff, g++));
    for (const [niv, nom, eff] of [["MS", "Moyenne section", 18], ["CP1", "CP1", 25], ["CP2", "CP2", 24], ["CE1", "CE1", 22], ["CE2", "CE2", 21], ["CM1", "CM1", 20], ["CM2", "CM2", 19]]) await envoyer(DB_, classe("EPV Les Cocotiers", niv, nom, eff, g++));
    const codeS = (await appel(C, "/api/secteur", "POST", { nom: "Les Palmiers", drena: "Divo", iepp: "Divo 3" })).j.secteur.code;
    for (const D of [DA, DB_]) await appel(D, "/api/ecole/secteur", "POST", { code: codeS });
    for (const d of (await appel(C, "/api/secteur")).j.secteur.demandes) await appel(C, `/api/secteur/ecoles/${d.id}/accepter`, "POST");

    const code = (await appel(I, "/api/iepp", "POST", { nom: "Divo 3", drena: "Divo" })).j.iepp.code;
    await appel(C, "/api/secteur/iepp", "POST", { code });
    for (const s of (await appel(I, "/api/iepp")).j.iepp.demandesSecteurs) await appel(I, `/api/iepp/secteurs/${s.id}/accepter`, "POST");

    // 2. Rejoindre l'inspection avec la fonction « Service : examens et concours »
    p = await contexte(S1);
    await p.goto(B + "/app/?noel=0#/iepp"); await p.waitForSelector("#roleIepp");
    await p.fill("#codeRejIepp", code); await p.selectOption("#roleIepp", "sv-examens"); await p.waitForTimeout(300);
    await haut(p, "#rejoindreIepp", 80);
    await cap(p, "cap-rejoindre");
    await p.context().close();
    await appel(S1, "/api/iepp/rejoindre", "POST", { code, role: "sv-examens" });
    await appel(S2, "/api/iepp/rejoindre", "POST", { code, role: "sv-examens" });

    // 3. L'inspecteur accepte (2 personnes au plus)
    p = await contexte(I);
    await p.goto(B + "/app/?noel=0#/iepp"); await p.waitForSelector("text=DIARRA Fanta"); await p.waitForTimeout(800);
    await p.locator("text=DIARRA Fanta").first().evaluate((e) => window.scrollTo(0, e.getBoundingClientRect().top + scrollY - 220)); await p.waitForTimeout(500);
    await cap(p, "cap-accepter");
    await p.context().close();
    for (const m of (await appel(I, "/api/iepp")).j.iepp.demandes) await appel(I, `/api/iepp/membres/${m.id}/accepter`, "POST");

    // Écoles qui n'utilisent pas encore Fichéo, saisies par le service
    await appel(S1, "/api/iepp/examens/ecoles", "POST", { nom: "EPP Les Palmiers", type: "public", effectifs: { CP1: { G: 24, F: 22 }, CP2: { G: 21, F: 23 }, CE1: { G: 20, F: 19 }, CE2: { G: 22, F: 18 }, CM1: { G: 17, F: 19 }, CM2: { G: 18, F: 16 } }, cepe: { G: { inscrits: 18, presents: 18, admis: 14 }, F: { inscrits: 16, presents: 15, admis: 12 } } });
    await appel(S2, "/api/iepp/examens/ecoles", "POST", { nom: "EPP Les Manguiers", type: "public", effectifs: { GS: { G: 12, F: 14 }, CP1: { G: 19, F: 21 }, CP2: { G: 18, F: 17 }, CE1: { G: 16, F: 18 }, CE2: { G: 17, F: 15 }, CM1: { G: 15, F: 16 }, CM2: { G: 14, F: 15 } } });

    // 4. Mon inspection : la carte « Examens et concours »
    p = await contexte(S1);
    await p.goto(B + "/app/?noel=0#/iepp"); await p.waitForSelector("#carteExamens"); await p.waitForTimeout(900);
    await haut(p, "#carteExamens", 330);
    await cap(p, "cap-iepp");
    // 5. Accueil de l'espace
    await p.click("#carteExamens"); await p.waitForSelector("#carteExEffectifs"); await p.waitForTimeout(900);
    await cap(p, "cap-accueil");
    // 6. Effectifs
    await p.click("#carteExEffectifs"); await p.waitForSelector(".ex-tb"); await p.waitForTimeout(900);
    await cap(p, "cap-effectifs");
    // 7. Évaluations
    await p.goto(B + "/app/?noel=0#/iepp/examens/evaluations"); await p.waitForSelector("#ficheExEval"); await p.waitForTimeout(900);
    await cap(p, "cap-evaluations");
    // 8. CEPE
    await p.goto(B + "/app/?noel=0#/iepp/examens/cepe"); await p.waitForSelector("#ficheExCepe"); await p.waitForTimeout(900);
    await cap(p, "cap-cepe");
    // 9. Saisie d'une école
    await p.goto(B + "/app/?noel=0#/iepp/examens/saisie/nouvelle"); await p.waitForSelector("#formSaisie");
    await p.fill("[name=nom]", "EPV Les Palmiers"); await p.click('[data-type="prive"]');
    await p.fill('[data-n="CP1"][data-s="G"]', "14"); await p.fill('[data-n="CP1"][data-s="F"]', "16"); await p.fill('[data-n="CP2"][data-s="G"]', "13");
    await p.waitForTimeout(400);
    await cap(p, "cap-saisie");
    await p.context().close();

    // 10. Les fiches A4 (paysage), en grand
    p = await contexte(S1, 1200, 1000);
    await p.addInitScript(() => { localStorage.setItem("ficheo:situation", "2"); window.print = () => {}; });
    for (const [h, nom] of [["effectifs", "cap-fiche-effectifs"], ["cepe", "cap-fiche-cepe"], ["eval-1", "cap-fiche-eval"]]) {
      await p.goto(B + "/app/?noel=0#/iepp/examens/fiche/" + h); await p.waitForSelector("#fiche table"); await p.waitForTimeout(1200);
      await p.evaluate(() => document.querySelectorAll(".sheet-bg").forEach((x) => x.remove()));
      await p.locator("#fiche").screenshot({ path: path.join(ICI, nom + ".png") });
    }
    await p.context().close();
    console.log("ok");
  } finally {
    for (const t of ["examens_ecoles", "iepp_membres", "iepp_secteurs", "iepps", "rattachements", "secteurs", "membres", "ecoles"]) sql(`DELETE FROM ${t}`);
    sql(`UPDATE users SET profil = 'enseignant', type_ecole = 'public', classes_max = NULL WHERE id IN (${ids})`);
    await nav.close();
  }
})().catch((e) => { console.error(e); process.exit(1); });
