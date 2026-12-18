// Version 3, étape 5 : le conseiller pédagogique. Secteur et code, rattachement des écoles par leur directeur,
// accord du conseiller, secteur « reconnu » à 2 écoles vérifiées, tableau de bord d'une école (mêmes chiffres que le directeur,
// rien sur les élèves), écoles non vérifiées fermées, départ d'une école, changement de profil, impression, export,
// suppression du compte, écrans (téléphone).
// Comptes : dev:6 conseiller ; dev:3 directeur de l'école A (dev:4 et dev:5 enseignants) ; dev:7 directeur de l'école B
// (vérifiée à la main) ; dev:8 directeur de l'école C (non vérifiée) ; dev:2 enseignant. Ne dépend d'aucun autre test.
const { chromium } = require("playwright");
const { B, sql, suite, session, appel, remiseAZero, sansLimite, page, largeur } = require("./outils");
const { ok, section, fin } = suite("13-conseiller");

const annee = (() => { const d = new Date(), y = d.getUTCMonth() >= 7 ? d.getUTCFullYear() : d.getUTCFullYear() - 1; return `${y}-${y + 1}`; })();
let n = 0;
// Une petite classe : 6 élèves, une évaluation
function classe(niveau, nom) {
  const eleves = Array.from({ length: 6 }, (_, i) => ({ id: `e${nom.replace(/\W/g, "")}${i}`, nom: `ÉLÈVE SECRET ${nom} ${i}`, sexe: i % 2 ? "F" : "G" }));
  const matieres = niveau === "CP1" ? ["graphisme", "dessin", "edhc", "maths", "poes_chant"] : niveau.startsWith("CE") ? ["exp_texte", "eveil_milieu", "dictee", "maths", "lecture", "poes_chant"] : ["exp_texte", "eveil_milieu", "dictee", "maths"];
  const m = Object.fromEntries(matieres.map((x) => [x, {}]));
  eleves.forEach((e, i) => matieres.forEach((x) => { m[x][e.id] = 2 + (i % 4); }));
  return { creeLe: Date.now(), niveau, classe: nom, annee, ecole: "EPP", eleves, tests: {}, notes: { compositions: { 1: { m, absents: [] } } } };
}

(async () => {
  const nav = await chromium.launch();
  try {
    remiseAZero();
    sql("DELETE FROM rattachements"); sql("DELETE FROM secteurs"); sql("DELETE FROM membres"); sql("DELETE FROM ecoles");
    const ids = "'dev:3', 'dev:4', 'dev:5', 'dev:6', 'dev:7', 'dev:8'";
    sql(`DELETE FROM sessions WHERE user_id IN (${ids})`); sql(`DELETE FROM classes WHERE user_id IN (${ids})`); sql(`DELETE FROM users WHERE id IN (${ids})`);
    const T0 = await session(2), DA = await session(3), T1 = await session(4), T2 = await session(5), C = await session(6), DB_ = await session(7), DC = await session(8);
    sansLimite();
    const inscrire = (qui, nom, wa, profil) => appel(qui, "/api/me/inscription", "POST", { nom, whatsapp: wa, drena: "Divo", iepp: "Divo 3", secteur: "Boudoukou", cgu: true, typeEcole: "public", profil });
    await inscrire(DA, "KONAN Paul", "0701010101", "directeur");
    await inscrire(T1, "KOUADIO Marie", "0702020202", "enseignant");
    await inscrire(T2, "TRAORÉ Awa", "0703030303", "enseignant");
    await inscrire(C, "BAMBA Issa", "0706060606", "conseiller");
    await inscrire(DB_, "KOFFI Jean", "0707070707", "directeur");
    await inscrire(DC, "DIARRA Fanta", "0708080808", "directeur");
    sql(`UPDATE users SET cgu_at = ${Date.UTC(2026, 10, 1)} WHERE id = 'dev:6'`); // conseiller inscrit avant les formules : impression gratuite
    const ecole = (qui, nom) => appel(qui, "/api/ecole", "POST", { nom, drena: "Divo", iepp: "Divo 3", secteur: "Boudoukou" });
    const codeA = (await ecole(DA, "EPP Les Flamboyants")).j.ecole.code;
    await ecole(DB_, "EPP Les Cocotiers"); await ecole(DC, "EPP Le Plateau");
    sql(`UPDATE ecoles SET verif_admin = 'oui' WHERE directeur_id = 'dev:7'`); // école B : vérifiée par l'équipe
    for (const T of [T1, T2]) await appel(T, "/api/ecole/rejoindre", "POST", { code: codeA });
    for (const m of (await appel(DA, "/api/ecole")).j.ecole.demandes) await appel(DA, `/api/ecole/membres/${m.id}/accepter`, "POST");
    const envoyer = (qui, d) => appel(qui, `/api/classes/c${Date.now().toString(36)}${n++}xx`, "PUT", { data: d, updatedAt: Date.now() });
    await envoyer(T1, classe("CP1", "CP1 A")); await envoyer(T2, classe("CE1", "CE1 B")); await envoyer(DB_, classe("CM1", "CM1"));

    section("Secteur du conseiller");
    ok((await appel(T0, "/api/secteur")).s === 403 && (await appel(DA, "/api/secteur")).s === 403, "un enseignant ou un directeur n'a pas d'espace conseiller");
    let r = await appel(C, "/api/secteur");
    ok(r.s === 200 && r.j.secteur === null, "conseiller : pas encore de secteur");
    r = await appel(C, "/api/secteur", "POST", { nom: "<b>", drena: "", iepp: "Divo 3" });
    ok(r.s === 400 && r.j.erreurs.nom && r.j.erreurs.drena && !r.j.erreurs.iepp, "champs invalides refusés, avec un message par champ");
    r = await appel(C, "/api/secteur", "POST", { nom: " Boudoukou ", drena: "Divo", iepp: "Divo 3" });
    const code = r.j.secteur && r.j.secteur.code;
    ok(r.s === 200 && /^SC-[A-HJKMNP-Z2-9]{6}$/.test(code) && r.j.secteur.nom === "Boudoukou", `secteur créé, code ${code}`);
    ok((await appel(C, "/api/secteur", "POST", { nom: "Autre", drena: "Divo", iepp: "Divo 3" })).s === 409, "un seul secteur par conseiller");
    ok(!r.j.secteur.etat.reconnu && r.j.secteur.etat.seuil === 2, "secteur pas encore reconnu (2 écoles vérifiées)");

    section("Rattachement d'une école par son directeur");
    ok((await appel(DA, "/api/ecole/secteur/apercu/SC-AAAAAA")).s === 404, "code inconnu : refusé");
    r = await appel(DA, `/api/ecole/secteur/apercu/${encodeURIComponent(code.toLowerCase().replace("-", " "))}`);
    ok(r.s === 200 && r.j.secteur.nom === "Boudoukou" && r.j.secteur.conseiller === "BAMBA Issa" && !/se_|dev:|whatsapp|SC-/.test(r.t), "aperçu : secteur et conseiller, rien d'autre (code tapé en minuscules avec espace)");
    ok((await appel(T1, "/api/ecole/secteur", "POST", { code })).s === 403, "un enseignant ne rattache pas d'école");
    r = await appel(DA, "/api/ecole/secteur", "POST", { code });
    ok(r.s === 200 && r.j.ecole.rattachement.statut === "en_attente", "demande envoyée : en attente");
    let s = (await appel(C, "/api/secteur")).j.secteur;
    const rsA = s.demandes[0] && s.demandes[0].id;
    ok(s.demandes.length === 1 && /^rs_[a-f0-9]{20}$/.test(rsA) && s.demandes[0].nom === "EPP Les Flamboyants" && s.demandes[0].verifiee, "le conseiller voit la demande (école vérifiée)");
    ok(!/ec_|dev:|whatsapp|EC-/.test(JSON.stringify(s)), "ni identifiant d'école, ni compte, ni numéro, ni code d'école chez le conseiller");
    ok((await appel(C, `/api/secteur/ecoles/${rsA}/tableau`)).s === 404, "demande pas encore acceptée : aucun chiffre");
    s = (await appel(C, `/api/secteur/ecoles/${rsA}/accepter`, "POST")).j.secteur;
    ok(s.ecoles.length === 1 && !s.etat.reconnu && s.etat.ecoles === 1, "école acceptée ; secteur toujours pas reconnu (1 sur 2)");
    ok((await appel(C, `/api/secteur/ecoles/${rsA}/tableau`)).s === 403 && (await appel(C, "/api/secteur/synthese")).s === 403, "secteur pas reconnu : tableau et synthèse fermés");
    ok((await appel(DA, "/api/ecole/secteur", "POST", { code })).s === 409, "école déjà dans un secteur : refus");

    section("Secteur reconnu à 2 écoles vérifiées");
    await appel(DC, "/api/ecole/secteur", "POST", { code });
    s = (await appel(C, "/api/secteur")).j.secteur;
    const rsC = s.demandes.find((x) => x.nom === "EPP Le Plateau").id;
    s = (await appel(C, `/api/secteur/ecoles/${rsC}/accepter`, "POST")).j.secteur;
    ok(!s.etat.reconnu && s.etat.ecoles === 1, "une école non vérifiée ne compte pas");
    await appel(DB_, "/api/ecole/secteur", "POST", { code });
    s = (await appel(C, "/api/secteur")).j.secteur;
    const rsB = s.demandes.find((x) => x.nom === "EPP Les Cocotiers").id;
    ok((await appel(C, `/api/secteur/ecoles/${rsB}/refuser`, "POST")).s === 200 && (await appel(DB_, "/api/ecole")).j.ecole.rattachement === null, "demande refusée : le directeur n'est plus en attente");
    await appel(DB_, "/api/ecole/secteur", "POST", { code });
    s = (await appel(C, `/api/secteur/ecoles/${(await appel(C, "/api/secteur")).j.secteur.demandes[0].id}/accepter`, "POST")).j.secteur;
    ok(s.etat.reconnu && s.etat.ecoles === 2 && s.ecoles.length === 3, "2 écoles vérifiées : secteur reconnu (3 écoles en tout)");
    const rsB2 = s.ecoles.find((x) => x.nom === "EPP Les Cocotiers").id;
    ok((await appel(DA, "/api/ecole")).j.ecole.rattachement.statut === "accepte", "le directeur voit que son école est dans le secteur");

    section("Chiffres d'une école : les mêmes que le directeur, rien sur les élèves");
    r = await appel(C, `/api/secteur/ecoles/${rsA}/tableau`);
    const d = await appel(DA, "/api/ecole/tableau");
    const sansId = (t) => JSON.stringify({ ...t, etablissement: { ...t.etablissement, id: null } });
    ok(r.s === 200 && sansId(r.j) === sansId(d.j), "tableau de l'école A identique à celui du directeur");
    ok(r.j.etablissement.id === rsA && !/ec_|dev:|whatsapp/.test(r.t), "identifiant de rattachement seulement, aucun identifiant de compte ni numéro");
    ok(!/ÉLÈVE|"eleves"|"notes"/.test(r.t), "aucun nom ni note d'élève");
    ok(r.j.classes.map((c) => c.classe).join(",") === "CP1 A,CE1 B", "classes des enseignants de l'école A");
    ok((await appel(C, `/api/secteur/ecoles/${rsC}/tableau`)).s === 403, "école non vérifiée : chiffres fermés");
    ok((await appel(C, `/api/secteur/ecoles/rs_${"0".repeat(20)}/tableau`)).s === 404 && (await appel(C, "/api/secteur/ecoles/ec_x/tableau")).s === 404, "école hors du secteur : introuvable");
    ok((await appel(DA, `/api/secteur/ecoles/${rsA}/tableau`)).s === 403, "un directeur ne passe pas par l'espace conseiller");
    r = await appel(C, "/api/secteur/synthese");
    const yA = r.j.ecoles.find((x) => x.id === rsA), yC = r.j.ecoles.find((x) => x.id === rsC), yB = r.j.ecoles.find((x) => x.id === rsB2);
    ok(r.s === 200 && yA.classes === 2 && yA.effectif.T === 12 && yA.derniere.k === 1 && yB.classes === 1 && yC.verifiee === false && yC.classes === undefined,
      "synthèse : classes, élèves, dernière évaluation par école ; rien pour l'école non vérifiée");

    section("Impression des fiches de l'école");
    ok((await appel(C, "/api/me")).j.acces.conseillerReconnu === true, "le serveur dit au téléphone : conseiller reconnu");
    r = await appel(C, "/api/impressions", "POST", { type: "ecole", fiche: `${rsA}:ecole:1` });
    ok(r.j.peutImprimer === true, "conseiller reconnu : fiche de l'école imprimable, gratuitement");
    ok((await appel(C, "/api/fiches/debloquer", "POST", { type: "ecole", fiche: `${rsA}:ecole:1` })).j.resultat === "illimite", "pas de carnet à utiliser");

    section("Départs et changements");
    r = await appel(C, "/api/me/profil", "POST", { nom: "BAMBA Issa", whatsapp: "0706060606", profil: "enseignant" });
    ok(r.s === 409 && /secteur/.test(r.j.error), "changer de profil avec des écoles dans le secteur : refusé");
    await appel(DA, "/api/ecole/secteur/quitter", "POST");
    ok((await appel(C, `/api/secteur/ecoles/${rsA}/tableau`)).s === 404, "l'école A quitte le secteur : plus aucun chiffre");
    s = (await appel(C, "/api/secteur")).j.secteur;
    ok(!s.etat.reconnu && (await appel(C, "/api/impressions", "POST", { type: "ecole", fiche: `${rsB2}:ecole:1` })).j.peutImprimer === false, "secteur plus reconnu : impression fermée aussi");
    await appel(DA, "/api/ecole/secteur", "POST", { code });
    const rsA2 = (await appel(C, "/api/secteur")).j.secteur.demandes[0].id;
    await appel(C, `/api/secteur/ecoles/${rsA2}/accepter`, "POST");
    ok(rsA2 !== rsA && (await appel(C, `/api/secteur/ecoles/${rsA}/tableau`)).s === 404 && (await appel(C, `/api/secteur/ecoles/${rsA2}/tableau`)).s === 200, "nouvelle demande acceptée : nouvel identifiant, l'ancien ne marche plus");
    const ancienCode = code;
    const nouveau = (await appel(C, "/api/secteur/code", "POST")).j.secteur.code;
    ok(nouveau !== ancienCode && (await appel(DC, `/api/ecole/secteur/apercu/${ancienCode}`)).s === 404 && (await appel(C, "/api/secteur")).j.secteur.ecoles.length === 3, "nouveau code : l'ancien ne marche plus, les écoles restent");
    r = await appel(C, `/api/secteur/ecoles/${rsC}/retirer`, "POST");
    ok(r.s === 200 && r.j.secteur.ecoles.length === 2 && (await appel(DC, "/api/ecole")).j.ecole.rattachement === null, "le conseiller retire une école");
    await appel(DC, "/api/ecole/secteur", "POST", { code: nouveau });
    await appel(DC, "/api/ecole", "DELETE", { confirmation: "FERMER" });
    ok(sql("SELECT COUNT(*) AS n FROM rattachements r LEFT JOIN ecoles e ON e.id = r.ecole_id WHERE e.id IS NULL")[0].n === 0, "école fermée : sa demande de rattachement disparaît");
    r = await appel(C, "/api/me/export");
    ok(r.s === 200 && r.j.secteur_conseiller && r.j.secteur_conseiller.ecoles.length === 2 && r.j.profil === "conseiller", "« Mes données » du conseiller : son secteur et ses écoles");
    ok((await appel(DA, "/api/me/export")).j.secteur_de_l_ecole.statut === "accepte", "« Mes données » du directeur : le secteur de son école");

    section("Admin");
    const A = await session(1);
    r = await appel(A, "/api/admin/utilisateurs/dev:6");
    ok(r.s === 200 && r.j.utilisateur.secteur && r.j.utilisateur.secteur.code === nouveau && r.j.utilisateur.secteur.rattachees === 2, "fiche du conseiller : secteur, code, écoles");
    r = await appel(A, "/api/admin/ecoles?q=Flamboyants");
    ok(r.j.ecoles[0].secteurConseiller && r.j.ecoles[0].secteurConseiller.nom === "Boudoukou", "liste des écoles : secteur de chaque école");

    section("Écrans (téléphone)");
    const p = await page(nav, "telephone", C);
    await p.goto(B + "/app/#/"); await p.waitForSelector("#carteSecteurAccueil");
    await p.waitForFunction(() => /2 écoles/.test(document.querySelector("#carteSecteurTxt").textContent));
    ok(/Secteur Boudoukou/.test(await p.textContent("#carteSecteurTxt")), "accueil : carte « Mon secteur » avec le nombre d'écoles");
    await p.click("#carteSecteurAccueil"); await p.waitForSelector("#codeSecteur");
    ok((await p.textContent("#codeSecteur")).trim() === nouveau && /Secteur reconnu/.test(await p.textContent("#view")), "Mon secteur : code et secteur reconnu");
    await p.waitForSelector(".tb-tuiles");
    ok(/Écoles\s*2/.test(await p.textContent("#sectTuiles")) && /2 classes · 12 élèves/.test(await p.textContent(`[data-chiffres="${rsA2}"]`)), "tuiles du secteur et chiffres de chaque école");
    ok(await largeur(p) <= 360, "Mon secteur sans débordement");
    await p.click(`a[href="#/secteur/ecole/${rsA2}/tableau"]`); // les tuiles du secteur sont déjà là : on attend le titre du tableau
    await p.waitForFunction(() => /Tableau de bord/.test(document.querySelector(".page-head h1")?.textContent || "") && document.querySelector(".tb-tuiles"));
    ok(/EPP Les Flamboyants/.test(await p.textContent(".page-head")) && /Mon secteur/.test(await p.textContent(".back")), "tableau de l'école, retour vers Mon secteur");
    ok(await largeur(p) <= 360, "tableau sans débordement");
    await p.click(`a[href="#/secteur/ecole/${rsA2}/fiche/1"]`); await p.waitForSelector("#fiche");
    ok(!(await p.$(".filigrane")) && !(await p.$(".print-locked-msg")) && await p.isEnabled("#print"), "fiche « Résultats de l'école » imprimable, sans filigrane");
    await p.goto(B + "/app/#/secteur"); await p.waitForSelector("#codeSecteur");
    await p.goto(B + "/app/#/compte"); await p.waitForSelector("#monEcoleCorps a[href='#/secteur']");
    ok(true, "Mon compte : lien vers Mon secteur");
    ok(p.erreurs.length === 0, "aucune erreur JavaScript (conseiller)" + (p.erreurs.length ? " : " + p.erreurs.join(" | ") : ""));

    const pd = await page(nav, "telephone", DA);
    await appel(DA, "/api/ecole/secteur/quitter", "POST");
    await pd.goto(B + "/app/#/ecole"); await pd.waitForSelector("#formSecteur");
    await pd.fill("#formSecteur input", "sc-aaaaaa"); await pd.click("#formSecteur button");
    await pd.waitForSelector("#secteurErr:not([hidden])");
    ok(/Aucun secteur/.test(await pd.textContent("#secteurErr")), "directeur : code inconnu, message clair");
    await pd.fill("#formSecteur input", nouveau); await pd.click("#formSecteur button"); await pd.waitForSelector("#rejoindreSecteur");
    ok(/BAMBA Issa/.test(await pd.textContent("#apercuSecteur")) && /mêmes chiffres/.test(await pd.textContent("#apercuSecteur")), "aperçu : conseiller et ce qu'il verra");
    await pd.click("#rejoindreSecteur"); await pd.waitForSelector("#quitterSecteur");
    ok(/En attente/.test(await pd.textContent("#carteSecteur")), "demande envoyée, en attente");
    ok(await largeur(pd) <= 360 && pd.erreurs.length === 0, "Mon école sans débordement ni erreur JavaScript");

    section("Suppression du compte du conseiller");
    r = await appel(C, "/api/me", "DELETE", { confirmation: "SUPPRIMER" });
    ok(r.s === 200 && sql("SELECT COUNT(*) AS n FROM secteurs")[0].n === 0 && sql("SELECT COUNT(*) AS n FROM rattachements")[0].n === 0, "secteur et rattachements supprimés avec le compte");
    ok((await appel(DA, "/api/ecole")).j.ecole.rattachement === null, "l'école n'est plus dans aucun secteur");
  } catch (e) {
    ok(false, "erreur inattendue : " + (e.stack || e.message));
  } finally {
    await nav.close();
    fin();
  }
})();
