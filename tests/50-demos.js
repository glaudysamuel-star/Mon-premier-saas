// Comptes démo par pays et statistiques par pays dans l'admin (30/12/2026)
const { chromium } = require("playwright");
const { B, sql, suite, session, appel, remiseAZero, sansLimite } = require("./outils");
const { ok, section, fin } = suite("50-demos");

(async () => {
  const nav = await chromium.launch();
  try {
    remiseAZero(); sansLimite();
    sql(`DELETE FROM sessions WHERE user_id LIKE 'demo:%'`); sql(`DELETE FROM classes WHERE user_id LIKE 'demo:%'`); sql(`DELETE FROM users WHERE id LIKE 'demo:%'`);
    const A = await session(1), E = await session(2);

    section("Réservé au super-administrateur");
    sql("UPDATE users SET role = 'admin' WHERE id = 'dev:2'");
    let r = await appel(E, "/api/admin/demos");
    ok(r.s === 403, "un simple admin ne voit pas les comptes démo (403)");
    r = await appel(E, "/api/admin/demos/SN", "POST", {});
    ok(r.s === 403, "un simple admin ne peut pas ouvrir de compte démo (403)");
    sql("UPDATE users SET role = 'user' WHERE id = 'dev:2'");
    r = await appel(null, "/api/admin/demos");
    ok(r.s === 401 || r.s === 403, "sans connexion : refusé");

    section("Liste et ouverture");
    r = await appel(A, "/api/admin/demos");
    ok(r.s === 200 && r.j.demos.length === 8 && !r.j.demos.some((d) => d.pays === "CI"), "8 pays proposés (sans la Côte d'Ivoire)");
    ok(r.j.demos.every((d) => !d.cree), "aucun compte démo au départ");
    ok((await appel(A, "/api/admin/demos/CI", "POST", {})).s === 400, "Côte d'Ivoire refusée");
    ok((await appel(A, "/api/admin/demos/XX", "POST", {})).s === 400, "pays inconnu refusé");
    r = await appel(A, "/api/admin/demos/SN", "POST", {});
    ok(r.s === 200 && /^\/api\/demo\/entrer\?c=[a-f0-9-]{73}$/.test(r.j.lien), "lien à usage unique reçu");
    const u = sql(`SELECT pays, profil, whatsapp, wa_optin, acces_vie, cgu_at, role FROM users WHERE id = 'demo:SN'`)[0];
    ok(u && u.pays === "SN" && u.profil === "enseignant" && u.whatsapp === null && u.wa_optin === 0 && u.acces_vie === 1 && u.cgu_at && u.role === "user",
      "compte démo Sénégal : pays SN, sans WhatsApp, accès complet, simple utilisateur");
    ok(sql(`SELECT COUNT(*) AS n FROM demo_codes WHERE code_hash = '${r.j.lien.split("c=")[1]}'`)[0].n === 0, "le code n'est pas gardé en clair");

    section("Entrée par le lien");
    let e = await fetch(B + r.j.lien, { redirect: "manual" });
    const cookie = (e.headers.get("set-cookie") || "").split(";")[0];
    ok(e.status === 302 && e.headers.get("location") === "/app/" && cookie.startsWith("ficheo_session="), "le lien ouvre une session et renvoie vers l'application");
    const moi = await appel(cookie, "/api/me");
    ok(moi.s === 200 && moi.j.user && moi.j.user.pays === "SN", "la session est celle du compte démo Sénégal");
    ok(moi.j.user.onboarded === true, "le compte démo arrive sur l'accueil, pas sur l'inscription");
    ok((await appel(cookie, "/api/admin/demos")).s === 403, "le compte démo n'a pas accès à l'admin");
    let pr = await appel(cookie, "/api/me/profil", "POST", { nom: "Démo Sénégal", whatsapp: "", drena: "Dakar", iepp: "IEF Pikine", waOk: true });
    ok(pr.s === 200 && pr.j.user.whatsapp === null && pr.j.user.waOk === false, "Mon compte : enregistré sans numéro WhatsApp, messages refusés");
    pr = await appel(cookie, "/api/me/profil", "POST", { nom: "Démo Sénégal", whatsapp: "77 123 45 67", drena: "Dakar", iepp: "IEF Pikine", waOk: true });
    ok(pr.s === 200 && pr.j.user.whatsapp === null && sql(`SELECT whatsapp, wa_optin FROM users WHERE id = 'demo:SN'`)[0].wa_optin === 0, "un numéro tapé n'est jamais gardé sur un compte démo");
    pr = await appel(cookie, "/api/me/inscription", "POST", { nom: "Démo Sénégal", whatsapp: "", drena: "Dakar", iepp: "IEF Pikine", cgu: true, profil: "enseignant", typeEcole: "public" });
    ok(pr.s === 200 && pr.j.user.onboarded === true, "inscription acceptée sans numéro WhatsApp");
    e = await fetch(B + r.j.lien, { redirect: "manual" });
    ok(e.status === 302 && !e.headers.get("set-cookie"), "le lien ne sert qu'une fois");
    e = await fetch(B + "/api/demo/entrer?c=" + "a".repeat(73), { redirect: "manual" });
    ok(e.status === 302 && !e.headers.get("set-cookie"), "un faux code n'ouvre rien");
    r = await appel(A, "/api/admin/demos/ML", "POST", {});
    sql(`UPDATE demo_codes SET expire_le = 1 WHERE user_id = 'demo:ML'`);
    e = await fetch(B + r.j.lien, { redirect: "manual" });
    ok(!e.headers.get("set-cookie"), "un lien de plus de 10 minutes n'ouvre rien");

    section("Statistiques par pays (démos exclues)");
    sql(`UPDATE users SET pays = 'SN' WHERE id = 'dev:2'`);
    const s = (await appel(A, "/api/admin/statistiques")).j;
    const sn = (s.pays || []).find((x) => x.pays === "SN");
    ok((sn ? sn.inscrits : 0) === sql(`SELECT COUNT(*) AS n FROM users WHERE cgu_at IS NOT NULL AND pays = 'SN' AND id NOT LIKE 'demo:%'`)[0].n, "Sénégal compté, sans le compte démo");
    ok(!(s.profils || []).some((x) => x.inscrits === undefined), "catégories toujours présentes");
    r = await appel(A, "/api/admin/utilisateurs/dev%3A2/pays", "POST", { pays: "CM", motif: "Test du changement" });
    ok(r.s === 200 && sql(`SELECT pays FROM users WHERE id = 'dev:2'`)[0].pays === "CM", "l'admin peut passer un compte au Cameroun");
    ok((await appel(A, "/api/admin/utilisateurs/dev%3A2/pays", "POST", { pays: "FR", motif: "Test du changement" })).s === 400, "pays hors liste refusé");
    sql(`UPDATE users SET pays = NULL WHERE id = 'dev:2'`);

    section("Écrans de l'admin");
    const ctx = await nav.newContext({ viewport: { width: 1280, height: 900 } });
    await ctx.addCookies([{ name: A.split("=")[0], value: A.split("=").slice(1).join("="), url: B }]);
    const p = await ctx.newPage(); const erreurs = []; p.on("pageerror", (x) => erreurs.push(x.message));
    await p.goto(B + "/admin/#/statistiques"); await p.waitForSelector("text=Par pays");
    ok(await p.locator("text=🇸🇳 Sénégal").count() > 0 && await p.locator("text=🇳🇪 Niger").count() > 0, "carte « Par pays » avec les 9 pays");
    await p.goto(B + "/admin/#/demos"); await p.waitForSelector("[data-demo=SN]");
    ok(await p.locator("[data-demo]").count() === 8, "écran Comptes démo : 8 pays");
    await p.click("[data-demo=TG]"); await p.waitForSelector("#demoUrl");
    ok((await p.inputValue("#demoUrl")).includes("/api/demo/entrer?c="), "le lien s'affiche, prêt à copier");
    await p.goto(B + "/admin/#/utilisateurs/dev%3A2"); await p.waitForSelector("#chPays"); await p.click("#chPays");
    ok(await p.locator("dialog select[name=pays] option").count() === 9, "changer le pays : les 9 pays proposés");
    ok(erreurs.length === 0, "aucune erreur JavaScript" + (erreurs.length ? " : " + erreurs.join(" | ") : ""));
    await ctx.close();
  } finally {
    sql(`DELETE FROM sessions WHERE user_id LIKE 'demo:%'`); sql(`DELETE FROM classes WHERE user_id LIKE 'demo:%'`); sql(`DELETE FROM users WHERE id LIKE 'demo:%'`);
    sql(`DELETE FROM demo_codes`); sql(`UPDATE users SET role = 'user', pays = NULL WHERE id = 'dev:2'`);
    await nav.close();
    fin();
  }
})();
