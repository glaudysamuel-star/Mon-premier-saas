// Notes et moyennes : barèmes CP1 à CM2, moyennes, rangs avec ex aequo, appréciations, bilan annuel,
// saisie au téléphone, résultats, fiche imprimée (réservée à l'essai et aux abonnés), export Excel.
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const { B, J, sleep, sql, suite, session, appel, remiseAZero, page, largeur, texteImprime, policesImprimees } = require("./outils");
const { ok, section, fin } = suite("07-notes");

// Les calculs de notes.js, chargés hors du navigateur
function calculs() {
  const ctx = vm.createContext({
    NIVEAUX: ["CP1", "CP2", "CE1", "CE2", "CM1", "CM2"],
    niveauClasse: (d) => d.niveau,
  });
  const code = fs.readFileSync(path.join(__dirname, "../public/app/notes.js"), "utf8");
  return vm.runInContext(code + "\n;({ bareme, resultatsCompo, bilanAnnuel, appreciation, lireNote, rangTexte, libelleCompo })", ctx);
}
const eleves = (n) => Array.from({ length: n }, (_, i) => ({ id: "e" + (i + 1), nom: `ÉLÈVE ${String.fromCharCode(65 + i)}`, sexe: i % 2 ? "F" : "G" }));
// Remplit une composition : notes[i] = notes de l'élève i, dans l'ordre des matières du barème
function compo(N, d, c, notes) {
  const b = N.bareme(d, c), m = {};
  b.matieres.forEach((mat, k) => { m[mat.id] = {}; notes.forEach((ns, i) => { if (ns && ns[k] != null) m[mat.id][d.eleves[i].id] = ns[k]; }); });
  d.notes = d.notes || {}; d.notes.compositions = d.notes.compositions || {};
  d.notes.compositions[c] = { ...(d.notes.compositions[c] || {}), m };
}

(async () => {
  const N = calculs();
  section("Barèmes");
  const b = (niv, c = 1, max) => N.bareme({ niveau: niv, notes: max ? { max } : {} }, c);
  ok(b("CP1", 1).matieres.length === 5 && b("CP1", 1).diviseur === 5 && !b("CP1", 1).matieres.some((m) => m.id === "discr_visuelle") && b("CP1", 2).matieres.length === 9 && b("CP1", 2).diviseur === 9,
    "CP1 : 5 matières sur 10 à l’évaluation 1, sans discrimination visuelle (÷ 5), puis 9 (÷ 9)");
  ok(b("CP2", 1).matieres.length === 9 && b("CP2", 1).sur === 10, "CP2 : 9 matières sur 10");
  ok(["CE1", "CE2"].every((n) => b(n).totalMax === 120 && b(n).diviseur === 12 && b(n).sur === 10 && b(n).matieres.map((m) => `${m.id}:${m.max}`).join(",") === "exp_texte:30,eveil_milieu:30,dictee:10,maths:30,lecture:10,poes_chant:10"),
    "CE1 et CE2 : texte, éveil, maths sur 30, dictée, lecture, poésie-chant sur 10 ; total 120, moyenne sur 10 (÷ 12)");
  ok(b("CM1").totalMax === 170 && b("CM1").diviseur === 8.5 && b("CM1").sur === 20, "CM1 : total sur 170, moyenne sur 20 (÷ 8,5)");
  ok(b("CM2", 2).matieres.length === 4 && b("CM2", 3).matieres.length === 5 && b("CM2", 3).diviseur === 9, "CM2 : EPS ajoutée aux examens blancs (÷ 9)");
  ok(N.libelleCompo("CM2", 3) === "Examen blanc 1" && N.libelleCompo("CM2", 2) === "Évaluation 2" && N.libelleCompo("CE1", 4) === "Évaluation 4",
    "évaluations 1 à 4 ; au CM2, les 3e et 4e sont « Examen blanc 1 et 2 »");
  ok(b("CM1", 1, { exp_texte: 40, dictee: 20, eveil_milieu: 40, maths: 40 }).diviseur === 7, "maximums réglés par l'enseignant : le diviseur suit (140 ÷ 20 = 7)");
  ok(b("CP1", 1, { maths: 40 }).matieres.every((m) => m.max === 10), "CP : barème fixe, réglage ignoré");
  const perso = (niv, p, c = 1) => N.bareme({ niveau: niv, notes: { bareme: "perso", perso: p } }, c);
  const q = { matieres: ["dictee", "maths", "exp_texte", "eveil_milieu"], max: { exp_texte: 40, eveil_milieu: 40, maths: 40, dictee: 20 }, sur: 20 };
  const pc = perso("CE1", q);
  ok(pc.perso && pc.totalMax === 140 && pc.sur === 20 && pc.diviseur === 7 && pc.seuil === 10 && pc.matieres.map((m) => `${m.id}:${m.max}`).join(",") === "exp_texte:40,eveil_milieu:40,dictee:20,maths:40",
    "mon barème (CE1) : 4 matières dans l'ordre des fiches, total sur 140, moyenne sur 20 (÷ 7), admis à partir de 10");
  const pm = perso("CM1", { ...q, max: { exp_texte: 50, eveil_milieu: 50, maths: 50, dictee: 20 } });
  ok(pm.totalMax === 170 && pm.diviseur === 8.5, "mon barème (CM1) : total sur 170, moyenne sur 20");
  ok(perso("CM2", q, 3).matieres.length === 4 && perso("CE2", { ...q, sur: 10 }).sur === 10 && perso("CE2", { ...q, sur: 10 }).seuil === 5, "mon barème : mêmes matières pour toutes les compositions (même les examens blancs) ; moyenne sur 10 possible");
  const cp1 = perso("CP1", { matieres: ["maths", "graphisme", "dessin", "edhc", "exp_texte"], max: { graphisme: 15, dessin: 15, edhc: 15, maths: 15, exp_texte: 15 }, sur: 10 }, 2);
  ok(cp1.perso && cp1.matieres.map((m) => `${m.id}:${m.max}`).join(",") === "graphisme:15,dessin:15,edhc:15,maths:15" && cp1.totalMax === 60 && cp1.diviseur === 6 && cp1.seuil === 5,
    "mon barème (CP1) : matières du CP sur 15 (graphisme, AEC, EDHC, maths), total sur 60, moyenne sur 10 ; matière du CE ignorée");
  ok(perso("CP2", q).perso && perso("CP2", q).matieres.map((m) => m.id).join(",") === "dictee,maths", "CP : seules les matières du CP comptent dans mon barème");
  ok(!N.bareme({ niveau: "CE1", notes: { bareme: "officiel", perso: q } }, 1).perso && N.bareme({ niveau: "CE1", notes: { bareme: "officiel", perso: q } }, 1).totalMax === 120,
    "barème officiel choisi : mon barème gardé de côté, sans effet");
  const bizarre = perso("CE1", { matieres: ["maths", "inconnue", "<b>"], max: { maths: "40", x: 3 }, sur: 15 });
  ok(bizarre.matieres.length === 1 && bizarre.matieres[0].max === 20 && bizarre.sur === 20 && !perso("CE1", { matieres: [], max: {}, sur: 20 }).perso,
    "mon barème mal formé : matières inconnues ignorées, maximum invalide remplacé, sans matière = barème officiel");

  section("Moyennes, rangs, appréciations");
  ok(N.appreciation(4.99, 10) === "Insuffisant" && N.appreciation(5, 10) === "Passable" && N.appreciation(6.5, 10) === "Assez bien"
    && N.appreciation(7.5, 10) === "Bien" && N.appreciation(9, 10) === "Excellent", "appréciations sur 10 : 5 / 6,5 / 7,5 / 9");
  ok(N.appreciation(9.99, 20) === "Insuffisant" && N.appreciation(12, 20) === "Assez bien" && N.appreciation(17.5, 20) === "Excellent", "appréciations sur 20 : 10 / 12 / 15 / 17,5");
  ok(N.lireNote("7,5", 10) === 7.5 && N.lireNote(" 12.25 ", 20) === 12.25 && N.lireNote("", 10) === "", "notes lues avec virgule ou point");
  ok([N.lireNote("11", 10), N.lireNote("-1", 10), N.lireNote("7,555", 10), N.lireNote("abc", 10), N.lireNote("1e1", 20)].every((x) => x === null),
    "notes refusées : au-dessus du maximum, négatives, 3 décimales, lettres");
  const d = { niveau: "CM1", eleves: eleves(5) };
  compo(N, d, 1, [[40, 40, 15, 45], [30, 25, 10, 20], [40, 40, 15, 45], [10, 10, 5, 10], [30, 10]]); // ordre des fiches : texte, éveil, dictée, maths
  d.notes.compositions[1].absents = [];
  let r = N.resultatsCompo(d, 1);
  ok(r.lignes[0].total === 140 && r.lignes[0].moyenne === 16.47 && r.lignes[0].appreciation === "Bien", "CM1 : 140 points ÷ 8,5 = 16,47, « Bien »");
  ok(r.lignes[0].rang === 1 && r.lignes[2].rang === 1 && r.lignes[0].exaequo && r.lignes[1].rang === 3 && r.lignes[3].rang === 4,
    "ex aequo : deux élèves 1ers, le suivant est 3e");
  ok(N.rangTexte(r.lignes[0]) === "1er ex" && N.rangTexte(r.lignes[1]) === "3e", "rang écrit « 1er ex », « 3e » (1re pour une fille)");
  ok(r.lignes[4].moyenne === null && r.lignes[4].rang == null && r.lignes[4].saisies === 2, "élève aux notes incomplètes : pas de moyenne, pas classé");
  ok(r.stats.classes === 4 && r.stats.admis === 3 && r.stats.taux === 75 && r.stats.forte === 16.47 && r.stats.faible === 4.12,
    "statistiques : 3 admis sur 4 classés, 75 %, plus forte 16,47, plus faible 4,12");
  d.notes.compositions[1].absents = ["e2"];
  r = N.resultatsCompo(d, 1);
  ok(r.lignes[1].absent && r.lignes[1].moyenne === null && r.stats.absents === 1 && r.lignes[3].rang === 3, "élève absent : ni moyenne ni rang, le classement se resserre");

  section("Bilan annuel");
  const a = { niveau: "CE1", eleves: eleves(2), notes: {} };
  const tous = (x) => [[x * 3, x * 3, x, x * 3, x, x]];
  [[5, 6, 7, 8], [4, 4, 4, 4]].forEach((moys, i) => moys.forEach((m, k) => {
    compo(N, a, k + 1, i === 0 ? tous(m).concat([null]) : [null, ...tous(m)]);
  }));
  // Les deux élèves ont été remplis séparément : on refusionne
  [1, 2, 3, 4].forEach((c) => { const m = {}; N.bareme(a, c).matieres.forEach((mat, k) => { m[mat.id] = { e1: [5, 6, 7, 8][c - 1] * [3, 3, 1, 3, 1, 1][k], e2: 4 * [3, 3, 1, 3, 1, 1][k] }; }); a.notes.compositions[c] = { m }; });
  let bi = N.bilanAnnuel(a);
  ok(bi.lignes[0].moys.join() === "5,6,7,8" && bi.lignes[0].annuelle === 7.33 && bi.lignes[0].decision === "Admis",
    "formule officielle : (moyenne de 5, 6, 7 + 8 × 2) ÷ 3 = 7,33, admis");
  ok(bi.lignes[1].annuelle === 4 && bi.lignes[1].decision === "Refusé" && bi.stats.admis === 1, "élève à 4 de moyenne : refusé");
  a.notes.formule = "iepp";
  bi = N.bilanAnnuel(a);
  ok(bi.lignes[0].annuelle === 6.8, "formule IEPP : (5 + 6 + 7 + 8 × 2) ÷ 5 = 6,8");
  delete a.notes.compositions[4];
  a.notes.formule = "officielle";
  ok(N.bilanAnnuel(a).lignes[0].annuelle === null, "formule officielle sans la composition 4 : pas encore de moyenne annuelle");

  // ---------- Dans l'application ----------
  const nav = await chromium.launch();
  try {
    remiseAZero();
    sql("DELETE FROM impressions");
    const E = await session(2);
    const id = "notesTest" + Date.now().toString(36);
    // Classes de test précédentes effacées, sauf la classe complète de 01-parcours (utilisée par 08-carnet)
    for (const c of (await appel(E, "/api/classes")).j.classes.filter((c) => !c.deleted && !(c.data.plans?.length && c.data.reflexions?.length)))
      await appel(E, `/api/classes/${c.id}`, "DELETE", { updatedAt: Date.now() });
    const classe = { classe: "CM1 A", niveau: "CM1", ecole: "EPP Les Flamboyants", iepp: "Cocody 1", drena: "Abidjan 1", enseignant: "KOUADIO Marie", annee: "2026-2027",
      eleves: [["KONAN Ange", "G"], ["KOUADIO Marie", "F"], ["TRAORÉ Awa", "F"], ["YAO Paul", "G"]].map(([nom, sexe], i) => ({ id: "el" + i, nom, sexe, ajouteLe: Date.now() })) };
    await appel(E, `/api/classes/${id}`, "PUT", { data: classe, updatedAt: Date.now() });

    section("Saisie au téléphone");
    const p = await page(nav, "telephone", E);
    // La classe arrive du serveur au premier chargement, puis on l'ouvre
    await p.goto(`${B}/app/`); await p.waitForSelector(`a[href="#/classe/${id}"]`);
    await p.click(`a[href="#/classe/${id}"]`); await p.waitForSelector("#niveau");
    ok(await p.isVisible(`a[href="#/classe/${id}/notes"]`), "Ma classe : carte « Notes et moyennes »");
    await p.click(`a[href="#/classe/${id}/notes"]`); await p.waitForSelector(".compo-carte");
    ok((await p.$$(".compo-carte")).length === 4 && /sur 20/.test(await p.textContent(".page-head")), "4 évaluations, notes sur 20 (CM1)");
    ok(/÷ 8,5/.test(await p.textContent("body")), "barème affiché : moyenne = total ÷ 8,5");
    await p.click(`a[href="#/classe/${id}/notes/1"]`); await p.waitForSelector(".saisie .note");
    ok((await p.$$(".mat-choix .chip")).length === 4, "4 matières à choisir");
    // Exploitation de texte : on tape et on passe au suivant avec « Entrée »
    await p.click(".saisie li:nth-child(1) .note");
    for (const v of ["40", "30,5", "40", "10"]) { await p.keyboard.type(v); await p.keyboard.press("Enter"); }
    ok(await p.$eval(".mat-choix .chip:nth-child(1) .num", (e) => e.textContent) === "4/4", "« Entrée » passe à l'élève suivant ; compteur 4/4");
    ok(await p.$eval(".mat-choix .chip:nth-child(2)", (e) => e.getAttribute("aria-selected")) === "true"
      && await p.evaluate(() => document.activeElement === document.querySelector(".saisie li:nth-child(1) .note")), "après le dernier élève : la matière suivante s'ouvre, sur le premier élève");
    // Passage automatique, sans « Suivant » : la dernière note qui manque suffit, même si ce n'est pas le dernier nom (29/12/2026)
    await p.click(".saisie li:nth-child(4) .note"); await p.keyboard.type("10"); await p.keyboard.press("Enter");
    ok(await p.evaluate(() => document.activeElement === document.querySelector(".saisie li:nth-child(1) .note")), "« Suivant » mène à la prochaine note vide");
    for (const v of ["35", "20"]) { await p.keyboard.type(v); await p.keyboard.press("Enter"); }
    await p.keyboard.type("35");
    ok(await p.$eval(".mat-choix .chip:nth-child(2)", (e) => e.getAttribute("aria-selected")) === "true", "dernier élève tapé : on reste un instant sur la matière (pour finir la note)");
    await p.waitForSelector(".mat-choix .chip:nth-child(3)[aria-selected=true]", { timeout: 5000 });
    ok(await p.evaluate(() => document.activeElement === document.querySelector(".saisie li:nth-child(1) .note")), "sans toucher « Suivant » : la matière suivante s'ouvre toute seule, sur le premier élève");
    await p.click(".mat-choix .chip:nth-child(1)"); await p.waitForSelector(".mat-choix .chip:nth-child(1)[aria-selected=true]");
    await p.fill(".saisie li:nth-child(4) .note", "60");
    ok(await p.$eval(".saisie li:nth-child(4) .note", (e) => e.classList.contains("bad")), "note au-dessus du maximum (50) : signalée en rouge");
    await p.fill(".saisie li:nth-child(4) .note", "10");
    for (const [k, notes] of [[2, ["40", "25", "40", "10"]], [3, ["15", "10", "15", "5"]], [4, ["45", "20", "45", "10"]]]) {
      await p.click(`.mat-choix .chip:nth-child(${k})`); await p.waitForSelector(`.mat-choix .chip:nth-child(${k})[aria-selected=true]`);
      for (let i = 0; i < 4; i++) await p.fill(`.saisie li:nth-child(${i + 1}) .note`, notes[i]);
    }
    await p.fill("#dateCompo", "2026-12-10"); await p.dispatchEvent("#dateCompo", "change");
    ok(await largeur(p) <= 360, "saisie : rien ne dépasse de l'écran du téléphone");
    await p.click(`a[href="#/classe/${id}/notes/1/resultats"]`); await p.waitForSelector(".resultats");
    const res = await p.$$eval(".resultats li", (ls) => ls.map((l) => l.textContent.replace(/\s+/g, " ").trim()));
    ok(/^1er ex KONAN Ange.*16,47 ?Bien/.test(res[0]) && /^1re ex TRAORÉ Awa/.test(res[1]) && /^3e KOUADIO Marie.*10,06 ?Passable/.test(res[2]) && /^4e YAO Paul.*4,12 ?Insuffisant/.test(res[3]),
      "résultats : classés par rang, ex aequo, moyennes et appréciations : " + res.join(" | "));
    ok(/3\/4/.test(await p.textContent(".stats")) && /75\s%/.test(await p.textContent(".stats")), "résultats : 3 admis sur 4, 75 % de réussite");
    await p.click(`a[href="#/classe/${id}/notes/1"]`); await p.waitForSelector(".saisie");
    await p.click(".saisie li:nth-child(4) .abs"); await p.waitForSelector(".saisie li:nth-child(4).absent");
    ok(await p.$eval(".saisie li:nth-child(4) .note", (e) => e.disabled), "« Abs » : l'élève est absent, sa note ne se saisit plus");
    await p.click(".saisie li:nth-child(4) .abs"); await p.waitForSelector(".saisie li:nth-child(4):not(.absent)");
    await p.waitForFunction(() => /Enregistré/.test(document.querySelector("#sync")?.textContent || ""), null, { timeout: 15000 }).catch(() => {});
    const serveur = (await appel(E, "/api/classes")).j.classes.find((c) => c.id === id);
    ok(serveur && serveur.data.notes.compositions[1].m.exp_texte.el1 === 30.5 && serveur.data.notes.compositions[1].date === "2026-12-10",
      "notes et date enregistrées sur le serveur (30,5 gardé en nombre)");

    section("Fiche de résultats");
    await p.goto(`${B}/app/#/classe/${id}/notes/1/fiche`); await p.waitForSelector("#fiche"); await sleep(400);
    ok(await p.isVisible("#print") && !(await p.$(".filigrane")), "pendant l'essai : impression possible, sans filigrane");
    const texte = await texteImprime(p);
    ok(/EVALUATION N° 1 DU 10\/12\/2026/.test(texte) && /EPP : Les Flamboyants/.test(texte) && /COURS : CM1 A/.test(texte) && /KONAN Ange/.test(texte) && /16,47/.test(texte) && /1er ex/.test(texte),
      "fiche imprimée (modèle DRENA / IEPP / EPP) : en-tête, élèves, moyennes et rangs");
    ok(JSON.stringify(await p.$$eval("#fiche .dv td.nom", (t) => t.map((x) => x.textContent))) === JSON.stringify(["KONAN Ange", "KOUADIO Marie", "TRAORÉ Awa", "YAO Paul"])
      && await p.$eval("#fiche .dv th", (t) => t.textContent) === "Rang", "élèves par ordre alphabétique, colonne Rang en premier");
    const noms = () => p.$$eval("#fiche .dv td.nom", (t) => t.map((x) => x.textContent));
    await p.click('[data-ordre="merite"]');
    ok(JSON.stringify(await noms()) === JSON.stringify(["KONAN Ange", "TRAORÉ Awa", "KOUADIO Marie", "YAO Paul"]) && await p.$eval('[data-ordre="merite"]', (b) => b.classList.contains("on")),
      "« Ordre de mérite » : rang 1 en haut (ex aequo par ordre alphabétique)");
    await p.reload(); await p.waitForSelector("#fiche");
    ok((await noms())[1] === "TRAORÉ Awa", "ordre de mérite gardé pour la prochaine fois");
    await p.click('[data-ordre="alpha"]');
    ok((await noms())[1] === "KOUADIO Marie", "retour à l'ordre alphabétique");
    ok(/STATISTIQUES/.test(texte) && /75,00 %/.test(texte) && /50,00 %/.test(texte) && /Le Maître du cours/.test(texte) && /L’Inspecteur/.test(texte),
      "fiche imprimée : statistiques garçons / filles / total, signatures");
    ok(JSON.stringify(await p.$$eval("#fiche .dv-stat td.obs", (t) => t.map((x) => x.textContent))) === JSON.stringify(["Passable (moy. 10,30)", "Assez bien (moy. 13,27)", "Passable (moy. 11,78)"]),
      "statistiques : la colonne Observation est remplie (appréciation et moyenne du groupe)");
    ok(!(await p.$(".alert-warning")), "toutes les notes saisies : aucun avertissement");
    const pol = await policesImprimees(p);
    ok(pol.pages === 1 && pol.polices.every((f) => /Arimo|Tinos|Carlito|Saira/.test(f)) && pol.polices.some((f) => /Carlito/.test(f)) && pol.polices.some((f) => /Saira/.test(f)), `fiche sur 1 page A4, polices du modèle (${pol.polices.join(", ")})`);
    await p.click("#print").catch(() => {}); await sleep(600);
    ok(sql("SELECT type FROM impressions WHERE user_id = 'dev:2'").some((i) => i.type === "notes-compo"), "impression notée (type notes-compo)");

    section("Export Excel");
    await p.goto(`${B}/app/#/classe/${id}/notes/1/resultats`); await p.waitForSelector("#exporter");
    const [dl] = await Promise.all([p.waitForEvent("download"), p.click("#exporter")]);
    const csv = fs.readFileSync(await dl.path(), "utf8");
    ok(dl.suggestedFilename() === "ficheo-CM1-A-evaluation-1.csv" && csv.charCodeAt(0) === 0xfeff, "fichier « ficheo-CM1-A-evaluation-1.csv » lisible par Excel");
    ok(/^N°;Nom et prénoms;Sexe;Exploitation de texte \/50;Éveil au milieu \/50;Dictée \/20;/.test(csv.slice(1)) && /KOUADIO Marie;F;30,5;25;10;20;85,5;10,06;3e;Passable/.test(csv),
      "contenu : séparateur « ; », virgule décimale, total, moyenne, rang");

    section("Bilan annuel et CM2");
    await p.goto(`${B}/app/#/classe/${id}/notes/bilan`); await p.waitForSelector("[name=formule]");
    ok((await p.$$("[name=formule]")).length === 2 && await p.isVisible(`a[href="#/classe/${id}/notes/admis/fiche"]`), "bilan : choix de la formule et liste des admis");
    await p.goto(`${B}/app/#/classe/${id}/notes/bilan/fiche`); await p.waitForSelector("#fiche");
    ok(/BILAN ANNUEL/i.test(await p.textContent("#fiche")), "fiche du bilan annuel");

    section("Bulletins de notes");
    await p.goto(`${B}/app/#/classe/${id}/notes`); await p.waitForSelector("#bulletins");
    await p.click("#bulletins"); await p.waitForSelector(`a[href="#/classe/${id}/bulletins/annuel"]`);
    ok((await p.$$(`a[href^="#/classe/${id}/bulletins/"]:not([href$="/photos"])`)).length === 5 && !!(await p.$(`a[href="#/classe/${id}/bulletins/photos"]`)), "bulletins : 4 évaluations, le bulletin de fin d'année et les photos des élèves");
    await p.evaluate((i) => sessionStorage.removeItem("ficheo:bulletin:" + i), id);
    await p.click(`a[href="#/classe/${id}/bulletins/1"]`); await p.waitForSelector("#fiche .bn-page"); await sleep(300);
    const bn = await p.textContent("#fiche");
    ok((await p.$$("#fiche .bn-page")).length === 4 && /BULLETIN DE NOTES/.test(bn) && /Évaluation 1/.test(bn) && /KONAN ANGE/.test(bn) && /16,47 \/ 20/.test(bn) && /1er ex sur 4/.test(bn) && /1re ex sur 4/.test(bn)
      && /Moyenne de la classe/.test(bn) && /LE MAÎTRE/.test(bn) && /LES PARENTS/.test(bn), "bulletins de l'évaluation 1 : un par élève, notes, moyenne, rang, moyenne de la classe, signatures");
    ok(/Bon travail/.test(bn) && /Résultats insuffisants/.test(bn), "observation du maître proposée selon la moyenne");
    ok(await largeur(p) <= 360, "bulletins : rien ne dépasse de l'écran du téléphone");
    await p.selectOption("#bnEleve", "el0"); await p.waitForFunction(() => document.querySelectorAll("#fiche .bn-page").length === 1);
    await p.fill("#bnObs", "Très bon trimestre, bravo Ange."); await sleep(300);
    ok(/Très bon trimestre, bravo Ange\./.test(await p.textContent("#fiche")) && await p.evaluate((i) => state.store.classes[i].data.notes.obs["1"].el0, id) === "Très bon trimestre, bravo Ange.",
      "un seul élève : observation du maître changée et enregistrée");
    {
      const pol = await policesImprimees(p);
      ok(pol.pages === 1, `bulletin d'un élève sur 1 page A4 (${pol.pages})`);
    }
    await p.selectOption("#bnEleve", ""); await p.waitForFunction(() => document.querySelectorAll("#fiche .bn-page").length === 4);
    {
      const pol = await policesImprimees(p);
      ok(pol.pages === 4, `tous les élèves : une page A4 par élève (${pol.pages})`);
    }
    await p.evaluate(() => document.querySelector("#print").click()); await sleep(800);
    ok(sql("SELECT type FROM impressions WHERE user_id = 'dev:2'").some((i) => i.type === "bulletin"), "impression notée (type bulletin)");
    await p.goto(`${B}/app/#/classe/${id}/bulletins/annuel`); await p.waitForSelector("#fiche .bn-page"); await sleep(300);
    const ba = await p.textContent("#fiche");
    ok(/BULLETIN DE FIN D’ANNEE/.test(ba) && /DECISION DU MAÎTRE/.test(ba) && /Admis en CM2/.test(ba) && /Admise en CM2/.test(ba) && /Redouble le CM1/.test(ba) && /compte double/.test(ba)
      && /sans décision/.test(await p.textContent(".alert-warning")), "bulletin de fin d'année : évaluations, moyenne annuelle, décision du maître à cocher, rappel des décisions manquantes");
    await p.evaluate((i) => update(i, (d) => { d.notes.finAnnee = { el0: "admis", el1: "redouble" }; }), id);
    await p.goto(`${B}/app/#/classe/${id}/bulletins`); await p.goto(`${B}/app/#/classe/${id}/bulletins/annuel`); await p.waitForSelector("#fiche .bn-page");
    ok(await p.$eval("#fiche .bn-page .bn-case", (c) => c.textContent) === "X", "décision du maître cochée sur le bulletin (Admis)");

    section("Modèle officiel du CM2");
    const cm2 = { ...classe, classe: "CM2 B", niveau: "CM2", secteur: "", drena: "", iepp: "", eleves: classe.eleves.map((e, i) => ({ ...e, matricule: i === 0 ? "24128209A" : "" })),
      notes: { compositions: { 2: { date: "2027-01-27", m: { exp_texte: { el0: 40, el1: 20 }, eveil_milieu: { el0: 48, el1: 20 }, dictee: { el0: 15, el1: 5 }, maths: { el0: 48, el1: 20 } }, absents: ["el3"] } } } };
    const id2 = id + "cm2";
    await appel(E, `/api/classes/${id2}`, "PUT", { data: cm2, updatedAt: Date.now() });
    await p.goto(`${B}/app/`); await p.waitForSelector(`a[href="#/classe/${id2}"]`);
    await p.goto(`${B}/app/#/classe/${id2}`); await p.waitForSelector(".pupil .mat");
    ok((await p.$$(".pupil .mat")).length === 4, "CM2 : un champ matricule sous chaque élève, dans Ma classe");
    await p.fill(".pupil:nth-child(2) .mat", "26057804m"); await sleep(200);
    await p.click(".pupil:nth-child(2) .details"); await p.waitForSelector("#detMat");
    ok(await p.$eval("#detMat", (e) => e.value) === "26057804M", "CM2 : matricule en majuscules, aussi dans la fiche de l'élève");
    await p.click(".sheet-bg", { position: { x: 5, y: 5 } });
    await p.goto(`${B}/app/#/classe/${id2}/notes/2/fiche`); await p.waitForSelector("#fiche .cm"); await sleep(400);
    ok(/2 élèves n’ont pas de matricule/.test(await p.textContent("body")), "fiche CM2 : rappel des matricules manquants");
    ok(await p.$("#page-paysage") && await p.$eval("#fiche", (f) => f.classList.contains("nf-paysage")), "CM2 : fiche en A4 paysage");
    await p.goto(`${B}/app/#/classe/${id2}/bulletins`); await p.waitForSelector(`a[href="#/classe/${id2}/bulletins/2"]`);
    ok(!(await p.$(`a[href="#/classe/${id2}/bulletins/annuel"]`)) && /CEPE/.test(await p.textContent("body")), "CM2 : bulletins des évaluations, pas de bulletin de fin d'année (le CEPE décide)");
    await p.goto(`${B}/app/#/classe/${id2}/bulletins/annuel`); await p.waitForFunction((i) => location.hash === `#/classe/${i}/bulletins`, id2);
    await p.goto(`${B}/app/#/classe/${id2}/notes/2/fiche`); await p.waitForSelector("#fiche");
    const t2 = await texteImprime(p);
    ok(/EVALUATION N°2\.CM2/.test(t2) && /DIRECTION REGIONALE DE DIVO/.test(t2) && /DIVO 3/.test(t2) && /SECTEUR PEDAGOGIQUE: BOUDOUKOU/.test(t2) && /REPUBLIQUE DE COTE D’IVOIRE/.test(t2),
      "CM2 : en-tête officiel ; DRENA, inspection et secteur repris de l’inscription quand la classe ne les a pas");
    const lignesCm = await p.$$eval("#fiche .cm:not(.cm-bandeaux) tbody tr", (ts) => ts.map((t) => [...t.cells].map((c) => c.textContent.trim()).filter(Boolean).join(" ")));
    ok(lignesCm[0] === "1 24128209A KONAN ANGE M 40 48 15 48 151 17,76 Admis 1" && lignesCm[1] === "2 26057804M KOUADIO MARIE F 20 20 5 20 65 7,65 Refusé 2" && lignesCm[3] === "4 YAO PAUL M Absent",
      "CM2 : matricule, nom en majuscules, sexe M/F, notes, total /170, moyenne /20, décision, rang : " + lignesCm.join(" | "));
    ok(await p.$eval("#fiche .cm td.nom.fille", (t) => t.textContent) === "KOUADIO MARIE", "CM2 : noms des filles en gras, comme le modèle");
    ok(await p.$eval("#fiche td.cm-nb", (t) => getComputedStyle(t).backgroundColor) === "rgb(255, 255, 0)" && await p.$eval("#fiche td.cm-contact", (t) => getComputedStyle(t).backgroundColor) === "rgb(91, 155, 213)"
      && await p.$eval("#fiche .cm-titre", (t) => getComputedStyle(t).color) === "rgb(224, 69, 58)" && /POUR TOUTES INFORMATIONS CONTACTER/.test(t2) && /CELLULE DES EVALUATIONS/.test(t2),
      "CM2 : couleurs du modèle (titre rouge, bandeau jaune, bandeau bleu) et cellule des évaluations");
    ok(/1 élève n’a pas toutes ses notes/.test(await p.textContent(".alert-warning")) && /TRAORÉ Awa : Exploitation de texte, Éveil au milieu, Dictée, Mathématiques/.test(await p.textContent(".alert-warning")),
      "notes manquantes : avertissement avec le nom de l'élève et les matières à compléter (rien d'imprimé à moitié sans le savoir)");
    const st = await p.$$eval("#fiche .cm-stat tbody tr", (ts) => ts.map((t) => [...t.cells].map((c) => c.textContent.trim()).join(" ")));
    ok(st.join("|") === "INSCRITS 2 2 4|COMPOSES 1 2 3|ADMIS 1 0 1|% 100,00 0,00 33,33|ABSENTS 1 0 1|% 50,00 0,00 25,00" && /LE MAITRE DU COURS/.test(t2),
      "CM2 : tableau inscrits / composés / admis / absents et signatures : " + st.join(" | "));
    await p.goto(`${B}/app/#/classe/${id2}/notes`); await p.waitForSelector(".compo-carte");
    ok(!(await p.$("#page-paysage")), "en quittant la fiche, la page redevient verticale pour les autres fiches");
    await appel(E, `/api/classes/${id2}`, "DELETE", { updatedAt: Date.now() });

    section("Barème officiel et « Mon barème »");
    await p.goto(`${B}/app/#/classe/${id}/notes`); await p.waitForSelector("#carteBareme [data-ong]");
    ok(await p.$eval("#carteBareme", (c) => /Barème officiel/.test(c.textContent) && /Mon barème/.test(c.textContent) && /Utilisé : barème officiel/.test(c.textContent) && /\/ 170/.test(c.textContent)),
      "carte Barème : onglets « Barème officiel » et « Mon barème » ; barème officiel utilisé (total / 170)");
    await p.click('#carteBareme [data-ong="perso"]'); await p.waitForSelector("#barModele");
    await p.click("#barModele");
    ok(/Total sur 170/.test(await p.textContent("#barResume")) && /moyenne sur 20/.test(await p.textContent("#barResume")), "« Remplir : 4 matières » (CM : 50, 50, 50, 20) : total sur 170, moyenne sur 20");
    await p.selectOption('[data-px="maths"]', "30"); await p.click("#barPerso"); await sleep(300);
    ok(/dépassent le nouveau maximum en Mathématiques/.test(await p.textContent("body")) && await p.evaluate((i) => state.store.classes[i].data.notes.bareme, id) === undefined,
      "maximum plus petit qu'une note déjà saisie (45 en maths) : refusé avec un message clair");
    await p.selectOption('[data-px="maths"]', "50"); await p.selectOption('[data-px="eveil_milieu"]', "40");
    await p.click('[data-pm="lecture"]');
    ok(/Total sur 170/.test(await p.textContent("#barResume")), "cocher une matière (Lecture / 10) : elle compte dans le total (170)");
    await p.click('[data-pm="lecture"]');
    ok(/Total sur 160/.test(await p.textContent("#barResume")) && await largeur(p) <= 360, "total sur 160 ; rien ne dépasse de l'écran du téléphone");
    await p.click("#barPerso"); await p.waitForFunction(() => /mon barème/.test(document.querySelector(".page-head")?.textContent || ""));
    const dp = await p.evaluate((i) => state.store.classes[i].data.notes, id);
    ok(dp.bareme === "perso" && JSON.stringify(dp.perso) === JSON.stringify({ matieres: ["exp_texte", "eveil_milieu", "dictee", "maths"], max: { exp_texte: 50, eveil_milieu: 40, dictee: 20, maths: 50 }, sur: 20 }),
      "mon barème enregistré dans la classe : matières, maximums, moyenne sur 20");
    await p.goto(`${B}/app/#/classe/${id}/notes/1/resultats`); await p.waitForSelector(".resultats");
    ok(/KOUADIO Marie.*Total 85,5 \/ 160.*10,69/.test((await p.textContent(".resultats")).replace(/\s+/g, " ")), "résultats recalculés avec mon barème : KOUADIO Marie 85,5 / 160 → 10,69");
    await p.goto(`${B}/app/#/classe/${id}/notes/1/fiche`); await p.waitForSelector("#fiche"); await sleep(300);
    ok(/10,69/.test(await texteImprime(p)), "fiche de résultats imprimée avec mon barème");
    await p.goto(`${B}/app/#/classe/${id}/notes`); await p.waitForSelector("#carteBareme [data-ong]");
    await p.click('#carteBareme [data-ong="officiel"]'); await p.waitForSelector("#barOfficiel");
    await p.click("#barOfficiel"); await p.waitForFunction(() => !/mon barème/.test(document.querySelector(".page-head")?.textContent || ""));
    await p.goto(`${B}/app/#/classe/${id}/notes/1/resultats`); await p.waitForSelector(".resultats");
    ok(/KOUADIO Marie.*10,06/.test((await p.textContent(".resultats")).replace(/\s+/g, " ")) && await p.evaluate((i) => !!state.store.classes[i].data.notes.perso, id),
      "retour au barème officiel : moyennes d'origine (10,06), mon barème gardé de côté");

    section("Accès expiré");
    sql(`UPDATE users SET essai_fin = ${Date.now() - J} WHERE id = 'dev:2'`);
    const q = await page(nav, "telephone", E);
    await q.goto(`${B}/app/`); await q.waitForSelector(`a[href="#/classe/${id}"]`);
    await q.goto(`${B}/app/#/classe/${id}/notes/1/fiche`); await q.waitForSelector("#fiche"); await sleep(400);
    ok(await q.$(".filigrane") && !(await q.$("#print")), "essai fini : aperçu avec filigrane, pas d'impression");
    await q.goto(`${B}/app/#/classe/${id}/notes/1/resultats`); await q.waitForSelector("#exporter");
    await q.click("#exporter"); await sleep(300);
    ok(/#\/abonnement$/.test(q.url()), "essai fini : l'export renvoie vers l'abonnement");
    ok((await appel(E, "/api/impressions", "POST", { type: "notes-bilan", pendant: "essai" })).s === 200 && (await appel(E, "/api/impressions", "POST", { type: "autre", pendant: "essai" })).s === 400,
      "serveur : types de fiches de notes acceptés, type inconnu refusé");
    ok(!p.erreurs.length && !q.erreurs.length, "aucune erreur JavaScript" + (p.erreurs.concat(q.erreurs).length ? " : " + p.erreurs.concat(q.erreurs).join(" | ") : ""));
    await appel(E, `/api/classes/${id}`, "DELETE", { updatedAt: Date.now() });
  } catch (e) {
    ok(false, "erreur inattendue : " + e.message);
  } finally {
    remiseAZero();
    await nav.close();
    fin();
  }
})();
