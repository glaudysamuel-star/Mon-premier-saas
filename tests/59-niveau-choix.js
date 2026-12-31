// Classe sans niveau : choix « Primaire ou Préscolaire ? » en deux gros boutons, puis la classe ou la section ;
// le niveau est enregistré comme avec la liste « Niveau ». Compte dev:2. Ne dépend d'aucun autre test.
const { chromium } = require("playwright");
const { B, appel, session, remiseAZero, page, suite } = require("./outils");
const { ok, section, fin } = suite("59-niveau-choix");

(async () => {
  const nav = await chromium.launch();
  try {
    remiseAZero();
    const S = await session(2);
    await appel(S, "/api/me/inscription", "POST", { nom: "Exemple fictif", whatsapp: "0708080808", drena: "Exemple", iepp: "Exemple 1", secteur: "Exemple", cgu: true, profil: "enseignant", typeEcole: "public" }); // (base neuve)
    for (const c of (await appel(S, "/api/classes")).j.classes.filter((c) => !c.deleted)) await appel(S, `/api/classes/${c.id}`, "DELETE", { updatedAt: Date.now() });
    const id1 = "ncA" + Date.now().toString(36), id2 = "ncB" + Date.now().toString(36);
    await appel(S, `/api/classes/${id1}`, "PUT", { data: { ecole: "EPP Exemple", annee: "2026-2027", eleves: [], classe: "" }, updatedAt: Date.now() });
    await appel(S, `/api/classes/${id2}`, "PUT", { data: { ecole: "EPP Exemple", annee: "2026-2027", eleves: [], classe: "" }, updatedAt: Date.now() });
    const p = await page(nav, "telephone", S);
    await p.goto(`${B}/app/`); await p.waitForSelector(`a[href="#/classe/${id1}"]`);

    section("Préscolaire");
    await p.goto(`${B}/app/#/classe/${id1}`); await p.waitForSelector("#ncChoix");
    ok(await p.isVisible("[data-partie='primaire']") && await p.isVisible("[data-partie='presco']"), "classe sans niveau : deux gros boutons « Primaire » et « Préscolaire »");
    await p.click("[data-partie='presco']");
    ok((await p.$$("[data-nc]")).length === 3 && /Moyenne section/.test(await p.textContent("#ncChoix")), "Préscolaire : petite, moyenne et grande section");
    await p.click("[data-nc='MS']"); await p.waitForTimeout(2500);
    let d = (await appel(S, "/api/classes")).j.classes.find((c) => c.id === id1).data;
    ok(d.niveau === "MS" && !(await p.$("#ncChoix")), "moyenne section enregistrée ; le choix disparaît");

    section("Primaire");
    await p.goto(`${B}/app/#/classe/${id2}`); await p.waitForSelector("#ncChoix");
    await p.click("[data-partie='primaire']");
    ok((await p.$$("[data-nc]")).length === 6, "Primaire : CP1 à CM2");
    await p.click("#ncRetour"); await p.click("[data-partie='primaire']");
    await p.click("[data-nc='CE2']"); await p.waitForTimeout(2500);
    d = (await appel(S, "/api/classes")).j.classes.find((c) => c.id === id2).data;
    ok(d.niveau === "CE2" && await p.inputValue("#niveau") === "CE2" && !(await p.$("#ncChoix")), "CE2 enregistré, la liste « Niveau » le montre");
    await p.goto(`${B}/app/#/`); await p.goto(`${B}/app/#/classe/${id2}`); await p.waitForSelector("#niveau");
    ok(!(await p.$("#ncChoix")), "classe avec un niveau : plus de question");
  } catch (e) { ok(false, "erreur : " + e.message); }
  finally { await nav.close(); fin(); }
})();
