// Avis sur Fichéo : proposé après la première impression réussie (décidé par le serveur), « Plus tard » (7 jours), « Ne plus me demander »,
// validation côté serveur, relecture dans l'admin, publication seulement avec l'accord de l'auteur, page d'accueil (texte jamais interprété comme du HTML),
// modification qui repasse en relecture, retrait, export et suppression du compte.
// Comptes : dev:1 super-administrateur, dev:2 enseignant en essai, dev:8 enseignant sans droit d'impression. Ne dépend d'aucun autre test.
const { chromium } = require("playwright");
const { B, J, sleep, sql, suite, session, appel, remiseAZero, page, largeur } = require("./outils");
const { ok, section, fin } = suite("16-avis");

(async () => {
  const nav = await chromium.launch();
  try {
    const A = await session(1), E = await session(2); // le premier appel crée aussi les tables manquantes (avis)
    remiseAZero();
    sql("DELETE FROM avis");
    sql("DELETE FROM sessions WHERE user_id = 'dev:8'"); sql("DELETE FROM classes WHERE user_id IN ('dev:2', 'dev:8')"); sql("DELETE FROM users WHERE id = 'dev:8'");
    const X = await session(8);
    sql("UPDATE users SET avis_jamais = 0, avis_reporte_le = NULL WHERE id IN ('dev:1', 'dev:2')");
    // dev:8 : inscrit, essai terminé, ni abonnement ni carnet → impression refusée
    await appel(X, "/api/me/inscription", "POST", { nom: "TRAORÉ Awa", whatsapp: "0708080808", drena: "Divo", iepp: "Divo 3", secteur: "Boudoukou", cgu: true, typeEcole: "public", profil: "enseignant" });
    sql(`UPDATE users SET essai_fin = ${Date.now() - J} WHERE id = 'dev:8'`);
    const imprimer = (qui) => appel(qui, "/api/impressions", "POST", { type: "aser" });

    section("Quand l'avis est proposé");
    let r = await appel(null, "/api/avis/publics");
    ok(r.s === 200 && Array.isArray(r.j.avis) && r.j.avis.length === 0, "avis publics : lisibles sans connexion, aucun au départ");
    ok((await appel(null, "/api/avis")).s === 401, "donner un avis demande d'être connecté");
    r = await imprimer(X);
    ok(r.j.peutImprimer === false && r.j.proposerAvis === false, "impression refusée : on ne propose pas d'avis");
    r = await imprimer(E);
    ok(r.j.peutImprimer === true && r.j.proposerAvis === true, "première impression réussie : le serveur propose de donner un avis");
    await appel(E, "/api/avis/plus-tard", "POST", {});
    ok((await imprimer(E)).j.proposerAvis === false, "« Plus tard » : plus proposé à l'impression suivante");
    sql(`UPDATE users SET avis_reporte_le = ${Date.now() - 8 * J} WHERE id = 'dev:2'`);
    ok((await imprimer(E)).j.proposerAvis === true, "7 jours après « Plus tard » : de nouveau proposé");
    await appel(E, "/api/avis/jamais", "POST", {});
    ok((await imprimer(E)).j.proposerAvis === false, "« Ne plus me demander » : jamais plus proposé");
    sql("UPDATE users SET avis_jamais = 0, avis_reporte_le = NULL WHERE id = 'dev:2'");

    section("Validation par le serveur");
    r = await appel(E, "/api/avis");
    ok(r.j.avis === null && r.j.suggestion.nom === "Koffi Y." && /Enseignant, IEPP Divo 3/.test(r.j.suggestion.lieu), "nom proposé « Koffi Y. » (pas le nom complet), fonction et inspection : " + JSON.stringify(r.j.suggestion));
    ok((await appel(E, "/api/avis", "POST", { note: 6 })).s === 400 && (await appel(E, "/api/avis", "POST", { note: "5" })).s === 400 && (await appel(E, "/api/avis", "POST", {})).s === 400,
      "note hors de 1 à 5, ou pas un nombre entier : refusée");
    ok((await appel(E, "/api/avis", "POST", { note: 4, texte: "Bien", publication: true, nom: "Koffi Y." })).s === 400, "publication demandée sans vraie phrase : refusée");
    ok((await appel(E, "/api/avis", "POST", { note: 4, texte: "Une vraie phrase.", publication: true, nom: "  " })).s === 400, "publication demandée sans nom affiché : refusée");
    r = await appel(E, "/api/avis", "POST", { note: 2, publication: false });
    ok(r.s === 200 && r.j.avis.note === 2 && r.j.avis.statut === "nouveau" && r.j.avis.publication === false, "note seule, sans publication : acceptée, « à relire »");
    ok((await imprimer(E)).j.proposerAvis === false, "avis déjà donné : plus jamais proposé après une impression");
    const long = "x".repeat(800) + "\u0000";
    r = await appel(E, "/api/avis", "POST", { note: 3, texte: long, publication: false, nom: "N".repeat(90) });
    ok(r.j.avis.texte.length === 500 && !/\u0000/.test(r.j.avis.texte) && r.j.avis.nom.length === 40, "texte coupé à 500 caractères, nom à 40, caractères de contrôle retirés");
    ok(sql("SELECT COUNT(*) AS n FROM avis WHERE user_id = 'dev:2'")[0].n === 1, "un seul avis par compte (le nouvel envoi remplace l'ancien)");

    section("Dans l'application : après la première impression");
    sql("DELETE FROM avis"); sql("UPDATE users SET avis_jamais = 0, avis_reporte_le = NULL WHERE id = 'dev:2'");
    const id = "avisTest" + Date.now().toString(36);
    await appel(E, `/api/classes/${id}`, "PUT", { data: { classe: "CE1 B", niveau: "CE1", ecole: "EPP Les Flamboyants", enseignant: "YAO Koffi", annee: "2026-2027",
      eleves: [["KONAN Paul", "G"], ["DIARRA Fanta", "F"]].map(([nom, sexe], i) => ({ id: "e" + i, nom, sexe, ajouteLe: Date.now() })) }, updatedAt: Date.now() });
    const p = await page(nav, "telephone", E);
    await p.addInitScript(() => { window.print = () => setTimeout(() => window.dispatchEvent(new Event("afterprint")), 150); });
    await p.goto(`${B}/app/`); await p.waitForSelector(`a[href="#/classe/${id}"]`);
    await p.goto(`${B}/app/#/classe/${id}/notes/1/fiche`); await p.waitForSelector("#print");
    await p.click("#print");
    await p.waitForSelector("#avTitre", { timeout: 8000 }).catch(() => {});
    ok(await p.isVisible("#avTitre") && /Que pensez-vous de Fichéo/.test(await p.textContent("#avTitre")), "après l'impression, la fenêtre « Que pensez-vous de Fichéo ? » s'ouvre");
    ok((await p.$$(".etoile")).length === 5 && await p.$eval("[name=nom]", (e) => e.value) === "Koffi Y." && await p.$eval("[name=publication]", (e) => e.checked),
      "5 étoiles, nom affiché proposé, case de publication cochée (modifiable)");
    ok(await largeur(p) <= 360, "fenêtre d'avis : rien ne dépasse de l'écran du téléphone");
    await p.click(".sheet [type=submit]");
    ok(/Choisissez une note/.test(await p.textContent("#av-note .err")), "sans étoile : message clair, rien n'est envoyé");
    await p.click('.etoile[data-n="5"]');
    ok(await p.textContent("#avNoteTxt") === "Très satisfait" && (await p.$$(".etoile.on")).length === 5, "5 étoiles : « Très satisfait »");
    await p.click(".sheet [type=submit]");
    ok(/au moins une phrase/.test(await p.textContent("#av-texte .err")), "publication cochée sans texte : on demande une phrase (ou de décocher)");
    await p.fill("[name=texte]", "Mes fiches de résultats sont prêtes en un rien de temps. <img src=x onerror=alert(1)>");
    await p.click(".sheet [type=submit]");
    await p.waitForSelector(".sheet-bg", { state: "detached", timeout: 5000 }).catch(() => {});
    const enregistre = sql("SELECT note, texte, nom, publication, statut FROM avis WHERE user_id = 'dev:2'")[0];
    ok(!(await p.$(".sheet-bg")) && enregistre && enregistre.note === 5 && enregistre.publication === 1 && enregistre.statut === "nouveau" && enregistre.nom === "Koffi Y.",
      "avis envoyé : fenêtre fermée, avis enregistré « à relire »");
    await p.click("#print"); await sleep(3500);
    ok(!(await p.$("#avTitre")), "impression suivante : la fenêtre ne revient pas");

    section("Ne plus me demander (dans l'application)");
    sql("DELETE FROM avis"); sql("UPDATE users SET avis_jamais = 0, avis_reporte_le = NULL WHERE id = 'dev:2'");
    const p2 = await page(nav, "telephone", E);
    await p2.addInitScript(() => { window.print = () => setTimeout(() => window.dispatchEvent(new Event("afterprint")), 150); });
    await p2.goto(`${B}/app/`); await p2.waitForSelector(`a[href="#/classe/${id}"]`);
    await p2.goto(`${B}/app/#/classe/${id}/notes/1/fiche`); await p2.waitForSelector("#print");
    await p2.click("#print"); await p2.waitForSelector("#avJamais", { timeout: 8000 });
    await p2.click("#avJamais"); await sleep(600);
    ok(!(await p2.$(".sheet-bg")) && sql("SELECT avis_jamais FROM users WHERE id = 'dev:2'")[0].avis_jamais === 1, "« Ne plus me demander » : fenêtre fermée, choix gardé par le serveur");

    section("Mon compte → Mon avis");
    await p2.goto(`${B}/app/#/compte`); await p2.waitForSelector("#carteAvis");
    await p2.click("#carteAvis"); await p2.waitForSelector("#formAvis");
    ok(/Mon avis sur Fichéo/.test(await p2.textContent("h1")) && !(await p2.$("#avRetirer")), "« Mon compte » ouvre « Mon avis sur Fichéo », même après « Ne plus me demander »");
    await p2.click('.etoile[data-n="4"]');
    await p2.fill("[name=texte]", "Mes fiches de résultats sont prêtes en un rien de temps. <img src=x onerror=alert(1)>");
    await p2.fill("[name=lieu]", "Enseignant CE1, IEPP Divo 3");
    await p2.click("#formAvis [type=submit]"); await p2.waitForSelector("#avRetirer");
    ok(/En cours de relecture/.test(await p2.textContent("#avisZone .alert")), "avis envoyé : « En cours de relecture »");
    ok(await largeur(p2) <= 360 && p2.erreurs.length === 0 && p.erreurs.length === 0, "page « Mon avis » : sans débordement ni erreur JavaScript");

    section("Administration");
    ok((await appel(E, "/api/admin/avis")).s === 403, "un enseignant n'a pas accès à la liste des avis");
    r = await appel(A, "/api/admin/avis?statut=nouveau");
    const av = r.j.avis.find((a) => a.user_id === "dev:2");
    ok(av && av.note === 4 && r.j.stats.n === 1 && r.j.stats.nouveaux === 1, "l'administrateur voit l'avis « à relire » et les chiffres");
    sql("INSERT INTO avis (id, user_id, note, texte, nom, lieu, publication, statut, cree_le, modifie_le) VALUES ('av_00000000000000000001', 'dev:8', 5, 'Avis privé, pas pour le site.', 'Awa T.', '', 0, 'nouveau', 1, 1)");
    ok((await appel(A, "/api/admin/avis/av_00000000000000000001", "POST", { statut: "publie" })).s === 409, "avis dont l'auteur a refusé la publication : impossible à publier");
    ok((await appel(A, `/api/admin/avis/${av.id}`, "POST", { statut: "autre" })).s === 400 && (await appel(A, "/api/admin/avis/av_ffffffffffffffffffff", "POST", { statut: "publie" })).s === 404,
      "statut inconnu ou avis introuvable : refusés");
    const pa = await page(nav, "ordinateur", A);
    await pa.goto(`${B}/admin/#/avis`); await pa.waitForSelector(`[data-avis="${av.id}"]`);
    ok(await pa.$(`[data-avis="${av.id}"] .avis-texte img`) === null && /<img src=x/.test(await pa.textContent(`[data-avis="${av.id}"] .avis-texte`)), "admin : le texte est affiché tel quel, jamais comme du HTML");
    ok(!(await pa.$('[data-avis="av_00000000000000000001"] [data-act="publie"]')), "admin : pas de bouton « Publier » quand l'auteur n'a pas accepté");
    await pa.click(`[data-avis="${av.id}"] [data-act="publie"]`); await sleep(800);
    ok(sql(`SELECT statut, modere_par FROM avis WHERE id = '${av.id}'`)[0].statut === "publie" && sql(`SELECT statut, modere_par FROM avis WHERE id = '${av.id}'`)[0].modere_par === "dev:1",
      "« Publier » : l'avis est publié, avec le nom de l'administrateur qui l'a relu");
    ok(sql("SELECT action FROM journal_admin ORDER BY id DESC LIMIT 1")[0].action === "avis:publie", "action notée dans le journal de l'admin");
    await pa.goto(`${B}/admin/#/utilisateurs/dev%3A2`); await pa.waitForSelector(".kv");
    ok(/Avis sur Fichéo\s*★★★★☆/.test(await pa.textContent("main")), "fiche de l'utilisateur : son avis (4 étoiles) et son état");

    section("Page d'accueil");
    r = await appel(null, "/api/avis/publics");
    ok(r.j.avis.length === 1 && JSON.stringify(Object.keys(r.j.avis[0]).sort()) === JSON.stringify(["lieu", "nom", "note", "pays", "texte"]), "avis publics : seulement la note, le texte, le nom et le lieu choisis par l'auteur, et son pays pour le drapeau");
    ok(r.j.avis[0].pays === "CI", "avis publics : pays de l'auteur (Côte d'Ivoire par défaut)");
    const ph = await page(nav, "telephone");
    await ph.goto(`${B}/`); await ph.waitForSelector("#avis:not([hidden]) .avis-carte", { timeout: 8000 }).catch(() => {});
    ok(await ph.isVisible("#avis .avis-carte") && /Koffi Y\./.test(await ph.textContent("#avis")) && /IEPP Divo 3/.test(await ph.textContent("#avis")), "la section « Ils utilisent Fichéo » apparaît avec l'avis publié");
    ok(await ph.$("#avis img") === null && /onerror/.test(await ph.textContent("#avis blockquote")) && /★★★★☆/.test(await ph.textContent("#avis .avis-etoiles")), "page d'accueil : texte affiché tel quel (aucune balise exécutée), 4 étoiles");
    ok(await ph.evaluate(() => document.getElementById("avis").previousElementSibling.classList.contains("hero")), "bande des avis placée juste sous le haut de la page");
    const bd = await ph.evaluate(() => ({ cartes: document.querySelectorAll("#avisListe .avis-carte").length, cachees: document.querySelectorAll('#avisListe .avis-carte[aria-hidden="true"]').length,
      anim: getComputedStyle(document.getElementById("avisListe")).animationName, cta: !!document.querySelector("#avis #go3[href='/essai']") }));
    const x1 = await ph.evaluate(() => new DOMMatrix(getComputedStyle(document.getElementById("avisListe")).transform).m41); await sleep(700);
    const x2 = await ph.evaluate(() => new DOMMatrix(getComputedStyle(document.getElementById("avisListe")).transform).m41);
    ok(bd.cartes === 2 && bd.cachees === 1 && bd.anim === "avis-defile" && x2 < x1, "la bande défile (copie cachée aux lecteurs d'écran pour la boucle)");
    ok(bd.cta, "bouton d'inscription sous la bande");
    await ph.click("#avisListe .avis-carte:not([aria-hidden])", { force: true });
    ok(await ph.evaluate(() => document.getElementById("avisBande").classList.contains("arret") && getComputedStyle(document.getElementById("avisListe")).animationPlayState === "paused"
      && document.querySelector("#avisListe .avis-carte.ouvert") !== null), "toucher un avis arrête la bande et l'ouvre en entier");
    await ph.click("#avisTitre");
    ok(await ph.evaluate(() => !document.getElementById("avisBande").classList.contains("arret")), "toucher ailleurs relance la bande");
    ok(await largeur(ph) <= 360 && ph.erreurs.length === 0, "page d'accueil : sans débordement ni erreur");
    const pm = await page(nav, "telephone"); await pm.emulateMedia({ reducedMotion: "reduce" });
    await pm.goto(`${B}/`); await pm.waitForSelector("#avis:not([hidden]) .avis-carte", { timeout: 8000 }).catch(() => {});
    ok(await pm.evaluate(() => document.querySelectorAll("#avisListe .avis-carte").length === 1 && !document.getElementById("avisBande").classList.contains("defile")),
      "téléphone réglé sans animation : la bande reste immobile (à faire glisser au doigt)");

    section("Modification, masquage, retrait");
    await appel(E, "/api/avis", "POST", { note: 3, texte: "Avis modifié après publication.", publication: true, nom: "Koffi Y.", lieu: "" });
    ok(sql("SELECT statut FROM avis WHERE user_id = 'dev:2'")[0].statut === "nouveau" && (await appel(null, "/api/avis/publics")).j.avis.length === 0,
      "avis modifié par l'auteur : il quitte la page d'accueil et revient « à relire »");
    await appel(A, `/api/admin/avis/${av.id}`, "POST", { statut: "publie", enAvant: true });
    ok((await appel(null, "/api/avis/publics")).j.avis.length === 1 && sql(`SELECT ordre FROM avis WHERE id = '${av.id}'`)[0].ordre === 1, "« Publier et mettre en avant »");
    await appel(A, `/api/admin/avis/${av.id}`, "POST", { statut: "masque" });
    ok((await appel(null, "/api/avis/publics")).j.avis.length === 0, "« Masquer » : il disparaît de la page d'accueil");
    const ph2 = await page(nav, "telephone");
    await ph2.goto(`${B}/`); await sleep(1200);
    ok(!(await ph2.isVisible("#avis")), "aucun avis publié : la section reste cachée");
    await appel(A, `/api/admin/avis/${av.id}`, "POST", { statut: "publie" });
    const ex = await appel(E, "/api/me/export");
    ok(ex.j.avis_sur_ficheo && ex.j.avis_sur_ficheo.note === 3 && ex.j.avis_sur_ficheo.statut === "publie", "« Télécharger mes données » contient l'avis");
    await appel(E, "/api/avis", "DELETE");
    ok(sql("SELECT COUNT(*) AS n FROM avis WHERE user_id = 'dev:2'")[0].n === 0 && (await appel(null, "/api/avis/publics")).j.avis.length === 0, "l'auteur retire son avis : effacé, et retiré du site");
    await appel(X, "/api/me", "DELETE", { confirmation: "SUPPRIMER" });
    ok(sql("SELECT COUNT(*) AS n FROM avis WHERE user_id = 'dev:8'")[0].n === 0, "suppression du compte : l'avis est effacé aussi");
    await appel(E, `/api/classes/${id}`, "DELETE", { updatedAt: Date.now() });

    section("Admin : réseau coupé (3G/4G instable)");
    const pr = await page(nav, "telephone", A);
    await pr.goto(`${B}/admin/#/vue`); await pr.waitForSelector("h1");
    let coupe = true, n = 0;
    await pr.route("**/api/admin/avis*", (r) => (coupe ? r.abort("internetdisconnected") : r.continue()));
    await pr.goto(`${B}/admin/#/avis`); await pr.waitForSelector("#reessayer", { timeout: 15000 });
    const msg = await pr.textContent(".alert-error");
    ok(/Pas de connexion avec Fichéo/.test(msg) && !/fetch/i.test(msg), "coupure : message clair en français (jamais « Failed to fetch ») et bouton « Réessayer »");
    coupe = false; await pr.click("#reessayer"); await pr.waitForSelector(".tuiles");
    ok(true, "« Réessayer » affiche les avis une fois le réseau revenu");
    await pr.unroute("**/api/admin/avis*");
    await pr.route("**/api/admin/avis*", (r) => (n++ < 1 ? r.abort("internetdisconnected") : r.continue()));
    await pr.evaluate(() => { location.hash = "#/avis?statut=publie"; }); await pr.waitForSelector(".tuiles");
    ok(n === 2 && pr.erreurs.length === 0, "coupure brève : la lecture est retentée toute seule, sans erreur JavaScript");
  } finally {
    await nav.close();
    fin();
  }
})();
