// Version 3, étape 2 : tableau de bord du directeur. Les chiffres du serveur sont comparés aux calculs de l'application
// (notes.js et aser.js, chargés hors du navigateur) sur des classes tirées au hasard, du CP1 au CM2. Puis : aucune donnée
// d'élève renvoyée, école non vérifiée, classes non partagées, autre année, membres partis, totaux par niveau,
// fiche « Résultats de l'école » (droits d'impression, carnet), écrans du directeur et de l'enseignant, hors connexion.
// Comptes : dev:3 directeur, dev:4 et dev:5 enseignants, dev:2 enseignant d'une autre école. Ne dépend d'aucun autre test.
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const { B, J, sql, suite, session, appel, remiseAZero, sansLimite, page, largeur } = require("./outils");
const { ok, section, fin } = suite("10-tableau-ecole");

// Les calculs de l'application, chargés hors du navigateur (mêmes fichiers que ceux du téléphone)
function calculs() {
  const ctx = vm.createContext({ NIVEAUX: ["CP1", "CP2", "CE1", "CE2", "CM1", "CM2"], niveauClasse: (d) => d.niveau, MAX_ELEVES: 54 });
  const lire = (f) => fs.readFileSync(path.join(__dirname, "../public/app", f), "utf8");
  return vm.runInContext(lire("notes.js") + "\n" + lire("aser.js") + "\n;({ bareme, resultatsCompo, bilanAnnuel, comptes, statsPeriode })", ctx);
}
const N = calculs();
let graine = 20261215;
const hasard = () => ((graine = (graine * 1103515245 + 12345) % 2147483648) / 2147483648);
const uid = () => Math.floor(hasard() * 1e12).toString(36) + Math.floor(hasard() * 1e12).toString(36);
// Une classe au hasard : élèves (G, F ou sexe non renseigné), 1 à 4 évaluations avec absents et notes manquantes, ASER
function classeAuHasard(niveau, nom, annee, n) {
  const d = { creeLe: Date.now(), niveau, classe: nom, annee, ecole: "EPP Les Flamboyants", eleves: [], tests: {}, notes: { compositions: {} } };
  for (let i = 0; i < n; i++) d.eleves.push({ id: "e" + uid(), nom: `ÉLÈVE SECRET ${nom} ${i}`, sexe: hasard() < 0.47 ? "G" : hasard() < 0.95 ? "F" : "" });
  if (hasard() < 0.4) d.notes.formule = "iepp";
  if (niveau !== "CP1" && niveau !== "CP2" && hasard() < 0.5) d.notes.max = { exp_texte: 40, maths: 60 };
  // « Mon barème » (sans tirage au hasard, pour garder les autres classes identiques) : 4 matières, total sur 140, moyenne sur 20
  if (nom === "CE1 B") { d.notes.bareme = "perso"; d.notes.perso = { matieres: ["exp_texte", "eveil_milieu", "maths", "dictee"], max: { exp_texte: 40, eveil_milieu: 40, maths: 40, dictee: 20 }, sur: 20 }; }
  const nbCompos = 1 + Math.floor(hasard() * 4);
  for (let c = 1; c <= nbCompos; c++) {
    const b = N.bareme(d, c), m = {}, absents = [];
    for (const e of d.eleves) {
      if (hasard() < 0.06) { absents.push(e.id); continue; }
      for (const mat of b.matieres) {
        if (hasard() < 0.02) continue; // note oubliée : pas de moyenne pour cet élève
        (m[mat.id] = m[mat.id] || {})[e.id] = Math.round(hasard() * mat.max * 2) / 2;
      }
    }
    d.notes.compositions[c] = { m, absents, date: `2026-1${c % 3}-0${c}` };
  }
  d.tests.aser = {};
  for (const p of ["debut", "mi", "fin"]) {
    if (hasard() < 0.35) continue;
    const res = {};
    for (const e of d.eleves) if (hasard() < 0.9) res[e.id] = { fr: { niveau: Math.floor(hasard() * 6) }, ma: hasard() < 0.95 ? { niveau: Math.floor(hasard() * 5) } : {} };
    d.tests.aser[p] = { periode: "", res };
  }
  return d;
}
// Ce que l'application calcule pour une classe (à comparer avec le serveur)
function attendu(d) {
  const sx = (c) => Object.fromEntries(["G", "F", "T"].map((s) => [s, { effectif: c[s].effectif, presents: c[s].presents, absents: c[s].absents, admis: c[s].admis, moyenne: c[s].moyenne }]));
  const evals = [];
  for (const k of [1, 2, 3, 4]) {
    const comp = d.notes.compositions[k];
    if (!comp) continue;
    const r = N.resultatsCompo(d, k);
    evals.push({ k, ...sx(N.comptes(r.lignes, "moyenne")), classes: r.lignes.filter((l) => l.moyenne != null).length });
  }
  let bilan = null;
  if (d.niveau !== "CM2") { const bl = N.bilanAnnuel(d); const c = N.comptes(bl.lignes, "annuelle"); if (c.T.admis + bl.lignes.filter((l) => l.annuelle != null && !l.admis).length) bilan = sx(c); }
  const aser = {};
  for (const p of ["debut", "mi", "fin"]) { const s = N.statsPeriode(d, p); if (s.testes) aser[p] = { testes: s.testes, fr: s.fr, ma: s.ma }; }
  return { evals, bilan, aser };
}
const memes = (a, b) => JSON.stringify(a) === JSON.stringify(b);

(async () => {
  const nav = await chromium.launch();
  try {
    remiseAZero();
    sql("DELETE FROM membres"); sql("DELETE FROM ecoles"); sql("DELETE FROM fiches_debloquees");
    sql("DELETE FROM sessions WHERE user_id IN ('dev:3', 'dev:4', 'dev:5')"); sql("DELETE FROM classes WHERE user_id IN ('dev:3', 'dev:4', 'dev:5')");
    sql("DELETE FROM users WHERE id IN ('dev:3', 'dev:4', 'dev:5')");
    const A = await session(1), T3 = await session(2), D = await session(3), T1 = await session(4), T2 = await session(5);
    sansLimite();
    const inscrire = (qui, nom, wa, profil) => appel(qui, "/api/me/inscription", "POST", { nom, whatsapp: wa, drena: "Divo", iepp: "Divo 3", secteur: "Boudoukou", cgu: true, typeEcole: "public", profil });
    await inscrire(D, "KONAN Paul", "0701010101", "directeur");
    await inscrire(T1, "KOUADIO Marie", "0702020202", "enseignant");
    await inscrire(T2, "TRAORÉ Awa", "0703030303", "enseignant");
    const code = (await appel(D, "/api/ecole", "POST", { nom: "EPP Les Flamboyants", drena: "Divo", iepp: "Divo 3", secteur: "Boudoukou" })).j.ecole.code;
    const annee = (() => { const d = new Date(), y = d.getUTCMonth() >= 7 ? d.getUTCFullYear() : d.getUTCFullYear() - 1; return `${y}-${y + 1}`; })();
    const avant = (() => { const y = Number(annee.slice(0, 4)) - 1; return `${y}-${y + 1}`; })();
    const envoyer = (qui, d) => { const id = "c" + uid() + uid(); return appel(qui, `/api/classes/${id}`, "PUT", { data: d, updatedAt: Date.now() }).then(() => id); };
    const tableau = (qui = D, q = "") => appel(qui, "/api/ecole/tableau" + q);
    const accepter = async () => { for (const m of (await appel(D, "/api/ecole")).j.ecole.demandes) await appel(D, `/api/ecole/membres/${m.id}/accepter`, "POST"); };

    // Classes : KOUADIO (CP1, CE1 A), TRAORÉ (CE1 B, CM2, une classe de l'an dernier, une classe non partagée), le directeur (CM1)
    const classes = [
      [T1, classeAuHasard("CP1", "CP1", annee, 38)], [T1, classeAuHasard("CE1", "CE1 A", annee, 44)],
      [T2, classeAuHasard("CE1", "CE1 B", annee, 41)], [T2, classeAuHasard("CM2", "CM2", annee, 52)],
      [D, classeAuHasard("CM1", "CM1", annee, 35)], [T2, classeAuHasard("CE2", "CE2", avant, 30)],
    ];
    const cachee = classeAuHasard("CP2", "CP2 privée", annee, 20); cachee.partageEcole = false;
    const ids = [];
    for (const [qui, d] of classes) ids.push(await envoyer(qui, d));
    const idCachee = await envoyer(T2, cachee);
    const supprimee = await envoyer(T1, classeAuHasard("CE2", "CE2 supprimée", annee, 10));
    await appel(T1, `/api/classes/${supprimee}`, "DELETE", { updatedAt: Date.now() + 1000 });
    const autre = classeAuHasard("CM1", "CM1 autre école", annee, 25); await envoyer(T3, autre); // dev:2 n'est pas membre

    section("Accès au tableau de bord");
    let r = await tableau();
    ok(r.s === 403 && r.j.verification && !r.j.verification.verifiee && !r.j.classes, "école pas encore vérifiée : tableau fermé, aucun chiffre");
    await appel(T1, "/api/ecole/rejoindre", "POST", { code });
    r = await tableau();
    ok(r.s === 403, "une demande en attente ne compte pas");
    await accepter(); await appel(T2, "/api/ecole/rejoindre", "POST", { code }); await accepter();
    r = await tableau();
    ok(r.s === 200 && r.j.annee === annee && r.j.etablissement.nom === "EPP Les Flamboyants", `école vérifiée (2 enseignants) : tableau ouvert, année ${annee}`);
    ok((await tableau(T1)).s === 403 && (await tableau(T3)).s === 403, "un enseignant n'a pas de tableau de bord");
    const t = r.j;

    section("Rien sur les élèves");
    const tous = [...classes.map(([, d]) => d), cachee, autre];
    ok(!tous.some((d) => d.eleves.some((e) => r.t.includes(e.id) || r.t.includes(e.nom))), "aucun nom ni identifiant d'élève dans la réponse (271 élèves vérifiés)");
    ok(!/ÉLÈVE|"notes"|"eleves"|"res"|"m":|dev:|whatsapp/.test(r.t), "ni notes individuelles, ni liste d'élèves, ni identifiant de compte, ni numéro");

    section("Classes prises en compte");
    const noms = t.classes.map((c) => c.classe);
    ok(memes(noms, ["CP1", "CE1 A", "CE1 B", "CM1", "CM2"]), "classes de l'année des membres et du directeur, du CP1 au CM2 : " + noms.join(", "));
    ok(!noms.includes("CP2 privée") && !noms.includes("CE2 supprimée") && !noms.includes("CM1 autre école"), "ni classe non partagée, ni classe supprimée, ni classe d'un enseignant d'une autre école");
    ok(t.classes.find((c) => c.classe === "CM1").directeur && t.classes.find((c) => c.classe === "CE1 A").enseignant === "KOUADIO Marie", "chaque classe porte le nom de son maître (la classe du directeur comprise)");
    ok(memes(t.annees, [annee, avant]), "années disponibles : celle en cours et celle d'avant");
    r = await tableau(D, "?annee=" + avant);
    ok(r.j.annee === avant && memes(r.j.classes.map((c) => c.classe), ["CE2"]), "l'année d'avant ne montre que ses classes");
    ok((await tableau(D, "?annee=n'importe")).j.annee === annee, "année invalide : année en cours");

    section("Les chiffres du serveur = les calculs de l'application");
    let toutJuste = true, nbComparaisons = 0;
    for (const [, d] of classes.filter(([, d]) => d.annee === annee)) {
      const s = t.classes.find((c) => c.classe === d.classe), a = attendu(d);
      const eff = { G: d.eleves.filter((e) => e.sexe === "G").length, F: d.eleves.filter((e) => e.sexe === "F").length, T: d.eleves.length };
      const okEff = memes(s.effectif, eff);
      const okEvals = memes(s.evaluations.map((e) => e.k), a.evals.map((e) => e.k)) && a.evals.every((x) => { const e = s.evaluations.find((y) => y.k === x.k);
        nbComparaisons++; return e.T.classes === x.classes && ["G", "F", "T"].every((sx) => ["effectif", "presents", "absents", "admis", "moyenne"].every((k) => e[sx][k] === x[sx][k])); });
      const okBilan = d.niveau === "CM2" ? s.bilan === null : (a.bilan === null ? s.bilan === null : ["G", "F", "T"].every((sx) => ["effectif", "admis", "moyenne"].every((k) => s.bilan[sx][k] === a.bilan[sx][k])));
      const okAser = memes(Object.keys(s.aser), Object.keys(a.aser)) && Object.keys(a.aser).every((p) => memes(s.aser[p], a.aser[p]));
      ok(okEff && okEvals && okBilan && okAser, `${d.classe} : effectifs, ${a.evals.length} évaluation(s), bilan et ASER identiques à l'application`);
      toutJuste = toutJuste && okEff && okEvals && okBilan && okAser;
    }
    ok(toutJuste && nbComparaisons >= 5, `${nbComparaisons} évaluations comparées, aucun écart`);
    const cm2 = t.classes.find((c) => c.niveau === "CM2");
    ok(cm2.bilan === null && (cm2.evaluations.find((e) => e.k === 3) || {}).libelle !== "Évaluation 3", "CM2 : pas de bilan annuel, évaluations 3 et 4 appelées examens blancs");

    section("Totaux par niveau et pour l'école");
    const ce1 = t.niveaux.find((n) => n.niveau === "CE1"), a1 = t.classes.find((c) => c.classe === "CE1 A"), b1 = t.classes.find((c) => c.classe === "CE1 B");
    ok(ce1.classes === 2 && ce1.effectif.T === a1.effectif.T + b1.effectif.T, "CE1 : 2 classes, effectifs additionnés");
    const e1 = ce1.evaluations.find((e) => e.k === 1), ea = a1.evaluations.find((e) => e.k === 1), eb = b1.evaluations.find((e) => e.k === 1);
    ok(e1.T.admis === ea.T.admis + eb.T.admis && e1.T.presents === ea.T.presents + eb.T.presents, "CE1, évaluation 1 : admis et composés additionnés");
    ok(ea.sur === 10 && eb.sur === 20 && e1.sur === 20, "CE1 B avec « mon barème » : moyennes sur 20 ; le niveau (une classe sur 10, une sur 20) est ramené sur 20");
    const moyAttendue = Math.round(((ea.T.moyenne * 2 * ea.T.classes + eb.T.moyenne * eb.T.classes) / (ea.T.classes + eb.T.classes) + 1e-9) * 100) / 100;
    ok(Math.abs(e1.T.moyenne - moyAttendue) <= 0.02, `moyenne du niveau = moyenne de tous les élèves classés, sur 20 (${e1.T.moyenne})`);
    ok(t.ecole.effectif.T === t.classes.reduce((s, c) => s + c.effectif.T, 0) && t.ecole.classes === 5, "école : 5 classes, effectif total");
    const ev1 = t.ecole.evaluations.find((e) => e.k === 1);
    ok(ev1.T.admis === t.classes.reduce((s, c) => s + ((c.evaluations.find((e) => e.k === 1) || { T: { admis: 0 } }).T.admis), 0) && ev1.T.moyenne === undefined,
      "école : admis additionnés, pas de moyenne (notes sur 10 et sur 20 mélangées)");
    ok(memes(t.enseignants.map((x) => [x.nom, x.classes]), [["KOUADIO Marie", 2], ["TRAORÉ Awa", 2]]), "nombre de classes partagées par enseignant");

    section("Quand un enseignant change d'avis");
    const idCe1b = ids[2]; classes[2][1].partageEcole = false;
    await appel(T2, `/api/classes/${idCe1b}`, "PUT", { data: classes[2][1], updatedAt: Date.now() });
    ok(!(await tableau()).j.classes.some((c) => c.classe === "CE1 B"), "classe décochée : elle disparaît du tableau");
    delete classes[2][1].partageEcole; await appel(T2, `/api/classes/${idCe1b}`, "PUT", { data: classes[2][1], updatedAt: Date.now() });
    await appel(T1, "/api/ecole/quitter", "POST");
    r = await tableau();
    ok(r.s === 403, "un enseignant quitte l'école : plus que 1, le tableau se referme");
    await appel(A, `/api/admin/ecoles/${(await appel(A, "/api/admin/ecoles")).j.ecoles[0].id}/verification`, "POST", { etat: "oui", motif: "Test du tableau" });
    r = await tableau();
    ok(r.s === 200 && !r.j.classes.some((c) => c.enseignant === "KOUADIO Marie") && r.j.enseignants.length === 1, "école vérifiée par l'admin : les classes de l'enseignante partie n'y sont plus");
    await appel(T1, "/api/ecole/rejoindre", "POST", { code }); await accepter();

    section("Fiche « Résultats de l'école » : droits d'impression");
    const idEcole = (await appel(A, "/api/admin/ecoles")).j.ecoles[0].id;
    sql(`UPDATE users SET essai_fin = ${Date.now() - 60000}, abonne_jusqua = NULL, fiches_restantes = 2, fiches_jusqua = ${Date.now() + 100 * J} WHERE id = 'dev:3'`);
    r = await appel(D, "/api/fiches/debloquer", "POST", { type: "ecole", fiche: `${idEcole}:ecole:1` });
    ok(r.s === 403 && r.j.resultat === "formule" && r.j.acces.fiches === 2, "carnet du directeur : il ne débloque pas les fiches de l'école (formule école), aucune fiche retirée");
    ok(!(await appel(D, "/api/impressions", "POST", { type: "ecole", pendant: "x", fiche: `${idEcole}:ecole:1` })).j.peutImprimer, "impression de la fiche refusée par le serveur");

    section("Écrans du directeur (téléphone)");
    sql(`UPDATE users SET essai_fin = ${Date.now() + 10 * J} WHERE id = 'dev:3'`);
    let p = await page(nav, "telephone", D);
    await p.goto(B + "/app/#/ecole");
    await p.waitForSelector("#ouvrirTableau");
    ok(true, "école vérifiée : bouton « Tableau de bord » sur la page Mon école");
    await p.click("#ouvrirTableau");
    await p.waitForSelector(".tb-tuiles");
    const tuiles = await p.textContent(".tb-tuiles");
    ok(/Classes\s*5/.test(tuiles) && tuiles.includes(String(t.ecole.effectif.T)), "tuiles : 5 classes et l'effectif de l'école");
    ok((await p.$$("[data-vue]")).length >= 3 && await p.isVisible("[data-vue=aser]"), "choix des résultats : évaluations, bilan, ASER");
    await p.click("[data-vue='1']");
    const txt1 = await p.textContent("#tbVue");
    const tx = (a, b) => String(Math.round((a / b) * 1000) / 10).replace(".", ",") + "\u00a0%";
    ok(txt1.includes(tx(ev1.T.admis, ev1.T.presents)) && txt1.includes("CE1 A") && txt1.includes("KOUADIO Marie"), "évaluation 1 : taux de l'école, classes et maîtres affichés");
    ok(!/ÉLÈVE SECRET/.test(await p.content()), "aucun nom d'élève à l'écran");
    await p.click("[data-vue=aser]");
    await p.waitForSelector(".tb-aser");
    ok(await p.isVisible("text=Lecture") && await p.isVisible("text=Calcul"), "ASER : niveaux de lecture et de calcul par niveau de classe");
    ok(await largeur(p) <= 360, "tableau de bord sans débordement sur 360 px");
    await p.click("[data-vue='1']");
    await p.click("text=Fiche « Résultats de l’école »");
    await p.waitForSelector("#fiche .dv");
    const fiche = await p.textContent("#fiche");
    ok(/RÉSULTATS DE L’ÉCOLE – ÉVALUATION N° 1/.test(fiche) && /TOTAL ÉCOLE/.test(fiche) && /Total CE1/.test(fiche) && /EPP\s*:\s*Les Flamboyants/.test(fiche),
      "fiche : en-tête DRENA / IEPP / EPP, une ligne par classe, total du CE1 et total de l'école");
    ok(!(await p.evaluate(() => document.body.classList.contains("print-locked"))), "pendant l'essai : la fiche s'imprime");
    ok(p.erreurs.length === 0, "aucune erreur JavaScript (directeur)" + (p.erreurs.length ? " : " + p.erreurs.join(" | ") : ""));
    // Hors connexion : dernier tableau gardé sur le téléphone
    await p.goto(B + "/app/#/ecole/tableau"); await p.waitForSelector(".tb-tuiles");
    await p.context().setOffline(true);
    await p.evaluate(() => { location.hash = "#/"; }); await p.evaluate(() => { location.hash = "#/ecole/tableau"; });
    await p.waitForSelector("text=Hors connexion");
    ok(await p.isVisible(".tb-tuiles"), "hors connexion : le dernier tableau reçu reste lisible");
    await p.context().close();
    // Accès expiré, sans carnet : la fiche est verrouillée
    sql(`UPDATE users SET essai_fin = ${Date.now() - 60000}, fiches_restantes = 0 WHERE id = 'dev:3'`);
    p = await page(nav, "telephone", D);
    await p.goto(B + "/app/#/ecole/fiche/2"); await p.waitForSelector("#fiche");
    ok(await p.evaluate(() => document.body.classList.contains("print-locked")) && await p.isVisible("text=Débloquer l’impression"), "accès expiré : fiche de l'école en aperçu, impression verrouillée");
    await p.context().close();

    section("Écran de l'enseignant : classes partagées");
    p = await page(nav, "telephone", T2);
    await p.goto(B + "/app/#/compte");
    await p.waitForSelector("[data-partage]");
    ok((await p.$$("[data-partage]")).length === 4 && !(await p.isChecked(`[data-partage="${idCachee}"]`)), "Mon compte : les classes, cochées sauf celle non partagée");
    await p.uncheck(`[data-partage="${ids[3]}"]`);
    await p.waitForFunction(() => !JSON.parse(localStorage.getItem(Object.keys(localStorage).find((k) => k.startsWith("ficheo:data:")))).dirty.length, null, { timeout: 15000 });
    ok(!(await tableau()).j.classes.some((c) => c.classe === "CM2"), "décocher une classe sur le téléphone la retire du tableau du directeur");
    ok(await largeur(p) <= 360 && p.erreurs.length === 0, "Mon compte sans débordement ni erreur JavaScript" + (p.erreurs.length ? " : " + p.erreurs.join(" | ") : ""));
    await p.context().close();
  } catch (e) {
    ok(false, "erreur inattendue : " + (e && e.stack || e));
  } finally {
    await nav.close();
    fin();
  }
})();
