// Groupes d'EPS : répartition équilibrée filles / garçons, ajustements élève par élève, noms des groupes,
// synchronisation, fiche des groupes imprimée (réservée à l'essai et aux abonnés). Compte dev:2. Ne dépend d'aucun autre test.
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const { B, J, sleep, sql, suite, session, appel, remiseAZero, page, largeur, texteImprime, policesImprimees } = require("./outils");
const { ok, section, fin } = suite("19-eps");

function calculs() {
  const ctx = vm.createContext({ crypto: globalThis.crypto, parNom: (t) => [...t].sort((a, b) => a.nom.localeCompare(b.nom, "fr")) });
  const code = fs.readFileSync(path.join(__dirname, "../public/app/eps.js"), "utf8");
  return vm.runInContext(code + "\n;({ epsDe, epsRepartir, epsGroupe, epsNom })", ctx);
}
const NOMS_F = ["KOUADIO Marie", "TRAORÉ Awa", "DIARRA Fanta", "BAMBA Aïcha", "KONÉ Mariam", "YAO Adjoua", "KOFFI Ange", "N'GUESSAN Grâce", "OUATTARA Salimata", "COULIBALY Fatou", "TOURÉ Aminata", "KOUAMÉ Esther", "DOSSO Rokia", "SORO Nafissatou"];
const NOMS_G = ["KONAN Paul", "YAO Koffi", "BAMBA Issa", "KOUASSI Jean", "TANOH Éric", "DIABATÉ Moussa", "GBANÉ Ali", "AKA Serge", "SEKA Hervé", "ZADI Franck", "BROU Michel", "ADOU Patrice"];
const eleves = () => [...NOMS_F.map((nom, i) => ({ id: "f" + i, nom, sexe: "F" })), ...NOMS_G.map((nom, i) => ({ id: "g" + i, nom, sexe: "G" })), { id: "x0", nom: "ZORO Kader", sexe: "" }];
const repartition = (E, d) => { const e = E.epsDe(d); return [...Array(e.n)].map((_, i) => d.eleves.filter((x) => E.epsGroupe(e, x) === i)); };

(async () => {
  const E = calculs();
  section("Répartition");
  let ecartMax = 0, toutPlace = true;
  for (const n of [2, 3, 4, 5, 6, 8]) for (let essai = 0; essai < 20; essai++) {
    const d = { eleves: eleves(), eps: { n } };
    E.epsRepartir(d, d.eleves);
    const g = repartition(E, d);
    toutPlace = toutPlace && g.flat().length === 27;
    const ecart = (f) => Math.max(...g.map((t) => t.filter(f).length)) - Math.min(...g.map((t) => t.filter(f).length));
    ecartMax = Math.max(ecartMax, ecart((x) => x.sexe === "F"), ecart((x) => x.sexe === "G"), ecart(() => true));
  }
  ok(toutPlace && ecartMax <= 1, "2 à 8 groupes : tous les élèves placés, filles, garçons et effectifs à un près d'un groupe à l'autre");
  const d1 = { eleves: eleves(), eps: { n: 4 } }, d2 = { eleves: eleves(), eps: { n: 4 } };
  E.epsRepartir(d1, d1.eleves); E.epsRepartir(d2, d2.eleves);
  ok(JSON.stringify(d1.eps.aff) !== JSON.stringify(d2.eps.aff), "les élèves sont mélangés : deux répartitions ne sont pas identiques");
  const d3 = { eleves: eleves(), eps: { n: 3 } };
  E.epsRepartir(d3, d3.eleves);
  const avant = { ...d3.eps.aff };
  d3.eleves.push({ id: "f99", nom: "AHOU Nina", sexe: "F" });
  E.epsRepartir(d3, d3.eleves.filter((x) => E.epsGroupe(d3.eps, x) === -1));
  const filles = repartition(E, d3).map((t) => t.filter((x) => x.sexe === "F").length);
  ok(Object.keys(avant).every((k) => d3.eps.aff[k] === avant[k]) && E.epsGroupe(d3.eps, d3.eleves.at(-1)) >= 0 && Math.max(...filles) - Math.min(...filles) <= 1,
    "un nouvel élève va dans le groupe qui en a besoin, sans déplacer les autres");
  ok(E.epsDe({ eps: { n: 50 } }).n === 8 && E.epsDe({ eps: { n: -3 } }).n === 2 && E.epsDe({}).n === 4 && E.epsNom({ noms: ["", "Les Lions"] }, 0) === "Groupe 1"
    && E.epsGroupe({ n: 3, aff: { a: 5 } }, { id: "a" }) === -1, "nombre de groupes de 2 à 8 (4 par défaut), noms par défaut, groupe disparu = sans groupe");

  const nav = await chromium.launch();
  try {
    remiseAZero();
    sql("DELETE FROM impressions");
    const S = await session(2);
    for (const c of (await appel(S, "/api/classes")).j.classes.filter((c) => !c.deleted && !(c.data.plans?.length && c.data.reflexions?.length)))
      await appel(S, `/api/classes/${c.id}`, "DELETE", { updatedAt: Date.now() });
    const id = "epsTest" + Date.now().toString(36);
    await appel(S, `/api/classes/${id}`, "PUT", { data: { classe: "CM1 A", niveau: "CM1", ecole: "EPP Les Flamboyants", iepp: "Divo 3", drena: "Divo", annee: "2026-2027",
      eleves: eleves().map((x) => ({ ...x, ajouteLe: Date.now() })) }, updatedAt: Date.now() });

    section("Au téléphone");
    const p = await page(nav, "telephone", S);
    p.on("dialog", (dl) => dl.accept());
    await p.goto(`${B}/app/`); await p.waitForSelector(`a[href="#/classe/${id}"]`);
    await p.click(`a[href="#/classe/${id}"]`); await p.waitForSelector("#niveau");
    ok(await p.isVisible(`a[href="#/classe/${id}/eps"]`), "Ma classe : carte « Groupes d’EPS »");
    await p.click(`a[href="#/classe/${id}/eps"]`); await p.waitForSelector("#epsFaire");
    ok(/Faire les groupes/.test(await p.textContent("#epsFaire")) && !(await p.$(".eps-groupe")) && /1 élève n’a pas de sexe indiqué/.test(await p.textContent("body")),
      "avant la répartition : bouton « Faire les groupes », élève sans sexe signalé");
    await p.click("#epsPlus"); await p.waitForFunction(() => document.querySelector("#epsN").textContent === "5");
    await p.click("#epsMoins"); await p.waitForFunction(() => document.querySelector("#epsN").textContent === "4");
    ok(/environ 7 élèves par groupe/.test(await p.textContent(".eps-n")), "nombre de groupes réglable : 4 groupes d'environ 7 élèves");
    await p.click("#epsFaire"); await p.waitForSelector(".eps-groupe");
    const comptes = await p.$$eval(".eps-groupe .eps-tete .muted", (t) => t.map((x) => x.textContent));
    ok(comptes.length === 4 && comptes.every((t) => /^[67] élèves · [34] G · [34] F$/.test(t)), "4 groupes équilibrés : " + comptes.join(" | "));
    ok(await largeur(p) <= 360, "rien ne dépasse de l'écran du téléphone");
    // Changer un élève de groupe
    const nom = await p.$eval(".eps-c0 .eps-liste li .eps-nom", (e) => e.textContent);
    await p.selectOption(".eps-c0 .eps-liste li:first-child select", "2"); await sleep(200);
    ok((await p.$$eval(".eps-c2 .eps-nom", (t) => t.map((x) => x.textContent))).includes(nom), `élève déplacé à la main : ${nom} passe dans le groupe 3`);
    // Renommer un groupe
    await p.fill(".eps-c1 .eps-titre", "Les Éléphants"); await p.dispatchEvent(".eps-c1 .eps-titre", "change"); await sleep(200);
    ok(await p.$eval(".eps-c0 select option[value='1']", (o) => o.textContent) === "Les Éléphants", "groupe renommé : le nouveau nom apparaît dans les listes");
    // Sans groupe, puis replacé
    await p.selectOption(".eps-c3 .eps-liste li:first-child select", "-1"); await p.waitForSelector(".eps-sans");
    ok(/1 élève/.test(await p.textContent(".eps-sans .eps-tete")), "« Sans groupe » : l'élève retiré y apparaît");
    await p.click("#epsPlacer"); await sleep(200);
    ok(!(await p.$(".eps-sans")), "« Placer cet élève » : il retrouve un groupe");
    await p.waitForFunction(() => /Enregistré/.test(document.querySelector("#sync")?.textContent || ""), null, { timeout: 15000 }).catch(() => {});
    const serveur = (await appel(S, "/api/classes")).j.classes.find((c) => c.id === id);
    ok(serveur && serveur.data.eps.n === 4 && serveur.data.eps.noms[1] === "Les Éléphants" && Object.keys(serveur.data.eps.aff).length === 27,
      "groupes, noms et affectations enregistrés sur le serveur");

    section("Fiche des groupes");
    await p.click(`.card a[href="#/classe/${id}/eps/fiche"]`); await p.waitForSelector("#fiche"); await sleep(400);
    ok(await p.isVisible("#print") && !(await p.$(".filigrane")), "pendant l'essai : impression possible, sans filigrane");
    const texte = await texteImprime(p);
    ok(/GROUPES D’EPS/.test(texte) && /EPP : Les Flamboyants/.test(texte) && /COURS : CM1 A/.test(texte) && /LES ÉLÉPHANTS/.test(texte) && /GROUPE 1/.test(texte) && /ZORO Kader/.test(texte),
      "fiche imprimée : en-tête de l'école, noms des groupes, élèves");
    ok((texte.match(/Effectif : \d+/g) || []).length === 4, "effectif, garçons et filles sous chaque groupe");
    const pol = await policesImprimees(p);
    ok(pol.pages === 1, `27 élèves en 4 groupes : 1 page A4 (${pol.pages})`);
    await p.click("#print"); await sleep(600);
    ok(sql("SELECT type FROM impressions WHERE user_id = 'dev:2'").some((r) => r.type === "eps"), "impression comptée (type « eps »)");

    section("Vider, accès expiré");
    await p.goto(`${B}/app/#/classe/${id}/eps`); await p.waitForSelector("#epsVider");
    await p.click("#epsVider"); await p.waitForFunction(() => !document.querySelector(".eps-groupe"));
    ok(/Faire les groupes/.test(await p.textContent("#epsFaire")), "« Retirer tous les élèves des groupes » : on repart de zéro");
    await p.click("#epsFaire"); await p.waitForSelector(".eps-groupe");
    await p.waitForFunction(() => /Enregistré/.test(document.querySelector("#sync")?.textContent || ""), null, { timeout: 15000 }).catch(() => {});
    sql(`UPDATE users SET essai_fin = ${Date.now() - J} WHERE id = 'dev:2'`);
    const q = await page(nav, "telephone", S);
    await q.goto(`${B}/app/`); await q.waitForSelector(`a[href="#/classe/${id}"]`);
    await q.goto(`${B}/app/#/classe/${id}/eps/fiche`); await q.waitForSelector("#fiche"); await sleep(400);
    ok(await q.$(".filigrane") && /Débloquez/.test(await q.textContent("body")), "essai fini : aperçu avec filigrane, impression à débloquer");
    ok((await appel(S, "/api/impressions", "POST", { type: "eps", pendant: "essai" })).s === 200, "serveur : type « eps » accepté");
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
