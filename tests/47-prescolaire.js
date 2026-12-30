// Préscolaire (proposition du 28/12/2026) : fiches de préparation, évaluation par domaine (A / EC / NA) et livret de l'enfant.
// Compte dev:2, classe fictive de grande section (supprimée à la fin).
const { chromium } = require("playwright");
const { B, sql, suite, session, appel, page, sleep } = require("./outils");
const { ok, section, fin } = suite("47-prescolaire");

(async () => {
  sql("DELETE FROM rate");
  const E = await session(2), now = Date.now(), id = "prescoTest" + now.toString(36);
  sql(`UPDATE users SET nom = 'KOUADIO Marie', whatsapp = '+2250500000002', secteur = 'Divo 2', type_ecole = 'public', cgu_at = ${now}, profil = 'enseignant', pays = 'CI', suspendu = 0, essai_fin = ${now + 10 * 86400000} WHERE id = 'dev:2'`);
  const data = { classe: "GS A", niveau: "GS", ecole: "EPP Les Palmiers", iepp: "Divo 3", drena: "Divo", enseignant: "KOUADIO Marie", annee: "2026-2027",
    eleves: [["KONAN Aya", "F"], ["BAMBA Issa", "G"], ["KONE Ali", "G"]].map(([nom, sexe], i) => ({ id: "pe" + i, nom, sexe, ajouteLe: now })) };
  await appel(E, `/api/classes/${id}`, "PUT", { data, updatedAt: now });
  const nav = await chromium.launch();
  try {
    const p = await page(nav, "telephone", E);
    section("Ma classe");
    await p.goto(`${B}/app/`); await p.waitForSelector(`a[href="#/classe/${id}"]`, { timeout: 60000 });
    await p.evaluate((id) => { location.hash = `#/classe/${id}`; }, id); await p.waitForSelector("#cartePrepas");
    ok(await p.isVisible("#cartePrEval") && await p.isVisible("#notePresco") && !(await p.$(`a[href="#/classe/${id}/notes"]`)), "classe de grande section : cartes « Fiches de préparation » et « Évaluation et livrets », pas de notes");

    section("Fiche de préparation");
    await p.click("#cartePrepas"); await p.waitForSelector("#newPrepa"); await p.click("#newPrepa"); await p.waitForSelector("#prDisc");
    await p.selectOption("#prDisc", "aec"); await p.waitForSelector("#prLecon option[value='2']", { state: "attached" });
    ok(await p.isVisible("#prLecon") && /MODELAGE/.test(await p.textContent("#prLecon")) && await p.inputValue('[data-k="duree"]') === "20 min",
      "programme officiel de la grande section : leçons d'AEC proposées, durée du guide");
    const iMod = await p.$$eval("#prLecon option", (o) => o.find((x) => x.textContent === "MODELAGE").value);
    await p.selectOption("#prLecon", iMod); await sleep(200);
    ok(await p.inputValue('[data-k="theme"]') === "REALISATION DE TRAVAUX D’ARTS PLASTIQUES" && await p.inputValue('[data-k="lecon"]') === "MODELAGE"
      && (await p.$$(".pr-hab")).length === 3 && /Ferké1/.test(await p.inputValue('[data-k="situation"]')), "leçon choisie : thème, leçon, 3 habiletés et situation du programme");
    await p.selectOption("#prSeanceNum", "Séance 1/3"); await p.fill("#prSeanceTitre", "Production de divers matériaux en volume");
    await p.fill('[data-k="materiel"]', "la pâte d’argile, une brindille de balai");
    ok((await p.$$(".pr-etape")).length === 3, "trois étapes proposées (présentation, développement, évaluation)");
    await p.click("#prAjout"); await p.fill('.pr-etape[data-i="1"] [data-e="enfants"]', "Ils réalisent des boules à trous.");
    ok((await p.$$(".pr-etape")).length === 4, "ajouter une étape");
    await sleep(300); await p.click('a[href$="/fiche"]'); await p.waitForSelector("#fiche .pr-titre");
    const t = await p.textContent("#fiche");
    ok(/FICHE DE PRÉPARATION/.test(t) && /Discipline : AEC/.test(t) && /Leçon : MODELAGE/.test(t) && /Séance 1\/3 : Production de divers matériaux/.test(t)
      && /Produire/.test(t) && /des volumes avec divers matériaux/.test(t) && /Stratégies pédagogiques/.test(t) && /Travail collectif/.test(t)
      && /boules à trous/.test(t) && /Grande section/.test(t) && /EPP Les Palmiers/.test(t), "fiche imprimée au modèle officiel : discipline, leçon, séance, habiletés, situation, 4 colonnes");
    ok(await p.isVisible("#print") && !(await p.$(".filigrane")), "pendant l'essai : impression possible");

    section("Évaluation et livret");
    await p.evaluate((id) => { location.hash = `#/classe/${id}/presco-eval/1`; }, id); await p.waitForSelector(".pr-liste");
    const noms = await p.$$eval(".pr-liste li b", (b) => b.map((x) => x.textContent));
    ok(JSON.stringify(noms) === JSON.stringify(["BAMBA Issa", "KONAN Aya", "KONE Ali"]), "enfants par ordre alphabétique");
    await p.click('li[data-e="pe0"] [data-v="A"]'); await p.click('li[data-e="pe1"] [data-v="EC"]');
    ok(await p.$eval('li[data-e="pe0"] [data-v="A"]', (b) => b.classList.contains("on")) && /2\/3/.test(await p.textContent('[data-comp="fr1"]')) && /communication orale/.test(await p.textContent(".card h2 + p")),
      "Français · Communication orale (compétence officielle) : A / EC choisis ; compteur 2/3");
    await p.click('li[data-e="pe1"] [data-v="EC"]');
    ok(!(await p.$eval('li[data-e="pe1"] [data-v="EC"]', (b) => b.classList.contains("on"))), "toucher encore : efface");
    ok(await p.$$eval("[data-disc]", (b) => b.map((x) => x.textContent).join(",")) === "AEC,AEM,EDHC,EPS,Français,Mathématiques", "six disciplines du programme");
    await p.click('[data-disc="math"]'); await p.waitForSelector('[data-comp="math1"][aria-selected="true"]');
    ok((await p.$$("[data-comp]")).length === 3, "mathématiques : trois compétences");
    await p.click('[data-comp="math2"]'); await p.waitForSelector('[data-comp="math2"][aria-selected="true"]'); await p.click('li[data-e="pe0"] [data-v="NA"]');
    await p.click('[data-disc="aem"]'); await p.waitForSelector('[data-comp="aem1"][aria-selected="true"]');
    ok((await p.$$("[data-comp]")).length === 7, "AEM de la grande section : sept compétences (objets techniques compris)");
    await p.click("#allerLivret"); await p.waitForSelector('[data-appr="pe0"]');
    await p.fill('[data-appr="pe0"]', "Enfant attentif."); await sleep(300);
    await p.click("#livretFiche"); await p.waitForSelector("#fiche .fiche-page");
    const pages = await p.$$eval("#fiche .fiche-page", (x) => x.map((y) => y.textContent));
    const aya = pages.find((x) => /KONAN Aya/.test(x)) || "";
    ok(pages.length === 3 && /LIVRET DE L’ENFANT · 1ER TRIMESTRE/.test(aya) && /Enfant attentif/.test(aya) && (aya.match(/✓/g) || []).length === 2 && /Les parents/.test(aya)
      && /Disciplines/.test(aya) && /Compétences/.test(aya) && /Communication orale/.test(aya) && /Nombres, dénombrement et grandeurs/.test(aya) && /Objets techniques simples/i.test(aya),
      "livrets : une page par enfant, compétences par discipline, cases cochées (communication orale acquise, nombres non acquis), appréciation, signatures");
    const tient = await p.$$eval("#fiche .fiche-page", (x) => x.every((y) => y.scrollHeight <= y.offsetWidth * 297 / 210));
    ok(tient, "chaque livret tient sur une page A4");
    ok(p.erreurs.length === 0, "aucune erreur dans la page" + (p.erreurs.length ? " : " + p.erreurs.join(" | ") : ""));
    await p.evaluate(() => sync()).catch(() => {}); await sleep(1500);
    const srv = (await appel(E, "/api/classes")).j.classes.find((c) => c.id === id);
    ok(srv && srv.data.presco && srv.data.presco.prepas.length === 1 && srv.data.presco.eval[1].pe0.fr1 === "A" && srv.data.presco.eval[1].pe0.math2 === "NA", "enregistré sur le serveur");
  } finally {
    await nav.close();
    await appel(E, `/api/classes/${id}`, "DELETE", { updatedAt: Date.now() });
  }
  fin();
})().catch((e) => { console.error(e); process.exit(1); });
