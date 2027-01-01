// Carnet de fiches et passage à la version 2 : retrait d'une fiche décidé par le serveur, refus quand le carnet est vide,
// réimpression gratuite pendant 7 jours (même sans réseau), deux appuis rapides qui ne retirent qu'une fiche,
// carnet expiré, ajout par l'admin, remboursement, écrans de l'enseignant.
// Utilise la classe créée par 01-parcours (lancer 01 avant 08).
const { chromium } = require("playwright");
const { B, J, sleep, sql, suite, session, appel, remiseAZero, page } = require("./outils");
const { ok, section, fin } = suite("08-carnet");

(async () => {
  const nav = await chromium.launch();
  try {
    remiseAZero(); sql("DELETE FROM fiches_debloquees");
    const E = await session(2), A = await session(1);
    const classe = (await appel(E, "/api/classes")).j.classes.find((c) => !c.deleted && c.data.plans?.length && c.data.reflexions?.length);
    if (!classe) throw new Error("aucune classe complète pour test2@exemple.ci : lancer d'abord 01-parcours");
    const id = classe.id, plan = classe.data.plans[0].id, refl = classe.data.reflexions[0].id;
    const F = { aser: `${id}:aser`, plan: `${id}:plan:${plan}`, refl: `${id}:reflexion:${refl}`, compo: `${id}:notes:1` };
    const regler = (champs) => sql(`UPDATE users SET ${champs} WHERE id = 'dev:2'`);
    const fiches = () => sql("SELECT fiches_restantes f FROM users WHERE id = 'dev:2'")[0].f;
    const debloquer = (type, fiche, qui = E) => appel(qui, "/api/fiches/debloquer", "POST", { type, fiche });
    const expire = `abonne_jusqua = NULL, essai_fin = ${Date.now() - 60_000}`;

    section("Passage à la version 2");
    ok(sql("SELECT COUNT(*) n FROM migrations WHERE nom = 'v2-offres-essai'")[0].n === 1, "passage fait une seule fois (noté en base)");
    const o = sql("SELECT id, active, type, fiches, prix_xof FROM offres ORDER BY id");
    ok(o.find((x) => x.id === "mois").active === 0 && o.find((x) => x.id === "an").active === 0, "anciennes offres (1 mois, 1 an) désactivées, pas supprimées");
    ok(o.find((x) => x.id === "annee").type === "annee_scolaire" && o.find((x) => x.id === "carnet10").fiches === 10, "nouvelles offres : année scolaire et carnet de 10 fiches");

    section("Serveur : carnet vide, retrait d'une fiche, fiche déjà débloquée");
    regler(`${expire}, fiches_restantes = 0, fiches_jusqua = NULL`);
    let r = await debloquer("aser", F.aser);
    ok(r.s === 409 && r.j.resultat === "vide" && fiches() === 0, "carnet vide : déblocage refusé");
    ok((await debloquer("aser", "pas une fiche")).s === 400 && (await debloquer("inconnu", F.aser)).s === 400, "fiche ou type invalide : refusé");
    regler(`fiches_restantes = 3, fiches_jusqua = ${Date.now() + 300 * J}`);
    r = await debloquer("aser", F.aser);
    ok(r.s === 200 && r.j.resultat === "debloquee" && fiches() === 2, "fiche ASER débloquée : 1 fiche retirée du carnet (3 → 2)");
    ok(Math.abs(r.j.jusqua - Date.now() - 7 * J) < 60000 && r.j.acces.debloquees[F.aser] === r.j.jusqua && r.j.acces.fiches === 2,
      "réimpression gratuite pendant 7 jours ; le téléphone reçoit la liste des fiches débloquées");
    r = await debloquer("aser", F.aser);
    ok(r.s === 200 && r.j.resultat === "deja" && fiches() === 2, "même fiche redemandée pendant les 7 jours : rien n'est retiré");

    section("Deux appuis rapides");
    const deux = await Promise.all([debloquer("plan", F.plan), debloquer("plan", F.plan), debloquer("plan", F.plan)]);
    ok(deux.filter((x) => x.j.resultat === "debloquee").length === 1 && deux.every((x) => x.s === 200) && fiches() === 1,
      "trois appuis en même temps sur la même fiche : une seule fiche retirée (2 → 1)");
    const course = await Promise.all([debloquer("reflexion", F.refl), debloquer("notes-compo", F.compo)]);
    ok(course.filter((x) => x.s === 200).length === 1 && course.filter((x) => x.s === 409).length === 1 && fiches() === 0,
      "dernière fiche demandée pour deux fiches en même temps : une seule passe, le carnet ne devient jamais négatif");

    section("Après 7 jours, carnet expiré, essai, suspension");
    sql(`UPDATE fiches_debloquees SET jusqua = ${Date.now() - 1000} WHERE user_id = 'dev:2' AND fiche_id = '${F.aser}'`);
    ok((await debloquer("aser", F.aser)).s === 409, "après 7 jours, la fiche n'est plus libre (et le carnet est vide)");
    regler("fiches_restantes = 1");
    r = await debloquer("aser", F.aser);
    ok(r.j.resultat === "debloquee" && fiches() === 0, "… une nouvelle fiche du carnet la débloque à nouveau");
    regler(`fiches_restantes = 5, fiches_jusqua = ${Date.now() - 1000}`);
    r = await debloquer("notes-bilan", `${id}:notes:bilan`);
    ok(r.s === 409 && r.j.acces.fiches === 0 && fiches() === 5, "carnet de plus de 12 mois : fiches expirées, rien n'est débloqué");
    regler(`abonne_jusqua = NULL, essai_fin = ${Date.now() + 2 * J}, fiches_restantes = 4, fiches_jusqua = ${Date.now() + 300 * J}`);
    r = await debloquer("reflexion", F.refl);
    ok(r.j.resultat === "illimite" && fiches() === 4, "pendant l'essai (ou l'année scolaire) : impression libre, le carnet n'est pas touché");
    regler(`${expire}, suspendu = 1`);
    ok((await debloquer("reflexion", F.refl)).s === 403 && fiches() === 4, "compte suspendu : refusé");
    ok((await appel(E, "/api/me")).j.acces.fiches === 0, "compte suspendu : aucune fiche utilisable");
    regler("suspendu = 0");
    await appel(E, "/api/impressions", "POST", { type: "plan", pendant: "abonne", fiche: F.plan });
    ok(sql("SELECT pendant FROM impressions WHERE user_id = 'dev:2' ORDER BY id DESC LIMIT 1")[0].pendant === "carnet", "impression d'une fiche débloquée notée « carnet »");

    section("Écran de la fiche avec le carnet");
    sql("DELETE FROM fiches_debloquees WHERE user_id = 'dev:2'"); regler("fiches_restantes = 2");
    const p = await page(nav, "telephone", E);
    await p.addInitScript(() => { window.print = () => { window.__imprime = (window.__imprime || 0) + 1; }; });
    await p.goto(B + "/app/"); await p.waitForSelector(".class-card");
    ok((await p.textContent("#view")).includes("2 fiches dans votre carnet"), "accueil : « 2 fiches dans votre carnet »");
    await p.goto(`${B}/app/#/classe/${id}/aser-fiche`); await p.waitForSelector("#fiche"); await sleep(500);
    ok((await p.textContent("#print")).includes("Imprimer (1 fiche de votre carnet, il en reste 2)"), "bouton « Imprimer (1 fiche de votre carnet, il en reste 2) »");
    ok(await p.$("#fiche .filigrane") !== null, "avant le déblocage : aperçu avec filigrane");
    let question = "";
    p.once("dialog", (d) => { question = d.message(); d.dismiss(); });
    await p.click("#print"); await sleep(600);
    ok(/Il vous en restera 1/.test(question) && fiches() === 2 && !(await p.evaluate(() => window.__imprime)), "confirmation demandée ; « Annuler » ne retire rien");
    p.once("dialog", (d) => d.accept());
    await p.click("#print"); await p.waitForFunction(() => window.__imprime === 1);
    ok(fiches() === 1 && await p.$("#fiche .filigrane") === null, "après « OK » : 1 fiche retirée, filigrane enlevé, impression lancée");
    ok((await p.textContent("#print")).includes("Imprimer ou enregistrer en PDF"), "le bouton redevient « Imprimer ou enregistrer en PDF »");

    section("Réimpression sans réseau");
    await p.context().setOffline(true);
    await p.goto(`${B}/app/#/`); await p.goto(`${B}/app/#/classe/${id}/aser-fiche`); await p.waitForSelector("#fiche"); await sleep(400);
    ok((await p.textContent("#view")).includes("réimpression gratuite jusqu’au") && await p.$("#fiche .filigrane") === null, "fiche déjà débloquée : « réimpression gratuite jusqu'au … », sans filigrane");
    await p.click("#print"); await sleep(300);
    ok((await p.evaluate(() => window.__imprime)) === 2 && fiches() === 1, "sans réseau : réimpression permise, rien n'est retiré");
    await p.goto(`${B}/app/#/classe/${id}/plan/${plan}/fiche`); await p.waitForSelector("#fiche"); await sleep(400);
    p.once("dialog", (d) => d.accept());
    await p.click("#print"); await sleep(600);
    ok((await p.textContent("#toast")).includes("Connectez-vous à internet") && fiches() === 1 && (await p.evaluate(() => window.__imprime)) === 2,
      "autre fiche sans réseau : il faut une connexion pour la débloquer, rien n'est retiré");
    await p.context().setOffline(false);

    section("Mon compte et formules");
    await p.goto(`${B}/app/#/compte`); await p.waitForSelector("#profil");
    ok(/Fiches dans le carnet\s*1/.test(await p.textContent("#view")), "Mon compte : « Fiches dans le carnet 1 »");
    await p.goto(`${B}/app/#/abonnement`); await p.waitForSelector(".offre");
    ok((await p.textContent("#view")).includes("1 fiche dans votre carnet"), "écran des formules : fiches restantes rappelées");
    ok(p.erreurs.length === 0, "aucune erreur JavaScript " + p.erreurs.join(" | "));
    await p.context().close();

    section("Carnet vide : impression fermée");
    regler("fiches_restantes = 0"); sql("DELETE FROM fiches_debloquees WHERE user_id = 'dev:2'");
    const q = await page(nav, "telephone", E);
    await q.goto(B + "/app/"); await q.waitForSelector(".class-card");
    await q.goto(`${B}/app/#/classe/${id}/aser-fiche`); await q.waitForSelector("#fiche"); await sleep(400);
    ok(await q.$("#print") === null && /Année scolaire : (2 500 F|2\s000\sF)/.test(await q.textContent("#view")) && !/10 fiches/.test(await q.textContent("#view")),
      "carnet vide après l'essai : « Débloquer l'impression », avec l'année scolaire (le carnet n'est plus vendu)");
    await q.context().close();

    section("Admin : ajouter des fiches, rembourser un carnet");
    const u2 = encodeURIComponent("dev:2");
    ok((await appel(E, `/api/admin/utilisateurs/${u2}/fiches`, "POST", { fiches: 5, motif: "test" })).s === 403, "un enseignant ne peut pas s'ajouter des fiches");
    r = await appel(A, `/api/admin/utilisateurs/${u2}/fiches`, "POST", { fiches: 0, motif: "x" });
    ok(r.s === 400 && r.j.erreurs.fiches && r.j.erreurs.motif, "nombre de fiches et motif obligatoires");
    r = await appel(A, `/api/admin/utilisateurs/${u2}/fiches`, "POST", { fiches: 5, motif: "Carnet payé par Wave sur WhatsApp" });
    ok(r.s === 200 && r.j.fiches === 5 && fiches() === 5, "« Ajouter des fiches » : 5 fiches dans le carnet");
    ok(sql("SELECT COUNT(*) n FROM journal_admin WHERE action = 'utilisateur:fiches'")[0].n >= 1, "ajout noté dans le journal admin");
    const vue = (await appel(A, `/api/admin/utilisateurs/${u2}`)).j;
    ok(vue.acces.fiches === 5 && Array.isArray(vue.fichesDebloquees) && vue.droits.some((d) => d.fiches === 5 && d.origine === "manuel"),
      "fiche de l'utilisateur : fiches restantes, fiches débloquées, ajout manuel listé");
    const adm = await page(nav, "ordinateur", A);
    await adm.goto(`${B}/admin/#/utilisateurs/${u2}`); await adm.waitForSelector("#ajFiches");
    ok(/Fiches dans le carnet\s*5/.test(await adm.textContent("main")), "admin : « Fiches dans le carnet 5 » et bouton « Ajouter des fiches »");
    await adm.goto(`${B}/admin/#/offres`); await adm.waitForSelector(".offre-f");
    ok(await adm.$('.offre-f[data-id="carnet10"] [name=fiches]') !== null && await adm.$('.offre-f[data-id="annee"] [name=duree_jours]') === null,
      "offres : nombre de fiches pour le carnet, pas de durée pour l'année scolaire");
    ok(adm.erreurs.length === 0, "admin : aucune erreur JavaScript " + adm.erreurs.join(" | "));
    await adm.context().close();
    // Carnet payé puis remboursé : les fiches non utilisées sont retirées
    const now = Date.now();
    sql("DELETE FROM commandes WHERE id = 'cmd_cccccccccccccccccccc'"); sql("DELETE FROM droits WHERE commande_id = 'cmd_cccccccccccccccccccc'");
    sql(`INSERT INTO commandes (id, user_id, offre_id, offre_nom, montant_xof, duree_jours, type, fiches, statut, mode, cree_le, payee_le)
      VALUES ('cmd_cccccccccccccccccccc', 'dev:2', 'carnet10', 'Carnet de 10 fiches', 500, 365, 'carnet', 10, 'payee', 'sandbox', ${now}, ${now})`);
    sql(`INSERT INTO droits (user_id, commande_id, debut, fin, fiches, origine, cree_le) VALUES ('dev:2', 'cmd_cccccccccccccccccccc', ${now}, ${now}, 10, 'paiement', ${now})`);
    regler("fiches_restantes = 7");
    r = await appel(A, "/api/admin/commandes/cmd_cccccccccccccccccccc/rembourser", "POST", { motif: "Erreur de formule" });
    ok(r.s === 200 && r.j.fichesRetirees === 7 && fiches() === 0, "carnet remboursé : les 7 fiches non utilisées sont retirées (jamais en dessous de 0)");
    sql("DELETE FROM commandes WHERE id = 'cmd_cccccccccccccccccccc'"); sql("DELETE FROM droits WHERE commande_id = 'cmd_cccccccccccccccccccc'");
  } catch (e) {
    ok(false, "le test s'est arrêté : " + e.message.split("\n")[0]);
  } finally {
    sql("DELETE FROM fiches_debloquees"); sql("UPDATE users SET fiches_restantes = 0, fiches_jusqua = NULL");
    await nav.close();
    fin();
  }
})();
