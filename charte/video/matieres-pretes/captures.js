// Captures pour la vidéo « Vos matières sont déjà prêtes » (données fictives, base LOCALE seulement).
// Il faut les serveurs locaux (voir tests/lancer.sh) : node captures.js. Compte dev:2 mis au Sénégal, remis en Côte d'Ivoire à la fin.
const path = require("path");
const { chromium } = require("playwright");
const { B, sleep, sql, session, appel } = require("../../../tests/outils");
const ICI = __dirname;
const annee = (() => { const d = new Date(), y = d.getUTCMonth() >= 7 ? d.getUTCFullYear() : d.getUTCFullYear() - 1; return `${y}-${y + 1}`; })();
const NOMS = ["NDIAYE", "FALL", "SARR", "DIOUF", "GUEYE", "BA", "SECK", "CISSÉ"], PF = ["Aminata", "Fatou", "Khady", "Mariama"], PG = ["Moussa", "Ibrahima", "Cheikh", "Omar"];
const haut = (p, sel, marge = 70) => p.evaluate(([s, m]) => window.scrollTo(0, document.querySelector(s).getBoundingClientRect().top + window.scrollY - m), [sel, marge]);

(async () => {
  const nav = await chromium.launch({ args: ["--lang=fr-FR"], env: { ...process.env, LANG: "fr_FR.UTF-8", LANGUAGE: "fr" } });
  try {
    const S = await session(2);
    sql("UPDATE users SET pays = 'SN', nom = 'SALL Aïssatou', cgu_at = COALESCE(cgu_at, 1), whatsapp = COALESCE(whatsapp, '+221770000000') WHERE id = 'dev:2'");
    for (const c of (await appel(S, "/api/classes")).j.classes.filter((c) => !c.deleted)) await appel(S, `/api/classes/${c.id}`, "DELETE", { updatedAt: Date.now() });
    const ctx = await nav.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, serviceWorkers: "block", locale: "fr-FR" });
    await ctx.addCookies([{ name: S.split("=")[0], value: S.split("=")[1], url: B }]);
    const p = await ctx.newPage();
    await p.addInitScript(() => addEventListener("DOMContentLoaded", () => { const st = document.createElement("style"); st.textContent = ".toast,.filigrane{display:none!important}"; document.head.appendChild(st); }));
    const id = "vidmp" + Date.now().toString(36);
    const eleves = Array.from({ length: 24 }, (_, i) => { const f = i % 2 === 1; return { id: `e${i}`, nom: `${NOMS[i % 8]} ${(f ? PF : PG)[Math.floor(i / 8) % 4]}`, sexe: f ? "F" : "G" }; });
    await appel(S, `/api/classes/${id}`, "PUT", { data: { ecole: "École élémentaire Les Baobabs", iepp: "Pikine", drena: "Dakar", annee, enseignant: "SALL Aïssatou", classe: "CM1 A", niveau: "CM1", eleves }, updatedAt: Date.now() });
    await p.goto(B + "/app/?noel=0"); await p.waitForSelector(`a[href="#/classe/${id}"]`);
    await p.evaluate((h) => { location.hash = h; }, `#/classe/${id}/notes`); await p.waitForSelector("#matDefaut"); await sleep(800);
    // 1. Les matières sont déjà prêtes : message et compositions ouvertes
    await p.evaluate(() => window.scrollTo(0, 0)); await sleep(300); await p.screenshot({ path: path.join(ICI, "cap-pretes.png") });
    // 2. Carte « Mes matières » : la liste reçue d'office
    await haut(p, "#carteBareme", 20); await sleep(300); await p.screenshot({ path: path.join(ICI, "cap-liste.png") });
    // 2 bis. Carte « Écrivez à Fichéo » (bouton WhatsApp, le numéro n'apparaît pas)
    await haut(p, "#ecrireFicheo", 160); await sleep(300); await p.screenshot({ path: path.join(ICI, "cap-ecrire.png") });
    // 3. Renommer une matière et en ajouter une
    await p.fill('[data-ln="1"]', "Histoire-Géo"); await p.click("#libAjout"); await sleep(200);
    await p.fill('[data-ln="4"]', "Calcul mental"); await p.selectOption('[data-lx="4"]', "10"); await p.dispatchEvent('[data-ln="4"]', "input"); await sleep(200);
    await haut(p, '[data-ln="0"]', 230); await sleep(300); await p.screenshot({ path: path.join(ICI, "cap-modifier.png") });
    await p.click("#libEnreg"); await p.waitForSelector(`a[href="#/classe/${id}/notes/1"]`);
    // 4. Notes saisies, moyennes et rangs
    const lib = await p.evaluate((cid) => state.store.classes[cid].data.notes.perso.libres, id);
    const m = {}; lib.forEach((l, j) => { m[l.id] = {}; eleves.forEach((e, i) => { m[l.id][e.id] = Math.round(l.max * (0.35 + ((i * 7 + j * 3) % 11) / 18) * 2) / 2; }); m[l.id].e0 = Math.round(l.max * 0.86 * 2) / 2; });
    await p.evaluate(([cid, mm]) => { update(cid, (d) => { d.notes.compositions = { 1: { m: mm, date: new Date().toISOString().slice(0, 10) } }; }); }, [id, m]);
    await p.evaluate((h) => { location.hash = h; }, `#/classe/${id}/notes/1`); await sleep(1500);
    await p.screenshot({ path: path.join(ICI, "cap-notes.png") });
    // 5. Bulletin imprimable, feuille lisible
    await p.evaluate((h) => { location.hash = h; }, `#/classe/${id}/bulletins/1`); await p.waitForSelector(".cs-head"); await sleep(1200);
    await p.setViewportSize({ width: 820, height: 1400 }); await sleep(800);
    const box = await p.evaluate(() => { const r = document.querySelector(".cs-head").parentElement.getBoundingClientRect(); return { x: r.x, y: r.y + window.scrollY, width: r.width, height: Math.min(r.height, 1060) }; });
    await p.screenshot({ path: path.join(ICI, "cap-bulletin-feuille.png"), clip: box, fullPage: true });
    await appel(S, `/api/classes/${id}`, "DELETE", { updatedAt: Date.now() });
    console.log("ok captures", lib.map((l) => l.nom).join(", "));
  } finally { sql("UPDATE users SET pays = 'CI' WHERE id = 'dev:2'"); await nav.close(); }
})();
