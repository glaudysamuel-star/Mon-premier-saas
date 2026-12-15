// Contre le partage d'un compte entre collègues : au plus 2 classes par compte (l'admin peut en accorder plus),
// et un seul nom d'enseignant sur toutes les fiches, celui de la première classe, fixé à la première impression ou à la 2e classe.
// Comptes : dev:1 super-administrateur, dev:7 enseignant (remis à zéro ici). Ne dépend d'aucun autre test.
const { chromium } = require("playwright");
const { B, J, sleep, sql, suite, session, appel, page, largeur } = require("./outils");
const { ok, section, fin } = suite("17-classes");

(async () => {
  const nav = await chromium.launch();
  try {
    const A = await session(1), E = await session(7);
    const now = Date.now();
    const remettre = () => {
      sql("DELETE FROM rate"); sql("DELETE FROM classes WHERE user_id = 'dev:7'");
      sql(`UPDATE users SET nom = 'KOUADIO Marie', whatsapp = '+2250700000007', cgu_at = ${now}, essai_fin = ${now + 5 * J}, abonne_jusqua = NULL, profil = 'enseignant', role = 'user', suspendu = 0,
        drena = 'Abidjan 3', iepp = 'Yopougon 2', secteur = 'Niangon', nom_fiches = NULL, classes_max = NULL, avis_jamais = 1 WHERE id = 'dev:7'`);
    };
    remettre();
    const annee = (() => { const d = new Date(); const y = d.getUTCMonth() >= 7 ? d.getUTCFullYear() : d.getUTCFullYear() - 1; return `${y}-${y + 1}`; })();
    const avant = annee.replace(/\d{4}/g, (y) => String(+y - 1));
    const classe = (enseignant, nom = "CE1 B", an = annee) => ({ classe: nom, niveau: "CE1", ecole: "EPP Les Flamboyants", enseignant, annee: an,
      eleves: [["KONAN Paul", "G"], ["DIARRA Fanta", "F"]].map(([n, sexe], i) => ({ id: "e" + i, nom: n, sexe, ajouteLe: now })) });
    const mettre = (id, ens, nom, an) => appel(E, `/api/classes/${id}`, "PUT", { data: classe(ens, nom, an), updatedAt: Date.now() });
    const nomStocke = (id) => JSON.parse(sql(`SELECT data FROM classes WHERE id = '${id}'`)[0].data).enseignant;

    section("Limite de 2 classes (serveur)");
    let r = await appel(E, "/api/classes");
    ok(r.j.nomFiches === null && r.j.classesMax === 2, "compte sans classe : 2 classes autorisées, nom pas encore fixé");
    r = await mettre("classeUnAAAA", "KOUADIO Marie");
    ok(r.s === 200 && r.j.nomFiches === null, "1re classe : enregistrée, nom pas encore fixé (corrigeable)");
    r = await mettre("classeUnAAAA", "KOUADIO Marie Ange");
    ok(r.s === 200 && nomStocke("classeUnAAAA") === "KOUADIO Marie Ange", "tant qu'il n'y a qu'une classe et aucune impression, le nom se corrige");
    r = await mettre("classeDeuxBB", "KONAN Paul", "CE2 A");
    ok(r.s === 200 && r.j.nomFiches === "KOUADIO Marie Ange" && nomStocke("classeDeuxBB") === "KOUADIO Marie Ange",
      "2e classe : le nom de la 1re classe est repris, même si un autre nom est envoyé");
    r = await mettre("classeTroisC", "YAO Koffi", "CM1 C");
    ok(r.s === 409 && r.j.code === "limite_classes" && /2 classes pour cette année/.test(r.j.error) && /WhatsApp/.test(r.j.error) && r.j.existe === false, "3e classe de l'année : refusée par le serveur, message clair (WhatsApp)");
    ok(sql("SELECT COUNT(*) AS n FROM classes WHERE id = 'classeTroisC'")[0].n === 0, "la 3e classe n'est pas enregistrée");
    r = await mettre("classeUnAAAA", "YAO Koffi");
    ok(r.s === 200 && nomStocke("classeUnAAAA") === "KOUADIO Marie Ange", "changer le nom dans une classe : le serveur remet le nom fixé");
    r = await appel(E, "/api/classes");
    ok(r.j.nomFiches === "KOUADIO Marie Ange" && r.j.classes.every((c) => c.deleted || c.data.enseignant === "KOUADIO Marie Ange"), "la liste des classes renvoie le même nom partout");
    await appel(E, "/api/classes/classeDeuxBB", "DELETE", { updatedAt: Date.now() });
    ok((await mettre("classeTroisC", "YAO Koffi", "CM1 C")).s === 200, "une classe supprimée libère une place");
    ok((await mettre("classeDeuxBB", "KONAN Paul", "CE2 A")).s === 409, "recréer la classe supprimée compte comme une nouvelle classe : refusé");

    section("Classes des années passées (historique)");
    remettre();
    await mettre("classeAvantA", "KOUADIO Marie", "CE1 A", avant);
    await mettre("classeAvantB", "KOUADIO Marie", "CE2 A", avant);
    ok((await mettre("classeUnAAAA", "KOUADIO Marie")).s === 200 && (await mettre("classeDeuxBB", "KOUADIO Marie", "CE2 B")).s === 200,
      `2 classes de ${avant} gardées : 2 classes de ${annee} restent possibles`);
    ok((await mettre("classeTroisC", "KOUADIO Marie", "CM1 C")).s === 409, `une 3e classe de ${annee} : refusée`);
    r = await mettre("classeAvantA", "KOUADIO Marie", "CE1 A", annee);
    ok(r.s === 409 && r.j.existe === true && JSON.parse(sql("SELECT data FROM classes WHERE id = 'classeAvantA'")[0].data).annee === avant,
      "remettre une classe d'une année passée à l'année en cours compte comme une nouvelle classe : refusé, la classe garde son année");
    ok((await mettre("classeAvantB", "KOUADIO Marie", "CE2 A", avant)).s === 200, "une classe d'une année passée se modifie toujours");
    r = await appel(A, "/api/admin/utilisateurs/dev%3A7");
    ok(r.j.classesAnnee === 2 && r.j.classes === 4, "admin : 2 classes cette année, 4 en tout");

    section("Nom fixé à la première impression");
    remettre();
    await mettre("classeSeuleA", "TRAORÉ Awa");
    r = await appel(E, "/api/impressions", "POST", { type: "aser" });
    ok(r.j.peutImprimer && r.j.nomFiches === "TRAORÉ Awa", "première impression : le nom de la classe est fixé pour toutes les fiches");
    await mettre("classeSeuleA", "BAMBA Issa");
    ok(nomStocke("classeSeuleA") === "TRAORÉ Awa", "après l'impression, le nom ne change plus (même avec une seule classe)");
    await appel(E, "/api/me/profil", "POST", { nom: "DIARRA Fanta", whatsapp: "0700000007" });
    await mettre("classeSeuleA", "DIARRA Fanta");
    ok(nomStocke("classeSeuleA") === "TRAORÉ Awa" && (await appel(E, "/api/me")).j.user.nomFiches === "TRAORÉ Awa", "changer le nom du compte ne change pas le nom des fiches");
    sql("UPDATE users SET nom = 'KOUADIO Marie' WHERE id = 'dev:7'");

    section("Administration");
    ok((await appel(E, "/api/admin/utilisateurs/dev%3A7/classes", "POST", { max: 5, nomFiches: "X", motif: "test" })).s === 403, "un enseignant ne peut pas changer sa limite");
    r = await appel(A, "/api/admin/utilisateurs/dev%3A7/classes", "POST", { max: 0, nomFiches: "", motif: "" });
    ok(r.s === 400 && r.j.erreurs.max && r.j.erreurs.nomFiches && r.j.erreurs.motif, "admin : nombre, nom et motif vérifiés");
    r = await appel(A, "/api/admin/utilisateurs/dev%3A7/classes", "POST", { max: 3, nomFiches: "TRAORÉ Awa Bintou", motif: "Double flux, confirmé par le directeur" });
    ok(r.s === 200 && sql("SELECT classes_max, nom_fiches FROM users WHERE id = 'dev:7'")[0].classes_max === 3, "admin : 3 classes accordées et nom corrigé");
    ok(sql("SELECT action FROM journal_admin ORDER BY id DESC LIMIT 1")[0].action === "utilisateur:classes", "action notée au journal");
    await mettre("classeDeuxBB", "X"); await mettre("classeTroisC", "Y");
    ok(nomStocke("classeTroisC") === "TRAORÉ Awa Bintou" && (await mettre("classeQuatre", "Z")).s === 409, "avec 3 classes accordées : la 3e passe, la 4e est refusée ; le nom corrigé s'applique");
    const pa = await page(nav, "ordinateur", A);
    await pa.goto(`${B}/admin/#/utilisateurs/dev%3A7`); await pa.waitForSelector("#regClasses");
    ok(/3 cette année\s*sur 3 autorisées/.test(await pa.textContent("main")) && /TRAORÉ Awa Bintou/.test(await pa.textContent("main")), "fiche de l'utilisateur : classes autorisées et nom sur les fiches");

    section("Dans l'application");
    remettre();
    await mettre("classeUnAAAA", "KOUADIO Marie");
    const p = await page(nav, "telephone", E);
    await p.goto(`${B}/app/`); await p.waitForSelector('a[href="#/classe/classeUnAAAA"]');
    await p.goto(`${B}/app/#/classe/classeUnAAAA`); await p.waitForSelector("#niveau");
    ok(await p.$('[data-k="enseignant"]') && /première impression/.test(await p.textContent("#view")), "1re classe, rien d'imprimé : le nom se modifie, avec un avertissement");
    await p.goto(`${B}/app/#/`); await p.waitForSelector("#newClass");
    await p.click("#newClass"); await p.waitForSelector("#niveau");
    ok(await p.$eval("#nomFixe", (e) => e.readOnly && e.value === "KOUADIO Marie") && !(await p.$('[data-k="enseignant"]')), "2e classe : le nom de la 1re classe, sans pouvoir le changer");
    ok(/WhatsApp/.test(await p.textContent("#view")) && await largeur(p) <= 360, "un lien WhatsApp pour corriger une erreur ; rien ne dépasse");
    await p.goto(`${B}/app/#/`); await p.waitForSelector("#newClass");
    await p.click("#newClass"); await p.waitForSelector("#limTitre");
    ok(/2 classes par année au maximum/.test(await p.textContent("#limTitre")) && await p.isVisible(".sheet a.wa") && /propre compte/.test(await p.textContent(".sheet")),
      "3e classe : message « 2 classes par année au maximum », chaque collègue crée son compte, lien WhatsApp");
    const nb = await p.evaluate(() => Object.values(state.store.classes).filter((c) => !c.deleted).length);
    ok(nb === 2 && p.url().endsWith("#/"), "aucune 3e classe créée");
    await p.click("#limOk");
    await p.waitForFunction(() => /Enregistré/.test(document.querySelector("#sync")?.textContent || ""), null, { timeout: 15000 }).catch(() => {});
    // Classe ajoutée sans passer par le bouton (hors connexion, ancien téléphone…) : refusée par le serveur, retirée du téléphone
    await p.evaluate(() => { state.store.classes.classeEnTropX = { id: "classeEnTropX", updatedAt: Date.now(), deleted: false, data: { classe: "CM2 A", enseignant: "YAO Koffi", eleves: [] } }; markDirty("classeEnTropX"); sync(); });
    await p.waitForSelector("#limTitre", { timeout: 10000 }).catch(() => {});
    ok(await p.isVisible("#limTitre") && await p.evaluate(() => !state.store.classes.classeEnTropX && !state.store.dirty.includes("classeEnTropX")),
      "classe en trop refusée par le serveur : retirée du téléphone, message affiché, la synchronisation continue");
    ok(p.erreurs.length === 0, "aucune erreur JavaScript");
  } finally {
    await nav.close();
    fin();
  }
})();
