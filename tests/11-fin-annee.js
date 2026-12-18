// Version 3, étape 3 : bilan de fin d'année. Décision de chaque élève (admis, redouble, abandon, exclu) proposée par la
// moyenne annuelle, modifiable par l'enseignant ; chiffres du serveur = calculs de l'application ; tableau de bord du
// directeur ; fiche « Bilan de fin d'année » (modèle de l'IEPP Divo 3, A4 paysage). Ne dépend d'aucun autre test.
// Comptes : dev:3 directeur, dev:4 et dev:5 enseignants.
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const { B, J, sql, suite, session, appel, remiseAZero, sansLimite, page, largeur } = require("./outils");
const { ok, section, fin } = suite("11-fin-annee");

function calculs() {
  const ctx = vm.createContext({ NIVEAUX: ["CP1", "CP2", "CE1", "CE2", "CM1", "CM2"], niveauClasse: (d) => d.niveau });
  return vm.runInContext(fs.readFileSync(path.join(__dirname, "../public/app/notes.js"), "utf8") + "\n;({ bareme, decisionsFin, comptesFin })", ctx);
}
const N = calculs();
let graine = 20261216;
const hasard = () => ((graine = (graine * 1103515245 + 12345) % 2147483648) / 2147483648);
const uid = () => Math.floor(hasard() * 1e12).toString(36) + Math.floor(hasard() * 1e12).toString(36);
// Une classe avec les 4 évaluations (donc une moyenne annuelle), quelques notes manquantes
function classe(niveau, nom, annee, n) {
  const d = { creeLe: Date.now(), niveau, classe: nom, annee, ecole: "EPP Les Flamboyants", eleves: [], notes: { compositions: {} } };
  for (let i = 0; i < n; i++) d.eleves.push({ id: "e" + uid(), nom: `ÉLÈVE SECRET ${nom} ${i}`, sexe: hasard() < 0.5 ? "G" : "F" });
  for (let c = 1; c <= 4; c++) {
    const b = N.bareme(d, c), m = {};
    for (const e of d.eleves) for (const mat of b.matieres) {
      if (c === 4 && hasard() < 0.03) continue; // évaluation 4 incomplète : pas de moyenne annuelle
      (m[mat.id] = m[mat.id] || {})[e.id] = Math.round(hasard() * mat.max * 2) / 2;
    }
    d.notes.compositions[c] = { m, absents: [] };
  }
  return d;
}
const memes = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const comptesAppli = (d) => JSON.parse(JSON.stringify(N.comptesFin(N.decisionsFin(d))));

(async () => {
  const nav = await chromium.launch();
  try {
    remiseAZero();
    sql("DELETE FROM membres"); sql("DELETE FROM ecoles"); sql("DELETE FROM fiches_debloquees");
    sql("DELETE FROM sessions WHERE user_id IN ('dev:3', 'dev:4', 'dev:5')"); sql("DELETE FROM classes WHERE user_id IN ('dev:3', 'dev:4', 'dev:5')");
    sql("DELETE FROM users WHERE id IN ('dev:3', 'dev:4', 'dev:5')");
    const D = await session(3), T1 = await session(4), T2 = await session(5);
    sansLimite();
    const inscrire = (qui, nom, wa, profil) => appel(qui, "/api/me/inscription", "POST", { nom, whatsapp: wa, drena: "Divo", iepp: "Divo 3", secteur: "Boudoukou", cgu: true, typeEcole: "public", profil });
    await inscrire(D, "KONAN Paul", "0701010101", "directeur");
    await inscrire(T1, "KOUADIO Marie", "0702020202", "enseignant");
    await inscrire(T2, "TRAORÉ Awa", "0703030303", "enseignant");
    const code = (await appel(D, "/api/ecole", "POST", { nom: "EPP Les Flamboyants", drena: "Divo", iepp: "IEPP Divo 3", secteur: "Boudoukou" })).j.ecole.code;
    for (const T of [T1, T2]) { await appel(T, "/api/ecole/rejoindre", "POST", { code }); for (const m of (await appel(D, "/api/ecole")).j.ecole.demandes) await appel(D, `/api/ecole/membres/${m.id}/accepter`, "POST"); }
    const annee = (() => { const d = new Date(), y = d.getUTCMonth() >= 7 ? d.getUTCFullYear() : d.getUTCFullYear() - 1; return `${y}-${y + 1}`; })();
    const envoyer = (qui, d, id = "c" + uid() + uid()) => appel(qui, `/api/classes/${id}`, "PUT", { data: d, updatedAt: Date.now() }).then(() => id);
    const tableau = () => appel(D, "/api/ecole/tableau");

    // CE1 A (KOUADIO) et CE1 B (TRAORÉ) : décisions proposées par la moyenne, quelques changements ; CM2 (TRAORÉ) : à choisir
    const ce1a = classe("CE1", "CE1 A", annee, 40), ce1b = classe("CE1", "CE1 B", annee, 36), cm2 = classe("CM2", "CM2", annee, 30), cp1 = classe("CP1", "CP1", annee, 25);
    const [a0, a1, a2, a3] = ce1a.eleves;
    ce1a.notes.finAnnee = { [a0.id]: "abandon", [a1.id]: "exclu", [a2.id]: "admis", [a3.id]: "n'importe quoi", __proto__x: "admis", constructor: "admis" };
    cm2.notes.finAnnee = Object.fromEntries(cm2.eleves.slice(0, 20).map((e, i) => [e.id, i < 16 ? "admis" : i < 18 ? "redouble" : "abandon"]));
    const idA = await envoyer(T1, ce1a); await envoyer(T2, ce1b); const idCm2 = await envoyer(T2, cm2);
    await envoyer(D, cp1);

    section("Décisions : proposées par la moyenne, modifiables");
    const app = comptesAppli(ce1a);
    const auto = N.decisionsFin(ce1a);
    ok(auto[0].decision === "abandon" && auto[1].decision === "exclu" && auto[2].decision === "admis", "les choix de l'enseignant passent avant la moyenne");
    ok(auto[3].decision === auto[3].auto && !auto[3].choisi, "un choix invalide est ignoré : la moyenne décide");
    ok(auto.slice(4).every((l) => l.decision === l.auto) && auto.some((l) => l.auto === "redouble") && auto.some((l) => l.auto === "admis"), "sans choix : admis à partir de la moyenne, sinon redouble");
    ok(app.T.presents === app.T.effectif - app.T.abandons && app.T.effectif === 40, "présents = effectif − abandons");
    ok(app.T.admis + app.T.redoublants + app.T.exclus + app.T.nonDecides === app.T.presents, "admis + redoublants + exclus + sans décision = présents");
    const appCm2 = comptesAppli(cm2);
    ok(appCm2.T.admis === 16 && appCm2.T.redoublants === 2 && appCm2.T.abandons === 2 && appCm2.T.nonDecides === 10, "CM2 : pas de proposition, 10 élèves sans décision");

    section("Les chiffres du serveur = les calculs de l'application");
    let r = await tableau();
    ok(r.s === 200, "école vérifiée : tableau de bord ouvert");
    const t = r.j, srv = (nom) => t.classes.find((c) => c.classe === nom).fin;
    for (const [nom, d] of [["CE1 A", ce1a], ["CE1 B", ce1b], ["CM2", cm2], ["CP1", cp1]]) ok(memes(srv(nom), comptesAppli(d)), `${nom} : mêmes admis, redoublants, abandons, exclus, par sexe`);
    const n1 = t.niveaux.find((n) => n.niveau === "CE1").fin;
    ok(n1.classes === 2 && ["G", "F", "T"].every((s) => ["effectif", "abandons", "presents", "admis", "redoublants", "exclus"].every((k) => n1[s][k] === srv("CE1 A")[s][k] + srv("CE1 B")[s][k])), "CE1 : les deux classes additionnées");
    ok(t.ecole.fin.T.effectif === 131 && t.ecole.fin.T.admis === ["CE1 A", "CE1 B", "CM2", "CP1"].reduce((s, n) => s + srv(n).T.admis, 0), "école : 131 élèves, admis additionnés");
    ok(!/ÉLÈVE|finAnnee/.test(r.t) && ![ce1a, ce1b, cm2, cp1].some((d) => d.eleves.some((e) => r.t.includes(e.id))), "aucun nom ni identifiant d'élève, aucune décision individuelle");

    section("Écran de l'enseignant (téléphone)");
    let p = await page(nav, "telephone", T2);
    await p.goto(B + "/app/"); await p.waitForSelector(`a[href="#/classe/${idCm2}"]`); // classes reçues du serveur
    await p.evaluate((id) => { location.hash = `#/classe/${id}/notes`; }, idCm2);
    await p.waitForSelector(`a[href="#/classe/${idCm2}/notes/fin"]`);
    ok(true, "carte « Fin d’année » dans Notes et moyennes");
    await p.click(`a[href="#/classe/${idCm2}/notes/fin"]`);
    await p.waitForSelector(".fin-liste");
    ok((await p.$$(".fin-choix")).length === 30 && (await p.$$(".fin-choix.vide")).length === 10, "une décision par élève, 10 à choisir (CM2)");
    ok(await p.isVisible("text=10 élèves sans décision"), "alerte : élèves sans décision");
    await p.click("#tousAdmis");
    await p.waitForSelector(".fin-liste");
    ok((await p.$$(".fin-choix.vide")).length === 0, "« Mettre Admis aux élèves sans décision »");
    const premier = await p.getAttribute(".fin-choix >> nth=0", "data-eleve");
    await p.selectOption(".fin-choix >> nth=0", "exclu");
    await p.waitForFunction(() => !JSON.parse(localStorage.getItem(Object.keys(localStorage).find((k) => k.startsWith("ficheo:data:")))).dirty.length, null, { timeout: 15000 });
    r = await tableau();
    const f = r.j.classes.find((c) => c.classe === "CM2").fin.T;
    ok(f.nonDecides === 0 && f.exclus === 1 && f.admis + f.redoublants + f.exclus === f.presents, "les changements arrivent au tableau du directeur après synchronisation");
    ok(premier && !r.t.includes(premier), "toujours aucun identifiant d'élève");
    ok(await largeur(p) <= 360 && p.erreurs.length === 0, "écran sans débordement ni erreur JavaScript" + (p.erreurs.length ? " : " + p.erreurs.join(" | ") : ""));
    await p.context().close();
    p = await page(nav, "telephone", T1);
    await p.goto(B + "/app/"); await p.waitForSelector(`a[href="#/classe/${idA}"]`);
    await p.evaluate((id) => { location.hash = `#/classe/${id}/notes/fin`; }, idA);
    await p.waitForSelector(".fin-liste");
    const textes = await p.$$eval(".fin-choix option[selected]", (o) => o.map((x) => x.textContent));
    ok(textes.some((x) => /\(moy\.\)/.test(x)) && textes.includes("Abandon") && textes.includes("Exclu"), "CE1 : proposition « (moy.) », abandon et exclu choisis");
    // Revenir à la proposition efface le choix
    const sel = `.fin-choix[data-eleve="${a2.id}"]`;
    const autoA2 = auto[2].auto;
    await p.selectOption(sel, autoA2);
    ok(await p.evaluate((id) => { const s = JSON.parse(localStorage.getItem(Object.keys(localStorage).find((k) => k.startsWith("ficheo:data:")))); const c = Object.values(s.classes).find((x) => x.data.classe === "CE1 A"); return !(id in c.data.notes.finAnnee); }, a2.id),
      "choisir la proposition de la moyenne efface le choix enregistré");
    await p.context().close();

    section("Tableau de bord et fiche du directeur");
    sql(`UPDATE users SET essai_fin = ${Date.now() + 10 * J} WHERE id = 'dev:3'`);
    p = await page(nav, "telephone", D);
    await p.goto(B + "/app/#/ecole/tableau");
    await p.waitForSelector("[data-vue=fin]");
    await p.click("[data-vue=fin]");
    await p.waitForSelector("text=Par niveau et par classe");
    const vue = await p.textContent("#tbVue");
    ok(/redoublant/.test(vue) && /abandon/.test(vue) && vue.includes("CE1 A") && vue.includes("Total CE1"), "vue « Fin d’année » : école, niveaux et classes");
    ok(await largeur(p) <= 360, "vue sans débordement sur 360 px");
    await p.click("text=Fiche « Bilan de fin d’année »");
    await p.waitForSelector("#fiche .bf");
    const fiche = await p.textContent("#fiche");
    ok(/IEPP DIVO 3/.test(fiche) && /ECOLE : EPP Les Flamboyants/.test(fiche) && /BILAN DE FIN D’ANNEE/.test(fiche), "en-tête : IEPP DIVO 3, ECOLE, titre encadré");
    const lignes = await p.$$eval("#fiche .bf tbody tr", (tr) => tr.map((x) => x.querySelector("th").textContent));
    ok(memes(lignes, ["CP1", "CP2", "CE1", "CE2", "CM1", "CM2", "TOTAL"]), "lignes du modèle : CP1 à CM2 puis TOTAL");
    ok((await p.$$("#fiche .bf tbody tr:first-child td")).length === 23, "colonnes du modèle : effectifs, abandons, présents, admis, redoublants, exclus (G F T et %)");
    const tot = await p.$$eval("#fiche .bf tr.tot td", (td) => td.map((x) => x.textContent));
    r = await tableau();
    ok(tot[2] === String(r.j.ecole.fin.T.effectif) && tot[13] === String(r.j.ecole.fin.T.admis), "ligne TOTAL : effectif et admis de l'école");
    ok(/Fait à DIVO, le/.test(fiche) && /LE DIRECTEUR/.test(fiche) && /Cachet du DR/.test(fiche) && /lendemain des résultats du CEPE en deux exemplaires/.test(fiche), "pied : Fait à DIVO, LE DIRECTEUR, NB du modèle");
    ok(await p.evaluate(() => !!document.getElementById("page-paysage")), "A4 paysage");
    ok(!(await p.evaluate(() => document.body.classList.contains("print-locked"))) && p.erreurs.length === 0, "pendant l'essai : la fiche s'imprime, aucune erreur JavaScript" + (p.erreurs.length ? " : " + p.erreurs.join(" | ") : ""));
    await p.click(".back");
    await p.waitForSelector(".tb-tuiles");
    ok(!(await p.evaluate(() => !!document.getElementById("page-paysage"))), "en quittant la fiche, l'impression repasse en portrait");
    await p.context().close();
  } catch (e) {
    ok(false, "erreur inattendue : " + (e && e.stack || e));
  } finally {
    await nav.close();
    fin();
  }
})();
