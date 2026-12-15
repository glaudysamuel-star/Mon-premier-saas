// Protection : on ne peut pas obtenir une fiche imprimable sans droit (essai, abonnement).
// Essai (mention imprimée), abonné (sans mention), expiré, suspendu, horloge reculée hors ligne,
// adresses directes des fiches, adresses de téléchargement inexistantes, un paiement = un seul droit.
// Utilise la classe créée par 01-parcours (lancer 01 avant 03).
const { chromium } = require("playwright");
const { B, J, sleep, sql, suite, session, appel, remiseAZero, page, texteImprime } = require("./outils");
const { ok, section, fin } = suite("03-protection");

(async () => {
  const nav = await chromium.launch();
  try {
    remiseAZero();
    const E = await session(2), A = await session(1);
    const classe = (await appel(E, "/api/classes")).j.classes.find((c) => !c.deleted && c.data.plans?.length && c.data.reflexions?.length);
    if (!classe) throw new Error("aucune classe complète pour test2@exemple.ci : lancer d'abord 01-parcours");
    const id = classe.id, plan = classe.data.plans[0].id, refl = classe.data.reflexions[0].id;
    const FICHES = { aser: `#/classe/${id}/aser-fiche`, plan: `#/classe/${id}/plan/${plan}/fiche`, reflexion: `#/classe/${id}/reflexion/${refl}/fiche` };
    const regler = (champs) => sql(`UPDATE users SET ${champs} WHERE id = 'dev:2'`);

    // Ouvre une fiche (adresse directe) dans un navigateur neuf et rapporte ce qu'on peut en faire
    async function ouvrir(fiche, appareil = "telephone") {
      const p = await page(nav, appareil, E);
      await p.addInitScript(() => { window.print = () => { window.__imprime = (window.__imprime || 0) + 1; }; });
      // Premier passage : la classe arrive du serveur, puis on ouvre directement l'adresse de la fiche
      await p.goto(B + "/app/"); await p.waitForSelector(".class-card");
      await p.goto(B + "/app/" + FICHES[fiche]); await p.reload(); await p.waitForSelector("#fiche"); await sleep(600);
      return p;
    }
    async function verrouillee(p, quoi) {
      ok(await p.$("#print") === null, `${quoi} : bouton Imprimer absent`);
      ok(await p.$("#fiche .filigrane") !== null, `${quoi} : filigrane « APERÇU – FICHÉO » sur l'aperçu`);
      const t = await texteImprime(p);
      ok(/Débloquez l’impression de cette fiche/.test(t) && !/KONAN|Identifier le son|bien participé/.test(t),
        `${quoi} : impression forcée (menu du navigateur) → seulement « Débloquez l’impression de cette fiche », aucune donnée de la fiche`);
    }

    section("Essai en cours");
    regler(`abonne_jusqua = NULL, essai_fin = ${Date.now() + 2 * J}`);
    for (const f of Object.keys(FICHES)) {
      const p = await ouvrir(f);
      await p.click("#print"); await sleep(200);
      const t = await texteImprime(p);
      ok((await p.evaluate(() => window.__imprime)) === 1 && /essai gratuit/i.test(t), `fiche ${f} : imprimable, avec la mention « essai gratuit »`);
      await p.context().close();
    }

    section("Abonné");
    regler(`abonne_jusqua = ${Date.now() + 30 * J}, essai_fin = ${Date.now() - J}`);
    for (const f of Object.keys(FICHES)) {
      const p = await ouvrir(f, "ordinateur");
      await p.click("#print"); await sleep(200);
      const t = await texteImprime(p);
      ok((await p.evaluate(() => window.__imprime)) === 1 && !/essai gratuit/i.test(t) && !/Débloquez l’impression/.test(t), `fiche ${f} : imprimable, sans mention`);
      await p.context().close();
    }

    section("Essai terminé, sans abonnement");
    regler(`abonne_jusqua = NULL, essai_fin = ${Date.now() - 60_000}`);
    for (const f of Object.keys(FICHES)) {
      const p = await ouvrir(f);
      await verrouillee(p, `fiche ${f} (adresse directe)`);
      if (f === "aser") {
        ok(await p.isVisible("text=Débloquer l’impression"), "bouton « Débloquer l'impression » vers l'abonnement");
        ok((await p.textContent("body")).includes("Votre essai gratuit est terminé"), "message clair : essai terminé");
        ok(await p.evaluate(() => { const e = new Event("copy", { cancelable: true }); document.querySelector(".fiche-wrap").dispatchEvent(e); return e.defaultPrevented; }),
          "copie de l'aperçu bloquée");
      }
      await p.context().close();
    }
    const imp = await appel(E, "/api/impressions", "POST", { type: "aser", pendant: "abonne" });
    ok(imp.j.peutImprimer === false && sql("SELECT pendant FROM impressions WHERE user_id = 'dev:2' ORDER BY id DESC LIMIT 1")[0].pendant === "refuse",
      "le serveur décide : « abonné » envoyé par le navigateur ignoré, impression notée « refusée »");
    const me = (await appel(E, "/api/me")).j.acces;
    ok(me.statut === "expire" && me.peutImprimer === false, "/api/me : statut « expiré », impression non permise");
    const maj = await appel(E, `/api/classes/${id}`, "PUT", { data: { ...classe.data, classe: "CE1 A" }, updatedAt: Date.now() });
    ok(maj.s === 200, "les données restent modifiables après l'essai (rien n'est pris en otage, seule l'impression est fermée)");

    section("Aucune adresse de téléchargement");
    const adresses = ["/api/fiche", "/api/pdf", "/api/telecharger", `/api/classes/${id}`, `/api/classes/${id}/pdf`, `/api/classes/${id}/aser`, "/api/export/pdf", "/api/impressions"];
    const codes = await Promise.all(adresses.map(async (a) => (await appel(E, a)).s));
    ok(codes.every((s) => s === 404), "aucune adresse ne renvoie une fiche prête à imprimer (" + codes.join(",") + ")");
    const ex = await appel(E, "/api/me/export");
    ok(ex.s === 200 && !/application\/pdf/.test(ex.h.get("content-type")), "l'export de mes données est un fichier de données (JSON), pas une fiche imprimable");

    section("Compte suspendu");
    regler(`abonne_jusqua = ${Date.now() + 30 * J}, suspendu = 1`);
    const ps = await ouvrir("aser");
    await verrouillee(ps, "abonné suspendu");
    ok((await ps.textContent("body")).includes("Compte suspendu"), "message « Compte suspendu » et lien WhatsApp");
    await ps.context().close();
    ok((await appel(E, "/api/paiement/commande", "POST", { offre: "mois" })).s === 403, "compte suspendu : paiement refusé par le serveur");
    regler("suspendu = 0");

    section("Horloge du téléphone reculée, hors connexion");
    const ph = await ouvrir("aser");
    ok(await ph.$("#print") !== null, "abonné en ligne : impression ouverte");
    await ph.context().setOffline(true); await ph.evaluate(() => window.dispatchEvent(new Event("offline")));
    await ph.evaluate((j) => { const vrai = Date.now; Date.now = () => vrai() - 3 * j; }, J);
    await ph.evaluate((h) => { location.hash = "#/"; setTimeout(() => (location.hash = h), 50); }, FICHES.aser);
    await ph.waitForSelector("#fiche"); await sleep(500);
    ok(await ph.$("#print") === null && (await ph.textContent("body")).includes("L’heure de votre téléphone semble incorrecte"),
      "heure reculée de 3 jours hors ligne : impression bloquée, message clair");
    await ph.context().close();
    const pa = await ouvrir("aser");
    await pa.addInitScript((j) => { const vrai = Date.now; Date.now = () => vrai() + 40 * j; }, J);
    await pa.reload(); await pa.waitForSelector("#fiche"); await sleep(600);
    ok(await pa.$("#print") !== null, "heure du téléphone fausse mais réseau présent : l'heure du serveur fait foi (l'abonné imprime toujours)");
    await pa.context().close();

    section("Un paiement = un seul droit");
    const payee = sql("SELECT id, user_id FROM commandes WHERE statut = 'payee' AND user_id = 'dev:1' ORDER BY cree_le LIMIT 1")[0];
    if (!payee) ok(false, "aucune commande payée de test (lancer 02-paiement avant)");
    else {
      const fin1 = sql("SELECT abonne_jusqua a FROM users WHERE id = 'dev:1'")[0].a;
      for (let i = 0; i < 3; i++) await appel(A, "/api/paiement/commande/" + payee.id);
      sql("DELETE FROM rate");
      await appel(A, `/api/admin/commandes/${payee.id}/verifier`, "POST", {});
      ok(sql(`SELECT COUNT(*) n FROM droits WHERE commande_id = '${payee.id}'`)[0].n === 1 && sql("SELECT abonne_jusqua a FROM users WHERE id = 'dev:1'")[0].a === fin1,
        "commande payée consultée et revérifiée plusieurs fois : toujours un seul droit, durée inchangée");
      let refuse = false;
      try { sql(`INSERT INTO droits (user_id, commande_id, debut, fin, origine, cree_le) VALUES ('dev:1', '${payee.id}', 0, 1, 'saspay', 0)`); } catch { refuse = true; }
      ok(refuse, "la base refuse un 2ᵉ droit pour la même commande (contrainte UNIQUE)");
      ok((await appel(E, "/api/paiement/commande/" + payee.id)).s === 404, "un autre compte ne peut pas se servir de cette commande");
    }
  } catch (e) {
    ok(false, "le test s'est arrêté : " + e.message.split("\n")[0]);
  } finally {
    remiseAZero();
    await nav.close();
    fin();
  }
})();
