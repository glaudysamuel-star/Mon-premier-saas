// Parcours de bout en bout, sur téléphone (360 px) puis sur ordinateur (1280 px) :
// connexion, inscription (avec erreurs), classe et élèves, hors connexion, ASER, plan de session,
// fiche de réflexion, impression pendant l'essai, Mon compte, export, site public.
const { chromium } = require("playwright");
const { B, J, sleep, sql, suite, session, appel, remiseAZero, page, largeur, texteImprime } = require("./outils");
const { ok, section, fin } = suite("01-parcours");

(async () => {
  const nav = await chromium.launch();
  try {
    // ---------- Site public ----------
    section("Site public");
    const pub = await page(nav, "telephone");
    for (const chemin of ["/", "/tarifs", "/faq", "/contact", "/cgu", "/cgv", "/confidentialite", "/mentions-legales", "/cookies"]) {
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
      sql("UPDATE users SET nom = NULL, whatsapp = NULL, cgu_at = NULL, essai_fin = NULL, source = NULL WHERE id = 'dev:2'");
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
      await p.fill("[name=nom]", "YAO Koffi"); await p.fill("[name=whatsapp]", "12 34"); await p.check("[name=cgu]");
      await p.click("#bienvenue button[type=submit]"); await sleep(500);
      ok((await p.textContent("#bienvenue")).includes("01, 05 ou 07"), "numéro WhatsApp faux : refusé avec un exemple");
      await p.fill("[name=whatsapp]", "07 12 34 56 78");
      await p.click("#bienvenue button[type=submit]");
      await p.waitForSelector(".trial");
      ok((await p.textContent(".trial")).includes("essai gratuit"), "inscription réussie : 3 jours d'essai affichés");
      ok(await p.isVisible(".trial-lien"), "lien « S'abonner » visible dès l'essai");

      // Classe et élèves
      await p.click("#newClass"); await p.waitForSelector("[data-k=classe]");
      await p.fill("[data-k=classe]", "CE1 A"); await p.fill("[data-k=ecole]", "EPP Test"); await p.fill("[data-k=iepp]", "Cocody");
      await p.click("#addPupil"); await p.keyboard.type("KONAN Ange"); await p.click(".pupil .sex .g");
      await p.click("#pasteList"); await p.fill("#pasteText", "1. KOUASSI Aïcha F\n2. YAO Jean-Marc, G\nTRAORÉ Fatou fille\nBAMBA Ibrahim");
      await p.click("#pasteOk"); await sleep(300);
      ok((await p.$$(".pupil")).length === 5, "5 élèves ajoutés (saisie + liste collée)");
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
        await p.click(`.level[data-m=fr][data-n="${i + 1}"]`); await p.click(`.level[data-m=ma][data-n="${i}"]`);
        await p.click("#next");
      }
      await p.goto(`${B}/app/#/classe/${idClasse}/aser-fiche`); await p.waitForSelector("#fiche"); await sleep(500);
      ok((await p.textContent("#fiche")).includes("KONAN"), "fiche ASER : aperçu avec les élèves");

      // Impression pendant l'essai : permise, avec la mention d'essai
      await p.click("#print"); await sleep(400);
      ok((await p.evaluate(() => window.__imprime)) === 1, "essai : le bouton Imprimer lance l'impression");
      ok(/essai gratuit/i.test(await texteImprime(p)), "essai : la mention « essai gratuit » est imprimée en bas de page");
      ok(sql("SELECT COUNT(*) n FROM impressions WHERE user_id = 'dev:2' AND pendant = 'essai'")[0].n >= 1, "impression comptée dans les statistiques");

      // Plan de session
      await p.goto(`${B}/app/#/classe/${idClasse}/plans`); await p.waitForSelector("#newPlan"); await p.click("#newPlan");
      await p.waitForSelector("[data-h=semaine]");
      await p.fill("[data-h=semaine]", "12"); await p.fill("[data-h=du]", "2026-12-14");
      await p.fill("[data-h=objSemaine]", "Identifier le son [ou]");
      await p.fill('[data-j=lundi][data-s="0"][data-f=obj]', "Lire le son [ou]");
      await p.click('a[href$="/fiche"]'); await p.waitForSelector("#fiche"); await sleep(400);
      ok((await p.textContent("#fiche")).includes("Identifier le son [ou]"), "plan de session : saisi et prêt à imprimer");

      // Fiche de réflexion
      await p.goto(`${B}/app/#/classe/${idClasse}/reflexions`); await p.waitForSelector("#newRef"); await p.click("#newRef");
      await p.waitForSelector("textarea[data-c=pos]");
      await p.fill("textarea[data-c=pos] >> nth=0", "Les élèves ont bien participé.");
      await p.click('a[href$="/fiche"]'); await p.waitForSelector("#fiche"); await sleep(400);
      ok((await p.textContent("#fiche")).includes("bien participé"), "fiche de réflexion : saisie et prête à imprimer");

      // Mon compte : modifier, exporter
      await p.goto(B + "/app/#/compte"); await p.waitForSelector("#profil");
      await p.fill("#profil [name=whatsapp]", "12"); await p.click("#profil button[type=submit]"); await sleep(400);
      ok(await p.isVisible("#profil .err:not([hidden])"), "Mon compte : numéro faux refusé");
      await p.fill("#profil [name=whatsapp]", "05 65 00 00 02"); await p.click("#profil button[type=submit]"); await sleep(700);
      ok(sql("SELECT whatsapp FROM users WHERE id = 'dev:2'")[0].whatsapp === "+2250565000002", "Mon compte : numéro modifié");
      const [dl] = await Promise.all([p.waitForEvent("download"), p.click("#exporter")]);
      const exp = JSON.parse(require("fs").readFileSync(await dl.path(), "utf8"));
      ok(exp.classes.length === 1 && exp.classes[0].eleves.length === 6, "export de mes données : fichier complet");

      ok((await largeur(p)) <= (appareil === "telephone" ? 360 : 1280), "aucun débordement horizontal");
      ok(p.erreurs.length === 0, "aucune erreur JavaScript " + p.erreurs.join(" | "));
      await p.context().close();
    }
  } catch (e) {
    ok(false, "le test s'est arrêté : " + e.message.split("\n")[0]);
  } finally {
    await nav.close();
    fin();
  }
})();
