// Journal de classe (cahier journal) : carte au CP1 seulement, page de garde (en-tête de la classe, directeur),
// semaine (dates du lundi au vendredi, sans mercredi), saisie jour par jour, double page A4 à imprimer, impression comptée.
// Compte dev:2. Ne dépend d'aucun autre test.
const { chromium } = require("playwright");
const { B, sleep, sql, suite, session, appel, remiseAZero, page, largeur, texteImprime } = require("./outils");
const { ok, section, fin } = suite("37-journal");
const APERCU = process.env.APERCU; // dossier : PDF pour vérifier la mise en page

(async () => {
  const nav = await chromium.launch();
  try {
    remiseAZero();
    sql("DELETE FROM impressions");
    const S = await session(2);
    for (const c of (await appel(S, "/api/classes")).j.classes.filter((c) => !c.deleted)) await appel(S, `/api/classes/${c.id}`, "DELETE", { updatedAt: Date.now() });
    const id = "jcTest" + Date.now().toString(36), id2 = "jcCm" + Date.now().toString(36);
    const base = { ecole: "EPP Les Flamboyants", iepp: "Divo 3", drena: "Divo", annee: "2026-2027", enseignant: "KOUADIO Marie", eleves: [] };
    await appel(S, `/api/classes/${id}`, "PUT", { data: { ...base, classe: "CP1 A", niveau: "CP1" }, updatedAt: Date.now() });
    await appel(S, `/api/classes/${id2}`, "PUT", { data: { ...base, classe: "CM1 A", niveau: "CM1" }, updatedAt: Date.now() });

    section("Carte et liste des semaines");
    const p = await page(nav, "telephone", S);
    await p.goto(`${B}/app/`); await p.waitForSelector(`a[href="#/classe/${id}"]`);
    await p.click(`a[href="#/classe/${id2}"]`); await p.waitForSelector("#niveau");
    ok(!(await p.$(`a[href="#/classe/${id2}/journal"]`)), "CM1 : pas de journal (modèle du CP1 seulement pour l'instant)");
    await p.evaluate((h) => { location.hash = h; }, `#/classe/${id}`); await p.waitForSelector(`a[href="#/classe/${id}/journal"]`);
    ok(await p.isVisible(`a[href="#/classe/${id}/journal"]`), "CP1 : carte « Journal de classe »");
    await p.click(`a[href="#/classe/${id}/journal"]`); await p.waitForSelector("#newJc");
    await p.fill("#jcDir", "KONAN Paul"); await sleep(200);
    await p.click("#newJc"); await p.waitForSelector("details.day");
    ok((await p.$$("details.day")).length === 4, "4 jours de classe : lundi, mardi, jeudi, vendredi");
    await p.fill('[data-h="numero"]', "16"); await p.fill('[data-h="du"]', "2027-01-04"); await sleep(200);
    const dates = await p.$$eval(".jc-date", (t) => t.map((x) => x.textContent));
    ok(dates.join(",") === "04/01/2027,05/01/2027,07/01/2027,08/01/2027", `dates des jours (pas de mercredi) : ${dates.join(", ")}`);
    ok((await p.$$("details.day[data-j='0'] textarea")).length === 10, "lundi : 10 rubriques (5 à gauche, 5 à droite)");
    await p.fill('[data-k="g0-0-0"]', "Production de bruits"); await p.fill('[data-k="d0-2-0"]', "Le repérage dans un milieu");
    await p.click("details.day[data-j='2'] summary"); await p.fill('[data-k="d2-3-1"]', "Les oiseaux"); await sleep(300);
    ok(await largeur(p) <= 360, "rien ne dépasse de l'écran du téléphone");

    section("Double page à imprimer");
    await p.click('a[href$="/fiche"]'); await p.waitForSelector(".jc-page");
    const t = await texteImprime(p);
    ok((await p.$$(".jc-page")).length === 2, "deux pages : gauche (français oral) et droite (écrit, maths, EDHC, EPS)");
    ok(/PREAPPRENTISSAGE SEMAINE 16 DU LUNDI 04\/01\/2027/.test(t) && /AU VENDREDI 08\/01\/2027/.test(t), "en-têtes : semaine 16 du lundi 04/01/2027 au vendredi 08/01/2027");
    ok(/Production de bruits/.test(t) && /Le repérage dans un milieu/.test(t) && /Les oiseaux/.test(t), "les titres saisis sont imprimés dans leurs cases");
    ok(/Expression Orale 10/.test(t) && /Salut aux Couleurs/.test(t) && /Visa du/.test(t) && /IEPP DE DIVO 3/.test(t), "rubriques du modèle, visa du directeur, inspection en pied de page");
    if (APERCU) { await p.emulateMedia({ media: "print" }); await p.pdf({ path: APERCU + "/journal-semaine.pdf", format: "A4", printBackground: true }); await p.emulateMedia({ media: "screen" }); }
    await p.click("#print").catch(() => {}); await sleep(800);
    const n = sql("SELECT COUNT(*) n FROM impressions WHERE type = 'journal'")[0].n;
    ok(n >= 1, "impression comptée (type « journal »)");

    section("Page de garde");
    await p.goto(`${B}/app/#/classe/${id}/journal-garde`); await p.waitForSelector(".jc-garde");
    const g = await texteImprime(p);
    ok(/JOURNAL\s*DE CLASSE/.test(g) && /EPP LES FLAMBOYANTS/.test(g) && /KONAN PAUL/.test(g) && /CP1 A/.test(g) && /KOUADIO MARIE/.test(g) && /2026-2027/.test(g) && /DIVO 3/.test(g),
      "page de garde : école, directeur, cours, maître, année, inspection");
    if (APERCU) { await p.emulateMedia({ media: "print" }); await p.pdf({ path: APERCU + "/journal-garde.pdf", format: "A4", printBackground: true }); await p.emulateMedia({ media: "screen" }); }

    section("Synchronisation");
    await sleep(1500); await p.evaluate(() => sync()); await sleep(1500);
    const c = (await appel(S, "/api/classes")).j.classes.find((x) => x.id === id);
    ok(c && c.data.journal?.directeur === "KONAN Paul" && c.data.journal.semaines[0].cases["d2-3-1"] === "Les oiseaux", "le journal est enregistré dans le compte");
    await appel(S, `/api/classes/${id}`, "DELETE", { updatedAt: Date.now() }); await appel(S, `/api/classes/${id2}`, "DELETE", { updatedAt: Date.now() });
  } catch (e) { ok(false, "erreur : " + e.message); }
  await nav.close(); fin();
})();
