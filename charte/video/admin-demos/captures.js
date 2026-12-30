// Captures pour le tutoriel PRIVÉ « Les comptes démo » (données fictives, base LOCALE seulement).
// Il faut les serveurs locaux (voir AGENTS.md) : node captures.js
// Compte dev:1 (super-administrateur en local) ; compte démo Sénégal ouvert par son lien, dans un contexte séparé (comme une fenêtre privée).
// À la fin : comptes démo et liens supprimés.
const path = require("path");
const { chromium } = require("playwright");
const { B, sql, session, appel, remiseAZero, sansLimite } = require("../../../tests/outils");
const ICI = __dirname;
const NOMS = ["DIOP", "NDIAYE", "FALL", "SECK", "BA", "SOW", "GUEYE", "CISSÉ"], PG = ["Moussa", "Ibrahima", "Cheikh", "Mamadou"], PF = ["Awa", "Fatou", "Aminata", "Khady"];
const menage = () => { sql(`DELETE FROM sessions WHERE user_id LIKE 'demo:%'`); sql(`DELETE FROM classes WHERE user_id LIKE 'demo:%'`); sql(`DELETE FROM users WHERE id LIKE 'demo:%'`); sql(`DELETE FROM demo_codes`); };

(async () => {
  remiseAZero(); sansLimite(); menage();
  // Quelques inscrits fictifs dans les statistiques par pays (remis à la fin)
  sql(`UPDATE users SET pays = 'SN' WHERE id = 'dev:2'`);
  const A = await session(1);
  const nav = await chromium.launch({ args: ["--lang=fr-FR"] });
  try {
    const contexte = async (cookie) => {
      const ctx = await nav.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, locale: "fr-FR", serviceWorkers: "block" });
      if (cookie) await ctx.addCookies([{ name: cookie.split("=")[0], value: cookie.split("=").slice(1).join("="), url: B }]);
      const p = await ctx.newPage(); p.on("pageerror", (e) => console.error("JS :", e.message));
      return p;
    };
    const cap = async (p, nom) => { await p.addStyleTag({ content: ".toast,#toast{display:none!important}" }); await p.waitForTimeout(600); await p.screenshot({ path: path.join(ICI, nom + ".png") }); };
    const haut = async (p, sel, y) => { await p.evaluate(([s, y]) => { const e = document.querySelector(s); window.scrollTo(0, e.getBoundingClientRect().top + scrollY - y); }, [sel, y]); await p.waitForTimeout(400); };

    // 1. L'onglet « Comptes démo » et la liste des 8 pays
    let p = await contexte(A);
    await p.goto(B + "/admin/#/demos"); await p.waitForSelector("[data-demo=SN]");
    await p.evaluate(() => document.querySelector('[data-tab="demos"]').scrollIntoView({ inline: "center" }));
    await cap(p, "cap-onglet");
    await haut(p, "[data-demo=BF]", 150); await cap(p, "cap-liste");
    // 2. Ouvrir le Sénégal : le lien à copier
    await p.click("[data-demo=SN]"); await p.waitForSelector("#demoUrl");
    const lien = await p.inputValue("#demoUrl");
    await p.evaluate(() => { document.querySelector("#demoUrl").value = "https://… lien secret à usage unique"; }); // aucune adresse dans la vidéo
    await haut(p, "#demoLien", 90); await cap(p, "cap-lien");
    // 3. Statistiques par pays
    await p.goto(B + "/admin/#/statistiques"); await p.waitForSelector("text=Par pays");
    await p.evaluate(() => { const h = [...document.querySelectorAll(".card h2")].find((x) => x.textContent === "Par pays"); window.scrollTo(0, h.getBoundingClientRect().top + scrollY - 70); }); await p.waitForTimeout(400); await cap(p, "cap-stats");
    await p.context().close();

    // 4. Le lien collé dans une fenêtre privée : le compte démo Sénégal
    const e = await fetch(lien, { redirect: "manual" });
    const D = (e.headers.get("set-cookie") || "").split(";")[0];
    if (!D) throw new Error("lien refusé");
    const id = "viddemosn";
    const eleves = Array.from({ length: 24 }, (_, i) => { const f = i % 2 === 1; return { id: `e${i}`, nom: `${NOMS[i % 8]} ${(f ? PF : PG)[Math.floor(i / 8) % 4]}`, sexe: f ? "F" : "G" }; });
    const r = await appel(D, `/api/classes/${id}`, "PUT", { data: { creeLe: Date.now(), ecole: "École élémentaire Démo", iepp: "IEF Démo", drena: "Inspection d'académie Démo", annee: "2026-2027", enseignant: "Démo Sénégal", classe: "CM1 A", niveau: "CM1", eleves }, updatedAt: Date.now() });
    if (r.s >= 300) throw new Error("classe : " + r.t);
    p = await contexte(D);
    await p.goto(B + "/app/?noel=0"); await p.waitForSelector(`a[href="#/classe/${id}"]`); await p.waitForTimeout(1200);
    await cap(p, "cap-demo-accueil");
    await p.click(`a[href="#/classe/${id}"]`); await p.waitForTimeout(1500);
    await cap(p, "cap-demo-classe");
    await p.context().close();
    console.log("ok");
  } finally {
    menage(); sql(`UPDATE users SET pays = NULL WHERE id = 'dev:2'`);
    await nav.close();
  }
})().catch((e) => { console.error(e); process.exit(1); });
