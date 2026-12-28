// Bénin (demande du 28/12/2026) : comme le Burkina Faso — pays choisi à l'inscription (numéro +229 à 10 chiffres, circonscription scolaire,
// enseignant seulement), page classe réduite aux notes, fiche et bulletin avec l'en-tête du Bénin. Compte dev:2. Ne dépend d'aucun autre test.
const { chromium } = require("playwright");
const { B, sleep, sql, suite, session, appel, remiseAZero, page, largeur, texteImprime } = require("./outils");
const { ok, section, fin } = suite("50-benin");

(async () => {
  const nav = await chromium.launch();
  try {
    remiseAZero({ inscrits: false });
    sql("DELETE FROM essais_utilises");
    const S = await session(2);
    for (const c of (await appel(S, "/api/classes")).j.classes.filter((c) => !c.deleted)) await appel(S, `/api/classes/${c.id}`, "DELETE", { updatedAt: Date.now() });

    section("Inscription : règles du serveur");
    const base = { pays: "BJ", nom: "HOUNSOU Test", whatsapp: "01 97 12 34 56", iepp: "CS Test", typeEcole: "public", cgu: true };
    let r = await appel(S, "/api/me/inscription", "POST", { ...base, whatsapp: "07 12 34 56 78" });
    ok(r.s === 400 && /01/.test(r.j.erreurs?.whatsapp || ""), "numéro ivoirien refusé pour un compte du Bénin");
    r = await appel(S, "/api/me/inscription", "POST", { ...base, iepp: "" });
    ok(r.s === 400 && /circonscription scolaire/.test(r.j.erreurs?.iepp || "") && !r.j.erreurs?.secteur && !r.j.erreurs?.drena, "circonscription scolaire demandée ; ni secteur ni département obligatoires");
    r = await appel(S, "/api/me/inscription", "POST", { ...base, profil: "directeur" });
    ok(r.s === 400 && /Bénin/.test(r.j.erreurs?.profil || ""), "profil directeur pas encore ouvert au Bénin");

    section("Inscription dans l'application");
    const p = await page(nav, "telephone", S);
    await p.goto(B + "/app/"); await p.waitForSelector("#bienvenue");
    await p.click('[data-pays="BJ"]'); await sleep(100);
    ok(await p.isHidden("#f-secteur") && await p.isHidden("[data-profil=directeur]") && /circonscription scolaire/i.test(await p.textContent("#f-iepp")) && /Au Bénin/.test(await p.textContent("#aidePays")),
      "Bénin choisi : pas de secteur, circonscription scolaire, enseignant seulement");
    ok(await largeur(p) <= 360, "les trois pays tiennent sur l'écran du téléphone");
    await p.fill("[name=nom]", "HOUNSOU Test"); await p.fill("[name=whatsapp]", "97 12 34 56"); await p.fill("[name=iepp]", "CS Test");
    await p.check("[name=cgu]"); await p.click('[data-type-ecole="public"]');
    await p.click("#bienvenue button[type=submit]"); await p.waitForSelector(".toast:not([hidden])"); await sleep(500);
    const u = sql("SELECT pays, whatsapp, iepp, secteur FROM users WHERE id = 'dev:2'")[0];
    ok(u.pays === "BJ" && u.whatsapp === "+2290197123456" && u.iepp === "CS Test" && !u.secteur, `compte enregistré au Bénin, ancien numéro à 8 chiffres complété par 01 (${u.whatsapp})`);

    section("Page classe, fiche et bulletin");
    const id = "bjTest" + Date.now().toString(36);
    const eleves = [["e1", "AGOSSOU Ali", "G"], ["e2", "HOUNKPÈ Mariam", "F"]].map(([i, nom, sexe]) => ({ id: i, nom, sexe }));
    await appel(S, `/api/classes/${id}`, "PUT", { data: { ecole: "École Test", iepp: "CS Test", drena: "Atlantique", annee: "2026-2027", enseignant: "HOUNSOU Test", classe: "CM1", niveau: "CM1", eleves }, updatedAt: Date.now() });
    await p.goto(B + "/app/"); await p.waitForSelector(`a[href="#/classe/${id}"]`);
    await p.click(`a[href="#/classe/${id}"]`); await p.waitForSelector("#noteBf");
    ok(/Au Bénin/.test(await p.textContent("#noteBf")) && !(await p.$(`a[href="#/classe/${id}/plans"]`)), "page classe : notes et moyennes, message pour le Bénin, pas de fiches ivoiriennes");
    await p.click(`a[href="#/classe/${id}/notes"]`); await p.waitForSelector("#bfDabord");
    await p.fill('[data-ln="0"]', "Mathématiques"); await p.selectOption('[data-lx="0"]', "20");
    await p.click("#libEnreg"); await p.waitForSelector(`a[href="#/classe/${id}/notes/1"]`);
    await p.evaluate((cid) => { update(cid, (d) => { d.notes.compositions = { 1: { m: { l1: { e1: 15, e2: 12 } } } }; }); }, id);
    await p.evaluate((h) => { location.hash = h; }, `#/classe/${id}/notes/1/fiche`); await p.waitForSelector("#fiche");
    let t = await texteImprime(p);
    ok(/RÉPUBLIQUE DU BÉNIN/.test(t) && /DIRECTION DÉPARTEMENTALE DES ENSEIGNEMENTS MATERNEL ET PRIMAIRE DE L’ATLANTIQUE/.test(t) && /CIRCONSCRIPTION SCOLAIRE DE TEST/.test(t) && /Cours : CM1/.test(t) && /EVALUATION N° 1/.test(t) && !/DRENA|IEPP|CEB/.test(t), "fiche des résultats : en-tête officiel du Bénin, cours et titre, rien d'ivoirien ni du Burkina");
    await p.evaluate((h) => { location.hash = h; }, `#/classe/${id}/bulletins/1`); await p.waitForSelector(".cs-head");
    t = await texteImprime(p);
    ok(/RÉPUBLIQUE DU BÉNIN/.test(t) && /Fraternité – Justice – Travail/.test(t) && !/BURKINA|COTE D’IVOIRE/.test(t), "bulletin : République du Bénin et sa devise");
    ok(/MINISTÈRE DES ENSEIGNEMENTS MATERNEL ET PRIMAIRE/.test(t) && /DIRECTION DÉPARTEMENTALE DES ENSEIGNEMENTS MATERNEL ET PRIMAIRE DE L’ATLANTIQUE/.test(t)
      && /CIRCONSCRIPTION SCOLAIRE DE TEST/.test(t) && /ÉCOLE PRIMAIRE PUBLIQUE DE TEST/.test(t), "bulletin : en-tête officiel du Bénin (ministère, direction départementale, circonscription, école publique)");
    await p.evaluate((h) => { location.hash = h; }, `#/classe/${id}/liste`); await p.waitForSelector(".lc-titre");
    t = await texteImprime(p);
    ok(/RÉPUBLIQUE DU BÉNIN/.test(t) && /CIRCONSCRIPTION SCOLAIRE DE TEST/.test(t) && !/COTE D’IVOIRE|IEPP|DIRECTION REGIONALE/.test(t), "liste de classe : en-tête du Bénin, rien d'ivoirien");
    await appel(S, `/api/classes/${id}`, "DELETE", { updatedAt: Date.now() });
  } finally { sql("UPDATE users SET pays = 'CI' WHERE id = 'dev:2'"); await nav.close(); fin(); }
})();
