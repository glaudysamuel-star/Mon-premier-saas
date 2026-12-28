// Liste du personnel (demande du 28/12/2026) : le directeur tape ses enseignants (nom, classe, WhatsApp) et les invite ;
// l'enseignant inscrit avec ce numéro rejoint l'école d'un geste. Comptes dev:3 (directeur), dev:4, dev:5, dev:6, base locale.
const { chromium } = require("playwright");
const { B, sql, suite, session, appel, sansLimite } = require("./outils");
const { ok, section, fin } = suite("49-personnel");
const IDS = "('dev:3', 'dev:4', 'dev:5', 'dev:6')";

(async () => {
  const nav = await chromium.launch();
  try {
    sql("DELETE FROM rate"); sql("DELETE FROM membres"); sql("DELETE FROM personnel"); sql("DELETE FROM ecoles");
    sql(`DELETE FROM classes WHERE user_id IN ${IDS}`); sql(`DELETE FROM sessions WHERE user_id IN ${IDS}`); sql(`DELETE FROM users WHERE id IN ${IDS}`);
    const D = await session(3), T1 = await session(4), T2 = await session(5), D2 = await session(6); sansLimite();
    const inscrire = (qui, nom, wa, profil) => appel(qui, "/api/me/inscription", "POST", { nom, whatsapp: wa, drena: "Divo", iepp: "Divo 3", secteur: "Boudoukou", cgu: true, typeEcole: "public", profil });
    await inscrire(D, "KONAN Paul", "0701010101", "directeur"); await inscrire(D2, "BAMBA Issa", "0704040404", "directeur");
    const code = (await appel(D, "/api/ecole", "POST", { nom: "EPP Les Flamboyants", drena: "Divo", iepp: "Divo 3", secteur: "Boudoukou" })).j.ecole.code;
    await appel(D2, "/api/ecole", "POST", { nom: "EPP Autre", drena: "Divo", iepp: "Divo 3", secteur: "Boudoukou" });

    section("Le directeur tape sa liste");
    let r = await appel(D, "/api/ecole/personnel", "POST", { nom: "KOUADIO Marie", classe: "CE1 A", whatsapp: "07 02 02 02 02" });
    let l = r.j.ecole && r.j.ecole.personnel;
    ok(r.s === 200 && l.length === 1 && l[0].whatsapp === "+2250702020202" && l[0].statut === "invite", "ajout : numéro mis au bon format, « pas encore sur Fichéo »");
    r = await appel(D, "/api/ecole/personnel", "POST", { nom: "<b>", classe: "", whatsapp: "123" });
    ok(r.s === 400 && r.j.erreurs.nom && r.j.erreurs.whatsapp, "nom et numéro incorrects refusés");
    r = await appel(D, "/api/ecole/personnel", "POST", { nom: "Autre", whatsapp: "0702020202" });
    ok(r.s === 409, "le même numéro deux fois : refusé");
    r = await appel(D, "/api/ecole/personnel", "POST", { nom: "KONAN Jeanne", classe: "CM2", whatsapp: "" });
    ok(r.s === 200 && r.j.ecole.personnel.length === 2, "une ligne sans numéro est acceptée");
    const jeanne = r.j.ecole.personnel.find((x) => x.nom === "KONAN Jeanne"), marie = r.j.ecole.personnel.find((x) => x.nom === "KOUADIO Marie");
    r = await appel(D, `/api/ecole/personnel/${jeanne.id}`, "PUT", { nom: "KONAN Jeanne", classe: "CM2 B", whatsapp: "0703030303" });
    ok(r.s === 200 && r.j.ecole.personnel.find((x) => x.id === jeanne.id).classe === "CM2 B", "modification d’une ligne");
    r = await appel(D2, `/api/ecole/personnel/${jeanne.id}`, "DELETE");
    ok(r.s === 404, "un autre directeur ne peut pas toucher à la liste");
    r = await appel(T1, "/api/ecole/personnel", "POST", { nom: "Pirate" });
    ok(r.s === 403, "un enseignant ne peut pas écrire dans la liste");

    section("L’enseignant rejoint l’école");
    await inscrire(T1, "KOUADIO Marie", "0702020202", "enseignant");
    ok((await appel(D, "/api/ecole")).j.ecole.personnel.find((x) => x.id === marie.id).statut === "inscrit", "inscrit avec ce numéro : « inscrit, pas encore dans l’école »");
    r = await appel(T1, "/api/ecole");
    ok(r.j.invitations.length === 1 && r.j.invitations[0].ecole === "EPP Les Flamboyants", "l’enseignante voit l’invitation de son école");
    r = await appel(T1, `/api/ecole/invitations/${jeanne.id}/accepter`, "POST");
    ok(r.s === 404, "on ne peut pas prendre l’invitation d’un autre numéro");
    r = await appel(T1, `/api/ecole/invitations/${marie.id}/accepter`, "POST");
    ok(r.s === 200 && r.j.adhesion.statut === "accepte" && !r.j.invitations.length, "un geste : elle est membre, sans accord du directeur");
    ok((await appel(D, "/api/ecole")).j.ecole.personnel.find((x) => x.id === marie.id).statut === "membre", "le directeur la voit « a rejoint l’école »");
    await inscrire(T2, "KONAN Jeanne", "0703030303", "enseignant");
    r = await appel(T2, "/api/ecole/rejoindre", "POST", { code });
    ok(r.s === 200 && r.j.adhesion.statut === "accepte", "avec le code : un numéro de la liste est accepté tout de suite");
    const v = (await appel(D, "/api/ecole")).j.ecole.verification;
    ok(v.verifiee, "deux enseignants de la liste : l’école est vérifiée");
    await appel(T2, "/api/ecole/quitter", "POST"); sql("DELETE FROM personnel WHERE whatsapp = '+2250703030303'");
    r = await appel(T2, "/api/ecole/rejoindre", "POST", { code });
    ok(r.j.adhesion.statut === "en_attente", "hors de la liste : demande en attente, comme avant");

    section("Écrans");
    const ctx = await nav.newContext({ viewport: { width: 360, height: 740 }, serviceWorkers: "block" });
    await ctx.addCookies([{ name: D.split("=")[0], value: D.split("=").slice(1).join("="), url: B }]);
    const pg = await ctx.newPage();
    await pg.goto(`${B}/app/?noel=0#/ecole`); await pg.waitForSelector("#cartePersonnel", { timeout: 60000 });
    await pg.fill("#formPersonnel [name=nom]", "KONE Ali"); await pg.fill("#formPersonnel [name=classe]", "CP1"); await pg.fill("#formPersonnel [name=whatsapp]", "0505050505");
    await pg.click("#pe-ok"); await pg.waitForFunction(() => document.querySelector("#cartePersonnel").textContent.includes("KONE Ali"));
    const t = await pg.textContent("#cartePersonnel");
    ok(t.includes("A rejoint l’école ✓") && t.includes("Pas encore sur Fichéo"), "carte « Personnel de l’école » : ajout et statuts");
    const lien = await pg.getAttribute("#cartePersonnel a.wa", "href");
    ok(lien.startsWith("https://wa.me/2250505050505?text=") && decodeURIComponent(lien).includes(code), "« Inviter » ouvre WhatsApp vers ce numéro, avec le lien de l’école");
    await pg.evaluate(() => { location.hash = "#/ecole/personnel/fiche"; }); await pg.waitForSelector("#fiche table");
    const f = await pg.textContent("#fiche");
    ok(f.includes("LISTE DU PERSONNEL ENSEIGNANT") && f.includes("KOUADIO Marie") && f.includes("CP1"), "fiche « Liste du personnel » à imprimer");
    await ctx.close();
    const c2 = await nav.newContext({ viewport: { width: 360, height: 740 }, serviceWorkers: "block" });
    sql("DELETE FROM membres WHERE user_id = 'dev:5'"); sql(`INSERT INTO personnel (id, ecole_id, nom, classe, whatsapp, cree_le) SELECT 'pe_00000000000000000049', id, 'KONAN Jeanne', 'CM2', '+2250703030303', 1 FROM ecoles WHERE directeur_id = 'dev:3'`);
    await c2.addCookies([{ name: T2.split("=")[0], value: T2.split("=").slice(1).join("="), url: B }]);
    const p2 = await c2.newPage(); await p2.goto(`${B}/app/?noel=0#/compte`); await p2.waitForSelector("[data-inv]", { timeout: 60000 });
    await p2.click("[data-inv]"); await p2.waitForFunction(() => document.body.textContent.includes("Vous êtes membre de"));
    ok(true, "côté enseignant : bouton « Rejoindre » dans Mon compte, puis membre");
    await c2.close();
  } finally {
    sql(`DELETE FROM classes WHERE user_id IN ${IDS}`); sql("DELETE FROM membres"); sql("DELETE FROM personnel"); sql("DELETE FROM ecoles"); await nav.close(); fin();
  }
})();
