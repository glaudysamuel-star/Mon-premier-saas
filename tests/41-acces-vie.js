// Accès à vie offert par le super-administrateur : toutes les fonctionnalités, fiches de leçon et aide par l'IA comprises,
// sans date de fin (toujours 2 classes) ; réservé au super-administrateur, motif obligatoire, noté dans le journal, retirable.
// Comptes dev:1 (super-admin) et dev:2. Ne dépend d'aucun autre test.
const { chromium } = require("playwright");
const { B, J, sql, suite, session, appel, remiseAZero, page } = require("./outils");
const { ok, section, fin } = suite("41-acces-vie");
const A_VIE = Date.UTC(2100, 0, 1);

(async () => {
  const nav = await chromium.launch();
  try {
    remiseAZero();
    const A = await session(1), S = await session(2);
    sql(`UPDATE users SET essai_fin = ${Date.now() - J}, abonne_jusqua = NULL, lecons_jusqua = NULL, acces_vie = 0, classes_max = NULL WHERE id = 'dev:2'`);

    section("Réservé au super-administrateur, motif obligatoire");
    let r = await appel(S, "/api/admin/utilisateurs/dev%3A2/vie", "POST", { actif: true, motif: "Je me l'offre" });
    ok(r.s === 403, "un enseignant ne peut pas s'offrir l'accès à vie");
    r = await appel(A, "/api/admin/utilisateurs/dev%3A2/vie", "POST", { actif: true });
    ok(r.s === 400 && r.j.erreurs && r.j.erreurs.motif, "sans motif : refusé");
    let me = (await appel(S, "/api/me")).j;
    ok(me.acces.statut === "expire" && !me.acces.aVie, "avant : essai fini, pas d'accès");

    section("Accès à vie offert");
    r = await appel(A, "/api/admin/utilisateurs/dev%3A2/vie", "POST", { actif: true, motif: "Accès offert par le propriétaire" });
    ok(r.s === 200 && r.j.aVie === true, "accès à vie offert");
    me = (await appel(S, "/api/me")).j;
    ok(me.acces.aVie === true && me.acces.statut === "abonne" && me.acces.peutImprimer === true && me.acces.abonneJusqua === A_VIE, "impression illimitée, sans date de fin");
    ok(me.acces.lecons && me.acces.lecons.aVie === true && me.acces.lecons.jusqua === A_VIE, "fiches de leçon APC et PNAPAS comprises");
    ok(sql("SELECT classes_max FROM users WHERE id = 'dev:2'")[0].classes_max === null, "nombre de classes inchangé (2 classes)");
    ok(sql("SELECT COUNT(*) n FROM journal_admin WHERE action = 'utilisateur:vie'")[0].n >= 1, "noté dans le journal de l'admin");
    const d = (await appel(A, "/api/admin/utilisateurs/dev%3A2")).j;
    ok(d.utilisateur.aVie === true && d.superadmin === true, "fiche du compte dans l'admin : accès à vie");

    section("Écran de l'enseignant");
    const p = await page(nav, "telephone", S);
    await p.goto(`${B}/app/#/compte`); await p.waitForTimeout(1500);
    ok(/À vie, toutes les fonctionnalités|Accès à vie/.test(await p.textContent("body")), "Mon compte : « à vie », pas de date en 2099");
    ok(!/2099|2100/.test(await p.textContent("body")), "aucune date en 2099 ou 2100 affichée");

    section("Retrait");
    r = await appel(A, "/api/admin/utilisateurs/dev%3A2/vie", "POST", { actif: false, motif: "Erreur de compte" });
    me = (await appel(S, "/api/me")).j;
    ok(r.s === 200 && !me.acces.aVie && me.acces.statut === "expire" && !(me.acces.lecons && me.acces.lecons.aVie), "accès à vie retiré : le compte revient à ses accès payés");
  } catch (e) { ok(false, "erreur inattendue : " + e.message); }
  await nav.close();
  fin();
})();
