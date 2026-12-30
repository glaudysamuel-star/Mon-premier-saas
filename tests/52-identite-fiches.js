// DRENA, IEPP et école toujours imprimées sur les fiches de préparation ; sans elles, l'impression est bloquée
// et un formulaire les demande une seule fois (demande du propriétaire, 30/12/2026, anti-fraude). Compte dev:2.
const { chromium } = require("playwright");
const { B, sleep, sql, suite, session, appel, remiseAZero, page, texteImprime } = require("./outils");
const { ok, section, fin } = suite("52-identite-fiches");

(async () => {
  const nav = await chromium.launch();
  const id = "identfiche1";
  try {
    remiseAZero();
    sql("UPDATE users SET drena = NULL, iepp = NULL WHERE id = 'dev:2'");
    const S = await session(2);
    const lecon = { id: "lid1", discipline: "lecture", date: "2026-12-08", semaineAuto: true, leconAuto: true, habiletes: [{ h: "Identifier", c: "les lettres" }], deroulement: [], cree: Date.now() };
    await appel(S, `/api/classes/${id}`, "PUT", { data: { niveau: "CM1", classe: "CM1 A", annee: "2026-2027", enseignant: "YAO Koffi", ecole: "", drena: "Autre DRENA", iepp: "", eleves: [{ id: "e1", nom: "KONAN Paul", sexe: "G" }], lecons: [lecon] }, updatedAt: Date.now() });

    section("Sans IEPP ni école : impression bloquée");
    const p = await page(nav, "telephone", S), erreurs = p.erreurs;
    await p.goto(`${B}/app/`); await p.waitForSelector(`a[href="#/classe/${id}"]`);
    await p.evaluate((h) => { location.hash = h; }, `#/classe/${id}/lecon/lid1/fiche`); await p.waitForSelector("#fiche"); await sleep(600);
    ok(await p.isVisible("#identiteFiche") && !(await p.isVisible("#print")), "formulaire affiché, bouton Imprimer caché");
    ok(await p.$("#identiteFiche [name=drena]") === null && !!(await p.$("#identiteFiche [name=iepp]")) && !!(await p.$("#identiteFiche [name=ecole]")), "il ne demande que ce qui manque (IEPP et école)");
    await p.click("#identiteFiche button"); await sleep(300);
    ok(await p.isVisible("#identiteFiche"), "cases vides : rien n'est enregistré");

    section("Une fois rempli : imprimé sur la fiche");
    await p.fill("#identiteFiche [name=iepp]", "Divo 3"); await p.fill("#identiteFiche [name=ecole]", "EPP Les Palmiers");
    await p.click("#identiteFiche button"); await p.waitForSelector("#print", { state: "visible", timeout: 10000 });
    const u = sql("SELECT drena, iepp FROM users WHERE id = 'dev:2'")[0];
    ok(u.iepp === "Divo 3", "IEPP enregistrée dans le profil (serveur)");
    const t = await texteImprime(p);
    ok(/Divo 3/.test(t) && /EPP Les Palmiers/.test(t) && /Autre DRENA/.test(t), "IEPP, école et DRENA imprimées en haut de la fiche");
    sql("UPDATE users SET drena = 'Divo' WHERE id = 'dev:2'");
    await p.reload(); await p.waitForSelector("#fiche"); await sleep(600);
    ok(/Divo\b/.test(await p.textContent(".lc-ident")) && !/Autre DRENA/.test(await p.textContent(".lc-ident")), "la DRENA du profil passe avant celle de la classe");
    ok(!(await p.$("#identiteFiche")) && await p.isVisible("#print"), "plus de formulaire : impression possible");
    const marge = await p.evaluate(() => document.getElementById("identite-page")?.textContent || "");
    ok(/Fiche de YAO Koffi/.test(marge) && /EPP Les Palmiers/.test(marge) && /IEPP Divo 3/.test(marge) && /DRENA Divo/.test(marge) && /Secteur Boudoukou/.test(marge), "en haut de chaque page : nom, école, IEPP, DRENA, secteur");
    ok(/Secteur/.test(await p.textContent(".lc-ident")) && /Boudoukou/.test(await p.textContent(".lc-ident")), "secteur pédagogique dans l'en-tête de la fiche");

    section("Toutes les fiches : la fiche de présences aussi");
    await p.evaluate((h) => { location.hash = h; }, `#/classe/${id}/presences/fiche/2026-12`); await p.waitForSelector("#fiche"); await sleep(600);
    ok(/Fiche de YAO Koffi/.test(await p.evaluate(() => document.getElementById("identite-page")?.textContent || "")) && await p.isVisible("#identiteApercu"), "fiche de présences : identité en haut de chaque page, rappel à l'écran");
    sql("UPDATE users SET secteur = NULL WHERE id = 'dev:2'");
    await appel(S, `/api/classes/${id}b`, "PUT", { data: { niveau: "CE1", classe: "CE1 B", annee: "2026-2027", enseignant: "YAO Koffi", ecole: "EPP Les Palmiers", eleves: [{ id: "e1", nom: "KONAN Paul", sexe: "G" }] }, updatedAt: Date.now() });
    await p.goto(`${B}/app/`); await p.waitForSelector(`a[href="#/classe/${id}b"]`);
    await p.evaluate((h) => { location.hash = h; }, `#/classe/${id}b/presences/fiche/2026-12`); await p.waitForSelector("#fiche"); await sleep(800);
    ok(await p.isVisible("#identiteFiche") && !!(await p.$("#identiteFiche [name=secteur]")) && !(await p.isVisible("#print")), "secteur manquant : impression bloquée, le formulaire le demande");
    await p.fill("#identiteFiche [name=secteur]", "Boudoukou"); await p.click("#identiteFiche button"); await p.waitForSelector("#print", { state: "visible", timeout: 10000 });
    ok(sql("SELECT secteur FROM users WHERE id = 'dev:2'")[0].secteur === "Boudoukou", "secteur enregistré dans le profil");
    ok(erreurs.length === 0, "aucune erreur JavaScript" + (erreurs.length ? " : " + erreurs.join(" | ") : ""));
  } finally {
    sql(`DELETE FROM classes WHERE id IN ('${id}', '${id}b')`); remiseAZero();
    await nav.close(); fin();
  }
})();
