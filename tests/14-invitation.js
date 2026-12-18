// Lien d'invitation envoyé sur WhatsApp : …/app/?ecole=EC-XXXXXX (enseignants) et …/app/?secteur=SC-XXXXXX (directeurs).
// Le directeur qui touche son propre lien, l'enseignant déjà inscrit, le nouvel enseignant (connexion puis inscription),
// le visiteur pas connecté, le mauvais profil, le code changé, le lien de parrainage gardé, le lien du conseiller.
// Comptes : dev:3 directeur, dev:4 enseignant inscrit, dev:5 nouvel enseignant, dev:6 conseiller. Ne dépend d'aucun autre test.
const { chromium } = require("playwright");
const { B, sql, suite, session, appel, remiseAZero, sansLimite, page, largeur } = require("./outils");
const { ok, section, fin } = suite("14-invitation");

(async () => {
  const nav = await chromium.launch();
  try {
    remiseAZero();
    sql("DELETE FROM rattachements"); sql("DELETE FROM secteurs"); sql("DELETE FROM membres"); sql("DELETE FROM ecoles");
    const ids = "'dev:3', 'dev:4', 'dev:5', 'dev:6'";
    sql(`DELETE FROM sessions WHERE user_id IN (${ids})`); sql(`DELETE FROM classes WHERE user_id IN (${ids})`); sql(`DELETE FROM users WHERE id IN (${ids})`);
    const D = await session(3), T = await session(4), N = await session(5), C = await session(6);
    sansLimite();
    const inscrire = (qui, nom, wa, profil) => appel(qui, "/api/me/inscription", "POST", { nom, whatsapp: wa, drena: "Divo", iepp: "Divo 3", secteur: "Boudoukou", cgu: true, typeEcole: "public", profil });
    await inscrire(D, "KONAN Paul", "0701010101", "directeur");
    await inscrire(T, "KOUADIO Marie", "0702020202", "enseignant");
    await inscrire(C, "BAMBA Issa", "0706060606", "conseiller");
    const code = (await appel(D, "/api/ecole", "POST", { nom: "EPP Les Flamboyants", drena: "Divo", iepp: "Divo 3", secteur: "Boudoukou" })).j.ecole.code;
    const lien = `${B}/app/?ecole=${code}`;
    const invitation = (p) => p.evaluate(() => localStorage.getItem("ficheo:invitation"));

    section("Le lien envoyé par le directeur");
    const pd = await page(nav, "telephone", D);
    await pd.goto(B + "/app/#/ecole"); await pd.waitForSelector("#codeEcole");
    const wa = decodeURIComponent(await pd.getAttribute("a.wa", "href"));
    ok(wa.includes(`/app/?ecole=${code}`) && /Demander à rejoindre cette école/.test(wa) && wa.includes(code), "le message WhatsApp contient le lien avec le code, et dit quoi toucher");
    await pd.goto(lien); await pd.waitForSelector(".alert-info b");
    ok(/C’est le lien de votre école/.test(await pd.textContent("#view")) && pd.url().endsWith("/app/#/rejoindre"), "le directeur touche son propre lien : « c’est le lien de votre école, il est pour vos enseignants »");
    ok(/propre téléphone/.test(await pd.textContent("#view")) && await invitation(pd) === null, "il explique que chaque enseignant l’ouvre sur son téléphone ; l’invitation est oubliée");
    await pd.goto(B + "/app/#/"); await pd.waitForSelector("#carteEcole");
    ok(pd.url().endsWith("#/"), "ensuite, l’accueil s’ouvre normalement");

    section("Enseignant déjà inscrit");
    const pt = await page(nav, "telephone", T);
    await pt.goto(lien); await pt.waitForSelector("#demanderInv");
    ok(/EPP Les Flamboyants/.test(await pt.textContent(".apercu-ecole")) && /KONAN Paul/.test(await pt.textContent(".apercu-ecole")), "la page « Rejoindre une école » montre l’école et le directeur");
    ok(/Jamais les noms ni les notes/.test(await pt.textContent(".apercu-ecole")) && await largeur(pt) <= 360, "elle dit ce que verra le directeur ; sans débordement");
    await pt.click("#demanderInv"); await pt.waitForSelector("#demandeEnvoyee");
    let e = (await appel(D, "/api/ecole")).j.ecole;
    ok(e.demandes.length === 1 && e.demandes[0].nom === "KOUADIO Marie", "un seul appui : la demande arrive chez le directeur");
    ok(await invitation(pt) === null, "invitation oubliée après la demande");
    await pt.goto(lien); await pt.waitForSelector(".alert-info b");
    ok(/Demande envoyée à EPP Les Flamboyants/.test(await pt.textContent("#view")), "lien touché une 2e fois : « demande envoyée », pas de doublon");
    ok(pt.erreurs.length === 0 && pd.erreurs.length === 0, "aucune erreur JavaScript");

    section("Nouvel enseignant : connexion puis inscription");
    const pv = await page(nav, "telephone");
    await pv.goto(lien); await pv.waitForSelector("#invitationLogin");
    ok(/Invitation de votre école/.test(await pv.textContent("#invitationLogin")) && !pv.url().includes("ecole="), "pas connecté : la page de connexion annonce l’invitation ; le code est retiré de l’adresse");
    ok(JSON.parse(await invitation(pv)).code === code, "le code est gardé sur le téléphone pendant la connexion");
    const pn = await page(nav, "telephone", N);
    await pn.goto(lien); await pn.waitForSelector("#bienvenue");
    ok(/Vous êtes invité à rejoindre une école/.test(await pn.textContent("#invitation")) && await pn.getAttribute('[data-profil="enseignant"]', "aria-checked") === "true", "inscription : invitation annoncée, profil enseignant choisi");
    await pn.fill("input[name=nom]", "TRAORÉ Awa"); await pn.fill("input[name=whatsapp]", "0703030303");
    await pn.fill("input[name=drena]", "Divo"); await pn.fill("input[name=iepp]", "Divo 3"); await pn.fill("input[name=secteur]", "Boudoukou");
    await pn.check("input[name=cgu]"); await pn.click('[data-type-ecole="public"]'); await pn.click("#bienvenue button[type=submit]");
    await pn.waitForSelector("#demanderInv");
    ok(pn.url().endsWith("#/rejoindre"), "après l’inscription, la page « Rejoindre une école » s’ouvre toute seule");
    await pn.click("#demanderInv"); await pn.waitForSelector("#demandeEnvoyee");
    ok((await appel(D, "/api/ecole")).j.ecole.demandes.length === 2, "sa demande arrive aussi chez le directeur");
    ok(pn.erreurs.length === 0, "aucune erreur JavaScript");

    section("Cas particuliers");
    const pp = await page(nav, "telephone");
    await pp.goto(`${B}/app/?p=ABC234&ecole=${code}`); await pp.waitForSelector("#invitationLogin");
    ok(JSON.parse(await pp.evaluate(() => localStorage.getItem("ficheo:parrain"))).code === "ABC234" && JSON.parse(await invitation(pp)).code === code, "lien de parrainage et invitation dans la même adresse : les deux sont gardés");
    await pp.goto(`${B}/app/?ecole=n'importe<quoi>`); await pp.waitForSelector("#view");
    ok(JSON.parse(await invitation(pp)).code === code, "code invalide dans l’adresse : ignoré");
    const pc = await page(nav, "telephone", C);
    await pc.goto(lien); await pc.waitForSelector("#oublierInv");
    ok(/Ce lien sert aux enseignants/.test(await pc.textContent("#view")) && /Conseiller pédagogique/.test(await pc.textContent("#view")), "un conseiller qui touche le lien d’une école : explication et lien vers Mon compte");
    await pc.click("#oublierInv"); await pc.waitForFunction(() => location.hash === "#/");
    ok(await invitation(pc) === null, "« Fermer cette invitation » l’oublie");
    const ancien = code;
    await appel(D, "/api/ecole/code", "POST");
    sql("DELETE FROM membres WHERE user_id = 'dev:4'");
    await pt.goto(`${B}/app/?ecole=${ancien}`); await pt.waitForSelector(".alert-error");
    ok(/Aucune école ne correspond/.test(await pt.textContent("#view")) && /nouveau lien/.test(await pt.textContent("#view")), "code changé par le directeur : message clair, demander le nouveau lien");

    section("Lien du conseiller pour les directeurs");
    const sc = (await appel(C, "/api/secteur", "POST", { nom: "Boudoukou", drena: "Divo", iepp: "Divo 3" })).j.secteur.code;
    const pcs = await page(nav, "telephone", C);
    await pcs.goto(B + "/app/#/secteur"); await pcs.waitForSelector("#codeSecteur");
    ok(decodeURIComponent(await pcs.getAttribute("a.wa", "href")).includes(`/app/?secteur=${sc}`), "le message WhatsApp du conseiller contient le lien du secteur");
    await pt.goto(`${B}/app/?secteur=${sc}`); await pt.waitForSelector("#oublierInv");
    ok(/Ce lien sert aux directeurs/.test(await pt.textContent("#view")), "un enseignant qui touche le lien du secteur : explication");
    await pd.goto(`${B}/app/?secteur=${sc}`); await pd.waitForSelector("#demanderInv");
    ok(/Secteur Boudoukou/.test(await pd.textContent(".apercu-ecole")) && /BAMBA Issa/.test(await pd.textContent(".apercu-ecole")), "le directeur voit le secteur et le conseiller");
    await pd.click("#demanderInv"); await pd.waitForSelector("#demandeEnvoyee");
    ok((await appel(C, "/api/secteur")).j.secteur.demandes.length === 1, "sa demande arrive chez le conseiller");
    await pcs.goto(`${B}/app/?secteur=${sc}`); await pcs.waitForSelector(".alert-info b");
    ok(/C’est le lien de votre secteur/.test(await pcs.textContent("#view")), "le conseiller touche son propre lien : explication");
    ok(pd.erreurs.length === 0 && pt.erreurs.length === 0 && pc.erreurs.length === 0 && pcs.erreurs.length === 0, "aucune erreur JavaScript");
  } catch (e) {
    ok(false, "erreur inattendue : " + (e.stack || e.message));
  } finally {
    await nav.close();
    fin();
  }
})();
