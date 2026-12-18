// Bulletins du conseiller (visite de classe, inspection pédagogique, développement de compétences) (MODELES_CONSEILLER.md) :
// réservés au conseiller, validation par le serveur, un bulletin n'est vu que par son auteur, pré-remplissage depuis le tableau
// de bord d'une école du secteur, grille d'observation, fiche A4 imprimée gratuitement, export et suppression du compte, écrans (téléphone).
// Comptes : dev:6 conseiller ; dev:3 et dev:7 directeurs (écoles vérifiées par l'équipe) ; dev:4 enseignant (classe CE1 B) ;
// dev:5 second conseiller. Ne dépend d'aucun autre test.
const { chromium } = require("playwright");
const { B, sql, suite, session, appel, remiseAZero, sansLimite, page, largeur } = require("./outils");
const { ok, section, fin } = suite("18-visites");

const annee = (() => { const d = new Date(), y = d.getUTCMonth() >= 7 ? d.getUTCFullYear() : d.getUTCFullYear() - 1; return `${y}-${y + 1}`; })();
const jourLocal = (t) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const aujourdhui = jourLocal(Date.now()), avant = jourLocal(Date.now() - 10 * 86400_000);

(async () => {
  const nav = await chromium.launch();
  try {
    remiseAZero();
    sql("DELETE FROM rattachements"); sql("DELETE FROM secteurs"); sql("DELETE FROM membres"); sql("DELETE FROM ecoles");
    const ids = "'dev:3', 'dev:4', 'dev:5', 'dev:6', 'dev:7'";
    sql(`DELETE FROM sessions WHERE user_id IN (${ids})`); sql(`DELETE FROM classes WHERE user_id IN (${ids})`); sql(`DELETE FROM users WHERE id IN (${ids})`);
    const T0 = await session(2), DA = await session(3), T1 = await session(4), C2 = await session(5), C = await session(6), DB_ = await session(7);
    sansLimite();
    sql("DELETE FROM visites");
    const inscrire = (qui, nom, wa, profil) => appel(qui, "/api/me/inscription", "POST", { nom, whatsapp: wa, drena: "Divo", iepp: "Divo 3", secteur: "Boudoukou", cgu: true, typeEcole: "public", profil });
    await inscrire(DA, "KONAN Paul", "0701010101", "directeur");
    await inscrire(T1, "KOUADIO Marie", "0702020202", "enseignant");
    await inscrire(C2, "YAO Koffi", "0705050505", "conseiller");
    await inscrire(C, "BAMBA Issa", "0706060606", "conseiller");
    await inscrire(DB_, "DIARRA Fanta", "0707070707", "directeur");
    // Conseillers inscrits avant le lancement des formules (17/12/2026) : impression gratuite jusqu'au 31/08/2027 (test 29 : après)
    sql(`UPDATE users SET cgu_at = ${Date.UTC(2026, 10, 1)} WHERE id IN ('dev:5', 'dev:6')`);
    const ecole = (qui, nom) => appel(qui, "/api/ecole", "POST", { nom, drena: "Divo", iepp: "Divo 3", secteur: "Boudoukou" });
    const codeA = (await ecole(DA, "EPP Les Flamboyants")).j.ecole.code;
    await ecole(DB_, "EPP Les Cocotiers");
    sql(`UPDATE ecoles SET verif_admin = 'oui'`);
    await appel(T1, "/api/ecole/rejoindre", "POST", { code: codeA });
    for (const m of (await appel(DA, "/api/ecole")).j.ecole.demandes) await appel(DA, `/api/ecole/membres/${m.id}/accepter`, "POST");
    const eleves = Array.from({ length: 7 }, (_, i) => ({ id: "e" + i, nom: "ÉLÈVE " + i, sexe: i < 4 ? "F" : "G" }));
    await appel(T1, "/api/classes/classeVisiteCE1B", "PUT", { data: { niveau: "CE1", classe: "CE1 B", annee, eleves, tests: {} }, updatedAt: Date.now() });
    const code = (await appel(C, "/api/secteur", "POST", { nom: "Boudoukou", drena: "Divo", iepp: "Divo 3" })).j.secteur.code;
    for (const D of [DA, DB_]) await appel(D, "/api/ecole/secteur", "POST", { code });
    for (const x of (await appel(C, "/api/secteur")).j.secteur.demandes) await appel(C, `/api/secteur/ecoles/${x.id}/accepter`, "POST");
    const s = (await appel(C, "/api/secteur")).j.secteur;
    const rsA = s.ecoles.find((e) => e.nom === "EPP Les Flamboyants").id;

    section("Accès et validation par le serveur");
    ok((await appel(T0, "/api/secteur/visites")).s === 403 && (await appel(DA, "/api/secteur/visites")).s === 403, "un enseignant ou un directeur n'a pas de bulletins de visite");
    ok((await appel(null, "/api/secteur/visites")).s === 401, "sans connexion : refusé");
    let r = await appel(C, "/api/secteur/visites");
    ok(r.s === 200 && r.j.visites.length === 0 && r.j.grille.length === 3 && r.j.grille.flatMap((g) => g.elements).length === 16, "grille du modèle : 3 rubriques, 16 éléments (partie visible du modèle)");
    r = await appel(C, "/api/secteur/visites", "POST", { ecole: { classe: "", date: "2026-02-31", effectif: -3 }, enseignant: { nom: "" } });
    ok(r.s === 400 && r.j.erreurs.date && r.j.erreurs.classe && r.j.erreurs.nom && r.j.erreurs.effectifT, "date impossible, classe et nom manquants, effectif négatif : refusés");
    const bulletin = {
      numero: "1", annee, drena: "Divo", iepp: "Divo 3", rs: rsA,
      enseignant: { nom: "KOUADIO Marie <script>", matricule: "123456A", contacts: "07 02 02 02 02", emploi: "ordinaire", statut: "pirate", priseService: "2015", diplome: "BEPC", derniereVisite: "" },
      ecole: { nom: "EPP Les Flamboyants", secteur: "Boudoukou", classe: "CE1 B", profil: "simple", date: avant, effectif: 7, filles: 4, garcons: 3, aspect: "Salle propre\u0007, bien éclairée" },
      seance: { discipline: "Mathématiques", nature: "Leçon", semaine: "12", theme: "Les nombres", titre: "Les nombres de 0 à 100", duree: "45 min" },
      grille: { programme: "TB", progression: "B", fiche: "AB", registre: "P", journal: "INSF", inconnu: "TB", plan: "XX" },
    };
    r = await appel(C, "/api/secteur/visites", "POST", bulletin);
    const id = r.j.visite && r.j.visite.id;
    ok(r.s === 201 && /^vi_[a-f0-9]{20}$/.test(id), "bulletin enregistré");
    const v = r.j.visite;
    ok(!/[<>]/.test(v.enseignant.nom) && v.enseignant.statut === "" && v.enseignant.emploi === "ordinaire" && !/\u0007/.test(v.ecole.aspect),
      "texte nettoyé (ni < > ni caractère de contrôle), valeur inconnue effacée");
    ok(v.grille.programme === "TB" && v.grille.journal === "INSF" && !("inconnu" in v.grille) && !("plan" in v.grille), "grille : seulement les éléments du modèle et les appréciations TB, B, AB, P, INSF");

    section("Un bulletin n'est vu que par son auteur");
    ok((await appel(C2, `/api/secteur/visites/${id}`)).s === 404 && (await appel(C2, `/api/secteur/visites/${id}`, "PUT", bulletin)).s === 404
      && (await appel(C2, `/api/secteur/visites/${id}`, "DELETE")).s === 404, "un autre conseiller ne lit, ne modifie ni ne supprime le bulletin");
    ok((await appel(C2, "/api/secteur/visites")).j.visites.length === 0, "il ne le voit pas dans sa liste");
    ok((await appel(C, "/api/secteur/visites/vi_123")).s === 404, "identifiant mal formé : introuvable");
    r = await appel(C, `/api/secteur/visites/${id}`, "PUT", { ...bulletin, enseignant: { ...bulletin.enseignant, nom: "KOUADIO Marie" }, seance: { ...bulletin.seance, duree: "1 h" } });
    ok(r.s === 200 && (await appel(C, `/api/secteur/visites/${id}`)).j.visite.seance.duree === "1 h", "modification enregistrée");
    r = await appel(C, "/api/secteur/visites");
    ok(r.j.visites.length === 1 && r.j.visites[0].classe === "CE1 B" && r.j.visites[0].date === avant && !("data" in r.j.visites[0]), "liste : résumé (enseignant, école, classe, date)");

    section("Impression gratuite et données personnelles");
    r = await appel(C, "/api/impressions", "POST", { type: "visite", fiche: `${id}:visite` });
    ok(r.j.peutImprimer === true && sql("SELECT pendant FROM impressions WHERE user_id = 'dev:6' ORDER BY rowid DESC LIMIT 1")[0].pendant === "conseiller-gratuit", "conseiller inscrit avant les formules : impression gratuite, notée « conseiller-gratuit »");
    r = await appel(T0, "/api/impressions", "POST", { type: "visite", fiche: `${id}:visite` });
    ok(r.j.peutImprimer === false, "un enseignant ne peut pas « imprimer » un bulletin de visite");
    ok((await appel(T0, "/api/fiches/debloquer", "POST", { type: "visite", fiche: `${id}:visite` })).s === 403, "pas de déblocage avec le carnet");
    r = await appel(C, "/api/me/export");
    ok(r.s === 200 && r.j.bulletins_de_visite.length === 1 && r.j.bulletins_de_visite[0].ecole.classe === "CE1 B", "« Télécharger mes données » contient les bulletins");

    section("Écrans (téléphone)");
    const p = await page(nav, "telephone", C);
    await p.goto(`${B}/app/#/`); await p.waitForSelector("#carteVisitesAccueil");
    ok(true, "accueil du conseiller : carte « Bulletins de visite »");
    await p.goto(`${B}/app/#/secteur`); await p.waitForSelector("#carteVisites");
    await p.click("#carteVisites"); await p.waitForSelector("#nouvelleVisite");
    ok(/Mes bulletins \(1\)/.test(await p.textContent("#view")) && /KOUADIO Marie/.test(await p.textContent("#view")), "liste des bulletins");
    await p.click("#nouvelleVisite"); await p.waitForSelector("#formVisite");
    ok(await p.inputValue('[data-v="numero"]') === "2" && await p.inputValue('[data-v="ecole.date"]') === aujourdhui && await p.inputValue('[data-v="ecole.secteur"]') === "Boudoukou",
      "nouveau bulletin : N° 2, date du jour, secteur rempli");
    await p.selectOption("#viEcole", rsA); await p.waitForSelector("#viClasseBox:not([hidden])");
    await p.selectOption("#viClasse", "0");
    ok(await p.inputValue('[data-v="enseignant.nom"]') === "KOUADIO Marie" && await p.inputValue('[data-v="ecole.classe"]') === "CE1 B" && await p.inputValue('[data-v="ecole.effectif"]') === "7"
      && await p.inputValue('[data-v="ecole.filles"]') === "4" && await p.inputValue('[data-v="ecole.garcons"]') === "3" && await p.inputValue('[data-v="ecole.nom"]') === "EPP Les Flamboyants",
      "école et classe choisies : maître, classe, école et effectif (F / G) remplis tout seuls");
    ok(!/ÉLÈVE/.test(await p.content()), "aucun nom d'élève");
    ok(await p.isVisible("#viPrendre"), "date de la dernière visite proposée (bulletin précédent du même enseignant)");
    await p.click("#viPrendre");
    await p.click('[data-g="programme"][data-n="B"]'); await p.click('[data-g="temps"][data-n="TB"]'); await p.click('[data-g="temps"][data-n="TB"]');
    await p.click('[data-r="ecole.profil"][data-o="multigrade"]');
    ok(await p.$eval('[data-g="programme"][data-n="B"]', (b) => b.classList.contains("on")) && !(await p.$eval('[data-g="temps"][data-n="TB"]', (b) => b.classList.contains("on"))), "grille : toucher pour choisir, toucher encore pour effacer");
    ok(await largeur(p) <= 360, "formulaire sans débordement sur 360 px");
    // Brouillon gardé sur le téléphone avant l'enregistrement
    await p.reload(); await p.waitForSelector("#formVisite");
    ok(/Brouillon gardé/.test(await p.textContent("#view")) && await p.inputValue('[data-v="enseignant.nom"]') === "KOUADIO Marie", "page rechargée : le brouillon est retrouvé");
    await p.fill('[data-v="seance.titre"]', "Les nombres de 0 à 100");
    await p.click("#viEnregistrer"); await p.waitForSelector("#viImprimer");
    const id2 = p.url().match(/vi_[a-f0-9]{20}/)[0];
    const v2 = (await appel(C, `/api/secteur/visites/${id2}`)).j.visite;
    ok(v2.grille.programme === "B" && !v2.grille.temps && v2.ecole.profil === "multigrade" && v2.enseignant.derniereVisite === avant.split("-").reverse().join("/") && v2.rs === rsA,
      "bulletin enregistré par le serveur avec la grille, le profil et la dernière visite");
    await p.click("#viImprimer"); await p.waitForSelector("#fiche");
    const t = await p.textContent("#fiche");
    ok(/BULLETIN DE VISITE DE CLASSE N°2\/\d{4}-\d{4}/.test(t) && /I- IDENTIFICATION DE L’ENSEIGNANT/.test(t) && /III- GRILLE D’OBSERVATION DE COURS/.test(t) && /Cahier journal/.test(t),
      "fiche A4 sur le modèle : titre, identifications, grille");
    ok(/KOUADIO Marie/.test(t) && /CE1 B/.test(t) && /Effectif : 7 F : 4 G : 3/.test(t) && /DIRECTION REGIONALE DE : Divo/.test(t), "fiche remplie : enseignant, classe, effectif, DRENA");
    ok(await p.isEnabled("#print") && !(await p.$(".filigrane")), "impression ouverte, sans filigrane (profil gratuit)");
    // Format : une page A4
    const pdf = await p.pdf({ format: "A4", printBackground: true, preferCSSPageSize: true });
    const pages = (pdf.toString("latin1").match(/\/Type\s*\/Page[^s]/g) || []).length;
    ok(pages === 1, `le bulletin tient sur 1 page A4 (${pages})`);
    ok(p.erreurs.length === 0, "aucune erreur JavaScript");
    await p.screenshot({ path: require("path").join(require("os").tmpdir(), "ficheo-18-fiche.png"), fullPage: true });

    section("Bulletin d’inspection pédagogique (noté sur 100)");
    r = await appel(C, "/api/secteur/visites");
    const gi = r.j.modeles && r.j.modeles.inspection && r.j.modeles.inspection.grille;
    ok(gi && gi.length === 5 && gi.flatMap((g) => g.elements).reduce((s, e) => s + e[2], 0) === 100
      && gi.map((g) => g.elements.reduce((s, e) => s + e[2], 0)).join(",") === "10,20,50,15,5", "modèle d’inspection : 5 rubriques (10, 20, 50, 15, 5 points), total 100");
    r = await appel(C, "/api/secteur/visites", "POST", { ...bulletin, modele: "inspection", enseignant: { ...bulletin.enseignant, nom: "TRAORÉ Awa" },
      ecole: { ...bulletin.ecole, construction: "Dur", aspect: "x" }, seance: { ...bulletin.seance, seance: "Compter de 10 en 10" },
      grille: { proprete: 2.5, decoration: 3, murs: "2", fiche: 4.5, presence: 4, rangement: 1.25, programme: "TB", tenueEleves: -1, inconnu: 1 } });
    const idI = r.j.visite && r.j.visite.id;
    const vi = idI && (await appel(C, `/api/secteur/visites/${idI}`)).j.visite;
    ok(r.s === 201 && vi.modele === "inspection" && vi.ecole.construction === "Dur" && vi.seance.seance === "Compter de 10 en 10", "bulletin d’inspection enregistré avec son modèle, la construction et le titre de la séance");
    ok(JSON.stringify(vi.grille) === JSON.stringify({ proprete: 2.5, fiche: 4.5, presence: 4 }),
      "notes : demi-points acceptés ; au-dessus du maximum, texte, quart de point, négatif, appréciation TB ou élément inconnu refusés");
    r = await appel(C, "/api/secteur/visites", "POST", { ...bulletin, modele: "pirate" });
    ok(r.s === 201 && r.j.visite.modele === "visite", "modèle inconnu : bulletin de visite");
    await appel(C, `/api/secteur/visites/${r.j.visite.id}`, "DELETE");
    ok((await appel(C, "/api/secteur/visites")).j.visites.find((x) => x.id === idI).modele === "inspection", "liste : le type de chaque bulletin");
    await p.goto(`${B}/app/#/visites`); await p.waitForSelector("#nouvelleVisite");
    ok(/Inspection · CE1 B/.test(await p.textContent("#view")), "liste : « Inspection » affiché");
    await p.click("#nouvelleVisite"); await p.waitForSelector("#formVisite");
    await p.click('[data-modele="inspection"]'); await p.waitForSelector("#viTotal");
    const vt = await p.textContent("#view");
    ok(/Date de l’inspection/.test(vt) && /Date de la dernière inspection/.test(vt) && /Type de construction de la salle de classe/.test(vt) && /Titre de la séance/.test(vt) && /Nature de l’activité/.test(vt)
      && await p.inputValue('[data-v="numero"]') === "2", "inspection : champs du modèle, numéro compté parmi les inspections");
    await p.fill('[data-v="enseignant.nom"]', "TRAORÉ Awa"); await p.fill('[data-v="ecole.classe"]', "CM1 A");
    await p.click('[data-p="proprete"][data-i="2"]'); await p.click('[data-p="proprete"][data-i="demi"]');
    await p.click('[data-p="fiche"][data-i="5"]');
    const demiOff = await p.isDisabled('[data-p="fiche"][data-i="demi"]');
    await p.click('[data-p="murs"][data-i="3"]'); await p.click('[data-p="murs"][data-i="3"]');
    await p.click('[data-p="tenueEnseignant"][data-i="3"]');
    ok(demiOff && /10,5\s*\/ 100/.test(await p.textContent("#viTotal")) && /2,5 \/ 10/.test(await p.textContent('[data-sous="aspect"]')) && /5 \/ 50/.test(await p.textContent('[data-sous="methodo"]')),
      "notes : demi-point, maximum respecté, toucher encore pour effacer ; totaux par rubrique et sur 100 en direct");
    ok(await largeur(p) <= 360, "inspection : sans débordement sur 360 px");
    await p.click("#viEnregistrer"); await p.waitForSelector("#viImprimer");
    const idI2 = p.url().match(/vi_[a-f0-9]{20}/)[0];
    const vi2 = (await appel(C, `/api/secteur/visites/${idI2}`)).j.visite;
    ok(vi2.modele === "inspection" && JSON.stringify(vi2.grille) === JSON.stringify({ proprete: 2.5, fiche: 5, tenueEnseignant: 3 }), "inspection enregistrée par le serveur avec ses notes");
    await p.click("#viImprimer"); await p.waitForSelector("#fiche");
    const ti = await p.textContent("#fiche");
    ok(/BULLETIN D’INSPECTION PEDAGOGIQUE N° 2\/\d{4}-\d{4}/.test(ti) && /II- IDENTIFICATION DE L’ECOLE ET DE LA CLASSE/.test(ti) && /POIDS/.test(ti) && /NOTATION/.test(ti)
      && /Affichages obligatoires/.test(ti) && /TOTAL\(T\)100100%10,5\/100/.test(ti.replace(/\s+/g, "")), "fiche A4 de l’inspection : titre, grille notée, total 10,5 / 100");
    const pdfI = await p.pdf({ format: "A4", printBackground: true, preferCSSPageSize: true });
    const pagesI = (pdfI.toString("latin1").match(/\/Type\s*\/Page[^s]/g) || []).length;
    ok(pagesI === 1, `le bulletin d’inspection tient sur 1 page A4 (${pagesI})`);
    ok(p.erreurs.length === 0, "aucune erreur JavaScript (inspection)");
    await p.screenshot({ path: require("path").join(require("os").tmpdir(), "ficheo-18-inspection.png"), fullPage: true });

    section("Bulletin de visite de classe : développement de compétences (recto-verso)");
    r = await appel(C, "/api/secteur/visites");
    const gc = r.j.modeles.competences;
    ok(gc && gc.grille.length === 8 && gc.grille.flatMap((g) => g.elements).length === 39 && gc.notes.join(",") === "TS,S,PS,INS,INEX,NA",
      "modèle « développement de compétences » : 39 éléments, appréciations TS, S, PS, INS, INEX, NA");
    r = await appel(C, "/api/secteur/visites", "POST", { ...bulletin, modele: "competences", enseignant: { ...bulletin.enseignant, nom: "YAO", prenoms: "Koffi", pnapas: "oui", anciennete: "6 ans" },
      ecole: { ...bulletin.ecole, statut: "prive", profil: "flux" }, grille: { proprete: "TS", reussite: "NA", programme: "TB", temps: "INEX", fiche: 3 },
      bilan: { organisation: { positifs: "Classe bien tenue", ameliorer: "x".repeat(500) }, pirate: { positifs: "x" } }, appreciation: "Bon travail <script>" });
    const vc = r.j.visite;
    ok(r.s === 201 && vc.modele === "competences" && JSON.stringify(vc.grille) === JSON.stringify({ proprete: "TS", reussite: "NA", temps: "INEX" })
      && vc.ecole.statut === "prive" && vc.ecole.profil === "flux" && vc.enseignant.pnapas === "oui" && vc.bilan.organisation.ameliorer.length === 400 && !vc.bilan.pirate && !/[<>]/.test(vc.appreciation),
      "compétences : grille du modèle seulement, statut de l’école, profil, PNAPAS, bilan limité et nettoyé");
    ok((await appel(C, "/api/secteur/visites")).j.visites.find((x) => x.id === vc.id).enseignant === "YAO Koffi", "liste : nom et prénoms réunis");
    await appel(C, `/api/secteur/visites/${vc.id}`, "DELETE");
    await p.goto(`${B}/app/#/visites`); await p.waitForSelector("#nouvelleVisite");
    await p.click("#nouvelleVisite"); await p.waitForSelector("#formVisite");
    await p.click('[data-modele="competences"]'); await p.waitForSelector('[data-v="enseignant.prenoms"]');
    const vc1 = await p.textContent("#view");
    ok(/Enseignant visité/.test(vc1) && /Formation PNAPAS/.test(vc1) && /Double-flux/.test(vc1) && /Statut de l’école/.test(vc1) && /Pratiques enseignantes — Mise en œuvre des pratiques enseignantes au CP/.test(vc1)
      && /Bilan de la visite/.test(vc1) && /Appréciation générale/.test(vc1) && !(await p.$("#viTotal")), "compétences : champs, parties et bilan du modèle");
    await p.selectOption("#viEcole", rsA); await p.waitForSelector("#viClasseBox:not([hidden])"); await p.selectOption("#viClasse", "0");
    ok(await p.inputValue('[data-v="enseignant.nom"]') === "KOUADIO" && await p.inputValue('[data-v="enseignant.prenoms"]') === "Marie", "classe choisie : nom et prénoms séparés");
    await p.click('[data-g="proprete"][data-n="TS"]'); await p.click('[data-g="reussite"][data-n="INEX"]'); await p.click('[data-r="ecole.statut"][data-o="public"]');
    await p.fill('[data-v="bilan.animation.recommandations"]', "Varier les supports"); await p.fill('[data-v="appreciation"]', "Séance bien conduite");
    ok(await largeur(p) <= 360, "compétences : sans débordement sur 360 px");
    await p.click("#viEnregistrer"); await p.waitForSelector("#viImprimer");
    const idC = p.url().match(/vi_[a-f0-9]{20}/)[0];
    const vc2 = (await appel(C, `/api/secteur/visites/${idC}`)).j.visite;
    ok(vc2.modele === "competences" && vc2.grille.proprete === "TS" && vc2.grille.reussite === "INEX" && vc2.ecole.statut === "public"
      && vc2.bilan.animation.recommandations === "Varier les supports" && vc2.appreciation === "Séance bien conduite", "compétences enregistrées par le serveur (grille, statut, bilan)");
    await p.click("#viImprimer"); await p.waitForSelector("#fiche");
    const tc = await p.textContent("#fiche");
    ok(/BULLETIN DE VISITE DE CLASSE : DÉVELOPPEMENT DE COMPÉTENCES/.test(tc) && /ENSEIGNANT VISITÉ/.test(tc) && /Taux de réussite des apprenants/.test(tc) && /Recommandations\/ suggestions/.test(tc)
      && /Varier les supports/.test(tc) && /Séance bien conduite/.test(tc) && /Le Chef de Circonscription/.test(tc), "fiche recto-verso : titre, grille, bilan, appréciation, signatures");
    const pdfC = await p.pdf({ format: "A4", printBackground: true, preferCSSPageSize: true });
    const pagesC = (pdfC.toString("latin1").match(/\/Type\s*\/Page[^s]/g) || []).length;
    ok(pagesC === 2, `le bulletin « développement de compétences » tient sur 2 pages A4, recto-verso (${pagesC})`);
    ok(p.erreurs.length === 0, "aucune erreur JavaScript (compétences)");
    await p.pdf({ path: require("path").join(require("os").tmpdir(), "ficheo-18-competences.pdf"), format: "A4", printBackground: true, preferCSSPageSize: true });

    section("Suppression");
    r = await appel(C, `/api/secteur/visites/${id}`, "DELETE");
    ok(r.s === 200 && (await appel(C, `/api/secteur/visites/${id}`)).s === 404, "bulletin supprimé");
    await appel(C, "/api/me", "DELETE", { confirmation: "SUPPRIMER" });
    ok(sql("SELECT COUNT(*) AS n FROM visites WHERE conseiller_id = 'dev:6'")[0].n === 0, "compte supprimé : ses bulletins aussi");
  } finally {
    await nav.close();
    fin();
  }
})();
