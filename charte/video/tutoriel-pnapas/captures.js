// Captures pour le tutoriel « Les fiches pratiques PNAPAS » (données fictives, base LOCALE seulement).
// Il faut les serveurs locaux (voir AGENTS.md) : node captures.js
// Compte dev:8 (KOUAMÉ Christelle, CE2 A, EPP Les Palmiers, DRENA Divo, IEPP Divo 3). Fiche créée avec « Nouvelle fiche pratique PNAPAS »,
// datée du mardi 15 décembre 2026 (semaine 13), Exploitation de texte 1 → Orthographe : la séquence du guide est « Le pluriel des noms en « al » ».
// L'aide par l'IA est SIMULÉE dans le navigateur (page.route sur /api/ia/lecon) : aucun appel à Anthropic ; la proposition est l'exemple
// PROPOSITION ci-dessous, écrit pour la vidéo. Rien n'est recopié des fiches PNAPAS reçues. À la fin : classe supprimée.
const path = require("path");
const { chromium } = require("playwright");
const { B, J, sql, session, appel, sansLimite } = require("../../../tests/outils");
const ICI = __dirname;
const ID = "vidtutopn01";

const PROPOSITION = {
  habiletes: [
    { h: "Identifier", c: "les noms en « al » au pluriel dans le texte" },
    { h: "Écrire", c: "le pluriel des noms en « al » : un canal, des canaux" },
  ],
  situation: "L’enseignant.e écrit au tableau : « Un canal amène l’eau au village. Des canaux amènent l’eau aux villages. » « Que voyez-vous ? Que remarquez-vous sur le mot canal ? »",
  deroulement: [
    { phase: "Présentation – Rappel", ens: "Je fais : lit « un journal – des journaux ».\nNous faisons : lit avec la classe.\nTu fais : « X, Y, lisez. »", strat: "TC/TI", elev: "Je fais : écoutent.\nNous faisons : lisent avec l’enseignant.e.\nTu fais : lisent à tour de rôle." },
    { phase: "Présentation – Mise en situation", ens: "Présente les deux phrases au tableau.\n« Que remarquez-vous sur le mot canal ? »\nAnnonce : « Aujourd’hui, nous allons écrire le pluriel des noms en al. »", strat: "TC", elev: "Observent et répondent : canal devient canaux." },
    { phase: "Développement – Recherche", ens: "Je fais : écrit « un animal – des animaux ».\nNous faisons : écrit « un cheval – des chevaux » avec la classe.\nTu fais : « Écris le pluriel de un journal. »", strat: "TC/TG/TI", elev: "Je fais : observent.\nNous faisons : écrivent avec l’enseignant.e.\nTu fais : écrivent des journaux." },
    { phase: "Développement – Règle", ens: "« Que devient al au pluriel ? »\nÉcrit la règle au tableau : les noms en al font leur pluriel en aux.", strat: "TC", elev: "Disent et lisent la règle." },
    { phase: "Évaluation – Je suis capable", ens: "« Écris au pluriel sur ton ardoise : un hôpital, un métal. »", strat: "TI", elev: "Écrivent : des hôpitaux, des métaux." },
  ],
};

(async () => {
  sql("DELETE FROM rate");
  sql(`DELETE FROM sessions WHERE user_id = 'dev:8'`); sql(`DELETE FROM classes WHERE user_id = 'dev:8'`); sql(`DELETE FROM users WHERE id = 'dev:8'`);
  const T = await session(8);
  sansLimite();
  const nav = await chromium.launch({ args: ["--lang=fr-FR"], env: { ...process.env, LANG: "fr_FR.UTF-8" } });
  try {
    await appel(T, "/api/me/inscription", "POST", { nom: "KOUAMÉ Christelle", whatsapp: "0708080808", drena: "Divo", iepp: "Divo 3", secteur: "Les Palmiers", cgu: true, profil: "enseignant", typeEcole: "public" });
    sql(`UPDATE users SET essai_fin = ${Date.now() + 14 * J}, abonne_jusqua = ${Date.now() + 200 * J} WHERE id = 'dev:8'`);
    const r = await appel(T, `/api/classes/${ID}`, "PUT", { data: { creeLe: Date.now(), niveau: "CE2", classe: "CE2 A", annee: "2026-2027", enseignant: "KOUAMÉ Christelle", ecole: "EPP Les Palmiers",
      iepp: "Divo 3", drena: "Divo", secteur: "Les Palmiers", eleves: [], tests: {} }, updatedAt: Date.now() });
    if (r.s >= 300) throw new Error("classe : " + r.t);

    const contexte = async (l = 360, h = 740) => {
      const ctx = await nav.newContext({ viewport: { width: l, height: h }, deviceScaleFactor: 2, locale: "fr-FR" });
      await ctx.addCookies([{ name: T.split("=")[0], value: T.split("=").slice(1).join("="), url: B }]);
      const p = await ctx.newPage(); p.on("pageerror", (e) => console.error("JS :", e.message));
      await p.addInitScript(() => { window.print = () => {}; });
      let restantes = 5;
      await p.route("**/api/ia/lecon", async (route) => {
        if (route.request().method() === "GET") return route.fulfill({ json: { actif: true, abonne: true, restantes, parJour: 5 } });
        await new Promise((ok) => setTimeout(ok, 1500)); restantes--;
        return route.fulfill({ json: { fiche: PROPOSITION, restantes, parJour: 5 } });
      });
      return p;
    };
    const nettoie = (p) => p.evaluate(() => document.querySelectorAll(".sheet-bg").forEach((x) => x.remove()));
    const cap = async (p, nom, garder) => { await p.waitForTimeout(1000); if (!garder) await nettoie(p); await p.screenshot({ path: path.join(ICI, nom + ".png") }); };
    const haut = async (p, sel, y) => { await p.evaluate(([s, y]) => { const e = document.querySelector(s); window.scrollTo(0, e.getBoundingClientRect().top + scrollY - y); }, [sel, y]); await p.waitForTimeout(500); };
    const aller = async (p, h, sel) => { await p.goto(B + "/app/?noel=0#" + h); await p.waitForSelector(sel); await p.waitForTimeout(1200); };

    let p = await contexte();
    await aller(p, "/", `a[href="#/classe/${ID}"]`);
    await aller(p, `/classe/${ID}`, "#niveau");
    await haut(p, `a[href="#/classe/${ID}/pnapas"]`, 330); await cap(p, "cap-classe");
    await aller(p, `/classe/${ID}/pnapas`, "#newLecon"); await cap(p, "cap-liste-vide");
    await p.click("#newLecon"); await p.waitForSelector("#lcLecon");
    await p.fill("#lcDate", "2026-12-15"); await p.dispatchEvent("#lcDate", "change");
    await p.evaluate(() => document.activeElement?.blur());
    await nettoie(p);
    await haut(p, "#lcDisc", 200);
    await p.selectOption("#lcDisc", "et1"); await p.waitForSelector("[data-volet]"); await cap(p, "cap-volet", true);
    await p.click('[data-volet="orthographe"]'); await p.waitForTimeout(500);
    await p.fill('[data-k="theme"]', "L’eau, source de vie");
    await haut(p, "#lcDisc", 230); await cap(p, "cap-entete");
    await haut(p, "#lcLecon", 200); await cap(p, "cap-sequence");
    await p.fill('[data-k="support"]', "Texte du livre de lecture : « L’eau au village »");
    await p.fill('[data-k="ficheNo"]', "14");
    await p.evaluate(() => document.activeElement?.blur());
    await haut(p, '[data-k="support"]', 140); await cap(p, "cap-champs");
    await p.waitForSelector("#lcIABtn");
    await haut(p, "#lcIA", 330); await cap(p, "cap-bouton");
    await p.click("#lcIABtn");
    await p.waitForSelector("#lcIAMsg", { timeout: 15000 });
    await haut(p, "#lcHab", 120); await cap(p, "cap-contenus");
    await haut(p, "#lcSitT", 100); await cap(p, "cap-situation");
    await p.evaluate(() => document.querySelectorAll("#lcDer details").forEach((d, i) => { d.open = i === 2; }));
    await haut(p, "#lcDer details:nth-child(3)", 90); await cap(p, "cap-deroulement");
    await p.waitForTimeout(1500);
    await p.click('.pass-nav a'); await p.waitForSelector("#fiche"); await cap(p, "cap-fiche-tel");
    await p.context().close();
    p = await contexte(1400, 1000);
    await aller(p, "/", `a[href="#/classe/${ID}"]`);
    await aller(p, `/classe/${ID}/pnapas`, "#newLecon");
    await p.click(`a[href^="#/classe/${ID}/lecon/"]`); await p.waitForSelector("#lcLecon");
    await p.click('.pass-nav a'); await p.waitForSelector("#fiche"); await p.waitForTimeout(1200); await nettoie(p);
    await p.locator("#fiche").screenshot({ path: path.join(ICI, "cap-fiche-a4.png") });
    await p.context().close();
    console.log("ok");
  } finally {
    sql(`DELETE FROM classes WHERE id = '${ID}'`);
    sql(`UPDATE users SET abonne_jusqua = NULL WHERE id = 'dev:8'`);
    await nav.close();
  }
})().catch((e) => { console.error(e); process.exit(1); });
