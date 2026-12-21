// Captures pour la vidéo « Le code de votre école » (données fictives, base LOCALE seulement).
// Il faut les serveurs locaux (voir tests/lancer.sh) : node captures.js
const path = require("path");
const { chromium } = require("playwright");
const { B, J, sql, session, appel, sansLimite } = require("../../../tests/outils");
const ICI = __dirname;

(async () => {
  sql("DELETE FROM rate");
  sql("DELETE FROM rattachements"); sql("DELETE FROM secteurs"); sql("DELETE FROM membres"); sql("DELETE FROM ecoles");
  const ids = "'dev:2', 'dev:3', 'dev:4', 'dev:5', 'dev:6', 'dev:7', 'dev:8'";
  sql(`DELETE FROM sessions WHERE user_id IN (${ids})`); sql(`DELETE FROM classes WHERE user_id IN (${ids})`); sql(`DELETE FROM users WHERE id IN (${ids})`);
  const D = await session(5), D2 = await session(6), T1 = await session(7), T2 = await session(8), T3 = await session(3), T4 = await session(4), T5 = await session(2);
  sansLimite();
  const inscrire = (qui, nom, wa, profil, extra = {}) => appel(qui, "/api/me/inscription", "POST", { nom, whatsapp: wa, drena: "Divo", iepp: "Divo 3", secteur: "Les Palmiers", cgu: true, profil, typeEcole: "public", ...extra });
  await inscrire(D, "KONAN Paul", "0705050505", "directeur", { tientClasse: false });
  await inscrire(D2, "KOUADIO Marie", "0706060606", "directeur", { tientClasse: false });
  await inscrire(T1, "TRAORÉ Awa", "0707070707", "enseignant");
  await inscrire(T2, "DIARRA Fanta", "0708080808", "enseignant");
  await inscrire(T3, "YAO Koffi", "0709090909", "enseignant");
  await inscrire(T4, "BAMBA Issa", "0704040404", "enseignant");
  await inscrire(T5, "KONE Ali", "0702020202", "enseignant");
  sql(`UPDATE users SET essai_fin = ${Date.now() + 14 * J} WHERE id IN (${ids})`);
  const ecole = (qui, nom) => appel(qui, "/api/ecole", "POST", { nom, drena: "Divo", iepp: "Divo 3", secteur: "Les Palmiers" });
  const codeA = (await ecole(D, "EPP Les Cocotiers")).j.ecole.code, codeB = (await ecole(D2, "EPP Les Flamboyants")).j.ecole.code;
  for (const T of [T1, T2, T3]) await appel(T, "/api/ecole/rejoindre", "POST", { code: codeA });
  for (const m of (await appel(D, "/api/ecole")).j.ecole.demandes) await appel(D, `/api/ecole/membres/${m.id}/accepter`, "POST");
  await appel(T4, "/api/ecole/rejoindre", "POST", { code: codeB });
  for (const m of (await appel(D2, "/api/ecole")).j.ecole.demandes) await appel(D2, `/api/ecole/membres/${m.id}/accepter`, "POST");

  const nav = await chromium.launch();
  const boites = {};
  const contexte = async (qui) => {
    const ctx = await nav.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, locale: "fr-FR" });
    await ctx.addCookies([{ name: qui.split("=")[0], value: qui.split("=").slice(1).join("="), url: B }]);
    return ctx.newPage();
  };
  const boite = async (p, sel, nom) => { const b = await p.locator(sel).first().boundingBox(); boites[nom] = b && Object.fromEntries(Object.entries(b).map(([k, v]) => [k, Math.round(v)])); };
  const cap = (p, nom) => p.screenshot({ path: path.join(ICI, nom + ".png") });
  const haut = async (p, sel, y) => { await p.evaluate(([s, y]) => { const e = document.querySelector(s); window.scrollTo(0, e.getBoundingClientRect().top + scrollY - y); }, [sel, y]); await p.waitForTimeout(500); };

  // 1. Directeure KOUADIO Marie : école en attente (1 sur 2), code de l'école
  let p = await contexte(D2);
  await p.goto(B + "/app/?noel=0#/ecole"); await p.waitForSelector("#codeEcole"); await p.waitForTimeout(1200);
  await haut(p, ".alert-info", 90);
  await boite(p, ".alert-info", "attente"); await boite(p, "#codeEcole", "code"); await boite(p, "a.wa", "envoyer");
  await cap(p, "cap-code");
  await p.context().close();

  // 2. Enseignant KONE Ali : il ouvre le lien reçu sur WhatsApp
  p = await contexte(T5);
  await p.goto(B + "/app/?noel=0&ecole=" + encodeURIComponent(codeB)); await p.waitForTimeout(800);
  await p.goto(B + "/app/?noel=0#/rejoindre"); await p.waitForSelector("#demanderInv"); await p.waitForTimeout(1200);
  await boite(p, "#demanderInv", "demander");
  await cap(p, "cap-rejoindre");
  await p.click("#demanderInv"); await p.waitForSelector("#demandeEnvoyee"); await p.waitForTimeout(1500);
  await cap(p, "cap-envoye");
  await p.context().close();

  // 3. La directeure voit la demande : « Accepter »
  p = await contexte(D2);
  await p.goto(B + "/app/?noel=0#/ecole"); await p.waitForSelector("[data-act=accepter]"); await p.waitForTimeout(1200);
  await haut(p, "[data-act=accepter]", 420);
  await boite(p, "[data-act=accepter]", "accepter");
  await cap(p, "cap-demande");
  await p.context().close();

  // 4. École vérifiée (directeur KONAN Paul, 3 enseignants) : tableau de bord ouvert
  p = await contexte(D);
  await p.goto(B + "/app/?noel=0#/ecole"); await p.waitForSelector("#ouvrirTableau"); await p.waitForTimeout(1200);
  await boite(p, ".alert-success", "verifiee"); await boite(p, "#ouvrirTableau", "tableau");
  await cap(p, "cap-verifiee");
  await p.context().close();
  await nav.close();
  console.log("ok", JSON.stringify(boites));
})().catch((e) => { console.error(e); process.exit(1); });
