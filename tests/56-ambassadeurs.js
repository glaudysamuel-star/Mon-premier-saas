// Ambassadeurs (demande du 29/12/2026) : 20 % des abonnements payés par les filleuls, pendant 24 mois après leur inscription.
// dev:1 = super-administrateur, dev:3 = ambassadeur. Filleuls fictifs (identifiants « amb:… »), nettoyés à la fin.
const { chromium } = require("playwright");
const { B, sleep, sql, suite, session, appel, page, largeur } = require("./outils");
const { ok, section, fin } = suite("56-ambassadeurs");

const JOUR = 86_400_000;
const nettoyer = () => {
  sql("DELETE FROM ambassadeurs");
  sql("DELETE FROM versements_ambassadeurs");
  sql("DELETE FROM commandes WHERE id LIKE 'cmd_amb%'");
  sql("DELETE FROM parrainages WHERE filleul_id LIKE 'amb:%'");
};

(async () => {
  const nav = await chromium.launch();
  try {
    const A = await session(1), E = await session(3);
    sql("UPDATE users SET cgu_at = COALESCE(cgu_at, 1), whatsapp = COALESCE(whatsapp, '+24177000003'), nom = COALESCE(nom, 'Compte de test 3'), suspendu = 0, pays = 'GA' WHERE id = 'dev:3'");
    await appel(A, "/api/admin/ambassadeurs"); // crée les tables
    nettoyer();
    const now = Date.now();
    const email = sql("SELECT email FROM users WHERE id = 'dev:3'")[0].email;

    section("Nommer");
    let r = await appel(E, "/api/me/ambassadeur");
    ok(r.s === 200 && r.j.ambassadeur === false, "pas encore ambassadeur : rien à voir");
    r = await appel(E, "/api/admin/ambassadeurs", "POST", { email });
    ok(r.s === 403, "un enseignant ne peut pas se nommer ambassadeur");
    r = await appel(A, "/api/admin/ambassadeurs", "POST", { email: "personne@exemple.invalid" });
    ok(r.s === 400 && r.j.erreurs?.email, "adresse inconnue refusée");
    r = await appel(A, "/api/admin/ambassadeurs", "POST", { email, taux: 80 });
    ok(r.s === 400 && r.j.erreurs?.taux, "pourcentage hors limites refusé");
    r = await appel(A, "/api/admin/ambassadeurs", "POST", { email });
    ok(r.s === 400 && /abonnement annuel/.test(r.j.erreurs?.email || ""), "refusé sans abonnement annuel payé");
    sql(`INSERT INTO commandes (id, user_id, offre_id, offre_nom, montant_xof, duree_jours, type, statut, mode, cree_le, payee_le)
      VALUES ('cmd_ambAn', 'dev:3', 'annee', 'Année scolaire', 2500, 365, 'annee_scolaire', 'payee', 'live', ${now}, ${now})`);
    r = await appel(A, "/api/admin/ambassadeurs", "POST", { email });
    ok(r.s === 200, "abonnement annuel payé : le super-administrateur nomme l'ambassadeur (20 % par défaut)");
    ok((await appel(E, "/api/me")).j.user.ambassadeur === true, "le compte sait qu'il est ambassadeur");

    section("Calcul");
    const debut = sql("SELECT debut FROM ambassadeurs WHERE user_id = 'dev:3'")[0].debut;
    const filleul = (id, inscrit) => sql(`INSERT INTO parrainages (filleul_id, parrain_id, inscrit_le, statut) VALUES ('${id}', 'dev:3', ${inscrit}, 'inscrit')`);
    const commande = (id, user, montant, payee, statut = "payee", mode = "live") => sql(`INSERT INTO commandes (id, user_id, offre_id, offre_nom, montant_xof, duree_jours, statut, mode, cree_le, payee_le)
      VALUES ('${id}', '${user}', 'annee', 'Année scolaire', ${montant}, 365, '${statut}', '${mode}', ${payee}, ${payee})`);
    filleul("amb:f1", now - 10 * JOUR);        // inscrit récemment
    filleul("amb:f2", now - 800 * JOUR);       // inscrit il y a plus de 24 mois
    commande("cmd_amb1", "amb:f1", 10000, debut + 1000);            // compte : 2 000
    commande("cmd_amb2", "amb:f1", 5000, debut + 2000);             // compte : 1 000
    commande("cmd_amb3", "amb:f2", 10000, debut + 3000);            // après 24 mois : ne compte pas
    commande("cmd_amb4", "amb:f1", 10000, debut + 4000, "payee", "sandbox"); // paiement de test : ne compte pas
    commande("cmd_amb5", "amb:f1", 10000, debut + 5000, "en_attente");       // pas payé : ne compte pas
    commande("cmd_amb6", "amb:f1", 10000, debut - 5000);            // avant la nomination : ne compte pas
    r = await appel(E, "/api/me/ambassadeur");
    ok(r.j.gagne === 3000 && r.j.reste === 3000 && r.j.taux === 20 && r.j.dureeMois === 24, `20 % des seuls paiements réels, après la nomination et dans les 24 mois (${r.j.gagne})`);
    ok(r.j.filleuls === 2 && r.j.abonnes === 1 && r.j.lignes.length === 2, "filleuls et abonnés comptés");

    section("Versement");
    r = await appel(A, "/api/admin/ambassadeurs/dev%3A3/versement", "POST", { montant: 5000, moyen: "wave" });
    ok(r.s === 400 && /3000/.test(r.j.erreurs?.montant || ""), "on ne note pas plus que le reste à verser");
    r = await appel(A, "/api/admin/ambassadeurs/dev%3A3/versement", "POST", { montant: 2000, moyen: "wave", reference: "TX123" });
    ok(r.s === 200, "versement noté");
    r = await appel(E, "/api/me/ambassadeur");
    ok(r.j.verse === 2000 && r.j.reste === 1000 && r.j.versements.length === 1, "l'ambassadeur voit le versement et le reste");
    sql("UPDATE commandes SET statut = 'remboursee' WHERE id = 'cmd_amb2'");
    r = await appel(E, "/api/me/ambassadeur");
    ok(r.j.gagne === 2000 && r.j.reste === 0, "une commande remboursée sort du calcul");

    section("Page de l'ambassadeur");
    const p = await page(nav, "telephone", E);
    await p.goto(B + "/app/#/ambassadeur"); await p.waitForSelector("#amb .card");
    const t = await p.textContent("#amb");
    ok(/au Gabon/.test(t) && /20 %/.test(t) && /24 mois/.test(t) && /2 000 FCFA/.test(t), "la page montre le pays, la règle et les montants");
    ok(await largeur(p) <= 360, "la page tient sur l'écran du téléphone");
    await p.click("#userBtn"); await sleep(200);
    ok(await p.isVisible("#menuAmbassadeur"), "le menu du compte mène à la page ambassadeur");

    section("Retrait");
    r = await appel(A, "/api/admin/ambassadeurs/dev%3A3/actif", "POST", { actif: false });
    ok(r.s === 200 && (await appel(E, "/api/me/ambassadeur")).j.ambassadeur === false, "rôle retiré : la page n'est plus visible");
    const liste = (await appel(A, "/api/admin/ambassadeurs")).j.ambassadeurs;
    ok(liste.length === 1 && liste[0].actif === false && liste[0].gagne === 2000, "l'admin garde le bilan d'un ambassadeur retiré");
  } finally { nettoyer(); sql("UPDATE users SET pays = 'CI' WHERE id = 'dev:3'"); await nav.close(); fin(); }
})();
