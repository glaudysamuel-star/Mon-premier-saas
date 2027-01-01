// Banque de fiches toutes prêtes (CM1, décembre à février) : réglage des séances, production par l'IA (imitation locale,
// aucun coût), relecture et publication dans l'admin ; droit décidé par le serveur (formule « Fiches toutes prêtes » au trimestre, premiers abonnés) ;
// écran du maître : ajout d'une fiche à sa classe (situation à son école) et impression d'un mois entier.
// Comptes dev:1 (super-admin) et dev:2. Ne dépend d'aucun autre test.
const { chromium } = require("playwright");
const { B, M, J, sql, suite, session, appel, remiseAZero, page } = require("./outils");
const { ok, section, fin } = suite("58-banque");
const CLE = "sk-ant-api03-imitation-locale-" + "A".repeat(24) + "WXYZ"; // fausse clé, reconnue seulement par l'imitation locale

(async () => {
  const nav = await chromium.launch();
  try {
    remiseAZero();
    sql("DELETE FROM banque_fiches"); sql("DELETE FROM banque_seances"); sql("DELETE FROM ia_generations");
    const A = await session(1), S = await session(2);
    await appel(S, "/api/me/inscription", "POST", { nom: "TRAORÉ Awa", whatsapp: "0708080808", drena: "Divo", iepp: "Divo 3", secteur: "Les Palmiers", cgu: true, profil: "enseignant", typeEcole: "public" }); // (base neuve)
    sql(`UPDATE users SET abonne_jusqua = NULL, lecons_jusqua = NULL, essai_fin = ${Date.now() - J} WHERE id = 'dev:2'`);
    await appel(A, "/api/admin/ia", "POST", { cle: CLE, actif: true });

    section("Admin : réglage et production");
    ok((await appel(S, "/api/admin/banque")).s === 403, "un enseignant n'a pas accès à la banque de l'admin");
    let r = await appel(A, "/api/admin/banque/seances", "PUT", { niveau: "CM1", discipline: "lecture", n: 11 });
    ok(r.s === 400, "nombre de séances hors de 0 à 10 : refusé");
    ok((await appel(A, "/api/admin/banque/seances", "PUT", { niveau: "CM1", discipline: "lecture", n: 2 })).s === 200, "lecture : 2 séances par semaine");
    const prod = (o) => appel(A, "/api/admin/banque/produire", "POST", { niveau: "CM1", discipline: "sciences", semaine: 14, seance: 1, lecon: "Le corps humain", duree: "30 min", ...o });
    r = await appel(A, "/api/admin/banque?niveau=CM1");
    ok(r.j.seances.maths === 3 && r.j.seances.poesie === 2 && r.j.seances.lecture === 2 && r.j.durees.ee.join() === "30 min,35 min,35 min", "emploi du temps du CM1 : maths 3 séances, poésie 2, durées de chaque séance ; réglage du propriétaire gardé");
    ok((await prod({ discipline: "hg", seance: 2 })).s === 400, "histoire-géographie (1 séance par semaine) : séance 2 refusée");
    ok((await prod({ semaine: 25 })).s === 400 && (await prod({ discipline: "et1", volet: "grammaire" })).s === 400, "semaine hors décembre-février ou partie inconnue : refusées");
    r = await prod();
    ok(r.s === 200 && /^bq/.test(r.j.id), "fiche produite par l'IA");
    const idSc = r.j.id;
    const env = (await (await fetch(`${M}/__anthropic`)).json()).at(-1);
    ok(/\[ÉCOLE\]/.test(env.msg) && /\[LOCALITÉ\]/.test(env.msg), "l'IA reçoit la consigne [ÉCOLE] et [LOCALITÉ]");
    r = await prod({ discipline: "sciences", seance: 2, duree: "", lecon: "Le corps humain" });
    ok(r.s === 200 && sql(`SELECT duree FROM banque_fiches WHERE id = '${r.j.id}'`)[0].duree === "35 min", "sciences, séance 2 produite, durée de l'emploi du temps (35 min)");
    const envL = (await (await fetch(`${M}/__anthropic`)).json()).at(-1);
    ok(/Séance 2 sur 2/.test(envL.msg), "l'IA sait qu'il s'agit de la séance 2 sur 2");
    ok(sql("SELECT COUNT(*) AS n FROM ia_generations WHERE discipline LIKE 'banque-%'")[0].n === 2, "coût suivi (2 fiches de la banque)");

    section("Relecture et publication");
    r = await appel(A, `/api/admin/banque/${idSc}`);
    const fiche = { ...r.j.fiche, situation: "Les élèves du CM1 de [ÉCOLE], à [LOCALITÉ], préparent une exposition." };
    ok((await appel(A, `/api/admin/banque/${idSc}`, "PUT", { fiche: { ...fiche, deroulement: [] } })).s === 400, "fiche sans étape : refusée");
    ok((await appel(A, `/api/admin/banque/${idSc}`, "PUT", { fiche, statut: "publiee" })).s === 200, "fiche corrigée et publiée");
    ok((await prod()).s === 409, "fiche publiée : pas refaite sans le demander");
    r = await appel(S, "/api/banque?niveau=CM1");
    ok(r.s === 200 && r.j.fiches.length === 1 && r.j.fiches[0].id === idSc && r.j.droit === false && !r.t.includes("exposition"), "maître : liste des fiches publiées seulement, sans leur contenu");

    section("Droit décidé par le serveur");
    r = await appel(S, "/api/banque/contenu?niveau=CM1&de=11&a=13");
    ok(r.s === 403 && /Fiches toutes prêtes/.test(r.j.error), "sans la formule : contenu refusé");
    sql(`UPDATE users SET pretes_jusqua = ${Date.now() + 30 * J} WHERE id = 'dev:2'`);
    ok((await appel(S, "/api/banque/contenu?niveau=CM1&de=1&a=20")).s === 400, "plus d'un mois à la fois : refusé");
    r = await appel(S, "/api/banque/contenu?niveau=CM1&de=14&a=17");
    ok(r.s === 200 && r.j.fiches.length === 1 && /exposition/.test(r.j.fiches[0].fiche.situation), "formule « Fiches toutes prêtes » : contenu du mois de janvier");
    const avant = sql("SELECT COUNT(*) AS n FROM ia_generations WHERE user_id = 'dev:2'")[0].n;
    ok(avant === 0, "la banque ne compte pas dans les propositions de l'IA du maître");

    section("Écran du maître");
    for (const c of (await appel(S, "/api/classes")).j.classes.filter((c) => !c.deleted)) await appel(S, `/api/classes/${c.id}`, "DELETE", { updatedAt: Date.now() });
    const id = "bqCm" + Date.now().toString(36);
    await appel(S, `/api/classes/${id}`, "PUT", { data: { ecole: "EPP Les Flamboyants", iepp: "Divo 3", drena: "Divo", secteur: "Boudoukou", annee: "2026-2027", eleves: [], classe: "CM1 A", niveau: "CM1" }, updatedAt: Date.now() });
    const p = await page(nav, "telephone", S);
    await p.goto(`${B}/app/`); await p.waitForSelector(`a[href="#/classe/${id}"]`);
    await p.goto(`${B}/app/#/classe/${id}/lecons`); await p.waitForSelector(".bq-carte");
    ok(true, "liste des fiches APC du CM1 : carte « Fiches toutes prêtes »");
    await p.click(".bq-carte"); await p.waitForSelector(".bq-telecharger");
    ok(/Janvier \(1 fiche\)/.test(await p.textContent(".bq-telecharger[data-mois='01']")), "écran principal : un bouton « Télécharger » par mois");
    ok(await p.isDisabled(".bq-telecharger[data-mois='12']"), "mois sans fiche : bouton « bientôt disponible »");
    await p.goto(`${B}/app/#/classe/${id}/banque/01`); await p.waitForSelector("[data-bqadd]");
    ok(/Semaine 14/.test(await p.textContent("main")) && await p.isVisible(".bq-mois a.on"), "janvier ouvert : semaine 14, une fiche");
    await p.click("[data-bqadd]"); await p.waitForURL(/\/lecon\//);
    await p.waitForTimeout(2500);
    const f = (await appel(S, "/api/classes")).j.classes.find((c) => c.id === id)?.data?.lecons?.[0];
    ok(f && f.banque === idSc && /de l.EPP Les Flamboyants, aux Palmiers,/.test(f.situation) && !/\[ÉCOLE\]|à Les/.test(f.situation) && f.semaine === null && f.date === "" && f.lecon === "Le corps humain", "fiche ajoutée : situation à l'école du maître (« de l’EPP Les Flamboyants, aux Palmiers »), en-tête rempli, date et semaine vides");
    await p.goto(`${B}/app/#/classe/${id}/banque/01`); await p.waitForSelector(".bq-ligne");
    ok(/Dans mes fiches/.test(await p.textContent(".bq-ligne")), "fiche déjà ajoutée : marquée « Dans mes fiches »");
    await p.goto(`${B}/app/#/classe/${id}/banque/01/imprimer`); await p.waitForSelector(".bq-page");
    ok((await p.$$(".bq-page")).length === 1 && /EPP Les Flamboyants/.test(await p.textContent("#fiche")) && /Divo 3/.test(await p.textContent("#fiche")), "impression du mois : une fiche par page, avec l'en-tête du maître");
    const txA = await p.textContent("#fiche");
    ok(/ACTIVITÉS - MAÎTRE/.test(txA) && /I- PRÉSENTATION/.test(txA) && /TABLEAU DES HABILETÉS ET CONTENUS/.test(txA) && /N° fiche/.test(txA) && /Séance 1\/2\s*Les parties du corps humain/.test(txA), "fiche APC : modèle « Fiche APC recadrée » (étapes I-, II-, III-, séance 1/2 et son nom)");
    await p.goto(`${B}/app/#/classe/${id}/banque/12`); await p.waitForSelector(".card.empty");
    ok(/Pas encore de fiches/.test(await p.textContent("main")), "décembre sans fiche publiée : message clair");
    sql(`UPDATE users SET lecons_jusqua = NULL, pretes_jusqua = NULL WHERE id = 'dev:2'`);
    const p2 = await page(nav, "telephone", S);
    await p2.goto(`${B}/app/`); await p2.waitForSelector(`a[href="#/classe/${id}"]`);
    await p2.goto(`${B}/app/#/classe/${id}/banque`); await p2.waitForSelector("a[href='#/abonnement/pretes']");
    ok(true, "sans la formule : la banque propose la formule « Fiches toutes prêtes »");

    section("CE2 : fiches pratiques PNAPAS en français et en maths, fiches APC pour le reste");
    sql(`UPDATE users SET pretes_jusqua = ${Date.now() + 30 * J} WHERE id = 'dev:2'`);
    r = await appel(A, "/api/admin/banque?niveau=CE2");
    ok(r.s === 200 && r.j.seances.lecture === 4 && r.j.seances.ecriture === 2 && r.j.durees.eps.join() === "40 min", "CE2 : emploi du temps du CE2 (lecture 4 séances, écriture 2, EPS 40 min)");
    // Plan des fiches pratiques du CE2 (modèle du propriétaire, 31/12/2026) : séquences, séances n/N, dictée préparée, acquisition et renforcement
    ok(r.j.planPn?.length === 170 && r.j.planPn.some((x) => x.discipline === "et1" && x.volet === "dictee" && x.semaine === 13 && x.seance === 1 && x.ficheNo === 17)
      && !r.j.planPn.some((x) => x.volet === "orthographe" || x.discipline === "ee"), "CE2 : plan du modèle (dictée préparée, pas d'orthographe ni d'expression écrite)");
    ok((await appel(A, "/api/admin/banque/produire", "POST", { niveau: "CE2", discipline: "et1", volet: "orthographe", semaine: 13, seance: 1, lecon: "Le pluriel" })).s === 400, "CE2 : séance hors du plan du modèle refusée");
    r = await appel(A, "/api/admin/banque/produire", "POST", { niveau: "CE2", discipline: "et1", volet: "dictee", semaine: 13, seance: 1 });
    ok(r.s === 200, "CE2, dictée préparée : fiche produite");
    const idCe = r.j.id;
    const envD = (await (await fetch(`${M}/__anthropic`)).json()).at(-1);
    ok(/dictée préparée/.test(envD.msg) && /Un repas familial/.test(envD.msg) && /Séance 1\/2 – Préparation de la dictée/.test(envD.msg) && /Thème 3/.test(envD.msg), "l'IA reçoit la séquence, la séance et le thème du plan");
    ok(sql(`SELECT duree, lecon FROM banque_fiches WHERE id = '${idCe}'`)[0].duree === "30 min", "durée du modèle (30 min)");
    r = await appel(A, "/api/admin/banque/produire", "POST", { niveau: "CE2", discipline: "et1", volet: "dictee", semaine: 13, seance: 2 });
    const envD2 = (await (await fetch(`${M}/__anthropic`)).json()).at(-1);
    ok(r.s === 200 && /Texte de la dictée, déjà écrit/.test(envD2.msg), "administration de la dictée : l'IA reprend le texte de la préparation");
    r = await appel(A, "/api/admin/banque/produire", "POST", { niveau: "CE2", discipline: "lecture", semaine: 13, seance: 2 });
    const envLe = (await (await fetch(`${M}/__anthropic`)).json()).at(-1);
    ok(r.s === 200 && /Fluidité 1/.test(envLe.msg) && /Nous faisons/.test(envLe.msg), "lecture : séance 2/4 Fluidité 1, avec « Je fais / Nous faisons / Tu fais »");
    r = await appel(A, "/api/admin/banque/produire", "POST", { niveau: "CE2", discipline: "sciences", semaine: 13, seance: 1, lecon: "Les états de l'eau" });
    ok(r.s === 200, "CE2, sciences : fiche produite");
    const idSci = r.j.id;
    await appel(A, `/api/admin/banque/${idCe}`, "PUT", { statut: "publiee" });
    r = await appel(S, "/api/banque?niveau=CE2");
    ok(r.j.fiches.length === 1 && r.j.fiches[0].modele === "pnapas", "maître de CE2 : la fiche de dictée est une fiche pratique PNAPAS");
    const idCe2 = "bqCe" + Date.now().toString(36);
    await appel(S, `/api/classes/${idCe2}`, "PUT", { data: { ecole: "EPP Les Flamboyants", annee: "2026-2027", eleves: [], classe: "CE2 A", niveau: "CE2" }, updatedAt: Date.now() });
    const p3 = await page(nav, "telephone", S);
    await p3.goto(`${B}/app/`); await p3.waitForSelector(`a[href="#/classe/${idCe2}"]`);
    await p3.goto(`${B}/app/#/classe/${idCe2}/pnapas`); await p3.waitForSelector(".bq-carte");
    ok(true, "CE2 : carte « Fiches toutes prêtes » dans les fiches pratiques PNAPAS");
    await p3.goto(`${B}/app/#/classe/${idCe2}/lecons`); await p3.waitForSelector(".bq-carte");
    ok(true, "CE2 : carte aussi dans les fiches de leçon APC");
    await appel(A, `/api/admin/banque/${idSci}`, "PUT", { statut: "publiee" });
    await p3.click(".bq-carte"); await p3.waitForSelector(".bq-telecharger[data-mois='12']:not([disabled])");
    ok(/Décembre \(1 fiche\)/.test(await p3.textContent(".bq-telecharger[data-mois='12']")) && /fiches de leçon APC/.test(await p3.textContent("main")), "depuis les fiches APC : seulement la fiche de sciences (APC)");
    await p3.goto(`${B}/app/#/classe/${idCe2}/banque/12/imprimer`); await p3.waitForSelector(".bq-page");
    ok((await p3.$$(".bq-page")).length === 1 && !/PNAPAS/.test(await p3.textContent("#fiche")), "téléchargement APC : aucune fiche PNAPAS");
    await p3.goto(`${B}/app/#/classe/${idCe2}/pnapas`); await p3.waitForSelector(".bq-carte"); await p3.click(".bq-carte"); await p3.waitForSelector(".bq-telecharger[data-mois='12']:not([disabled])");
    ok(/Décembre \(1 fiche\)/.test(await p3.textContent(".bq-telecharger[data-mois='12']")), "depuis les fiches PNAPAS : seulement la fiche de dictée");
    await p3.goto(`${B}/app/#/classe/${idCe2}/banque/12`); await p3.click("[data-bqadd]"); await p3.waitForURL(/\/lecon\//); await p3.waitForTimeout(2500);
    const fc = (await appel(S, "/api/classes")).j.classes.find((c) => c.id === idCe2)?.data?.lecons?.[0];
    ok(fc && fc.modele === "pnapas" && fc.volet === "dictee" && fc.ficheNo === "17" && fc.duree === "30 min" && fc.ce2?.sequence === "Un repas familial", "fiche ajoutée : dictée préparée, fiche N° 17, 30 min");
    await p3.goto(`${B}/app/#/classe/${idCe2}/banque/12/imprimer`); await p3.waitForSelector(".bq-page .c2");
    const tx = await p3.textContent("#fiche");
    ok(/Fiche pratique de dictée préparée/.test(tx) && /TEXTE DE LA DICTÉE/.test(tx) && /Thème 3/.test(tx) && /Séance 1\/2/.test(tx) && /Fiches pratiques – Français CE2/.test(tx), "impression : modèle des fiches pratiques du CE2");
    await p3.screenshot({ path: process.env.CAPTURE_CE2 || "/dev/null", fullPage: true }).catch(() => {});

    section("CM2 : fiches de leçon APC, emploi du temps du CM2");
    r = await appel(A, "/api/admin/banque?niveau=CM2");
    ok(r.s === 200 && r.j.niveaux.includes("CM2") && r.j.seances.maths === 3 && r.j.durees.ee.join() === "30 min,35 min,35 min", "admin : CM2 avec son emploi du temps");
    r = await appel(A, "/api/admin/banque/produire", "POST", { niveau: "CM2", discipline: "et2", volet: "grammaire", semaine: 16, seance: 1, lecon: "Le discours direct et le discours indirect" });
    ok(r.s === 200, "CM2, grammaire : fiche produite");
    await appel(A, `/api/admin/banque/${r.j.id}`, "PUT", { statut: "publiee" });
    ok((await appel(S, "/api/banque?niveau=CM2")).j.fiches[0]?.modele === "apc", "maître de CM2 : fiche de leçon APC");
    for (const c of (await appel(S, "/api/classes")).j.classes.filter((c) => !c.deleted)) await appel(S, `/api/classes/${c.id}`, "DELETE", { updatedAt: Date.now() }); // (nombre de classes limité)
    const idCm2 = "bqCmb" + Date.now().toString(36);
    await appel(S, `/api/classes/${idCm2}`, "PUT", { data: { ecole: "EPP Les Flamboyants", annee: "2026-2027", eleves: [], classe: "CM2 A", niveau: "CM2" }, updatedAt: Date.now() });
    const p4 = await page(nav, "telephone", S);
    await p4.goto(`${B}/app/`); await p4.waitForSelector(`a[href="#/classe/${idCm2}"]`);
    await p4.goto(`${B}/app/#/classe/${idCm2}/lecons`); await p4.waitForSelector(".bq-carte"); await p4.click(".bq-carte"); await p4.waitForSelector(".bq-telecharger[data-mois='01']:not([disabled])");
    ok(true, "CM2 : carte « Fiches toutes prêtes » et bouton « Télécharger janvier »");

    section("CE1 : fiches PNAPAS en français et maths, emploi du temps du CE1");
    r = await appel(A, "/api/admin/banque?niveau=CE1");
    ok(r.s === 200 && r.j.seances.lecture === 4 && r.j.durees.lecture.join() === "35 min,30 min,35 min,30 min", "admin : CE1 avec son emploi du temps");
    r = await appel(A, "/api/admin/banque/produire", "POST", { niveau: "CE1", discipline: "maths", volet: "", semaine: 15, seance: 1, lecon: "Exemple de leçon" });
    ok(r.s === 200, "CE1, maths : fiche produite");
    await appel(A, `/api/admin/banque/${r.j.id}`, "PUT", { statut: "publiee" });
    ok((await appel(S, "/api/banque?niveau=CE1")).j.fiches[0]?.modele === "pnapas", "maître de CE1 : fiche pratique PNAPAS en maths");
    for (const c of (await appel(S, "/api/classes")).j.classes.filter((c) => !c.deleted)) await appel(S, `/api/classes/${c.id}`, "DELETE", { updatedAt: Date.now() });
    const idCe1 = "bqCea" + Date.now().toString(36);
    await appel(S, `/api/classes/${idCe1}`, "PUT", { data: { ecole: "EPP Les Flamboyants", annee: "2026-2027", eleves: [], classe: "CE1 A", niveau: "CE1" }, updatedAt: Date.now() });
    const p5 = await page(nav, "telephone", S);
    await p5.goto(`${B}/app/`); await p5.waitForSelector(`a[href="#/classe/${idCe1}"]`);
    await p5.goto(`${B}/app/#/classe/${idCe1}/pnapas`); await p5.waitForSelector(".bq-carte"); await p5.click(".bq-carte"); await p5.waitForSelector(".bq-telecharger[data-mois='01']:not([disabled])");
    ok(true, "CE1 : carte « Fiches toutes prêtes » et bouton « Télécharger janvier »");
    await p5.goto(`${B}/app/#/classe/${idCe1}/banque/01/imprimer`); await p5.waitForSelector(".bq-page .c2");
    ok(await p5.$(".bq-page .c2.c2m") && /MATHÉMATIQUES – CE1/.test(await p5.textContent(".bq-page .c2")) && /Classe\s*CE1/.test(await p5.textContent(".bq-page .c2-info")), "CE1, maths : même canevas que le CE2, en bleu, classe CE1");

    section("CP2 : lecture en 10 séances (emploi du temps du CP2)");
    r = await appel(A, "/api/admin/banque?niveau=CP2");
    ok(r.s === 200 && r.j.seances.lecture === 10 && r.j.seances.eo === 10 && r.j.durees.eps.join() === "35 min", "admin : CP2 avec son emploi du temps");
    r = await appel(A, "/api/admin/banque/produire", "POST", { niveau: "CP2", discipline: "lecture", volet: "", semaine: 14, seance: 3, lecon: "Les consonnes à graphie multiple : s / z" });
    ok(r.s === 200, "CP2, lecture : fiche produite");
    await appel(A, `/api/admin/banque/${r.j.id}`, "PUT", { statut: "publiee" });
    for (const c of (await appel(S, "/api/classes")).j.classes.filter((c) => !c.deleted)) await appel(S, `/api/classes/${c.id}`, "DELETE", { updatedAt: Date.now() });
    const idCp2 = "bqCpb" + Date.now().toString(36);
    await appel(S, `/api/classes/${idCp2}`, "PUT", { data: { ecole: "EPP Les Flamboyants", annee: "2026-2027", eleves: [], classe: "CP2 A", niveau: "CP2" }, updatedAt: Date.now() });
    const p6 = await page(nav, "telephone", S);
    await p6.goto(`${B}/app/`); await p6.waitForSelector(`a[href="#/classe/${idCp2}"]`);
    await p6.goto(`${B}/app/#/classe/${idCp2}/pnapas`); await p6.waitForSelector(".bq-carte"); await p6.click(".bq-carte"); await p6.waitForSelector(".bq-telecharger[data-mois='01']:not([disabled])");
    ok(true, "CP2 : carte « Fiches toutes prêtes » et bouton « Télécharger janvier »");
    await p6.goto(`${B}/app/#/classe/${idCp2}/banque/01/imprimer`); await p6.waitForSelector(".bq-page .c2");
    ok(await p6.$(".bq-page .c2.cp") && !(await p6.$(".bq-page .c2m")) && /TABLEAU DES HABILETÉS ET CONTENUS/.test(await p6.textContent(".bq-page .cp")) && /Niveau\s*CP2/.test(await p6.textContent(".bq-page .cp-info")), "CP2, lecture : modèle des fiches du CP, en vert, niveau CP2");

    section("CP1 : emploi du temps du CP1 (EPS 30 min)");
    r = await appel(A, "/api/admin/banque?niveau=CP1");
    ok(r.s === 200 && r.j.seances.lecture === 10 && r.j.durees.eps.join() === "30 min", "admin : CP1 avec son emploi du temps");
    r = await appel(A, "/api/admin/banque/produire", "POST", { niveau: "CP1", discipline: "lecture", volet: "", semaine: 14, seance: 1, lecon: "Les consonnes orales : d, p" });
    ok(r.s === 200, "CP1, lecture : fiche produite");
    const idCp1f = r.j.id;
    await appel(A, `/api/admin/banque/${r.j.id}`, "PUT", { statut: "publiee" });
    for (const c of (await appel(S, "/api/classes")).j.classes.filter((c) => !c.deleted)) await appel(S, `/api/classes/${c.id}`, "DELETE", { updatedAt: Date.now() });
    const idCp1 = "bqCpa" + Date.now().toString(36);
    await appel(S, `/api/classes/${idCp1}`, "PUT", { data: { ecole: "EPP Les Flamboyants", annee: "2026-2027", eleves: [], classe: "CP1 A", niveau: "CP1" }, updatedAt: Date.now() });
    const p7 = await page(nav, "telephone", S);
    await p7.goto(`${B}/app/`); await p7.waitForSelector(`a[href="#/classe/${idCp1}"]`);
    await p7.goto(`${B}/app/#/classe/${idCp1}/pnapas`); await p7.waitForSelector(".bq-carte"); await p7.click(".bq-carte"); await p7.waitForSelector(".bq-telecharger[data-mois='01']:not([disabled])");
    ok(true, "CP1 : carte « Fiches toutes prêtes » et bouton « Télécharger janvier »");

    section("Essai gratuit : une fiche toute prête par matière (choix du propriétaire, 31/12/2026)");
    const t0 = Date.now();
    sql(`INSERT INTO banque_fiches (id,niveau,discipline,volet,semaine,seance,lecon,duree,fiche,statut,maj,cree_le) VALUES ('bqessaicp1b','CP1','lecture','',15,1,'Exemple fictif','25 min','${JSON.stringify({ habiletes: [], situation: "Exemple", deroulement: [{ phase: "Présentation", ens: "x", strat: "TC", elev: "y" }] })}','publiee',${t0},${t0})`);
    sql(`UPDATE users SET lecons_jusqua = NULL, pretes_jusqua = NULL, abonne_jusqua = NULL, essai_fin = ${t0 + 7 * J} WHERE id = 'dev:2'`);
    sql("DELETE FROM banque_essai");
    r = await appel(S, "/api/banque?niveau=CP1");
    ok(r.j.droit === false && r.j.essai === true, "essai : pas de droit à toute la banque, mais l'essai");
    ok((await appel(S, "/api/banque/contenu?niveau=CP1&de=14&a=17")).s === 403, "essai : tout le mois refusé");
    r = await appel(S, `/api/banque/contenu?niveau=CP1&de=1&a=1&ids=${idCp1f}`);
    ok(r.s === 200 && r.j.fiches[0]?.id === idCp1f, "essai : première fiche de lecture donnée");
    r = await appel(S, "/api/banque/contenu?niveau=CP1&de=1&a=1&ids=bqessaicp1b");
    ok(r.s === 403 && /déjà pris/.test(r.j.error), "essai : deuxième fiche de lecture refusée");
    ok((await appel(S, `/api/banque/contenu?niveau=CP1&de=1&a=1&ids=${idCp1f}`)).s === 200, "essai : la fiche prise se reprend");
    const p8 = await page(nav, "telephone", S);
    await p8.goto(`${B}/app/`); await p8.waitForSelector(`a[href="#/classe/${idCp1}"]`);
    await p8.goto(`${B}/app/#/classe/${idCp1}/banque`); await p8.waitForSelector(".bq-essai");
    ok(!(await p8.$(".bq-telecharger")), "essai : écran « une fiche par matière », sans téléchargement du mois");
    await p8.goto(`${B}/app/#/classe/${idCp1}/banque/01`); await p8.waitForSelector(".bq-ligne");
    ok(/matière déjà prise/.test(await p8.textContent("main")) && !(await p8.$(`a[href$="/banque/01/imprimer"]`)), "essai : autre fiche de la matière marquée « déjà prise », pas d'impression du mois");
    ok(!!(await p8.$(`a[href$="/banque/01/imprimer/f/${idCp1f}"]`)) && !(await p8.$(`a[href$="/banque/01/imprimer/f/bqessaicp1b"]`)), "essai : bouton « Imprimer » sur la fiche de la matière, pas sur l'autre");
    await p8.goto(`${B}/app/#/classe/${idCp1}/banque/01/imprimer/f/${idCp1f}`); await p8.waitForSelector(".bq-page");
    ok((await p8.$$(".bq-page")).length === 1 && await p8.isEnabled("#print") && !!(await p8.$("#essai-page")), "essai : une seule fiche à imprimer, bouton actif, mention « essai gratuit »");
    await p8.goto(`${B}/app/#/classe/${idCp1}/banque/01/imprimer/f/bqessaicp1b`); await p8.waitForSelector(".alert-error");
    ok(/déjà pris/.test(await p8.textContent("main")), "essai : autre fiche de la matière refusée à l'impression");

    section("Refaire une fiche publiée : les maîtres gardent l'ancienne jusqu'à la publication de la nouvelle");
    sql(`UPDATE banque_fiches SET fiche = json_set(fiche, '$.situation', 'Ancienne version') WHERE id = '${idCp1f}'`);
    r = await appel(A, "/api/admin/banque/produire", "POST", { niveau: "CP1", discipline: "lecture", volet: "", semaine: 14, seance: 1, lecon: "Les consonnes orales : d, p", refaire: true });
    ok(r.s === 200, "fiche publiée refaite par l'IA");
    const lA = (await appel(A, "/api/admin/banque?niveau=CP1")).j.fiches.find((x) => x.id === idCp1f);
    ok(lA?.statut === "publiee" && lA.nouvelle === true, "admin : fiche toujours publiée, nouvelle version à relire");
    ok(!/Ancienne/.test((await appel(A, `/api/admin/banque/${idCp1f}`)).j.fiche.situation), "admin : la relecture montre la nouvelle version");
    ok(/Ancienne version/.test((await appel(S, `/api/banque/contenu?niveau=CP1&de=1&a=1&ids=${idCp1f}`)).j.fiches?.[0]?.fiche.situation), "maître : garde l'ancienne version");
    await appel(A, `/api/admin/banque/${idCp1f}`, "PUT", { statut: "publiee" });
    const fN = (await appel(S, `/api/banque/contenu?niveau=CP1&de=1&a=1&ids=${idCp1f}`)).j.fiches?.[0]?.fiche;
    ok(fN && !/Ancienne/.test(fN.situation) && (await appel(A, "/api/admin/banque?niveau=CP1")).j.fiches.find((x) => x.id === idCp1f)?.nouvelle === false, "publiée : le maître reçoit la nouvelle version");
  } catch (e) { ok(false, "erreur : " + e.message); }
  finally { await nav.close(); fin(); }
})();
