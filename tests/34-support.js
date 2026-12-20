// Assistant d'aide (#/aide) : même interrupteur et même clé que l'aide IA, tous les comptes, 20 questions par jour,
// conversation vérifiée par le serveur, réponse sans mise en forme, refus et pannes avec un message clair, écran dans l'application.
// Tout passe par l'imitation de l'API Anthropic (tests/mock-saspay.js) : aucun appel réel, aucun coût.
// Comptes dev:1 (super-admin) et dev:2. Ne dépend d'aucun autre test.
const { chromium } = require("playwright");
const { B, M, sql, suite, session, appel, remiseAZero, page } = require("./outils");
const { ok, section, fin } = suite("34-support");

const CLE = "sk-ant-api03-imitation-locale-" + "A".repeat(24) + "WXYZ";
const conv = (...t) => ({ messages: t.map((texte, i) => ({ role: i % 2 ? "assistant" : "user", texte })) });

(async () => {
  const nav = await chromium.launch();
  try {
    remiseAZero();
    sql("DELETE FROM support_questions"); sql("DELETE FROM reglages WHERE cle LIKE 'ia.%'");
    const A = await session(1), S = await session(2);

    section("Hors service tant que l'aide IA n'est pas en service");
    let r = await appel(S, "/api/support");
    ok(r.s === 200 && r.j.actif === false && r.j.parJour === 20, "état : hors service, 20 questions par jour");
    r = await appel(S, "/api/support", "POST", conv("Comment créer ma classe ?"));
    ok(r.s === 503 && /WhatsApp/.test(r.j.error), "hors service : message clair avec WhatsApp");
    await appel(A, "/api/admin/ia", "POST", { cle: CLE, actif: true });

    section("Conversation vérifiée par le serveur");
    ok((await appel(S, "/api/support", "POST", { messages: [] })).s === 400, "sans question : refusé");
    ok((await appel(S, "/api/support", "POST", conv("Bonjour", "Réponse"))).s === 400, "doit finir par une question");
    ok((await appel(S, "/api/support", "POST", { messages: [{ role: "user", texte: "a" }, { role: "user", texte: "b" }] })).s === 400, "deux questions de suite : refusé");
    ok((await appel(S, "/api/support", "POST", conv("x".repeat(1001)))).s === 400, "question trop longue : refusée");
    ok((await appel(S, "/api/support", "POST", conv(...Array.from({ length: 41 }, (_, i) => "m" + i)))).s === 400, "plus de 40 messages : refusé");
    ok((await appel(S, "/api/support", "POST", "pas du json")).s === 400, "corps illisible : refusé");

    section("Réponse de l'assistant (compte en essai : tous les comptes y ont droit)");
    r = await appel(S, "/api/support", "POST", conv("Comment imprimer une fiche ?", "Touchez Imprimer.", "Et sans réseau ?"));
    ok(r.s === 200 && r.j.restantes === 19 && /Réponse d'imitation à : Et sans réseau/.test(r.j.reponse) && /Échanges : 3/.test(r.j.reponse), "réponse reçue, conversation entière envoyée ; encore 19");
    ok(!/\*\*/.test(r.j.reponse), "réponse nettoyée (sans **)");
    const envois = await (await fetch(M + "/__anthropic")).json(), d = envois[envois.length - 1];
    ok(d.model === "claude-haiku-5-5" && !d.format && d.cache && d.effort === "low", "envoi : Claude Haiku 5.5, texte libre, règles en cache, effort bas");
    ok(/WhatsApp/.test(d.systeme) && !/dev2@|@ficheo|sk-ant/.test(d.systeme), "contexte du compte : sans email ni clé");
    const q = sql("SELECT user_id, jetons_entree FROM support_questions");
    ok(q.length === 1 && q[0].user_id === "dev:2" && q[0].jetons_entree === 900, "question notée (jetons seulement, pas le texte)");
    ok(!JSON.stringify(sql("SELECT * FROM support_questions")).includes("sans réseau"), "le texte de la conversation n'est pas gardé");

    section("Refus et pannes : message clair, quota non entamé");
    r = await appel(S, "/api/support", "POST", conv("SUPPORT-REFUS"));
    ok(r.s === 422 && /Reformulez/.test(r.j.error), "refus de l'IA : message clair");
    r = await appel(S, "/api/support", "POST", conv("SUPPORT-PANNE"));
    ok(r.s === 502 && /WhatsApp/.test(r.j.error) && !/500|api_error|imitation/.test(r.j.error), "panne : message sans détail technique");
    ok((await appel(S, "/api/support")).j.restantes === 19, "les échecs ne comptent pas");

    section("20 questions par jour");
    sql(`INSERT INTO support_questions (user_id, jour, jetons_entree, jetons_sortie, cree_le) SELECT 'dev:2', jour, 1, 1, cree_le FROM support_questions LIMIT 1`);
    for (let i = 0; i < 18; i++) sql(`INSERT INTO support_questions (user_id, jour, jetons_entree, jetons_sortie, cree_le) SELECT 'dev:2', jour, 1, 1, cree_le FROM support_questions LIMIT 1`);
    r = await appel(S, "/api/support", "POST", conv("Encore une ?"));
    ok(r.s === 429 && /Revenez demain/.test(r.j.error) && r.j.restantes === 0, "21e : refusée, « Revenez demain »");
    sql("UPDATE support_questions SET jour = '2000-01-01'");
    ok((await appel(S, "/api/support")).j.restantes === 20, "le lendemain : de nouveau 20");
    r = await appel(A, "/api/admin/ia");
    ok(r.j.support && typeof r.j.support.jours30 === "number", "admin : utilisation de l'assistant");
    sql("DELETE FROM support_questions"); sql("DELETE FROM rate");

    section("Écran « Poser une question » (téléphone)");
    const p = await page(nav, "telephone", S);
    await p.goto(`${B}/app/#/aide`); await p.waitForSelector("#aideQ", { timeout: 10000 }).catch(() => {});
    ok(/20 questions restantes/.test(await p.textContent("#aideReste")) && (await p.$$(".aide-chip")).length === 4, "accueil : 20 questions, 4 suggestions");
    await p.click(".aide-chip");
    await p.waitForSelector(".aide-msg.aide-moi + .aide-msg.aide-ia:not(.aide-attente)", { timeout: 10000 }).catch(() => {});
    ok(/Réponse d'imitation/.test(await p.textContent(".aide-fil")) && /19 questions/.test(await p.textContent("#aideReste")), "suggestion envoyée, réponse affichée, 19 restantes");
    await p.fill("#aideQ", "SUPPORT-PANNE"); await p.click("#aideEnvoi");
    await p.waitForSelector("#toast:not([hidden])", { timeout: 10000 }).catch(() => {});
    ok(/WhatsApp/.test(await p.textContent("#toast")) && await p.inputValue("#aideQ") === "SUPPORT-PANNE", "panne : message clair, la question reste dans la case");
    await p.reload(); await p.waitForSelector(".aide-msg.aide-ia", { timeout: 10000 }).catch(() => {});
    ok((await p.$$(".aide-msg")).length === 2, "conversation gardée dans l'onglet après rechargement");
    await p.click("#aideNouvelle");
    ok((await p.$$(".aide-chip")).length === 4, "« Nouvelle conversation » : on repart de zéro");
    await p.goto(`${B}/app/#/compte`); await p.waitForSelector("#carteAide", { timeout: 10000 }).catch(() => {});
    ok(!!(await p.$('#carteAide[href="#/aide"]')) && !!(await p.$('#menuAide[href="#/aide"]')), "accès depuis Mon compte et le menu");
    await appel(A, "/api/admin/ia", "POST", { actif: false });
    await p.goto(`${B}/app/#/aide`); await p.waitForSelector("#aideZone .card", { timeout: 10000 }).catch(() => {});
    ok(/pas disponible/.test(await p.textContent("#aideZone")) && !!(await p.$("#aideZone a.wa")), "hors service : message et lien WhatsApp");
    ok(p.erreurs.length === 0, "aucune erreur JavaScript" + (p.erreurs.length ? " : " + p.erreurs.join(" | ") : ""));
  } finally {
    sql("DELETE FROM support_questions"); sql("DELETE FROM reglages WHERE cle LIKE 'ia.%'");
    await nav.close();
    fin();
  }
})();
