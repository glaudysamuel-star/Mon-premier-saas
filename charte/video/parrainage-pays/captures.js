// Captures pour la vidéo « Parrainage dans les 8 pays et ambassadeurs » (compte fictif du Sénégal). Base LOCALE seulement.
// Il faut les serveurs locaux (voir tests/lancer.sh) : node captures.js
// Compte : dev:8, d'abord pas encore inscrit (la collègue invitée), puis inscrit (NDIAYE Fatou, Sénégal). Données remises à la fin.
// Les chiffres de la carte « Inviter des collègues » sont FICTIFS : la réponse de /api/me/parrainage est remplacée dans le navigateur,
// avec les règles réelles (18 jours d'essai au lieu de 14, 1 mois, 2 mois pour l'année scolaire). Le lien affiché est « Votre lien personnel Fichéo »
// (jamais l'adresse du site).
const path = require("path");
const { chromium } = require("playwright");
const { B, J, sql, session, appel, sansLimite } = require("../../../tests/outils");
const ICI = __dirname;
const BASE = { actif: true, essaiJours: 14, essaiTotal: 18, joursMois: 30, joursAn: 60, lien: "Votre lien personnel Fichéo", code: "KM7Q2X" };
const ETATS = {
  vide: { ...BASE, aPaye: true, joursAttente: 0, inscrits: 0, abonnes: 0, joursGagnes: 0 },
  plein: { ...BASE, aPaye: true, joursAttente: 0, inscrits: 7, abonnes: 3, joursGagnes: 150 },
  attente: { ...BASE, aPaye: false, joursAttente: 90, inscrits: 6, abonnes: 2, joursGagnes: 0 },
};

(async () => {
  sql("DELETE FROM rate");
  sql(`DELETE FROM sessions WHERE user_id = 'dev:8'`); sql(`DELETE FROM classes WHERE user_id = 'dev:8'`); sql(`DELETE FROM users WHERE id = 'dev:8'`);
  const T8 = await session(8);
  sansLimite();
  const nav = await chromium.launch({ env: { ...process.env, LANG: "fr_FR.UTF-8" } });
  const contexte = async (T, etat, l = 360, h = 740) => {
    const ctx = await nav.newContext({ viewport: { width: l, height: h }, deviceScaleFactor: 2, locale: "fr-FR" });
    await ctx.addCookies([{ name: T.split("=")[0], value: T.split("=").slice(1).join("="), url: B }]);
    if (etat) await ctx.route("**/api/me/parrainage", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(ETATS[etat]) }));
    await ctx.route("**/api/parrainage/code/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ valide: true, bonusJours: 4, essaiJours: 14 }) }));
    const p = await ctx.newPage(); p.on("pageerror", (e) => console.error("JS :", e.message));
    return p;
  };
  const nettoie = (p) => p.evaluate(() => { document.querySelectorAll(".sheet-bg,.toast").forEach((x) => x.remove()); const st = document.createElement("style"); st.textContent = ".filigrane,.toast,#btnAide{display:none!important}"; document.head.appendChild(st); });
  try {
    // La collègue invitée (compte pas encore inscrit) : écran d'inscription avec l'essai de 18 jours
    sql(`UPDATE users SET name = 'SARR Moussa' WHERE id = 'dev:8'`);
    let p = await contexte(T8, null);
    await p.goto(B + "/app/?noel=0&p=KM7Q2X#/"); await p.waitForSelector("#invitation:not([hidden])"); await p.waitForTimeout(800); await nettoie(p);
    await p.screenshot({ path: path.join(ICI, "cap-invitee.png") });
    await p.context().close();
    // Puis le compte s'inscrit : KOUADIO Marie
    await appel(T8, "/api/me/inscription", "POST", { pays: "SN", nom: "NDIAYE Fatou", whatsapp: "77 123 45 67", iepp: "Dakar Plateau", cgu: true, profil: "enseignant", typeEcole: "public" }); if (!sql("SELECT pays FROM users WHERE id = 'dev:8'")[0].pays) throw new Error("inscription SN");
    sql(`UPDATE users SET essai_fin = ${Date.now() + 10 * J}, abonne_jusqua = NULL WHERE id = 'dev:8'`);
    // Accueil et Mon compte (état de départ)
    p = await contexte(T8, "vide");
    await p.goto(B + "/app/?noel=0#/"); await p.waitForTimeout(2000); await nettoie(p);
    await p.screenshot({ path: path.join(ICI, "cap-accueil.png") });
    await p.goto(B + "/app/?noel=0#/compte"); await p.waitForSelector("#parrainage:not([hidden])"); await p.waitForTimeout(800); await nettoie(p);
    await p.screenshot({ path: path.join(ICI, "cap-compte.png") });
    await p.evaluate(() => { const e = document.querySelector("#parrainage"); scrollTo(0, e.getBoundingClientRect().top + scrollY - 70); }); await p.waitForTimeout(500);
    await p.screenshot({ path: path.join(ICI, "cap-inviter.png") });
    await p.context().close();
    // La carte seule, dans chaque état
    for (const etat of Object.keys(ETATS)) {
      p = await contexte(T8, etat, 360, 1200);
      await p.goto(B + "/app/?noel=0#/compte"); await p.waitForSelector("#parrainage:not([hidden])"); await p.waitForTimeout(800); await nettoie(p);
      await p.locator("#parrainage").screenshot({ path: path.join(ICI, `cap-carte-${etat}.png`) });
      await p.context().close();
    }
    console.log("ok");
  } finally {
    sql(`UPDATE users SET profil = 'enseignant', type_ecole = 'public' WHERE id = 'dev:8'`);
    await nav.close();
  }
})().catch((e) => { console.error(e); process.exit(1); });
