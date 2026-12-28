// Captures pour la vidéo « Le livret de l'enfant » (données fictives, base LOCALE seulement, compte dev:2).
// Il faut le serveur local (wrangler dev) : node captures.js (depuis ce dossier, dans une copie du dépôt).
const path = require("path");
const { chromium } = require("playwright");
const { B, sql, session, appel } = require("../../../tests/outils");
const O = (n) => path.join(__dirname, n);
(async () => {
  sql("DELETE FROM rate"); const E = await session(2), now = Date.now(), id = "capPresco2";
  sql(`UPDATE users SET nom = 'KOUADIO Marie', whatsapp = '+2250500000002', secteur = 'Divo 2', type_ecole = 'public', cgu_at = ${now}, profil = 'enseignant', pays = 'CI', suspendu = 0, essai_fin = ${now + 10 * 86400000} WHERE id = 'dev:2'`);
  for (const c of (await appel(E, "/api/classes")).j.classes.filter((c) => !c.deleted)) await appel(E, `/api/classes/${c.id}`, "DELETE", { updatedAt: Date.now() });
  const data = { classe: "GS A", niveau: "GS", ecole: "EPP Les Palmiers", iepp: "Divo 3", drena: "Divo", enseignant: "KOUADIO Marie", annee: "2026-2027",
    eleves: [["KONAN Aya", "F"], ["BAMBA Issa", "G"], ["KONE Ali", "G"], ["KOUAMÉ Christelle", "F"], ["KONAN Paul", "G"], ["KONAN Jeanne", "F"]].map(([nom, sexe], i) => ({ id: "e" + i, nom, sexe, ajouteLe: now })),
    presco: { prepas: [{ id: "f1", creeLe: now, date: "2027-01-12", domaine: "graphisme", activite: "Le cercle", theme: "Les fruits", duree: "20 min",
      objectif: "À la fin de l’activité, l’enfant doit être capable de tracer un cercle fermé.", materiel: "Oranges, ardoises, craies, feuilles, crayons de couleur",
      etapes: [{ etape: "Mise en situation", maitre: "Montre une orange et fait chanter une comptine sur les fruits.", enfants: "Chantent, observent et nomment le fruit." },
        { etape: "Activité principale", maitre: "Trace un cercle au tableau, puis guide les enfants pas à pas.", enfants: "Tracent des cercles dans l’air, sur l’ardoise, puis sur la feuille." },
        { etape: "Évaluation", maitre: "Demande de colorier l’intérieur de trois cercles.", enfants: "Tracent et colorient trois cercles fermés." }] }],
      eval: { 1: Object.fromEntries(["e0", "e1", "e2", "e3", "e4", "e5"].map((e, i) => [e, Object.fromEntries(["langage", "prelecture", "graphisme", "premath", "eveil", "motricite", "comptine", "arts", "vivre"].map((k, j) => [k, ((i * 7 + j * 3) % 10) < 7 ? "A" : ((i + j) % 3 ? "EC" : "NA")]))])) },
      appr: { 1: { e0: "Enfant attentive et curieuse. Participe bien en langage. Continuer les efforts en graphisme.", e1: "Bon trimestre. Issa aime les comptines et aide ses camarades.", e2: "Enfant calme, progresse bien. Encourager la prise de parole.", e3: "Très bonne participation. Bravo !" } } } };
  await appel(E, `/api/classes/${id}`, "PUT", { data, updatedAt: now });
  const nav = await chromium.launch();
  const ctx = await nav.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, locale: "fr-FR", serviceWorkers: "block" });
  await ctx.addCookies([{ name: E.split("=")[0], value: E.split("=").slice(1).join("="), url: B }]);
  const p = await ctx.newPage();
  await p.goto(`${B}/app/?noel=0`); await p.waitForSelector(`a[href="#/classe/${id}"]`, { timeout: 60000 });
  await p.addStyleTag({ content: "#btnAide{display:none!important}" });
  const aller = async (h, sel, nom, scroll) => { await p.evaluate((h) => { location.hash = h; }, h); await p.waitForSelector(sel); await p.waitForTimeout(900);
    if (scroll) await p.$eval(scroll, (x) => window.scrollTo(0, x.getBoundingClientRect().top + scrollY - 90)); await p.waitForTimeout(300); await p.screenshot({ path: O(nom) }); };
  await aller(`#/classe/${id}`, "#cartePrepas", "cap-classe.png", "#cartePrepas");
  await aller(`#/classe/${id}/prepa/f1`, "#prDom", "cap-prepa.png");
  await aller(`#/classe/${id}/presco-eval/1`, ".pr-liste", "cap-eval.png");
  await aller(`#/classe/${id}/livret/1`, "[data-appr]", "cap-livret-saisie.png");
  await p.setViewportSize({ width: 800, height: 1200 });
  for (const [h, nom] of [[`#/classe/${id}/prepa/f1/fiche`, "cap-fiche-a4.png"], [`#/classe/${id}/livret/1/fiche`, "cap-livret-a4.png"]]) {
    await p.evaluate((h) => { location.hash = h; }, h); await p.waitForSelector("#fiche .fiche-page"); await p.waitForTimeout(900);
    await (await p.$("#fiche .fiche-page")).screenshot({ path: O(nom) });
  }
  await appel(E, `/api/classes/${id}`, "DELETE", { updatedAt: Date.now() }); await nav.close(); console.log("ok captures");
})().catch((e) => { console.error(e.message.slice(0, 300)); process.exit(1); });
