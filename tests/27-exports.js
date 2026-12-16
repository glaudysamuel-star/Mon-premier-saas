// Exports Excel : liste de la classe (gratuite, ce sont les données de l'enseignant) et tableau récapitulatif
// (payant comme son impression, compté « recap-export »). Fichiers CSV lus par Excel en français. Compte dev:2.
const { chromium } = require("playwright");
const fs = require("fs");
const { B, J, sleep, sql, suite, session, appel, remiseAZero, page } = require("./outils");
const { ok, section, fin } = suite("27-exports");

const ELEVES = [
  { id: "a", nom: "KOUADIO Marie", sexe: "F", dateNaissance: "2016-03-14", matricule: "21345678A", scoClas: 1, scoTotal: 4 },
  { id: "b", nom: "KONAN Paul", sexe: "G", dateNaissance: "2015-11-02", matricule: "", scoClas: 2, scoTotal: 5 },
  { id: "c", nom: "TRAORÉ Awa", sexe: "F", dateNaissance: "", matricule: "", scoClas: 1, scoTotal: 4 },
  { id: "d", nom: "=YAO Koffi", sexe: "G", dateNaissance: "2016-07-20", matricule: "", scoClas: 1, scoTotal: 4 },
];

(async () => {
  const nav = await chromium.launch();
  try {
    remiseAZero();
    sql("DELETE FROM impressions");
    const S = await session(2);
    for (const c of (await appel(S, "/api/classes")).j.classes.filter((c) => !c.deleted && !(c.data.plans?.length && c.data.reflexions?.length)))
      await appel(S, `/api/classes/${c.id}`, "DELETE", { updatedAt: Date.now() });
    const id = "exTest" + Date.now().toString(36);
    await appel(S, `/api/classes/${id}`, "PUT", { data: { classe: "CE2 A", niveau: "CE2", ecole: "EPP Les Flamboyants", iepp: "Divo 3", drena: "Divo", annee: "2026-2027",
      recap: { chants: "L'Abidjanaise", recitations: "" }, eleves: ELEVES.map((e) => ({ ...e, ajouteLe: Date.UTC(2026, 8, 15) })) }, updatedAt: Date.now() });
    const p = await page(nav, "telephone", S);
    await p.goto(`${B}/app/`); await p.waitForSelector(`a[href="#/classe/${id}"]`);
    const telecharger = async (q, sel) => { const [dl] = await Promise.all([q.waitForEvent("download"), q.click(sel)]); return { nom: dl.suggestedFilename(), csv: fs.readFileSync(await dl.path(), "utf8") }; };

    section("Liste de la classe");
    await p.click(`a[href="#/classe/${id}"]`); await p.waitForSelector("#exportList");
    ok(/Exporter la liste \(Excel\)/.test(await p.textContent("#exportList")), "Ma classe : bouton « Exporter la liste (Excel) »");
    const l = await telecharger(p, "#exportList");
    const lignes = l.csv.slice(1).split("\r\n");
    ok(l.nom === "ficheo-CE2-A-liste.csv" && l.csv.charCodeAt(0) === 0xfeff, `fichier « ficheo-CE2-A-liste.csv » lisible par Excel (${l.nom})`);
    ok(lignes[0] === "N°;Nom et prénoms;Sexe;Date de naissance;Âge;Matricule;Statut;Sco-Clas;Sco-Total", "colonnes : n°, nom, sexe, date de naissance, âge, matricule, statut, Sco-Clas, Sco-Total");
    ok(/^1;KOUADIO Marie;F;14\/03\/2016;\d+;21345678A;NON RED;1;4$/.test(lignes[1]) && /^2;KONAN Paul;G;02\/11\/2015;\d+;;RED;2;5$/.test(lignes[2]) && lignes[3] === "3;TRAORÉ Awa;F;;;;NON RED;1;4",
      "élèves avec date en jj/mm/aaaa, âge, matricule, RED / NON RED ; cases vides si rien n'est saisi");
    ok(lignes[4].startsWith("4;'=YAO Koffi;"), "un nom qui commence par « = » ne devient jamais une formule Excel");
    ok(sql("SELECT COUNT(*) AS n FROM impressions WHERE user_id = 'dev:2'")[0].n === 0, "liste : gratuite, rien n'est compté comme impression");

    section("Tableau récapitulatif");
    await p.goto(`${B}/app/#/classe/${id}/recap`); await p.waitForSelector("#exporter");
    const r = await telecharger(p, "#exporter");
    ok(r.nom === "ficheo-CE2-A-tableau-recapitulatif.csv", `fichier « ficheo-CE2-A-tableau-recapitulatif.csv » (${r.nom})`);
    const t = r.csv.slice(1);
    ok(/^TABLEAU RECAPITULATIF\r\nInspection primaire;Divo 3\r\nE\.P\.P\.;Les Flamboyants\r\nClasse;CE2 A\r\nAnnée scolaire;2026-2027/.test(t), "en-tête : inspection, école, classe, année");
    ok(/NOM ET PRENOM DES GARCONS\r\nN°;Matricule;Nom et prénoms;Date de naissance;Âge;Statut;Sco-Clas;Sco-Total\r\n1;;'=YAO Koffi;20\/07\/2016;10;NON RED;1;4\r\n2;;KONAN Paul;02\/11\/2015;10;RED;2;5\r\nEFFECTIF TOTAL GARCONS;2/.test(t),
      "garçons : âge au jour de l'inscription, statut, Sco-Clas, Sco-Total, effectif");
    ok(/NOM ET PRENOM DES FILLES[\s\S]*1;21345678A;KOUADIO Marie;14\/03\/2016;10;NON RED;1;4[\s\S]*EFFECTIF TOTAL FILLES;2/.test(t), "filles");
    ok(/TABLEAU ALPHABETIQUE[\s\S]*EFFECTIF TOTAL;4/.test(t), "tableau alphabétique : 4 élèves");
    ok(/TABLEAU DES AGES\r\nDésignation;6;7;8;9;10;11;12;13;13\+;Total\r\nGarçons;0;0;0;0;2;0;0;0;0;2\r\nFilles;0;0;0;0;1;0;0;0;0;1\r\nGarçons et filles;0;0;0;0;3;0;0;0;0;3/.test(t),
      "tableau des âges (colonnes du CE, élève sans date non compté)");
    ok(/TABLEAU DES EFFECTIFS\r\nDésignation;Garçons;Filles;Total\r\nEffectifs;2;2;4\r\nRED;1;0;1\r\nNON RED;1;2;3/.test(t), "tableau des effectifs : effectifs, RED, NON RED");
    ok(/CHANTS;L'Abidjanaise\r\nRECITATIONS;$/.test(t), "chants et récitations");
    await sleep(500);
    ok(sql("SELECT type, pendant FROM impressions WHERE user_id = 'dev:2'").some((x) => x.type === "recap-export" && x.pendant === "essai"), "export compté (type « recap-export », pendant l'essai)");

    section("Accès expiré");
    sql(`UPDATE users SET essai_fin = ${Date.now() - J}, fiches_restantes = 0 WHERE id = 'dev:2'`);
    const q = await page(nav, "telephone", S);
    await q.goto(`${B}/app/`); await q.waitForSelector(`a[href="#/classe/${id}"]`);
    await q.goto(`${B}/app/#/classe/${id}`); await q.waitForSelector("#exportList");
    const l2 = await telecharger(q, "#exportList");
    ok(l2.csv.includes("KOUADIO Marie"), "essai fini : la liste s'exporte toujours (gratuite)");
    await q.goto(`${B}/app/#/classe/${id}/recap`); await q.waitForSelector("#exporter");
    let telecharge = false; q.on("download", () => { telecharge = true; });
    await q.click("#exporter"); await q.waitForFunction(() => location.hash === "#/abonnement", null, { timeout: 5000 }).catch(() => {});
    await sleep(300);
    ok(!telecharge && /#\/abonnement$/.test(q.url()), "essai fini : le récapitulatif ne s'exporte pas, l'enseignant va vers les formules");
    ok(!p.erreurs.length && !q.erreurs.length, "aucune erreur JavaScript" + (p.erreurs.concat(q.erreurs).length ? " : " + p.erreurs.concat(q.erreurs).join(" | ") : ""));
    await appel(S, `/api/classes/${id}`, "DELETE", { updatedAt: Date.now() });
  } catch (e) {
    ok(false, "erreur inattendue : " + e.message.split("\n")[0]);
  } finally {
    remiseAZero();
    await nav.close();
    fin();
  }
})();
