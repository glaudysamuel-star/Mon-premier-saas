// Documents du directeur : fiche « Effectifs prévisionnels de fin de trimestre » (Mon école, A4 paysage, majoré de 10 %)
// et certificat de scolarité imprimé par l'enseignant depuis la fiche de l'élève (A4 portrait).
// Comptes : dev:3 directeur, dev:4 et dev:5 enseignants. Ne dépend d'aucun autre test.
const { chromium } = require("playwright");
const { B, J, sleep, sql, suite, session, appel, remiseAZero, sansLimite, page, largeur } = require("./outils");
const { ok, section, fin } = suite("28-ecole-documents");

const eleves = (nom, n) => [...Array(n)].map((_, i) => ({ id: `e${nom.replace(/\W/g, "")}${i}`, nom: `ÉLÈVE ${nom} ${i}`, sexe: i % 2 ? "G" : "F", ajouteLe: Date.now() }));

(async () => {
  const nav = await chromium.launch();
  try {
    remiseAZero();
    sql("DELETE FROM membres"); sql("DELETE FROM ecoles"); sql("DELETE FROM fiches_debloquees"); sql("DELETE FROM impressions");
    sql("DELETE FROM sessions WHERE user_id IN ('dev:3', 'dev:4', 'dev:5')"); sql("DELETE FROM classes WHERE user_id IN ('dev:3', 'dev:4', 'dev:5')");
    sql("DELETE FROM users WHERE id IN ('dev:3', 'dev:4', 'dev:5')");
    const D = await session(3), T1 = await session(4), T2 = await session(5);
    sansLimite();
    const inscrire = (qui, nom, wa, profil) => appel(qui, "/api/me/inscription", "POST", { nom, whatsapp: wa, drena: "Divo", iepp: "Divo 3", secteur: "Boudoukou", cgu: true, typeEcole: "public", profil });
    await inscrire(D, "KONAN Paul", "0701010101", "directeur");
    await inscrire(T1, "KOUADIO Marie", "0702020202", "enseignant");
    await inscrire(T2, "TRAORÉ Awa", "0703030303", "enseignant");
    sql(`UPDATE users SET essai_fin = ${Date.now() + 10 * J} WHERE id IN ('dev:3', 'dev:4', 'dev:5')`); // l'essai de ces numéros a pu déjà servir
    const code = (await appel(D, "/api/ecole", "POST", { nom: "EPP Les Flamboyants", drena: "Divo", iepp: "Divo 3", secteur: "Boudoukou" })).j.ecole.code;
    const annee = (() => { const d = new Date(), y = d.getUTCMonth() >= 7 ? d.getUTCFullYear() : d.getUTCFullYear() - 1; return `${y}-${y + 1}`; })();
    const accepter = async () => { for (const m of (await appel(D, "/api/ecole")).j.ecole.demandes) await appel(D, `/api/ecole/membres/${m.id}/accepter`, "POST"); };
    await appel(T1, "/api/ecole/rejoindre", "POST", { code }); await appel(T2, "/api/ecole/rejoindre", "POST", { code }); await accepter();
    let n = 0;
    const envoyer = (qui, d) => { const id = "edTest" + Date.now().toString(36) + n++; return appel(qui, `/api/classes/${id}`, "PUT", { data: { ecole: "EPP Les Flamboyants", annee, ...d }, updatedAt: Date.now() }).then(() => id); };
    // CP1 38 · CE1 44 + 41 · CM1 35 · CM2 10 · une classe sans niveau (7 élèves)
    await envoyer(T1, { niveau: "CP1", classe: "CP1", eleves: eleves("CP1", 38) });
    await envoyer(T1, { niveau: "CE1", classe: "CE1 A", eleves: eleves("CE1A", 44) });
    await envoyer(T2, { niveau: "CE1", classe: "CE1 B", eleves: eleves("CE1B", 41) });
    await envoyer(D, { niveau: "CM1", classe: "CM1", eleves: eleves("CM1", 35) });
    await envoyer(T2, { niveau: "CM2", classe: "CM2", eleves: eleves("CM2", 10) });
    await envoyer(T2, { niveau: "", classe: "Classe sans niveau", eleves: eleves("X", 7) });

    section("Effectifs prévisionnels de fin de trimestre");
    let p = await page(nav, "telephone", D);
    await p.goto(B + "/app/#/ecole/tableau"); await p.waitForSelector(".tb-tuiles");
    await p.click("text=Fiche « Effectifs prévisionnels de fin de trimestre »");
    await p.waitForSelector("#fiche .ep-t");
    const lignes = await p.$$eval("#fiche .ep-t tbody tr", (trs) => trs.map((tr) => [...tr.querySelectorAll("td")].map((td) => td.textContent.trim())));
    const entetes = await p.$$eval("#fiche .ep-t thead th", (ths) => ths.map((th) => th.textContent.trim()));
    ok(entetes.join(",") === "CLASSES,CP1,CP2,CE1,CE2,CM1,CM2,TOTAL", "colonnes : CLASSES, CP1 à CM2, TOTAL");
    ok(lignes[0].join(",") === "38,0,85,0,35,10,168", "effectif actualisé par niveau (les deux CE1 additionnés) : " + lignes[0].join(","));
    ok(lignes[1].join(",") === "42,0,94,0,39,11,186", "majoré de 10 %, arrondi à l'élève supérieur, total = somme des niveaux : " + lignes[1].join(","));
    const fiche = await p.textContent("#fiche");
    ok(/EFFECTIFS PREVISIONNELS DE FIN DE TRIMESTRE AU PRIMAIRE PUBLIC/.test(fiche) && /SECTEUR PEDAGOGIQUE : BOUDOUKOU/.test(fiche) && /ECOLE : EPP LES FLAMBOYANTS/.test(fiche) && new RegExp(`Année scolaire : ${annee}`).test(fiche),
      "en-tête : secteur, école, titre, année scolaire");
    ok(/EFFECTIF TOTAL ACTUALISE MAJORE DE 10 %/.test(fiche) && /codification de poste de décembre/.test(fiche) && /Le Directeur/.test(fiche), "lignes du modèle et signature du directeur");
    ok(await p.isVisible("text=dans des classes sans niveau"), "avertissement : la classe sans niveau n'est pas comptée");
    const etat = await p.evaluate(() => [!!document.getElementById("page-paysage"), document.body.classList.contains("print-locked")]);
    ok(etat[0] && !etat[1],
      "A4 paysage ; pendant l'essai, la fiche s'imprime");
    ok(await largeur(p) <= 360 && !p.erreurs.length, "téléphone : pas de débordement, aucune erreur JavaScript" + (p.erreurs.length ? " : " + p.erreurs.join(" | ") : ""));
    await p.context().close();

    section("Certificat de scolarité");
    const compo = (notes) => ({ m: { exp_texte: notes(50), eveil_milieu: notes(50), dictee: notes(20), maths: notes(50) }, absents: [], date: "2026-12-01" });
    const nt = (max) => ({ a: max, b: max / 2 });
    const idc = await envoyer(T1, { niveau: "CM1", classe: "CM1 A", drena: "Divo", iepp: "Divo 3",
      eleves: [{ id: "a", nom: "KOUADIO Marie", sexe: "F", dateNaissance: "2016-03-14", matricule: "21345678A", ajouteLe: Date.now() }, { id: "b", nom: "YAO Koffi", sexe: "G", ajouteLe: Date.now() }],
      notes: { compositions: { 1: compo(nt), 2: compo(nt), 3: compo(nt), 4: compo(nt) } } });
    p = await page(nav, "telephone", T1);
    await p.goto(B + "/app/"); await p.waitForSelector(`a[href="#/classe/${idc}"]`);
    await p.click(`a[href="#/classe/${idc}"]`); await p.waitForSelector(".pupil .details");
    await p.click(".pupil .details");
    await p.click("#detCert"); await p.waitForSelector("#fiche .cs-t");
    ok(p.url().endsWith(`#/classe/${idc}/certificat/a`), "détails de l'élève : bouton « Certificat de scolarité »");
    let f = await p.textContent("#fiche");
    ok(/CERTIFICAT DE SCOLARITE/.test(f) && /DIRECTION REGIONALE DE DIVO/.test(f) && /IEPP DIVO 3/.test(f) && /EPP LES FLAMBOYANTS/.test(f) && /REPUBLIQUE DE COTE D’IVOIRE/.test(f),
      "en-tête : ministère, DRENA, IEPP et école de l'enseignant");
    ok(/KOUADIO MARIE/.test(f) && /née le\s*14\/03\/2016/.test(f) && /Matricule DSPS :\s*21345678A/.test(f), "élève : nom, « née le » et date, matricule");
    ok(await p.$$eval("#fiche .cs-t tbody tr", (trs) => trs.length) === 1, "scolarité : une seule ligne, l'année en cours (pas de lignes pour les années précédentes)");
    const ligne = await p.$$eval("#fiche .cs-t tbody tr:last-child td", (tds) => tds.map((td) => td.textContent.trim()));
    ok(ligne[0] === annee && ligne[1] === "CM1 A" && ligne[2] === "20,00 / 20" && ligne[3] === "1re sur 2" && ligne[4] === "Admis",
      "année en cours remplie : classe, moyenne annuelle, classement, décision (" + ligne.join(" | ") + ")");
    await p.fill('[data-cert="lieu"]', "Divo"); await p.fill('[data-cert="acte"]', "1234 du 20/03/2016");
    await p.fill('[data-cert="travail"]', "Très bien"); await p.fill('[data-cert="conduite"]', "Bonne"); await p.fill('[data-cert="motif"]', "Affectation des parents");
    await p.fill("#csDir", "BAMBA Issa");
    f = await p.textContent("#fiche");
    ok(/à\s*Divo/.test(f) && /Acte de naissance N°\s*1234 du 20\/03\/2016/.test(f) && /Travail :\s*Très bien/.test(f) && /Motif du départ :\s*Affectation des parents/.test(f) && /BAMBA Issa/.test(f),
      "les compléments s'affichent sur le certificat en direct");
    await p.waitForFunction(() => !JSON.parse(localStorage.getItem(Object.keys(localStorage).find((k) => k.startsWith("ficheo:data:")))).dirty.length, null, { timeout: 15000 });
    const srv = (await appel(T1, "/api/classes")).j.classes.find((c) => c.id === idc).data;
    ok(srv.eleves[0].cert.lieu === "Divo" && srv.eleves[0].cert.motif === "Affectation des parents" && srv.directeurNom === "BAMBA Issa" && !srv.eleves[1].cert, "compléments enregistrés avec la classe (sur le serveur), seulement pour cet élève");
    const h = await p.evaluate(() => { const fi = document.querySelector("#fiche"); return fi.offsetHeight * 25.4 / 96; });
    ok(h > 270 && h < 300, `une page A4 portrait (${Math.round(h)} mm)`);
    await p.click("#print").catch(() => {}); await sleep(600);
    ok(sql("SELECT type FROM impressions WHERE user_id = 'dev:4'").some((x) => x.type === "certificat"), "impression comptée (type « certificat »)");
    await p.goto(`${B}/app/#/classe/${idc}/certificat/b`); await p.waitForSelector("#fiche .cs-t");
    f = await p.textContent("#fiche");
    ok(/YAO KOFFI/.test(f) && /né le/.test(f) && /2e sur 2/.test(f) && /BAMBA Issa/.test(f) && !/Divo\s*Acte/.test(f), "autre élève : ses données, le même directeur");
    ok(await largeur(p) <= 360 && !p.erreurs.length, "téléphone : pas de débordement, aucune erreur JavaScript" + (p.erreurs.length ? " : " + p.erreurs.join(" | ") : ""));
    await p.goto(`${B}/app/#/classe/${idc}/certificat/inconnu`); await p.waitForFunction((id) => location.hash === `#/classe/${id}`, idc);
    ok(true, "élève inconnu : retour à la classe");
    await p.context().close();

    section("Accès expiré");
    sql(`UPDATE users SET essai_fin = ${Date.now() - J}, fiches_restantes = 0 WHERE id = 'dev:4'`);
    p = await page(nav, "telephone", T1);
    await p.goto(B + "/app/"); await p.waitForSelector(`a[href="#/classe/${idc}"]`);
    await p.goto(`${B}/app/#/classe/${idc}/certificat/a`); await p.waitForSelector("#fiche .cs-t");
    ok(await p.evaluate(() => document.body.classList.contains("print-locked")) && await p.isVisible("#fiche .filigrane"), "essai fini : certificat en aperçu avec filigrane");
    await p.fill('[data-cert="conduite"]', "Excellente");
    ok(await p.isVisible("#fiche .filigrane") && /Excellente/.test(await p.textContent("#fiche")), "le filigrane reste après une modification");
    await p.context().close();
  } catch (e) {
    ok(false, "erreur inattendue : " + (e && e.stack || e));
  } finally {
    remiseAZero();
    await nav.close();
    fin();
  }
})();
