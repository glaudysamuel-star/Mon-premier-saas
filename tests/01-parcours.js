// Parcours de bout en bout, sur téléphone (360 px) puis sur ordinateur (1280 px) :
// connexion, inscription (avec erreurs), classe et élèves, hors connexion, ASER, plan de session,
// fiche de réflexion, impression pendant l'essai, Mon compte, export, site public.
const { chromium } = require("playwright");
const { B, J, sleep, sql, suite, session, appel, remiseAZero, page, largeur, texteImprime, policesImprimees } = require("./outils");
const { ok, section, fin } = suite("01-parcours");

(async () => {
  const nav = await chromium.launch();
  try {
    // ---------- Site public ----------
    section("Site public");
    const pub = await page(nav, "telephone");
    for (const chemin of ["/", "/tarifs", "/faq", "/installer", "/contact", "/cgu", "/cgv", "/confidentialite", "/mentions-legales", "/cookies"]) {
      const r = await pub.goto(B + chemin);
      ok(r.status() === 200 && (await largeur(pub)) <= 360, `page ${chemin} : affichée, sans débordement sur téléphone`);
    }
    const r404 = await pub.goto(B + "/page-qui-n-existe-pas");
    ok(r404.status() === 404 && /introuvable/i.test(await pub.textContent("body")), "adresse inconnue : page 404 claire");
    ok(pub.erreurs.length === 0, "site public : aucune erreur JavaScript " + pub.erreurs.join(" | "));

    // ---------- Écran de connexion ----------
    section("Connexion");
    const lg = await page(nav, "telephone");
    await lg.goto(B + "/app/");
    await lg.waitForSelector("#devLogin");
    ok(true, "écran de connexion affiché");
    await lg.click("#devLogin");
    await lg.waitForSelector(".page-head, #bienvenue", { timeout: 10000 });
    ok(true, "connexion : l'application s'ouvre");
    await lg.context().close();

    for (const appareil of ["telephone", "ordinateur"]) {
      section(`Parcours enseignant — ${appareil}`);
      remiseAZero();
      sql("DELETE FROM classes WHERE user_id = 'dev:2'");
      sql("UPDATE users SET nom = NULL, whatsapp = NULL, cgu_at = NULL, essai_fin = NULL, source = NULL, drena = NULL, iepp = NULL, secteur = NULL, type_ecole = NULL WHERE id = 'dev:2'");
      const cookie = await session(2);
      const p = await page(nav, appareil, cookie);
      await p.addInitScript(() => { window.print = () => { window.__imprime = (window.__imprime || 0) + 1; }; });

      // Inscription : champs vides, numéro faux, puis correct
      await p.goto(B + "/app/");
      await p.waitForSelector("#bienvenue");
      await p.fill("[name=nom]", "");
      await p.click("#bienvenue button[type=submit]"); await sleep(500);
      const errVides = await p.$$eval(".err:not([hidden])", (e) => e.map((x) => x.textContent));
      ok(errVides.length >= 2, `inscription vide : ${errVides.length} message(s) clair(s) (${errVides.join(" / ").slice(0, 90)}…)`);
      ok(await p.isVisible("#f-drena .err:not([hidden])") && await p.isVisible("#f-iepp .err:not([hidden])") && await p.isVisible("#f-secteur .err:not([hidden])"), "inscription : DRENA, inspection et secteur pédagogique demandés");
      await p.fill("[name=nom]", "YAO Koffi"); await p.fill("[name=whatsapp]", "12 34"); await p.check("[name=cgu]");
      await p.fill("[name=drena]", "Divo"); await p.fill("[name=iepp]", "Divo 3"); await p.fill("[name=secteur]", "Boudoukou");
      await p.click("#bienvenue button[type=submit]"); await sleep(500);
      ok((await p.textContent("#bienvenue")).includes("01, 05 ou 07"), "numéro WhatsApp faux : refusé avec un exemple");
      await p.fill("[name=whatsapp]", "07 12 34 56 78");
      await p.click("#bienvenue button[type=submit]"); await sleep(500);
      ok(await p.isVisible("#typeEcoleErr") && /publique ou privée/.test(await p.textContent("#typeEcoleErr")), "inscription : le type d'école (publique ou privée) est demandé");
      await p.click('[data-type-ecole="public"]');
      await p.click("#bienvenue button[type=submit]");
      await p.waitForSelector(".trial");
      ok((await p.textContent(".trial")).includes("essai gratuit") && (await p.textContent(".trial-n")).trim() === "14", "inscription réussie : 14 jours d'essai affichés");
      ok(await p.isVisible(".trial-lien"), "lien « Voir les formules » visible dès l'essai");
      ok(JSON.stringify(sql("SELECT drena, iepp, secteur FROM users WHERE id = 'dev:2'")[0]) === JSON.stringify({ drena: "Divo", iepp: "Divo 3", secteur: "Boudoukou" }), "DRENA, inspection et secteur enregistrés avec le compte");

      // Classe et élèves
      await p.click("#newClass"); await p.waitForSelector("[data-k=classe]");
      ok(await p.$eval("[data-k=drena]", (e) => e.value) === "Divo" && await p.$eval("[data-k=iepp]", (e) => e.value) === "Divo 3", "nouvelle classe : DRENA et inspection déjà remplies depuis l'inscription");
      await p.fill("[data-k=classe]", "CE1 A"); await p.fill("[data-k=ecole]", "EPP Test"); await p.fill("[data-k=iepp]", "Cocody");
      await p.click("#addPupil"); await p.keyboard.type("KONAN Ange"); await p.click(".pupil .sex .g");
      await p.click("#pasteList"); await p.fill("#pasteText", "1. KOUASSI Aïcha F\n2. YAO Jean-Marc, G\nTRAORÉ Fatou fille\nBAMBA Ibrahim");
      await p.click("#pasteOk"); await sleep(300);
      ok((await p.$$(".pupil")).length === 5, "5 élèves ajoutés (saisie + liste collée)");
      ok(await p.$eval("#niveau", (e) => e.value) === "CE1", "niveau CE1 déduit du nom de la classe « CE1 A »");
      ok(!(await p.$(".pupil .mat")), "CE1 : pas de matricule (réservé au CM2)");
      await p.click(".pupil:first-child .details"); await p.waitForSelector("#detNai");
      ok(await p.isVisible("#detMat") && /facultatif/.test(await p.textContent("label:has(#detMat)")), "détails d'un élève de CE1 : matricule facultatif (pour le tableau récapitulatif)");
      await p.fill("#detNai", `${new Date().getFullYear() - 7}-01-01`);
      ok(/7 ans/.test(await p.textContent("#detAge")), "détails d'un élève : l'âge se calcule à partir de la date de naissance");
      await p.click("#detOk"); await sleep(300);
      ok(await p.isVisible(".pupil:first-child .details.rempli"), "date de naissance enregistrée (bouton coloré)");
      await p.click("#addPupil"); await p.keyboard.type("À RETIRER"); await p.click(".pupil:last-child .details");
      p.once("dialog", (d) => d.accept()); await p.click("#detSuppr"); await sleep(300);
      ok((await p.$$(".pupil")).length === 5, "un élève se retire depuis sa fiche détail");
      await p.waitForFunction(() => /Enregistré/.test(document.querySelector("#sync")?.textContent || ""), null, { timeout: 15000 }).catch(() => {});
      ok(/Enregistré/.test(await p.textContent("#sync")), "classe enregistrée sur le serveur");

      // Hors connexion : la saisie continue, puis se synchronise
      await p.context().setOffline(true); await p.evaluate(() => window.dispatchEvent(new Event("offline")));
      await p.click("#addPupil"); await p.keyboard.type("OUATTARA Mariam"); await p.click(".pupil:last-child .sex .f"); await sleep(400);
      ok(!/Enregistré/.test(await p.textContent("#sync")), "hors connexion : l'application l'indique et garde la saisie");
      await p.context().setOffline(false); await p.evaluate(() => window.dispatchEvent(new Event("online")));
      await p.waitForFunction(() => /Enregistré/.test(document.querySelector("#sync")?.textContent || ""), null, { timeout: 20000 }).catch(() => {});
      const serveur = (await appel(cookie, "/api/classes")).j.classes.find((c) => !c.deleted);
      ok(serveur && serveur.data.eleves.length === 6, "connexion revenue : les 6 élèves sont sur le serveur");
      ok(serveur && /^\d{4}-01-01$/.test(serveur.data.eleves[0].dateNaissance), "date de naissance synchronisée");
      const idClasse = serveur.id;

      // Un autre appareil retrouve les données
      const p2 = await page(nav, appareil === "telephone" ? "ordinateur" : "telephone", cookie);
      await p2.goto(B + "/app/"); await p2.waitForSelector(".class-card");
      ok((await p2.textContent(".class-card")).includes("CE1 A"), "autre appareil : la classe est retrouvée");
      await p2.context().close();

      // ASER : début d'année, 3 élèves
      await p.goto(`${B}/app/#/classe/${idClasse}/aser`); await p.waitForSelector("#periode");
      await p.fill("#periode", "du 6 au 10 octobre 2026");
      await p.click('.btn-accent[href*="/aser/debut/"]');
      for (let i = 0; i < 3; i++) {
        await p.waitForSelector(".level");
        if (i === 0) {
          ok((await p.$$eval(".outil", (g) => g.map((x) => x.children.length))).join() === "6,6", "ASER : 6 outils proposés en français et en mathématiques");
          ok(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), "ASER : les numéros d'outil tiennent dans l'écran");
        }
        await p.click(`.level[data-m=fr][data-n="${i + 1}"]`); await p.click(`.level[data-m=ma][data-n="${i}"]`);
        await p.click("#next");
      }
      await p.goto(`${B}/app/#/classe/${idClasse}/aser-fiche`); await p.waitForSelector("#fiche"); await sleep(500);
      ok((await p.textContent("#fiche")).includes("KONAN"), "fiche ASER : aperçu avec les élèves");
      {
        const { polices, pages } = await policesImprimees(p);
        ok(polices.length > 0 && polices.every((x) => /^(Arimo|Tinos)-/.test(x)), `fiche ASER : imprimée avec les polices intégrées à Fichéo (${polices.join(", ")}), jamais celle du téléphone`);
        ok(pages === 1, `fiche ASER : les 2 pages officielles tiennent sur une seule feuille A4 (${pages} page)`);
      }

      // Impression pendant l'essai : permise, avec la mention d'essai
      await p.click("#print"); await sleep(400);
      ok((await p.evaluate(() => window.__imprime)) === 1, "essai : le bouton Imprimer lance l'impression");
      ok(/essai gratuit/i.test(await texteImprime(p)), "essai : la mention « essai gratuit » est imprimée en bas de page");
      ok(sql("SELECT COUNT(*) n FROM impressions WHERE user_id = 'dev:2' AND pendant = 'essai'")[0].n >= 1, "impression comptée dans les statistiques");

      // Liste de classe
      await p.goto(`${B}/app/#/classe/${idClasse}/liste`); await p.waitForSelector("#fiche .lc-t"); await sleep(300);
      const lc = await p.textContent("#fiche");
      ok(/LISTE DE CLASSE/.test(lc) && (await p.$$("#fiche .lc-t tbody tr")).length === (await p.evaluate((id) => state.store.classes[id].data.eleves.length, idClasse)) && /Effectif/.test(lc),
        "liste de classe : un élève par ligne, effectif, prête à imprimer");
      // Plan de session
      await p.goto(`${B}/app/#/classe/${idClasse}/plans`); await p.waitForSelector("#newPlan"); await p.click("#newPlan");
      await p.waitForSelector(".choix-plan"); ok((await p.$$(".choix-plan")).length === 3, "nouveau plan : choix entre Lecture, Mathématiques (groupes de niveau) et plan hebdomadaire");
      await p.click('[data-type="classique"]');
      await p.waitForSelector("[data-h=semaine]");
      await p.fill("[data-h=semaine]", "12"); await p.fill("[data-h=du]", "2026-12-14");
      await p.fill("[data-h=objSemaine]", "Identifier le son [ou]");
      await p.fill('[data-j=lundi][data-s="0"][data-f=obj]', "Lire le son [ou]");
      ok((await p.$$("details.day")).length === 4 && !(await p.$("[data-j=mercredi]")) && /Jeudi/.test(await p.textContent("#view")), "plan hebdomadaire : lundi, mardi, jeudi, vendredi (pas de classe le mercredi)");
      await p.click('a[href$="/fiche"]'); await p.waitForSelector("#fiche"); await sleep(400);
      const fp = await p.textContent("#fiche");
      ok(fp.includes("Identifier le son [ou]") && /Jeudi/.test(fp) && !/Mercredi/.test(fp),
        "plan de session : saisi et prêt à imprimer, sans mercredi");

      // Plan de session en lecture, par groupes de niveau
      await p.goto(`${B}/app/#/classe/${idClasse}/plans`); await p.waitForSelector("#newPlan"); await p.click("#newPlan");
      await p.click('[data-type="groupes:lecture"]'); await p.waitForSelector('[data-g="0"][data-gf="objSem"]');
      ok(await p.inputValue('[data-h=semaine]') === "12" && await p.inputValue('[data-h=du]') === "2026-12-14" && await p.inputValue('[data-h=mois]') === "Décembre",
        "plan Lecture : même semaine que le plan hebdomadaire, mois rempli");
      ok((await p.$$("details.day")).length === 4 && (await p.$$('[data-j=lundi][data-f=obj]')).length === 3, "plan Lecture : lundi, mardi, jeudi, vendredi ; 3 lignes par jour");
      await p.fill('[data-g="0"][data-gf="objSem"]', "Lire les voyelles du tableau");
      await p.fill('[data-j=lundi][data-s="1"][data-f=act]', "Lecture du tableau syllabique");
      await p.click('a[href$="/fiche"]'); await p.waitForSelector("#fiche .pg"); await sleep(400);
      const fl = await p.textContent("#fiche");
      ok(/PLAN DE SESSION EN LECTURE/.test(fl) && fl.includes("Lire les voyelles du tableau") && fl.includes("Lecture du tableau syllabique") && fl.includes("Débutant-Lettre-Mot") && /ALPHABÉTISATION ET DE L’ENSEIGNEMENT TECHNIQUE/.test(fl)
        && (await p.$$("#fiche .pg-page")).length === 2 && (await p.$$("#fiche .pg-j")).length === 4, "plan Lecture : fiche A4 paysage sur 2 pages, avec les objectifs des groupes");
      if (process.env.CAPTURES) { await p.setViewportSize({ width: 1200, height: 900 }); await p.reload(); await p.waitForSelector("#fiche .pg"); await sleep(500); await p.screenshot({ path: process.env.CAPTURES + "/plan-lecture.png", fullPage: true }); await p.setViewportSize({ width: 360, height: 780 }); }

      // Fiche de réflexion
      await p.goto(`${B}/app/#/classe/${idClasse}/reflexions`); await p.waitForSelector("#newRef"); await p.click("#newRef");
      await p.waitForSelector("textarea[data-c=pos]");
      await p.fill("textarea[data-c=pos] >> nth=0", "Les élèves ont bien participé.");
      await p.click('a[href$="/fiche"]'); await p.waitForSelector("#fiche"); await sleep(400);
      ok((await p.textContent("#fiche")).includes("bien participé"), "fiche de réflexion : saisie et prête à imprimer");
      {
        const { polices } = await policesImprimees(p);
        ok(polices.includes("Tinos-Bold") && polices.every((x) => /^(Arimo|Tinos)-/.test(x)), `fiche de réflexion : polices intégrées Arimo et Tinos (${polices.join(", ")})`);
      }

      // Mon compte : modifier, exporter
      await p.goto(B + "/app/#/compte"); await p.waitForSelector("#profil");
      await p.fill("#profil [name=whatsapp]", "12"); await p.click("#profil button[type=submit]"); await sleep(400);
      ok(await p.isVisible("#profil .err:not([hidden])"), "Mon compte : numéro faux refusé");
      await p.fill("#profil [name=whatsapp]", "05 65 00 00 02"); await p.fill("#profil [name=drena]", "Gagnoa"); await p.click("#profil button[type=submit]"); await sleep(700);
      ok(sql("SELECT drena FROM users WHERE id = 'dev:2'")[0].drena === "Gagnoa", "Mon compte : DRENA modifiée");
      ok(sql("SELECT whatsapp FROM users WHERE id = 'dev:2'")[0].whatsapp === "+2250565000002", "Mon compte : numéro modifié");
      const [dl] = await Promise.all([p.waitForEvent("download"), p.click("#exporter")]);
      const exp = JSON.parse(require("fs").readFileSync(await dl.path(), "utf8"));
      ok(exp.classes.length === 1 && exp.classes[0].eleves.length === 6, "export de mes données : fichier complet");

      ok((await largeur(p)) <= (appareil === "telephone" ? 360 : 1280), "aucun débordement horizontal");
      ok(p.erreurs.length === 0, "aucune erreur JavaScript " + p.erreurs.join(" | "));
      await p.context().close();
    }

    // ---------- Installer Fichéo sur l'écran d'accueil ----------
    section("Installer Fichéo");
    const man = await (await fetch(B + "/app/manifest.webmanifest")).json();
    ok(man.icons.some((i) => i.sizes === "192x192" && i.type === "image/png") && man.icons.some((i) => i.sizes === "512x512" && i.purpose === "maskable"), "manifeste : icônes PNG 192 et 512 (dont « maskable ») pour Android");
    let icones = true;
    for (const f of ["/logo/ficheo-icone-192.png", "/logo/ficheo-icone-512.png", "/logo/ficheo-icone-maskable-512.png", "/logo/ficheo-apple-touch-180.png"]) { const r = await fetch(B + f); icones = icones && r.status === 200 && r.headers.get("content-type") === "image/png"; }
    ok(icones, "icônes PNG servies (dont l'icône iPhone 180 px)");
    remiseAZero();
    const ci = await session(2);
    const pi = await page(nav, "telephone", ci);
    await pi.goto(B + "/app/"); await pi.waitForSelector("#newClass");
    ok(!(await pi.$("#installCard")), "ordinateur ou navigateur sans installation possible : pas de carte « Installer »");
    await pi.evaluate(() => { const e = new Event("beforeinstallprompt"); e.prompt = async () => { window.__invite = 1; }; e.userChoice = Promise.resolve({ outcome: "accepted" }); window.dispatchEvent(e); });
    await pi.waitForSelector("#installCard [data-installer]");
    ok(true, "Android : la carte « Installer Fichéo » apparaît sur Mes classes");
    await pi.click("#installCard [data-installer]"); await sleep(300);
    ok((await pi.evaluate(() => window.__invite)) === 1, "Android : le bouton ouvre la fenêtre d'installation du téléphone");
    await pi.evaluate(() => window.dispatchEvent(new Event("appinstalled"))); await sleep(300);
    ok(!(await pi.$("#installCard")), "une fois installé : la carte disparaît");
    await pi.context().close();
    const ios = await pi.context().browser().newContext({ viewport: { width: 375, height: 740 }, serviceWorkers: "block", userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1" });
    await ios.addCookies([{ name: ci.split("=")[0], value: ci.split("=")[1], url: B }]);
    const pj = await ios.newPage(); const errI = []; pj.on("pageerror", (e) => { if (!/gis is not defined|google is not defined/.test(e.message)) errI.push(e.message); });
    await pj.goto(B + "/app/"); await pj.waitForSelector("#installCard [data-installer]");
    await pj.click("#installCard [data-installer]"); await pj.waitForSelector(".inst-etapes");
    ok(/Partager/.test(await pj.textContent(".inst-etapes")) && /Sur l’écran d’accueil/.test(await pj.textContent(".inst-etapes")), "iPhone : le bouton montre les 3 gestes (Partager, Sur l'écran d'accueil, Ajouter)");
    await pj.click("#instOk"); await pj.click("#installPlusTard"); await sleep(300);
    await pj.reload(); await pj.waitForSelector("#newClass");
    ok(!(await pj.$("#installCard")), "« Plus tard » : la carte ne revient pas à la prochaine ouverture");
    await pj.goto(B + "/app/#/compte"); await pj.waitForSelector("#installCompte [data-installer]");
    ok(true, "Mon compte : le bouton « Installer Fichéo » reste disponible");
    ok(errI.length === 0, "installation : aucune erreur JavaScript " + errI.join(" | "));
    await ios.close();
    const pg = await page(nav, "telephone"); await pg.goto(B + "/installer");
    ok(/^https:\/\/wa\.me\/\?text=.*%2Finstaller$/.test(await pg.getAttribute("#partager", "href")) && (await pg.isVisible("#partager")), "page « Installer Fichéo » : bouton de partage WhatsApp prêt");
    await pg.context().close();
  } catch (e) {
    ok(false, "le test s'est arrêté : " + e.message.split("\n")[0]);
  } finally {
    await nav.close();
    fin();
  }
})();
