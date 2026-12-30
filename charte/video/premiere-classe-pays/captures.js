// Captures pour le tutoriel « Votre première classe » (8 pays hors Côte d'Ivoire). Données fictives, base LOCALE seulement.
// Il faut les serveurs locaux (voir tests/lancer.sh) : node captures.js
// Compte dev:8 inscrit au Mali, classe créée avec le bouton « Nouvelle classe ». La lecture de la photo est imitée dans la page
// (réponse fixe aux noms inventés) : aucun appel à l'IA, aucune vraie liste. Filigrane caché (il montre le numéro). À la fin : compte effacé.
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");
const { B, J, sql, session, appel, sansLimite } = require("../../../tests/outils");
const ICI = __dirname;
const NOMS = [["TRAORÉ Awa", "F"], ["COULIBALY Moussa", "G"], ["DIARRA Fatoumata", "F"], ["KEÏTA Seydou", "G"], ["SANGARÉ Mariam", "F"], ["DEMBÉLÉ Bakary", "G"],
  ["CISSÉ Kadiatou", "F"], ["KONÉ Amadou", "G"], ["SIDIBÉ Oumou", "F"], ["MAÏGA Ibrahim", "G"], ["DOUMBIA Assitan", "F"], ["TOURÉ Modibo", "G"]];
const efface = () => { for (const t of ["sessions", "classes", "impressions"]) sql(`DELETE FROM ${t} WHERE user_id = 'dev:8'`); sql(`DELETE FROM users WHERE id = 'dev:8'`); };

(async () => {
  sql("DELETE FROM rate"); efface();
  sql("INSERT OR REPLACE INTO reglages (cle, valeur) VALUES ('ia.actif', '1'), ('ia.anthropic.cle', 'v1.factice')");
  const T = await session(8);
  sansLimite();
  const nav = await chromium.launch({ args: ["--lang=fr-FR"], env: { ...process.env, LANG: "fr_FR.UTF-8", LANGUAGE: "fr" } });
  try {
    const ins = await appel(T, "/api/me/inscription", "POST", { pays: "ML", nom: "DIALLO Aminata", whatsapp: "76 12 34 56", drena: "Bamako", iepp: "Kalaban Coro", cgu: true, profil: "enseignant", typeEcole: "public" });
    if (ins.s >= 300) throw new Error("inscription : " + ins.t);
    sql(`UPDATE users SET essai_fin = ${Date.now() + 14 * J}, abonne_jusqua = NULL WHERE id = 'dev:8'`);
    const ctx = await nav.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, locale: "fr-FR", serviceWorkers: "block" });
    await ctx.addCookies([{ name: T.split("=")[0], value: T.split("=").slice(1).join("="), url: B }]);
    const p = await ctx.newPage(); p.on("pageerror", (e) => console.error("JS :", e.message));
    await p.addInitScript(() => addEventListener("DOMContentLoaded", () => { const st = document.createElement("style"); st.textContent = ".toast,.filigrane{display:none!important}"; document.head.appendChild(st); }));
    await p.route("**/api/ia/liste", (rt) => rt.request().method() === "POST"
      ? rt.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ eleves: NOMS.map(([nom, sexe]) => ({ nom, sexe })), restantes: 4, parJour: 5 }) })
      : rt.continue());
    const cap = (nom) => p.screenshot({ path: path.join(ICI, nom + ".png") });
    const haut = (sel, m = 70) => p.evaluate(([s, mm]) => window.scrollTo(0, document.querySelector(s).getBoundingClientRect().top + scrollY - mm), [sel, m]);
    // 1. Accueil : aucune classe
    await p.goto(B + "/app/?noel=0#/"); await p.waitForSelector("#newClass"); await p.waitForTimeout(1200);
    await cap("cap-accueil");
    // 2. Nouvelle classe : informations
    await p.click("#newClass"); await p.waitForSelector('[data-k="classe"]');
    await p.fill('[data-k="classe"]', "CM1 A"); await p.selectOption("#niveau", "CM1"); await p.fill('[data-k="ecole"]', "École de Badalabougou");
    await p.waitForTimeout(600); await haut(".card-head", 60); await p.waitForTimeout(300);
    await cap("cap-infos");
    // 3. Carte « Élèves » : bouton « Photo ou liste à coller »
    await haut("#stats", 150); await p.waitForTimeout(300); await cap("cap-carte-photo");
    await p.click("#pasteList"); await p.waitForSelector("#photoBloc:not([hidden])"); await p.waitForTimeout(800);
    await cap("cap-fenetre");
    const fichier = path.join(ICI, "photo-tmp.jpg");
    fs.writeFileSync(fichier, await p.screenshot({ type: "jpeg" }));
    await p.setInputFiles("#photoFichier", fichier); fs.unlinkSync(fichier);
    await p.waitForFunction(() => /noms lus/.test(document.querySelector("#photoAide").textContent), null, { timeout: 8000 }); await p.waitForTimeout(500);
    await cap("cap-lus");
    await p.click("#pasteOk"); await p.waitForTimeout(3000);
    await haut("#stats", 70); await p.waitForTimeout(500); await cap("cap-eleves");
    const id = await p.evaluate(() => location.hash.split("/")[2]);
    // 4. Notes : matières prêtes, notes de l'évaluation 1
    await p.evaluate((h) => { location.hash = h; }, `#/classe/${id}/notes`); await p.waitForSelector("#matDefaut"); await p.waitForTimeout(800);
    await p.evaluate(() => scrollTo(0, 0)); await cap("cap-notes");
    const b = await p.evaluate((cid) => bareme(state.store.classes[cid].data, 1).matieres.map((m) => [m.id, m.max]), id);
    const el = await p.evaluate((cid) => state.store.classes[cid].data.eleves.map((e) => e.id), id);
    const m = {}; b.forEach(([mid, max], j) => { m[mid] = {}; el.forEach((e, i) => { m[mid][e] = Math.round(max * (0.4 + ((i * 5 + j * 3) % 11) / 19) * 2) / 2; }); });
    await p.evaluate(([cid, mm]) => { update(cid, (d) => { d.notes.compositions = { 1: { m: mm, date: new Date().toISOString().slice(0, 10) } }; }); }, [id, m]);
    await p.evaluate((h) => { location.hash = h; }, `#/classe/${id}/notes/1`); await p.waitForTimeout(1500);
    await cap("cap-saisie");
    // 5. Fiche des résultats de l'évaluation 1 : bouton d'impression, puis la feuille
    await p.evaluate((h) => { location.hash = h; }, `#/classe/${id}/notes/1/fiche`); await p.waitForSelector("#fiche"); await p.waitForTimeout(1500);
    await p.evaluate(() => scrollTo(0, 0)); await cap("cap-fiche-bouton");
    await p.setViewportSize({ width: 900, height: 1300 }); await p.waitForTimeout(800);
    const box = await p.evaluate(() => { const r = document.querySelector("#fiche").getBoundingClientRect(); return { x: r.x, y: r.y + scrollY, width: r.width, height: Math.min(r.height, 1250) }; });
    await p.screenshot({ path: path.join(ICI, "cap-fiche-feuille.png"), clip: box, fullPage: true });
    await ctx.close();
    console.log("ok", b.length, "matières,", el.length, "élèves");
  } finally {
    efface();
    sql("DELETE FROM reglages WHERE cle IN ('ia.actif', 'ia.anthropic.cle')");
    await nav.close();
  }
})().catch((e) => { console.error(e); process.exit(1); });
