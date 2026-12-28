// Tuile « Abonnés actifs » du tableau de bord de l'admin : détail de l'origine des abonnements en cours
// (payé par l'enseignant, formule école, jours ajoutés par l'admin, parrainage). Comptes dev:2 à dev:6, remis à la fin.
const { chromium } = require("playwright");
const { B, sql, suite, session, appel, page } = require("./outils");
const { ok, section, fin } = suite("46-abonnes-origine");

(async () => {
  sql("DELETE FROM rate");
  const A = await session(1);
  for (const n of [2, 3, 4, 5, 6]) await session(n);
  const now = Date.now(), J = 86400000, ids = ["dev:2", "dev:3", "dev:4", "dev:5", "dev:6"];
  const nettoyer = () => sql(`DELETE FROM droits WHERE motif = 'test46' OR commande_id LIKE 'cmd_t46_%'; DELETE FROM commandes WHERE id LIKE 'cmd_t46_%';
    UPDATE users SET abonne_jusqua = NULL, suspendu = 0 WHERE id IN (${ids.map((x) => `'${x}'`).join(",")})`);
  nettoyer();
  const avant = (await appel(A, "/api/admin/vue")).j.actifs;
  const droit = (u, origine, fin, cmd = null) => sql(`INSERT INTO droits (user_id, commande_id, debut, fin, origine, motif, cree_le) VALUES ('${u}', ${cmd ? `'${cmd}'` : "NULL"}, ${now - J}, ${fin}, '${origine}', 'test46', ${now})`);
  const commande = (id, u, type) => sql(`INSERT INTO commandes (id, user_id, offre_id, offre_nom, montant_xof, duree_jours, type, statut, mode, cree_le, payee_le) VALUES ('${id}', '${u}', 'test', 'Test', 2000, 365, '${type}', 'payee', 'live', ${now}, ${now})`);
  sql(`UPDATE users SET abonne_jusqua = ${now + 100 * J} WHERE id IN ('dev:2','dev:3','dev:4','dev:5')`);
  commande("cmd_t46_a", "dev:2", "annee_scolaire"); droit("dev:2", "paiement", now + 100 * J, "cmd_t46_a");
  commande("cmd_t46_c", "dev:2", "carnet"); droit("dev:2", "paiement", now + 300 * J, "cmd_t46_c");
  droit("dev:3", "ecole", now + 100 * J);
  droit("dev:4", "manuel", now + 30 * J); droit("dev:4", "paiement", now - 2 * J);
  droit("dev:5", "parrainage", now + 10 * J); droit("dev:5", "manuel", now + 100 * J);
  commande("cmd_t46_p", "dev:6", "parent"); droit("dev:6", "paiement", now + 30 * J, "cmd_t46_p");

  section("Calcul côté serveur");
  const v = (await appel(A, "/api/admin/vue")).j.actifs, d = (k) => v.origines[k] - avant.origines[k];
  ok(v.abonnes - avant.abonnes === 4, "4 abonnés de plus (le parent seul n'est pas abonné)");
  ok(d("paiement") === 1 && d("ecole") === 1 && d("manuel") === 2 && d("parrainage") === 0 && d("autre") === 0,
    "origine : payé 1 (le carnet ne compte pas), école 1, offerts 2 (droit expiré ignoré ; le droit qui finit le plus tard l'emporte)");
  ok(Object.values(v.origines).reduce((a, b) => a + b, 0) === v.abonnes, "le détail fait le total des abonnés actifs");

  section("Tuile");
  const nav = await chromium.launch();
  try {
    const p = await page(nav, "telephone", A);
    await p.goto(`${B}/admin/`); await p.waitForSelector("#detailAbonnes", { timeout: 30000 });
    const t = await p.textContent("#detailAbonnes");
    ok(/^dont /.test(t) && /payé eux-mêmes/.test(t) && /par l’école/.test(t) && /offerts par vous/.test(t), `ligne sous « Abonnés actifs » : « ${t} »`);
    ok(p.erreurs.length === 0, "aucune erreur dans la page");
  } finally { await nav.close(); nettoyer(); }
  fin();
})().catch((e) => { console.error(e); process.exit(1); });
