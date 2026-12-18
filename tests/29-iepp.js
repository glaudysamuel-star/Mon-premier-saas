// Espace Inspection (IEPP) : l'inspecteur crée son inspection et reçoit un code IP-…, l'équipe (CPI, services, intendance,
// conseillers extrascolaires) rejoint avec sa fonction, les conseillers rattachent leur secteur, le tableau de la circonscription
// additionne les écoles vérifiées des secteurs reconnus (rien sur les élèves), ouverture pendant l'essai de l'inspecteur puis
// formule IEPP (prix réduit selon les classes couvertes), droits d'impression des conseillers (gratuits avant le lancement,
// essai, espace conseiller, IEPP), changement de profil, suppression du compte, écrans (téléphone).
// Comptes : dev:2 inspecteur ; dev:3 membre de l'équipe ; dev:4 conseiller ; dev:5 et dev:6 directeurs ; dev:7 et dev:8 enseignants.
const { chromium } = require("playwright");
const { B, J, sql, suite, session, appel, remiseAZero, sansLimite, page, largeur } = require("./outils");
const { ok, section, fin } = suite("29-iepp");

const annee = (() => { const d = new Date(), y = d.getUTCMonth() >= 7 ? d.getUTCFullYear() : d.getUTCFullYear() - 1; return `${y}-${y + 1}`; })();
const LANCEMENT = Date.UTC(2026, 11, 17);
// Cadeau de Noël (src/promo.js) : impression gratuite pour tous les conseillers jusqu'au 6 janvier 2027 inclus.
// Pendant la promotion, le droit « noel » passe avant l'IEPP et l'essai ; après, les contrôles d'origine s'appliquent.
const NOEL = Date.now() < Date.UTC(2027, 0, 7);
let n = 0;
// CAPTURES=/un/dossier : enregistre les écrans (vérification à l'œil)
const capture = async (p, nom) => process.env.CAPTURES ? (await p.waitForTimeout(1200), p.screenshot({ path: `${process.env.CAPTURES}/${nom}.png`, fullPage: true })) : null;
function classe(niveau, nom, effectif) {
  const eleves = Array.from({ length: effectif }, (_, i) => ({ id: `e${nom.replace(/\W/g, "")}${i}`, nom: `ÉLÈVE SECRET ${nom} ${i}`, sexe: i % 2 ? "F" : "G" }));
  return { creeLe: Date.now(), niveau, classe: nom, annee, ecole: "EPP", eleves, tests: {}, notes: {} };
}

(async () => {
  const nav = await chromium.launch();
  try {
    remiseAZero();
    sql("DELETE FROM iepp_membres"); sql("DELETE FROM iepp_secteurs"); sql("DELETE FROM iepps");
    sql("DELETE FROM rattachements"); sql("DELETE FROM secteurs"); sql("DELETE FROM membres"); sql("DELETE FROM ecoles"); sql("DELETE FROM impressions");
    const ids = "'dev:2', 'dev:3', 'dev:4', 'dev:5', 'dev:6', 'dev:7', 'dev:8'";
    sql(`DELETE FROM sessions WHERE user_id IN (${ids})`); sql(`DELETE FROM classes WHERE user_id IN (${ids})`); sql(`DELETE FROM users WHERE id IN (${ids})`);
    const I = await session(2), M = await session(3), C = await session(4), DA = await session(5), DB_ = await session(6), T1 = await session(7), T2 = await session(8);
    sansLimite();
    const inscrire = (qui, nom, wa, profil) => appel(qui, "/api/me/inscription", "POST", { nom, whatsapp: wa, drena: "Divo", iepp: "Divo 3", secteur: "Boudoukou", cgu: true, typeEcole: "public", profil });
    await inscrire(I, "YAO Koffi", "0702020202", "inspection");
    await inscrire(M, "DIARRA Fanta", "0703030303", "inspection");
    await inscrire(C, "BAMBA Issa", "0704040404", "conseiller");
    await inscrire(DA, "KONAN Paul", "0705050505", "directeur");
    await inscrire(DB_, "KOUADIO Marie", "0706060606", "directeur");
    await inscrire(T1, "TRAORÉ Awa", "0707070707", "enseignant");
    await inscrire(T2, "KONE Ali", "0708080808", "enseignant");
    sql(`UPDATE users SET essai_fin = ${Date.now() + 10 * J}, abonne_jusqua = NULL, conseiller_jusqua = NULL WHERE id IN (${ids})`);

    // Deux écoles vérifiées, un secteur reconnu ; 3 classes dont 1 couverte (T1 a l'année scolaire)
    const ecole = (qui, nom) => appel(qui, "/api/ecole", "POST", { nom, drena: "Divo", iepp: "Divo 3", secteur: "Boudoukou" });
    const codeA = (await ecole(DA, "EPP Les Flamboyants")).j.ecole.code;
    await ecole(DB_, "EPP Les Cocotiers");
    sql(`UPDATE ecoles SET verif_admin = 'oui'`);
    await appel(T1, "/api/ecole/rejoindre", "POST", { code: codeA }); await appel(T2, "/api/ecole/rejoindre", "POST", { code: codeA });
    for (const m of (await appel(DA, "/api/ecole")).j.ecole.demandes) await appel(DA, `/api/ecole/membres/${m.id}/accepter`, "POST");
    const envoyer = (qui, d) => appel(qui, `/api/classes/ipTest${Date.now().toString(36)}${n++}`, "PUT", { data: d, updatedAt: Date.now() });
    await envoyer(T1, classe("CP1", "CP1 A", 6)); await envoyer(T2, classe("CE1", "CE1 B", 4)); await envoyer(DB_, classe("CM2", "CM2", 5));
    sql(`UPDATE users SET abonne_jusqua = ${Date.now() + 100 * J} WHERE id = 'dev:7'`);
    const codeS = (await appel(C, "/api/secteur", "POST", { nom: "Boudoukou", drena: "Divo", iepp: "Divo 3" })).j.secteur.code;
    for (const D of [DA, DB_]) await appel(D, "/api/ecole/secteur", "POST", { code: codeS });
    for (const d of (await appel(C, "/api/secteur")).j.secteur.demandes) await appel(C, `/api/secteur/ecoles/${d.id}/accepter`, "POST");
    ok((await appel(C, "/api/secteur")).j.secteur.etat.reconnu, "préparation : secteur reconnu (2 écoles vérifiées)");

    section("Créer l'inspection");
    ok((await appel(C, "/api/iepp")).s === 403 && (await appel(DA, "/api/iepp")).s === 403 && (await appel(T1, "/api/iepp")).s === 403, "réservé au profil inspection");
    let r = await appel(I, "/api/iepp");
    ok(r.s === 200 && r.j.iepp === null && r.j.adhesion === null && r.j.roles.some((x) => x.k === "intendance") && r.j.roles.some((x) => x.k === "cpi"), "pas encore d'inspection ; liste des fonctions (CPI, intendance…)");
    r = await appel(I, "/api/iepp", "POST", { nom: "<b>", drena: "" });
    ok(r.s === 400 && r.j.erreurs.nom && r.j.erreurs.drena, "champs vérifiés par le serveur");
    r = await appel(I, "/api/iepp", "POST", { nom: " Divo 3 ", drena: "Divo" });
    const code = r.j.iepp && r.j.iepp.code;
    ok(r.s === 200 && r.j.inspecteur && /^IP-[A-HJKMNP-Z2-9]{6}$/.test(code) && r.j.iepp.nom === "Divo 3", `inspection créée, code ${code}`);
    ok(r.j.iepp.ouverte === "essai", "ouverte pendant l'essai de l'inspecteur");
    ok((await appel(I, "/api/iepp", "POST", { nom: "Autre", drena: "Divo" })).s === 409, "une seule inspection par inspecteur");

    section("L'équipe rejoint avec sa fonction");
    ok((await appel(M, `/api/iepp/apercu/IP-AAAAAA`)).s === 404, "code inconnu : refusé");
    r = await appel(M, `/api/iepp/apercu/${encodeURIComponent(code.toLowerCase().replace("-", " "))}`);
    ok(r.s === 200 && r.j.iepp.nom === "Divo 3" && r.j.iepp.inspecteur === "YAO Koffi" && !/ip_|dev:|whatsapp|IP-/.test(r.t), "aperçu : inspection et inspecteur seulement");
    ok((await appel(M, "/api/iepp/rejoindre", "POST", { code, role: "pirate" })).s === 400, "fonction inconnue : refusée");
    r = await appel(M, "/api/iepp/rejoindre", "POST", { code, role: "intendance" });
    ok(r.s === 200 && r.j.adhesion.statut === "en_attente" && r.j.adhesion.roleNom && r.j.iepp === null, "demande en attente, aucun chiffre");
    ok((await appel(M, "/api/iepp/tableau")).s === 403, "membre en attente : tableau fermé");
    ok((await appel(M, "/api/iepp/formule")).s === 403 && (await appel(M, "/api/iepp/code", "POST")).s === 403, "seul l'inspecteur gère la formule et le code");
    let v = (await appel(I, "/api/iepp")).j.iepp;
    ok(v.demandes.length === 1 && v.demandes[0].nom === "DIARRA Fanta" && /^im_[a-f0-9]{20}$/.test(v.demandes[0].id), "l'inspecteur voit la demande");
    ok(!/dev:|whatsapp|070/.test(JSON.stringify(v)), "ni compte ni numéro chez l'inspecteur");
    v = (await appel(I, `/api/iepp/membres/${v.demandes[0].id}/accepter`, "POST")).j.iepp;
    ok(v.membres.length === 1 && v.membres[0].role === "intendance", "membre accepté avec sa fonction");

    section("Rattacher le secteur");
    ok((await appel(C, "/api/secteur/iepp", "POST", { code: "IP-AAAAAA" })).s === 404, "code inconnu : refusé");
    r = await appel(C, `/api/secteur/iepp/apercu/${code}`);
    ok(r.s === 200 && r.j.iepp.inspecteur === "YAO Koffi", "aperçu côté conseiller");
    r = await appel(C, "/api/secteur/iepp", "POST", { code });
    ok(r.s === 200 && r.j.secteur.inspection.statut === "en_attente", "demande du secteur en attente");
    v = (await appel(I, "/api/iepp")).j.iepp;
    const is = v.demandesSecteurs[0] && v.demandesSecteurs[0].id;
    ok(/^is_[a-f0-9]{20}$/.test(is) && v.demandesSecteurs[0].conseiller === "BAMBA Issa", "l'inspecteur voit la demande du secteur");
    v = (await appel(I, `/api/iepp/secteurs/${is}/accepter`, "POST")).j.iepp;
    ok(v.secteurs.length === 1 && (await appel(C, "/api/secteur")).j.secteur.inspection.statut === "accepte", "secteur accepté ; le conseiller le voit");
    ok((await appel(C, "/api/secteur")).j.secteur.iepp === "Divo 3", "le nom de l'inspection saisi par le conseiller reste intact");

    section("Tableau de la circonscription : chiffres sans élèves");
    r = await appel(I, "/api/iepp/tableau");
    const t = r.j && r.j.total;
    ok(r.s === 200 && t.secteurs === 1 && t.ecoles === 2 && t.classes === 3 && t.couvertes === 1 && t.effectif.T === 15, "totaux : 1 secteur, 2 écoles, 3 classes, 1 couverte, 15 élèves");
    ok(t.niveaux.CP1.T === 6 && t.niveaux.CE1.T === 4 && t.niveaux.CM2.T === 5, "effectifs par niveau");
    ok(!/ÉLÈVE|"eleves"|dev:|whatsapp/.test(r.t), "aucun nom d'élève, aucun compte, aucun numéro");
    const rm = await appel(M, "/api/iepp/tableau");
    ok(rm.s === 200 && rm.j.total.classes === 3, "le membre accepté voit le même tableau");
    r = await appel(I, `/api/iepp/secteurs/${is}/synthese`);
    const rsA = r.j.ecoles.find((x) => x.nom === "EPP Les Flamboyants").id;
    ok(r.s === 200 && r.j.ecoles.length === 2 && r.j.total.classes === 3 && !/ÉLÈVE/.test(r.t), "synthèse du secteur : 2 écoles");
    r = await appel(M, `/api/iepp/ecoles/${rsA}/tableau`);
    ok(r.s === 200 && r.j.classes.length === 2 && !/ÉLÈVE|"eleves"/.test(r.t), "tableau d'une école, sans élève");
    ok((await appel(I, `/api/iepp/ecoles/rs_${"0".repeat(20)}/tableau`)).s === 404, "école hors de l'inspection : introuvable");

    section("Formule IEPP : prix réduit selon les classes couvertes");
    r = await appel(I, "/api/iepp/formule");
    const mois = r.j.offres.find((o) => o.id === "iepp_mois"), an = r.j.offres.find((o) => o.id === "iepp_an");
    ok(r.s === 200 && Math.abs(r.j.couverture.taux - 1 / 3) < 1e-9 && mois.prixBase === 15000 && mois.prix === 10000 && an.prix === 100000,
      "1 classe sur 3 couverte (≥ 30 %) : 15 000 → 10 000 F, 150 000 → 100 000 F");
    sql(`UPDATE users SET abonne_jusqua = ${Date.now() + 100 * J} WHERE id IN ('dev:8', 'dev:7')`);
    r = await appel(I, "/api/iepp/formule");
    ok(r.j.offres.find((o) => o.id === "iepp_mois").prix === 5000, "2 classes sur 3 (≥ 60 %) : 5 000 F");
    sql(`UPDATE users SET abonne_jusqua = NULL WHERE id = 'dev:8'`);
    ok((await appel(I, "/api/iepp/formule", "POST", { offre: "pirate" })).s === 400, "formule inconnue : refusée");

    section("Ouverture : essai de l'inspecteur, puis formule IEPP");
    let me = (await appel(M, "/api/me")).j.acces;
    ok(me.ieppImprime === "essai", "pendant l'essai : l'équipe imprime");
    ok((await appel(M, "/api/impressions", "POST", { type: "ecole", fiche: `${rsA}:ecole:1` })).j.peutImprimer === true, "impression d'une fiche d'école acceptée");
    sql(`UPDATE users SET essai_fin = ${Date.now() - J} WHERE id = 'dev:2'`);
    r = await appel(M, "/api/iepp/tableau");
    ok(r.s === 403 && r.j.formule, "essai terminé : tableau fermé, message vers la formule");
    ok(!(await appel(M, "/api/me")).j.acces.ieppImprime && (await appel(M, "/api/impressions", "POST", { type: "ecole", fiche: `${rsA}:ecole:1` })).j.peutImprimer === false, "essai terminé : impression refusée");
    sql(`UPDATE iepps SET acces_jusqua = ${Date.now() + 30 * J}`);
    me = (await appel(I, "/api/me")).j.acces;
    ok(me.ieppImprime === "iepp" && me.ieppJusqua > Date.now() && (await appel(M, "/api/iepp/tableau")).s === 200, "formule IEPP en cours : tout est ouvert");

    section("Droits d'impression du conseiller");
    sql(`UPDATE users SET cgu_at = ${LANCEMENT + J} WHERE id = 'dev:4'`); // inscrit après le lancement des formules
    let f = (await appel(C, "/api/secteur/formule")).j;
    ok(f.droit === (NOEL ? "noel" : "iepp") && f.offres.map((o) => o.prix).join(",") === "1000,10000",
      NOEL ? "cadeau de Noël : droit « noel », même dans une IEPP qui a payé ; offres 1 000 F et 10 000 F" : "secteur dans une IEPP qui a payé : droit « iepp » ; offres 1 000 F et 10 000 F");
    if (NOEL) {
      ok(f.noel && f.noel.finTexte === "6 janvier", "la page de formule annonce la gratuité jusqu'au 6 janvier");
      const t0 = Date.now(), c = await appel(C, "/api/secteur/formule", "POST", { offre: "conseiller_mois" });
      ok(c.s === 409 && c.j.noel && /gratuite jusqu'au 6 janvier/.test(c.j.error) && sql(`SELECT COUNT(*) AS n FROM commandes WHERE user_id = 'dev:4' AND cree_le >= ${t0}`)[0].n === 0, "pendant le cadeau de Noël : aucun paiement possible, rien n'est créé");
    }
    sql(`UPDATE iepps SET acces_jusqua = NULL`);
    f = (await appel(C, "/api/secteur/formule")).j;
    ok(f.droit === (NOEL ? "noel" : "essai") && f.gratuitJusqua === null, "conseiller inscrit après le lancement : " + (NOEL ? "cadeau de Noël" : "son essai"));
    sql(`UPDATE users SET essai_fin = ${Date.now() - J} WHERE id = 'dev:4'`);
    const attendu = NOEL ? "noel" : null;
    ok((await appel(C, "/api/secteur/formule")).j.droit === attendu && (await appel(C, "/api/me")).j.acces.conseillerImprime === attendu,
      NOEL ? "essai terminé : le cadeau de Noël garde l'impression ouverte" : "essai terminé : impression fermée");
    ok((await appel(C, "/api/impressions", "POST", { type: "ecole", fiche: `${rsA}:ecole:1` })).j.peutImprimer === NOEL
      && (await appel(C, "/api/impressions", "POST", { type: "visite", fiche: "x" })).j.peutImprimer === NOEL,
      NOEL ? "fiche d'école et bulletin de visite acceptés (noté « noel »)" : "fiche d'école et bulletin de visite refusés par le serveur");
    if (NOEL) ok(sql("SELECT pendant FROM impressions WHERE user_id = 'dev:4' ORDER BY rowid DESC LIMIT 1")[0].pendant === "noel", "statistique : impression notée « noel »");
    if (NOEL) {
      const pn = await page(nav, "telephone", C);
      await pn.goto(B + "/app/#/secteur/formule"); await pn.waitForSelector("text=Rien à payer"); await capture(pn, "secteur-formule-noel");
      ok(await pn.isVisible("text=impression gratuite jusqu’au 6 janvier") && !(await pn.$("[data-offre]")) && await largeur(pn) <= 360 && !pn.erreurs.length,
        "écran : cadeau de Noël annoncé, prix d'après le 6 janvier sans bouton de paiement" + (pn.erreurs.length ? " : " + pn.erreurs.join(" | ") : ""));
      await pn.context().close();
    }
    sql(`UPDATE users SET conseiller_jusqua = ${Date.now() + 30 * J} WHERE id = 'dev:4'`);
    me = (await appel(C, "/api/me")).j.acces;
    ok(me.conseillerImprime === "espace-conseiller" && me.conseillerJusqua > Date.now(), "espace conseiller payé : impression ouverte");
    sql(`UPDATE users SET conseiller_jusqua = NULL, cgu_at = ${LANCEMENT - 30 * J} WHERE id = 'dev:4'`);
    f = (await appel(C, "/api/secteur/formule")).j;
    ok(f.droit === "conseiller-gratuit" && new Date(f.gratuitJusqua).getUTCFullYear() === 2027 && [7, 8].includes(new Date(f.gratuitJusqua).getUTCMonth()),
      "inscrit avant le lancement : gratuit jusqu'à la fin de l'année scolaire 2026-2027");
    ok((await appel(C, "/api/impressions", "POST", { type: "visite", fiche: "x" })).j.peutImprimer === true, "conseiller gratuit : impression acceptée");
    ok(f.secteur && f.secteur.reconnu === true && f.secteur.ecoles === 2 && f.secteur.seuil === 2, "page Impression : secteur reconnu (2 écoles vérifiées sur 2)");
    sql(`UPDATE ecoles SET verif_admin = 'non' WHERE directeur_id = 'dev:6'`);
    f = (await appel(C, "/api/secteur/formule")).j;
    ok(f.secteur.reconnu === false && f.secteur.ecoles === 1 && (await appel(C, "/api/me")).j.acces.conseillerReconnu === false
      && (await appel(C, "/api/impressions", "POST", { type: "visite", fiche: "x" })).j.peutImprimer === true
      && (await appel(C, "/api/impressions", "POST", { type: "ecole", fiche: `${rsA}:ecole:1` })).j.peutImprimer === false,
      "secteur pas encore reconnu (1 sur 2) : bulletins de visite ouverts, fiches des écoles fermées");
    {
      const pe = await page(nav, "telephone", C);
      await pe.goto(B + "/app/#/secteur/formule"); await pe.waitForSelector("#etatImpression"); await capture(pe, "secteur-formule-1sur2");
      const t = await pe.textContent("#etatImpression");
      ok(/Bulletins de visite et d’inspection\s*Ouverts/.test(t) && /1 sur 2/.test(t) && /2 enseignants/.test(t) && await largeur(pe) <= 360 && !pe.erreurs.length,
        "écran : « Ce que vous pouvez imprimer » (bulletins ouverts, fiches des écoles : 1 sur 2)" + (pe.erreurs.length ? " : " + pe.erreurs.join(" | ") : ""));
      await pe.goto(B + "/app/#/"); await pe.waitForSelector("#carteImpressionAccueil");
      ok(await pe.isVisible("#carteImpressionAccueil") && await pe.isVisible("#carteVisitesAccueil"), "accueil du conseiller : cartes « Bulletins de visite » et « Impression »");
      await pe.context().close();
    }
    sql(`UPDATE ecoles SET verif_admin = 'oui' WHERE directeur_id = 'dev:6'`);

    section("Écrans (téléphone)");
    sql(`UPDATE users SET essai_fin = ${Date.now() + 10 * J} WHERE id = 'dev:2'`);
    let p = await page(nav, "telephone", I);
    await p.goto(B + "/app/#/iepp"); await p.waitForSelector("text=" + code); await capture(p, "iepp-inspecteur");
    ok(await p.isVisible("text=BAMBA Issa") && await p.isVisible("text=DIARRA Fanta"), "inspecteur : code, secteur et membre affichés");
    ok(await largeur(p) <= 360 && !p.erreurs.length, "Mon inspection : pas de débordement, aucune erreur" + (p.erreurs.length ? " : " + p.erreurs.join(" | ") : ""));
    await p.goto(B + "/app/#/iepp/tableau"); await p.waitForSelector("text=Boudoukou"); await capture(p, "iepp-tableau");
    ok(await largeur(p) <= 360 && !p.erreurs.length, "tableau de la circonscription : pas de débordement" + (p.erreurs.length ? " : " + p.erreurs.join(" | ") : ""));
    await p.goto(B + "/app/#/iepp/formule"); await p.waitForSelector("text=10 000"); await capture(p, "iepp-formule");
    ok(await largeur(p) <= 360 && !p.erreurs.length, "formule IEPP : prix réduit affiché" + (p.erreurs.length ? " : " + p.erreurs.join(" | ") : ""));
    await p.context().close();
    p = await page(nav, "telephone", M);
    await p.goto(B + "/app/#/iepp"); await p.waitForSelector("text=Divo 3"); await capture(p, "iepp-membre");
    ok(!(await p.isVisible("text=" + code)) && !p.erreurs.length, "membre : pas de code ni de gestion" + (p.erreurs.length ? " : " + p.erreurs.join(" | ") : ""));
    await p.context().close();
    p = await page(nav, "telephone", C);
    await p.goto(B + "/app/#/secteur"); await p.waitForSelector("text=YAO Koffi"); await capture(p, "secteur-conseiller");
    ok(await largeur(p) <= 360 && !p.erreurs.length, "conseiller : son inspection affichée dans Mon secteur" + (p.erreurs.length ? " : " + p.erreurs.join(" | ") : ""));
    await p.goto(B + "/app/#/secteur/formule"); await p.waitForSelector("text=31"); await capture(p, "secteur-formule");
    ok(await largeur(p) <= 360 && !p.erreurs.length, "formule conseiller : gratuité affichée" + (p.erreurs.length ? " : " + p.erreurs.join(" | ") : ""));
    await p.context().close();

    section("Changement de profil, départ, fermeture, suppression");
    r = await appel(I, "/api/me/profil", "POST", { profil: "enseignant" });
    ok(r.s === 409 || r.s === 400, "l'inspecteur ne change pas de profil tant que l'inspection a des membres");
    ok((await appel(M, "/api/iepp/quitter", "POST")).j.adhesion === null, "le membre quitte l'inspection");
    r = await appel(C, "/api/secteur/iepp/quitter", "POST");
    ok(r.s === 200 && r.j.secteur.inspection === null, "le conseiller retire son secteur");
    ok((await appel(I, "/api/iepp", "DELETE", { confirmation: "non" })).s === 400, "fermeture : il faut taper FERMER");
    r = await appel(I, "/api/iepp", "DELETE", { confirmation: "fermer" });
    ok(r.s === 200 && r.j.iepp === null && sql("SELECT COUNT(*) AS n FROM iepps")[0].n === 0, "inspection fermée");
    await appel(I, "/api/iepp", "POST", { nom: "Divo 3", drena: "Divo" });
    await appel(M, "/api/iepp/rejoindre", "POST", { code: (await appel(I, "/api/iepp")).j.iepp.code, role: "cpi" });
    r = await appel(I, "/api/me", "DELETE", { confirmation: "SUPPRIMER" });
    ok(r.s === 200 && sql("SELECT COUNT(*) AS n FROM iepps")[0].n === 0 && sql("SELECT COUNT(*) AS n FROM iepp_membres")[0].n === 0, "compte de l'inspecteur supprimé : inspection et demandes effacées");
    // dev:2 sert aussi au test 01 : on efface l'empreinte « essai déjà utilisé » laissée par la suppression
    sql(`DELETE FROM essais_utilises WHERE empreinte = '${require("crypto").createHash("sha256").update("essai:dev:2").digest("hex")}'`);
  } catch (e) {
    ok(false, "erreur inattendue : " + (e && e.stack || e));
  } finally {
    await nav.close();
    fin();
  }
})();
