// Habillage de Noël (du 15 décembre au 6 janvier) : bonnet sur le logo, guirlande et bandeau sur le site,
// bonnet sur le logo de l'application (connexion, inscription). ?noel=1 / ?noel=0 forcent l'affichage, pour un aperçu.
const { chromium } = require("playwright");
const { B, suite, page, largeur } = require("./outils");
const { ok, section, fin } = suite("22-noel");

(async () => {
  const nav = await chromium.launch();
  try {
    const bonnet = (p, sel, pseudo) => p.evaluate(([s, ps]) => { const el = document.querySelector(s); return el ? getComputedStyle(el, ps).backgroundImage : ""; }, [sel, pseudo]);
    section("Site public");
    const p = await page(nav, "telephone");
    await p.goto(B + "/?noel=1"); await p.waitForSelector(".noel-bandeau");
    ok(await p.evaluate(() => document.documentElement.classList.contains("noel")), "pendant les fêtes : page marquée « noël »");
    ok(/bonnet-noel\.svg/.test(await bonnet(p, "header .marque", "::after")), "bonnet de Noël sur le logo");
    await p.waitForTimeout(800); // le bandeau annonce la promotion de Noël si le serveur en a une (voir 23-promo)
    ok(/Joyeuses fêtes|Cadeau de Noël/.test(await p.textContent(".noel-bandeau")), "bandeau « Joyeuses fêtes de fin d’année ! » (ou l’offre de Noël)");
    ok((await largeur(p)) <= 360, "téléphone : rien ne déborde");
    await p.goto(B + "/?noel=0"); await p.waitForTimeout(400);
    ok(!(await p.$(".noel-bandeau")) && !/bonnet/.test(await bonnet(p, "header .marque", "::after")), "hors période : ni bandeau ni bonnet");
    const r = await fetch(B + "/img/bonnet-noel.svg");
    ok(r.status === 200 && (r.headers.get("content-type") || "").includes("svg"), "image du bonnet servie par Fichéo");
    ok(p.erreurs.length === 0, "aucune erreur JavaScript " + p.erreurs.join(" | "));

    section("Application : connexion");
    const a = await page(nav, "telephone");
    await a.goto(B + "/app/?noel=1"); await a.waitForSelector(".login .logo-big");
    ok(/bonnet-noel\.svg/.test(await bonnet(a, ".login", "::before")) && /bonnet-noel\.svg/.test(await bonnet(a, ".brand", "::before")), "bonnet sur le grand logo et sur le logo du haut");
    await a.goto(B + "/app/?noel=0"); await a.reload(); await a.waitForSelector(".login .logo-big");
    ok(!/bonnet/.test(await bonnet(a, ".login", "::before")), "hors période : pas de bonnet");
    ok(a.erreurs.length === 0, "aucune erreur JavaScript " + a.erreurs.join(" | "));
  } catch (e) {
    ok(false, "le test s'est arrêté : " + e.message.split("\n")[0]);
  } finally {
    await nav.close();
    fin();
  }
})();
