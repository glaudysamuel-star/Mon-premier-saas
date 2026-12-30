// Suivi de l'installation sur le téléphone, page « Installation » et bandeau d'alertes de l'admin (30/12/2026)
const { chromium } = require("playwright");
const { B, sql, suite, session, appel, remiseAZero, sansLimite } = require("./outils");
const { ok, section, fin } = suite("51-installation");

(async () => {
  const nav = await chromium.launch();
  try {
    remiseAZero(); sansLimite(); sql("DELETE FROM appareils");
    const A = await session(1), E = await session(2);
    sql("UPDATE users SET cgu_at = COALESCE(cgu_at, 1), profil = 'enseignant', whatsapp = COALESCE(whatsapp, '+2250700000002') WHERE id = 'dev:2'");

    section("L'application signale l'appareil");
    ok((await appel(E, "/api/me/appareil", "POST", { installe: "oui", systeme: "android" })).s === 400, "valeur invalide refusée");
    ok((await appel(E, "/api/me/appareil", "POST", { installe: false, systeme: "windows" })).s === 400, "système inconnu refusé");
    ok((await appel(null, "/api/me/appareil", "POST", { installe: false, systeme: "android" })).s === 401, "sans connexion : refusé");
    ok((await appel(E, "/api/me/appareil", "POST", { installe: false, systeme: "android" })).s === 200, "navigateur Android noté");
    let a = sql("SELECT installe, systeme, vu_web_le FROM appareils WHERE user_id = 'dev:2'")[0];
    ok(a.installe === 0 && a.systeme === "android" && a.vu_web_le > 0, "pas installé, Android");

    section("Admin : chiffres et liste");
    ok((await appel(E, "/api/admin/installation")).s === 403, "réservé à l'admin");
    let r = await appel(A, "/api/admin/installation");
    ok(r.s === 200 && r.j.liste.some((u) => u.id === "dev:2" && u.systeme === "android") && r.j.totaux.navigateur >= 1, "l'enseignant apparaît dans « pas encore installé »");
    await appel(E, "/api/me/appareil", "POST", { installe: true, systeme: "android" });
    await appel(E, "/api/me/appareil", "POST", { installe: false, systeme: "android" });
    a = sql("SELECT installe, installe_le FROM appareils WHERE user_id = 'dev:2'")[0];
    ok(a.installe === 1 && a.installe_le > 0, "une fois installé, le statut reste acquis");
    r = await appel(A, "/api/admin/installation");
    ok(!r.j.liste.some((u) => u.id === "dev:2") && r.j.totaux.installes >= 1, "il sort de la liste et compte parmi les installés");

    section("Alerte : aide par l'IA coupée");
    sql("DELETE FROM reglages WHERE cle IN ('ia.actif', 'ia.anthropic.cle')");
    r = await appel(A, "/api/admin/alertes");
    ok(r.s === 200 && r.j.alertes.some((x) => x.cle === "ia" && /coupée/.test(x.texte)), "alerte quand l'aide par l'IA est coupée");
    sql("INSERT OR REPLACE INTO reglages (cle, valeur) VALUES ('ia.actif', '1')");
    r = await appel(A, "/api/admin/alertes");
    ok(r.j.alertes.some((x) => x.cle === "ia" && /aucune clé/.test(x.texte)), "alerte quand la clé manque");
    sql("INSERT OR REPLACE INTO reglages (cle, valeur) VALUES ('ia.anthropic.cle', 'v1.factice')");
    r = await appel(A, "/api/admin/alertes");
    ok(r.j.alertes.length === 0, "plus d'alerte quand tout est en service");
    ok((await appel(E, "/api/admin/alertes")).s === 403, "alertes réservées à l'admin");

    section("Écrans de l'admin");
    sql("DELETE FROM reglages WHERE cle IN ('ia.actif', 'ia.anthropic.cle')");
    sql("UPDATE appareils SET installe = 0, installe_le = NULL WHERE user_id = 'dev:2'");
    const ctx = await nav.newContext({ viewport: { width: 1280, height: 900 } });
    await ctx.addCookies([{ name: A.split("=")[0], value: A.split("=").slice(1).join("="), url: B }]);
    const p = await ctx.newPage(); const erreurs = []; p.on("pageerror", (x) => erreurs.push(x.message));
    await p.goto(B + "/admin/#/installation"); await p.waitForSelector("#msg-android");
    ok(/Chrome/.test(await p.inputValue("#msg-android")) && /Safari/.test(await p.inputValue("#msg-ios")), "messages tutoriels Android et iPhone");
    const lien = await p.getAttribute('a[href^="https://wa.me/"]', "href");
    ok(!!lien && /Chrome/.test(decodeURIComponent(lien)), "bouton WhatsApp avec le message Android");
    await p.waitForSelector("#alertesAdmin"); ok(/coupée/.test(await p.textContent("#alertesAdmin")), "bandeau d'alerte en haut de la page");
    await p.goto(B + "/admin/#/vue"); await p.waitForTimeout(1500);
    ok(await p.isVisible("#alertesAdmin"), "le bandeau reste sur les autres pages");
    ok(erreurs.length === 0, "aucune erreur JavaScript" + (erreurs.length ? " : " + erreurs.join(" | ") : ""));
    await ctx.close();
  } finally {
    sql("DELETE FROM appareils"); sql("DELETE FROM reglages WHERE cle IN ('ia.actif', 'ia.anthropic.cle')");
    await nav.close();
    fin();
  }
})();
