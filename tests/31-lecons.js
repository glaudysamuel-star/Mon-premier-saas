// Fiches de leçon APC et fiches pratiques PNAPAS (deux cartes : APC du CP1 au CM2, PNAPAS en français et maths du CP1 au CE2) : cases remplies par Fichéo (date, niveau, semaine d'après la date, leçon de la Répartition mensuelle,
// documentation et durée de la fiche précédente), cases écrites par l'enseignant, synchronisation, fiche A4 portrait,
// impression comptée, classe sans niveau, accès expiré. Compte dev:2. Ne dépend d'aucun autre test.
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const { B, J, sleep, sql, suite, session, appel, remiseAZero, page, largeur, texteImprime, policesImprimees } = require("./outils");
const { ok, section, fin } = suite("31-lecons");

function module() {
  const NIVEAUX = ["CP1", "CP2", "CE1", "CE2", "CM1", "CM2"];
  const ctx = vm.createContext({ NIVEAUX_APC: ["CM1", "CM2"], heureFiable: () => ({ now: Date.UTC(2026, 11, 16) }), niveauClasse: (d) => (NIVEAUX.includes(d.niveau) ? d.niveau : "") });
  const lire = (f) => fs.readFileSync(path.join(__dirname, "../public/app", f), "utf8");
  return vm.runInContext(lire("progressions.js") + "\n" + lire("repartition.js") + "\n" + lire("lecons.js") + "\n;({ rpOfficiel, lcSemaineDe, lcSemaine, lcGuide, lcLecon, lcMatieresDe, lcNomDisc })", ctx);
}

(async () => {
  const R = module();
  section("Semaine et leçon d'après la date");
  const d = { niveau: "CM1", annee: "2026-2027" };
  ok(R.lcSemaineDe(d, "2026-12-01") === 11 && R.lcSemaineDe(d, "2026-12-08") === 12 && R.lcSemaineDe(d, "2026-12-18") === 13, "décembre : semaines 11, 12 et 13, du lundi au vendredi");
  ok(R.lcSemaineDe(d, "2026-12-19") === 13 && R.lcSemaineDe(d, "2026-12-13") === 13 && R.lcSemaineDe(d, "2026-12-26") === 13,
    "un week-end compte pour la semaine qui suit ; fin de mois : dernière semaine du mois");
  ok(R.lcSemaineDe(d, "2026-11-02") === 7 && R.lcSemaineDe(d, "2026-11-01") === 7 && R.lcSemaineDe(d, "2027-01-05") === 14 && R.lcSemaineDe(d, "2027-06-29") === 32,
    "novembre commence un dimanche : S7 dès le lundi 2 ; janvier commence un vendredi : S14 la semaine du 4 ; juin S32");
  ok(R.lcSemaineDe(d, "2027-01-01") === 14 && R.lcSemaineDe(d, "2027-01-11") === 15 && R.lcSemaineDe(d, "2026-09-21") === 1 && R.lcSemaineDe(d, "2026-09-28") === 2 && R.lcSemaineDe(d, "2026-09-14") === 1,
    "1er janvier : S14 ; 11 janvier : S15 ; septembre (rentrée en fin de mois) : S1 la semaine du 21, S2 celle du 28");
  ok(R.lcSemaineDe(d, "2027-07-15") === null && R.lcSemaineDe(d, "") === null && R.lcSemaineDe(d, "n'importe quoi") === null, "juillet, août ou date invalide : pas de semaine");
  const d2 = { ...d, repartition: { mois: { "2026-12": { de: 12, a: 14 } }, cases: { "lecture:13": "Leçon corrigée par l'enseignant" } } };
  ok(R.lcSemaineDe(d2, "2026-12-01") === 12 && R.lcSemaineDe(d2, "2026-12-18") === 14, "suit le décalage des semaines réglé dans la Répartition mensuelle");
  const f = { discipline: "lecture", date: "2026-12-08", semaineAuto: true, leconAuto: true };
  ok(R.lcLecon(d, f) === R.rpOfficiel("CM1").lecture[12] && R.lcLecon(d, f) !== "", `leçon du guide : CM1, lecture, S12 (« ${R.lcLecon(d, f)} »)`);
  ok(R.lcLecon(d2, { ...f, date: "2026-12-08" }) === "Leçon corrigée par l'enseignant", "case corrigée dans la Répartition mensuelle : reprise sur la fiche");
  ok(R.lcLecon(d, { ...f, semaineAuto: false, semaine: 20 }) === R.rpOfficiel("CM1").lecture[20], "semaine choisie à la main : leçon de cette semaine");
  ok(R.lcLecon(d, { ...f, leconAuto: false, lecon: "Ma leçon" }) === "Ma leçon", "leçon écrite par l'enseignant : gardée");
  { const e = { ...f, discipline: "et1", semaineAuto: false, semaine: 1 }, tout = R.lcLecon(d, e), [voc, ortho] = tout.split(" / ");
    ok(/ \/ /.test(tout) && R.lcLecon(d, { ...e, volet: "vocabulaire" }) === voc.trim() && R.lcLecon(d, { ...e, volet: "orthographe" }) === ortho.trim(),
      `exploitation de texte 1 : vocabulaire « ${voc.trim()} », orthographe « ${ortho.trim()} »`);
    const g = { ...e, discipline: "et2" }, [gram, conj] = R.lcLecon(d, g).split(" / ");
    ok(R.lcLecon(d, { ...g, volet: "grammaire" }) === gram.trim() && R.lcLecon(d, { ...g, volet: "conjugaison" }) === conj.trim() && R.lcLecon(d, { ...g, volet: "vocabulaire" }) === R.lcLecon(d, g),
      "exploitation de texte 2 : grammaire ou conjugaison ; partie inconnue ignorée"); }
  ok(R.lcGuide({ niveau: "CP1" }, { ...f, discipline: "sciences" }) === "", "discipline absente au CP (sciences) : pas de leçon inventée");
  { const ks = R.lcMatieresDe("CM1", "apc").map(([k]) => k), hg = { ...f, semaineAuto: false, semaine: 10 };
    ok(ks.includes("histoire") && ks.includes("geo") && !ks.includes("hg") && ks.indexOf("geo") === ks.indexOf("histoire") + 1 && !R.lcMatieresDe("CP1", "apc").some(([k]) => ["histoire", "geo"].includes(k)),
      "histoire et géographie : deux disciplines séparées (pas au CP)");
    ok(R.lcLecon(d, { ...hg, discipline: "histoire" }) === R.rpOfficiel("CM1").hg[10] && R.lcLecon(d, { ...hg, discipline: "geo" }) === R.rpOfficiel("CM1").hg[10] && R.lcNomDisc("CM1", "hg") === "HISTOIRE-GÉOGRAPHIE",
      "leçon prise dans la progression d'histoire-géographie ; anciennes fiches « Histoire-géographie » toujours nommées"); }

  const nav = await chromium.launch();
  try {
    remiseAZero();
    sql("DELETE FROM impressions WHERE user_id = 'dev:2'"); sql("DELETE FROM essai_lecons");
    const S = await session(2);
    for (const c of (await appel(S, "/api/classes")).j.classes.filter((c) => !c.deleted))
      await appel(S, `/api/classes/${c.id}`, "DELETE", { updatedAt: Date.now() });
    const id = "lcCm" + Date.now().toString(36), idCp = "lcCp" + Date.now().toString(36), idSans = "lcSans" + Date.now().toString(36);
    const base = { ecole: "EPP Les Flamboyants", iepp: "Divo 3", drena: "Divo", annee: "2026-2027", eleves: [] };
    await appel(S, `/api/classes/${id}`, "PUT", { data: { ...base, classe: "CM1 A", niveau: "CM1" }, updatedAt: Date.now() });
    await appel(S, `/api/classes/${idCp}`, "PUT", { data: { ...base, classe: "CP1 A", niveau: "CP1" }, updatedAt: Date.now() });
    await appel(S, `/api/classes/${idSans}`, "PUT", { data: { ...base, classe: "Ma classe" }, updatedAt: Date.now() });

    section("Au téléphone");
    const p = await page(nav, "telephone", S);
    await p.goto(`${B}/app/`); await p.waitForSelector(`a[href="#/classe/${id}"]`);
    await p.click(`a[href="#/classe/${id}"]`); await p.waitForSelector("#niveau");
    ok(await p.isVisible(`a[href="#/classe/${id}/lecons"]`), "Ma classe (CM1) : carte « Fiches de leçon (APC) »");
    ok(!(await p.$(`a[href="#/classe/${id}/plans"]`)) && !(await p.$(`a[href="#/classe/${id}/reflexions"]`)) && !(await p.$(`a[href="#/classe/${id}/aser"]`)) && await p.isVisible("#noteApc"),
      "CM1 : pas de fiches PNAPAS (plans de session, fiches de réflexion, test ASER), une phrase l'explique");
    for (const lien of ["plans", "aser", "aser-fiche", "reflexions"]) {
      await p.goto(`${B}/app/#/classe/${id}/${lien}`); await p.waitForSelector("#horsPnapas");
    }
    ok(/pas de fiches PNAPAS/.test(await p.textContent("#horsPnapas")) && await p.$(`#horsPnapas a[href="#/classe/${id}/lecons"]`), "CM1, lien direct vers une fiche PNAPAS : message clair et renvoi vers les fiches de leçon APC");
    await p.goto(`${B}/app/#/classe/${id}`); await p.waitForSelector("#niveau");
    await p.click(`a[href="#/classe/${id}/lecons"]`); await p.waitForSelector("#newLecon");
    ok(/Aucune fiche/.test(await p.textContent("#view")), "liste vide : message simple");
    await p.click("#newLecon"); await p.waitForSelector("#lcLecon");
    const auj = await p.inputValue("#lcDate"), semAuj = R.lcSemaineDe({ niveau: "CM1" }, auj);
    ok(/^\d{4}-\d{2}-\d{2}$/.test(auj) && await p.textContent("#lcNiv") === "CM1" && await p.inputValue("#lcDisc") === "lecture",
      `remplis par Fichéo : date du jour (${auj}), niveau CM1, discipline lecture`);
    ok(await p.inputValue('[data-k="documentation"]') === "Guide pédagogique", "documentation : « Guide pédagogique » par défaut");
    await p.fill("#lcDate", "2026-12-08"); await p.dispatchEvent("#lcDate", "change"); await sleep(150);
    const s12 = R.rpOfficiel("CM1").lecture[12];
    ok(await p.inputValue("#lcLecon") === s12 && /Semaine 12 \(d’après la date\)/.test(await p.textContent("#lcSem option[value=auto]")) && /Leçon de la semaine 12/.test(await p.textContent("#lcAide")),
      `date du 8 décembre : semaine 12 et leçon du guide (« ${s12} »)`);
    ok(semAuj === null || /Semaine/.test(await p.textContent("#lcSem")), "liste des semaines (1 à 32)");
    await p.selectOption("#lcDisc", "maths"); await sleep(150);
    ok(await p.inputValue("#lcLecon") === R.rpOfficiel("CM1").maths[12], "autre discipline : la leçon suit (mathématiques S12)");
    await p.selectOption("#lcSem", "14"); await sleep(150);
    ok(await p.inputValue("#lcLecon") === R.rpOfficiel("CM1").maths[14], "semaine choisie à la main : la leçon suit (S14)");
    await p.selectOption("#lcDisc", "lecture"); await p.selectOption("#lcSem", "auto"); await sleep(150);
    await p.fill("#lcLecon", "Le corps humain"); await sleep(150);
    ok(await p.isVisible("#lcGuide"), "leçon écrite à la main : bouton pour reprendre celle du guide");
    ok(await p.inputValue("#lcSeance") === "Le corps humain (1)" && /Livres de lecture/.test(await p.inputValue("#lcMat")) && /Rempli par Fichéo/.test(await p.textContent("#lcSeanceAide")),
      "séance et matériel remplis par Fichéo (leçon + numéro de séance, matériel de la discipline)");
    await p.fill("#lcSeance", "Identification des parties du corps humain (1)");
    await p.fill("#lcMat", "Planche de prélecture sur le corps humain"); await sleep(100);
    ok(await p.isVisible('[data-auto="seance"]') && await p.isVisible('[data-auto="materiel"]'), "séance et matériel modifiés : bouton pour reprendre ceux de Fichéo");
    await p.fill('[data-k="duree"]', "30 min");
    await p.fill('[data-hab="h"][data-i="0"]', "Identifier");
    await p.fill('[data-hab="c"][data-i="0"]', "les différentes parties du corps humain : la tête, la bouche, le nez");
    await p.fill("#lcSit", "Les élèves du CM1 sont en leçon d'enrichissement du vocabulaire.");
    await p.fill('[data-der="ens"][data-i="0"]', "L'enseignant chante 2 fois le nom des lettres de A à H.");
    await p.fill('[data-der="strat"][data-i="0"]', "TC");
    await p.fill('[data-der="elev"][data-i="0"]', "Les élèves suivent.");
    await p.click("#addDer"); await sleep(100);
    ok((await p.$$("#lcDer details")).length === 4 && (await p.$$("#lcHab .lc-ligne")).length === 3, "lignes d'habiletés et étapes du déroulement (Présentation, Développement, Évaluation + 1 ajoutée)");
    ok(await largeur(p) <= 360, "rien ne dépasse de l'écran du téléphone");
    await p.waitForFunction(() => /Enregistré/.test(document.querySelector("#sync")?.textContent || ""), null, { timeout: 15000 }).catch(() => {});
    const serveur = (await appel(S, "/api/classes")).j.classes.find((c) => c.id === id);
    const f1 = serveur && serveur.data.lecons && serveur.data.lecons[0];
    ok(f1 && f1.date === "2026-12-08" && f1.semaineAuto === true && f1.leconAuto === false && f1.lecon === "Le corps humain" && f1.duree === "30 min"
      && f1.seanceAuto === false && f1.seance === "Identification des parties du corps humain (1)" && f1.materielAuto === false && f1.habiletes[0].h === "Identifier" && f1.deroulement[0].strat === "TC" && f1.deroulement.length === 4, "fiche enregistrée sur le serveur");

    section("Fiche à imprimer");
    await p.goto(`${B}/app/#/classe/${id}/lecon/${f1.id}/fiche`); await p.waitForSelector("#fiche"); await sleep(400);
    ok(await p.isVisible("#print") && !(await p.$(".filigrane")), "pendant l'essai : impression possible, sans filigrane");
    const texte = await texteImprime(p);
    ok(/FICHE DE LEÇON/.test(texte) && /FICHE DE LEÇON\s+LECTURE\b/.test(texte) && /Le corps humain/.test(texte) && /Identification des parties du corps humain \(1\)/.test(texte) && /Planche de prélecture/.test(texte) && /08\/12\/2026/.test(texte) && /CM1/.test(texte) && /\b12\b/.test(texte) && /30 min/.test(texte) && /Guide pédagogique/.test(texte),
      "en-tête : leçon, séance, date, niveau, semaine 12, durée, documentation");
    ok(/Tableau des habiletés et des contenus/.test(texte) && /Identifier/.test(texte) && /Situation d’apprentissage/.test(texte) && /DÉROULEMENT/.test(texte) && /ACTIVITÉS DES ÉLÈVES/.test(texte) && /Les élèves suivent/.test(texte),
      "habiletés, situation d'apprentissage et déroulement");
    const pol = await policesImprimees(p);
    ok(pol.pages === 1, `1 page A4 (${pol.pages})`);
    p.once("dialog", (d) => d.accept()); // essai : « Utiliser celle de lecture pour cette fiche ? » (une fiche de leçon par matière)
    await p.click("#print"); await sleep(1500);
    ok(sql("SELECT type FROM impressions WHERE user_id = 'dev:2'").some((r) => r.type === "lecon"), "impression comptée (type « lecon »)");

    section("Fiche suivante");
    await p.goto(`${B}/app/#/classe/${id}/lecons`); await p.waitForSelector("#newLecon");
    ok(/Le corps humain/.test(await p.textContent("#view")), "liste : la fiche avec sa leçon");
    await p.click("#newLecon"); await p.waitForSelector("#lcLecon");
    ok(await p.inputValue("#lcDisc") === "lecture" && await p.inputValue('[data-k="duree"]') === "30 min" && / \(1\)$/.test(await p.inputValue("#lcSeance")) && /Livres de lecture/.test(await p.inputValue("#lcMat")),
      "nouvelle fiche : même discipline et même durée que la précédente ; séance et matériel remplis par Fichéo");
    // Étapes vides : elles suivent la discipline (une fiche après une fiche d'EPS ne garde pas « Prise en main, Mise en train »)
    const phases = () => p.$$eval("#lcDer [data-der='phase']", (l) => l.map((x) => x.value).join("|"));
    await p.selectOption("#lcDisc", "eps"); await sleep(300);
    const pEps = await phases();
    await p.selectOption("#lcDisc", "et1"); await p.waitForSelector("[data-volet='vocabulaire']"); await p.click("[data-volet='vocabulaire']"); await sleep(400);
    const pEt = await phases();
    ok(/Prise en main/.test(pEps) && !/Prise en main|Mise en train/.test(pEt) && /Repérage et isolement du mot/.test(pEt) && /Explication du mot/.test(pEt), "étapes vides : celles de l'EPS en EPS ; en vocabulaire, les étapes détaillées du vocabulaire [" + pEt + "]");
    await p.click("#lcVoletB"); await p.waitForSelector("[data-volet='orthographe']"); await p.click("[data-volet='orthographe']"); await sleep(400);
    ok(/Repérage et isolement de la notion/.test(await phases()) && !/Explication du mot/.test(await phases()), "partie changée en orthographe : étapes de la notion");
    // Étapes déjà écrites : Fichéo demande avant de les remplacer
    await p.selectOption("#lcDisc", "eps"); await sleep(300);
    await p.fill("#lcDer [data-der='ens'][data-i='0']", "Sortie vers le terrain"); await sleep(400);
    let question = ""; p.once("dialog", (dl) => { question = dl.message(); dl.accept(); });
    await p.selectOption("#lcDisc", "et1"); await sleep(400); await p.click("[data-volet='vocabulaire']").catch(() => {}); await sleep(300);
    ok(/Remplacer les étapes/.test(question) && !/Prise en main/.test(await phases()) && !(await p.inputValue("#lcDer [data-der='ens'][data-i='0']")), "étapes écrites : question avant de les remplacer, puis étapes de la nouvelle discipline");
    await p.selectOption("#lcDisc", "lecture"); await sleep(300);

    section("Du CP1 au CE2 (PNAPAS en maths, fiches de leçon ailleurs, français compris), classe sans niveau et accès expiré");
    await p.goto(`${B}/app/#/classe/${idCp}`); await p.waitForSelector("#niveau");
    ok(/Fiches de leçon APC/.test(await p.textContent(`a[href="#/classe/${idCp}/lecons"]`)) && /Fiches pratiques PNAPAS/.test(await p.textContent(`a[href="#/classe/${idCp}/pnapas"]`)) && await p.isVisible(`a[href="#/classe/${idCp}/plans"]`), "classe de CP1 : deux cartes distinctes « Fiches de leçon APC » et « Fiches pratiques PNAPAS », plus les plans de session");
    ok(await p.isVisible(`a[href="#/classe/${idCp}/aser"]`) && await p.isVisible(`a[href="#/classe/${idCp}/reflexions"]`) && !(await p.$("#noteApc")), "classe de CP1 : test ASER et fiches de réflexion présents");
    await p.selectOption("#niveau", "CM2"); await p.waitForSelector("#noteApc");
    ok(!(await p.$(`a[href="#/classe/${idCp}/plans"]`)) && !(await p.$(`a[href="#/classe/${idCp}/pnapas"]`)) && await p.isVisible(`a[href="#/classe/${idCp}/lecons"]`), "niveau changé en CM2 : les cartes changent aussitôt (plus de carte PNAPAS)");
    await p.selectOption("#niveau", "CP1"); await p.waitForSelector(`a[href="#/classe/${idCp}/plans"]`);
    await p.goto(`${B}/app/#/classe/${idCp}/lecons`); await p.waitForSelector("#newLecon"); await p.click("#newLecon"); await p.waitForSelector("#lcDisc");
    const optsCp = await p.$$eval("#lcDisc option", (o) => o.map((x) => x.value));
    ok(optsCp.includes("lecture") && optsCp.includes("maths") && !optsCp.includes("ecriture") && ["edhc", "aec", "eps"].every((k) => optsCp.includes(k)), "fiche de leçon APC en CP1 : le français (lecture-écriture…), les maths, EDHC, AEC, EPS (pas d'écriture à part)" + " [" + optsCp.join() + "]");
    ok(await p.$("#lcComp") && await p.$("#lcTheme") && !(await p.$('[data-k="support"]')) && /Leçon/.test(await p.textContent("#lcv")), "fiche APC : champs Compétence et Thème, case « Leçon » (pas de Support)");
    // Compétence et thème remplis d'après le programme officiel pour la discipline et la semaine (demande du 29/12/2026)
    await p.selectOption("#lcDisc", "edhc"); await sleep(200); await p.selectOption("#lcSem", "4"); await sleep(300);
    const attendu = await p.evaluate(() => progCompetenceTheme("CP1", "edhc", 4));
    ok(attendu.competence.startsWith("Compétence") && attendu.theme && await p.inputValue("#lcComp") === attendu.competence && await p.inputValue("#lcTheme") === attendu.theme
      && /Rempli par Fichéo/.test(await p.textContent("#lcCompAide")), `fiche APC : compétence et thème du programme officiel (${attendu.theme})`);
    await p.fill("#lcTheme", "Le corps humain"); await sleep(300);
    { await p.goto(p.url() + "/fiche"); await p.waitForSelector(".lc-head");
      const tete = await p.textContent(".lc-head:not(.lc-ident)");
      ok(tete.includes(attendu.competence) && /Thème\s*Le corps humain/.test(tete), "fiche APC imprimée : compétence du programme, thème écrit par l'enseignant gardé") }
    { await p.goto(`${B}/app/#/classe/${idCp}/lecons`); await p.waitForSelector("#newLecon"); await p.$eval("#newLecon", (b) => b.click()); await p.waitForSelector("#lcComp");
      ok((await p.inputValue("#lcComp")).length > 0 && (await p.inputValue("#lcTheme")).length > 0, "fiche APC suivante : compétence et thème déjà remplis (programme, sinon fiche précédente)") }
    await p.goto(`${B}/app/#/classe/${idCp}/pnapas`); await p.waitForSelector("#newLecon");
    ok(/Fiches pratiques PNAPAS/.test(await p.textContent("h1")) && !(await p.$("#view a.class-card")), "liste PNAPAS : séparée (la fiche APC n'y est pas)");
    await p.click("#newLecon"); await p.waitForSelector("#lcDisc");
    const optsPn = await p.$$eval("#lcDisc option", (o) => o.map((x) => x.value));
    ok(optsPn.includes("lecture") && optsPn.includes("maths") && !["edhc", "aec", "eps"].some((k) => optsPn.includes(k)), "fiche pratique PNAPAS en CP1 : français et maths seulement [" + optsPn.join() + "]");
    ok(await p.$("#lcTheme") && await p.$("#lcComp") && await p.$('[data-k="support"]') && await p.inputValue('[data-k="duree"]') === "30 min", "fiche PNAPAS du CP : compétence et thème (programme officiel), support ; 30 min en lecture");
    await p.fill("#lcTheme", "Les lieux de vie"); await p.fill("#lcSit", "Une situation écrite"); await sleep(200);
    ok(/Situation d’apprentissage/.test(await p.textContent("#lcSitT")) && !(await p.$("[data-sit]")) && !!(await p.$("#lcComp")) && !!(await p.$("#lcSeaNom")), "fiche PNAPAS du CP : « Situation d’apprentissage » et compétence, comme les fiches de CP");
    const lidPn = p.url().split("/").pop();
    await p.goto(`${B}/app/#/classe/${idCp}/lecon/${lidPn}/fiche`); await p.waitForSelector("#fiche");
    const tPn = await p.textContent("#fiche");
    ok(/FICHE PRATIQUE PNAPAS/.test(tPn) && /Thème/.test(tPn) && /Les lieux de vie/.test(tPn) && /Leçon/.test(tPn) && !/Séquence/.test(tPn) && !/Fiche N°/.test(tPn) && !/Séance/.test(tPn) && /DRENA/.test(tPn) && /IEPP/.test(tPn) && /École/.test(tPn) && /Enseignant\(e\)/.test(tPn) && /TABLEAU DES HABILETÉS ET DES CONTENUS/.test(tPn) && /PRÉSENTATION/.test(tPn) && /Situation d’apprentissage : Une situation écrite/.test(tPn) && !/Mise en situation/.test(tPn), "fiche PNAPAS du CP1 à imprimer : DRENA, IEPP, école et enseignant en tête ; en-tête des fiches de CP (Thème, Leçon ; séance vide : pas imprimée), habiletés et contenus, « Situation d’apprentissage », bandeau Présentation");
    await p.goto(`${B}/app/#/classe/${idCp}/lecons`); await p.waitForSelector("#newLecon");
    ok(!/Les lieux de vie/.test(await p.textContent("#view")) && (await p.$$("#view a.class-card")).length === 2, "liste APC (2 fiches APC) : la fiche PNAPAS n'y est pas");
    await p.goto(`${B}/app/#/classe/${idSans}/lecons`); await p.waitForSelector(".alert");
    ok(/Indiquez d’abord le niveau/.test(await p.textContent(".alert")), "classe sans niveau : message clair");
    sql(`UPDATE users SET essai_fin = ${Date.now() - J} WHERE id = 'dev:2'`);
    const q = await page(nav, "telephone", S);
    await q.goto(`${B}/app/`); await q.waitForSelector(`a[href="#/classe/${id}"]`);
    await q.goto(`${B}/app/#/classe/${id}/lecon/${f1.id}/fiche`); await q.waitForSelector("#fiche"); await sleep(400);
    ok(await q.$(".filigrane") && /Débloquez/.test(await q.textContent("body")), "essai fini : aperçu avec filigrane, impression à débloquer");
    ok(/YAO Koffi · 05 00 00 00 02/.test(await q.textContent(".filigrane")) && /une partie de la fiche est floutée\. Débloquez/.test(await q.textContent(".apercu-info")) && !!(await q.$(".filigrane .voile")) && !(await q.$(".apercu-fini")),
      "filigrane au nom et au numéro de l'enseignant ; sous l'en-tête, fiche floutée dès l'ouverture ; aperçu limité à 30 secondes");
    await q.evaluate(() => { Object.defineProperty(document, "hidden", { value: true, configurable: true }); document.dispatchEvent(new Event("visibilitychange")); });
    ok(await q.$(".fiche-wrap.apercu-fini") && /Aperçu terminé/.test(await q.textContent(".apercu-fin")), "application en arrière-plan : aperçu flouté aussitôt");
    const q2 = await page(nav, "telephone", S);
    await q2.clock.install();
    await q2.goto(`${B}/app/`); await q2.waitForSelector(`a[href="#/classe/${id}"]`);
    await q2.goto(`${B}/app/#/classe/${id}/lecon/${f1.id}/fiche`); await q2.waitForSelector(".filigrane");
    await q2.clock.runFor(31_000);
    ok(await q2.$(".fiche-wrap.apercu-fini"), "après 30 secondes : aperçu flouté");
  } catch (e) { ok(false, "erreur : " + e.message); }
  finally { await nav.close(); remiseAZero(); }
  fin();
})();
