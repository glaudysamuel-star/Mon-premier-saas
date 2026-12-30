// Direction du préscolaire (demande du 28/12/2026) : l'école est « primaire » ou « préscolaire » ; le tableau de bord montre, par trimestre et par domaine,
// le nombre d'enfants Acquis / En cours / Non acquis (aucun nom d'enfant). Comptes dev:3 (directrice), dev:4 et dev:5 (enseignants), base locale.
const { chromium } = require("playwright");
const { B, sql, suite, session, appel, sansLimite } = require("./outils");
const { ok, section, fin } = suite("48-direction-presco");

(async () => {
  const nav = await chromium.launch();
  try {
    sql("DELETE FROM rate"); sql("DELETE FROM membres"); sql("DELETE FROM ecoles");
    sql("DELETE FROM classes WHERE user_id IN ('dev:3', 'dev:4', 'dev:5')"); sql("DELETE FROM sessions WHERE user_id IN ('dev:3', 'dev:4', 'dev:5')"); sql("DELETE FROM users WHERE id IN ('dev:3', 'dev:4', 'dev:5')");
    const D = await session(3), T1 = await session(4), T2 = await session(5); sansLimite();
    const inscrire = (qui, nom, wa, profil) => appel(qui, "/api/me/inscription", "POST", { nom, whatsapp: wa, drena: "Divo", iepp: "Divo 3", secteur: "Boudoukou", cgu: true, typeEcole: "public", profil });
    await inscrire(D, "KOUAMÉ Christelle", "0701010101", "directeur"); await inscrire(T1, "KOUADIO Marie", "0702020202", "enseignant"); await inscrire(T2, "KONAN Jeanne", "0703030303", "enseignant");

    section("École du préscolaire");
    let r = await appel(D, "/api/ecole", "POST", { nom: "EPP Les Palmiers (préscolaire)", drena: "Divo", iepp: "Divo 3", secteur: "Boudoukou", ordre: "prescolaire" });
    ok(r.s === 200 && r.j.ecole.ordre === "prescolaire", "la directrice crée une école du préscolaire");
    const code = r.j.ecole.code;
    r = await appel(D, "/api/ecole", "PUT", { nom: "EPP Les Palmiers (préscolaire)", drena: "Divo", iepp: "Divo 3", secteur: "Boudoukou", ordre: "<script>" });
    ok(r.s === 200 && r.j.ecole.ordre === "primaire", "une valeur inconnue devient « primaire »");
    r = await appel(D, "/api/ecole", "PUT", { nom: "EPP Les Palmiers (préscolaire)", drena: "Divo", iepp: "Divo 3", secteur: "Boudoukou", ordre: "prescolaire" });
    ok(r.j.ecole.ordre === "prescolaire", "elle peut corriger l’ordre de son école");

    for (const T of [T1, T2]) { await appel(T, "/api/ecole/rejoindre", "POST", { code }); for (const m of (await appel(D, "/api/ecole")).j.ecole.demandes) await appel(D, `/api/ecole/membres/${m.id}/accepter`, "POST"); }
    const annee = (() => { const d = new Date(), y = d.getUTCMonth() >= 7 ? d.getUTCFullYear() : d.getUTCFullYear() - 1; return `${y}-${y + 1}`; })(), now = Date.now();
    const classe = (nom, niv, ev) => ({ classe: nom, niveau: niv, annee, eleves: ["e0", "e1", "e2", "e3"].map((id, i) => ({ id, nom: "ENFANT " + i, sexe: i % 2 ? "G" : "F", ajouteLe: now })), presco: { eval: ev } });
    await appel(T1, "/api/classes/prescoGS01", "PUT", { updatedAt: now, data: classe("GS A", "GS", { 1: { e0: { fr1: "A", fr2: "EC" }, e1: { fr1: "A" }, e2: { fr1: "NA", math1: "X", langage: "A" }, inconnu: { fr1: "A" } } }) });
    await appel(T2, "/api/classes/prescoMS01", "PUT", { updatedAt: now, data: classe("MS A", "MS", { 1: { e0: { fr1: "EC" } }, 2: { e1: { aem3: "A" } } }) });

    section("Tableau de bord");
    r = await appel(D, "/api/ecole/tableau");
    const p = r.j.ecole && r.j.ecole.presco;
    ok(r.s === 200 && r.j.etablissement.ordre === "prescolaire", "le tableau s’ouvre et sait que l’école est du préscolaire");
    ok(p && p[1].fr1.A === 2 && p[1].fr1.EC === 1 && p[1].fr1.NA === 1, "1er trimestre, communication orale : 2 acquis, 1 en cours, 1 non acquis (deux classes)");
    ok(p[1].fr2.EC === 1 && p[1].math1.A + p[1].math1.EC + p[1].math1.NA === 0 && !p[1].langage, "une valeur ou une clé inconnue n’est pas comptée");
    ok(p[2].aem3.A === 1 && !p[3], "2e trimestre compté, 3e absent");
    ok(!JSON.stringify(r.j).includes("ENFANT"), "aucun nom d’enfant dans la réponse");

    section("Écran");
    const ctx = await nav.newContext({ viewport: { width: 360, height: 740 }, serviceWorkers: "block" });
    await ctx.addCookies([{ name: D.split("=")[0], value: D.split("=").slice(1).join("="), url: B }]);
    const pg = await ctx.newPage();
    await pg.goto(`${B}/app/?noel=0#/ecole`); await pg.waitForSelector(".page-head h1", { timeout: 60000 });
    ok((await pg.textContent(".page-head")).includes("préscolaire"), "« Mon école · préscolaire »");
    await pg.evaluate(() => { location.hash = "#/ecole/tableau"; }); await pg.waitForSelector("[data-vue]");
    await pg.click('[data-vue="ps1"]'); await pg.waitForSelector("#tbVue .tb-classe");
    const t = await pg.textContent("#tbVue");
    ok(t.includes("Français") && t.includes("Communication orale") && t.includes("Acquis 2 (50 %)") && t.includes("GS A") && t.includes("MS A"), "vue « Préscolaire · 1er trimestre » : école puis chaque classe");
    await pg.evaluate(() => { location.hash = "#/"; }); await pg.waitForTimeout(300);
    sql("DELETE FROM ecoles"); sql("DELETE FROM membres"); await pg.reload(); await pg.evaluate(() => { location.hash = "#/ecole"; }); await pg.waitForSelector("#formEcole");
    await pg.click('[data-ordre="prescolaire"]');
    ok(await pg.getAttribute('[data-ordre="prescolaire"]', "aria-checked") === "true", "formulaire de création : choix « Préscolaire »");
    await ctx.close();
  } finally {
    sql("DELETE FROM classes WHERE user_id IN ('dev:3', 'dev:4', 'dev:5')"); sql("DELETE FROM membres"); sql("DELETE FROM ecoles"); await nav.close(); fin();
  }
})();
