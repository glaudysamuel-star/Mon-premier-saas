// Captures de l'application pour la vidéo « Débloquer l'espace conseiller » (données fictives, base LOCALE seulement).
// Il faut les serveurs locaux (voir tests/lancer.sh) : node captures.js
// Aucun prix n'apparaît (règle des vidéos) : les boutons de formule sont montrés sans leur prix.
const path = require("path");
const { chromium } = require("playwright");
const { B, J, sql, session, appel, sansLimite } = require("../../../tests/outils");
const ICI = __dirname, LANCEMENT = Date.UTC(2026, 11, 17);
const annee = (() => { const d = new Date(), y = d.getUTCMonth() >= 7 ? d.getUTCFullYear() : d.getUTCFullYear() - 1; return `${y}-${y + 1}`; })();
const classe = (niveau, nom, n) => ({ creeLe: Date.now(), niveau, classe: nom, annee, ecole: "EPP", tests: {}, notes: {},
  eleves: Array.from({ length: n }, (_, i) => ({ id: `e${nom.replace(/\W/g, "")}${i}`, nom: `ÉLÈVE ${i}`, sexe: i % 2 ? "F" : "G" })) });

(async () => {
  sql("DELETE FROM rate");
  sql("DELETE FROM iepp_membres"); sql("DELETE FROM iepp_secteurs"); sql("DELETE FROM iepps");
  sql("DELETE FROM rattachements"); sql("DELETE FROM secteurs"); sql("DELETE FROM membres"); sql("DELETE FROM ecoles");
  const ids = "'dev:4', 'dev:5', 'dev:6', 'dev:7', 'dev:8'";
  sql(`DELETE FROM sessions WHERE user_id IN (${ids})`); sql(`DELETE FROM classes WHERE user_id IN (${ids})`); sql(`DELETE FROM users WHERE id IN (${ids})`);
  const C = await session(4), DA = await session(5), DB_ = await session(6), T1 = await session(7), T2 = await session(8);
  sansLimite();
  const inscrire = (qui, nom, wa, profil) => appel(qui, "/api/me/inscription", "POST", { nom, whatsapp: wa, drena: "Divo", iepp: "Divo 3", secteur: "Les Palmiers", cgu: true, profil });
  await inscrire(C, "BAMBA Issa", "0704040404", "conseiller");
  await inscrire(DA, "KONAN Paul", "0705050505", "directeur");
  await inscrire(DB_, "KOUADIO Marie", "0706060606", "directeur");
  await inscrire(T1, "TRAORÉ Awa", "0707070707", "enseignant");
  await inscrire(T2, "DIARRA Fanta", "0708080808", "enseignant");
  // Conseiller inscrit après le lancement des formules : pendant les fêtes, il a le cadeau de Noël
  sql(`UPDATE users SET cgu_at = ${LANCEMENT + J}, essai_fin = ${Date.now() - J}, conseiller_jusqua = NULL WHERE id = 'dev:4'`);
  const ecole = (qui, nom) => appel(qui, "/api/ecole", "POST", { nom, drena: "Divo", iepp: "Divo 3", secteur: "Les Palmiers" });
  const codeA = (await ecole(DA, "EPP Les Flamboyants")).j.ecole.code;
  await ecole(DB_, "EPP Les Cocotiers");
  sql(`UPDATE ecoles SET verif_admin = 'oui'`);
  for (const T of [T1, T2]) await appel(T, "/api/ecole/rejoindre", "POST", { code: codeA });
  for (const m of (await appel(DA, "/api/ecole")).j.ecole.demandes) await appel(DA, `/api/ecole/membres/${m.id}/accepter`, "POST");
  let k = 0;
  const envoyer = (qui, d) => appel(qui, `/api/classes/vidCons${Date.now().toString(36)}${k++}`, "PUT", { data: d, updatedAt: Date.now() });
  await envoyer(T1, classe("CP1", "CP1 A", 42)); await envoyer(T2, classe("CE1", "CE1 B", 38)); await envoyer(DB_, classe("CM2", "CM2", 35));
  const code = (await appel(C, "/api/secteur", "POST", { nom: "Les Palmiers", drena: "Divo", iepp: "Divo 3" })).j.secteur.code;
  for (const D of [DA, DB_]) await appel(D, "/api/ecole/secteur", "POST", { code });
  const nav = await chromium.launch();
  const boites = {};
  const boite = async (p, sel, nom) => { const b = await p.locator(sel).first().boundingBox(); boites[nom] = b && Object.fromEntries(Object.entries(b).map(([k, v]) => [k, Math.round(v)])); };
  // 0. Secteur pas encore reconnu (1 école vérifiée sur 2) : « Ce que vous pouvez imprimer »
  {
    const demandes = (await appel(C, "/api/secteur")).j.secteur.demandes;
    await appel(C, `/api/secteur/ecoles/${demandes.find((d) => d.nom === "EPP Les Flamboyants").id}/accepter`, "POST");
    const c0 = await nav.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2 });
    await c0.addCookies([{ name: C.split("=")[0], value: C.split("=").slice(1).join("="), url: B }]);
    const p0 = await c0.newPage();
    await p0.goto(B + "/app/#/secteur/formule"); await p0.waitForSelector("#etatImpression"); await p0.waitForTimeout(1300);
    await p0.locator("#etatImpression").screenshot({ path: path.join(ICI, "cap-etat-1sur2.png") });
    await c0.close();
  }
  for (const d of (await appel(C, "/api/secteur")).j.secteur.demandes) await appel(C, `/api/secteur/ecoles/${d.id}/accepter`, "POST");

  const ctx = await nav.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2 });
  await ctx.addCookies([{ name: C.split("=")[0], value: C.split("=").slice(1).join("="), url: B }]);
  const p = await ctx.newPage();
  const pose = () => p.waitForTimeout(1300);
  const cap = (nom, opts = {}) => p.screenshot({ path: path.join(ICI, nom + ".png"), ...opts });

  // 1. Mon secteur (haut de l'écran, carte « Impression »)
  await p.setViewportSize({ width: 360, height: 940 });
  await p.goto(B + "/app/#/secteur"); await p.waitForSelector("text=Les Palmiers"); await pose();
  await boite(p, "#carteImpressionConseiller", "secteur-impression");
  await cap("cap-secteur");
  await p.setViewportSize({ width: 360, height: 740 });
  await p.locator("a[href='#/secteur/formule']").screenshot({ path: path.join(ICI, "cap-carte-impression.png") });
  // 2. Inspection : rattacher le secteur avec le code de l'inspecteur
  await p.locator("#carteIeppSecteur").screenshot({ path: path.join(ICI, "cap-inspection.png") });
  // 3. Page Impression pendant les fêtes (cadeau de Noël)
  await p.goto(B + "/app/#/secteur/formule"); await p.waitForSelector("text=Rien à payer"); await pose();
  await p.evaluate(() => {
    document.querySelectorAll("p").forEach((x) => { if (/\d[\s\u00a0\u202f]?000[\s\u00a0\u202f]?F/.test(x.textContent)) x.remove(); });
    document.querySelectorAll("p b").forEach((b) => { if (/Rien à payer/.test(b.textContent)) b.parentNode.innerHTML = "<b>Rien à payer jusqu’au 6 janvier.</b> Ensuite : 1 mois ou 12 mois."; });
  });
  await boite(p, ".alert-success", "noel-alerte"); await boite(p, "#etatImpression", "noel-etat");
  await cap("cap-noel");
  // 4. Après le 6 janvier : la même page avec les boutons (réponse du serveur simulée, prix retirés de l'image)
  await p.route("**/api/secteur/formule", async (r) => {
    const res = await r.fetch(), j = await res.json();
    await r.fulfill({ response: res, json: { ...j, droit: null, noel: null, modeTest: false, ouvert: true } });
  });
  await p.goto(B + "/app/#/secteur"); await p.waitForTimeout(400);
  await p.goto(B + "/app/#/secteur/formule"); await p.waitForSelector("[data-offre]"); await pose();
  await p.evaluate(() => document.querySelectorAll("[data-offre]").forEach((b) => { b.textContent = b.textContent.split("·")[0].trim(); }));
  await boite(p, "[data-offre]", "formule-bouton1"); await boite(p, "[data-offre] >> nth=1", "formule-bouton2");
  await cap("cap-formule", { fullPage: true });
  await p.unroute("**/api/secteur/formule");
  // 5. Retour du paiement : « Merci, c'est payé ! » (réponse simulée, aucun paiement réel)
  const acces = (await appel(C, "/api/me")).j.acces, fin = Date.UTC(2028, 0, 8); // exemple : 12 mois payés le 7 janvier 2027
  await p.route("**/api/paiement/commande/cmd_*", (r) => r.fulfill({ json: { commande: { id: "cmd_" + "a".repeat(20), type: "espace_conseiller", statut: "payee" },
    acces: { ...acces, conseillerImprime: "espace-conseiller", conseillerJusqua: fin } } }));
  await p.goto(B + "/app/#/paiement/cmd_" + "a".repeat(20)); await p.waitForSelector("text=Merci"); await p.waitForTimeout(2600);
  await cap("cap-paye");
  await nav.close();
  console.log("ok : captures dans", ICI, "\nPositions (px CSS de la capture 360 de large ; × 1,311 dans la vidéo) :", JSON.stringify(boites));
})().catch((e) => { console.error(e); process.exit(1); });
