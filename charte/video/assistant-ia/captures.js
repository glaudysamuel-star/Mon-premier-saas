// Captures pour le tutoriel « L'assistant Fichéo » (données fictives, base LOCALE seulement).
// Il faut les serveurs locaux (voir AGENTS.md) : node captures.js
// Compte : dev:8 (TRAORÉ Awa, CM1 A, EPP Les Flamboyants). La réponse de l'assistant est un EXEMPLE écrit à la main
// (page.route) : en local, aucun appel à la vraie IA. L'aide IA est mise en service avec une fausse clé, retirée à la fin.
const path = require("path");
const { chromium } = require("playwright");
const { B, J, sql, session, appel, sansLimite } = require("../../../tests/outils");
const ICI = __dirname, ID = "vidassist01";
const REPONSE = "Pour imprimer une fiche :\n1. Ouvrez la fiche et touchez « Imprimer ».\n2. Choisissez « Enregistrer au format PDF ».\n3. Envoyez ce PDF au cybercafé ou à une imprimante, en format A4.\n\nLa fiche se prépare même sans réseau. Si cela ne marche pas, écrivez-nous sur WhatsApp.";

(async () => {
  sql("DELETE FROM rate"); sql("DELETE FROM support_questions WHERE user_id = 'dev:8'");
  sql(`DELETE FROM sessions WHERE user_id = 'dev:8'`); sql(`DELETE FROM classes WHERE user_id = 'dev:8'`); sql(`DELETE FROM users WHERE id = 'dev:8'`);
  const T = await session(8), A = await session(1);
  sansLimite();
  const avant = sql("SELECT cle, valeur FROM reglages WHERE cle IN ('ia.actif', 'ia.anthropic.cle')");
  await appel(A, "/api/admin/ia", "POST", { cle: "sk-ant-api03-imitation-locale-" + "A".repeat(24) + "WXYZ", actif: true });
  const nav = await chromium.launch();
  try {
    await appel(T, "/api/me/inscription", "POST", { nom: "TRAORÉ Awa", whatsapp: "0708080808", drena: "Divo", iepp: "Divo 3", secteur: "Les Palmiers", cgu: true, profil: "enseignant", typeEcole: "public" });
    sql(`UPDATE users SET essai_fin = ${Date.now() + 10 * J} WHERE id = 'dev:8'`);
    await appel(T, `/api/classes/${ID}`, "PUT", { data: { creeLe: Date.now(), niveau: "CM1", classe: "CM1 A", annee: "2026-2027", enseignant: "TRAORÉ Awa", ecole: "EPP Les Flamboyants",
      eleves: ["KOUADIO Marie", "KONAN Paul", "YAO Koffi", "BAMBA Issa", "DIARRA Fanta", "KONE Ali"].map((n, i) => ({ id: "e" + i, nom: n, sexe: i % 2 ? "G" : "F" })) }, updatedAt: Date.now() });
    const ctx = await nav.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, locale: "fr-FR" });
    await ctx.addCookies([{ name: T.split("=")[0], value: T.split("=").slice(1).join("="), url: B }]);
    const p = await ctx.newPage(); p.on("pageerror", (e) => console.error("JS :", e.message));
    await p.route("**/api/support", async (r) => {
      if (r.request().method() !== "POST") return r.continue();
      await new Promise((x) => setTimeout(x, 1500));
      r.fulfill({ contentType: "application/json", body: JSON.stringify({ reponse: REPONSE, restantes: 19, parJour: 20 }) });
    });
    const cap = async (nom) => { await p.waitForTimeout(1000); await p.screenshot({ path: path.join(ICI, nom + ".png") }); };
    await p.goto(B + "/app/?noel=0#/"); await p.waitForSelector(`a[href="#/classe/${ID}"]`); await cap("cap-accueil");
    await p.click("#btnAide"); await p.waitForSelector(".aide-chip"); await cap("cap-vide");
    await p.fill("#aideQ", "Comment imprimer une fiche depuis mon téléphone ?"); await cap("cap-question");
    await p.click("#aideEnvoi"); await p.waitForSelector(".aide-attente"); await p.waitForTimeout(300); await p.screenshot({ path: path.join(ICI, "cap-attente.png") });
    await p.waitForSelector(".aide-moi + .aide-ia:not(.aide-attente)"); await p.waitForTimeout(600);
    await p.evaluate(() => window.scrollTo(0, 0)); await cap("cap-reponse");
    await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await cap("cap-bas");
    await p.goto(B + "/app/?noel=0#/compte"); await p.waitForSelector("#carteAide");
    await p.evaluate(() => { const e = document.querySelector("#carteAide"); window.scrollTo(0, e.getBoundingClientRect().top + scrollY - 300); }); await cap("cap-compte");
    console.log("ok");
  } finally {
    sql(`DELETE FROM classes WHERE id = '${ID}'`); sql("DELETE FROM support_questions WHERE user_id = 'dev:8'");
    sql("DELETE FROM reglages WHERE cle IN ('ia.actif', 'ia.anthropic.cle')");
    for (const r of avant) sql(`INSERT INTO reglages (cle, valeur) VALUES ('${r.cle}', '${r.valeur}')`);
    await nav.close();
  }
})();
