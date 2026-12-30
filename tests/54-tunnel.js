// Tunnel de vente (30/12/2026) : page /essai (choix du pays) et suite de messages WhatsApp pendant l'essai (jours 1, 3 et 7),
// un message selon l'étape où l'enseignant s'est arrêté, une seule fois. Imitation de l'API WhatsApp (tests/mock-saspay.js). Compte dev:4.
const { chromium } = require("playwright");
const { B, M, sleep, sql, suite, session, appel } = require("./outils");
const { ok, section, fin } = suite("54-tunnel");
const J = 86400_000;
const envois = async () => (await (await fetch(M + "/__graph")).json());
const tache = async () => { await fetch(B + "/cdn-cgi/handler/scheduled?cron=*/10+*+*+*+*"); await sleep(1500); };

(async () => {
  const nav = await chromium.launch();
  try {
    section("Page de vente /essai");
    const p = await (await nav.newContext({ viewport: { width: 390, height: 844 } })).newPage(); const erreurs = []; p.on("pageerror", (e) => erreurs.push(e.message));
    await p.goto(B + "/essai?pays=SN"); await p.waitForSelector("#offreTitre");
    ok(/Au Sénégal/.test(await p.textContent("#offreTitre")) && await p.isVisible("#offreAutres") && !(await p.isVisible("#offreListe")), "?pays=SN : offre du Sénégal (notes, moyennes, bulletins)");
    await p.click('[data-pays="CI"]');
    ok(/Côte d'Ivoire/.test(await p.textContent("#offreTitre")) && await p.isVisible("#offreListe"), "choix Côte d'Ivoire : offre complète (PNAPAS, APC)");
    ok((await p.$$('a.ess-cta[href="/app/"]')).length === 4 && erreurs.length === 0, "4 boutons vers l'inscription, aucune erreur");
    ok(!/\b\d[\d ]* ?F\b/.test(await p.textContent("main")), "aucun prix écrit sur la page (lien vers /tarifs)");
    await p.goto(B + "/essai?pays=SN"); await p.screenshot({ path: "/tmp/claude-0/s/632421285704/scratchpad/essai.png", fullPage: true });

    section("Suite WhatsApp de l'essai");
    sql("DELETE FROM whatsapp_envois"); sql("DELETE FROM reglages WHERE cle LIKE 'wa.%'");
    sql("DELETE FROM sessions WHERE user_id = 'dev:4'"); sql("DELETE FROM users WHERE id = 'dev:4'"); sql("DELETE FROM classes WHERE user_id = 'dev:4'"); sql("DELETE FROM commandes WHERE user_id = 'dev:4'");
    const A = await session(1), U = await session(4);
    let r = await appel(A, "/api/admin/whatsapp", "POST", { numeroId: "123456789012345", jeton: "EAAimitationlocale" + "X".repeat(40), modeleJ1: "ficheo_j1_liste", modeleJ3: "ficheo_j3_fiche", modeleJ7: "ficheo_j7_milieu", langue: "fr", actif: true });
    ok(r.s === 200, "3 modèles enregistrés par le super-admin");
    ok((await appel(A, "/api/admin/whatsapp", "POST", { modeleJ1: "Pas Bon" })).s === 400, "nom de modèle vérifié par le serveur");
    r = await appel(U, "/api/me/inscription", "POST", { nom: "TRAORÉ Awa", whatsapp: "0505050505", drena: "Divo", iepp: "Divo 3", secteur: "Les Palmiers", cgu: true, profil: "enseignant", typeEcole: "public", waOk: true });
    const now = Date.now();
    sql(`INSERT INTO classes (id, user_id, data, updated_at) VALUES ('cl_t54', 'dev:4', '{"eleves":[]}', ${now})`);
    sql(`UPDATE users SET cgu_at = ${now - 1.5 * J}, essai_fin = ${now + 12 * J} WHERE id = 'dev:4'`);
    const avant = (await envois()).length;
    await tache(); let g = await envois(), d = g[g.length - 1];
    ok(g.length === avant + 1 && d.modele === "ficheo_j1_liste" && d.to === "2250505050505" && d.params[0] === "TRAORÉ Awa", "jour 1, classe sans élèves : « photographiez votre liste »");
    await tache(); ok((await envois()).length === avant + 1, "pas de deuxième envoi");
    sql(`UPDATE classes SET data = '{"eleves":[{"nom":"KOFFI Ange"}]}' WHERE id = 'cl_t54'`); sql(`UPDATE users SET cgu_at = ${now - 3.5 * J} WHERE id = 'dev:4'`);
    await tache(); g = await envois(); d = g[g.length - 1];
    ok(g.length === avant + 2 && d.modele === "ficheo_j3_fiche", "jour 3, élèves mais aucune fiche imprimée : « imprimez votre première fiche »");
    sql(`INSERT INTO commandes (id, user_id, offre_id, offre_nom, montant_xof, duree_jours, statut, mode, cree_le, payee_le) VALUES ('cmd_t54', 'dev:4', 'carnet', 'x', 500, 365, 'payee', 'live', ${now}, ${now})`);
    sql(`UPDATE users SET cgu_at = ${now - 7.5 * J}, essai_fin = ${now + 6 * J} WHERE id = 'dev:4'`);
    await tache(); ok((await envois()).length === avant + 2, "a déjà payé : pas de message du jour 7");
    sql("DELETE FROM commandes WHERE id = 'cmd_t54'"); await tache(); g = await envois(); d = g[g.length - 1];
    ok(g.length === avant + 3 && d.modele === "ficheo_j7_milieu", "jour 7, rien payé : message du milieu de l'essai");
    sql("DELETE FROM whatsapp_envois WHERE type = 'j1_liste'"); sql(`UPDATE classes SET data = '{"eleves":[]}' WHERE id = 'cl_t54'`); sql(`UPDATE users SET cgu_at = ${now - 20 * J} WHERE id = 'dev:4'`);
    await tache(); ok((await envois()).length === avant + 3, "compte ancien : rien au lancement de la suite");
  } finally {
    sql("DELETE FROM whatsapp_envois"); sql("DELETE FROM reglages WHERE cle LIKE 'wa.%'"); sql("DELETE FROM classes WHERE id = 'cl_t54'"); sql("DELETE FROM commandes WHERE id = 'cmd_t54'");
    await nav.close(); fin();
  }
})();
