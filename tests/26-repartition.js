// Répartition mensuelle : progressions officielles (DPFC) par niveau, semaines de chaque mois, cases modifiables,
// synchronisation, fiche du mois sur une page A4 portrait entière, impression comptée. Compte dev:2. Ne dépend d'aucun autre test.
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const { B, J, sleep, sql, suite, session, appel, remiseAZero, page, largeur, texteImprime, policesImprimees } = require("./outils");
const { ok, section, fin } = suite("26-repartition");

function module() {
  const ctx = vm.createContext({ heureFiable: () => ({ now: Date.UTC(2026, 11, 16) }) });
  const lire = (f) => fs.readFileSync(path.join(__dirname, "../public/app", f), "utf8");
  return vm.runInContext(lire("progressions.js") + "\n" + lire("repartition.js") + "\n;({ PROGRESSIONS, rpOfficiel, rpMatieres, rpSemaines, rpTexte, rpMoisDefaut, rpVoisins, rpMoisValide })", ctx);
}

(async () => {
  const R = module();
  section("Progressions officielles");
  const NIV = ["CP1", "CP2", "CE1", "CE2", "CM1", "CM2"];
  // Chaque ligne du fichier est lisible : « N: texte » ou « N-M: texte », semaines 1 à 32
  const lignesOk = NIV.every((n) => Object.values(R.PROGRESSIONS[n]).every((t) => t === "" || t === "@CM2" || t.split("\n").every((l) => {
    const m = l.match(/^(\d{1,2})(?:-(\d{1,2}))?: \S/); return m && Number(m[1]) >= 1 && Number(m[2] || m[1]) <= 32 && Number(m[1]) <= Number(m[2] || m[1]);
  })));
  ok(lignesOk, "toutes les lignes de progression sont bien formées (semaines 1 à 32)");
  ok(R.rpMatieres("CM2").length === 12 && R.rpMatieres("CP1").length === 8 && R.rpMatieres("CP1")[1][1] === "LECTURE-ÉCRITURE"
    && !R.rpMatieres("CP2").some(([k]) => ["et1", "et2", "sciences", "hg"].includes(k)), "disciplines : 12 du CE1 au CM2, 8 au CP (lecture-écriture, sans exploitation de texte, sciences ni histoire-géographie)");
  const remplies = (n, k) => R.rpOfficiel(n)[k].filter(Boolean).length;
  ok(NIV.every((n) => R.rpMatieres(n).every(([k]) => k === "eps" && n === "CE1" ? remplies(n, k) === 0 : remplies(n, k) >= 14)),
    "chaque discipline a sa progression (sauf l'EPS du CE1, absente du guide : ligne vide)");
  const o = (n, k, s) => R.rpOfficiel(n)[k][s];
  ok(o("CM2", "maths", 1) === "Les fractions" && o("CM2", "hg", 10) === "La pénétration de la France en Côte d’Ivoire" && o("CM2", "sciences", 23) === "Le circuit électrique",
    "CM2 : fractions en S1, pénétration française en S10, circuit électrique en S23");
  ok(o("CE2", "hg", 10) === "Les Akan" && o("CE1", "maths", 17) === "Le pavé droit et le cube" && o("CM1", "eo", 7) === "Dialogue avec un(e) ami(e)",
    "CE2 : les Akan en S10 ; CE1 : le pavé droit en S17 ; CM1 : dialogue avec un ami en S7");
  ok(o("CP1", "lecture", 7) === "Les voyelles orales : a, o" && o("CP2", "lecture", 1) === "Les groupes liquides : pr, tr" && o("CP1", "eo", 17) === "L’hygiène vestimentaire",
    "CP1 : voyelles a, o en S7 ; CP2 : pr, tr en S1");
  ok(o("CM1", "eps", 16) === "Lancer de poids : tournoi" && o("CM1", "eps", 16) === o("CM2", "eps", 16), "EPS du CM1 = celle du CM2 (identique dans le guide)");
  const pairs = (n, k) => R.rpOfficiel(n)[k].every((t, s) => !t || s % 2 === 0), impairs = (n, k) => R.rpOfficiel(n)[k].every((t, s) => !t || s % 2 === 1);
  ok(["CE1", "CE2", "CM1", "CM2"].every((n) => pairs(n, "edhc") && impairs(n, "aec")) && o("CM2", "edhc", 2) === "L’impôt" && o("CM2", "aec", 3).startsWith("Exploration du milieu"),
    "du CE1 au CM2 : EDHC une semaine sur deux (semaines paires), AEC une séance par quinzaine (semaines impaires)");
  ok(remplies("CP1", "edhc") === 27 && remplies("CP1", "aec") === 31, "au CP : EDHC et AEC chaque semaine");
  ok(o("CM2", "poesie", 1) === "La vie en communauté : poème 1" && o("CM2", "poesie", 2) === "La vie en communauté : poème 1 (suite)", "poésie : le poème continue la semaine suivante");

  section("Semaines du mois");
  const d = { niveau: "CM2", annee: "2026-2027" };
  ok(R.rpSemaines(d, "2026-09").join() === "1,2" && R.rpSemaines(d, "2026-10").join() === "3,4,5,6" && R.rpSemaines(d, "2026-12").join() === "11,12,13"
    && R.rpSemaines(d, "2027-01").join() === "14,15,16,17" && R.rpSemaines(d, "2027-06").join() === "31,32", "septembre S1–S2, octobre S3–S6, décembre S11–S13, janvier S14–S17, juin S31–S32");
  ok(R.rpMoisDefaut(d) === "2026-12", "s'ouvre sur le mois en cours (décembre 2026)");
  ok(R.rpVoisins(d, "2026-09").prec === null && R.rpVoisins(d, "2026-12").suiv === "2027-01" && R.rpVoisins(d, "2027-06").suiv === null, "navigation de septembre à juin de l'année scolaire");
  ok(R.rpMoisValide(d, "2027-03") && !R.rpMoisValide(d, "2027-08") && !R.rpMoisValide(d, "2026-03"), "seuls les mois de l'année scolaire sont acceptés");
  const d2 = { niveau: "CM2", annee: "2026-2027", repartition: { mois: { "2026-12": { de: 12, a: 14 }, "2027-01": { de: 1, a: 32 } }, cases: { "maths:12": "Le triangle (suite)", "eps:13": "" } } };
  ok(R.rpSemaines(d2, "2026-12").join() === "12,13,14" && R.rpSemaines(d2, "2027-01").join() === "14,15,16,17", "décalage choisi par l'enseignant ; réglage invalide ignoré");
  ok(R.rpTexte(d2, "CM2", "maths", 12) === "Le triangle (suite)" && R.rpTexte(d2, "CM2", "eps", 13) === "" && R.rpTexte(d2, "CM2", "maths", 13) === "Le triangle",
    "case modifiée ou vidée par l'enseignant, sinon texte du guide");

  const nav = await chromium.launch();
  try {
    remiseAZero();
    sql("DELETE FROM impressions");
    const S = await session(2);
    for (const c of (await appel(S, "/api/classes")).j.classes.filter((c) => !c.deleted && !(c.data.plans?.length && c.data.reflexions?.length)))
      await appel(S, `/api/classes/${c.id}`, "DELETE", { updatedAt: Date.now() });
    const id = "rpTest" + Date.now().toString(36), idCp = "rpCp" + Date.now().toString(36), idSans = "rpSans" + Date.now().toString(36);
    const base = { ecole: "EPP Les Flamboyants", iepp: "Divo 3", drena: "Divo", annee: "2026-2027", eleves: [] };
    await appel(S, `/api/classes/${id}`, "PUT", { data: { ...base, classe: "CM2 A", niveau: "CM2" }, updatedAt: Date.now() });
    await appel(S, `/api/classes/${idCp}`, "PUT", { data: { ...base, classe: "CP1 B", niveau: "CP1" }, updatedAt: Date.now() });
    await appel(S, `/api/classes/${idSans}`, "PUT", { data: { ...base, classe: "Ma classe" }, updatedAt: Date.now() });

    section("Au téléphone");
    const p = await page(nav, "telephone", S);
    await p.goto(`${B}/app/`); await p.waitForSelector(`a[href="#/classe/${id}"]`);
    await p.click(`a[href="#/classe/${id}"]`); await p.waitForSelector("#niveau");
    ok(await p.isVisible(`a[href="#/classe/${id}/repartition"]`), "Ma classe : carte « Répartition mensuelle »");
    await p.click(`a[href="#/classe/${id}/repartition"]`); await p.waitForSelector(".rp-sem");
    await p.goto(`${B}/app/#/classe/${id}/repartition/2026-12`); await p.waitForFunction(() => /Décembre 2026/.test(document.querySelector(".pr-jour")?.textContent || ""));
    ok((await p.$$(".rp-sem")).length === 3, "décembre 2026 : semaines 11, 12 et 13");
    ok((await p.$$(".rp-sem:first-of-type textarea, .rp-sem[open] textarea")).length >= 12 && await p.inputValue('textarea[data-k="maths"][data-s="11"]') === "Le partage en parts inégales",
      "chaque semaine : les 12 disciplines, avec la leçon du guide (maths S11 : le partage en parts inégales)");
    ok(await largeur(p) <= 360, "rien ne dépasse de l'écran du téléphone");
    await p.fill('textarea[data-k="maths"][data-s="11"]', "Le partage en parts inégales (fin)");
    await p.fill('textarea[data-k="eps"][data-s="11"]', ""); await sleep(200);
    await p.selectOption("#rpA", "14"); await p.waitForFunction(() => document.querySelectorAll(".rp-sem").length === 4);
    ok(true, "semaines du mois réglables : décembre de S11 à S14");
    ok(await p.isVisible("#rpReset"), "bouton pour remettre les textes du guide");
    await p.waitForFunction(() => /Enregistré/.test(document.querySelector("#sync")?.textContent || ""), null, { timeout: 15000 }).catch(() => {});
    const serveur = (await appel(S, "/api/classes")).j.classes.find((c) => c.id === id);
    const rp = serveur && serveur.data.repartition;
    ok(rp && rp.cases["maths:11"] === "Le partage en parts inégales (fin)" && rp.cases["eps:11"] === "" && rp.mois["2026-12"].a === 14 && Object.keys(rp.cases).length === 2,
      "modifications enregistrées sur le serveur (seules les cases changées)");
    await p.click(`a[aria-label="Mois suivant"]`); await p.waitForFunction(() => /Janvier 2027/.test(document.querySelector(".pr-jour").textContent));
    ok((await p.$$(".rp-sem")).length === 4 && await p.inputValue('textarea[data-k="hg"][data-s="14"]') === "Évaluation", "janvier 2027 : semaines 14 à 17");

    section("Fiche du mois");
    await p.goto(`${B}/app/#/classe/${id}/repartition/fiche/2026-12`); await p.waitForSelector("#fiche"); await sleep(400);
    ok(await p.isVisible("#print") && !(await p.$(".filigrane")), "pendant l'essai : impression possible, sans filigrane");
    const texte = await texteImprime(p);
    ok(/RÉPARTITION MENSUELLE · MOIS DE DÉCEMBRE 2026/.test(texte) && /EPP : Les Flamboyants/.test(texte) && /COURS : CM2 A/.test(texte), "en-tête : école, cours, mois");
    ok(await p.$$eval(".rp-t thead th", (t) => t.map((x) => x.firstChild.textContent).join(",")) === "DISCIPLINES,SEMAINE 11,SEMAINE 12,SEMAINE 13,SEMAINE 14", "colonnes : semaines 11 à 14");
    ok(await p.$$eval(".rp-t tbody th", (t) => t.map((x) => x.textContent).join(",")) === "POÉSIE,LECTURE,EXPRESSION ORALE,EXPRESSION ÉCRITE,EXPLOITATION DE TEXTE 1,EXPLOITATION DE TEXTE 2,SCIENCES,HISTOIRE-GÉOGRAPHIE,EDHC,AEC,MATHÉMATIQUES,EPS",
      "lignes : les 12 disciplines");
    ok(/Le partage en parts inégales \(fin\)/.test(texte) && /Le triangle/.test(texte) && /Le sang dans l’organisme/.test(texte) && /Le Maître \(la Maîtresse\)/.test(texte) && /Le Directeur \(la Directrice\)/.test(texte),
      "cases remplies (texte modifié compris) et signatures");
    const pol = await policesImprimees(p);
    ok(pol.pages === 1, `1 page A4 (${pol.pages})`);
    const mm = (px) => Math.round(px * 25.4 / 96);
    const sign = await p.evaluate(() => { const f = document.querySelector("#fiche").getBoundingClientRect(), s = document.querySelector(".rp-sign span").getBoundingClientRect(); const fi = document.querySelector("#fiche"); return (f.bottom - s.bottom) * fi.offsetWidth / f.width; });
    ok(mm(sign) >= 30, `place pour les signatures et les cachets sous les intitulés (${mm(sign)} mm)`);
    const haut = await p.evaluate(() => ({ fiche: document.querySelector("#fiche").offsetHeight, table: document.querySelector(".rp-t").offsetHeight, w: document.querySelector("#fiche").offsetWidth }));
    ok(!(await p.$("#page-paysage")) && mm(haut.w) <= 200 && mm(haut.table) >= 180, `A4 portrait : le tableau occupe la page (${mm(haut.table)} mm de haut, fiche de ${mm(haut.w)} mm de large)`);
    await p.click("#print"); await sleep(600);
    ok(sql("SELECT type FROM impressions WHERE user_id = 'dev:2'").some((r) => r.type === "repartition"), "impression comptée (type « repartition »)");

    section("CP1 et classe sans niveau");
    await p.goto(`${B}/app/#/classe/${idCp}/repartition/fiche/2026-10`); await p.waitForSelector("#fiche"); await sleep(300);
    ok(await p.$$eval(".rp-t tbody th", (t) => t.length) === 8 && /LECTURE-ÉCRITURE/.test(await texteImprime(p)) && (await p.$$(".rp-t thead th")).length === 5,
      "CP1, octobre : 8 disciplines, semaines 3 à 6");
    ok((await policesImprimees(p)).pages === 1, "CP1 : 1 page");
    // Cas le plus chargé : CM2, 6 semaines dans le mois
    await appel(S, `/api/classes/${idCp}`, "PUT", { data: { ...base, classe: "CM2 B", niveau: "CM2", repartition: { mois: { "2026-10": { de: 3, a: 8 } }, cases: {} } }, updatedAt: Date.now() });
    await p.goto(`${B}/app/`); await p.waitForSelector(`a[href="#/classe/${idCp}"]`);
    await p.goto(`${B}/app/#/classe/${idCp}/repartition/fiche/2026-10`); await p.waitForSelector("#fiche"); await sleep(300);
    ok((await p.$$(".rp-t thead th")).length === 7 && (await policesImprimees(p)).pages === 1, "CM2 avec 6 semaines : toujours 1 page");
    await p.goto(`${B}/app/#/classe/${idSans}/repartition`); await p.waitForSelector(".alert");
    ok(/Indiquez d’abord le niveau/.test(await p.textContent(".alert")), "classe sans niveau : message clair, pas de tableau vide");

    section("Accès expiré");
    sql(`UPDATE users SET essai_fin = ${Date.now() - J} WHERE id = 'dev:2'`);
    const q = await page(nav, "telephone", S);
    await q.goto(`${B}/app/`); await q.waitForSelector(`a[href="#/classe/${id}"]`);
    await q.goto(`${B}/app/#/classe/${id}/repartition/fiche/2027-01`); await q.waitForSelector("#fiche"); await sleep(400);
    ok(await q.$(".filigrane") && /Débloquez/.test(await q.textContent("body")), "essai fini : aperçu avec filigrane, impression à débloquer");
    ok(!p.erreurs.length && !q.erreurs.length, "aucune erreur JavaScript" + (p.erreurs.concat(q.erreurs).length ? " : " + p.erreurs.concat(q.erreurs).join(" | ") : ""));
    for (const x of [id, idCp, idSans]) await appel(S, `/api/classes/${x}`, "DELETE", { updatedAt: Date.now() });
  } catch (e) {
    ok(false, "erreur inattendue : " + e.message.split("\n")[0]);
  } finally {
    remiseAZero();
    await nav.close();
    fin();
  }
})();
