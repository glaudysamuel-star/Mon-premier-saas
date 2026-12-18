// Présences (registre d'appel par demi-journée) : calculs du mois (présences possibles, absences, pourcentages),
// appel au téléphone (matin / après-midi), jours sans classe, motifs, synchronisation, fiche du mois en A4 paysage
// (signes « – », « | », « + », colonnes grisées, bilan), impression comptée. Compte dev:2. Ne dépend d'aucun autre test.
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const { B, J, sleep, sql, suite, session, appel, remiseAZero, page, largeur, texteImprime, policesImprimees } = require("./outils");
const { ok, section, fin } = suite("25-presences");

function calculs() {
  const ctx = vm.createContext({ heureFiable: () => ({ now: Date.now() }), parNom: (t) => [...t].sort((a, b) => a.nom.localeCompare(b.nom, "fr")) });
  const code = fs.readFileSync(path.join(__dirname, "../public/app/presences.js"), "utf8");
  return vm.runInContext(code + "\n;({ prCalcul, prTypeJour, prJoursDansMois, prSigne, prDecaler })", ctx);
}
const NOMS_F = ["KOUADIO Marie", "TRAORÉ Awa", "DIARRA Fanta", "BAMBA Aïcha", "KONÉ Mariam", "YAO Adjoua", "KOFFI Ange", "N'GUESSAN Grâce", "OUATTARA Salimata", "COULIBALY Fatou", "TOURÉ Aminata", "KOUAMÉ Esther", "DOSSO Rokia", "SORO Nafissatou"];
const NOMS_G = ["KONAN Paul", "YAO Koffi", "BAMBA Issa", "KOUASSI Jean", "TANOH Éric", "DIABATÉ Moussa", "GBANÉ Ali", "AKA Serge", "SEKA Hervé", "ZADI Franck", "BROU Michel", "ADOU Patrice", "ZORO Kader"];
const eleves = () => [...NOMS_F.map((nom, i) => ({ id: "f" + i, nom, sexe: "F" })), ...NOMS_G.map((nom, i) => ({ id: "g" + i, nom, sexe: "G" }))];

(async () => {
  const P = calculs();
  section("Calculs du mois (novembre 2026)");
  // Novembre 2026 : 21 jours du lundi au vendredi. Ici l'enseignant a choisi d'avoir classe le mercredi (réglage revu : semaineV 2).
  // Le 11 est férié (pas de classe), le 18 : matin seulement.
  const d = { eleves: [{ id: "a", nom: "KOUADIO Marie", sexe: "F" }, { id: "b", nom: "KONAN Paul", sexe: "G" }],
    presences: { semaineV: 2, semaine: { 1: "j", 2: "j", 3: "j", 4: "j", 5: "j", 6: "" }, mois: { "2026-11": { jours: { 11: "", 18: "m" },
      abs: { a: { 2: "m", 3: "j", 11: "j", 7: "j", 18: "j" }, b: { 4: "a", 18: "a" } }, motifs: { a: "Maladie" } } } } };
  ok(P.prJoursDansMois("2026-11") === 30 && P.prJoursDansMois("2027-02") === 28 && P.prJoursDansMois("2028-02") === 29, "nombre de jours du mois (années bissextiles comprises)");
  ok(P.prTypeJour(d, "2026-11", 2) === "j" && P.prTypeJour(d, "2026-11", 7) === "" && P.prTypeJour(d, "2026-11", 11) === "" && P.prTypeJour(d, "2026-11", 18) === "m",
    "jours de classe : lundi = journée, samedi = pas de classe, 11 férié, 18 matin seulement");
  const r = P.prCalcul(d, "2026-11");
  ok(r.demiMois === 39, `demi-journées de classe : 19 journées + 1 matin = 39 (${r.demiMois})`);
  ok(r.totaux.a === 4 && r.totaux.b === 1, `absences par élève en demi-journées : matin 1 + journée 2 + matin seul 1 = 4 ; après-midi 1 (le 18 sans après-midi ne compte pas) (${r.totaux.a}, ${r.totaux.b})`);
  ok(r.T.inscrits === 2 && r.T.possibles === 78 && r.T.absences === 5 && r.T.pctPresences === 93.6 && r.T.pctAbsences === 6.4,
    `bilan : 2 inscrits, 78 présences possibles, 5 absences, 93,6 % de présences, 6,4 % d'absences`);
  ok(r.F.absences === 4 && r.G.absences === 1 && r.F.pctPresences === 89.7 && r.G.pctPresences === 97.4, "pourcentages des filles et des garçons");
  ok(P.prSigne("m", "j") === "–" && P.prSigne("a", "j") === "|" && P.prSigne("j", "j") === "+" && P.prSigne("m", "m") === "+" && P.prSigne("j", "") === "",
    "signes du registre : « – » matin, « | » après-midi, « + » journée ; rien un jour sans classe");
  ok(P.prDecaler("2026-11-30", 1) === "2026-12-01" && P.prDecaler("2027-01-01", -1) === "2026-12-31", "jour suivant et précédent, d'un mois et d'une année à l'autre");
  const vide = P.prCalcul({ eleves: [{ id: "a", nom: "X", sexe: "F" }] }, "2026-12");
  ok(vide.demiMois === 36 && vide.T.absences === 0 && vide.T.pctPresences === 100, `sans réglage : lundi, mardi, jeudi, vendredi en journée entière (pas de classe le mercredi), aucune absence = 100 % (${vide.demiMois})`);
  const ancien = { eleves: [], presences: { semaine: { 1: "j", 2: "j", 3: "j", 4: "j", 5: "j", 6: "" }, mois: {} } };
  ok(P.prTypeJour(ancien, "2026-12", 2) === "" && P.prTypeJour(ancien, "2026-12", 3) === "j", "ancien réglage enregistré avec le mercredi : le mercredi est lu « pas de classe »");

  const nav = await chromium.launch();
  try {
    remiseAZero();
    sql("DELETE FROM impressions");
    const S = await session(2);
    for (const c of (await appel(S, "/api/classes")).j.classes.filter((c) => !c.deleted && !(c.data.plans?.length && c.data.reflexions?.length)))
      await appel(S, `/api/classes/${c.id}`, "DELETE", { updatedAt: Date.now() });
    const id = "prTest" + Date.now().toString(36);
    await appel(S, `/api/classes/${id}`, "PUT", { data: { classe: "CM1 A", niveau: "CM1", ecole: "EPP Les Flamboyants", iepp: "Divo 3", drena: "Divo", annee: "2026-2027",
      eleves: eleves().map((x) => ({ ...x, ajouteLe: Date.now() })) }, updatedAt: Date.now() });

    section("Faire l'appel au téléphone");
    const p = await page(nav, "telephone", S);
    await p.goto(`${B}/app/`); await p.waitForSelector(`a[href="#/classe/${id}"]`);
    await p.click(`a[href="#/classe/${id}"]`); await p.waitForSelector("#niveau");
    ok(await p.isVisible(`a[href="#/classe/${id}/presences"]`), "Ma classe : carte « Présences »");
    await p.click(`a[href="#/classe/${id}/presences"]`); await p.waitForSelector(".pr-nav");
    ok(/Aujourd’hui/.test(await p.textContent(".pr-jour")), "l'appel s'ouvre sur aujourd'hui");
    await p.goto(`${B}/app/#/classe/${id}/presences/2026-11-02`); await p.waitForSelector(".pr-liste");
    ok(/Lundi 2 novembre/.test(await p.textContent(".pr-jour")) && (await p.$$(".pr-l")).length === 27 && (await p.$$(".pr-b.abs")).length === 0,
      "lundi 2 novembre : 27 élèves, tous présents au départ");
    ok(await largeur(p) <= 360, "rien ne dépasse de l'écran du téléphone");
    const bouton = (nom, m) => `.pr-l:has(.pr-nom:text-is("${nom}")) .pr-b[data-m="${m}"]`;
    await p.click(bouton("KOUADIO Marie", "m")); await p.waitForSelector(`${bouton("KOUADIO Marie", "m")}.abs`);
    await p.click(bouton("KONAN Paul", "a")); await p.waitForSelector(`${bouton("KONAN Paul", "a")}.abs`);
    await p.click(bouton("YAO Koffi", "m")); await p.waitForSelector(`${bouton("YAO Koffi", "m")}.abs`);
    await p.click(bouton("YAO Koffi", "a")); await p.waitForSelector(`${bouton("YAO Koffi", "a")}.abs`);
    ok(/Absents le matin : 2/.test(await p.textContent(".pr-resume")) && /l’après-midi : 2/.test(await p.textContent(".pr-resume")), "résumé du jour : 2 absents le matin, 2 l'après-midi");
        // Erreur corrigée : un second toucher remet présent
    await p.click(bouton("BAMBA Issa", "m")); await p.waitForSelector(`${bouton("BAMBA Issa", "m")}.abs`);
    await p.click(bouton("BAMBA Issa", "m")); await p.waitForSelector(`${bouton("BAMBA Issa", "m")}:not(.abs)`);
    ok(true, "un second toucher remet l'élève présent");
    // Mercredi 11 novembre : pas de classe le mercredi en Côte d'Ivoire
    await p.goto(`${B}/app/#/classe/${id}/presences/2026-11-11`); await p.waitForSelector("#prType");
    ok(await p.$eval("#prType", (s) => s.value) === "" && !(await p.$(".pr-liste")), "mercredi : pas de classe par défaut, pas d'appel");
    // Jeudi 12 novembre : marqué férié
    await p.goto(`${B}/app/#/classe/${id}/presences/2026-11-12`); await p.waitForSelector("#prType");
    await p.selectOption("#prType", ""); await p.waitForFunction(() => /Pas de classe ce jour/.test(document.body.textContent));
    ok(!(await p.$(".pr-liste")), "jour marqué « Pas de classe » : pas d'appel ce jour-là");
    await p.goto(`${B}/app/#/classe/${id}/presences/2026-11-07`); await p.waitForSelector("#prType");
    ok(await p.$eval("#prType", (s) => s.value) === "" && /Pas de classe ce jour/.test(await p.textContent("body")), "samedi : pas de classe par défaut");
    // Motif
    await p.goto(`${B}/app/#/classe/${id}/presences/2026-11-02`); await p.waitForSelector("[data-motif]");
    ok((await p.$$("[data-motif]")).length === 3, "motifs demandés pour les 3 élèves absents ce mois");
    await p.fill(`[data-motif="g1"]`, "Maladie"); await sleep(200);
    const stats = await p.$$eval(".stats .stat b", (t) => t.map((x) => x.textContent));
    // Novembre : 21 jours du lundi au vendredi, moins 4 mercredis, moins le 12 férié = 16 jours = 32 demi-journées × 27 élèves = 864 ; absences : 1 + 1 + 2 = 4
    ok(stats.join(",") === "27,864,4", `bilan du mois à l'écran : 27 inscrits, 864 présences possibles, 4 absences (${stats})`);
    await p.waitForFunction(() => /Enregistré/.test(document.querySelector("#sync")?.textContent || ""), null, { timeout: 15000 }).catch(() => {});
    const serveur = (await appel(S, "/api/classes")).j.classes.find((c) => c.id === id);
    const mo = serveur && serveur.data.presences && serveur.data.presences.mois["2026-11"];
    ok(mo && mo.abs.f0[2] === "m" && mo.abs.g0[2] === "a" && mo.abs.g1[2] === "j" && !mo.abs.g2 && mo.jours[12] === "" && mo.motifs.g1 === "Maladie",
      "appel, jour férié et motif enregistrés sur le serveur");

    section("Fiche du mois");
    await p.click(`a[href="#/classe/${id}/presences/fiche/2026-11"]`); await p.waitForSelector("#fiche"); await sleep(400);
    ok(await p.isVisible("#print") && !(await p.$(".filigrane")), "pendant l'essai : impression possible, sans filigrane");
    const texte = await texteImprime(p);
    ok(/REGISTRE D’APPEL · MOIS DE NOVEMBRE 2026/.test(texte) && /EPP : Les Flamboyants/.test(texte) && /COURS : CM1 A/.test(texte), "en-tête : école, cours, mois");
    ok(/MOTIF DES ABSENCES/.test(texte) && /TOTAUX/.test(texte) && /Nombre de présences possibles dans le mois/.test(texte) && /Pourcentage des absences/.test(texte), "colonnes et bilan du registre");
    const cellules = await p.$$eval(".pr-t tbody tr", (tr) => tr.slice(0, 27).map((l) => [l.children[1].textContent, l.children[3].textContent, l.children.length]));
    const ligne = (nom) => cellules.find((c) => c[0] === nom);
    ok(ligne("KOUADIO Marie")[1] === "–" && ligne("KONAN Paul")[1] === "|" && ligne("YAO Koffi")[1] === "+" && ligne("KOUADIO Marie")[2] === 2 + 30 + 2,
      "signes dans la colonne du 2 : « – », « | », « + » ; 30 colonnes de jours");
    ok(await p.$$eval(".pr-t thead th.ferme", (t) => t.map((x) => x.textContent).join(",")) === "1,4,7,8,11,12,14,15,18,21,22,25,28,29", "colonnes grisées : week-ends, mercredis et 12 novembre");
    ok(/864/.test(texte) && /99,5 %/.test(texte) && /0,5 %/.test(texte), "bilan rempli : 864 présences possibles, 99,5 % de présences, 0,5 % d'absences");
    const pol = await policesImprimees(p);
    ok(pol.pages === 1, `27 élèves : 1 page A4 paysage (${pol.pages})`);
        await p.click("#print"); await sleep(600);
    ok(sql("SELECT type FROM impressions WHERE user_id = 'dev:2'").some((r) => r.type === "presences"), "impression comptée (type « presences »)");

    section("Accès expiré");
    sql(`UPDATE users SET essai_fin = ${Date.now() - J} WHERE id = 'dev:2'`);
    const q = await page(nav, "telephone", S);
    await q.goto(`${B}/app/`); await q.waitForSelector(`a[href="#/classe/${id}"]`);
    await q.goto(`${B}/app/#/classe/${id}/presences/fiche/2026-11`); await q.waitForSelector("#fiche"); await sleep(400);
    ok(await q.$(".filigrane") && /Débloquez/.test(await q.textContent("body")), "essai fini : aperçu avec filigrane, impression à débloquer");
    await q.goto(`${B}/app/#/classe/${id}/presences/2026-11-03`); await q.waitForSelector(".pr-liste");
    ok(true, "essai fini : l'appel reste possible (seule l'impression est payante)");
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
