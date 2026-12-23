// Captures pour la vidéo « Fiches pratiques PNAPAS » (données fictives, base LOCALE seulement). Il faut les serveurs locaux : node captures.js
// Compte dev:8, classe CE2 A fictive. Fiche pratique de lecture du lundi 14 décembre 2026 sur un texte INVENTÉ (« Le marché du village »).
// L'aide par l'IA est SIMULÉE dans le navigateur (page.route sur /api/ia/lecon) : aucun appel à Anthropic, aucune clé ;
// la proposition montrée est l'exemple PROPOSITION ci-dessous, écrit pour la vidéo. Rien n'est recopié des fiches PNAPAS reçues.
// À la fin : classe supprimée.
const path = require("path");
const { chromium } = require("playwright");
const { B, J, sql, session, appel, sansLimite } = require("../../../tests/outils");
const ICI = __dirname;
const ID = "vidpnapas01", LID = "lcpnapas01";

const PROPOSITION = {
  habiletes: [
    { h: "Prononcer", c: "les mots difficiles du texte : une marchande, un étalage, des aubergines" },
    { h: "Lire", c: "des mots et des phrases du texte « Le marché du village »" },
    { h: "Écrire", c: "un mot du texte sous la dictée-flash" },
  ],
  situation: "Texte « Le marché du village » du livre de lecture. Le mercredi, Aya accompagne sa maman au marché du village. Aujourd’hui, la classe va bien prononcer les mots difficiles du texte et lire ses premières phrases.",
  deroulement: [
    { phase: "Présentation – Mise en situation", ens: "Fait observer l’illustration du texte.\n« Que vois-tu sur cette image ? Où se passe la scène ? »", strat: "TC", elev: "Observent l’illustration.\nUne femme et une fillette devant des étalages. Au marché." },
    { phase: "Présentation – Émission d’hypothèses", ens: "« De quoi peut-il s’agir dans le texte ? »\nNB : écrire les hypothèses dans un coin du tableau.", strat: "TC", elev: "Émettent des hypothèses." },
    { phase: "Développement – Prononciation des mots difficiles", ens: "Je fais : prononce « une marchande » écrit au tableau, en insistant sur « ch ».\nNous faisons : prononce le mot avec la classe.\nTu fais : « X, Y, prononce une marchande. »", strat: "TC/TI", elev: "Je fais : écoutent.\nNous faisons : prononcent avec l’enseignant.e.\nTu fais : l’élève interrogé.e prononce le mot." },
    { phase: "Développement – Lecture de mots", ens: "Je fais : lit « une marchande – un étalage – des aubergines ».\nNous faisons : lit les mots avec la classe.\nTu fais : « Chacun lit les mots dans son livre en articulant. »", strat: "TC/TI", elev: "Je fais : suivent.\nNous faisons : lisent avec l’enseignant.e.\nTu fais : chaque élève lit les mots." },
    { phase: "Développement – Lecture de phrases", ens: "Je fais : lit « La marchande range les aubergines sur son étalage. »\nNous faisons : lit la phrase avec la classe.\nTu fais : « Chacun lit la phrase en articulant. »", strat: "TC/TI", elev: "Je fais : suivent.\nNous faisons : lisent la phrase ensemble.\nTu fais : chaque élève lit la phrase." },
    { phase: "Évaluation – Exercices", ens: "« X, lis les trois mots. Y, lis la phrase. »\nDictée-flash : « un étalage ».", strat: "TI", elev: "Les élèves interrogé.e.s lisent.\nÉcrivent « un étalage » sur l’ardoise." },
  ],
};

(async () => {
  sql("DELETE FROM rate");
  sql(`DELETE FROM sessions WHERE user_id = 'dev:8'`); sql(`DELETE FROM classes WHERE user_id = 'dev:8'`); sql(`DELETE FROM users WHERE id = 'dev:8'`);
  const T = await session(8);
  sansLimite();
  const nav = await chromium.launch();
  try {
    await appel(T, "/api/me/inscription", "POST", { nom: "KOUAMÉ Christelle", whatsapp: "0708080808", drena: "Divo", iepp: "Divo 3", secteur: "Les Palmiers", cgu: true, profil: "enseignant", typeEcole: "public" });
    sql(`UPDATE users SET essai_fin = ${Date.now() + 14 * J}, abonne_jusqua = ${Date.now() + 200 * J} WHERE id = 'dev:8'`);
    const lecon = { id: LID, creeLe: Date.now(), discipline: "lecture", date: "2026-12-14", semaine: null, semaineAuto: true, lecon: "Le marché du village", leconAuto: false,
      seance: "", seanceAuto: false, materiel: "", materielAuto: false, documentation: "Livre de lecture CE2, guide pédagogique", duree: "", habiletes: [{ h: "", c: "" }], situation: "", deroulement: [{ phase: "", ens: "", strat: "", elev: "" }] };
    const r = await appel(T, `/api/classes/${ID}`, "PUT", { data: { creeLe: Date.now(), niveau: "CE2", classe: "CE2 A", annee: "2026-2027", enseignant: "KOUAMÉ Christelle", ecole: "EPP Les Palmiers",
      iepp: "Divo 3", drena: "Divo", secteur: "Les Palmiers", eleves: [], tests: {}, lecons: [lecon] }, updatedAt: Date.now() });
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
    const cap = async (p, nom) => { await p.waitForTimeout(1000); await nettoie(p); await p.screenshot({ path: path.join(ICI, nom + ".png") }); };
    const haut = async (p, sel, y) => { await p.evaluate(([s, y]) => { const e = document.querySelector(s); window.scrollTo(0, e.getBoundingClientRect().top + scrollY - y); }, [sel, y]); await p.waitForTimeout(500); };
    const aller = async (p, h, sel) => { await p.goto(B + "/app/?noel=0#" + h); await p.waitForSelector(sel); await p.waitForTimeout(1200); };

    let p = await contexte();
    await aller(p, "/", `a[href="#/classe/${ID}"]`);
    await aller(p, `/classe/${ID}`, "#niveau");
    await haut(p, `a[href="#/classe/${ID}/lecons"]`, 260); await cap(p, "cap-classe");
    await aller(p, `/classe/${ID}/lecons`, "#newLecon"); await cap(p, "cap-liste");
    await aller(p, `/classe/${ID}/lecon/${LID}`, "#lcLecon");
    await p.fill("#lcSeance", "Lecture-prononciation (1/4)");
    await p.fill("#lcMat", "Illustration et texte du livre, ardoises");
    await p.fill('[data-k="duree"]', "30 min");
    await p.waitForSelector("#lcIABtn");
    await haut(p, "#lcDisc", 120); await cap(p, "cap-entete");
    await haut(p, "#lcIA", 330); await cap(p, "cap-bouton");
    await p.click("#lcIABtn");
    await p.waitForSelector("#lcIAMsg", { timeout: 15000 });
    await haut(p, "#lcHab", 120); await cap(p, "cap-contenus");
    await p.evaluate(() => document.querySelectorAll("#lcDer details").forEach((d, i) => { d.open = i === 3; }));
    await haut(p, "#lcDer details:nth-child(4)", 90); await cap(p, "cap-deroulement");
    await p.waitForTimeout(1500);
    await aller(p, `/classe/${ID}/lecon/${LID}/fiche`, "#fiche"); await cap(p, "cap-fiche-tel");
    await p.context().close();
    p = await contexte(1400, 1000);
    await aller(p, "/", `a[href="#/classe/${ID}"]`);
    await aller(p, `/classe/${ID}/lecon/${LID}/fiche`, "#fiche"); await nettoie(p);
    await p.evaluate(() => document.querySelectorAll(".topbar, .fab, [class*=aide]").forEach((e) => (e.style.display = "none")));
    await p.locator("#fiche").screenshot({ path: path.join(ICI, "cap-fiche-a4.png") });
    await p.context().close();
    console.log("ok");
  } finally {
    sql(`DELETE FROM classes WHERE id = '${ID}'`);
    sql(`UPDATE users SET abonne_jusqua = NULL WHERE id = 'dev:8'`);
    await nav.close();
  }
})().catch((e) => { console.error(e); process.exit(1); });
