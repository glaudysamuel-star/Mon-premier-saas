// Communauté WhatsApp : chaîne ouverte à tous et groupe des abonnés, liens réglés dans l'admin (onglet Réglages).
// Tous les inscrits voient les deux boutons : « Chaîne WhatsApp Fichéo » (vert, ouvert à tous) et « Groupe VIP WhatsApp ».
// Le lien VIP n'est donné par le serveur que pendant l'abonnement : bouton vert ; sinon (essai, expiré) orange avec cadenas,
// « Réservé aux abonnés », qui mène aux formules.
const { chromium } = require("playwright");
const { B, sql, suite, session, appel, page } = require("./outils");
const { ok, section, fin } = suite("24-communaute");
const LIEN = "https://chat.whatsapp.com/AbCdEf123456", CHAINE = "https://whatsapp.com/channel/0029VaXyZ123abcDEF";
const v = (x) => x == null ? "NULL" : typeof x === "number" ? String(x) : `'${String(x).replace(/'/g, "''")}'`;
let avant = [];

(async () => {
  const nav = await chromium.launch();
  try {
    const A = await session(1), P = await session(5), N = await session(6);
    const now = Date.now();
    sql("DELETE FROM rate");
    // Comptes complets (sinon l'application ouvre l'écran « Bienvenue ») ; état d'origine remis à la fin
    avant = sql("SELECT id, cgu_at, whatsapp, drena, iepp, secteur, abonne_jusqua FROM users WHERE id IN ('dev:5', 'dev:6')");
    sql(`UPDATE users SET cgu_at = COALESCE(cgu_at, ${now}), whatsapp = COALESCE(whatsapp, '+2250709090909'), drena = COALESCE(drena, 'Divo'),
      iepp = COALESCE(iepp, 'Divo 3'), secteur = COALESCE(secteur, 'Boudoukou') WHERE id IN ('dev:5', 'dev:6')`);
    sql("DELETE FROM commandes WHERE id = 'cmd_communaute0000000001'");
    sql("DELETE FROM reglages WHERE cle IN ('general.communaute', 'general.chaine')");

    section("Admin : réglage du lien");
    let r = await appel(A, "/api/admin/reglages", "POST", { communaute: "https://exemple.com/groupe" });
    ok(r.s === 400 && r.j.erreurs && r.j.erreurs.communaute, "un lien qui n'est pas WhatsApp est refusé");
    r = await appel(A, "/api/admin/reglages", "POST", { communaute: "javascript:alert(1)" });
    ok(r.s === 400, "un lien dangereux est refusé");
    r = await appel(A, "/api/admin/reglages", "POST", { communaute: LIEN });
    ok(r.s === 200 && (await appel(A, "/api/admin/reglages")).j.communaute === LIEN, "un lien de groupe WhatsApp est enregistré");
    r = await appel(A, "/api/admin/reglages", "POST", { communaute: "Rejoignez mon groupe WhatsApp : https://chat.whatsapp.com/K9EAzyWDzwXYZ123abc?mode=ems_copy_t" });
    ok(r.s === 200 && (await appel(A, "/api/admin/reglages")).j.communaute === "https://chat.whatsapp.com/K9EAzyWDzwXYZ123abc",
      "lien copié depuis WhatsApp (avec « ?mode=… », dans le message d'invitation) : accepté et nettoyé");
    r = await appel(A, "/api/admin/reglages", "POST", { communaute: "https://chat.whatsapp.com.exemple.com/K9EAzyWDzwXYZ123abc" });
    ok(r.s === 400, "un faux domaine qui imite WhatsApp est refusé");
    r = await appel(A, "/api/admin/reglages", "POST", { communaute: LIEN });
    r = await appel(A, "/api/admin/reglages", "POST", { chaine: CHAINE });
    ok(r.s === 200 && (await appel(A, "/api/admin/reglages")).j.chaine === CHAINE, "un lien de chaîne WhatsApp est enregistré");
    ok((await appel(P, "/api/admin/reglages", "POST", { communaute: LIEN })).s === 403, "un enseignant ne peut pas changer le lien");

    section("Serveur : lien VIP réservé aux abonnés en cours");
    sql(`UPDATE users SET abonne_jusqua = NULL WHERE id = 'dev:6'`);
    r = (await appel(N, "/api/me/communaute")).j;
    ok(r.groupe === null && r.groupeExiste === true && r.abonne === false && !JSON.stringify(r).includes(LIEN), "sans paiement : le groupe existe, mais son lien n'est pas envoyé");
    ok(r.chaine === CHAINE, "sans paiement : la chaîne est donnée");
    sql(`UPDATE users SET abonne_jusqua = ${now + 30 * 86400_000}, suspendu = 0 WHERE id = 'dev:5'`);
    r = (await appel(P, "/api/me/communaute")).j;
    ok(r.groupe === LIEN && r.abonne === true && r.jusqua === now + 30 * 86400_000, "abonnement en cours : le lien VIP est donné, avec la date de fin");
    ok([401, 403].includes((await appel(null, "/api/me/communaute")).s), "sans connexion : refusé");

    section("Application : boutons sur l'accueil");
    const p = await page(nav, "telephone", P);
    await p.goto(B + "/app/#/"); await p.waitForSelector("#carteCommunaute a.groupe-abonnes");
    ok(await p.getAttribute("#carteCommunaute a.groupe-abonnes", "href") === LIEN && !(await p.$("#carteCommunaute .verrou")) && /Groupe VIP WhatsApp/.test(await p.textContent("#carteCommunaute a.groupe-abonnes")) && await p.$("#carteCommunaute a.groupe-abonnes.wa") && !/Réservé/.test(await p.textContent("#carteCommunaute")), "l'abonné : « Groupe VIP WhatsApp » vert, sans cadenas, ouvre le groupe");
    ok(await p.getAttribute("#carteCommunaute a.chaine-ficheo", "href") === CHAINE, "l'abonné : bouton vert « Chaîne WhatsApp Fichéo »");
    ok(p.erreurs.length === 0, "aucune erreur JavaScript " + p.erreurs.join(" | "));
    const n = await page(nav, "telephone", N);
    await n.goto(B + "/app/#/"); await n.waitForSelector("#carteCommunaute a.groupe-abonnes.verrou");
    const t = await n.textContent("#carteCommunaute a.groupe-abonnes");
    ok(/Groupe VIP WhatsApp/.test(t) && await n.$("#carteCommunaute a.groupe-abonnes.btn-accent") && /Réservé aux abonnés/.test(t) && await n.$("#carteCommunaute a.groupe-abonnes svg") && await n.getAttribute("#carteCommunaute a.groupe-abonnes", "href") === "#/abonnement",
      "non abonné : « Groupe VIP WhatsApp » orange avec cadenas et « Réservé aux abonnés », mène aux formules");
    ok(await n.getAttribute("#carteCommunaute a.chaine-ficheo", "href") === CHAINE && await n.$eval("#carteCommunaute a.bouton-communaute", (e) => e.classList.contains("chaine-ficheo") && e.classList.contains("wa")), "non abonné : la chaîne (bouton vert) est ouverte, en premier");
    ok(!(await n.content()).includes(LIEN), "non abonné : le lien du groupe n'est nulle part dans la page");
    await n.screenshot({ path: "tests/resultats/24-non-abonne.png", fullPage: true });
    await p.screenshot({ path: "tests/resultats/24-abonne.png", fullPage: true });
    await n.click("#carteCommunaute a.groupe-abonnes"); await n.waitForSelector(".offre");
    ok(true, "le bouton réservé ouvre la page des formules");

    section("Fin de l'abonnement");
    sql(`UPDATE users SET abonne_jusqua = ${Date.now() - 60_000} WHERE id = 'dev:5'`);
    r = (await appel(P, "/api/me/communaute")).j;
    ok(r.groupe === null && r.abonne === false && r.groupeExiste === true, "abonnement expiré : le lien VIP n'est plus donné");
    await p.reload(); await p.waitForSelector("#carteCommunaute a.groupe-abonnes.verrou");
    ok(/Réservé aux abonnés/.test(await p.textContent("#carteCommunaute a.groupe-abonnes")) && !(await p.content()).includes(LIEN), "le bouton VIP redevient orange avec cadenas");
    sql(`UPDATE users SET abonne_jusqua = ${Date.now() + 86400_000} WHERE id = 'dev:5'`);
    await p.reload(); await p.waitForSelector("#carteCommunaute a.groupe-abonnes.wa");
    ok(true, "réabonné : le bouton redevient vert");

    section("Lien retiré");
    sql(`UPDATE users SET abonne_jusqua = ${Date.now() + 86400_000} WHERE id = 'dev:5'`);
    ok((await appel(A, "/api/admin/reglages", "POST", { communaute: "", chaine: "" })).s === 200 && (await appel(P, "/api/me/communaute")).j.groupe === null, "champs vidés : plus de liens");
    await p.reload(); await p.waitForSelector("#newClass"); await p.waitForTimeout(1500);
    ok(!(await p.$("#carteCommunaute")), "la carte disparaît de l'accueil");
  } catch (e) {
    ok(false, "le test s'est arrêté : " + e.message.split("\n")[0]);
  } finally {
    sql("DELETE FROM commandes WHERE id = 'cmd_communaute0000000001'");
    sql("DELETE FROM reglages WHERE cle IN ('general.communaute', 'general.chaine')");
    for (const u of avant) sql(`UPDATE users SET cgu_at = ${v(u.cgu_at)}, whatsapp = ${v(u.whatsapp)}, drena = ${v(u.drena)}, iepp = ${v(u.iepp)}, secteur = ${v(u.secteur)}, abonne_jusqua = ${v(u.abonne_jusqua)} WHERE id = '${u.id}'`);
    await nav.close(); fin();
  }
})();
