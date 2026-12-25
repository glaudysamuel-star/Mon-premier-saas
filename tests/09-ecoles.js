// Version 3, étape 1 : profils et écoles. Choix du profil, création de l'école, code, demandes, acceptation,
// vérification par 2 enseignants (numéros différents), ce que chacun voit, garde-fous, admin, export, suppression, écrans.
// Comptes : dev:3 directeur, dev:4 et dev:2 enseignants, dev:5 second directeur. Ne dépend d'aucun autre test.
const { chromium } = require("playwright");
const { B, sql, suite, session, appel, remiseAZero, sansLimite, page, largeur } = require("./outils");
const { ok, section, fin } = suite("09-ecoles");

(async () => {
  const nav = await chromium.launch();
  try {
    remiseAZero();
    sql("DELETE FROM membres"); sql("DELETE FROM ecoles");
    sql("DELETE FROM sessions WHERE user_id IN ('dev:3', 'dev:4', 'dev:5')"); sql("DELETE FROM users WHERE id IN ('dev:3', 'dev:4', 'dev:5')");
    const A = await session(1), T2 = await session(2), D = await session(3), T1 = await session(4), D2 = await session(5);
    sansLimite();
    const inscrire = (qui, nom, wa, profil) => appel(qui, "/api/me/inscription", "POST",
      { nom, whatsapp: wa, drena: "Divo", iepp: "Divo 3", secteur: "Boudoukou", cgu: true, typeEcole: "public", ...(profil ? { profil } : {}) });
    const ecole = (qui) => appel(qui, "/api/ecole");

    section("Profils");
    ok((await ecole(D)).s === 403, "inscription pas terminée : l'espace école est fermé");
    let r = await inscrire(D, "KONAN Paul", "0701010101", "roi");
    ok(r.s === 400 && r.j.erreurs.profil, "profil inconnu : refusé");
    r = await inscrire(D, "KONAN Paul", "0701010101", "directeur");
    ok(r.s === 200 && r.j.user.profil === "directeur", "inscription comme directeur d'école");
    ok(r.j.user.tientClasse === true, "directeur sans réponse à la case : garde « Mes classes » (comptes d'avant la case)");
    r = await appel(D, "/api/me/inscription", "POST", { nom: "KONAN Paul", whatsapp: "0701010101", drena: "Divo", iepp: "Divo 3", secteur: "Boudoukou", cgu: true, typeEcole: "public", profil: "directeur", tientClasse: false });
    ok(r.s === 200 && r.j.user.tientClasse === false, "case « Je tiens aussi une classe » laissée vide : enregistrée");
    r = await appel(D, "/api/me/profil", "POST", { nom: "KONAN Paul", whatsapp: "0701010101", tientClasse: "oui" });
    ok(r.s === 200 && r.j.user.tientClasse === false, "valeur invalide pour la case : ignorée");
    r = await inscrire(T1, "KOUADIO Marie", "0702020202");
    ok(r.s === 200 && r.j.user.profil === "enseignant", "sans choix : profil enseignant (comptes déjà inscrits aussi)");
    r = await inscrire(D2, "BAMBA Issa", "0703030303", "directeur");
    ok(r.s === 200 && (await appel(T2, "/api/me")).j.user.profil === "enseignant", "second directeur ; les anciens comptes sont enseignants");

    section("Création de l'école");
    ok((await appel(T1, "/api/ecole", "POST", { nom: "EPP Test" })).s === 403, "un enseignant ne peut pas créer d'école");
    r = await ecole(D);
    ok(r.s === 200 && r.j.profil === "directeur" && r.j.ecole === null, "directeur sans école pour l'instant");
    r = await appel(D, "/api/ecole", "POST", { nom: "E", drena: "", iepp: "Divo 3", secteur: "<b>" });
    ok(r.s === 400 && r.j.erreurs.nom && r.j.erreurs.drena && r.j.erreurs.secteur, "champs vides, trop courts ou avec < > : refusés");
    r = await appel(D, "/api/ecole", "POST", { nom: "  EPP   Les Flamboyants ", drena: "Divo", iepp: "Divo 3", secteur: "Boudoukou" });
    const code = r.j && r.j.ecole && r.j.ecole.code;
    ok(r.s === 200 && r.j.ecole.nom === "EPP Les Flamboyants" && /^EC-[A-HJKMNP-Z2-9]{6}$/.test(code), `école créée, code lisible (${code})`);
    ok(r.j.ecole.verification.verifiee === false && r.j.ecole.verification.enseignants === 0 && r.j.ecole.verification.seuil === 2, "pas encore vérifiée (0 sur 2)");
    ok((await appel(D, "/api/ecole", "POST", { nom: "EPP Bis", drena: "Divo", iepp: "Divo 3", secteur: "Boudoukou" })).s === 409, "une seule école par directeur");
    r = await appel(D2, "/api/ecole", "POST", { nom: "EPP Autre", drena: "Divo", iepp: "Divo 3", secteur: "Boudoukou" });
    const code2 = r.j.ecole.code;
    ok(r.s === 200 && code2 !== code, "le second directeur a sa propre école, avec un autre code");

    section("Rejoindre une école");
    ok((await appel(T1, "/api/ecole/apercu/EC-AAAAAA")).s === 404, "code inconnu : « aucune école ne correspond »");
    r = await appel(T1, `/api/ecole/apercu/${encodeURIComponent(code.toLowerCase().replace("-", " "))}`);
    ok(r.s === 200 && r.j.ecole.nom === "EPP Les Flamboyants" && r.j.ecole.directeur === "KONAN Paul", "code tapé en minuscules avec une espace : école trouvée, nom du directeur affiché");
    ok(!/dev:|ec_|directeur_id|whatsapp|"code"/.test(r.t), "l'aperçu ne révèle ni identifiant, ni numéro, ni code");
    ok((await appel(D2, "/api/ecole/rejoindre", "POST", { code })).s === 409, "un directeur ne rejoint pas une école comme enseignant");
    r = await appel(T1, "/api/ecole/rejoindre", "POST", { code });
    ok(r.s === 200 && r.j.adhesion.statut === "en_attente" && r.j.adhesion.ecole.nom === "EPP Les Flamboyants", "demande envoyée : en attente du directeur");
    r = await ecole(D);
    const demande = r.j.ecole.demandes[0];
    ok(r.j.ecole.demandes.length === 1 && demande.nom === "KOUADIO Marie" && /^mb_[a-f0-9]{20}$/.test(demande.id), "le directeur voit la demande (nom de l'enseignant)");
    ok(!/dev:|whatsapp|0702020202|email/.test(r.t), "le directeur ne reçoit ni identifiant de compte, ni numéro, ni email des enseignants");

    section("Accepter, refuser, et ce qu'un autre directeur ne peut pas faire");
    ok((await appel(D2, `/api/ecole/membres/${demande.id}/accepter`, "POST")).s === 404, "un autre directeur ne peut pas accepter la demande");
    ok((await appel(T1, `/api/ecole/membres/${demande.id}/accepter`, "POST")).s === 403, "l'enseignant ne peut pas s'accepter lui-même");
    r = await appel(D, `/api/ecole/membres/${demande.id}/accepter`, "POST");
    ok(r.s === 200 && r.j.ecole.enseignants.length === 1 && r.j.ecole.demandes.length === 0, "demande acceptée");
    ok(r.j.ecole.verification.enseignants === 1 && !r.j.ecole.verification.verifiee, "1 enseignant sur 2 : pas encore vérifiée");
    ok((await appel(D, `/api/ecole/membres/${demande.id}/accepter`, "POST")).s === 404, "accepter deux fois : sans effet");
    r = await ecole(T1);
    ok(r.j.adhesion.statut === "accepte" && r.j.adhesion.ecole.directeur === "KONAN Paul", "l'enseignant se voit membre de l'école");
    ok((await appel(T1, "/api/ecole/rejoindre", "POST", { code: code2 })).s === 409, "membre d'une école : ne peut pas en rejoindre une autre sans la quitter");

    section("Vérification : 2 enseignants, numéros WhatsApp différents");
    sql("UPDATE users SET whatsapp = '+2250702020202' WHERE id = 'dev:2'"); // même numéro que KOUADIO Marie
    await appel(T2, "/api/ecole/rejoindre", "POST", { code: code2 }); // d'abord une demande ailleurs…
    r = await appel(T2, "/api/ecole/rejoindre", "POST", { code }); // …remplacée par la nouvelle
    ok(r.s === 200 && r.j.adhesion.ecole.nom === "EPP Les Flamboyants" && (await ecole(D2)).j.ecole.demandes.length === 0, "une demande en attente ailleurs est remplacée");
    const d2 = (await ecole(D)).j.ecole.demandes[0];
    r = await appel(D, `/api/ecole/membres/${d2.id}/accepter`, "POST");
    ok(r.j.ecole.enseignants.length === 2 && r.j.ecole.verification.enseignants === 1 && !r.j.ecole.verification.verifiee,
      "deux comptes avec le même numéro ne comptent que pour un : pas vérifiée");
    sql("UPDATE users SET whatsapp = '+2250500000002' WHERE id = 'dev:2'");
    r = await ecole(D);
    ok(r.j.ecole.verification.enseignants === 2 && r.j.ecole.verification.verifiee, "2 enseignants avec des numéros différents : école vérifiée");
    sql("UPDATE users SET whatsapp = '+2250701010101' WHERE id = 'dev:2'"); // même numéro que le directeur
    ok(!(await ecole(D)).j.ecole.verification.verifiee, "un enseignant avec le numéro du directeur ne compte pas");
    sql("UPDATE users SET whatsapp = '+2250500000002' WHERE id = 'dev:2'");

    section("Changer de profil : garde-fous");
    r = await appel(D, "/api/me/profil", "POST", { nom: "KONAN Paul", whatsapp: "0701010101", profil: "enseignant" });
    ok(r.s === 409 && /fermez l'école/.test(r.j.error), "directeur avec des enseignants : ne peut pas changer de profil");
    r = await appel(T1, "/api/me/profil", "POST", { nom: "KOUADIO Marie", whatsapp: "0702020202", profil: "directeur" });
    ok(r.s === 409 && /Quittez d'abord/.test(r.j.error), "enseignant membre d'une école : ne peut pas devenir directeur sans la quitter");

    section("Admin");
    ok((await appel(T1, "/api/admin/ecoles")).s === 403, "liste des écoles réservée aux administrateurs");
    r = await appel(A, "/api/admin/ecoles");
    const ae = r.j.ecoles.find((e) => e.code === code);
    ok(r.s === 200 && ae && ae.directeur.nom === "KONAN Paul" && ae.enseignants === 2 && ae.verification.verifiee, "l'admin voit l'école, son directeur, ses membres, sa vérification");
    ok((await appel(A, `/api/admin/ecoles?q=${encodeURIComponent("Flamboy")}`)).j.ecoles.length === 1, "recherche par nom");
    ok((await appel(A, `/api/admin/ecoles/${ae.id}/verification`, "POST", { etat: "non" })).s === 400, "motif obligatoire");
    ok((await appel(A, `/api/admin/ecoles/${ae.id}/verification`, "POST", { etat: "peut-être", motif: "test" })).s === 400, "choix invalide : refusé");
    r = await appel(A, `/api/admin/ecoles/${ae.id}/verification`, "POST", { etat: "non", motif: "Directeur injoignable" });
    ok(r.s === 200 && !(await ecole(D)).j.ecole.verification.verifiee, "vérification bloquée à la main, même avec 2 enseignants");
    await appel(A, `/api/admin/ecoles/${ae.id}/verification`, "POST", { etat: "auto", motif: "Directeur rappelé" });
    ok((await ecole(D)).j.ecole.verification.verifiee, "retour à la règle des 2 enseignants");
    r = await appel(A, `/api/admin/ecoles/${(await appel(A, "/api/admin/ecoles?q=Autre")).j.ecoles[0].id}/verification`, "POST", { etat: "oui", motif: "Appel du 15/12" });
    ok(r.s === 200 && (await ecole(D2)).j.ecole.verification.verifiee && (await ecole(D2)).j.ecole.verification.parAdmin === "oui", "école vérifiée à la main par l'admin");
    ok(sql("SELECT COUNT(*) n FROM journal_admin WHERE action = 'ecole:verification'")[0].n >= 3, "chaque changement est inscrit au journal");
    r = await appel(A, "/api/admin/utilisateurs/" + encodeURIComponent("dev:3"));
    ok(r.j.utilisateur.profil === "directeur" && r.j.utilisateur.ecole.code === code, "fiche utilisateur : profil et école dirigée");
    r = await appel(A, "/api/admin/utilisateurs/" + encodeURIComponent("dev:4"));
    ok(r.j.utilisateur.adhesion.ecole === "EPP Les Flamboyants" && r.j.utilisateur.adhesion.statut === "accepte", "fiche utilisateur : école rejointe");
    r = await appel(A, "/api/admin/utilisateurs?profil=directeur");
    ok(r.j.utilisateurs.every((u) => u.profil === "directeur") && r.j.utilisateurs.some((u) => u.id === "dev:3"), "filtre des utilisateurs par profil");

    section("Mes données");
    r = await appel(D, "/api/me/export");
    ok(r.j.profil === "directeur" && r.j.ecole_dirigee.code === code && r.j.ecole_dirigee.enseignants.length === 2, "export du directeur : profil, école, enseignants");
    r = await appel(T1, "/api/me/export");
    ok(r.j.adhesion_ecole.ecole === "EPP Les Flamboyants" && r.j.adhesion_ecole.statut === "accepte", "export de l'enseignant : son école");

    section("Quitter, retirer, refuser, changer le code");
    r = await appel(T2, "/api/ecole/quitter", "POST");
    ok(r.s === 200 && r.j.adhesion === null && (await ecole(D)).j.ecole.enseignants.length === 1, "l'enseignant quitte l'école : il n'y apparaît plus");
    ok(!(await ecole(D)).j.ecole.verification.verifiee, "plus que 1 enseignant : l'école n'est plus vérifiée");
    await appel(T2, "/api/ecole/rejoindre", "POST", { code });
    const d3 = (await ecole(D)).j.ecole.demandes[0];
    r = await appel(D, `/api/ecole/membres/${d3.id}/refuser`, "POST");
    ok(r.s === 200 && r.j.ecole.demandes.length === 0 && (await ecole(T2)).j.adhesion === null, "demande refusée : l'enseignant n'est pas membre");
    const m1 = (await ecole(D)).j.ecole.enseignants[0];
    ok((await appel(D, `/api/ecole/membres/${m1.id}/refuser`, "POST")).s === 404, "« refuser » ne retire pas un membre déjà accepté");
    r = await appel(D, "/api/ecole/code", "POST");
    const nouveau = r.j.ecole.code;
    ok(r.s === 200 && nouveau !== code && (await appel(T2, `/api/ecole/apercu/${code}`)).s === 404 && (await appel(T2, `/api/ecole/apercu/${nouveau}`)).s === 200,
      "nouveau code : l'ancien ne marche plus, le nouveau oui");
    ok(r.j.ecole.enseignants.length === 1, "les membres restent après le changement de code");
    r = await appel(D, `/api/ecole/membres/${m1.id}/retirer`, "POST");
    ok(r.s === 200 && r.j.ecole.enseignants.length === 0 && (await ecole(T1)).j.adhesion === null, "enseignant retiré par le directeur");

    section("Limites et comptes suspendus");
    sql("DELETE FROM rate");
    let codes = [];
    for (let i = 0; i < 21; i++) codes.push((await appel(T2, "/api/ecole/apercu/EC-BBBBBB")).s);
    ok(codes.slice(0, 20).every((c) => c === 404) && codes[20] === 429, "codes essayés au hasard : bloqué après 20 essais en 10 minutes");
    sql("DELETE FROM rate");
    sql("UPDATE users SET suspendu = 1 WHERE id = 'dev:4'");
    ok((await appel(T1, "/api/ecole/rejoindre", "POST", { code: nouveau })).s === 403, "compte suspendu : ne peut pas rejoindre d'école");
    sql("UPDATE users SET suspendu = 0 WHERE id = 'dev:4'");

    section("Écrans (téléphone)");
    await appel(T1, "/api/ecole/rejoindre", "POST", { code: nouveau });
    // Directeur : accueil et page Mon école
    let p = await page(nav, "telephone", D);
    await p.goto(B + "/app/#/");
    await p.waitForSelector("#carteEcole");
    await p.waitForFunction(() => /demande en attente/.test(document.querySelector("#carteEcoleTxt")?.textContent || ""), null, { timeout: 8000 }).catch(() => {});
    ok(/1 demande en attente/.test(await p.textContent("#carteEcoleTxt")), "accueil du directeur : carte « Mon école » avec la demande en attente");
    await p.waitForSelector("#sansClasse", { timeout: 8000 }).catch(() => {});
    ok(await p.isVisible("#sansClasse") && !(await p.isVisible("#newClass")), "directeur qui ne tient pas de classe : accueil sans « Mes classes », avec le rappel de la case");
    await appel(D, "/api/me/profil", "POST", { nom: "KONAN Paul", whatsapp: "0701010101", tientClasse: true });
    await p.goto(B + "/app/#/compte"); await p.waitForSelector("#carteProfil"); await p.goto(B + "/app/#/"); await p.reload(); await p.waitForSelector("#carteEcole");
    ok(await p.isVisible("text=Mes classes") && await p.isVisible("#newClass"), "case cochée : le directeur garde « Mes classes »");
    await p.click("#carteEcole");
    await p.waitForSelector(".code-ecole");
    ok((await p.textContent(".code-ecole")).trim() === nouveau, "page Mon école : le code est affiché");
    ok(await p.isVisible("text=École en attente de vérification"), "état de la vérification affiché");
    ok(decodeURIComponent(await p.getAttribute("a.wa", "href")).includes(nouveau), "bouton WhatsApp : message avec le code");
    await p.click("button[data-act=accepter]");
    await p.waitForFunction(() => !document.querySelector("button[data-act=accepter]"));
    ok(await p.isVisible("text=KOUADIO Marie") && (await ecole(T1)).j.adhesion.statut === "accepte", "le directeur accepte la demande depuis son téléphone");
    ok(await largeur(p) <= 360, "page Mon école sans débordement sur 360 px");
    ok(p.erreurs.length === 0, "aucune erreur JavaScript (directeur)" + (p.erreurs.length ? " : " + p.erreurs.join(" | ") : ""));
    await p.context().close();
    // Enseignant : Mon compte, Mon école
    await appel(T1, "/api/ecole/quitter", "POST");
    p = await page(nav, "telephone", T1);
    await p.goto(B + "/app/#/compte");
    await p.waitForSelector("#formCode");
    ok(await p.isVisible("text=Enseignant tenant de classe"), "Mon compte : le profil est affiché");
    await p.fill("#formCode input[name=code]", nouveau.toLowerCase());
    await p.click("#formCode button[type=submit]");
    await p.waitForSelector("#rejoindre");
    const apercu = await p.textContent(".apercu-ecole");
    ok(/EPP Les Flamboyants/.test(apercu) && /KONAN Paul/.test(apercu) && /jamais les noms ni les notes/i.test(apercu),
      "aperçu de l'école avant d'envoyer la demande, avec ce que le directeur verra");
    await p.click("#rejoindre");
    await p.waitForSelector("text=En attente de l’accord du directeur");
    ok((await ecole(T1)).j.adhesion.statut === "en_attente", "demande envoyée depuis le téléphone");
    ok(await largeur(p) <= 360 && p.erreurs.length === 0, "Mon compte sans débordement ni erreur JavaScript (enseignant)" + (p.erreurs.length ? " : " + p.erreurs.join(" | ") : ""));
    await p.context().close();
    // Inscription : le choix des 3 profils
    sql("UPDATE users SET cgu_at = NULL, whatsapp = NULL WHERE id = 'dev:5'");
    sql("DELETE FROM membres WHERE ecole_id IN (SELECT id FROM ecoles WHERE directeur_id = 'dev:5')");
    p = await page(nav, "telephone", D2);
    await p.goto(B + "/app/#/");
    await p.waitForSelector("#bienvenue");
    ok((await p.$$("#bienvenue [data-profil]")).length === 5 && await p.isVisible("text=Parent d’élève") && await p.isVisible("text=Conseiller pédagogique") && await p.isVisible("text=Inspection (IEPP)"), "inscription : choix entre enseignant, directeur, conseiller, inspection et parent");
    await p.click("[data-profil=enseignant]");
    ok(await p.isHidden(".tient-classe"), "enseignant choisi : pas de case « Je tiens aussi une classe »");
    await p.click("[data-profil=directeur]");
    ok(await p.isVisible(".tient-classe"), "directeur choisi : la case « Je tiens aussi une classe » apparaît");
    ok(await p.isVisible(".type-ecole"), "directeur : le type d'école (publique ou privée) est demandé");
    await p.click("[data-profil=conseiller]");
    ok(await p.isHidden(".tient-classe") && await p.isHidden(".type-ecole"), "autre profil : la case et le type d'école disparaissent");
    await p.fill("[name=whatsapp]", "0703030303");
    await p.check("[name=cgu]");
    await p.click("#bienvenue button[type=submit]");
    await p.waitForSelector("#carteSecteurAccueil");
    ok(sql("SELECT profil FROM users WHERE id = 'dev:5'")[0].profil === "conseiller" && sql("SELECT COUNT(*) n FROM ecoles WHERE directeur_id = 'dev:5'")[0].n === 0,
      "inscrit comme conseiller : profil enregistré, son ancienne école vide fermée");
    ok(p.erreurs.length === 0, "aucune erreur JavaScript (inscription)" + (p.erreurs.length ? " : " + p.erreurs.join(" | ") : ""));
    await p.context().close();

    section("Fermer l'école et supprimer le compte");
    ok((await appel(D, "/api/ecole", "DELETE", { confirmation: "oui" })).s === 400, "fermeture : il faut taper FERMER");
    r = await appel(D, "/api/ecole", "DELETE", { confirmation: "fermer" });
    ok(r.s === 200 && r.j.ecole === null && (await ecole(T1)).j.adhesion === null, "école fermée : les demandes et les membres sont retirés");
    await appel(D, "/api/ecole", "POST", { nom: "EPP Les Flamboyants", drena: "Divo", iepp: "Divo 3", secteur: "Boudoukou" });
    await appel(T1, "/api/ecole/rejoindre", "POST", { code: (await ecole(D)).j.ecole.code });
    r = await appel(D, "/api/me", "DELETE", { confirmation: "SUPPRIMER" });
    ok(r.s === 200 && sql("SELECT COUNT(*) n FROM ecoles WHERE directeur_id = 'dev:3'")[0].n === 0 && sql("SELECT COUNT(*) n FROM membres")[0].n === 0,
      "compte du directeur supprimé : son école et les demandes sont supprimées");
  } catch (e) {
    ok(false, "erreur inattendue : " + (e && e.stack || e));
  } finally {
    await nav.close();
    fin();
  }
})();
