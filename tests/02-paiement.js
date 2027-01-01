// Paiement SasPay en mode test, contre l'imitation locale (tests/mock-saspay.js, formes de l'OpenAPI officielle).
// Scénarios : réglages chiffrés, succès, échec, attente, abandon (session expirée, 72 h), retour sans paiement,
// double notification, webhook seul, tâche planifiée, signature, ancienne page, refus de expires_at, facture.
// Formules : année scolaire (fin au 31 août) et, pour les abonnés, fiches toutes prêtes jusqu'à la fin du trimestre (le carnet n'est plus vendu).
const { chromium } = require("playwright");
const crypto = require("crypto");
const { B, M, SECRET, J, sleep, sql, suite, session, appel, remiseAZero, page } = require("./outils");
const { ok, section, fin } = suite("02-paiement");

(async () => {
  const nav = await chromium.launch();
  try {
    // Base locale propre pour le paiement
    for (const t of ["commandes", "droits", "reglages", "webhooks_recus", "journal_admin", "rate"]) sql(`DELETE FROM ${t}`);
    remiseAZero();
    const A = await session(1), E = await session(2);
    const admin = await page(nav, "telephone", A);
    const abonneJusqua = (id) => sql(`SELECT abonne_jusqua a FROM users WHERE id = '${id}'`)[0].a;
    const nouvelleCommande = async (offre) => (await appel(A, "/api/paiement/commande", "POST", { offre })).j.commande.id;
    const sessionDe = (id) => sql(`SELECT saspay_session_id s FROM commandes WHERE id = '${id}'`)[0].s;
    const statutDe = (id) => sql(`SELECT statut FROM commandes WHERE id = '${id}'`)[0].statut;
    const fichesDe = (id) => sql(`SELECT fiches_restantes f FROM users WHERE id = '${id}'`)[0].f;
    // Fin de l'année scolaire attendue (règle du cahier des charges, écrite ici indépendamment du serveur)
    const finAnnee = (t) => { const d = new Date(t); return Date.UTC(d.getUTCMonth() >= 5 ? d.getUTCFullYear() + 1 : d.getUTCFullYear(), 8, 1); };
    sql("UPDATE users SET fiches_restantes = 0, fiches_jusqua = NULL"); sql("DELETE FROM fiches_debloquees");

    section("Réglages SasPay (admin)");
    await admin.goto(B + "/admin/#/paiement"); await admin.waitForSelector("#fPaiement");
    ok(await admin.isVisible(".testbar"), "bandeau MODE TEST affiché");
    await admin.fill("[name=sandboxCle]", "pas-une-cle"); await admin.click("#fPaiement button[type=submit]"); await sleep(500);
    ok((await admin.textContent("#f-sandboxCle .err")).includes("sk_test_"), "clé mal formée refusée par le serveur");
    await admin.fill("[name=sandboxCle]", "sk_test_imitation_ABCD1234wxyz"); await admin.fill("[name=sandboxWebhook]", SECRET);
    await admin.click("#fPaiement button[type=submit]"); await admin.waitForSelector(".etat-cle.ok"); await sleep(300);
    const brut = sql("SELECT valeur FROM reglages WHERE cle LIKE 'saspay.%'");
    ok(brut.length === 2 && brut.every((r) => r.valeur.startsWith("v1.") && !r.valeur.includes("ABCD1234") && !r.valeur.includes("whsec")), "clé et secret enregistrés CHIFFRÉS en base");
    const vue = (await appel(A, "/api/admin/paiement")).j;
    ok(vue.cles.sandbox.cle === "sk_test_••••wxyz" && !JSON.stringify(vue).includes("ABCD1234"), "le navigateur ne reçoit que la clé masquée");
    await admin.click(".tester[data-mode=sandbox]");
    await admin.waitForFunction(() => /réussie|refusée|répond/.test(document.querySelector(".resultat[data-mode=sandbox]").textContent));
    ok((await admin.textContent(".resultat[data-mode=sandbox]")).includes("Connexion réussie"), "« Tester la connexion » réussit");
    ok((await appel(A, "/api/admin/paiement", "POST", { mode: "live", confirmation: "REEL" })).s === 400, "passage en réel refusé sans clé réelle");

    section("Mode test : réservé aux administrateurs");
    ok((await appel(E, "/api/paiement/offres")).j.ouvert === false, "un enseignant ne voit pas de bouton Payer en mode test");
    ok((await appel(E, "/api/paiement/commande", "POST", { offre: "annee" })).s === 503, "… et ne peut pas créer de commande");
    // Prix de l'année : 2 500 F, ou celui de la promotion en cours (src/promo.js, annoncée par /api/config)
    const promo = (await appel(A, "/api/config")).j.promo, PA = promo ? promo.prix : 2500, PAre = new RegExp(String(PA).replace(/(\d)(\d{3})$/, "$1\\s$2"));
    const lesOffres = (await appel(A, "/api/paiement/offres")).j;
    ok(lesOffres.offres.map((o) => `${o.id}:${o.type}:${o.prix_xof}:${o.fiches}`).join(",") === `annee:annee_scolaire:${PA}:0`,
      "non abonné : seule l'année scolaire est proposée (ni carnet, ni fiches de leçon, ni fiches toutes prêtes)");
    ok((await appel(A, "/api/paiement/commande", "POST", { offre: "pretes_trimestre" })).s === 400 && (await appel(A, "/api/paiement/commande", "POST", { offre: "carnet10" })).s === 400,
      "non abonné : fiches toutes prêtes refusées (il faut d'abord l'année), carnet plus vendu");
    ok(lesOffres.finAnnee === finAnnee(Date.now()), "date de fin de l'année scolaire annoncée par le serveur");
    ok((await appel(A, "/api/paiement/commande", "POST", { offre: "mois" })).s === 400 && (await appel(A, "/api/paiement/commande", "POST", { offre: "an" })).s === 400,
      "anciennes formules (1 mois, 1 an) : plus possibles à acheter");
    ok((await appel(A, "/api/paiement/commande", "POST", { offre: "inexistante" })).s === 400, "formule inconnue refusée");
    ok((await appel(A, "/api/paiement/commande", "POST", { offre: "annee", montant: 1 })).s === 200 &&
      (await (await fetch(M + "/__journal")).json()).filter((x) => x.p === "/api/v1/checkout-sessions/").pop().body.amount === `${PA}.00`,
      "le montant vient du serveur, jamais du navigateur (montant envoyé ignoré)");
    sql("UPDATE commandes SET statut = 'echouee'");

    section("Échec puis succès (page de paiement)");
    await admin.goto(B + "/app/#/abonnement"); await admin.waitForSelector("#modeTest .alert");
    await admin.waitForFunction(() => /Payer/.test(document.querySelector("#payer").textContent));
    const ecran = await admin.textContent("#offres");
    ok(/Année scolaire/.test(ecran) && PAre.test(ecran) && (!promo || /2\s500/.test(ecran)) && !/Carnet/.test(ecran) && /31 août 2027/.test(ecran) && !/1\s000/.test(ecran),
      "écran des formules : année scolaire (jusqu'au 31 août 2027), plus de carnet ni d'ancien prix");
    ok(PAre.test(await admin.textContent("#payer")), "l'année scolaire est choisie d'avance");
    ok(/#144\*82#/.test(await admin.textContent(".consigne-om")) && /option 2/.test(await admin.textContent(".consigne-om")), "Orange Money : consigne #144*82#, option 2, sous le bouton Payer");
    await Promise.all([admin.waitForURL(/8790\/checkout/), admin.click("#payer")]);
    const cree = (await (await fetch(M + "/__journal")).json()).filter((x) => x.p === "/api/v1/checkout-sessions/" && x.m === "POST").pop().body;
    ok(cree.amount === `${PA}.00` && cree.currency === "XOF" && cree.country === "CI" && cree.fee_charge_mode === "DEDUCTED" && cree.expires_at,
      "session créée : montant en texte décimal, XOF, CI, frais déduits, validité limitée");
    const urlPaiement = admin.url();
    const cmd = sql("SELECT id FROM commandes WHERE statut = 'en_attente' ORDER BY cree_le DESC LIMIT 1")[0].id;
    await admin.goto(urlPaiement + "?phone=0700000001");
    ok((await admin.textContent("#etat")) === "FAILED", "paiement refusé (numéro finissant par 1)");
    await admin.goto(B + "/app/#/paiement/" + cmd); await admin.waitForSelector("#etatPaiement h1"); await sleep(1200);
    ok(await admin.isVisible("text=Reprendre le paiement"), "retour dans Fichéo après l'échec : « Reprendre le paiement » proposé");
    ok(abonneJusqua("dev:1") === null, "après l'échec : aucun accès accordé");
    ok(sql(`SELECT motif_echec FROM commandes WHERE id = '${cmd}'`)[0].motif_echec === "Solde insuffisant", "raison de l'échec donnée par SasPay enregistrée pour l'admin");
    const avant = Date.now();
    await admin.goto(urlPaiement + "?phone=0700000000&network=wave_ci"); await admin.waitForURL(/8787\/app\/#\/paiement\//);
    await admin.waitForSelector("text=Merci, c’est payé", { timeout: 15000 });
    const u1 = abonneJusqua("dev:1");
    ok(u1 === finAnnee(avant) && u1 === Date.UTC(2027, 8, 1), "succès : accès jusqu'au 31 août qui suit (année scolaire)");
    ok((await admin.textContent("#etatPaiement")).includes("31/08/2027"), "l'enseignant voit « jusqu'au 31/08/2027 »");
    const c1 = sql(`SELECT statut, moyen, saspay_transaction_id tx FROM commandes WHERE id = '${cmd}'`)[0];
    ok(c1.statut === "payee" && c1.moyen === "WAVE", "commande payée, moyen Wave enregistré");

    section("Notifications (webhooks)");
    const st = (await (await fetch(`${M}/__webhook?event=transaction.success&tx=${c1.tx}&secret=${SECRET}`)).json()).status;
    await sleep(1000);
    ok(st === 200 && sql(`SELECT COUNT(*) n FROM droits WHERE commande_id = '${cmd}'`)[0].n === 1 && abonneJusqua("dev:1") === u1,
      "double notification : l'accès n'est accordé qu'UNE fois");
    ok((await (await fetch(`${M}/__webhook?event=transaction.success&tx=${c1.tx}&secret=mauvais_secret_123`)).json()).status === 401, "mauvaise signature : refusé");
    const corps = JSON.stringify({ event: "transaction.success", data: { id: c1.tx } }), vieux = String(Math.floor(Date.now() / 1000) - 400);
    const sig = crypto.createHmac("sha256", SECRET).update(`${vieux}.${corps}`).digest("hex");
    ok((await fetch(B + "/api/saspay/webhook/sandbox", { method: "POST", headers: { "x-webhook-signature": sig, "x-webhook-timestamp": vieux }, body: corps })).status === 401,
      "notification de plus de 5 minutes : refusée (rejeu impossible)");
    ok((await fetch(B + "/api/saspay/webhook/sandbox", { method: "POST", body: corps })).status === 401, "notification sans signature : refusée");
    ok((await (await fetch(`${M}/__webhook?event=webhook.test&secret=${SECRET}`)).json()).status === 200, "événement webhook.test accepté");
    ok((await fetch(B + "/api/saspay/webhook/live", { method: "POST", body: "{}" })).status === 503, "webhook réel non configuré : refusé");

    section("Webhook seul, double appui, tâche planifiée");
    const op = (await appel(A, "/api/paiement/offres")).j.offres.find((o) => o.id === "pretes_trimestre");
    ok(op && op.prix_xof === 2500 && op.fin === Date.UTC(2027, 2, 1), "abonné : fiches toutes prêtes proposées, 2 500 F, jusqu'au 28 février 2027");
    const c2 = await nouvelleCommande("pretes_trimestre"), c2b = await nouvelleCommande("pretes_trimestre");
    ok(c2 === c2b, "double appui sur « Payer » : une seule commande");
    const tx2 = await (await fetch(`${M}/__payer?s=${sessionDe(c2)}&phone=0500000000&network=orange_ci&webhook=${SECRET}`)).json(); await sleep(1500);
    ok(tx2.webhook === 200 && statutDe(c2) === "payee", "enseignant pas revenu : la notification suffit à retrouver et vérifier la commande");
    ok(sql("SELECT pretes_jusqua j FROM users WHERE id = 'dev:1'")[0].j === Date.UTC(2027, 2, 1) && abonneJusqua("dev:1") === u1,
      "fiches toutes prêtes payées : jusqu'au 28 février 2027, la date de l'année scolaire ne bouge pas");
    ok((await appel(A, "/api/paiement/offres")).j.offres.find((o) => o.id === "pretes_trimestre").fin === Date.UTC(2027, 5, 1), "2e trimestre payé : le prochain achat va jusqu'au 31 mai 2027 (3e trimestre)");
    sql("DELETE FROM rate");
    // Rachat de l'année scolaire par un abonné : la fin part de la date de fin actuelle (31 août 2027 → 31 août 2028)
    const cy = await nouvelleCommande("annee");
    await fetch(`${M}/__payer?s=${sessionDe(cy)}&phone=0500000000&network=orange_ci&webhook=${SECRET}`); await sleep(1500);
    const u2 = abonneJusqua("dev:1");
    ok(statutDe(cy) === "payee" && u2 === Date.UTC(2028, 8, 1), "abonné qui rachète l'année scolaire : accès jusqu'au 31 août 2028");
    const dy = sql(`SELECT debut, fin FROM droits WHERE commande_id = '${cy}'`)[0];
    ok(dy.debut === u1 && dy.fin === u2, "la période ajoutée est enregistrée (du 31 août 2027 au 31 août 2028)");
    sql("DELETE FROM rate");
    const c3 = await nouvelleCommande("annee");
    await fetch(`${M}/__payer?s=${sessionDe(c3)}&phone=0100000000&network=mtn_ci`);
    await fetch(B + "/cdn-cgi/handler/scheduled?cron=*/10+*+*+*+*"); await sleep(2000);
    ok(statutDe(c3) === "payee", "ni retour ni notification : la tâche des 10 minutes valide le paiement");
    ok(abonneJusqua("dev:1") === Date.UTC(2029, 8, 1), "année scolaire ajoutée (31 août 2029)");

    section("Attente, abandon, retour sans paiement");
    const c4 = await nouvelleCommande("annee");
    await fetch(`${M}/__payer?s=${sessionDe(c4)}&phone=0700000009`);
    ok((await appel(A, "/api/paiement/commande/" + c4)).j.commande.statut === "en_attente", "paiement en attente (numéro finissant par 9) : aucun accès");
    await fetch(`${M}/__expirer?s=${sessionDe(c4)}`);
    ok((await appel(A, "/api/paiement/commande/" + c4)).j.commande.statut === "echouee", "page de paiement expirée : commande close");
    const u3 = abonneJusqua("dev:1");
    ok(u3 === Date.UTC(2029, 8, 1), "les droits ne bougent pas pour un paiement non abouti");
    const c5 = await nouvelleCommande("annee");
    await admin.goto(`${B}/app/?paiement=${c5}`); await admin.waitForSelector("#etatPaiement h1"); await sleep(1200);
    ok(/Vérification du paiement/.test(await admin.textContent("#etatPaiement")) && abonneJusqua("dev:1") === u3,
      "retour dans Fichéo sans avoir payé : « vérification », aucun accès");
    sql(`UPDATE commandes SET cree_le = cree_le - ${25 * 3600_000} WHERE id = '${c5}'`);
    await admin.goto(B + "/app/#/"); await admin.goto(`${B}/app/#/paiement/${c5}`); await sleep(1500);
    ok(await admin.isVisible("text=Paiement non terminé") && !(await admin.isVisible("text=Reprendre le paiement")),
      "commande de plus de 24 heures : « Payer à nouveau » au lieu de l'ancienne page");
    sql(`UPDATE commandes SET cree_le = cree_le - ${80 * 3600_000} WHERE id = '${c5}'`);
    await fetch(B + "/cdn-cgi/handler/scheduled?cron=*/10+*+*+*+*"); await sleep(1500);
    ok(statutDe(c5) === "echouee", "abandon : après 72 h, la commande est close automatiquement");

    section("Cas particuliers SasPay");
    sql("UPDATE commandes SET statut = 'echouee' WHERE statut = 'en_attente'");
    const c6 = await nouvelleCommande("annee");
    await fetch(`${M}/__payer?s=${sessionDe(c6)}&phone=0565107151&webhook=${SECRET}&sanslien=1`); await sleep(1500);
    ok(sql("SELECT resultat FROM webhooks_recus ORDER BY id DESC LIMIT 1")[0].resultat === "commande:en_attente",
      "échec non relié à la page de paiement : commande retrouvée par sa description");
    await fetch(`${M}/__payer?s=${sessionDe(c6)}&phone=0565107150&webhook=${SECRET}`); await sleep(1500);
    ok(statutDe(c6) === "payee", "… puis le paiement réussi suivant est bien validé");
    await fetch(M + "/__option?refuse_exp=1");
    const r7 = await appel(A, "/api/paiement/commande", "POST", { offre: "annee" });
    await fetch(M + "/__option?refuse_exp=0");
    ok(r7.s === 200 && r7.j.checkoutUrl, "si SasPay refusait la durée de validité : le paiement démarre quand même");

    section("Facture et confidentialité");
    const f = await fetch(B + `/api/me/paiements/${cmd}/facture`, { headers: { cookie: A } });
    ok(f.status === 200 && f.headers.get("content-type") === "application/pdf", "facture SasPay (PDF) téléchargée via le serveur");
    ok((await appel(E, `/api/me/paiements/${cmd}/facture`)).s === 404, "un autre enseignant ne peut pas voir cette facture");
    ok((await appel(E, `/api/paiement/commande/${cmd}`)).s === 404, "ni cette commande");
    ok(!JSON.stringify(await (await fetch(M + "/__journal")).json()).includes("ABCD1234"), "la clé complète n'apparaît dans aucun journal");
    ok(sql("SELECT COUNT(*) n FROM journal_admin WHERE detail LIKE '%ABCD1234%' OR detail LIKE '%whsec%'")[0].n === 0, "journal admin sans aucun secret");
    section("Date de fin de l'année scolaire (règle du serveur)");
    const { finAnneeScolaire } = await import("../src/carnet.js");
    const cas = [["2026-12-15", "2027-09-01"], ["2027-01-10", "2027-09-01"], ["2027-05-31T23:00:00Z", "2027-09-01"], ["2027-06-01", "2028-09-01"],
      ["2027-08-31T12:00:00Z", "2028-09-01"], ["2027-09-01", "2028-09-01"], ["2027-10-05", "2028-09-01"]];
    ok(cas.every(([d, f]) => finAnneeScolaire(Date.parse(d)) === Date.parse(f + "T00:00:00Z")),
      "achat en décembre, janvier ou mai : 31 août qui suit ; du 1er juin au 31 août : 31 août de l'année suivante ; septembre et après : 31 août suivant");
    ok(admin.erreurs.length === 0, "aucune erreur JavaScript " + admin.erreurs.join(" | "));
  } catch (e) {
    ok(false, "le test s'est arrêté : " + e.message.split("\n")[0]);
  } finally {
    await nav.close();
    fin();
  }
})();
