// Promotion de Noël (src/promo.js) : l'année scolaire à 2 000 F jusqu'au 6 janvier 2027 inclus, décidée par le serveur.
// Prix payé, offres, /api/config, site (prix barré, bandeau) et application (prix barré). Retour au prix normal le 7 janvier.
const { chromium } = require("playwright");
const path = require("path");
const { B, M, SECRET, sql, suite, session, appel, page } = require("./outils");
const { ok, section, fin } = suite("23-promo");

(async () => {
  const nav = await chromium.launch();
  try {
    const { PROMO, prixEffectif, promoActive } = await import(path.join(__dirname, "../src/promo.js"));
    section("Règle (src/promo.js)");
    const annee = { type: "annee_scolaire", prix_xof: 2500 }, carnet = { type: "carnet", prix_xof: 500 };
    const avant = Date.UTC(2026, 11, 20), dernier = Date.UTC(2027, 0, 6, 23, 59), apres = Date.UTC(2027, 0, 7);
    ok(prixEffectif(annee, avant).prix === 2000 && prixEffectif(annee, avant).prixNormal === 2500, "pendant les fêtes : année scolaire à 2 000 F au lieu de 2 500 F");
    ok(prixEffectif(annee, dernier).prix === 2000, "encore valable le 6 janvier à 23 h 59");
    ok(prixEffectif(annee, apres).prix === 2500 && prixEffectif(annee, apres).prixNormal === null && !promoActive(apres), "le 7 janvier : retour tout seul au prix normal");
    ok(prixEffectif(carnet, avant).prix === 500, "le carnet ne change pas");
    ok(prixEffectif({ type: "ecole", prix_xof: 2000 }, avant).prix === 1500 && prixEffectif({ type: "ecole", prix_xof: 2000 }, apres).prix === 2000,
      "formule école : 1 500 F par classe pendant les fêtes, 2 000 F à partir du 7 janvier");
    ok(prixEffectif({ type: "espace_directeur", prix_xof: 5000 }, avant).prix === 5000, "l'espace directeur seul ne change pas");
    ok(prixEffectif({ type: "annee_scolaire", prix_xof: 1500 }, avant).prix === 1500, "un prix de l'admin plus bas que la promotion reste le prix payé");

    const actif = Date.now() < PROMO.fin;
    const A = await session(1);
    await appel(A, "/api/admin/paiement", "POST", { sandboxCle: "sk_test_imitation_ABCD1234wxyz", sandboxWebhook: SECRET, mode: "sandbox" });
    sql("DELETE FROM rate");
    section(actif ? "Serveur (promotion en cours)" : "Serveur (promotion terminée)");
    const cfg = (await appel(A, "/api/config")).j;
    ok(actif ? cfg.promo && cfg.promo.prix === 2000 && cfg.promo.prixNormal === 2500 && cfg.promo.finTexte === "6 janvier" : cfg.promo === null, "/api/config annonce la promotion");
    ok(actif ? cfg.promo.prixClasse === 1500 && cfg.promo.prixClasseNormal === 2000 : true, "… et le prix par classe de la formule école");
    const o = (await appel(A, "/api/paiement/offres")).j.offres.find((x) => x.id === "annee");
    ok(actif ? o.prix_xof === 2000 && o.prix_normal === 2500 : o.prix_xof === 2500 && !o.prix_normal, "offres : prix réduit et prix normal");
    sql("UPDATE commandes SET statut = 'echouee' WHERE statut IN ('en_attente', 'creation')");
    ok((await appel(A, "/api/paiement/commande", "POST", { offre: "annee" })).s === 200, "commande de l'année scolaire créée");
    const corps = (await (await fetch(M + "/__journal")).json()).filter((x) => x.p === "/api/v1/checkout-sessions/" && x.m === "POST").pop().body;
    ok(corps.amount === (actif ? "2000.00" : "2500.00") && sql("SELECT montant_xof m FROM commandes ORDER BY cree_le DESC LIMIT 1")[0].m === (actif ? 2000 : 2500),
      `montant demandé à SasPay et enregistré : ${actif ? "2 000" : "2 500"} F`);
    sql("UPDATE commandes SET statut = 'echouee' WHERE statut IN ('en_attente', 'creation')");

    if (actif) {
      section("Site et application");
      const p = await page(nav, "telephone");
      await p.goto(B + "/tarifs"); await p.waitForSelector(".promo-note");
      const t = await p.textContent(".price.best");
      ok(/2\s500\sF/.test(await p.textContent(".price.best .barre")) && /2\s000\sF/.test(t) && /jusqu’au 6 janvier/.test(t), "page Tarifs : 2 500 F barré, 2 000 F, jusqu’au 6 janvier");
      const e = await p.$$eval("[data-prix-ecole]", (els) => els.map((x) => x.textContent));
      ok(e.length === 1 && /2\s000\sF\s*1\s500\sF/.test(e[0]), "page Tarifs : formule école 2 000 F barré, 1 500 F par classe");
      await p.goto(B + "/?noel=1"); await p.waitForFunction(() => /2\s000/.test(document.querySelector(".noel-bandeau")?.textContent || ""));
      ok(/Cadeau de Noël/.test(await p.textContent(".noel-bandeau")) && await p.$(".noel-bandeau a[href='/tarifs']"), "bandeau du site : l’offre de Noël et le lien vers les tarifs");
      ok(p.erreurs.length === 0, "aucune erreur JavaScript " + p.erreurs.join(" | "));
      const a = await page(nav, "telephone", A);
      await a.goto(B + "/app/#/abonnement"); await a.waitForSelector(".offre .prix s");
      const carte = await a.textContent(".offre[data-o=annee]");
      ok(/2\s500\sF/.test(await a.textContent(".offre[data-o=annee] .prix s")) && /2\s000\sF/.test(carte) && /Cadeau de Noël : prix réduit jusqu’au 6 janvier/.test(carte),
        "application : prix barré et « Cadeau de Noël » sur l’année scolaire");
      ok(a.erreurs.length === 0, "aucune erreur JavaScript " + a.erreurs.join(" | "));
    }
  } catch (e) {
    ok(false, "le test s'est arrêté : " + e.message.split("\n")[0]);
  } finally {
    await nav.close();
    fin();
  }
})();
