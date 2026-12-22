// Captures pour la vidéo « Prochaine étape » (données fictives, base LOCALE seulement). Il faut les serveurs locaux : node captures.js
// Compte dev:8 (Côte d'Ivoire) : accueil sans classe, carte « 2 sur 3 », carte « 3 sur 3 », page de la classe. À la fin : classe supprimée.
const path = require("path");
const { chromium } = require("playwright");
const { B, J, sql, session, appel, sansLimite } = require("../../../tests/outils");
const ICI = __dirname;
const annee = (() => { const d = new Date(), y = d.getUTCMonth() >= 7 ? d.getUTCFullYear() : d.getUTCFullYear() - 1; return `${y}-${y + 1}`; })();
const ID = "videtape01";
const NOMS = [["KOUADIO Marie", "F"], ["KONAN Paul", "G"], ["YAO Aya", "F"], ["KOUASSI Jean", "G"], ["N'GUESSAN Awa", "F"], ["BAMBA Issa", "G"],
  ["TRAORÉ Fatou", "F"], ["COULIBALY Ali", "G"], ["DIABATÉ Mariam", "F"], ["KOFFI Serge", "G"], ["ASSI Grâce", "F"], ["OUATTARA Moussa", "G"]];

(async () => {
  sql("DELETE FROM rate");
  sql(`DELETE FROM sessions WHERE user_id = 'dev:8'`); sql(`DELETE FROM classes WHERE user_id = 'dev:8'`); sql(`DELETE FROM impressions WHERE user_id = 'dev:8'`); sql(`DELETE FROM users WHERE id = 'dev:8'`);
  const T = await session(8);
  sansLimite();
  const nav = await chromium.launch();
  try {
    const ins = await appel(T, "/api/me/inscription", "POST", { nom: "KOUAMÉ Christelle", whatsapp: "0708080808", drena: "Divo", iepp: "Divo 3", secteur: "Les Palmiers", cgu: true, profil: "enseignant", typeEcole: "public" });
    if (ins.s >= 300) throw new Error("inscription : " + ins.t);
    sql(`UPDATE users SET essai_fin = ${Date.now() + 14 * J}, abonne_jusqua = NULL WHERE id = 'dev:8'`);
    let ctx, p;
    const ouvrir = async () => {
      if (ctx) await ctx.close();
      ctx = await nav.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, locale: "fr-FR" });
      await ctx.addCookies([{ name: T.split("=")[0], value: T.split("=").slice(1).join("="), url: B }]);
      p = await ctx.newPage(); p.on("pageerror", (e) => console.error("JS :", e.message));
    };
    const cap = (nom) => p.screenshot({ path: path.join(ICI, nom + ".png") });
    const accueil = async (sel) => { await ouvrir(); await p.goto(B + "/app/?noel=0#/"); await p.waitForSelector(sel); await p.waitForTimeout(1500); };
    await accueil("#newClass"); await cap("cap-vide");
    const classe = (eleves) => appel(T, `/api/classes/${ID}`, "PUT", { data: { creeLe: Date.now(), niveau: "CM1", classe: "CM1 A", annee, enseignant: "KOUAMÉ Christelle", ecole: "EPP Les Palmiers", eleves, tests: {} }, updatedAt: Date.now() });
    await classe([]);
    await accueil("#carteEtape"); await cap("cap-etape2");
    await classe(NOMS.map(([nom, sexe], i) => ({ id: `e${i}`, nom, sexe, ajouteLe: Date.now() })));
    await accueil("#carteEtape"); await cap("cap-etape3");
    await p.click("#etapeFiche"); await p.waitForSelector("#pasteList"); await p.waitForTimeout(1200);
    await p.evaluate(() => { const e = document.querySelector('a.class-card[href$="/notes"]') || document.querySelector("a.class-card"); window.scrollTo(0, e.getBoundingClientRect().top + scrollY - 80); }); await p.waitForTimeout(600);
    await cap("cap-fiches");
    await ctx.close();
    console.log("ok");
  } finally {
    sql(`DELETE FROM classes WHERE id = '${ID}'`);
    await nav.close();
  }
})().catch((e) => { console.error(e); process.exit(1); });
