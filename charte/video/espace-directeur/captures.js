// Captures pour la vidéo « Débloquer votre espace directeur » (données fictives, base LOCALE seulement).
// Il faut les serveurs locaux (voir tests/lancer.sh) : node captures.js
// Aucun prix n'apparaît (règle des vidéos) : montants et prix retirés des écrans de la formule.
// La page de paiement SasPay n'est pas filmée ; l'écran « Merci, c'est payé ! » vient d'une réponse simulée : aucun paiement réel.
const path = require("path");
const { chromium } = require("playwright");
const { B, J, sql, session, appel, sansLimite } = require("../../../tests/outils");
const ICI = __dirname;
const annee = (() => { const d = new Date(), y = d.getUTCMonth() >= 7 ? d.getUTCFullYear() : d.getUTCFullYear() - 1; return `${y}-${y + 1}`; })();
const NOMS = ["KOUADIO", "KONAN", "TRAORÉ", "YAO", "BAMBA", "DIARRA"], PF = ["Awa", "Marie", "Fanta", "Aïcha", "Grâce"], PG = ["Paul", "Koffi", "Issa", "Jean", "Moussa"];
const MAX = { exp_texte: 30, eveil_milieu: 30, dictee: 10, maths: 30, lecture: 10, poes_chant: 10 };
const classe = (niveau, nom, n, graine) => {
  const eleves = Array.from({ length: n }, (_, i) => { const f = i % 2 === 1; return { id: `e${graine}${i}`, nom: `${NOMS[(i + graine) % 6]} ${(f ? PF : PG)[Math.floor(i / 6) % 5]}`, sexe: f ? "F" : "G" }; });
  const m = {};
  for (const [mat, max] of Object.entries(MAX)) { m[mat] = {}; eleves.forEach((e, i) => { m[mat][e.id] = Math.round(Math.min(1, 0.35 + (((i + graine) * 37) % 55) / 100) * max * 2) / 2; }); }
  return { creeLe: Date.now(), niveau, classe: nom, annee, ecole: "EPP Les Flamboyants", iepp: "Divo 3", drena: "Divo", tests: {}, eleves, notes: { compositions: { 1: { date: `${annee.slice(0, 4)}-12-10`, m } } } };
};

(async () => {
  sql("DELETE FROM rate");
  sql("DELETE FROM rattachements"); sql("DELETE FROM secteurs"); sql("DELETE FROM membres"); sql("DELETE FROM ecoles");
  const ids = "'dev:3', 'dev:4', 'dev:5', 'dev:6', 'dev:7', 'dev:8'";
  sql(`DELETE FROM sessions WHERE user_id IN (${ids})`); sql(`DELETE FROM classes WHERE user_id IN (${ids})`); sql(`DELETE FROM users WHERE id IN (${ids})`);
  const D = await session(5), D2 = await session(6), T1 = await session(7), T2 = await session(8), T3 = await session(3), T4 = await session(4);
  sansLimite();
  const inscrire = (qui, nom, wa, profil, extra = {}) => appel(qui, "/api/me/inscription", "POST", { nom, whatsapp: wa, drena: "Divo", iepp: "Divo 3", secteur: "Les Palmiers", cgu: true, profil, ...extra });
  await inscrire(D, "KONAN Paul", "0705050505", "directeur", { tientClasse: false });
  await inscrire(D2, "KOUADIO Marie", "0706060606", "directeur", { tientClasse: false });
  await inscrire(T1, "TRAORÉ Awa", "0707070707", "enseignant");
  await inscrire(T2, "DIARRA Fanta", "0708080808", "enseignant");
  await inscrire(T3, "YAO Koffi", "0709090909", "enseignant");
  await inscrire(T4, "BAMBA Issa", "0704040404", "enseignant");
  sql(`UPDATE users SET essai_fin = ${Date.now() + 14 * J} WHERE id IN (${ids})`);
  const ecole = (qui, nom) => appel(qui, "/api/ecole", "POST", { nom, drena: "Divo", iepp: "Divo 3", secteur: "Les Palmiers" });
  const codeA = (await ecole(D, "EPP Les Flamboyants")).j.ecole.code, codeB = (await ecole(D2, "EPP Les Cocotiers")).j.ecole.code;
  for (const T of [T1, T2, T3]) await appel(T, "/api/ecole/rejoindre", "POST", { code: codeA });
  await appel(T4, "/api/ecole/rejoindre", "POST", { code: codeB });
  for (const [Dir] of [[D], [D2]]) for (const m of (await appel(Dir, "/api/ecole")).j.ecole.demandes) await appel(Dir, `/api/ecole/membres/${m.id}/accepter`, "POST");
  let k = 0;
  for (const [T, niv, nom, n] of [[T1, "CE1", "CE1 A", 36], [T2, "CE1", "CE1 B", 34], [T3, "CE2", "CE2 B", 32]]) {
    const r = await appel(T, `/api/classes/viddir${k}x${Date.now().toString(36)}`, "PUT", { data: classe(niv, nom, n, k++), updatedAt: Date.now() });
    if (r.s >= 300) throw new Error("classe : " + r.t);
  }

  const nav = await chromium.launch();
  const boites = {};
  const contexte = async (qui, h = 740) => {
    const ctx = await nav.newContext({ viewport: { width: 360, height: h }, deviceScaleFactor: 2, locale: "fr-FR" });
    await ctx.addCookies([{ name: qui.split("=")[0], value: qui.split("=").slice(1).join("="), url: B }]);
    return ctx.newPage();
  };
  const boite = async (p, sel, nom) => { const b = await p.locator(sel).first().boundingBox(); boites[nom] = b && Object.fromEntries(Object.entries(b).map(([k, v]) => [k, Math.round(v)])); };
  const cap = (p, nom) => p.screenshot({ path: path.join(ICI, nom + ".png") });
  const haut = async (p, sel, y) => { await p.evaluate(([s, y]) => { const e = document.querySelector(s); window.scrollTo(0, e.getBoundingClientRect().top + scrollY - y); }, [sel, y]); await p.waitForTimeout(500); };

  // 0. École pas encore vérifiée (1 enseignant sur 2)
  let p = await contexte(D2);
  await p.goto(B + "/app/?noel=0#/ecole"); await p.waitForSelector("#codeEcole"); await p.waitForTimeout(1200);
  await p.locator(".alert-info").first().screenshot({ path: path.join(ICI, "cap-attente.png") });
  await p.context().close();

  p = await contexte(D);
  // 1. Accueil du directeur : « Mon école »
  await p.goto(B + "/app/?noel=0#/"); await p.waitForSelector("#carteEcole"); await p.waitForTimeout(1300);
  await boite(p, "#carteEcole", "carte-ecole");
  await cap(p, "cap-accueil");
  // 2. Mon école : école vérifiée, « Formule école »
  await p.goto(B + "/app/?noel=0#/ecole"); await p.waitForSelector("#ouvrirFormule"); await p.waitForTimeout(1200);
  await boite(p, "#ouvrirFormule", "formule"); await boite(p, ".alert-success", "verifiee");
  await cap(p, "cap-ecole");
  // 3. Formule école (paiement ouvert, prix retirés de l'image)
  await p.route("**/api/ecole/formule", async (r) => {
    if (r.request().method() !== "GET") return r.continue();
    const res = await r.fetch(), j = await res.json();
    await r.fulfill({ response: res, json: { ...j, ouvert: true, modeTest: false, prixClasseNormal: null } });
  });
  await p.goto(B + "/app/?noel=0#/ecole"); await p.waitForTimeout(300);
  await p.goto(B + "/app/?noel=0#/ecole/formule"); await p.waitForSelector("#payerEcole"); await p.waitForTimeout(1200);
  const sansPrix = () => p.evaluate(() => {
    const n = document.querySelectorAll("[data-ens]:checked").length + (document.querySelector("#moi")?.checked ? 1 : 0);
    document.querySelector("#nbClasses").textContent = `${n} classe${n > 1 ? "s" : ""}`;
    document.querySelector("#montant").textContent = "";
    document.querySelector("#payerEcole").textContent = "Payer";
    const pe = document.querySelector("#payerEspace"); if (pe) { pe.textContent = "Payer l’espace directeur"; const t = pe.previousElementSibling; t.innerHTML = t.innerHTML.replace(/ :\s*<b>.*?<\/b>\./, "."); }
  });
  await sansPrix();
  await boite(p, ".formule-ens", "premier-enseignant"); await boite(p, "#payerEcole", "payer");
  await haut(p, ".card-t", 140);
  await boite(p, ".formule-ens", "premier-enseignant"); await boite(p, "#payerEcole", "payer");
  await cap(p, "cap-formule");
  await p.locator("section.card").nth(1).screenshot({ path: path.join(ICI, "cap-espace-seul.png") });
  await p.unroute("**/api/ecole/formule");
  // 4. Retour du paiement : « Merci, c'est payé ! » (réponse simulée, aucun paiement réel)
  const acces = (await appel(D, "/api/me")).j.acces, fin = Date.UTC(Number(annee.slice(5)), 7, 1);
  await p.route("**/api/paiement/commande/cmd_*", (r) => r.fulfill({ json: { commande: { id: "cmd_" + "b".repeat(20), type: "ecole", statut: "payee" }, acces: { ...acces, espaceJusqua: fin } } }));
  await p.goto(B + "/app/?noel=0#/paiement/cmd_" + "b".repeat(20)); await p.waitForSelector("text=Merci"); await p.waitForTimeout(2600);
  await cap(p, "cap-paye");
  await p.unroute("**/api/paiement/commande/cmd_*");
  // 5. Tableau de bord : les fiches de l'école à imprimer
  await p.goto(B + "/app/?noel=0#/ecole/tableau"); await p.waitForSelector("a[href$='/fiche/1'], a[href*='/fiche/']"); await p.waitForTimeout(1300);
  await haut(p, "a[href*='/fiche/']", 520);
  await boite(p, "a[href*='/fiche/']", "fiche-resultats");
  await cap(p, "cap-tableau");
  await p.context().close();
  // 6. La fiche « Résultats de l'école » en grand
  p = await contexte(D, 1400);
  await p.setViewportSize({ width: 1000, height: 1400 });
  await p.goto(B + "/app/?noel=0#/"); await p.waitForSelector("#carteEcole");
  await p.goto(B + "/app/?noel=0#/ecole/tableau"); await p.waitForSelector("a[href*='/fiche/']");
  await p.goto(B + "/app/?noel=0#/ecole/fiche/1"); await p.waitForSelector("#fiche"); await p.waitForTimeout(1500);
  await p.locator("#fiche").screenshot({ path: path.join(ICI, "cap-fiche.png") });
  await p.context().close();
  await nav.close();
  console.log("ok", JSON.stringify(boites));
})().catch((e) => { console.error(e); process.exit(1); });
