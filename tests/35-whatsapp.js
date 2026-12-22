// Messages WhatsApp automatiques : réglages (super-admin, jeton chiffré et masqué), accord de l'enseignant (case à l'inscription et dans Mon compte),
// bienvenue à la première inscription, confirmation après un paiement, une seule fois, échecs notés sans bloquer. Imitation de l'API WhatsApp (tests/mock-saspay.js).
// Comptes dev:1 (super-admin), dev:2, dev:3. Ne dépend d'aucun autre test.
const { chromium } = require("playwright");
const { B, M, SECRET, sleep, sql, suite, session, appel, remiseAZero, page } = require("./outils");
const { ok, section, fin } = suite("35-whatsapp");

const JETON = "EAAimitationlocale" + "X".repeat(40) + "WXYZ";
const inscrire = (c, o = {}) => appel(c, "/api/me/inscription", "POST", { nom: "KONAN Paul", whatsapp: "0708080808", drena: "Divo", iepp: "Divo 3", secteur: "Les Palmiers",
  cgu: true, profil: "enseignant", typeEcole: "public", ...o });
const envois = async () => (await (await fetch(M + "/__graph")).json());

(async () => {
  const nav = await chromium.launch();
  try {
    remiseAZero();
    sql("DELETE FROM whatsapp_envois"); sql("DELETE FROM reglages WHERE cle LIKE 'wa.%'");
    for (const id of ["dev:2", "dev:3"]) { sql(`DELETE FROM sessions WHERE user_id = '${id}'`); sql(`DELETE FROM users WHERE id = '${id}'`); }
    const A = await session(1);

    section("Réglages (super-admin)");
    let r = await appel(A, "/api/admin/whatsapp");
    ok(r.s === 200 && r.j.actif === false && r.j.jeton === null, "hors service au départ");
    r = await appel(A, "/api/admin/whatsapp", "POST", { numeroId: "abc", jeton: "court", modeleInscription: "Bienvenue Fichéo" });
    ok(r.s === 400 && r.j.erreurs.numeroId && r.j.erreurs.jeton && r.j.erreurs.modeleInscription, "champs vérifiés par le serveur");
    ok((await appel(A, "/api/admin/whatsapp", "POST", { actif: true })).s === 400, "mise en service refusée sans numéro ni jeton");
    r = await appel(A, "/api/admin/whatsapp", "POST", { numeroId: "123456789012345", jeton: JETON, modeleInscription: "ficheo_bienvenue", modeleAbonnement: "ficheo_paiement", langue: "fr", actif: true });
    ok(r.s === 200, "réglages enregistrés, messages en service");
    r = await appel(A, "/api/admin/whatsapp");
    ok(r.j.actif && r.j.jeton === "••••WXYZ" && !r.t.includes(JETON.slice(0, 20)), "le jeton n'est jamais renvoyé (seulement « ••••WXYZ »)");
    ok(!sql("SELECT valeur FROM reglages WHERE cle = 'wa.jeton'")[0].valeur.includes("EAA"), "jeton chiffré dans la base");

    section("Bienvenue à l'inscription (avec accord)");
    const S = await session(2), T = await session(3);
    r = await inscrire(S, { waOk: true }); await sleep(800);
    let g = await envois(), d = g[g.length - 1];
    ok(r.s === 200 && g.length === 1 && d.to === "2250708080808" && d.modele === "ficheo_bienvenue" && d.langue === "fr" && d.params[0] === "KONAN Paul" && d.version === "v23.0" && d.numero === "123456789012345" && d.produit === "whatsapp",
      "message « bienvenue » envoyé au +225, avec le nom");
    ok(d.auth === "Bearer EAAim", "jeton envoyé seulement à WhatsApp, côté serveur");
    await inscrire(S, { waOk: true }); await sleep(500);
    ok((await envois()).length === 1, "pas de deuxième bienvenue si le profil est renvoyé");
    r = await inscrire(T, { nom: "BAMBA Issa", whatsapp: "0102030405" }); await sleep(500);
    ok(r.s === 200 && (await envois()).length === 1, "sans accord : aucun message");

    section("Confirmation après un paiement");
    ok((await appel(A, "/api/admin/paiement", "POST", { sandboxCle: "sk_test_imitation_ABCD1234wxyz", sandboxWebhook: SECRET, mode: "sandbox" })).s === 200, "paiement en mode test");
    sql("UPDATE users SET role = 'admin' WHERE id = 'dev:2'"); // en mode test, seuls les administrateurs peuvent payer
    const c = (await appel(S, "/api/paiement/commande", "POST", { offre: "annee" })).j.commande.id;
    const sess = sql(`SELECT saspay_session_id s FROM commandes WHERE id = '${c}'`)[0].s;
    await fetch(`${M}/__payer?s=${sess}&phone=0500000000&network=orange_ci&webhook=${SECRET}`); await sleep(1800);
    g = await envois(); d = g[g.length - 1];
    ok(sql(`SELECT statut FROM commandes WHERE id = '${c}'`)[0].statut === "payee" && d.modele === "ficheo_paiement" && d.params[0] === "KONAN Paul" && /année scolaire/.test(d.params[1]),
      "paiement réussi : message « paiement reçu » avec la formule");
    ok(sql(`SELECT statut FROM whatsapp_envois WHERE user_id = 'dev:2' AND type = 'abonnement'`)[0]?.statut === "envoye", "envoi noté (une fois par commande)");

    section("Échec : noté, sans bloquer");
    sql("UPDATE users SET whatsapp = '0700009999', wa_optin = 1 WHERE id = 'dev:3'"); sql("UPDATE users SET role = 'admin' WHERE id = 'dev:3'"); sql("DELETE FROM rate");
    const c2 = (await appel(T, "/api/paiement/commande", "POST", { offre: "carnet10" })).j.commande.id;
    await fetch(`${M}/__payer?s=${sql(`SELECT saspay_session_id s FROM commandes WHERE id = '${c2}'`)[0].s}&phone=0500000000&network=orange_ci&webhook=${SECRET}`); await sleep(1800);
    ok(sql(`SELECT statut FROM commandes WHERE id = '${c2}'`)[0].statut === "payee", "WhatsApp refuse : le paiement est quand même validé");
    ok(sql(`SELECT statut, detail FROM whatsapp_envois WHERE user_id = 'dev:3'`)[0]?.statut === "echec" && sql("SELECT COUNT(*) n FROM erreurs WHERE lieu = 'whatsapp'")[0].n >= 1, "échec noté pour l'admin");

    section("Relances de fin d'essai (tâche planifiée)");
    const J = 86400_000, tache = async () => { await fetch(B + "/cdn-cgi/handler/scheduled?cron=*/10+*+*+*+*"); await sleep(1500); };
    sql("DELETE FROM sessions WHERE user_id = 'dev:4'"); sql("DELETE FROM users WHERE id = 'dev:4'");
    const U = await session(4);
    r = await inscrire(U, { nom: "TRAORÉ Awa", whatsapp: "0505050505", waOk: true }); await sleep(500);
    if (r.s !== 200) console.log("inscription dev:4", r.s, r.t);
    ok((await appel(A, "/api/admin/whatsapp", "POST", { modeleFinEssai: "ficheo_fin_essai", modeleEssaiTermine: "ficheo_essai_termine" })).s === 200, "modèles de relance enregistrés");
    const avant = (await envois()).length;
    sql(`UPDATE users SET cgu_at = ${Date.now() - 13 * J}, essai_fin = ${Date.now() + J} WHERE id = 'dev:4'`);
    sql(`UPDATE users SET essai_fin = ${Date.now() + J} WHERE id = 'dev:3'`); // a payé un carnet : pas de relance
    await tache();
    g = await envois(); d = g[g.length - 1];
    ok(g.length === avant + 1 && d.modele === "ficheo_fin_essai" && d.to === "2250505050505" && d.params[0] === "TRAORÉ Awa", "2 jours avant la fin : « essai bientôt fini », seulement à qui n'a rien payé");
    await tache();
    ok((await envois()).length === avant + 1, "pas de deuxième relance pour le même essai");
    sql(`UPDATE users SET essai_fin = ${Date.now() - J} WHERE id = 'dev:4'`); await tache();
    g = await envois(); d = g[g.length - 1];
    ok(g.length === avant + 2 && d.modele === "ficheo_essai_termine", "essai fini depuis 1 jour : « essai terminé »");
    sql(`UPDATE users SET wa_optin = 0, essai_fin = ${Date.now() + J + 3600_000} WHERE id = 'dev:4'`); await tache();
    ok((await envois()).length === avant + 2, "sans accord pour les messages : aucune relance");
    sql("DELETE FROM sessions WHERE user_id = 'dev:4'"); sql("DELETE FROM users WHERE id = 'dev:4'");

    section("Mon compte : arrêter les messages");
    ok((await appel(S, "/api/me")).j.user.waOk === true, "accord visible dans le compte");
    await appel(S, "/api/me/profil", "POST", { nom: "KONAN Paul", whatsapp: "0708080808", waOk: false });
    ok(sql("SELECT wa_optin FROM users WHERE id = 'dev:2'")[0].wa_optin === 0, "case décochée : plus de messages");

    section("Test depuis l'admin, écrans");
    r = await appel(A, "/api/admin/whatsapp/tester", "POST", { numero: "07 12 34 56 78", type: "inscription" });
    ok(r.s === 200 && (await envois()).at(-1).to === "2250712345678", "message de test envoyé");
    r = await appel(A, "/api/admin/whatsapp/tester", "POST", { numero: "07 12 34 88 88", type: "inscription" });
    ok(r.s === 502 && /code 10/.test(r.j.error) && /Message de Meta : « \(#10\) Application does not have permission for this action — Numéro non lié »/.test(r.j.error) && !/<b>/.test(r.t), "test refusé : code et message exact de Meta, sans balise");
    sql("UPDATE users SET role = 'user' WHERE id = 'dev:2'");
    ok((await appel(S, "/api/admin/whatsapp")).s === 403 && (await appel(S, "/api/admin/whatsapp", "POST", { actif: false })).s === 403, "un compte non super-admin n'y a pas accès");
    const pa = await page(nav, "ordinateur", A);
    await pa.goto(`${B}/admin/#/reglages`); await pa.waitForSelector("#fWA", { timeout: 10000 }).catch(() => {});
    ok(/••••WXYZ/.test(await pa.getAttribute('#fWA [name="jeton"]', "placeholder") || "") && !(await pa.content()).includes(JETON), "carte « Messages WhatsApp » : jeton masqué");
    const pt = await page(nav, "telephone", T);
    sql("UPDATE users SET cgu_at = NULL WHERE id = 'dev:3'");
    await pt.goto(`${B}/app/`); await pt.waitForSelector('[name="waOk"]', { timeout: 10000 }).catch(() => {});
    ok(!!(await pt.$('[name="waOk"]')) && !(await pt.isChecked('[name="waOk"]')), "inscription : case WhatsApp, non cochée d'avance");
    ok(pa.erreurs.length === 0 && pt.erreurs.length === 0, "aucune erreur JavaScript" + [...pa.erreurs, ...pt.erreurs].join(" | "));
  } finally {
    sql("DELETE FROM whatsapp_envois"); sql("DELETE FROM reglages WHERE cle LIKE 'wa.%'"); sql("UPDATE users SET role = 'user' WHERE id IN ('dev:2', 'dev:3')");
    await nav.close();
    fin();
  }
})();
