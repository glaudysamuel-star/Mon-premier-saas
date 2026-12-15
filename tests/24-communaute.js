// Communauté WhatsApp des abonnés : le lien se règle dans l'admin (onglet Réglages) et n'est donné par le serveur
// qu'aux enseignants qui ont payé. Bouton « Rejoindre la communauté » sur l'accueil de l'application.
const { chromium } = require("playwright");
const { B, sql, suite, session, appel, page } = require("./outils");
const { ok, section, fin } = suite("24-communaute");
const LIEN = "https://chat.whatsapp.com/AbCdEf123456";
const v = (x) => x == null ? "NULL" : typeof x === "number" ? String(x) : `'${String(x).replace(/'/g, "''")}'`;
let avant = [];

(async () => {
  const nav = await chromium.launch();
  try {
    const A = await session(1), P = await session(5), N = await session(6);
    const now = Date.now();
    sql("DELETE FROM rate");
    // Comptes complets (sinon l'application ouvre l'écran « Bienvenue ») ; état d'origine remis à la fin
    avant = sql("SELECT id, cgu_at, whatsapp, drena, iepp, secteur FROM users WHERE id IN ('dev:5', 'dev:6')");
    sql(`UPDATE users SET cgu_at = COALESCE(cgu_at, ${now}), whatsapp = COALESCE(whatsapp, '+2250709090909'), drena = COALESCE(drena, 'Divo'),
      iepp = COALESCE(iepp, 'Divo 3'), secteur = COALESCE(secteur, 'Boudoukou') WHERE id IN ('dev:5', 'dev:6')`);
    sql("DELETE FROM commandes WHERE id = 'cmd_communaute0000000001'");
    sql("DELETE FROM reglages WHERE cle = 'general.communaute'");

    section("Admin : réglage du lien");
    let r = await appel(A, "/api/admin/reglages", "POST", { communaute: "https://exemple.com/groupe" });
    ok(r.s === 400 && r.j.erreurs && r.j.erreurs.communaute, "un lien qui n'est pas WhatsApp est refusé");
    r = await appel(A, "/api/admin/reglages", "POST", { communaute: "javascript:alert(1)" });
    ok(r.s === 400, "un lien dangereux est refusé");
    r = await appel(A, "/api/admin/reglages", "POST", { communaute: LIEN });
    ok(r.s === 200 && (await appel(A, "/api/admin/reglages")).j.communaute === LIEN, "un lien de groupe WhatsApp est enregistré");
    ok((await appel(P, "/api/admin/reglages", "POST", { communaute: LIEN })).s === 403, "un enseignant ne peut pas changer le lien");

    section("Serveur : lien réservé aux enseignants qui ont payé");
    ok((await appel(N, "/api/me/communaute")).j.lien === null, "sans paiement : pas de lien");
    sql(`INSERT INTO commandes (id,user_id,offre_id,offre_nom,montant_xof,duree_jours,statut,mode,cree_le,payee_le) VALUES ('cmd_communaute0000000001','dev:5','annee','Année scolaire',2000,30,'payee','live',${now},${now})`);
    ok((await appel(P, "/api/me/communaute")).j.lien === LIEN, "après un paiement confirmé : le lien est donné");
    ok([401, 403].includes((await appel(null, "/api/me/communaute")).s), "sans connexion : refusé");

    section("Application : bouton sur l'accueil");
    const p = await page(nav, "telephone", P);
    await p.goto(B + "/app/#/"); await p.waitForSelector("#carteCommunaute a.wa");
    ok(await p.getAttribute("#carteCommunaute a.wa", "href") === LIEN && /Rejoindre la communauté/.test(await p.textContent("#carteCommunaute")), "l'abonné voit « Rejoindre la communauté » avec le bon lien");
    ok(p.erreurs.length === 0, "aucune erreur JavaScript " + p.erreurs.join(" | "));
    const n = await page(nav, "telephone", N);
    await n.goto(B + "/app/#/"); await n.waitForSelector("#newClass"); await n.waitForTimeout(1500);
    ok(!(await n.$("#carteCommunaute")), "un enseignant en essai ne voit pas le bouton");

    section("Lien retiré");
    ok((await appel(A, "/api/admin/reglages", "POST", { communaute: "" })).s === 200 && (await appel(P, "/api/me/communaute")).j.lien === null, "champ vidé : plus de lien");
    await p.reload(); await p.waitForSelector("#newClass"); await p.waitForTimeout(1500);
    ok(!(await p.$("#carteCommunaute")), "le bouton disparaît de l'accueil");
  } catch (e) {
    ok(false, "le test s'est arrêté : " + e.message.split("\n")[0]);
  } finally {
    sql("DELETE FROM commandes WHERE id = 'cmd_communaute0000000001'");
    sql("DELETE FROM reglages WHERE cle = 'general.communaute'");
    for (const u of avant) sql(`UPDATE users SET cgu_at = ${v(u.cgu_at)}, whatsapp = ${v(u.whatsapp)}, drena = ${v(u.drena)}, iepp = ${v(u.iepp)}, secteur = ${v(u.secteur)} WHERE id = '${u.id}'`);
    await nav.close(); fin();
  }
})();
