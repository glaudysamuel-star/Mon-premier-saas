// Captures pour la vidéo « Photographiez votre liste d'élèves » (données fictives, base LOCALE seulement).
// Il faut les serveurs locaux (voir tests/lancer.sh) : node captures.js
// Compte dev:8 (Côte d'Ivoire), classe CM1 vide. La lecture de la photo est imitée dans la page (réponse fixe aux noms inventés) :
// aucun appel à l'IA, aucune vraie liste. À la fin : classe supprimée.
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");
const { B, J, sql, session, appel, sansLimite } = require("../../../tests/outils");
const ICI = __dirname;
const annee = (() => { const d = new Date(), y = d.getUTCMonth() >= 7 ? d.getUTCFullYear() : d.getUTCFullYear() - 1; return `${y}-${y + 1}`; })();
const ID = "vidphotoliste1";
// Mêmes noms que le cahier dessiné dans video.html
const NOMS = [["KOUADIO Marie", "F"], ["KONAN Paul", "G"], ["YAO Aya", "F"], ["KOUASSI Jean", "G"], ["N'GUESSAN Awa", "F"], ["BAMBA Issa", "G"],
  ["TRAORÉ Fatou", "F"], ["COULIBALY Ali", "G"], ["DIABATÉ Mariam", "F"], ["KOFFI Serge", "G"], ["ASSI Grâce", "F"], ["OUATTARA Moussa", "G"]];

(async () => {
  sql("DELETE FROM rate");
  sql(`DELETE FROM sessions WHERE user_id = 'dev:8'`); sql(`DELETE FROM classes WHERE user_id = 'dev:8'`); sql(`DELETE FROM impressions WHERE user_id = 'dev:8'`); sql(`DELETE FROM users WHERE id = 'dev:8'`);
  sql("INSERT OR REPLACE INTO reglages (cle, valeur) VALUES ('ia.actif', '1'), ('ia.anthropic.cle', 'v1.factice')");
  const T = await session(8);
  sansLimite();
  const nav = await chromium.launch();
  try {
    const ins = await appel(T, "/api/me/inscription", "POST", { nom: "KOUAMÉ Christelle", whatsapp: "0708080808", drena: "Divo", iepp: "Divo 3", secteur: "Les Palmiers", cgu: true, profil: "enseignant", typeEcole: "public" });
    if (ins.s >= 300) throw new Error("inscription : " + ins.t);
    sql(`UPDATE users SET essai_fin = ${Date.now() + 14 * J}, abonne_jusqua = NULL WHERE id = 'dev:8'`);
    const r = await appel(T, `/api/classes/${ID}`, "PUT", { data: { creeLe: Date.now(), niveau: "CM1", classe: "CM1 A", annee, enseignant: "KOUAMÉ Christelle", ecole: "EPP Les Palmiers", eleves: [], tests: {} }, updatedAt: Date.now() });
    if (r.s >= 300) throw new Error("classe : " + r.t);

    const ctx = await nav.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, locale: "fr-FR" });
    await ctx.addCookies([{ name: T.split("=")[0], value: T.split("=").slice(1).join("="), url: B }]);
    const p = await ctx.newPage(); p.on("pageerror", (e) => console.error("JS :", e.message));
    await p.route("**/api/ia/liste", (rt) => rt.request().method() === "POST"
      ? rt.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ eleves: NOMS.map(([nom, sexe]) => ({ nom, sexe })), restantes: 4, parJour: 5 }) })
      : rt.continue());
    const cap = (nom) => p.screenshot({ path: path.join(ICI, nom + ".png") });
    await p.goto(B + "/app/?noel=0#/"); await p.waitForSelector("#carteEtape"); await p.waitForTimeout(1500);
    await cap("cap-accueil");
    await p.click("#etapeListe"); await p.waitForSelector("#photoBloc:not([hidden])"); await p.waitForTimeout(800);
    await cap("cap-fenetre");
    const fichier = path.join(ICI, "photo-tmp.jpg");
    fs.writeFileSync(fichier, await p.screenshot({ type: "jpeg" }));
    await p.setInputFiles("#photoFichier", fichier); fs.unlinkSync(fichier);
    await p.waitForFunction(() => /noms lus/.test(document.querySelector("#photoAide").textContent), null, { timeout: 8000 }).catch(async (e) => { console.log("aide :", await p.textContent("#photoAide")); throw e; }); await p.waitForTimeout(500);
    await cap("cap-lus");
    await p.click("#pasteOk"); await p.waitForTimeout(4500);
    await p.evaluate(() => { const e = document.querySelector("#stats"); window.scrollTo(0, e.getBoundingClientRect().top + scrollY - 70); }); await p.waitForTimeout(600);
    await cap("cap-classe");
    await ctx.close();
    console.log("ok");
  } finally {
    sql(`DELETE FROM classes WHERE id = '${ID}'`);
    sql("DELETE FROM reglages WHERE cle IN ('ia.actif', 'ia.anthropic.cle')");
    await nav.close();
  }
})().catch((e) => { console.error(e); process.exit(1); });
