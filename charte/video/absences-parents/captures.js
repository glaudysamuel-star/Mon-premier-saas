// Captures pour la vidéo « Le parent signale une absence » (données fictives, base LOCALE seulement). Il faut les serveurs locaux : node captures.js
// Enseignante dev:6 (KOUAMÉ Christelle), parent dev:7 (KONAN Jeanne), classe CE1 aux noms inventés. À la fin : tout est supprimé.
const path = require("path");
const { chromium } = require("playwright");
const { B, J, sql, session, appel, sansLimite } = require("../../../tests/outils");
const ICI = __dirname, ID = "vidabs01", LP = "lp_0123456789abcdef0123", LUNDI = "2026-12-28";
const nettoyer = () => sql(`DELETE FROM absences_parents; DELETE FROM liens_parents; DELETE FROM classes WHERE user_id IN ('dev:6','dev:7')`);
(async () => {
  sql("DELETE FROM rate"); nettoyer(); const T = await session(6), P = await session(7); sansLimite(); const now = Date.now();
  sql(`UPDATE users SET nom='KOUAMÉ Christelle', name='KOUAMÉ Christelle', whatsapp='+2250708080808', cgu_at=${now}, essai_fin=${now + 14 * J}, profil='enseignant', suspendu=0, secteur='Les Palmiers', type_ecole='public', drena='Divo', iepp='Divo 3', pays='CI' WHERE id='dev:6'`);
  sql(`UPDATE users SET nom='KONAN Jeanne', name='KONAN Jeanne', whatsapp='+2250505050507', cgu_at=${now}, essai_fin=${now + 14 * J}, profil='parent', suspendu=0 WHERE id='dev:7'`);
  const eleves = [["KONAN Aya", "F"], ["KOUADIO Paul", "G"], ["YAO Marie", "F"], ["BAMBA Issa", "G"], ["TRAORÉ Fatou", "F"], ["KOFFI Serge", "G"]].map(([nom, sexe], i) => ({ id: `e${i}`, nom, sexe, ajouteLe: now }));
  await appel(T, `/api/classes/${ID}`, "PUT", { data: { creeLe: now, niveau: "CE1", classe: "CE1 B", annee: "2026-2027", enseignant: "KOUAMÉ Christelle", ecole: "EPP Les Palmiers", eleves }, updatedAt: now });
  sql(`INSERT INTO liens_parents (id, parent_id, classe_id, eleve_id, statut, lien, demande_le, accepte_le) VALUES ('${LP}','dev:7','${ID}','e0','accepte','mere',${now},${now})`);
  const nav = await chromium.launch({ args: ["--lang=fr-FR"], env: { ...process.env, LANG: "fr_FR.UTF-8", LANGUAGE: "fr" } }); // dates au format français (28/12/2026)
  const ouvrir = async (c) => { const ctx = await nav.newContext({ viewport: { width: 360, height: 724 }, deviceScaleFactor: 2, locale: "fr-FR", serviceWorkers: "block" });
    await ctx.addCookies([{ name: c.split("=")[0], value: c.split("=").slice(1).join("="), url: B }]); return ctx.newPage(); };
  const cap = async (p, nom) => { await p.waitForTimeout(800); await p.evaluate(() => { const a = document.getElementById("btnAide"); if (a) a.style.display = "none"; });
    await p.screenshot({ path: path.join(ICI, nom) }); };
  try {
    const q = await ouvrir(P);
    await q.goto(B + "/app/#/enfant/" + LP); await q.waitForSelector("#fAbsence"); await cap(q, "cap-enfant.png");
    await q.fill("[name=date]", LUNDI); await q.selectOption("[name=moment]", "j"); await q.fill("[name=motif]", "Maladie");
    await q.evaluate(() => document.getElementById("carteAbsence").scrollIntoView({ block: "start" })); await q.evaluate(() => window.scrollBy(0, -70)); await cap(q, "cap-formulaire.png");
    await q.click("#fAbsence button[type=submit]"); await q.waitForSelector("[data-annuler]"); await q.waitForTimeout(300); await cap(q, "cap-envoye.png");
    const p = await ouvrir(T); await p.goto(B + "/app/#/"); await p.waitForSelector(`a[href="#/classe/${ID}"]`);
    await p.evaluate((h) => { location.hash = h; }, `#/classe/${ID}/presences/${LUNDI}`); await p.waitForSelector("#prParents [data-sig]"); await cap(p, "cap-appel.png");
    await p.click("[data-sig]"); await p.waitForSelector("#prParents .small"); await p.waitForTimeout(1200); await p.evaluate(() => window.scrollBy(0, 230)); await cap(p, "cap-note.png");
    await q.reload(); await q.waitForSelector("#fAbsence"); await q.waitForTimeout(300); await cap(q, "cap-vu.png");
    console.log("ok captures");
  } finally { await nav.close(); nettoyer(); sql(`UPDATE users SET profil='enseignant' WHERE id='dev:7'`); }
})().catch((e) => { console.error(e); process.exitCode = 1; });
