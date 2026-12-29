// Gabon (demande du 29/12/2026) : comme le Bénin — pays choisi à l'inscription (numéro +241 : 9 chiffres en national, 8 après
// l'indicatif), circonscription, enseignant seulement ; page classe réduite aux notes ; bulletin avec l'en-tête du Gabon. Compte dev:2.
const { chromium } = require("playwright");
const { B, sleep, sql, suite, session, appel, remiseAZero, page, largeur, texteImprime } = require("./outils");
const { ok, section, fin } = suite("55-gabon");

(async () => {
  const nav = await chromium.launch();
  try {
    remiseAZero({ inscrits: false });
    sql("DELETE FROM essais_utilises");
    const S = await session(2);
    for (const c of (await appel(S, "/api/classes")).j.classes.filter((c) => !c.deleted)) await appel(S, `/api/classes/${c.id}`, "DELETE", { updatedAt: Date.now() });

    section("Inscription : règles du serveur");
    const base = { pays: "GA", nom: "NDONG Test", whatsapp: "077 12 34 56", iepp: "Libreville 2", typeEcole: "public", cgu: true };
    let r = await appel(S, "/api/me/inscription", "POST", { ...base, whatsapp: "07 12 34 56 78" });
    ok(r.s === 400 && /077/.test(r.j.erreurs?.whatsapp || ""), "numéro ivoirien refusé pour un compte du Gabon");
    r = await appel(S, "/api/me/inscription", "POST", { ...base, whatsapp: "081 12 34 56" });
    ok(r.s === 400, "préfixe inconnu refusé");
    r = await appel(S, "/api/me/inscription", "POST", { ...base, iepp: "" });
    ok(r.s === 400 && /circonscription/.test(r.j.erreurs?.iepp || "") && !r.j.erreurs?.secteur && !r.j.erreurs?.drena, "circonscription demandée ; ni secteur ni province obligatoires");
    r = await appel(S, "/api/me/inscription", "POST", { ...base, profil: "directeur" });
    ok(r.s === 400 && /Gabon/.test(r.j.erreurs?.profil || ""), "profil directeur pas encore ouvert au Gabon");

    section("Inscription dans l'application");
    const p = await page(nav, "telephone", S);
    await p.goto(B + "/app/?pays=ga"); await p.waitForSelector("#bienvenue");
    ok(await p.$eval('[data-pays="GA"]', (e) => e.classList.contains("on")), "lien ?pays=ga : Gabon déjà choisi");
    ok(await p.isHidden("#f-secteur") && await p.isHidden("[data-profil=directeur]") && /circonscription/i.test(await p.textContent("#f-iepp")) && /province/i.test(await p.textContent("#f-drena")) && /Au Gabon/.test(await p.textContent("#aidePays")),
      "Gabon choisi : pas de secteur, circonscription et province, enseignant seulement");
    ok(await largeur(p) <= 360, "les quatre pays tiennent sur l'écran du téléphone");
    await p.fill("[name=nom]", "NDONG Test"); await p.fill("[name=whatsapp]", "+241 77 12 34 56"); await p.fill("[name=iepp]", "Libreville 2"); await p.fill("[name=drena]", "Estuaire");
    await p.check("[name=cgu]"); await p.click('[data-type-ecole="public"]');
    await p.click("#bienvenue button[type=submit]"); await p.waitForSelector(".toast:not([hidden])"); await sleep(500);
    const u = sql("SELECT pays, whatsapp, iepp, secteur FROM users WHERE id = 'dev:2'")[0];
    ok(u.pays === "GA" && u.whatsapp === "+24177123456" && u.iepp === "Libreville 2" && !u.secteur, `compte enregistré au Gabon, numéro +241 suivi de 8 chiffres (${u.whatsapp})`);

    section("Page classe et bulletin");
    const id = "gaTest" + Date.now().toString(36);
    const eleves = [["e1", "NZE Paul", "G"], ["e2", "MBOUMBA Grâce", "F"]].map(([i, nom, sexe]) => ({ id: i, nom, sexe }));
    await appel(S, `/api/classes/${id}`, "PUT", { data: { ecole: "École Test", iepp: "Libreville 2", drena: "Estuaire", annee: "2026-2027", enseignant: "NDONG Test", classe: "CM1", niveau: "CM1", eleves }, updatedAt: Date.now() });
    await p.goto(B + "/app/"); await p.waitForSelector(`a[href="#/classe/${id}"]`);
    await p.click(`a[href="#/classe/${id}"]`); await p.waitForSelector("#noteBf");
    ok(/Au Gabon/.test(await p.textContent("#noteBf")) && !(await p.$(`a[href="#/classe/${id}/plans"]`)), "page classe : notes et moyennes, message pour le Gabon, pas de fiches ivoiriennes");
    await p.evaluate((h) => { location.hash = h; }, `#/classe/${id}/bulletins/1`); await p.waitForSelector(".cs-head");
    const t = await texteImprime(p);
    ok(/RÉPUBLIQUE GABONAISE/.test(t) && /Union – Travail – Justice/.test(t) && /PROVINCE ESTUAIRE/.test(t) && /CIRCONSCRIPTION LIBREVILLE 2/.test(t) && !/BURKINA|BÉNIN|COTE D’IVOIRE|IEPP/.test(t),
      "bulletin : République gabonaise, sa devise, province et circonscription");
    await appel(S, `/api/classes/${id}`, "DELETE", { updatedAt: Date.now() });
  } finally { sql("UPDATE users SET pays = 'CI' WHERE id = 'dev:2'"); await nav.close(); fin(); }
})();
