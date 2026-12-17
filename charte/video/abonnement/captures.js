// Captures de l'application pour la vidéo « S'abonner et payer » (enseignants ; données fictives, base LOCALE seulement).
// Il faut les serveurs locaux (voir tests/lancer.sh) : node captures.js
// Aucun prix n'apparaît (règle des vidéos) : prix et mention de promotion retirés des images.
// La page de paiement du prestataire n'est pas filmée : la vidéo montre seulement les moyens de paiement.
const path = require("path");
const { chromium } = require("playwright");
const { B, J, sql, session, appel, sansLimite } = require("../../../tests/outils");
const ICI = __dirname;
const annee = (() => { const d = new Date(), y = d.getUTCMonth() >= 7 ? d.getUTCFullYear() : d.getUTCFullYear() - 1; return `${y}-${y + 1}`; })();

(async () => {
  sql("DELETE FROM rate");
  sql("DELETE FROM sessions WHERE user_id = 'dev:7'"); sql("DELETE FROM classes WHERE user_id = 'dev:7'"); sql("DELETE FROM membres WHERE user_id = 'dev:7'"); sql("DELETE FROM users WHERE id = 'dev:7'");
  const T = await session(7);
  sansLimite(["dev:7"]);
  await appel(T, "/api/me/inscription", "POST", { nom: "TRAORÉ Awa", whatsapp: "0707070707", drena: "Divo", iepp: "Divo 3", secteur: "Les Palmiers", cgu: true, profil: "enseignant" });
  sql(`UPDATE users SET essai_fin = ${Date.now() + 3 * J + 3600_000} WHERE id = 'dev:7'`);
  const eleves = Array.from({ length: 40 }, (_, i) => ({ id: `e${i}`, nom: `ÉLÈVE ${i + 1}`, sexe: i % 2 ? "F" : "G" }));
  const r = await appel(T, "/api/classes/vidabonnement1", "PUT", { data: { creeLe: Date.now(), niveau: "CE1", classe: "CE1 A", annee, ecole: "EPP Les Flamboyants", iepp: "Divo 3", drena: "Divo", eleves, tests: {}, notes: {} }, updatedAt: Date.now() });
  if (r.s >= 300) throw new Error("classe : " + r.t);
  const nav = await chromium.launch();
  const ctx = await nav.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, locale: "fr-FR" });
  await ctx.addCookies([{ name: T.split("=")[0], value: T.split("=").slice(1).join("="), url: B }]);
  const p = await ctx.newPage();
  const A = B + "/app/?noel=0";
  const pose = () => p.waitForTimeout(1300);
  const cap = (nom, opts = {}) => p.screenshot({ path: path.join(ICI, nom + ".png"), ...opts });
  const boites = {};
  const boite = async (sel, nom) => { const b = await p.locator(sel).first().boundingBox(); boites[nom] = b && Object.fromEntries(Object.entries(b).map(([k, v]) => [k, Math.round(v)])); };
  const sansPrix = () => p.evaluate(() => {
    document.querySelectorAll(".offre .prix, .promo-offre, #modeTest").forEach((x) => x.remove());
    const b = document.querySelector("#payer"); if (b) { b.textContent = "Payer"; b.disabled = false; }
  });

  // 1. Accueil pendant l'essai : « Voir les formules »
  await p.goto(A + "#/"); await p.waitForSelector(".trial-lien"); await pose();
  await boite(".trial-lien", "voir-formules");
  await cap("cap-accueil");
  // 2. Les formules (prix retirés)
  await p.goto(A + "#/abonnement"); await p.waitForSelector(".offre"); await p.waitForTimeout(2500);
  await sansPrix();
  await boite('.offre[data-o="annee"]', "offre-annee"); await boite('.offre[data-o="carnet10"]', "offre-carnet"); await boite(".moyens", "moyens"); await boite("#payer", "payer");
  await cap("cap-formules", { fullPage: true });
  // 3. Retour du paiement : « Merci, c'est payé ! » (réponse simulée, aucun paiement réel)
  const acces = (await appel(T, "/api/me")).j.acces, fin = Date.UTC(2027, 8, 1);
  await p.route("**/api/paiement/commande/cmd_*", (r) => r.fulfill({ json: { commande: { id: "cmd_" + "b".repeat(20), type: "annee_scolaire", statut: "payee" },
    acces: { ...acces, statut: "abonne", peutImprimer: true, abonneJusqua: fin, fin } } }));
  await p.goto(A + "#/paiement/cmd_" + "b".repeat(20)); await p.waitForSelector("text=Merci"); await p.waitForTimeout(2600);
  await cap("cap-paye");
  await nav.close();
  console.log("ok", JSON.stringify(boites));
})().catch((e) => { console.error(e); process.exit(1); });
