// Version 3, étape 4 : formule école (prix par classe, au moins 3 classes) et espace directeur seul, payés par le directeur
// en mode test contre l'imitation locale de SasPay (tests/mock-saspay.js). Droits accordés aux enseignants choisis et à
// l'espace directeur après « verify » SUCCESS, une seule fois ; impression des fiches de l'école ; remboursement ; écrans.
// Comptes : dev:1 super-admin, dev:3 directeur (admin le temps du test : le mode test est réservé aux administrateurs),
// dev:4 et dev:5 enseignants. Ne dépend d'aucun autre test.
const { chromium } = require("playwright");
const { B, M, SECRET, J, sleep, sql, suite, session, appel, remiseAZero, sansLimite, page, largeur } = require("./outils");
const { ok, section, fin } = suite("12-formule-ecole");

const finAnnee = (t) => { const d = new Date(t); return Date.UTC(d.getUTCMonth() >= 5 ? d.getUTCFullYear() + 1 : d.getUTCFullYear(), 8, 1); };

(async () => {
  const nav = await chromium.launch();
  try {
    remiseAZero();
    sql("DELETE FROM membres"); sql("DELETE FROM ecoles"); sql("DELETE FROM fiches_debloquees");
    sql("DELETE FROM commandes WHERE user_id IN ('dev:3', 'dev:4', 'dev:5')"); sql("DELETE FROM droits WHERE user_id IN ('dev:3', 'dev:4', 'dev:5')");
    sql("DELETE FROM sessions WHERE user_id IN ('dev:3', 'dev:4', 'dev:5')"); sql("DELETE FROM users WHERE id IN ('dev:3', 'dev:4', 'dev:5')");
    sql("UPDATE offres SET prix_xof = 2000, active = 1 WHERE id = 'ecole'"); sql("UPDATE offres SET prix_xof = 5000, active = 1 WHERE id = 'directeur'");
    const A = await session(1), D = await session(3), T1 = await session(4), T2 = await session(5);
    sansLimite();
    ok((await appel(A, "/api/admin/paiement", "POST", { sandboxCle: "sk_test_imitation_ABCD1234wxyz", sandboxWebhook: SECRET, mode: "sandbox" })).s === 200, "paiement en mode test (imitation locale)");
    const inscrire = (qui, nom, wa, profil) => appel(qui, "/api/me/inscription", "POST", { nom, whatsapp: wa, drena: "Divo", iepp: "Divo 3", secteur: "Boudoukou", cgu: true, typeEcole: "public", profil });
    await inscrire(D, "KONAN Paul", "0701010101", "directeur");
    await inscrire(T1, "KOUADIO Marie", "0702020202", "enseignant");
    await inscrire(T2, "TRAORÉ Awa", "0703030303", "enseignant");
    const code = (await appel(D, "/api/ecole", "POST", { nom: "EPP Les Flamboyants", drena: "Divo", iepp: "Divo 3", secteur: "Boudoukou" })).j.ecole.code;
    const accepter = async () => { for (const m of (await appel(D, "/api/ecole")).j.ecole.demandes) await appel(D, `/api/ecole/membres/${m.id}/accepter`, "POST"); };
    const now = Date.now(), f1 = finAnnee(now), f2 = finAnnee(f1);
    const champ = (table, col, id) => sql(`SELECT ${col} v FROM ${table} WHERE id = '${id}'`)[0].v;
    const sessionDe = (id) => sql(`SELECT saspay_session_id s FROM commandes WHERE id = '${id}'`)[0].s;
    // Une connexion locale gardée ouverte peut être fermée par l'imitation entre deux appels : on réessaie une fois
    const recup = (u) => fetch(u).catch(() => sleep(300).then(() => fetch(u)));
    const dernierMontant = async () => (await (await recup(M + "/__journal")).json()).filter((x) => x.p === "/api/v1/checkout-sessions/" && x.m === "POST").pop().body.amount;
    const payer = async (id) => { await recup(`${M}/__payer?s=${sessionDe(id)}&phone=0500000000&network=orange_ci&webhook=${SECRET}`); await sleep(1500); };

    section("Offres réservées aux directeurs");
    const offres = (await appel(T1, "/api/paiement/offres")).j.offres.map((o) => o.id);
    ok(!offres.includes("ecole") && !offres.includes("directeur") && offres.includes("annee"), "la page Abonnement des enseignants ne propose ni la formule école ni l'espace directeur");
    ok((await appel(A, "/api/paiement/commande", "POST", { offre: "ecole" })).s === 400, "la formule école ne s'achète pas par la page Abonnement");
    ok((await appel(T1, "/api/ecole/formule")).s === 403, "un enseignant n'a pas accès à la formule école");
    let r = await appel(D, "/api/ecole/formule");
    // Prix par classe : 2 000 F, ou celui de la promotion en cours (src/promo.js, annoncée par /api/config)
    const promoE = (await appel(A, "/api/config")).j.promo, PE = promoE && promoE.prixClasse ? promoE.prixClasse : 2000;
    ok(r.s === 200 && r.j.prixClasse === PE && r.j.prixClasseNormal === (PE === 2000 ? null : 2000) && r.j.prixEspace === 5000 && r.j.minClasses === 3 && r.j.finAnnee === f1, "prix par classe 2 000 F, espace directeur 5 000 F, au moins 3 classes, fin au 31 août");
    ok(r.j.verifiee === false && (await appel(D, "/api/ecole/formule", "POST", { offre: "directeur" })).s === 403, "école pas encore vérifiée : pas de paiement");
    for (const T of [T1, T2]) { await appel(T, "/api/ecole/rejoindre", "POST", { code }); await accepter(); }
    sql(`UPDATE users SET abonne_jusqua = ${f1} WHERE id = 'dev:5'`); // TRAORÉ déjà abonnée pour l'année
    r = await appel(D, "/api/ecole/formule");
    const ens = Object.fromEntries(r.j.enseignants.map((x) => [x.nom, x]));
    ok(r.j.verifiee && r.j.enseignants.length === 2 && !ens["KOUADIO Marie"].couvert && ens["TRAORÉ Awa"].couvert, "les 2 enseignants, et qui est déjà couvert cette année");
    ok(r.j.enseignants.every((x) => Object.keys(x).sort().join() === "couvert,id,nom" && /^mb_/.test(x.id)) && !r.t.includes("dev:"), "ni date d'abonnement ni identifiant de compte des enseignants");
    ok(r.j.ouvert === false && (await appel(D, "/api/ecole/formule", "POST", { offre: "directeur" })).s === 503, "mode test : un directeur non administrateur ne peut pas payer");
    sql("UPDATE users SET role = 'admin' WHERE id = 'dev:3'");

    section("Commande de la formule école");
    const ids = r.j.enseignants.map((x) => x.id);
    r = await appel(D, "/api/ecole/formule", "POST", { offre: "ecole", enseignants: ids, moi: false });
    ok(r.s === 400 && /3 classes/.test(r.j.error), "2 classes : refusé (au moins 3 classes)");
    ok((await appel(D, "/api/ecole/formule", "POST", { offre: "ecole", enseignants: [ids[0], "mb_00000000000000000000"], moi: true })).s === 409, "un enseignant qui n'est pas membre : refusé");
    r = await appel(D, "/api/ecole/formule", "POST", { offre: "ecole", enseignants: [ids[0], ids[1], ids[1], "pas-un-id"], moi: true });
    ok(r.s === 400 && !sql("SELECT COUNT(*) n FROM commandes WHERE user_id = 'dev:3'")[0].n, "identifiant invalide : refusé, aucune commande");
    r = await appel(D, "/api/ecole/formule", "POST", { offre: "ecole", enseignants: [ids[0], ids[1], ids[1]], moi: true });
    const cmd = r.j.commande.id;
    ok(r.s === 200 && r.j.commande.montant === 3 * PE && r.j.commande.offre === "Formule école (3 classes)" && /8790\/checkout/.test(r.j.checkoutUrl), "3 classes (doublon ignoré) : 6 000 F, page de paiement SasPay");
    ok(await dernierMontant() === `${3 * PE}.00`, `montant envoyé à SasPay : « ${3 * PE}.00 » (chaîne décimale)`);
    ok((await appel(D, "/api/ecole/formule", "POST", { offre: "ecole", enseignants: [ids[1], ids[0]], moi: true })).j.commande.id === cmd, "double appui : la même commande est réutilisée");
    ok(champ("commandes", "statut", cmd) === "en_attente" && champ("users", "abonne_jusqua", "dev:4") === null, "rien n'est accordé avant le paiement");

    section("Paiement réussi : droits accordés une seule fois");
    await payer(cmd);
    ok(champ("commandes", "statut", cmd) === "payee", "notification SasPay + verify SUCCESS : commande payée");
    ok(champ("users", "abonne_jusqua", "dev:4") === f1, "KOUADIO : année scolaire jusqu'au 31 août");
    ok(champ("users", "abonne_jusqua", "dev:5") === f2, "TRAORÉ (déjà abonnée) : garde ses jours, une année de plus");
    ok(champ("users", "abonne_jusqua", "dev:3") === f1, "le directeur, qui a une classe : année scolaire aussi");
    const idEcole = sql("SELECT id FROM ecoles")[0].id;
    ok(champ("ecoles", "espace_jusqua", idEcole) === f1, "espace directeur jusqu'au 31 août");
    ok(sql(`SELECT COUNT(*) n FROM droits WHERE commande_liee = '${cmd}' AND origine = 'ecole'`)[0].n === 3 && sql(`SELECT COUNT(*) n FROM droits WHERE commande_id = '${cmd}'`)[0].n === 1, "droits notés : 3 enseignants couverts, 1 ligne pour la commande");
    await appel(D, `/api/paiement/commande/${cmd}`); await sleep(500);
    ok(champ("users", "abonne_jusqua", "dev:5") === f2 && champ("ecoles", "espace_jusqua", idEcole) === f1, "deuxième vérification : rien n'est accordé deux fois");
    r = await appel(D, `/api/paiement/commande/${cmd}`);
    ok(r.j.commande.type === "ecole" && r.j.acces.espaceJusqua === f1, "le téléphone du directeur reçoit la fin de l'espace directeur");
    ok((await appel(T1, "/api/me")).j.acces.statut === "abonne", "l'enseignante couverte voit son accès à la prochaine connexion");

    section("Fiches de l'école : espace directeur");
    sql(`UPDATE users SET essai_fin = ${now - 60000}, abonne_jusqua = NULL, fiches_restantes = 3, fiches_jusqua = ${now + 100 * J} WHERE id = 'dev:3'`);
    r = await appel(D, "/api/fiches/debloquer", "POST", { type: "ecole", fiche: `${idEcole}:ecole:1` });
    ok(r.s === 200 && r.j.resultat === "illimite" && r.j.acces.fiches === 3, "espace directeur actif : fiche de l'école imprimable, sans toucher au carnet");
    ok((await appel(D, "/api/impressions", "POST", { type: "ecole", fiche: `${idEcole}:ecole:1` })).j.peutImprimer, "impression enregistrée (pendant l'espace directeur)");
    ok(sql("SELECT pendant FROM impressions WHERE user_id = 'dev:3' ORDER BY id DESC LIMIT 1")[0].pendant === "espace", "statistique : « espace »");

    section("Espace directeur seul");
    r = await appel(D, "/api/ecole/formule", "POST", { offre: "directeur" });
    const cmd2 = r.j.commande.id;
    ok(r.j.commande.montant === 5000 && await dernierMontant() === "5000.00", "5 000 F, quel que soit le nombre d'enseignants");
    await payer(cmd2);
    ok(champ("commandes", "statut", cmd2) === "payee" && champ("ecoles", "espace_jusqua", idEcole) === f2, "payé : l'espace directeur s'ajoute (31 août de l'année suivante)");
    ok(champ("users", "abonne_jusqua", "dev:4") === f1, "les enseignants ne sont pas touchés");

    section("Prix réglé dans l'admin, remboursement");
    const o = (await appel(A, "/api/admin/offres")).j.offres.find((x) => x.id === "ecole");
    ok((await appel(A, "/api/admin/offres/ecole", "POST", { nom: o.nom, prix_xof: 1500, ordre: o.ordre, active: true, mise_en_avant: false })).s === 200
      && (await appel(D, "/api/ecole/formule")).j.prixClasse === 1500, "nouveau prix par classe dans l'admin : appliqué à la prochaine commande");
    await appel(A, "/api/admin/offres/ecole", "POST", { nom: o.nom, prix_xof: 2000, ordre: o.ordre, active: true, mise_en_avant: false });
    sql(`UPDATE users SET abonne_jusqua = ${f1} WHERE id = 'dev:3'`);
    r = await appel(A, `/api/admin/commandes/${cmd}/rembourser`, "POST", { motif: "Test du remboursement" });
    ok(r.s === 200, "remboursement de la formule école");
    ok(champ("users", "abonne_jusqua", "dev:4") <= Date.now(), "KOUADIO perd l'année offerte");
    ok(champ("users", "abonne_jusqua", "dev:5") === f1, "TRAORÉ retrouve sa propre année");
    ok(champ("ecoles", "espace_jusqua", idEcole) === f2 - (f1 - sql(`SELECT debut v FROM droits WHERE commande_id = '${cmd}'`)[0].v), "l'espace directeur perd la durée de la formule école, garde l'espace payé à part");
    ok((await appel(A, `/api/admin/commandes/${cmd}/rembourser`, "POST", { motif: "Encore" })).s === 409, "un seul remboursement");
    const vue = (await appel(A, "/api/admin/ecoles")).j.ecoles[0];
    ok(vue.espaceJusqua === champ("ecoles", "espace_jusqua", idEcole), "admin, onglet Écoles : fin de l'espace directeur");

    section("Écrans du directeur (téléphone)");
    let p = await page(nav, "telephone", D);
    await p.goto(B + `/app/#/paiement/${cmd2}`); await p.waitForSelector("text=Merci, c’est payé !");
    ok(await p.getAttribute("#retourPaiement", "href") === "#/ecole" && /Mon école/.test(await p.textContent("#retourPaiement")), "après le paiement : le lien du haut ramène à Mon école");
    await p.goto(B + "/app/#/ecole"); await p.waitForSelector("#ouvrirFormule");
    ok(/Espace directeur actif/.test(await p.textContent("#ouvrirFormule")), "Mon école : carte « Formule école », espace actif");
    await p.click("#ouvrirFormule"); await p.waitForSelector("#payerEcole");
    const coches = await p.$$("[data-ens]");
    ok(coches.length === 2 && await p.isChecked("[data-ens] >> nth=0") !== await p.isChecked("[data-ens] >> nth=1"), "les enseignants, cochés sauf celle déjà couverte");
    ok(await p.isDisabled("#payerEcole") && /commence à 3 classes/.test(await p.textContent("#minimum")), "moins de 3 classes : bouton grisé, explication");
    for (const c of coches) if (!(await c.isChecked())) await c.check();
    await p.check("#moi");
    ok(/3 classes/.test(await p.textContent("#nbClasses")) && new RegExp(String(3 * PE).replace(/(\d)(\d{3})$/, "$1\\s$2") + "\\sF").test(await p.textContent("#montant")) && !(await p.isDisabled("#payerEcole")), "3 classes : 6 000 F, bouton actif");
    ok(await largeur(p) <= 360 && p.erreurs.length === 0, "écran sans débordement ni erreur JavaScript" + (p.erreurs.length ? " : " + p.erreurs.join(" | ") : ""));
    await Promise.all([p.waitForURL(/8790\/checkout/), p.click("#payerEcole")]);
    ok(true, "« Payer » ouvre la page de paiement SasPay");
    await p.context().close();
    // Plus d'espace, essai fini : la fiche de l'école est verrouillée et renvoie vers la formule
    sql(`UPDATE ecoles SET espace_jusqua = ${now - 1000}`);
    p = await page(nav, "telephone", D);
    await p.goto(B + "/app/#/ecole/fiche/fin"); await p.waitForSelector("#fiche");
    ok(await p.evaluate(() => document.body.classList.contains("print-locked")) && await p.isVisible("a[href='#/ecole/formule']"), "sans espace directeur : fiche en aperçu, « Débloquer l’impression » mène à la formule école");
    await p.context().close();
  } catch (e) {
    ok(false, "erreur inattendue : " + (e && e.stack || e));
  } finally {
    sql("UPDATE users SET role = 'user' WHERE id = 'dev:3'");
    await nav.close();
    fin();
  }
})();
