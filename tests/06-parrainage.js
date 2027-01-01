// Parrainage : lien personnel, essai plus long pour le collègue invité, jours offerts au parrain
// seulement après un paiement confirmé, une seule fois, retirés si le paiement est remboursé, plafond, réglages admin.
// Réservé aux parrains qui ont payé : sinon les jours sont « en attente » et donnés au premier paiement du parrain.
// Parrain = dev:2 (enseignant), filleul = dev:1 (admin : seul compte qui peut payer en mode test).
const { chromium } = require("playwright");
const { B, M, SECRET, J, sleep, sql, suite, session, appel, remiseAZero, page } = require("./outils");
const { ok, section, fin } = suite("06-parrainage");

(async () => {
  const nav = await chromium.launch();
  try {
    for (const t of ["commandes", "droits", "parrainages", "journal_admin", "rate", "webhooks_recus"]) sql(`DELETE FROM ${t}`);
    sql("DELETE FROM reglages WHERE cle LIKE 'parrainage.%'");
    remiseAZero();
    const A = await session(1), E = await session(2);
    const jusqua = (id) => sql(`SELECT abonne_jusqua a FROM users WHERE id = '${id}'`)[0].a;
    const lien = () => sql("SELECT * FROM parrainages WHERE filleul_id = 'dev:1'")[0];
    const desinscrire = () => sql("UPDATE users SET nom = NULL, whatsapp = NULL, cgu_at = NULL, essai_fin = NULL, source = NULL WHERE id = 'dev:1'");
    await appel(A, "/api/admin/paiement", "POST", { sandboxCle: "sk_test_imitation_ABCD1234wxyz", sandboxWebhook: SECRET, mode: "sandbox" });

    section("Lien personnel");
    const p1 = (await appel(E, "/api/me/parrainage")).j;
    ok(p1.actif && /^[A-HJKMNP-Z2-9]{6}$/.test(p1.code) && p1.lien.endsWith("/?p=" + p1.code + "&v=2"), `chaque enseignant a un code lisible et un lien (${p1.code})`);
    ok((await appel(E, "/api/me/parrainage")).j.code === p1.code, "le code ne change pas d'une visite à l'autre");
    ok(p1.essaiTotal === 18 && p1.essaiJours === 14 && p1.joursMois === 30 && p1.joursAn === 60, "règles de départ : 18 jours d'essai pour l'invité (14 + 4), 1 mois au parrain pour un carnet, 2 pour l'année scolaire");
    ok((await appel(A, "/api/parrainage/code/ZZZZZZ")).j.valide === false, "code inconnu : refusé");
    ok((await appel(E, `/api/parrainage/code/${p1.code}`)).j.valide === false, "son propre code : refusé");
    ok((await appel(A, `/api/parrainage/code/${p1.code}`)).j.valide === true, "code d'un collègue : accepté");

    section("Inscription du collègue invité");
    desinscrire();
    await appel(A, "/api/me/inscription", "POST", { nom: "TEST Filleul", whatsapp: "05 00 00 00 02", drena: "Divo", iepp: "Divo 3", secteur: "Boudoukou", cgu: true, typeEcole: "public", parrain: p1.code });
    ok(!lien() && Math.abs(sql("SELECT essai_fin e FROM users WHERE id = 'dev:1'")[0].e - Date.now() - 14 * J) < 60000,
      "même numéro WhatsApp que le parrain : pas de parrainage, essai normal de 14 jours");
    desinscrire();
    const p = await page(nav, "telephone", A);
    await p.goto(`${B}/?p=${p1.code.toLowerCase()}`); await sleep(300);
    await p.goto(B + "/app/"); await p.waitForSelector("#bienvenue");
    await p.waitForSelector("#invitation:not([hidden])", { timeout: 5000 }).catch(() => {});
    ok(/18 jours au lieu de 14/.test(await p.textContent("#invitation")) && /18 jours/.test(await p.textContent("#sousTitre")),
      "arrivé par le lien : « Un collègue vous a invité », essai de 18 jours annoncé");
    await p.fill("[name=nom]", "KONÉ Fatou"); await p.fill("[name=whatsapp]", "07 11 22 33 44"); await p.fill("[name=drena]", "Divo"); await p.fill("[name=iepp]", "Divo 3"); await p.fill("[name=secteur]", "Boudoukou"); await p.check("[name=cgu]"); await p.click('[data-type-ecole="prive"]');
    await p.click("#bienvenue button[type=submit]"); await p.waitForSelector(".toast:not([hidden])"); await sleep(300);
    const essai = sql("SELECT essai_fin e FROM users WHERE id = 'dev:1'")[0].e;
    ok(lien() && lien().parrain_id === "dev:2" && lien().statut === "inscrit", "le serveur enregistre qui a invité ce collègue");
    ok(Math.abs(essai - Date.now() - 18 * J) < 60000 && /18 jours/.test(await p.textContent("#toast")), "le collègue invité a 18 jours d'essai");
    ok(jusqua("dev:2") === null, "une simple inscription ne rapporte rien au parrain");
    ok(await p.evaluate(() => localStorage.getItem("ficheo:parrain")) === null, "le code est effacé du téléphone après l'inscription");
    await appel(A, "/api/me/inscription", "POST", { nom: "KONÉ Fatou", whatsapp: "07 11 22 33 44", drena: "Divo", iepp: "Divo 3", secteur: "Boudoukou", cgu: true, typeEcole: "public", parrain: "ABCDEF" });
    ok(lien().parrain_id === "dev:2" && sql("SELECT essai_fin e FROM users WHERE id = 'dev:1'")[0].e === essai, "renvoyer le formulaire ne change ni le parrain ni l'essai");

    section("Mon compte du parrain");
    const q = await page(nav, "telephone", E);
    await q.goto(B + "/app/#/parrainage"); await q.waitForSelector("#parrainage:not([hidden]) .parrain-stats");
    const carte = await q.textContent("#parrainage");
    ok(carte.includes(p1.lien) && /1\s*collègue inscrit/.test(carte) && /0\s*abonné/.test(carte), "carte « Inviter des collègues » : lien et nombre d'inscrits");
    const partage = decodeURIComponent(await q.getAttribute("#partagerParrain", "href"));
    ok(partage.startsWith("https://wa.me/?text=") && partage.includes(p1.lien) && !/\d\s?000|F CFA|abonnement|prix/i.test(partage),
      "message WhatsApp prêt : un message d'aide avec le lien, sans prix ni abonnement");
    ok(q.erreurs.length === 0, "aucune erreur JavaScript " + q.erreurs.join(" | "));

    section("Récompense après un paiement confirmé");
    const commande = async (offre) => (await appel(A, "/api/paiement/commande", "POST", { offre })).j.commande.id;
    const payer = async (id) => {
      const s = sql(`SELECT saspay_session_id s FROM commandes WHERE id = '${id}'`)[0].s;
      await fetch(`${M}/__payer?s=${s}&phone=0700000000&network=wave_ci&webhook=${SECRET}`);
      for (let i = 0; i < 30 && sql(`SELECT statut FROM commandes WHERE id = '${id}'`)[0].statut !== "payee"; i++) await sleep(300);
      await sleep(500);
    };
    // Formule courte (joursMois) : fiches toutes prêtes au trimestre, réservée aux abonnés (le carnet n'est plus vendu) ;
    // le collègue est abonné ici sans paiement (aucune récompense pour cela)
    sql(`UPDATE users SET abonne_jusqua = ${Date.UTC(2027, 8, 1)}, pretes_jusqua = NULL WHERE id = 'dev:1'`);
    const c1 = await commande("pretes_trimestre");
    const echec = sql(`SELECT saspay_session_id s FROM commandes WHERE id = '${c1}'`)[0].s;
    await fetch(`${M}/__payer?s=${echec}&phone=0700000001&webhook=${SECRET}`); await sleep(1200);
    ok(jusqua("dev:2") === null && lien().statut === "inscrit", "paiement refusé : rien pour le parrain");
    await payer(c1);
    ok(jusqua("dev:2") === null && lien().statut === "attente" && lien().jours === 30 && lien().commande_id === c1,
      "parrain qui n'a jamais payé : les 30 jours sont mis en attente, rien n'est ajouté à son accès");
    ok(sql("SELECT COUNT(*) n FROM droits WHERE user_id = 'dev:2' AND origine = 'parrainage'")[0].n === 0, "aucune période « Parrainage » tant qu'il n'a pas payé");
    const ma = (await appel(E, "/api/me/parrainage")).j;
    ok(ma.joursAttente === 30 && ma.joursGagnes === 0 && ma.abonnes === 1 && ma.aPaye === false, "Mon compte : 1 abonné, 30 jours en attente, 0 jour gagné");
    await q.goto(B + "/app/#/compte"); await q.goto(B + "/app/#/parrainage"); await q.reload(); await q.waitForSelector("#parrainAttente");
    ok(/30 jours vous attendent/.test(await q.textContent("#parrainAttente")) && /si vous avez vous-même payé une formule/.test(await q.textContent("#parrainage")),
      "carte « Inviter des collègues » : « 30 jours vous attendent », dès votre premier paiement");
    // Le parrain paie à son tour (compte de test autorisé à payer en mode test le temps de ce paiement) : les jours lui sont donnés
    sql("UPDATE users SET role = 'admin' WHERE id = 'dev:2'");
    sql(`UPDATE users SET abonne_jusqua = ${Date.now() + 8000}, pretes_jusqua = NULL WHERE id = 'dev:2'`); // abonné quelques secondes : peut prendre la formule courte
    const cp = (await appel(E, "/api/paiement/commande", "POST", { offre: "pretes_trimestre" })).j.commande.id;
    const avant = Date.now();
    await payer(cp);
    sql("UPDATE users SET role = 'user', pretes_jusqua = NULL WHERE id = 'dev:2'"); // la formule du parrain ne doit pas servir aux autres tests
    ok(Math.abs(jusqua("dev:2") - avant - 30 * J) < 60000, "premier paiement du parrain : les 30 jours en attente s'ajoutent à son accès, tout seuls");
    ok(lien().statut === "recompense" && lien().jours === 30 && lien().commande_id === c1, "parrainage marqué récompensé");
    ok((await appel(E, "/api/me/parrainage")).j.joursAttente === 0, "plus rien en attente");
    ok(sql("SELECT COUNT(*) n FROM droits WHERE user_id = 'dev:2' AND origine = 'parrainage'")[0].n === 1, "période d'accès « Parrainage » visible dans l'admin");
    const fin1 = jusqua("dev:2");
    await payer(await commande("annee"));
    ok(jusqua("dev:2") === fin1, "deuxième paiement du même collègue : pas de seconde récompense");
    const m = (await appel(E, "/api/me/parrainage")).j;
    ok(m.inscrits === 1 && m.abonnes === 1 && m.joursGagnes === 30, "Mon compte du parrain : 1 inscrit, 1 abonné, 30 jours gagnés");

    section("Remboursement, plafond");
    ok((await appel(A, `/api/admin/commandes/${c1}/rembourser`, "POST", { motif: "Test remboursement" })).s === 200, "paiement du collègue marqué remboursé");
    ok(jusqua("dev:2") <= Date.now() + 60000 && lien().statut === "annule", "les jours offerts au parrain sont retirés");
    ok(JSON.parse(sql("SELECT detail FROM journal_admin WHERE action = 'commande:rembourser' ORDER BY id DESC LIMIT 1")[0].detail).jours_retires === 30, "le retrait est noté dans le journal");
    // Année scolaire achetée par le collègue : 60 jours pour le parrain
    sql("UPDATE parrainages SET statut = 'inscrit', commande_id = NULL, jours = NULL, droit_id = NULL WHERE filleul_id = 'dev:1'");
    const avantAn = Math.max(Date.now(), jusqua("dev:2") || 0);
    await payer(await commande("annee"));
    ok(lien().statut === "recompense" && lien().jours === 60 && Math.abs(jusqua("dev:2") - avantAn - 60 * J) < 60000, "année scolaire achetée par le collègue : 60 jours offerts au parrain");
    ok((await appel(E, "/api/admin/parrainage", "POST", { actif: true, joursMois: 30, joursAn: 60, bonusEssai: 4, plafond: 20 })).s === 403, "un enseignant ne peut pas changer les règles");
    ok((await appel(A, "/api/admin/parrainage", "POST", { actif: true, joursMois: -5, joursAn: 60, bonusEssai: 4, plafond: 20 })).s === 400, "valeur impossible refusée par le serveur");
    ok((await appel(A, "/api/admin/parrainage", "POST", { actif: true, joursMois: 30, joursAn: 60, bonusEssai: 4, plafond: 20 })).s === 200, "plafond réglé à 20 jours par l'admin");
    sql("UPDATE parrainages SET statut = 'inscrit', commande_id = NULL, jours = NULL, droit_id = NULL WHERE filleul_id = 'dev:1'");
    const fin2 = jusqua("dev:2");
    sql("UPDATE users SET pretes_jusqua = NULL WHERE id = 'dev:1'");
    await payer(await commande("pretes_trimestre"));
    ok(jusqua("dev:2") === fin2 && lien().statut === "plafond", "plafond dépassé : pas de jours offerts, noté « plafond atteint »");

    section("Admin");
    const ad = await page(nav, "ordinateur", A);
    await ad.goto(B + "/admin/#/parrainage"); await ad.waitForSelector("#fParrainage");
    const t = await ad.textContent("main");
    ok(t.includes("YAO Koffi") && t.includes("KONÉ Fatou") && t.includes("plafond atteint"), "onglet Parrainage : meilleurs parrains et derniers invités");
    await ad.fill("[name=plafond]", "365"); await ad.click("#fParrainage button"); await sleep(600);
    ok(sql("SELECT valeur FROM reglages WHERE cle = 'parrainage.plafond'")[0].valeur === "365", "règles enregistrées depuis l'admin");
    await ad.goto(B + "/admin/#/utilisateurs/dev%3A1"); await ad.waitForSelector("text=Invité par");
    ok((await ad.textContent("main")).includes("YAO Koffi"), "fiche utilisateur : « Invité par » le parrain");
    ok(ad.erreurs.length === 0, "aucune erreur JavaScript dans l'admin " + ad.erreurs.join(" | "));

    section("Désactivation, export");
    await appel(A, "/api/admin/parrainage", "POST", { actif: false, joursMois: 30, joursAn: 60, bonusEssai: 4, plafond: 365 });
    ok((await appel(E, "/api/me/parrainage")).j.actif === false, "parrainage désactivé : plus de lien dans Mon compte");
    await q.goto(B + "/app/#/compte"); await q.waitForSelector("#paiements"); await sleep(800);
    ok(await q.isHidden("#parrainage"), "… et la carte disparaît");
    ok((await appel(A, `/api/parrainage/code/${p1.code}`)).j.valide === false, "… et les nouveaux codes ne sont plus acceptés");
    sql("DELETE FROM reglages WHERE cle LIKE 'parrainage.%'");
    const ex = (await appel(E, "/api/me/export")).j;
    ok(ex.parrainage && ex.parrainage.code === p1.code && ex.parrainage.collegues_invites.length === 1 && !JSON.stringify(ex.parrainage).includes("dev:1"),
      "export des données : le parrainage y est, sans identité des collègues");
  } catch (e) {
    ok(false, "le test s'est arrêté : " + e.message.split("\n")[0]);
  } finally {
    sql("UPDATE commandes SET statut = 'echouee' WHERE statut = 'en_attente'");
    await nav.close();
    fin();
  }
})();
