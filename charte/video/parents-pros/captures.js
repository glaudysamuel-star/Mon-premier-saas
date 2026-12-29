// Captures pour la vidéo « Espace parents compris dans l'abonnement » (données fictives, base LOCALE seulement).
// Il faut les serveurs locaux (voir tests/lancer.sh) : node captures.js
// Comptes : dev:3 = enseignante de la classe de l'enfant (CE1), dev:4 = enseignant abonné qui suit son propre enfant.
// À la fin : classes, codes et liens supprimés.
const path = require("path");
const { chromium } = require("playwright");
const { B, J, sql, session, appel, sansLimite } = require("../../../tests/outils");
const ICI = __dirname;
const annee = (() => { const d = new Date(), y = d.getUTCMonth() >= 7 ? d.getUTCFullYear() : d.getUTCFullYear() - 1; return `${y}-${y + 1}`; })();
const ym = new Date().toISOString().slice(0, 7);
const CL = "vidparpro0001", CL2 = "vidparpro0002";
const NOMS = ["KOFFI", "BAMBA", "KOUASSI", "TRAORÉ", "N'GUESSAN", "OUATTARA", "DIABATÉ"], PF = ["Awa", "Mariam", "Fatou", "Aïcha", "Grâce"], PG = ["Paul", "Issa", "Ali", "Moussa", "Jean"];

(async () => {
  const now = Date.now();
  sql("DELETE FROM rate");
  sql(`DELETE FROM liens_parents WHERE parent_id IN ('dev:3','dev:4'); DELETE FROM codes_parents WHERE enseignant_id = 'dev:3'; DELETE FROM classes WHERE user_id IN ('dev:3','dev:4')`);
  const T = await session(3), P = await session(4);
  sansLimite();
  sql(`UPDATE users SET name = 'KOUAMÉ Awa', nom = 'KOUAMÉ Awa', whatsapp = '+2250700000003', cgu_at = ${now}, profil = 'enseignant', suspendu = 0, pays = 'CI', drena = 'Divo', iepp = 'Divo 3', secteur = 'Boudoukou', type_ecole = 'public', essai_fin = ${now + 10 * J}, abonne_jusqua = NULL WHERE id = 'dev:3'`);
  sql(`UPDATE users SET name = 'YAO Jean', nom = 'YAO Jean', whatsapp = '+2250700000004', cgu_at = ${now}, profil = 'enseignant', suspendu = 0, pays = 'CI', drena = 'Divo', iepp = 'Divo 3', secteur = 'Boudoukou', type_ecole = 'public', essai_fin = ${now - J}, abonne_jusqua = ${now + 200 * J}, parent_jusqua = NULL WHERE id = 'dev:4'`);

  // Classe de l'enfant (CE1, 28 élèves), évaluation 1 notée et publiée, deux absences ce mois-ci
  const eleves = Array.from({ length: 28 }, (_, i) => { const f = i % 2 === 1; return { id: `e${i}`, nom: `${NOMS[i % 7]} ${(f ? PF : PG)[Math.floor(i / 7) % 5]}`, sexe: f ? "F" : "G", ajouteLe: now }; });
  eleves[0] = { id: "e0", nom: "YAO Grâce", sexe: "F", ajouteLe: now };
  const data = { creeLe: now, niveau: "CE1", classe: "CE1 A", annee, enseignant: "KOUAMÉ Awa", ecole: "EPP Divo 2", eleves, tests: {},
    notes: { compositions: { 1: { date: `${ym}-10`, absents: [], m: {} } } },
    presences: { mois: { [ym]: { jours: {}, abs: { e0: { "4": "j", "11": "m" } }, motifs: { e0: "Malade" } } } } };
  const { bareme } = await import("../../../src/synthese.js");
  const bm = bareme(data, 1);
  data.notes.compositions[1].m = Object.fromEntries(bm.matieres.map((x, k) => [x.id, Object.fromEntries(eleves.map((e, i) => [e.id, Math.round(x.max * (i === 0 ? 0.82 - k * 0.03 : 0.35 + ((i * 37 + k * 11) % 55) / 100) * 2) / 2]))]));
  let r = await appel(T, `/api/classes/${CL}`, "PUT", { updatedAt: now, data });
  if (r.s >= 300) throw new Error("classe : " + r.t);
  await appel(T, `/api/parents/classe/${CL}/publier`, "POST", { k: 1, publie: true });
  const codes = (await appel(T, `/api/parents/classe/${CL}/codes`, "POST")).j.codes;
  // Classe de l'enseignant abonné (pour que son accueil ressemble à un vrai compte)
  await appel(P, `/api/classes/${CL2}`, "PUT", { updatedAt: now, data: { creeLe: now, niveau: "CM2", classe: "CM2 B", annee, enseignant: "YAO Jean", ecole: "EPP Divo 5",
    eleves: eleves.slice(1, 25).map((e, i) => ({ ...e, id: "f" + i })), tests: {} } });

  const nav = await chromium.launch({ args: ["--lang=fr-FR"], env: { ...process.env, LANG: "fr_FR.UTF-8", LANGUAGE: "fr" } });
  try {
    const ctx = await nav.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, locale: "fr-FR", serviceWorkers: "block" });
    await ctx.addCookies([{ name: P.split("=")[0], value: P.split("=").slice(1).join("="), url: B }]);
    const p = await ctx.newPage(); p.on("pageerror", (e) => console.error("JS :", e.message));
    const cap = async (nom) => { await p.addStyleTag({ content: "#btnAide,.toast,#toast{display:none!important}" }); await p.evaluate(() => document.querySelectorAll(".sheet-bg").forEach((x) => x.remove())); await p.waitForTimeout(400); await p.screenshot({ path: path.join(ICI, nom + ".png") }); };
    const haut = async (sel, y) => { await p.evaluate(([s, y]) => { const e = document.querySelector(s); window.scrollTo(0, e.getBoundingClientRect().top + scrollY - y); }, [sel, y]); await p.waitForTimeout(500); };

    // 1. Le menu du compte, avec « Mes enfants »
    await p.goto(B + "/app/?noel=0#/"); await p.waitForSelector(`a[href="#/classe/${CL2}"]`); await p.waitForTimeout(1200);
    await p.click("#userBtn"); await p.waitForSelector("#menuEnfants:not([hidden])"); await cap("cap-menu");
    // 2. « Ajouter un enfant » : code tapé, « Père » choisi
    await p.click("#menuEnfants"); await p.waitForSelector("#enfants .btn-accent"); await p.waitForTimeout(800);
    await p.click(`a[href="#/enfants/ajouter"]`); await p.waitForSelector("#fEnfant");
    await p.fill("[name=code]", codes.e0); await p.click('[data-lien="pere"]'); await cap("cap-ajouter");
    await p.click("#fEnfant button.btn-accent"); await p.waitForTimeout(1500);
    // L'enseignante de la classe accepte
    const vue = await appel(T, `/api/parents/classe/${CL}`);
    if (!vue.j.liens?.length) throw new Error("demande non reçue : " + JSON.stringify(vue.j).slice(0, 300) + " " + (await p.textContent("main, #view, body")).slice(0, 300));
    for (const l of vue.j.liens) { const a = await appel(T, `/api/parents/liens/${l.id}/accepter`, "POST"); if (a.s !== 200) throw new Error("accepter : " + a.t); }
    // 3. « Mes enfants » : compris dans l'abonnement
    await p.goto(B + "/app/?noel=0#/"); await p.waitForSelector(`a[href="#/classe/${CL2}"]`); await p.waitForTimeout(800); await p.click("#userBtn"); await p.click("#menuEnfants");
    try { await p.waitForSelector(`#enfants a[href^="#/enfant/"]`, { timeout: 8000 }); } catch (e) { await p.screenshot({ path: path.join(ICI, "erreur.png") }); throw new Error("enfants : " + (await p.textContent("#enfants"))); } await p.waitForTimeout(800); await cap("cap-enfants");
    await p.waitForSelector("#inviterMaitre:not([hidden])"); await haut("#enfants .btn-accent", 70); await cap("cap-inviter"); await p.evaluate(() => scrollTo(0, 0));
    // 4. L'enfant : présences et notes
    await p.click(`#enfants a[href^="#/enfant/"]`); await p.waitForSelector("#enfant h1"); await p.waitForTimeout(1200); await cap("cap-enfant");
    await haut("#enfant h2:nth-of-type(1)", 120);
    const notes = await p.$$eval("#enfant h2", (hs) => hs.findIndex((h) => /Notes|Évaluation|valuation/.test(h.textContent)));
    if (notes >= 0) { await p.evaluate((i) => { const h = document.querySelectorAll("#enfant h2")[i]; window.scrollTo(0, h.getBoundingClientRect().top + scrollY - 90); }, notes); await p.waitForTimeout(500); }
    await cap("cap-notes");
    const pres = await p.$$eval("#enfant h2", (hs) => hs.findIndex((h) => /Présences/.test(h.textContent)));
    if (pres >= 0) { await p.evaluate((i) => { const h = document.querySelectorAll("#enfant h2")[i]; window.scrollTo(0, h.getBoundingClientRect().top + scrollY - 90); }, pres); await p.waitForTimeout(500); await cap("cap-presences"); }
    // 5. Signaler une absence
    if (await p.$("#carteAbsence")) { await haut("#carteAbsence", 70); await cap("cap-absence"); }
    await ctx.close();
    console.log("ok");
  } finally {
    sql(`DELETE FROM liens_parents WHERE parent_id IN ('dev:3','dev:4'); DELETE FROM codes_parents WHERE enseignant_id = 'dev:3'; DELETE FROM classes WHERE id IN ('${CL}','${CL2}')`);
    await nav.close();
  }
})().catch((e) => { console.error(e); process.exit(1); });
