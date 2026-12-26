// Captures pour la vidéo « Partagez le suivi avec les parents » (données fictives, base LOCALE seulement). Il faut les serveurs locaux : node captures.js
// Enseignante dev:6 (KOUAMÉ Christelle), parent dev:7 (KONAN Jeanne), classe CE1 de 8 élèves aux noms inventés. À la fin : tout est supprimé.
const path = require("path");
const { chromium } = require("playwright");
const { B, J, sql, session, appel, sansLimite } = require("../../../tests/outils");
const ICI = __dirname, ID = "vidparents01";
const NOMS = [["KONAN Aya", "F"], ["KOUADIO Paul", "G"], ["YAO Marie", "F"], ["BAMBA Issa", "G"], ["TRAORÉ Fatou", "F"], ["KOFFI Serge", "G"], ["ASSI Grâce", "F"], ["OUATTARA Moussa", "G"]];
const nettoyer = () => { sql("DELETE FROM liens_parents; DELETE FROM codes_parents; DELETE FROM parents_publication; DELETE FROM parents_reglages");
  sql(`DELETE FROM classes WHERE user_id IN ('dev:6','dev:7')`); };
(async () => {
  sql("DELETE FROM rate"); nettoyer();
  const T = await session(6), P = await session(7); sansLimite();
  const now = Date.now();
  sql(`UPDATE users SET nom = 'KOUAMÉ Christelle', name = 'KOUAMÉ Christelle', whatsapp = '+2250708080808', cgu_at = ${now}, essai_fin = ${now + 14 * J}, profil = 'enseignant', suspendu = 0, drena = 'Divo', iepp = 'Divo 3', secteur = 'Les Palmiers', type_ecole = 'public', pays = 'CI', nom_fiches = NULL WHERE id = 'dev:6'`);
  sql(`UPDATE users SET nom = 'KONAN Jeanne', name = 'KONAN Jeanne', whatsapp = '+2250505050507', cgu_at = ${now}, essai_fin = ${now + 14 * J}, profil = 'parent', parent_jusqua = NULL, suspendu = 0 WHERE id = 'dev:7'`);
  const eleves = NOMS.map(([nom, sexe], i) => ({ id: `e${i}`, nom, sexe, ajouteLe: now }));
  const d = { creeLe: now, niveau: "CE1", classe: "CE1 B", annee: "2026-2027", enseignant: "KOUAMÉ Christelle", ecole: "EPP Les Palmiers", drena: "Divo", iepp: "Divo 3", eleves,
    notes: { compositions: { 1: { date: "2026-12-10", absents: [], m: {} } } },
    presences: { mois: { "2026-12": { jours: {}, abs: { e0: { "8": "m" } }, motifs: { e0: "Rendez-vous chez le médecin" } } } } };
  const { bareme } = await import("../../../src/synthese.js");
  const bm = bareme(d, 1), f = [0.85, 0.6, 0.75, 0.5, 0.7, 0.55, 0.8, 0.45];
  d.notes.compositions[1].m = Object.fromEntries(bm.matieres.map((x) => [x.id, Object.fromEntries(eleves.map((e, i) => [e.id, Math.round(x.max * f[i])]))]));
  const r = await appel(T, `/api/classes/${ID}`, "PUT", { data: d, updatedAt: now }); if (r.s >= 300) throw new Error(r.t);
  await appel(T, `/api/parents/classe/${ID}/codes`, "POST");
  sql(`UPDATE codes_parents SET code = 'PA-7K2M9QXT' WHERE classe_id = '${ID}' AND eleve_id = 'e0'`); // même code partout dans la vidéo
  const codes = { e0: "PA-7K2M9QXT" };
  const nav = await chromium.launch();
  const ouvrir = async (cookie) => { const ctx = await nav.newContext({ viewport: { width: 360, height: 724 }, deviceScaleFactor: 2, locale: "fr-FR", serviceWorkers: "block" });
    await ctx.addCookies([{ name: cookie.split("=")[0], value: cookie.split("=").slice(1).join("="), url: B }]); const p = await ctx.newPage();
    await p.addStyleTag({ content: "" }).catch(() => {}); return p; };
  // Aucune adresse de site dans les vidéos : l'adresse locale est remplacée par « le lien de Fichéo »
  const cap = async (p, nom, opts = {}) => { await p.waitForTimeout(900); await p.evaluate(() => { const a = document.getElementById("btnAide"); if (a) a.style.display = "none";
      document.querySelectorAll(".code-parent").forEach((x) => { for (const n of x.childNodes) if (n.nodeType === 3) n.textContent = n.textContent.replace(/https?:\/\/\S+/, "le lien de Fichéo"); }); });
    await p.screenshot({ path: path.join(ICI, nom), ...opts }); };
  try {
    // 1. La classe : carte « Parents d'élèves »
    let p = await ouvrir(T);
    await p.goto(B + "/app/#/"); await p.waitForSelector(`a[href="#/classe/${ID}"]`); await p.click(`a[href="#/classe/${ID}"]`); await p.waitForSelector("#carteParents");
    await p.evaluate(() => document.getElementById("carteParents").scrollIntoView({ block: "center" })); await cap(p, "cap-classe.png");
    // 2. Les codes
    await p.click("#carteParents"); await p.waitForSelector("#parentsClasse section"); await cap(p, "cap-parents-vide.png");
    await p.click('a[href$="/parents/codes"]'); await p.waitForSelector(".code-parent"); await cap(p, "cap-codes.png");
    // 3. Le parent tape le code
    const q = await ouvrir(P);
    await q.goto(B + "/app/#/enfants/ajouter"); await q.waitForSelector("#fEnfant");
    await q.fill("[name=code]", codes.e0); await q.click('[data-lien="mere"]'); await cap(q, "cap-ajouter.png");
    await q.click("#fEnfant button.btn-accent"); await q.waitForSelector("#enfants .class-card"); await cap(q, "cap-attente.png");
    // 4. L'enseignante accepte, publie
    await p.goto(B + `/app/#/classe/${ID}/parents`); await p.waitForSelector("#parentsClasse section"); await p.reload(); await p.waitForSelector("[data-acc]"); await cap(p, "cap-demande.png");
    await p.click("[data-acc]"); await p.waitForSelector("[data-pub]"); await p.waitForTimeout(800);
    await p.check('[data-pub="1"]'); await p.waitForTimeout(800); await p.evaluate(() => document.querySelector("[data-pub]").closest("section").scrollIntoView({ block: "center" })); await cap(p, "cap-publier.png");
    // 5. Ce que voit le parent
    await q.goto(B + "/app/#/"); await q.reload(); await q.waitForSelector('#enfants a.class-card'); await cap(q, "cap-enfants.png");
    await q.click("#enfants a.class-card"); await q.waitForSelector("#enfant h1"); await cap(q, "cap-enfant.png");
    await q.evaluate(() => window.scrollTo(0, 420)); await cap(q, "cap-enfant-notes.png");
    console.log("ok captures");
  } finally { await nav.close(); nettoyer(); sql(`UPDATE users SET profil = 'enseignant', parent_jusqua = NULL WHERE id = 'dev:7'`); }
})().catch((e) => { console.error(e); process.exitCode = 1; });
