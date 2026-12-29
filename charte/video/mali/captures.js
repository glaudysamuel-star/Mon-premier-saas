// Captures pour la vidéo « Fichéo arrive au Mali » (données fictives, base LOCALE seulement).
// Il faut les serveurs locaux (voir tests/lancer.sh) : node captures.js. Compte dev:2, remis en Côte d'Ivoire à la fin.
const path = require("path");
const { chromium } = require("playwright");
const { B, sleep, sql, session, appel, remiseAZero } = require("../../../tests/outils");
const ICI = __dirname;
const annee = (() => { const d = new Date(), y = d.getUTCMonth() >= 7 ? d.getUTCFullYear() : d.getUTCFullYear() - 1; return `${y}-${y + 1}`; })();
const NOMS = ["COULIBALY", "TRAORÉ", "DIARRA", "KONÉ", "SANGARÉ", "DEMBÉLÉ", "SIDIBÉ", "MAÏGA"], PF = ["Fatoumata", "Kadiatou", "Oumou", "Mariam"], PG = ["Mamadou", "Seydou", "Bakary", "Adama"];
const tel = async (nav, S) => {
  const ctx = await nav.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, serviceWorkers: "block", locale: "fr-FR" });
  await ctx.addCookies([{ name: S.split("=")[0], value: S.split("=")[1], url: B }]);
  const p = await ctx.newPage();
  await p.addInitScript(() => addEventListener("DOMContentLoaded", () => { const st = document.createElement("style"); st.textContent = ".toast{display:none!important}"; document.head.appendChild(st); }));
  return p;
};
const haut = (p, sel, marge = 70) => p.evaluate(([s, m]) => window.scrollTo(0, document.querySelector(s).getBoundingClientRect().top + window.scrollY - m), [sel, marge]);

(async () => {
  const nav = await chromium.launch({ args: ["--lang=fr-FR"], env: { ...process.env, LANG: "fr_FR.UTF-8", LANGUAGE: "fr" } });
  try {
    remiseAZero({ inscrits: false }); sql("DELETE FROM essais_utilises");
    const S = await session(2);
    for (const c of (await appel(S, "/api/classes")).j.classes.filter((c) => !c.deleted)) await appel(S, `/api/classes/${c.id}`, "DELETE", { updatedAt: Date.now() });
    let p = await tel(nav, S);
    // 1. Inscription : le Mali parmi les neuf pays
    await p.goto(B + "/app/?pays=ml&noel=0"); await p.waitForSelector("#bienvenue"); await sleep(600);
    await p.fill("[name=nom]", "KEÏTA Aminata"); await p.fill("[name=whatsapp]", "76 00 00 00"); await p.fill("[name=iepp]", "Kati");
    await haut(p, "#f-pays"); await sleep(300); await p.screenshot({ path: path.join(ICI, "cap-pays.png") });
    await haut(p, "#f-whatsapp", 260); await sleep(300); await p.screenshot({ path: path.join(ICI, "cap-inscription.png") });
    await p.check("[name=cgu]"); await p.click('[data-type-ecole="public"]');
    await p.click("#bienvenue button[type=submit]"); await p.waitForSelector(".toast:not([hidden])", { state: "attached" }); await sleep(800);
    // 2. Classe de CM1 (fictive), matières, notes, bulletin
    const id = "vidml" + Date.now().toString(36);
    const eleves = Array.from({ length: 24 }, (_, i) => { const f = i % 2 === 1; return { id: `e${i}`, nom: `${NOMS[i % 8]} ${(f ? PF : PG)[Math.floor(i / 8) % 4]}`, sexe: f ? "F" : "G" }; });
    await appel(S, `/api/classes/${id}`, "PUT", { data: { ecole: "École fondamentale Les Karités", iepp: "Kati", drena: "Koulikoro", annee, enseignant: "KEÏTA Aminata", classe: "CM1 A", niveau: "CM1", eleves }, updatedAt: Date.now() });
    await p.goto(B + "/app/?noel=0"); await p.waitForSelector(`a[href="#/classe/${id}"]`);
    await p.click(`a[href="#/classe/${id}"]`); await p.waitForSelector("#noteBf"); await sleep(400);
    await haut(p, "#noteBf", 200); await sleep(300); await p.screenshot({ path: path.join(ICI, "cap-classe.png") });
    await p.click(`a[href="#/classe/${id}/notes"]`); await p.waitForSelector("#bfDabord");
    const mat = [["Calcul", "20"], ["Dictée", "10"], ["Grammaire", "10"], ["Histoire-Géo", "10"], ["Sciences", "10"]];
    for (let i = 0; i < mat.length; i++) {
      if (!(await p.$(`[data-ln="${i}"]`))) { const aj = await p.$("#libAjout"); if (aj) await aj.click(); await sleep(200); }
      if (!(await p.$(`[data-ln="${i}"]`))) break;
      await p.fill(`[data-ln="${i}"]`, mat[i][0]); await p.selectOption(`[data-lx="${i}"]`, mat[i][1]);
    }
    await haut(p, '[data-ln="0"]', 260); await sleep(300); await p.screenshot({ path: path.join(ICI, "cap-matieres.png") });
    await p.click("#libEnreg"); await p.waitForSelector(`a[href="#/classe/${id}/notes/1"]`);
    const ids = await p.evaluate((cid) => (state.store.classes[cid].data.notes.perso.libres || []).map((l) => l.id), id);
    const m = {}; ids.forEach((l, j) => { m[l] = {}; eleves.forEach((e, i) => { const max = j === 0 ? 20 : 10; m[l][e.id] = Math.round(max * (0.35 + ((i * 7 + j * 3) % 11) / 18) * 2) / 2; }); });
    ids.forEach((l, j) => { m[l].e0 = [17, 9, 8.5, 9, 8][j] ?? 8; }); // le premier bulletin montré : un bon élève, 1er de la classe
    await p.evaluate(([cid, mm]) => { update(cid, (d) => { d.notes.compositions = { 1: { m: mm, date: new Date().toISOString().slice(0, 10) } }; }); }, [id, m]);
    await p.evaluate((h) => { location.hash = h; }, `#/classe/${id}/notes/1`); await sleep(1500);
    await p.screenshot({ path: path.join(ICI, "cap-notes.png") });
    await p.evaluate((h) => { location.hash = h; }, `#/classe/${id}/bulletins/1`); await p.waitForSelector(".cs-head"); await sleep(1200);
    await p.screenshot({ path: path.join(ICI, "cap-bulletin.png") });
    // Feuille du bulletin, lisible (largeur d'une page A4 à l'écran)
    await p.setViewportSize({ width: 820, height: 1400 }); await sleep(800);
    const box = await p.evaluate(() => { const r = document.querySelector(".cs-head").parentElement.getBoundingClientRect(); return { x: r.x, y: r.y + window.scrollY, width: r.width, height: Math.min(r.height, 1060) }; });
    await p.screenshot({ path: path.join(ICI, "cap-bulletin-feuille.png"), clip: box, fullPage: true });
    await p.close();
    await appel(S, `/api/classes/${id}`, "DELETE", { updatedAt: Date.now() });
    console.log("ok captures", ids.length, "matières");
  } finally { sql("UPDATE users SET pays = 'CI' WHERE id = 'dev:2'"); await nav.close(); }
})();
