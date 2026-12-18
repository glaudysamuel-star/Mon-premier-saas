// Service examens et concours de l'inspection : type d'école (public / privé) dans le profil, niveaux du préscolaire,
// espace réservé au service (2 personnes au plus) et à l'inspecteur, situations de la circonscription (effectifs par classe
// et par école, évaluations, CEPE), écoles saisies à la main, fiches imprimables, écrans (téléphone).
// Comptes : dev:2 inspecteur ; dev:3 et dev:4 service examens ; dev:5 conseiller ; dev:6 directeur (public) ; dev:7 directeur (privé) ;
// dev:8 enseignant de l'école publique.
const { chromium } = require("playwright");
const { B, J, sql, suite, session, appel, remiseAZero, sansLimite, page, largeur, texteImprime, sleep } = require("./outils");
const { ok, section, fin } = suite("30-examens");

const annee = (() => { const d = new Date(), y = d.getUTCMonth() >= 7 ? d.getUTCFullYear() : d.getUTCFullYear() - 1; return `${y}-${y + 1}`; })();
let n = 0;
const capture = async (p, nom) => process.env.CAPTURES ? (await p.waitForTimeout(800), p.screenshot({ path: `${process.env.CAPTURES}/${nom}.png`, fullPage: true })) : null;
function classe(niveau, nom, effectif, extra = {}) {
  const eleves = Array.from({ length: effectif }, (_, i) => ({ id: `e${nom.replace(/\W/g, "")}${i}`, nom: `ÉLÈVE SECRET ${nom} ${i}`, sexe: i % 2 ? "F" : "G" }));
  return { creeLe: Date.now(), niveau, classe: nom, annee, ecole: "EPP", eleves, tests: {}, notes: {}, ...extra(eleves) };
}

(async () => {
  const nav = await chromium.launch();
  try {
    remiseAZero();
    sql("DELETE FROM examens_ecoles"); sql("DELETE FROM iepp_membres"); sql("DELETE FROM iepp_secteurs"); sql("DELETE FROM iepps");
    sql("DELETE FROM rattachements"); sql("DELETE FROM secteurs"); sql("DELETE FROM membres"); sql("DELETE FROM ecoles");
    const ids = "'dev:2', 'dev:3', 'dev:4', 'dev:5', 'dev:6', 'dev:7', 'dev:8'";
    sql(`DELETE FROM sessions WHERE user_id IN (${ids})`); sql(`DELETE FROM classes WHERE user_id IN (${ids})`); sql(`DELETE FROM users WHERE id IN (${ids})`);
    const I = await session(2), S1 = await session(3), S2 = await session(4), C = await session(5), DA = await session(6), DB_ = await session(7), T = await session(8);
    sansLimite();
    const insc = (qui, nom, wa, profil, typeEcole) => appel(qui, "/api/me/inscription", "POST", { nom, whatsapp: wa, drena: "Divo", iepp: "Divo 3", secteur: "Les Palmiers", cgu: true, profil, typeEcole });

    section("Type d'école dans le profil");
    let r = await insc(DA, "KONAN Paul", "0706060606", "directeur");
    ok(r.s === 400 && /publique ou privée/.test(r.j.erreurs.typeEcole), "directeur sans type d'école : refusé avec un message clair");
    r = await insc(DA, "KONAN Paul", "0706060606", "directeur", "<script>");
    ok(r.s === 400 && r.j.erreurs.typeEcole, "type d'école inconnu : refusé par le serveur");
    r = await insc(DA, "KONAN Paul", "0706060606", "directeur", "public");
    ok(r.s === 200 && r.j.user.typeEcole === "public", "directeur : école primaire publique enregistrée");
    ok((await insc(DB_, "KOUADIO Marie", "0707070707", "directeur", "prive")).j.user.typeEcole === "prive", "directeur : école primaire privée enregistrée");
    ok((await insc(T, "TRAORÉ Awa", "0708080808", "enseignant", "public")).s === 200, "enseignant : type d'école enregistré");
    ok((await insc(C, "BAMBA Issa", "0705050505", "conseiller")).s === 200, "conseiller : pas de type d'école demandé");
    for (const [q, nom, wa] of [[I, "YAO Koffi", "0702020202"], [S1, "DIARRA Fanta", "0703030303"], [S2, "KONE Ali", "0704040404"]]) await insc(q, nom, wa, "inspection");
    r = await appel(C, "/api/me/profil", "POST", { nom: "BAMBA Issa", whatsapp: "0705050505", profil: "enseignant" });
    ok(r.s === 400 && r.j.erreurs.typeEcole, "passer au profil enseignant : le type d'école est demandé");
    sql(`UPDATE users SET essai_fin = ${Date.now() + 10 * J}, abonne_jusqua = NULL WHERE id IN (${ids})`);

    // Deux écoles vérifiées dans un secteur reconnu
    const codeA = (await appel(DA, "/api/ecole", "POST", { nom: "EPP Les Flamboyants", drena: "Divo", iepp: "Divo 3", secteur: "Les Palmiers" })).j.ecole.code;
    await appel(DB_, "/api/ecole", "POST", { nom: "EPV Les Cocotiers", drena: "Divo", iepp: "Divo 3", secteur: "Les Palmiers" });
    sql(`UPDATE ecoles SET verif_admin = 'oui'`);
    await appel(T, "/api/ecole/rejoindre", "POST", { code: codeA });
    for (const m of (await appel(DA, "/api/ecole")).j.ecole.demandes) await appel(DA, `/api/ecole/membres/${m.id}/accepter`, "POST");
    const envoyer = (qui, d) => appel(qui, `/api/classes/exTest${Date.now().toString(36)}${n++}`, "PUT", { data: d, updatedAt: Date.now() });
    // CP1 : évaluation 1 saisie (5 matières sur 10) : 4 admis sur 6 ; un absent
    await envoyer(DA, classe("CP1", "CP1 A", 6, (el) => {
      const m = {}; for (const x of ["graphisme", "dessin", "edhc", "maths", "poes_chant"]) m[x] = Object.fromEntries(el.slice(0, 5).map((e, i) => [e.id, i < 4 ? 7 : 3]));
      return { notes: { compositions: { 1: { m, absents: [el[5].id] } } } };
    }));
    await envoyer(DA, classe("PS", "Petite section", 4, () => ({})));
    // CM2 : 3 admis, 1 redouble, 1 abandon
    await envoyer(T, classe("CM2", "CM2 A", 5, (el) => ({ notes: { finAnnee: { [el[0].id]: "admis", [el[1].id]: "admis", [el[2].id]: "admis", [el[3].id]: "redouble", [el[4].id]: "abandon" } } })));
    await envoyer(DB_, classe("CE1", "CE1", 4, () => ({})));
    const codeS = (await appel(C, "/api/secteur", "POST", { nom: "Les Palmiers", drena: "Divo", iepp: "Divo 3" })).j.secteur.code;
    for (const D of [DA, DB_]) await appel(D, "/api/ecole/secteur", "POST", { code: codeS });
    for (const d of (await appel(C, "/api/secteur")).j.secteur.demandes) await appel(C, `/api/secteur/ecoles/${d.id}/accepter`, "POST");

    section("Préscolaire");
    const tA = (await appel(DA, "/api/ecole/tableau")).j;
    const ps = tA.niveaux.find((x) => x.niveau === "PS");
    ok(ps && ps.effectif.T === 4 && !ps.evaluations.length && tA.classes.find((c) => c.niveau === "PS"), "classe de petite section : effectifs comptés dans le tableau de l'école, sans notes");

    section("L'espace du service examens et concours");
    const code = (await appel(I, "/api/iepp", "POST", { nom: "Divo 3", drena: "Divo" })).j.iepp.code;
    await appel(C, "/api/secteur/iepp", "POST", { code });
    let v = (await appel(I, "/api/iepp")).j.iepp;
    for (const s of v.demandesSecteurs) await appel(I, `/api/iepp/secteurs/${s.id}/accepter`, "POST");
    await appel(S1, "/api/iepp/rejoindre", "POST", { code, role: "sv-examens" });
    await appel(S2, "/api/iepp/rejoindre", "POST", { code, role: "intendance" });
    ok((await appel(S1, "/api/iepp/examens")).s === 403, "demande en attente : espace fermé");
    v = (await appel(I, "/api/iepp")).j.iepp;
    for (const m of v.demandes) await appel(I, `/api/iepp/membres/${m.id}/accepter`, "POST");
    r = await appel(S2, "/api/iepp/examens");
    ok(r.s === 403 && /service examens/.test(r.j.error) && (await appel(S2, "/api/iepp")).j.examens === false, "autre fonction de l'équipe (intendance) : pas d'espace examens");
    ok((await appel(DA, "/api/iepp/examens")).s === 403 && (await appel(T, "/api/iepp/examens")).s === 403 && (await appel(C, "/api/iepp/examens")).s === 403, "directeur, enseignant, conseiller : refusés");
    ok((await appel(S1, "/api/iepp")).j.examens === true && (await appel(I, "/api/iepp")).j.examens === true, "service examens et inspecteur : espace ouvert");

    // Limite : 2 personnes au plus
    await appel(S2, "/api/iepp/quitter", "POST");
    await appel(S2, "/api/iepp/rejoindre", "POST", { code, role: "sv-examens" });
    v = (await appel(I, "/api/iepp")).j.iepp;
    await appel(I, `/api/iepp/membres/${v.demandes[0].id}/accepter`, "POST");
    const ieppId = sql("SELECT id FROM iepps LIMIT 1")[0].id;
    sql(`INSERT INTO users (id, email, name, created_at, profil, cgu_at, nom) VALUES ('dev:examens3', 'x3@exemple.ci', 'X', ${Date.now()}, 'inspection', ${Date.now()}, 'KONÉ Ali') ON CONFLICT DO NOTHING`);
    sql(`INSERT INTO iepp_membres (id, user_id, iepp_id, role, statut, demande_le) VALUES ('im_${"a".repeat(20)}', 'dev:examens3', '${ieppId}', 'sv-examens', 'en_attente', ${Date.now()})`);
    r = await appel(I, `/api/iepp/membres/im_${"a".repeat(20)}/accepter`, "POST");
    ok(r.s === 409 && /2 membres/.test(r.j.error), "3e personne au service examens : refusée (2 au plus)");
    sql(`DELETE FROM iepp_membres WHERE user_id = 'dev:examens3'`); sql(`DELETE FROM users WHERE id = 'dev:examens3'`);

    section("Situations de la circonscription");
    r = await appel(S1, "/api/iepp/examens");
    const A = r.j.ecoles.find((e) => e.nom === "EPP Les Flamboyants"), Bv = r.j.ecoles.find((e) => e.nom === "EPV Les Cocotiers");
    ok(r.s === 200 && A && Bv && A.type === "public" && Bv.type === "prive", "chaque école avec son type, celui de son directeur");
    ok(A.effectifs.CP1.T === 6 && A.effectifs.CP1.G === 3 && A.effectifs.PS.T === 4 && A.effectifs.CM2.T === 5 && Bv.effectifs.CE1.T === 4, "effectifs par niveau, garçons et filles, préscolaire compris");
    ok(A.evaluations[1].CP1.T.presents === 5 && A.evaluations[1].CP1.T.admis === 4 && A.evaluations[1].CP1.libelle === "Évaluation 1", "évaluation 1 : présents et admis par niveau");
    ok(A.cepe && A.cepe.T.inscrits === 5 && A.cepe.T.presents === 4 && A.cepe.T.admis === 3 && A.cepe.G.admis + A.cepe.F.admis === 3, "CEPE : inscrits, présents (sans les abandons), admis");
    ok(!/ÉLÈVE SECRET|dev:|whatsapp/i.test(r.t), "aucun nom d'élève, aucun identifiant de compte");
    sql(`UPDATE users SET type_ecole = NULL WHERE id = 'dev:7'`);
    ok((await appel(S1, "/api/iepp/examens")).j.ecoles.find((e) => e.nom === "EPV Les Cocotiers").type === "", "directeur sans type : école « type non précisé »");
    sql(`UPDATE users SET type_ecole = 'prive' WHERE id = 'dev:7'`);

    section("Écoles saisies à la main");
    r = await appel(S1, "/api/iepp/examens/ecoles", "POST", { nom: "<b>", type: "autre", effectifs: { CP1: { G: -1 } } });
    ok(r.s === 400 && r.j.erreurs.nom && r.j.erreurs.type && r.j.erreurs.effectifs, "champs vérifiés par le serveur");
    r = await appel(S1, "/api/iepp/examens/ecoles", "POST", { nom: "EPP Les Palmiers", type: "public", effectifs: { CP1: { G: 20, F: 18 }, GS: { G: "5", F: "" } }, cepe: { G: { inscrits: 10, presents: 9, admis: 12 }, F: {} } });
    ok(r.s === 400 && r.j.erreurs.cepe, "CEPE incohérent (plus d'admis que de présents) : refusé");
    r = await appel(S1, "/api/iepp/examens/ecoles", "POST", { nom: "EPP Les Palmiers", type: "public", effectifs: { CP1: { G: 20, F: 18 }, GS: { G: "5", F: "" } }, cepe: { G: { inscrits: 10, presents: 9, admis: 7 }, F: { inscrits: 8, presents: 8, admis: 6 } } });
    const idSaisie = r.j.id;
    ok(r.s === 200 && /^xe_/.test(idSaisie), "école saisie");
    let x = (await appel(I, "/api/iepp/examens")).j.ecoles.find((e) => e.id === idSaisie);
    ok(x && x.source === "saisie" && x.effectifs.CP1.T === 38 && x.effectifs.GS.T === 5 && x.cepe.T.admis === 13 && x.auteur === "DIARRA Fanta", "l'inspecteur la voit, avec qui l'a saisie");
    ok((await appel(S2, `/api/iepp/examens/ecoles/${idSaisie}`, "PUT", { nom: "EPP Les Palmiers", type: "prive", effectifs: { CP2: { G: 1, F: 1 } } })).s === 200, "l'autre membre du service la modifie");
    x = (await appel(S1, "/api/iepp/examens")).j.ecoles.find((e) => e.id === idSaisie);
    ok(x.type === "prive" && !x.effectifs.CP1 && x.effectifs.CP2.T === 2 && x.cepe === null, "modification enregistrée");
    ok((await appel(S2, "/api/iepp/examens/ecoles/xe_00000000000000000000", "DELETE")).s === 404, "école inconnue : 404");

    section("Écrans (téléphone)");
    const p = await page(nav, "telephone", S1);
    await p.addInitScript(() => { window.print = () => { window.__imprime = (window.__imprime || 0) + 1; }; });
    await p.goto(B + "/app/#/iepp"); await p.waitForSelector("#carteExamens");
    ok(true, "Mon inspection : carte « Examens et concours »");
    await p.click("#carteExamens"); await p.waitForSelector("#carteExEffectifs");
    ok(/Primaire public/.test(await p.textContent("#view")) && (await largeur(p)) <= 360, "accueil de l'espace : tuiles, rien ne déborde");
    await capture(p, "examens-accueil");
    await p.click("#carteExEffectifs"); await p.waitForSelector(".ex-tb");
    ok(/EPP Les Flamboyants/.test(await p.textContent(".ex-tb")) && (await largeur(p)) <= 360, "effectifs : tableau qui défile dans sa carte");
    await capture(p, "examens-effectifs");
    await p.click("#ficheExEffectifs"); await p.waitForSelector("#fiche .ex-prim");
    await p.fill("#numSituation", "2"); await sleep(200);
    const fe = await p.textContent("#fiche");
    ok(/IEPP DIVO 3/.test(fe) && /SITUATION N°2/.test(fe) && /ECOLES PRIMAIRES PUBLIQUES/.test(fe) && /ECOLES PRIMAIRES PRIVEES/.test(fe) && /TOTAL GENERAL PRIMAIRE/.test(fe) && /PRESCOLAIRE/.test(fe) && /RECAPITULATIF/.test(fe),
      "fiche « Effectif par classe et par école » : public, privé, préscolaire, récapitulatif, numéro de situation");
    ok(!/ÉLÈVE SECRET/.test(fe), "fiche : aucun nom d'élève");
    const imprime = await texteImprime(p);
    ok(/EPP Les Flamboyants/.test(imprime) && !/APERÇU/.test(imprime), "impression ouverte (essai de l'inspecteur), sans filigrane");
    await p.click("#print"); await sleep(300);
    ok((await p.evaluate(() => window.__imprime)) === 1, "le bouton Imprimer lance l'impression");
    await capture(p, "examens-fiche-effectifs");
    if (process.env.CAPTURES) { await p.emulateMedia({ media: "print" }); await p.pdf({ path: `${process.env.CAPTURES}/examens-effectifs.pdf`, printBackground: true, preferCSSPageSize: true }); await p.emulateMedia({ media: "screen" }); }
    await p.goto(B + "/app/#/iepp/examens/fiche/cepe"); await p.waitForSelector("#fiche .ex-cepe");
    ok(/RESULTATS DU CEPE PAR ECOLE/.test(await p.textContent("#fiche")) && /75,00/.test(await p.textContent("#fiche")), "fiche CEPE : taux d'admis (3 sur 4 présents)");
    await p.goto(B + "/app/#/iepp/examens/fiche/eval-1"); await p.waitForSelector("#fiche .ex-eval");
    ok(/RESULTATS DE L'EVALUATION N°1 PAR ECOLE/.test(await p.textContent("#fiche")) && /80,00/.test(await p.textContent("#fiche")), "fiche évaluation 1 : taux par niveau (4 admis sur 5)");
    await p.goto(B + "/app/#/iepp/examens/saisies"); await p.waitForSelector("#nouvelleSaisie");
    await p.evaluate(() => document.querySelectorAll(".sheet-bg").forEach((x) => x.remove())); // fenêtre « Mon avis » après l'impression
    await p.click("#nouvelleSaisie"); await p.waitForSelector("#formSaisie");
    await p.fill("[name=nom]", "EPP Les Manguiers"); await p.click('[data-type="public"]');
    await p.fill('[data-n="CP1"][data-s="G"]', "12"); await p.fill('[data-n="CP1"][data-s="F"]', "10");
    ok((await largeur(p)) <= 360, "saisie d'une école : le formulaire tient dans l'écran");
    await capture(p, "examens-saisie");
    await p.evaluate(() => { document.querySelectorAll(".sheet-bg").forEach((x) => x.remove()); document.querySelector("#formSaisie button[type=submit]").click(); });
    await p.waitForSelector("#nouvelleSaisie");
    ok(/EPP Les Manguiers/.test(await p.textContent("#view")), "école saisie depuis le téléphone, visible dans la liste");
    ok(!p.erreurs.length, `aucune erreur JavaScript (${p.erreurs.join(" / ").slice(0, 120)})`);
    await p.context().close();

    // Mon compte : rappel du type d'école pour un ancien compte sans type
    sql(`UPDATE users SET type_ecole = NULL WHERE id = 'dev:8'`);
    const pt = await page(nav, "telephone", T);
    await pt.goto(B + "/app/"); await pt.waitForSelector("#rappelTypeEcole");
    ok(true, "accueil : rappel « Votre école est-elle publique ou privée ? »");
    await pt.click("#rappelTypeEcole"); await pt.waitForSelector("#typeEcoleAlerte");
    await pt.click('#carteProfil [data-type-ecole="public"]'); await pt.click("#enregProfil"); await sleep(800);
    ok(sql("SELECT type_ecole t FROM users WHERE id = 'dev:8'")[0].t === "public" && await pt.isHidden("#typeEcoleAlerte"), "Mon compte : type d'école enregistré, le rappel disparaît");
    await pt.context().close();

    section("Suppression");
    await appel(I, "/api/iepp", "DELETE", { confirmation: "FERMER" });
    ok(sql(`SELECT COUNT(*) n FROM examens_ecoles WHERE iepp_id = '${ieppId}'`)[0].n === 0, "fermer l'inspection efface les écoles saisies à la main");
  } catch (e) { ok(false, "erreur inattendue : " + e.message); console.error(e); }
  finally {
    // Les autres tests utilisent ces comptes : on les rend au profil enseignant, sans inspection ni école
    try {
      const ids = "'dev:2', 'dev:3', 'dev:4', 'dev:5', 'dev:6', 'dev:7', 'dev:8'";
      for (const t of ["examens_ecoles", "iepp_membres", "iepp_secteurs", "iepps", "rattachements", "secteurs", "membres", "ecoles"]) sql(`DELETE FROM ${t}`);
      sql(`UPDATE users SET profil = 'enseignant', type_ecole = 'public' WHERE id IN (${ids})`);
    } catch {}
    await nav.close(); fin();
  }
})();
