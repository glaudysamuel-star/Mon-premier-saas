// Captures pour le tutoriel « Votre fiche de lecture CI-CP » (Sénégal). Données fictives, base LOCALE seulement.
// Il faut les serveurs locaux (voir AGENTS.md) : node captures.js
// Compte : dev:7 (enseignante fictive du Sénégal), classe fictive « CI A » avec des élèves fictifs. L'aide par l'IA répond par
// l'imitation locale (tests/mock-saspay.js) : aucun coût. Aucun prix à l'écran. Classe et compte retirés à la fin.
const path = require("path");
const { chromium } = require("playwright");
const { B, sql, session, appel, sansLimite } = require("../../../tests/outils");
const ICI = __dirname, CL = "vidlsnci1";
const CLE = "sk-ant-api03-imitation-locale-" + "A".repeat(24) + "WXYZ";

(async () => {
  const menage = () => { sql(`DELETE FROM sessions WHERE user_id = 'dev:7'`); sql(`DELETE FROM classes WHERE user_id = 'dev:7' OR id = '${CL}'`); sql(`DELETE FROM users WHERE id = 'dev:7'`); sql(`DELETE FROM ia_generations WHERE user_id = 'dev:7'`); sql(`DELETE FROM rate WHERE k LIKE '%dev:7%'`); };
  menage();
  const A = await session(1), T = await session(7);
  sansLimite();
  await appel(A, "/api/admin/ia", "POST", { cle: CLE, actif: true });
  const nav = await chromium.launch();
  try {
    const r0 = await appel(T, "/api/me/inscription", "POST", { pays: "SN", nom: "SARR Aminata", whatsapp: "771112233", iepp: "IEF Exemple", cgu: true, profil: "enseignant", typeEcole: "public" });
    if (r0.s >= 300) throw new Error("inscription : " + r0.t);
    const prenoms = ["Awa", "Moussa", "Fatou", "Ibrahima", "Mariama", "Cheikh", "Khady", "Ousmane", "Aïssatou", "Mamadou", "Ndèye", "Abdou"];
    const eleves = Array.from({ length: 36 }, (_, i) => ({ id: "e" + i, nom: `ÉLÈVE ${prenoms[i % 12]} ${i + 1}`, sexe: i % 2 ? "F" : "G", ajouteLe: Date.now() }));
    const r = await appel(T, `/api/classes/${CL}`, "PUT", { data: { creeLe: Date.now(), annee: "2026-2027", enseignant: "SARR Aminata", ecole: "École Exemple fictive", iepp: "IEF Exemple",
      eleves, tests: {}, niveau: "CP1", classe: "CI A", lecons: [] }, updatedAt: Date.now() });
    if (r.s >= 300) throw new Error("classe : " + r.t);

    const ctx = await nav.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, locale: "fr-FR" });
    await ctx.addCookies([{ name: T.split("=")[0], value: T.split("=").slice(1).join("="), url: B }]);
    const p = await ctx.newPage(); p.on("pageerror", (e) => console.error("JS :", e.message));
    await p.addInitScript(() => { window.print = () => {}; }); p.on("dialog", (d) => d.accept());
    const propre = () => p.evaluate(() => { document.querySelectorAll("#modeTest, .testbar, .sheet-bg").forEach((x) => x.remove()); const b = document.querySelector("#btnAide"); if (b) b.style.visibility = "hidden"; });
    const cap = async (nom) => { await p.waitForTimeout(1000); await propre(); await p.screenshot({ path: path.join(ICI, nom + ".png") }); };
    const haut = async (sel, y) => { await p.evaluate(([s, y]) => { const e = document.querySelector(s); window.scrollTo(0, e.getBoundingClientRect().top + scrollY - y); }, [sel, y]); await p.waitForTimeout(500); };
    const aller = async (h, sel) => { await p.goto(B + "/app/?noel=0#" + h); await p.waitForSelector(sel); await p.waitForTimeout(1200); };

    await aller("/", `a[href="#/classe/${CL}"]`);
    // 1. La carte dans la classe
    await aller(`/classe/${CL}`, "#carteLectureSn"); await haut("#carteLectureSn", 260); await cap("cap-carte");
    // 2. La liste, « Nouvelle fiche de lecture »
    await aller(`/classe/${CL}/lecture`, "#lsNouvelle"); await cap("cap-liste");
    // 3. Le son, la phrase-clé, le mot-clé
    await p.click("#lsNouvelle"); await p.waitForSelector("[data-k=son]");
    await p.fill("[data-k=son]", "t"); await p.fill("[data-k=graphies]", "t T");
    await p.fill("[data-k=phraseCle]", "Tata prépare la tomate."); await p.fill("[data-k=motCle]", "tomate");
    await p.fill("[data-k=motDecoupe]", "to-ma-te"); await p.fill("[data-k=question]", "Que fait Tata avec la tomate ?");
    await p.waitForTimeout(600); await haut("[data-k=son]", 150); await cap("cap-saisie");
    // 4. L'aide par l'IA : mots, phrases, dictées
    await p.click("#lsIA"); await p.waitForFunction(() => (document.querySelector("[data-l=mots]") || {}).value, null, { timeout: 15000 });
    // (l'imitation locale renvoie aussi un mot trop long, pour les tests : on garde des mots lisibles pour la vidéo)
    await p.fill("[data-l=mots]", "to-ma-te\nta-ta\npa-té\nti-ti\nté-lé"); await p.waitForTimeout(800);
    await p.evaluate(() => document.querySelectorAll(".toast").forEach((x) => x.remove()));
    await haut("#lsIA", 120); await cap("cap-ia");
    // 5. La fiche, lisible : une fiche de lecture fictive en base (locale), débloquée comme après un achat ; vue en largeur A4
    sql(`UPDATE users SET lecture_credits = 1, lecture_credits_jusqua = ${Date.now() + 30 * 864e5} WHERE id = 'dev:7'`);
    await p.click("text=Voir et imprimer la fiche"); await p.waitForSelector(".ls-fiche"); await p.waitForTimeout(1500);
    await p.reload(); await p.waitForSelector(".ls-fiche"); await p.waitForTimeout(2500); // (le téléphone reçoit la fiche de lecture achetée)
    await p.click("#print"); await p.waitForFunction(() => !document.body.classList.contains("print-locked"), null, { timeout: 15000 }); await p.waitForTimeout(1000);
    await p.setViewportSize({ width: 800, height: 1100 }); await p.waitForTimeout(800); await propre();
    const f = await p.$(".ls-fiche"), bx = await f.boundingBox();
    await p.screenshot({ path: path.join(ICI, "cap-fiche.png"), clip: { x: bx.x, y: bx.y, width: bx.width, height: Math.round(bx.width * 0.95) } });
    const fl = await (await p.$(".ls-fl")).boundingBox();
    await p.screenshot({ path: path.join(ICI, "cap-syllabes.png"), clip: { x: bx.x, y: fl.y - 330, width: bx.width, height: Math.round(bx.width * 0.95) }, fullPage: true });
    await ctx.close();
    console.log("ok");
  } finally {
    menage(); await nav.close();
  }
})().catch((e) => { console.error(e); process.exit(1); });
