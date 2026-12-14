// Sécurité : admin sans droits, données d'un autre enseignant, entrées invalides, injections,
// secrets, en-têtes, cookies, limites de tentatives.
const { chromium } = require("playwright");
const { B, J, sleep, sql, suite, session, appel, remiseAZero, page } = require("./outils");
const { ok, section, fin } = suite("04-securite");

const ROUTES_ADMIN = [
  ["GET", "/api/admin/moi"], ["GET", "/api/admin/vue"], ["GET", "/api/admin/utilisateurs"], ["GET", "/api/admin/utilisateurs?format=csv"],
  ["GET", "/api/admin/utilisateurs/dev:1"], ["POST", "/api/admin/utilisateurs/dev:2/jours", { jours: 365, motif: "essai pirate" }],
  ["POST", "/api/admin/utilisateurs/dev:1/suspension", { suspendu: true, motif: "essai pirate" }],
  ["GET", "/api/admin/commandes"], ["GET", "/api/admin/commandes?format=csv"],
  ["POST", "/api/admin/commandes/cmd_00000000000000000000/rembourser", { motif: "essai pirate" }],
  ["POST", "/api/admin/commandes/cmd_00000000000000000000/verifier", {}],
  ["GET", "/api/admin/offres"], ["POST", "/api/admin/offres/mois", { prix_xof: 100 }],
  ["GET", "/api/admin/reglages"], ["POST", "/api/admin/reglages", { whatsapp: "0700000000" }],
  ["GET", "/api/admin/paiement"], ["POST", "/api/admin/paiement", { mode: "live", confirmation: "REEL" }],
  ["POST", "/api/admin/paiement/tester", { mode: "sandbox" }], ["GET", "/api/admin/journaux"], ["GET", "/api/admin/sauvegarde"],
];

(async () => {
  const nav = await chromium.launch();
  try {
    remiseAZero();
    const A = await session(1), E = await session(2);
    const abonne = () => sql("SELECT abonne_jusqua a, suspendu s FROM users WHERE id IN ('dev:1','dev:2') ORDER BY id");

    section("Espace admin sans droits");
    const avant = JSON.stringify(abonne());
    const sans = await Promise.all(ROUTES_ADMIN.map(([m, c, b]) => appel(null, c, m, b)));
    ok(sans.every((r) => r.s === 401), `sans connexion : les ${ROUTES_ADMIN.length} routes admin répondent 401`);
    const ens = await Promise.all(ROUTES_ADMIN.map(([m, c, b]) => appel(E, c, m, b)));
    ok(ens.every((r) => r.s === 403), `enseignant connecté : les ${ROUTES_ADMIN.length} routes admin répondent 403 (${ens.map((r) => r.s).join(",")})`);
    ok(JSON.stringify(abonne()) === avant, "aucune donnée modifiée par ces tentatives");
    ok(ens.every((r) => !/@|sk_|whsec|KOUAM/.test(r.t)), "aucune donnée dans les réponses refusées");
    sql("UPDATE users SET role = 'admin' WHERE id = 'dev:2'");
    const adm = await Promise.all([["POST", "/api/admin/offres/mois", { prix_xof: 100 }], ["POST", "/api/admin/reglages", { whatsapp: "0700000000" }],
      ["POST", "/api/admin/paiement", { mode: "sandbox" }]].map(([m, c, b]) => appel(E, c, m, b)));
    ok(adm.every((r) => r.s === 403), "admin simple : offres, réglages et SasPay réservés au super-admin");
    const susp = await appel(E, "/api/admin/utilisateurs/dev:1/suspension", "POST", { suspendu: true, motif: "test de sécurité" });
    ok(susp.s >= 400 && sql("SELECT suspendu FROM users WHERE id = 'dev:1'")[0].suspendu === 0, "un admin ne peut pas suspendre le super-admin");
    sql("UPDATE users SET role = 'user' WHERE id = 'dev:2'");
    const pa = await page(nav, "telephone", E);
    await pa.goto(B + "/admin/"); await sleep(1500);
    ok(!(await pa.isVisible("#fPaiement")) && !/KOUAMÉ|test@exemple/.test(await pa.textContent("body")), "page /admin/ ouverte par un enseignant : aucune donnée affichée");
    await pa.context().close();

    section("Données d'un autre enseignant");
    const idA = "classeAdminSecu01";
    await appel(A, `/api/classes/${idA}`, "PUT", { data: { classe: "CM2 secret", eleves: [{ id: "e1secu00", nom: "ÉLÈVE Confidentiel" }] }, updatedAt: Date.now() });
    const voler = await appel(E, `/api/classes/${idA}`, "PUT", { data: { classe: "volée" }, updatedAt: Date.now() + J });
    ok(voler.s === 404, "écrire dans la classe d'un autre : refusé (404)");
    ok((await appel(E, `/api/classes/${idA}`, "DELETE", { updatedAt: Date.now() + J })).s === 404, "supprimer la classe d'un autre : refusé (404)");
    const reste = sql(`SELECT user_id, data, deleted FROM classes WHERE id = '${idA}'`)[0];
    ok(reste.user_id === "dev:1" && reste.deleted === 0 && reste.data.includes("CM2 secret"), "la classe de l'autre est intacte");
    const miennes = (await appel(E, "/api/classes")).j.classes;
    ok(miennes.every((c) => c.id !== idA) && !JSON.stringify(miennes).includes("Confidentiel"), "la liste de mes classes ne contient que les miennes");
    const exp = await appel(E, "/api/me/export");
    ok(!exp.t.includes("Confidentiel") && !exp.t.includes("test@exemple.ci"), "l'export ne contient que mes données");
    const cmdA = sql("SELECT id FROM commandes WHERE user_id = 'dev:1' LIMIT 1")[0]?.id || "cmd_00000000000000000000";
    ok((await appel(E, "/api/paiement/commande/" + cmdA)).s === 404 && (await appel(E, `/api/me/paiements/${cmdA}/facture`)).s === 404,
      "commande et facture d'un autre : introuvables");
    ok(!JSON.stringify((await appel(E, "/api/me/paiements")).j).includes(cmdA), "mes paiements ne listent pas ceux des autres");

    section("Sessions et cookies");
    const r = await fetch(B + "/api/auth/dev?n=2", { method: "POST", headers: { origin: B } });
    const sc = r.headers.get("set-cookie");
    ok(/HttpOnly/i.test(sc) && /SameSite=Lax/i.test(sc), "cookie de session : HttpOnly et SameSite (illisible par un script)");
    const faux = E.replace(/=.*/, "=" + "a".repeat(43));
    ok((await appel(faux, "/api/me")).s === 401, "cookie inventé : refusé");
    const tmp = sc.split(";")[0];
    await appel(tmp, "/api/auth/logout", "POST");
    ok((await appel(tmp, "/api/me")).s === 401, "après déconnexion : l'ancienne session ne marche plus");
    ok((await appel(E, "/api/classes/abcdefgh12", "PUT", { data: {} }, { origin: "https://site-pirate.example" })).s === 403,
      "requête venant d'un autre site : refusée (403)");

    section("Entrées invalides (contrôlées par le serveur)");
    const cas = [
      ["/api/me/profil", "POST", { nom: "<script>alert(1)</script>", whatsapp: "0712345678" }, 400, "nom avec balises"],
      ["/api/me/profil", "POST", { nom: "", whatsapp: "" }, 400, "champs vides"],
      ["/api/me/profil", "POST", { nom: "A".repeat(200), whatsapp: "0712345678" }, 400, "nom trop long"],
      ["/api/me/profil", "POST", { nom: "YAO Koffi", whatsapp: "0912345678" }, 400, "numéro hors Côte d'Ivoire"],
      ["/api/me/profil", "POST", "{ce n'est pas du json", 400, "corps illisible"],
      ["/api/paiement/commande", "POST", { offre: "an' OR '1'='1" }, 400, "formule avec injection SQL"],
      ["/api/impressions", "POST", { type: "<b>" }, 400, "type de fiche inconnu"],
      ["/api/classes/abc", "PUT", { data: {} }, 404, "identifiant de classe trop court"],
      ["/api/classes/abcdefgh12", "PUT", { data: { x: "a".repeat(520_000) } }, 413, "classe trop volumineuse (> 500 ko)"],
    ];
    for (const [c, m, b, attendu, quoi] of cas) {
      const x = await appel(E, c, m, b);
      ok(x.s === attendu && x.j && typeof x.j.error === "string" && !/Error|stack|at \w+ \(|SQL/i.test(x.j.error), `${quoi} : refusé (${x.s}) avec un message simple`);
    }
    sql("UPDATE users SET role = 'admin' WHERE id = 'dev:2'");
    for (const [b, quoi] of [[{ jours: -5, motif: "geste" }, "jours négatifs"], [{ jours: "abc", motif: "geste" }, "jours non numériques"],
      [{ jours: 99999, motif: "geste" }, "jours trop nombreux"], [{ jours: 3, motif: "" }, "sans motif"]]) {
      ok((await appel(E, "/api/admin/utilisateurs/dev:2/jours", "POST", b)).s === 400, `admin, ajout de jours : ${quoi} refusé`);
    }
    sql("UPDATE users SET role = 'user' WHERE id = 'dev:2'"); sql("DELETE FROM rate");
    ok(sql("SELECT abonne_jusqua a FROM users WHERE id = 'dev:2'")[0].a === null, "aucun jour ajouté par ces entrées invalides");
    const rech = await appel(A, "/api/admin/utilisateurs?q=" + encodeURIComponent("'; DROP TABLE users; --"));
    const rech2 = await appel(A, "/api/admin/utilisateurs?q=" + encodeURIComponent("%"));
    ok(rech.s === 200 && rech.j.utilisateurs.length === 0 && rech2.j.utilisateurs.length === 0 && sql("SELECT COUNT(*) n FROM users")[0].n >= 2,
      "recherche admin avec injection SQL ou « % » : sans effet, la base est intacte");

    section("Affichage sûr (pas d'injection de code)");
    const idE = "classeXssSecu0001";
    const piege = `<img src=x onerror="window.__xss=1">`;
    await appel(E, `/api/classes/${idE}`, "PUT", { updatedAt: Date.now(), data: { classe: piege, ecole: piege, creeLe: Date.now(),
      eleves: [{ id: "e1xss000", nom: piege, sexe: "G" }], tests: { aser: { debut: { periode: piege, res: {} }, mi: { periode: "", res: {} }, fin: { periode: "", res: {} } } } } });
    const px = await page(nav, "telephone", E);
    await px.goto(B + "/app/"); await px.waitForSelector(".class-card");
    for (const h of [`#/classe/${idE}`, `#/classe/${idE}/aser`, `#/classe/${idE}/aser-fiche`]) {
      await px.goto(B + "/app/" + h); await sleep(700);
    }
    ok(!(await px.evaluate(() => window.__xss)) && (await px.textContent("body")).includes("<img"), "nom d'élève piégé : affiché comme du texte, jamais exécuté");
    ok(px.erreurs.length === 0, "aucune erreur JavaScript " + px.erreurs.join(" | "));
    await px.context().close();
    sql(`DELETE FROM classes WHERE id IN ('${idA}', '${idE}')`);

    section("Secrets et en-têtes");
    const cfg = await appel(null, "/api/config");
    ok(cfg.s === 200 && !/sk_|whsec|MASTER|secret/i.test(cfg.t), "/api/config : aucune clé ni secret");
    const tout = (await Promise.all(["/api/admin/paiement", "/api/admin/reglages", "/api/admin/journaux", "/api/admin/vue"].map((c) => appel(A, c)))).map((x) => x.t).join("");
    ok(!/sk_(test|live)_[A-Za-z0-9]{8}|whsec_[A-Za-z0-9]{6}/.test(tout), "réponses admin : clés et secrets toujours masqués");
    const bundle = (await Promise.all(["/app/app.js", "/admin/admin.js", "/app/aser.js"].map(async (c) => (await fetch(B + c)).text()))).join("");
    const cleLocale = (require("fs").readFileSync(require("path").join(__dirname, "..", ".dev.vars"), "utf8").match(/MASTER_KEY\s*=\s*"?([^"\n]+)/) || [])[1];
    ok(!/sk_(test|live)_[A-Za-z0-9]|whsec_[A-Za-z0-9]{6}/.test(bundle) && (!cleLocale || !bundle.includes(cleLocale)),
      "code envoyé au navigateur : aucune clé ni secret (seulement le nom MASTER_KEY dans l'aide d'installation)");
    for (const c of ["/", "/app/", "/admin/"]) {
      const h = (await fetch(B + c)).headers;
      ok(/default-src 'self'/.test(h.get("content-security-policy") || "") && h.get("x-frame-options") === "DENY" && h.get("x-content-type-options") === "nosniff",
        `${c} : en-têtes de sécurité (CSP, anti-cadre, nosniff)`);
    }
    ok(cfg.h.get("cache-control") === "no-store", "réponses de l'API jamais mises en cache");
    const inconnue = await appel(E, "/api/route-inconnue");
    ok(inconnue.s === 404 && inconnue.j.error === "Introuvable.", "adresse d'API inconnue : 404 simple");

    section("Limite de tentatives (connexion)");
    sql("DELETE FROM rate");
    const codes = [];
    for (let i = 0; i < 22; i++) codes.push((await fetch(B + "/api/auth/google", { method: "POST", headers: { origin: B, "content-type": "application/json" }, body: "{}" })).status);
    ok(codes.slice(-2).every((s) => s === 429) && codes.slice(0, 20).every((s) => s !== 429), "21ᵉ tentative de connexion en 10 min : bloquée (429)");
    sql("DELETE FROM rate");
    sql("UPDATE users SET role = 'user' WHERE id = 'dev:2'");
    const cmdTrop = [];
    for (let i = 0; i < 12; i++) cmdTrop.push((await appel(E, "/api/paiement/commande", "POST", { offre: "x" })).s);
    ok(cmdTrop.includes(429), "création de commandes en rafale : bloquée (429)");
  } catch (e) {
    ok(false, "le test s'est arrêté : " + e.message.split("\n")[0]);
  } finally {
    sql("DELETE FROM rate"); remiseAZero();
    await nav.close();
    fin();
  }
})();
