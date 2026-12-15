// Tableau récapitulatif : colonnes par cours (CP, CE, CM), âge au jour de l'inscription, scolarité (RED, Sco-Clas, Sco-Total),
// totaux par colonne, tableau alphabétique, tableau des âges et des effectifs, chants et récitations, fiche A4 sur 2 pages,
// impression comptée, accès expiré. Compte dev:2. Ne dépend d'aucun autre test.
const { chromium } = require("playwright");
const { B, J, sleep, sql, suite, session, appel, remiseAZero, page, largeur, texteImprime, policesImprimees } = require("./outils");
const { ok, section, fin } = suite("21-recap");

(async () => {
  const nav = await chromium.launch();
  try {
    remiseAZero();
    sql("DELETE FROM impressions");
    const S = await session(2);
    for (const c of (await appel(S, "/api/classes")).j.classes.filter((c) => !c.deleted && !(c.data.plans?.length && c.data.reflexions?.length)))
      await appel(S, `/api/classes/${c.id}`, "DELETE", { updatedAt: Date.now() });
    const id = "recapTest" + Date.now().toString(36);
    // CE2, inscription le 15/09/2026 : âges au 15/09/2026
    const el = (i, nom, sexe, naissance, x = {}) => ({ id: "r" + i, nom, sexe, dateNaissance: naissance, inscription: "2026-09-15", ...x });
    const eleves = [
      el(0, "KONAN Paul", "G", "2017-03-02"),                     // 9 ans
      el(1, "YAO Koffi", "G", "2011-11-03", { scoClas: 2 }),      // 14 ans → 13+ ; RED ; Sco-Total 5
      el(2, "BAMBA Issa", "G", "2016-10-01", { matricule: "S243246" }), // 9 ans (anniversaire après l'inscription)
      el(3, "TRAORÉ Awa", "F", "2016-09-15"),                     // 10 ans (anniversaire le jour même)
      el(4, "DIARRA Fanta", "F", "2015-01-20", { scoTotal: 6 }),  // 11 ans, a redoublé avant : Sco-Total 6
      el(5, "KOUADIO Marie", "F", ""),                            // pas de date : âge non compté
      el(6, "ZORO Kader", "", "2017-01-01"),                      // pas de sexe : hors tableau de scolarité
      el(7, "AKA Ange", "F", "2022-01-01"),                       // 4 ans : trop petit pour le CE
    ];
    await appel(S, `/api/classes/${id}`, "PUT", { data: { classe: "CE2 A", niveau: "CE2", ecole: "EPP Les Flamboyants", iepp: "Divo 3", drena: "Divo", annee: "2026-2027", enseignant: "KOUADIO Marie", eleves }, updatedAt: Date.now() });

    section("Calcul");
    const p = await page(nav, "telephone", S);
    p.on("dialog", (dl) => dl.accept());
    await p.goto(`${B}/app/`); await p.waitForSelector(`a[href="#/classe/${id}"]`);
    const r = await p.evaluate((id) => {
      const d = state.store.classes[id].data, c = rcCalcul(d);
      const g = (n) => rcGrille({ niveau: n });
      return { grilles: ["CP1", "CE1", "CM2"].map((n) => `${g(n).ages.join(",")}|${g(n).tots.join(",")}`), G: c.G, F: c.F,
        ages: c.G.l.concat(c.F.l).map((x) => `${x.e.nom}:${x.ageCol}`), sansSexe: c.sansSexe.length, sansDate: c.sansDate.length, hors: c.agesHors.length,
        defaut: rcAge({ dateNaissance: "2016-06-01", ajouteLe: new Date(2026, 8, 20).getTime() }) };
    }, id);
    ok(r.grilles.join(" / ") === "4,5,6,7,8,9,10,10+|1,2,3,4 / 6,7,8,9,10,11,12,13,13+|3,4,5,6 / 8,9,10,11,12,13,14,14+|5,6,7,8,9,10",
      "colonnes : CP âges 4 à 10+, Sco-Total 1 à 4 ; CE 6 à 13+, 3 à 6 ; CM 8 à 14+, 5 à 10");
    ok(r.ages.join(" ") === "BAMBA Issa:9 KONAN Paul:9 YAO Koffi:13+ AKA Ange:null DIARRA Fanta:11 KOUADIO Marie:null TRAORÉ Awa:10",
      "âge au jour de l'inscription (anniversaire le jour même compté), plus de 13 ans en « 13+ » : " + r.ages.join(" "));
    ok(r.defaut === 10, "sans date d'inscription : âge au jour où l'élève a été ajouté");
    ok(r.G.ages.join() === "0,0,0,2,0,0,0,0,1" && r.F.ages.join() === "0,0,0,0,1,1,0,0,0" && r.G.clas.join() === "2,1,0" && r.G.tots.join() === "0,2,1,0" && r.F.tots.join() === "0,3,0,1" && r.G.red === 1 && r.F.red === 0,
      "totaux par colonne : âges, scolarité en classe, scolarité totale, redoublants");
    ok(r.sansSexe === 1 && r.sansDate === 1 && r.hors === 1, "signalés : élève sans sexe, sans date de naissance, âge trop petit");

    section("Au téléphone");
    await p.click(`a[href="#/classe/${id}"]`); await p.waitForSelector("#niveau");
    ok(await p.isVisible(`a[href="#/classe/${id}/recap"]`), "Ma classe : carte « Tableau récapitulatif »");
    await p.click(".pupil:nth-child(1) .details"); await p.waitForSelector("#detIns");
    ok(await p.inputValue("#detIns") === "2026-09-15" && await p.isVisible("#detMat"), "détails d'un élève : date d'inscription, matricule facultatif à tous les niveaux");
    await p.click("#detOk"); await sleep(200);
    await p.click(`a[href="#/classe/${id}/recap"]`); await p.waitForSelector(".rc-texte");
    const alertes = await p.textContent("#view");
    ok(/pas de sexe indiqué.*ZORO Kader/.test(alertes) && /pas de date de naissance.*KOUADIO Marie/.test(alertes) && /Âge trop petit.*AKA Ange/.test(alertes), "écran : élèves à compléter signalés, avec leur nom");
    ok(/7\s*élèves\s*1\s*RED\s*6\s*NON RED/.test(await p.textContent(".stats")), "écran : effectif, RED et NON RED");
    await p.fill(".rc-texte[data-k=chants]", "L'Abidjanaise");
    await p.fill(".rc-texte[data-k=recitations]", "Le petit écolier");
    ok(await largeur(p) <= 360, "rien ne dépasse de l'écran du téléphone");
    await p.waitForFunction(() => /Enregistré/.test(document.querySelector("#sync")?.textContent || ""), null, { timeout: 15000 }).catch(() => {});
    const serveur = (await appel(S, "/api/classes")).j.classes.find((c) => c.id === id);
    ok(serveur.data.recap.chants === "L'Abidjanaise" && serveur.data.recap.recitations === "Le petit écolier", "chants et récitations enregistrés sur le serveur");

    section("Fiche");
    await p.click(`a[href="#/classe/${id}/recap/fiche"]`); await p.waitForSelector("#fiche"); await sleep(400);
    ok(await p.isVisible("#print") && !(await p.$(".filigrane")), "pendant l'essai : impression possible, sans filigrane");
    const t = await texteImprime(p);
    ok(/TABLEAU RECAPITULATIF/.test(t) && /INSPECTION PRIMAIRE DE Divo 3/.test(t) && /E\.P\.P\. DE Les Flamboyants/.test(t) && /CLASSE CE2 A 2026-2027/.test(t), "en-tête : inspection, école, classe, année");
    ok(/NOM ET PRENOM DES GARCONS/.test(t) && /NOM ET PRENOM DES FILLES/.test(t) && /S243246/.test(t) && /EFFECTIF TOTAL GARCONS : 3/.test(t) && /EFFECTIF TOTAL FILLES : 4/.test(t),
      "tableau de scolarité : garçons, filles, matricule, effectifs");
    ok(/TABLEAU ALPHABETIQUE/.test(t) && /02\/03\/2017/.test(t) && /EFFECTIFS TOTAL : 8/.test(t) && /TOTAL GENERAL : 8/.test(t) && /L'Abidjanaise/.test(t) && /Le petit écolier/.test(t),
      "tableau alphabétique avec dates de naissance, chants, récitations, total général");
    const lignes = await p.$$eval(".rc-ages tbody tr, .rc-effs tbody tr", (t) => t.map((x) => [...x.children].map((c) => c.textContent.trim()).join(" ")));
    ok(/TABLEAU DES AGES/.test(t) && /TABLEAU DES EFFECTIFS/.test(t) && lignes.join(" | ") === "GARCONS 0 0 0 2 0 0 0 0 1 3 | FILLES 0 0 0 0 1 1 0 0 0 2 | GARCONS ET FILLES 0 0 0 2 1 1 0 0 1 5 | EFFECTIFS G : 3 7 | F : 4 | RED G : 1 1 | F : 0 | NON RED G : 2 6 | F : 4",
      "tableau des âges et des effectifs (RED / NON RED) : " + lignes.join(" | "));
    ok(/L’INSPECTEUR PRIMAIRE/.test(t) && /LE DIRECTEUR DE L’ECOLE/.test(t) && /LE MAITRE CHARGE DU COURS/.test(t) && /KOUADIO Marie/.test(t), "signatures et nom du maître");
    const pol = await policesImprimees(p);
    ok(pol.pages === 2, `A4 sur 2 pages comme le modèle (${pol.pages})`);
    await p.click("#print"); await sleep(600);
    ok(sql("SELECT type FROM impressions WHERE user_id = 'dev:2'").some((x) => x.type === "recap"), "impression comptée (type « recap »)");

    section("Grande classe, accès expiré");
    const beaucoup = Array.from({ length: 70 }, (_, i) => el(100 + i, `ÉLÈVE ${String(i).padStart(2, "0")}`, i % 2 ? "F" : "G", "2017-01-01"));
    await appel(S, `/api/classes/${id}`, "PUT", { data: { ...serveur.data, eleves: beaucoup }, updatedAt: Date.now() });
    const q = await page(nav, "telephone", S);
    await q.goto(`${B}/app/`); await q.waitForSelector(`a[href="#/classe/${id}"]`);
    await q.goto(`${B}/app/#/classe/${id}/recap/fiche`); await q.waitForSelector("#fiche"); await sleep(400);
    const pol2 = await policesImprimees(q);
    ok(pol2.pages === 2, `70 élèves : toujours 2 pages (${pol2.pages})`);
    sql(`UPDATE users SET essai_fin = ${Date.now() - J} WHERE id = 'dev:2'`);
    await q.reload(); await q.waitForSelector("#fiche"); await sleep(400);
    ok(await q.$(".filigrane") && /Débloquez/.test(await q.textContent("body")), "essai fini : aperçu avec filigrane, impression à débloquer");
    ok((await appel(S, "/api/impressions", "POST", { type: "recap", pendant: "essai" })).s === 200, "serveur : type « recap » accepté");
    ok(!p.erreurs.length && !q.erreurs.length, "aucune erreur JavaScript" + (p.erreurs.concat(q.erreurs).length ? " : " + p.erreurs.concat(q.erreurs).join(" | ") : ""));
    await appel(S, `/api/classes/${id}`, "DELETE", { updatedAt: Date.now() });
  } catch (e) {
    ok(false, "erreur inattendue : " + e.message);
  } finally {
    remiseAZero();
    await nav.close();
    fin();
  }
})();
