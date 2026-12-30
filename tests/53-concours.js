// Admin → Parrainage : classement du concours « ambassadeur » par pays (demande du propriétaire, 30/12/2026).
// Données fictives : parrains dev:3 (SN), dev:4 (SN), dev:5 (ML) ; filleuls dev:6 à dev:9. Tout est remis à la fin.
const { chromium } = require("playwright");
const { B, sql, suite, session, appel } = require("./outils");
const { ok, section, fin } = suite("53-concours");
const J = 86400_000, now = Date.now();
const nettoyer = () => { sql("DELETE FROM parrainages WHERE parrain_id IN ('dev:3','dev:4','dev:5')"); sql("DELETE FROM commandes WHERE id LIKE 'cmd_cc%'"); };

(async () => {
  const nav = await chromium.launch();
  try {
    const A = await session(1), S = await session(2);
    for (const n of [3, 4, 5, 6, 7, 8, 9]) await session(n);
    nettoyer();
    sql(`UPDATE users SET pays = 'SN', suspendu = 0 WHERE id IN ('dev:3','dev:4')`); sql(`UPDATE users SET pays = 'ML', suspendu = 0 WHERE id = 'dev:5'`);
    const cmd = (id, user, statut, mode, payee, type = "carnet") => sql(`INSERT INTO commandes (id, user_id, offre_id, offre_nom, montant_xof, duree_jours, statut, mode, cree_le, payee_le, type)
      VALUES ('${id}', '${user}', '${type === "annee_scolaire" ? "annee" : "carnet"}', 'x', 1000, 30, '${statut}', '${mode}', ${payee}, ${payee}, '${type}')`);
    const lien = (filleul, parrain, statut, commande) => sql(`INSERT INTO parrainages (filleul_id, parrain_id, inscrit_le, statut, commande_id, jours) VALUES ('${filleul}', '${parrain}', ${now - 5 * J}, '${statut}', ${commande ? `'${commande}'` : "NULL"}, 30)`);
    // dev:3 (SN) : 2 abonnés réels ; dev:4 (SN) : 1 abonné réel + 1 en mode test (ne compte pas) ; dev:5 (ML) : 1 abonné, 1 remboursé
    cmd("cmd_cc1", "dev:6", "payee", "live", now - 3 * J); lien("dev:6", "dev:3", "recompense", "cmd_cc1");
    cmd("cmd_cc2", "dev:7", "payee", "live", now - 2 * J); lien("dev:7", "dev:3", "attente", "cmd_cc2");
    cmd("cmd_cc3", "dev:8", "payee", "live", now - 2 * J); lien("dev:8", "dev:4", "recompense", "cmd_cc3");
    cmd("cmd_cc4", "dev:9", "payee", "sandbox", now - 2 * J); lien("dev:9", "dev:4", "recompense", "cmd_cc4");
    cmd("cmd_cc9", "dev:3", "payee", "live", now - 10 * J, "annee_scolaire"); // dev:3 est abonné à l'année

    section("Classement");
    let r = await appel(S, "/api/admin/ambassadeurs/concours");
    ok(r.s === 403 || r.s === 401, "un enseignant ne voit pas le classement");
    r = await appel(A, "/api/admin/ambassadeurs/concours");
    const sn = r.j.pays?.SN || [];
    ok(r.s === 200 && sn[0]?.id === "dev:3" && sn[0].abonnes === 2 && sn[0].annuel === true, "Sénégal : en tête le parrain qui a 2 abonnés, abonné à l'année");
    ok(sn[1]?.id === "dev:4" && sn[1].abonnes === 1 && sn[1].inscrits === 2 && sn[1].annuel === false, "un paiement en mode test ne compte pas comme abonné");
    ok(!r.j.pays.ML, "un parrain sans filleul n'apparaît pas");
    ok(typeof r.j.fin === "number" && r.j.termine === (now >= r.j.fin), "date de fin du concours renvoyée");
    sql("UPDATE users SET suspendu = 1 WHERE id = 'dev:3'");
    r = await appel(A, "/api/admin/ambassadeurs/concours");
    ok(r.j.pays.SN[0].id === "dev:4", "un compte suspendu est retiré du classement");
    sql("UPDATE users SET suspendu = 0 WHERE id = 'dev:3'");

    section("Écran de l'admin");
    const ctx = await nav.newContext({ viewport: { width: 400, height: 900 } });
    await ctx.addCookies([{ name: A.split("=")[0], value: A.split("=").slice(1).join("="), url: B }]);
    const p = await ctx.newPage(); const erreurs = []; p.on("pageerror", (e) => erreurs.push(e.message));
    await p.goto(B + "/admin/#/parrainage"); await p.waitForSelector("#concours table", { timeout: 15000 });
    const texte = await p.textContent("#concours");
    ok(/Sénégal/.test(texte) && /🏆/.test(texte) && /abonné à l’année/.test(texte) && erreurs.length === 0, "classement par pays affiché, 🏆 au premier, condition annuelle visible");
    await p.screenshot({ path: "/tmp/claude-0/s/632421285704/scratchpad/concours.png", fullPage: false });
  } finally { nettoyer(); sql("UPDATE users SET pays = NULL WHERE id IN ('dev:3','dev:4','dev:5')"); await nav.close(); fin(); }
})();
