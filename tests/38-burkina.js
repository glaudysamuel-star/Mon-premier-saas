// Burkina Faso : pays choisi à l'inscription (numéro +226, CEB, enseignant seulement), page classe réduite aux notes,
// matières libres (nom et note maximale écrits par l'enseignant), moyennes, rangs, bilan simple, fiche et bulletin sans en-tête ivoirien.
// Compte dev:2. Ne dépend d'aucun autre test.
const { chromium } = require("playwright");
const { B, sleep, sql, suite, session, appel, remiseAZero, page, largeur, texteImprime } = require("./outils");
const { ok, section, fin } = suite("38-burkina");

(async () => {
  const nav = await chromium.launch();
  try {
    remiseAZero({ inscrits: false });
    sql("DELETE FROM essais_utilises");
    const S = await session(2);
    for (const c of (await appel(S, "/api/classes")).j.classes.filter((c) => !c.deleted)) await appel(S, `/api/classes/${c.id}`, "DELETE", { updatedAt: Date.now() });

    section("Inscription : règles du serveur");
    const base = { pays: "BF", nom: "OUÉDRAOGO Test", whatsapp: "70 12 34 56", iepp: "CEB Test", typeEcole: "public", cgu: true };
    let r = await appel(S, "/api/me/inscription", "POST", { ...base, whatsapp: "07 12 34 56 78" });
    ok(r.s === 400 && /8 chiffres/.test(r.j.erreurs?.whatsapp || ""), "numéro ivoirien refusé pour un compte du Burkina");
    r = await appel(S, "/api/me/inscription", "POST", { ...base, iepp: "" });
    ok(r.s === 400 && /CEB/.test(r.j.erreurs?.iepp || "") && !r.j.erreurs?.secteur && !r.j.erreurs?.drena, "CEB demandée ; ni secteur ni région obligatoires");
    r = await appel(S, "/api/me/inscription", "POST", { ...base, profil: "directeur" });
    ok(r.s === 400 && /enseignants/.test(r.j.erreurs?.profil || ""), "profil directeur pas encore ouvert au Burkina");

    section("Inscription dans l'application");
    const p = await page(nav, "telephone", S);
    await p.goto(B + "/app/"); await p.waitForSelector("#bienvenue");
    await p.click('[data-pays="BF"]'); await sleep(100);
    ok(await p.isHidden("#f-secteur") && await p.isHidden("[data-profil=directeur]") && await p.isVisible("[data-type-ecole=public]") && /CEB/.test(await p.textContent("#f-iepp")), "Burkina Faso choisi : pas de secteur, profil enseignant seulement, école publique ou privée, « CEB » au lieu de l'IEPP");
    await p.fill("[name=nom]", "OUÉDRAOGO Test"); await p.fill("[name=whatsapp]", "70 12 34 56"); await p.fill("[name=iepp]", "CEB Test");
    await p.check("[name=cgu]"); await p.click('[data-type-ecole="public"]');
    await p.click("#bienvenue button[type=submit]"); await p.waitForSelector(".toast:not([hidden])"); await sleep(500);
    const u = sql("SELECT pays, whatsapp, iepp, secteur FROM users WHERE id = 'dev:2'")[0];
    ok(u.pays === "BF" && u.whatsapp === "+22670123456" && u.iepp === "CEB Test" && !u.secteur, `compte enregistré au Burkina (${u.pays}, ${u.whatsapp})`);
    r = await appel(S, "/api/me/inscription", "POST", { ...base, pays: "CI" });
    ok(sql("SELECT pays FROM users WHERE id = 'dev:2'")[0].pays === "BF", "le pays ne change plus après l'inscription");

    section("Page classe : notes et moyennes seulement");
    const id = "bfTest" + Date.now().toString(36);
    const eleves = [["e1", "SAWADOGO Ali", "G"], ["e2", "KABORÉ Mariam", "F"], ["e3", "ZONGO Paul", "G"]].map(([i, nom, sexe]) => ({ id: i, nom, sexe }));
    await appel(S, `/api/classes/${id}`, "PUT", { data: { ecole: "École Test", iepp: "CEB Test", annee: "2026-2027", enseignant: "OUÉDRAOGO Test", classe: "CM2", niveau: "CM2", eleves }, updatedAt: Date.now() });
    await p.goto(B + "/app/"); await p.waitForSelector(`a[href="#/classe/${id}"]`);
    await p.click(`a[href="#/classe/${id}"]`); await p.waitForSelector("#noteBf");
    ok(await p.isVisible(`a[href="#/classe/${id}/notes"]`) && !(await p.$(`a[href="#/classe/${id}/plans"]`)) && !(await p.$(`a[href="#/classe/${id}/aser"]`)) && !(await p.$(`a[href="#/classe/${id}/repartition"]`)),
      "carte « Notes et moyennes » ; pas de fiches ivoiriennes (plans de session, ASER, répartition)");
    ok(/photo de votre modèle/.test(await p.textContent("#noteBf")), "invitation à envoyer ses modèles de fiches sur WhatsApp");

    section("Mes matières");
    await p.click(`a[href="#/classe/${id}/notes"]`); await p.waitForSelector("#matDefaut");
    const defaut = await p.evaluate((cid) => { const b = bareme(state.store.classes[cid].data, 1); return [b.matieres.map((m) => m.nom + "/" + m.max).join(", "), b.sur]; }, id);
    ok(defaut[0] === "Exploitation de texte/50, Éveil au milieu/50, Dictée/20, Mathématiques/50, EPS/10" && defaut[1] === 20, `CM2 : matières de Côte d'Ivoire par défaut (${defaut[0]})`);
    ok(await p.isVisible(`a[href="#/classe/${id}/notes/1"]`), "les compositions sont ouvertes tout de suite");
    await p.click('[data-lsup="4"]'); await p.click('[data-lsup="3"]');
    await p.fill('[data-ln="0"]', "Calcul"); await p.selectOption('[data-lx="0"]', "20");
    await p.fill('[data-ln="1"]', "Dictée"); await p.selectOption('[data-lx="1"]', "10");
    await p.fill('[data-ln="2"]', "Histoire-Géo"); await p.selectOption('[data-lx="2"]', "10");
    await p.click('[data-sur="10"]'); await sleep(100);
    ok(/Total sur 40/.test(await p.textContent("#libResume")) && /moyenne sur 10/.test(await p.textContent("#libResume")), "résumé : total sur 40, moyenne sur 10");
    ok(await largeur(p) <= 360, "rien ne dépasse de l'écran du téléphone");
    await p.click("#libEnreg"); await p.waitForSelector(`a[href="#/classe/${id}/notes/1"]`);
    ok(/Évaluation 4/.test(await p.textContent("main")) && !/Examen blanc/.test(await p.textContent("main")), "4 évaluations (pas d'examens blancs ivoiriens au CM2)");

    section("Notes, moyennes et rangs");
    const notes = { l1: { e1: 18, e2: 12, e3: 8 }, l2: { e1: 9, e2: 6, e3: 3 }, l3: { e1: 8, e2: 7, e3: 4 } };
    await p.evaluate(([cid, m]) => { update(cid, (d) => { d.notes.compositions = { 1: { m, date: "2027-01-15" }, 2: { m } }; }); }, [id, notes]);
    const res = await p.evaluate((cid) => { const r = resultatsCompo(state.store.classes[cid].data, 1); return r.lignes.map((l) => [l.e.id, l.moyenne, l.rang]); }, id);
    ok(JSON.stringify(res) === JSON.stringify([["e1", 8.75, 1], ["e2", 6.25, 2], ["e3", 3.75, 3]]), `moyennes sur 10 = total ÷ 4 et rangs : ${JSON.stringify(res)}`);
    const bil = await p.evaluate((cid) => { const r = bilanAnnuel(state.store.classes[cid].data); return [r.formule, r.lignes.map((l) => l.annuelle)]; }, id);
    ok(bil[0] === "moyenne" && JSON.stringify(bil[1]) === "[8.75,6.25,3.75]", "bilan annuel : moyenne simple des évaluations faites");

    section("Fiche et bulletin imprimés");
    await p.evaluate((h) => { location.hash = h; }, `#/classe/${id}/notes/1/fiche`); await p.waitForSelector("#fiche");
    let t = await texteImprime(p);
    ok(/C\s?E\s?B/.test(t) && /Calcul/.test(t) && /Histoire-Géo/.test(t) && !/DRENA|IEPP|MATRICULE/.test(t) && !(await p.$(".nf-paysage")), "fiche des résultats : CEB, matières écrites, ni DRENA ni IEPP, pas le modèle ivoirien du CM2");
    await p.evaluate((h) => { location.hash = h; }, `#/classe/${id}/bulletins/1`); await p.waitForSelector(".cs-head");
    t = await texteImprime(p);
    ok(/BURKINA FASO/.test(t) && /La Patrie ou la Mort, nous Vaincrons/.test(t) && !/COTE D’IVOIRE|Union – Discipline/.test(t), "bulletin : Burkina Faso et sa devise, rien d'ivoirien");
    await p.evaluate((h) => { location.hash = h; }, `#/classe/${id}/liste`); await p.waitForSelector(".lc-titre");
    t = await texteImprime(p);
    ok(/BURKINA FASO/.test(t) && !/COTE D’IVOIRE|IEPP|DIRECTION REGIONALE/.test(t), "liste de classe : en-tête du Burkina, rien d'ivoirien");

    section("Calcul du serveur (tableau de bord)");
    await sleep(1500); await p.evaluate(() => sync()); await sleep(1500);
    const c = (await appel(S, "/api/classes")).j.classes.find((x) => x.id === id);
    ok(c && c.data.notes.perso.libres.length === 3 && c.data.notes.perso.sur === 10, "matières enregistrées dans le compte");
    await appel(S, `/api/classes/${id}`, "DELETE", { updatedAt: Date.now() });

    section("Admin : changer le pays d'un compte");
    const A = await session(1);
    r = await appel(A, "/api/admin/utilisateurs/dev%3A2/pays", "POST", { pays: "CI" });
    ok(r.s === 400 && r.j.erreurs?.motif, "motif obligatoire");
    r = await appel(S, "/api/admin/utilisateurs/dev%3A2/pays", "POST", { pays: "CI", motif: "test" });
    ok(r.s === 403 || r.s === 401, "réservé à l'admin");
    r = await appel(A, "/api/admin/utilisateurs/dev%3A2/pays", "POST", { pays: "CI", motif: "Compte de démonstration" });
    ok(r.s === 200 && (await appel(S, "/api/me")).j.user.pays === "CI", "l'admin repasse le compte en Côte d'Ivoire");
    r = await appel(A, "/api/admin/utilisateurs/dev%3A2", "GET");
    ok(r.j.utilisateur?.pays === "CI" || r.j.user?.pays === "CI" || JSON.stringify(r.j).includes('"pays":"CI"'), "pays affiché dans la fiche du compte");
  } catch (e) { ok(false, "erreur : " + e.message); }
  remiseAZero();
  await nav.close(); fin();
})();
