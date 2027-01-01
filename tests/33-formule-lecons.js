// Formule « Fiches de leçon + IA » (à partir du 7 janvier 2027) : jusqu'au 6 janvier rien ne change ; ensuite l'année scolaire
// et le carnet ne couvrent plus les fiches de leçon ni l'IA, formule au mois (1 000 F) ou fiche de leçon à l'unité (200 F),
// premiers abonnés (année payée avant le 7 janvier) gardés jusqu'à la fin de leur année, essai, paiement, remboursement, écrans.
// La date de bascule est avancée par un réglage réservé au développement (dev.lecons.bascule). Comptes dev:1 (admin) et dev:2.
// Ne dépend d'aucun autre test.
const { chromium } = require("playwright");
const { B, M, J, SECRET, sleep, sql, suite, session, appel, remiseAZero, page } = require("./outils");
const { ok, section, fin } = suite("33-formule-lecons");

(async () => {
  const nav = await chromium.launch();
  const sansBascule = () => sql("DELETE FROM reglages WHERE cle = 'dev.lecons.bascule'");
  try {
    remiseAZero(); sansBascule();
    for (const t of ["commandes", "droits", "fiches_debloquees", "ia_generations", "essai_lecons"]) sql(`DELETE FROM ${t}`);
    sql("DELETE FROM reglages WHERE cle LIKE 'ia.%'");
    sql("UPDATE users SET fiches_restantes = 0, fiches_jusqua = NULL, lecons_jusqua = NULL, lecons_credits = 0, lecons_credits_jusqua = NULL WHERE id IN ('dev:1', 'dev:2')");
    const A = await session(1), E = await session(2);
    const now = Date.now();
    const regler = (champs) => sql(`UPDATE users SET ${champs} WHERE id = 'dev:2'`);
    const col = (c, id = "dev:2") => sql(`SELECT ${c} AS v FROM users WHERE id = '${id}'`)[0].v;
    const debloquer = (fiche, type = "lecon") => appel(E, "/api/fiches/debloquer", "POST", { type, fiche });
    const imprimer = async (fiche, type = "lecon") => { await appel(E, "/api/impressions", "POST", { type, fiche });
      return sql(`SELECT pendant FROM impressions WHERE user_id = 'dev:2' ORDER BY id DESC LIMIT 1`)[0].pendant; };
    const ia = async () => (await appel(E, "/api/ia/lecon")).j;
    // Aide par l'IA en service (le refus « formule » arrive avant toute lecture de la clé)
    sql("INSERT OR REPLACE INTO reglages (cle, valeur) VALUES ('ia.actif', '1'), ('ia.anthropic.cle', 'v1.factice')");

    // Classe CM1 avec une fiche de leçon (données fictives)
    for (const c of (await appel(E, "/api/classes")).j.classes.filter((c) => !c.deleted)) await appel(E, `/api/classes/${c.id}`, "DELETE", { updatedAt: Date.now() });
    const id = "flCm" + now.toString(36), lid = "lcfl1";
    const lecon = { id: lid, creeLe: now, discipline: "lecture", date: new Date(now - 2 * J).toISOString().slice(0, 10), semaine: null, semaineAuto: true, lecon: "Le corps humain", leconAuto: false,
      seance: "Les parties du corps", materiel: "Planche", documentation: "Guide pédagogique", duree: "30 min",
      habiletes: [{ h: "Identifier", c: "les parties du corps" }], situation: "KOUADIO Marie montre une planche à ses camarades.",
      deroulement: [{ phase: "Présentation", ens: "Rappel", strat: "TC", elev: "Répondent" }] };
    await appel(E, `/api/classes/${id}`, "PUT", { data: { ecole: "EPP Les Flamboyants", iepp: "Divo 3", drena: "Divo", annee: "2026-2027", classe: "CM1 A", niveau: "CM1", eleves: [],
      lecons: [lecon, { ...lecon, id: "lcfl2", lecon: "La phrase" }, { ...lecon, id: "lcfl3", discipline: "maths", lecon: "Le pourcentage" }, { ...lecon, id: "lcfl4", discipline: "sciences", lecon: "Les vertébrés" },
        { ...lecon, id: "lcfl5", discipline: "maths", lecon: "Les fractions", date: new Date(now + 60 * J).toISOString().slice(0, 10) }] }, updatedAt: now });
    const F = `${id}:lecon:${lid}`, FA = `${id}:aser`, F2 = `${id}:lecon:lcfl2`, F3 = `${id}:lecon:lcfl3`, F4 = `${id}:lecon:lcfl4`, F5 = `${id}:lecon:lcfl5`;

    section("Jusqu'au 6 janvier : rien ne change");
    let r = await appel(E, "/api/me");
    ok(r.j.acces && r.j.acces.lecons && r.j.acces.lecons.bascule === Date.UTC(2027, 0, 7), "le téléphone reçoit la date de bascule : 7 janvier 2027 à 0 h (heure d'Abidjan)");
    r = await appel(E, "/api/paiement/offres");
    ok(!r.j.offres.some((o) => o.type === "lecons" || o.type === "lecon_unite") && r.j.basculeLecons === Date.UTC(2027, 0, 7), "formule au mois et fiche à l'unité pas encore proposées");
    ok((await appel(A, "/api/paiement/commande", "POST", { offre: "lecons_mois" })).s === 400, "… ni achetables");

    section("Essai gratuit : une fiche de leçon par matière");
    ok(await imprimer(F) === "refuse", "essai : une fiche de leçon pas encore choisie comme fiche d'essai n'est pas comptée imprimée");
    r = await debloquer(F);
    ok(r.s === 200 && r.j.resultat === "essai" && r.j.discipline === "lecture" && r.j.acces.lecons.essai.lecture === F, "première fiche de lecture : devient la fiche d'essai de la lecture");
    ok(await imprimer(F) === "essai" && (await debloquer(F)).j.resultat === "essai", "… réimprimable pendant l'essai");
    r = await debloquer(F2);
    ok(r.s === 409 && r.j.essaiPris === "lecture" && /une fiche de leçon par matière/.test(r.j.error) && await imprimer(F2) === "refuse", "deuxième fiche de lecture : refusée, message clair");
    r = await debloquer(F3);
    ok(r.s === 200 && r.j.resultat === "essai" && r.j.discipline === "maths" && await imprimer(F3) === "essai", "fiche de mathématiques : sa propre fiche d'essai");
    ok((await appel(E, "/api/fiches/debloquer", "POST", { type: "lecon", fiche: `${id}:lecon:inconnue` })).j.resultat === "introuvable", "fiche absente du serveur : refusée (matière lue sur le serveur, jamais envoyée par le téléphone)");
    regler(`fiches_restantes = 1, fiches_jusqua = ${now + 300 * J}`);
    r = await debloquer(F2);
    ok(r.s === 200 && r.j.resultat === "debloquee" && col("fiches_restantes") === 0, "avant le 7 janvier : une autre fiche de la même matière se débloque avec le carnet");
    regler(`essai_fin = ${now - J}, fiches_restantes = 3, fiches_jusqua = ${now + 300 * J}`);
    r = await debloquer(F);
    ok(r.s === 200 && r.j.resultat === "debloquee" && col("fiches_restantes") === 2, "essai fini : le carnet débloque encore une fiche de leçon (3 → 2)");
    regler(`abonne_jusqua = ${now + 200 * J}`);
    r = await ia();
    ok(r.abonne === true && r.formuleLecons === false, "abonné à l'année : aide par l'IA comprise");
    ok(await imprimer(F) === "abonne", "abonné : fiche de leçon imprimée sans rien débloquer");
    // Premier abonné : année payée avant la bascule (droit accordé maintenant)
    sql(`INSERT INTO commandes (id, user_id, offre_id, offre_nom, montant_xof, duree_jours, type, fiches, statut, mode, cree_le) VALUES
      ('cmd_aaaaaaaaaaaaaaaaaaaa', 'dev:2', 'annee', 'Année scolaire', 2000, 365, 'annee_scolaire', 0, 'payee', 'sandbox', ${now - 2 * J})`);
    sql(`INSERT INTO droits (user_id, commande_id, debut, fin, origine, cree_le) VALUES ('dev:2', 'cmd_aaaaaaaaaaaaaaaaaaaa', ${now - 2 * J}, ${now + 200 * J}, 'paiement', ${now - 2 * J})`);

    section("Page Abonnement avant le 7 janvier");
    const p = await page(nav, "telephone", E);
    await p.goto(`${B}/app/`); await p.waitForSelector(`a[href="#/classe/${id}"]`);
    await p.goto(`${B}/app/#/abonnement`); await p.waitForSelector("#offres .offre");
    ok(/Avantage des premiers abonnés/.test(await p.textContent("body")) && /Vous gardez les fiches toutes prêtes et l’aide par l’IA/.test(await p.textContent("body")),
      "abonné : « Vous gardez les fiches toutes prêtes et l’aide par l’IA » jusqu'à la fin de son année");

    section("À partir du 7 janvier : formule à part");
    sql(`INSERT OR REPLACE INTO reglages (cle, valeur) VALUES ('dev.lecons.bascule', '${now - 60_000}')`);
    // Le droit d'avant la bascule (premier abonné) est mis de côté pour tester un abonné ordinaire
    sql(`UPDATE droits SET cree_le = ${Date.now()} WHERE user_id = 'dev:2'`);
    regler(`abonne_jusqua = ${now + 200 * J}, essai_fin = ${now - J}, fiches_restantes = 5, fiches_jusqua = ${now + 300 * J}`);
    sql("DELETE FROM fiches_debloquees");
    ok(await imprimer(F) === "annee" && await imprimer(FA, "aser") === "abonne", "abonné à l'année (payée après le 6 janvier) : ses fiches de leçon et la fiche ASER s'impriment");
    r = await debloquer(F);
    ok(r.s === 200 && col("fiches_restantes") === 5, "abonné à l'année : fiche de leçon sans rien débloquer (carnet intact : 5)");
    r = await ia();
    ok(r.abonne === false && r.formuleLecons === true, "aide par l'IA : plus comprise dans l'année scolaire");
    r = await appel(E, "/api/ia/lecon", "POST", { niveau: "CM1", discipline: "lecture", lecon: "Le corps humain", semaine: 12 });
    ok(r.s === 403 && /premiers abonnés/.test(r.j.error), "demande à l'IA refusée : réservée aux premiers abonnés");
    r = await appel(E, "/api/paiement/offres");
    ok(!r.j.offres.some((o) => ["lecons", "lecon_unite", "carnet"].includes(o.type)), "offres : plus de fiches de leçon + IA (mois, unité) ni de carnet");
    ok(r.j.offres.map((o) => o.type).join(",") === "annee_scolaire,fiches_pretes", "abonné : l'année scolaire et les fiches toutes prêtes au trimestre");

    section("Fiche de leçon à l'unité (achetées avant le 1er janvier 2027)");
    regler(`abonne_jusqua = NULL, lecons_credits = 2, lecons_credits_jusqua = ${now + 300 * J}`);
    r = await debloquer(F);
    ok(r.s === 200 && r.j.resultat === "debloquee" && col("lecons_credits") === 1 && col("fiches_restantes") === 5 && r.j.acces.lecons.credits === 1,
      "1 fiche de leçon à l'unité utilisée (2 → 1), carnet intact");
    ok(sql(`SELECT origine FROM fiches_debloquees WHERE fiche_id = '${F}'`)[0].origine === "lecon" && await imprimer(F) === "unite", "fiche débloquée « à l'unité », réimprimable 7 jours");
    ok((await debloquer(F)).j.resultat === "deja" && col("lecons_credits") === 1, "redemandée pendant les 7 jours : rien n'est retiré");
    regler(`lecons_credits = 4, lecons_credits_jusqua = ${now - 1000}`);
    sql("DELETE FROM fiches_debloquees");
    ok((await debloquer(F)).s === 409, "fiches à l'unité de plus de 12 mois : expirées");

    section("Premiers abonnés, essai, formule au mois");
    sql(`UPDATE droits SET cree_le = ${now - 120_000} WHERE user_id = 'dev:2'`);
    r = await debloquer(F);
    ok(r.s === 200 && r.j.resultat === "illimite" && r.j.acces.lecons.fondateurJusqua === now + 200 * J, "année payée avant le 7 janvier : fiches de leçon jusqu'à la fin de l'année");
    ok(await imprimer(F) === "fondateur" && (await ia()).abonne === true, "… et l'aide par l'IA");
    sql(`UPDATE droits SET fin = ${now - 1000} WHERE user_id = 'dev:2'`);
    ok(await imprimer(F) === "refuse" && (await ia()).abonne === false, "fin de cette année : l'avantage s'arrête");
    sql(`INSERT INTO droits (user_id, commande_id, debut, fin, origine, motif, cree_le) VALUES ('dev:2', NULL, ${now - 3 * J}, ${now + 50 * J}, 'manuel', 'Geste', ${now - 3 * J})`);
    ok(await imprimer(F) === "fondateur", "jours offerts par l'admin avant le 7 janvier : comptent aussi");
    sql("DELETE FROM droits WHERE user_id = 'dev:2'");
    regler(`abonne_jusqua = NULL, essai_fin = ${now + 3 * J}`);
    ok(await imprimer(F) === "essai" && (await ia()).abonne === false, "essai gratuit : sa fiche d'essai de lecture, sans l'IA");
    sql("DELETE FROM fiches_debloquees");
    regler(`lecons_credits = 1, lecons_credits_jusqua = ${now + 300 * J}`);
    r = await debloquer(F2);
    ok(r.s === 200 && r.j.resultat === "debloquee" && col("lecons_credits") === 0, "après le 7 janvier : une autre fiche de la même matière se débloque avec une fiche à l'unité");
    regler(`essai_fin = ${now - J}, lecons_jusqua = ${now + 10 * J}`);
    ok(await imprimer(F) === "lecons" && (await ia()).abonne === true && (await debloquer(F)).j.resultat === "illimite", "formule au mois : impression illimitée et aide par l'IA");
    r = await debloquer(F5);
    ok(await imprimer(F5) === "refuse" && r.s === 409 && r.j.horsMois === true && /datées pendant votre mois/.test(r.j.error) && r.j.acces.lecons.periodes.length > 0,
      "formule au mois : une fiche datée dans 2 mois ne s'imprime pas (fiches du mois seulement, 7 jours de marge)");
    regler("suspendu = 1");
    ok(await imprimer(F) === "refuse" && (await ia()).abonne === false, "compte suspendu : rien");
    regler("suspendu = 0");

    section("Paiement (imitation locale de SasPay) et remboursement");
    ok((await appel(A, "/api/admin/paiement", "POST", { sandboxCle: "sk_test_imitation_ABCD1234wxyz", sandboxWebhook: SECRET, mode: "sandbox" })).s === 200, "paiement en mode test");
    const recup = (u) => fetch(u).catch(() => sleep(300).then(() => fetch(u)));
    const sessionDe = (c) => sql(`SELECT saspay_session_id s FROM commandes WHERE id = '${c}'`)[0].s;
    const acheter = async (offre) => {
      const c = (await appel(A, "/api/paiement/commande", "POST", { offre })).j.commande.id;
      await recup(`${M}/__payer?s=${sessionDe(c)}&phone=0500000000&network=orange_ci&webhook=${SECRET}`); await sleep(1500);
      return { c, r: await appel(A, `/api/paiement/commande/${c}`) };
    };
    sql("UPDATE users SET abonne_jusqua = NULL WHERE id = 'dev:1'");
    ok((await appel(A, "/api/paiement/commande", "POST", { offre: "lecons_mois" })).s === 400 && (await appel(A, "/api/paiement/commande", "POST", { offre: "lecon1" })).s === 400,
      "Fiches de leçon + IA (mois, unité) : plus vendues");
    sql(`UPDATE users SET abonne_jusqua = ${Date.UTC(2027, 8, 1)}, pretes_jusqua = NULL WHERE id = 'dev:1'`);
    const achat = await acheter("pretes_trimestre");
    ok(achat.r.j.commande.statut === "payee" && col("pretes_jusqua", "dev:1") === Date.UTC(2027, 2, 1) && achat.r.j.acces.pretesJusqua === Date.UTC(2027, 2, 1) && col("abonne_jusqua", "dev:1") === Date.UTC(2027, 8, 1),
      "Fiches toutes prêtes payées : jusqu'au 28 février 2027, sans toucher à l'année scolaire");
    r = await appel(A, `/api/admin/commandes/${achat.c}/rembourser`, "POST", { motif: "Erreur de formule" });
    ok(r.s === 200 && col("pretes_jusqua", "dev:1") <= Date.now() + 120_000 && col("abonne_jusqua", "dev:1") === Date.UTC(2027, 8, 1), "remboursement : la durée est retirée des fiches toutes prêtes (pas de l'année scolaire)");
    const fin1 = Date.now() + 10 * J; sql(`UPDATE users SET lecons_jusqua = ${fin1} WHERE id = 'dev:1'`);
    r = await appel(A, "/api/admin/offres");
    ok(r.j.offres.some((o) => o.id === "lecons_mois" && o.type === "lecons") && r.j.offres.some((o) => o.id === "lecon1" && o.type === "lecon_unite"), "admin : les deux anciennes offres restent modifiables dans Offres");
    r = await appel(A, "/api/admin/offres/lecon1", "POST", { nom: "1 fiche de leçon", prix_xof: 250, ordre: 4, active: true, mise_en_avant: false, fiches: 2 });
    ok(r.s === 200 && sql("SELECT prix_xof p, fiches f FROM offres WHERE id = 'lecon1'")[0].p === 250 && sql("SELECT fiches f FROM offres WHERE id = 'lecon1'")[0].f === 2, "admin : prix et nombre de fiches modifiables");
    sql("UPDATE offres SET prix_xof = 200, fiches = 1 WHERE id = 'lecon1'");
    r = await appel(A, "/api/admin/utilisateurs/dev%3A1");
    ok(r.j.lecons && r.j.lecons.jusqua === fin1, "admin : fiche de l'utilisateur avec la fin de la formule");

    section("Écrans après le 7 janvier");
    regler(`abonne_jusqua = ${now + 200 * J}, essai_fin = ${now - J}, lecons_jusqua = NULL, lecons_credits = 0`);
    const q = await page(nav, "telephone", E);
    await q.goto(`${B}/app/`); await q.waitForSelector(`a[href="#/classe/${id}"]`); await sleep(500);
    await q.goto(`${B}/app/#/classe/${id}/lecon/${lid}/fiche`); await q.waitForSelector("#fiche"); await sleep(400);
    ok(!(await q.$(".filigrane")) && await q.isVisible("#print"), "abonné à l'année : sa fiche de leçon s'imprime");
    await q.goto(`${B}/app/#/abonnement/pretes`); await q.waitForSelector(".offre[data-o=pretes_trimestre]");
    await q.waitForFunction(() => document.querySelector(".offre[data-o=pretes_trimestre]")?.getAttribute("aria-pressed") === "true");
    ok(/28 février 2027/.test(await q.textContent("#offres")) && !/Carnet|Fiches de leçon/.test(await q.textContent("#offres")),
      "page Abonnement : fiches toutes prêtes choisies d'avance, jusqu'au 28 février 2027 ; plus de carnet ni de fiches de leçon");
    regler(`abonne_jusqua = NULL, lecons_credits = 3, lecons_credits_jusqua = ${now + 300 * J}`);
    await q.goto(`${B}/app/`); await q.waitForSelector(`a[href="#/classe/${id}"]`); await sleep(600);
    await q.goto(`${B}/app/#/classe/${id}/lecon/${lid}/fiche`); await q.waitForSelector("#fiche"); await sleep(400);
    ok(/1 fiche de leçon à l’unité, il en reste 3/.test(await q.textContent("#print")), "avec des fiches à l'unité : le bouton annonce « 1 fiche de leçon à l’unité, il en reste 3 »");
    regler(`lecons_credits = 0, essai_fin = ${now + 3 * J}, abonne_jusqua = NULL`);
    sql("DELETE FROM fiches_debloquees");
    await q.goto(`${B}/app/`); await q.waitForSelector(`a[href="#/classe/${id}"]`); await sleep(600);
    await q.goto(`${B}/app/#/classe/${id}/lecon/lcfl2/fiche`); await q.waitForSelector("#fiche"); await sleep(400);
    ok(await q.$(".filigrane") && /une fiche de leçon par matière/.test(await q.textContent("body")), "essai : deuxième fiche de lecture en aperçu, « une fiche de leçon par matière »");
    await q.goto(`${B}/app/#/classe/${id}/lecon/lcfl4/fiche`); await q.waitForSelector("#fiche"); await sleep(400);
    ok(!(await q.$(".filigrane")) && /votre fiche d’essai en sciences/.test(await q.textContent("#print")), "essai : fiche de sciences, bouton « votre fiche d’essai en sciences »");
    q.once("dialog", (d) => d.accept());
    await q.click("#print"); await sleep(1800);
    ok(sql("SELECT fiche_id f FROM essai_lecons WHERE user_id = 'dev:2' AND discipline = 'sciences'")[0]?.f === F4 && await imprimer(F4) === "essai", "après confirmation : fiche d'essai des sciences enregistrée, impression comptée");
    regler(`essai_fin = ${now - J}, lecons_jusqua = ${now + 10 * J}`);
    await q.goto(`${B}/app/`); await q.waitForSelector(`a[href="#/classe/${id}"]`); await sleep(600);
    await q.goto(`${B}/app/#/classe/${id}/lecon/${lid}/fiche`); await q.waitForSelector("#fiche"); await sleep(400);
    ok(!(await q.$(".filigrane")) && await q.isVisible("#print"), "formule au mois : impression libre");
  } catch (e) { ok(false, "erreur : " + e.message); }
  finally {
    await nav.close(); sansBascule();
    sql("DELETE FROM reglages WHERE cle LIKE 'ia.%'"); sql("DELETE FROM essai_lecons");
    sql("UPDATE users SET lecons_jusqua = NULL, lecons_credits = 0, lecons_credits_jusqua = NULL, fiches_restantes = 0 WHERE id IN ('dev:1', 'dev:2')");
    remiseAZero();
  }
  fin();
})();
