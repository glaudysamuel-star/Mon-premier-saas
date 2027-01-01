// Sénégal : fiche de lecture CI-CP pour un son (4 séances), payée à part (200 F la fiche, offre « lecture1 »).
// Droits décidés par le serveur : offre réservée au Sénégal, déblocage avec une fiche de lecture seulement, impression,
// aide par l'IA (imitation locale, aucun coût) ; écran de l'enseignant (carte, fiche, syllabes, aperçu verrouillé).
// Comptes dev:1 (super-admin, passé au Sénégal le temps du paiement) et dev:3 (enseignant du Sénégal). Ne dépend d'aucun autre test.
const { chromium } = require("playwright");
const { B, M, J, SECRET, sleep, sql, suite, session, appel, remiseAZero, page } = require("./outils");
const { ok, section, fin } = suite("60-lecture-sn");
const CLE = "sk-ant-api03-imitation-locale-" + "A".repeat(24) + "WXYZ";

(async () => {
  const nav = await chromium.launch();
  try {
    remiseAZero();
    for (const t of ["commandes", "droits", "ia_generations"]) sql(`DELETE FROM ${t}`);
    sql("DELETE FROM fiches_debloquees WHERE fiche_id LIKE '%:lecture:%'");
    sql("DELETE FROM users WHERE id = 'dev:3'"); sql("DELETE FROM classes WHERE user_id = 'dev:3'");
    const A = await session(1), CI = await session(2), SN = await session(3);
    let r = await appel(SN, "/api/me/inscription", "POST", { pays: "SN", nom: "NDIAYE Fatou", whatsapp: "771234567", iepp: "Pikine", cgu: true, profil: "enseignant", typeEcole: "public" });
    ok(r.s === 200, "inscription d'une enseignante du Sénégal");
    await appel(A, "/api/admin/ia", "POST", { cle: CLE, actif: true });

    section("Offre à part, réservée au Sénégal");
    r = await appel(SN, "/api/paiement/offres");
    const o = r.j.offres.find((x) => x.type === "lecture_unite");
    ok(o && o.id === "lecture1" && o.prix_xof === 200 && o.fiches === 1, "Sénégal : « 1 fiche de lecture CI-CP » à 200 F proposée");
    ok(!(await appel(CI, "/api/paiement/offres")).j.offres.some((x) => x.type === "lecture_unite"), "Côte d'Ivoire : offre non proposée");
    ok((await appel(CI, "/api/paiement/commande", "POST", { offre: "lecture1" })).s === 400, "Côte d'Ivoire : commande de la fiche de lecture refusée");

    section("Aide par l'IA (mots, phrases, dictées)");
    sql("DELETE FROM ia_generations");
    ok((await appel(CI, "/api/lecture-sn/ia", "POST", { niveau: "CI", son: "t" })).s === 403, "réservée aux enseignants du Sénégal");
    ok((await appel(SN, "/api/lecture-sn/ia", "POST", { niveau: "CI", son: "<script>" })).s === 400, "son invalide : refusé");
    ok((await appel(SN, "/api/lecture-sn/ia", "POST", { niveau: "CE1", son: "t" })).s === 400, "niveau autre que CI ou CP : refusé");
    r = await appel(SN, "/api/lecture-sn/ia", "POST", { niveau: "CI", son: "t", motCle: "tomate", phraseCle: "Tata prépare la tomate.", lettres: "a e i o u" });
    ok(r.s === 200 && r.j.proposition.mots.includes("to-ma-te") && r.j.restantes === 4, "proposition reçue, 4 propositions restantes aujourd'hui");
    ok(r.j.proposition.mots.every((m) => m.length <= 40 && !/[<>]/.test(m)), "réponse de l'IA nettoyée (longueur, balises)");
    const env = (await (await fetch(`${M}/__anthropic`)).json()).at(-1);
    ok(env.model === "claude-haiku-5-5" && env.format === "json_schema" && /Son étudié : t/.test(env.msg) && /tomate/.test(env.msg), "demande envoyée : modèle, JSON imposé, son et mot-clé");
    ok(sql("SELECT COUNT(*) n FROM ia_generations WHERE discipline = 'lecture-sn'")[0].n === 1, "coût suivi");
    sql(`INSERT INTO ia_generations (user_id, jour, discipline, jetons_entree, jetons_sortie, cree_le) SELECT 'dev:3', '${new Date().toISOString().slice(0, 10)}', 'lecture-sn', 0, 0, 0 FROM (SELECT 1 UNION SELECT 2 UNION SELECT 3 UNION SELECT 4)`);
    ok((await appel(SN, "/api/lecture-sn/ia", "POST", { niveau: "CI", son: "t" })).s === 429, "5 propositions par jour au plus");

    section("Déblocage et impression : une fiche de lecture achetée, rien d'autre");
    const F1 = "cls1:lecture:f1", F2 = "cls1:lecture:f2";
    sql(`UPDATE users SET abonne_jusqua = ${Date.now() + 30 * J} WHERE id = 'dev:3'`);
    r = await appel(SN, "/api/fiches/debloquer", "POST", { type: "lecture", fiche: F1 });
    ok(r.s === 409 && /200 F/.test(r.j.error), "abonnée à l'année sans fiche de lecture : refusé (payée à part)");
    ok((await appel(SN, "/api/impressions", "POST", { type: "lecture", fiche: F1 })).j.peutImprimer === false, "impression refusée sans fiche de lecture");
    ok((await appel(CI, "/api/fiches/debloquer", "POST", { type: "lecture", fiche: F1 })).s === 403, "Côte d'Ivoire : déblocage refusé");

    section("Paiement : la page s'ouvre sur le Sénégal et la fiche s'ajoute");
    await appel(A, "/api/admin/paiement", "POST", { sandboxCle: "sk_test_imitation_ABCD1234wxyz", sandboxWebhook: SECRET });
    sql(`UPDATE users SET pays = 'SN', profil = 'enseignant', whatsapp = COALESCE(whatsapp, '770000001'), cgu_at = COALESCE(cgu_at, ${Date.now()}) WHERE id = 'dev:1'`); // en mode test, seul l'admin paie
    r = await appel(A, "/api/paiement/commande", "POST", { offre: "lecture1" });
    ok(r.s === 200, "commande de la fiche de lecture créée");
    const cmd = r.j.commande.id;
    const corps = (await (await fetch(`${M}/__journal`)).json()).filter((x) => x.p === "/api/v1/checkout-sessions/" && x.m === "POST").at(-1).body;
    ok(corps.country === "SN" && corps.amount === "200.00", "page de paiement présélectionnée sur le Sénégal, 200.00");
    const s = sql(`SELECT saspay_session_id s FROM commandes WHERE id = '${cmd}'`)[0].s;
    await fetch(`${M}/__payer?s=${s}&phone=771234567&network=wave_sn&webhook=${SECRET}`); await sleep(1500);
    await appel(A, `/api/paiement/commande/${cmd}`);
    const u = sql("SELECT lecture_credits c, lecture_credits_jusqua j, fiches_restantes f FROM users WHERE id = 'dev:1'")[0];
    ok(u.c === 1 && u.j > Date.now() + 300 * J && !u.f, "paiement réussi : 1 fiche de lecture, valable 12 mois, rien dans le carnet");
    sql("UPDATE users SET pays = NULL, lecture_credits = 0, lecture_credits_jusqua = NULL WHERE id = 'dev:1'");

    sql(`UPDATE users SET lecture_credits = 1, lecture_credits_jusqua = ${Date.now() + 300 * J} WHERE id = 'dev:3'`);
    r = await appel(SN, "/api/me");
    ok(r.j.acces && r.j.acces.lecture === 1, "le téléphone reçoit « 1 fiche de lecture à utiliser »");
    r = await appel(SN, "/api/fiches/debloquer", "POST", { type: "lecture", fiche: F1 });
    ok(r.s === 200 && r.j.resultat === "debloquee" && r.j.acces.lecture === 0, "fiche débloquée, la fiche de lecture est utilisée");
    ok((await appel(SN, "/api/fiches/debloquer", "POST", { type: "lecture", fiche: F1 })).j.resultat === "deja", "réimpression de la même fiche : rien de plus n'est retiré");
    ok((await appel(SN, "/api/fiches/debloquer", "POST", { type: "lecture", fiche: F2 })).s === 409, "une autre fiche : il faut une autre fiche de lecture");
    ok((await appel(SN, "/api/impressions", "POST", { type: "lecture", fiche: F1 })).j.peutImprimer === true, "impression de la fiche payée acceptée");
    ok((await appel(SN, "/api/impressions", "POST", { type: "lecture", fiche: F2 })).j.peutImprimer === false, "impression d'une fiche non payée refusée");

    section("Écran de l'enseignante");
    const p = await page(nav, "telephone", SN);
    await p.goto(B + "/app/#/"); await p.waitForSelector("text=Créez votre première classe", { timeout: 15000 }).catch(() => {});
    const id = await p.evaluate(() => { const i = uid(); state.store.classes[i] = { data: { classe: "CI A", niveau: "CP1", ecole: "École Exemple", enseignant: "NDIAYE Fatou", eleves: [] }, updatedAt: Date.now() }; saveStore(); return i; });
    await p.goto(B + `/app/#/classe/${id}`); await p.waitForSelector("#carteLectureSn");
    ok(true, "carte « Fiches de lecture CI-CP » dans la classe");
    await p.click("#carteLectureSn"); await p.click("#lsNouvelle"); await p.waitForSelector("[data-k=son]");
    await p.fill("[data-k=son]", "t"); await p.fill("[data-k=motCle]", "tomate"); await p.fill("[data-k=phraseCle]", "Tata prépare la tomate.");
    await p.fill("[data-l=mots]", "to-ma-te\npa-té");
    await p.click("text=Voir et imprimer la fiche"); await p.waitForSelector(".ls-fiche");
    const t = await p.textContent(".ls-fiche");
    ok(/Isolement du son \[t\]/.test(t) && /ta/.test(t) && /ti/.test(t) && /tu/.test(t) && /to-ma-te/.test(t) && /Tata prépare la tomate/.test(t), "la fiche montre le son, les syllabes formées (ta, ti, tu…), les mots et la phrase-clé");
    ok(/4e séance/.test(t) && /Association syllabique/.test(t), "4 séances");
    ok(/NDIAYE Fatou/.test(t) && /École Exemple/.test(t) && /Année scolaire \d{4}-\d{4}/.test(t) && /Classe : CI A/.test(t), "en-tête du maître : nom, école, classe, année scolaire");
    ok(/Pédagogiques : observation/.test(t) && /Matériels :/.test(t) && await p.isVisible(".ls-moy-f"), "moyens pédagogiques et matériels avec les deux flèches");
    ok((await p.$eval(".ls-t th", (e) => getComputedStyle(e).backgroundColor)) === "rgb(31, 122, 58)", "couleurs de la fiche (vert, comme les fiches du CE2)");
    ok(await p.isVisible(".filigrane"), "sans fiche de lecture : aperçu verrouillé");
    ok((await p.textContent(".row-actions")).includes("Débloquer l’impression"), "bouton « Débloquer l’impression »");
    const erreursJs = []; p.on("pageerror", (e) => erreursJs.push(e.message));
    await p.goto(B + "/app/#/classe/" + id + "/lecture"); await p.waitForSelector("#lsNouvelle");
    await p.evaluate((i) => { const f = state.store.classes[i].data.lecturesSn[0]; f.materiels = "ardoises, rideau"; f.lettres = "a e i o u"; saveStore(); }, id);
    await p.click("#lsNouvelle"); await p.waitForSelector("[data-k=son]");
    const nf = await p.evaluate((i) => state.store.classes[i].data.lecturesSn.at(-1), id);
    ok(nf.materiels === "ardoises, rideau" && nf.lettres === "a e i o u t", "nouvelle fiche : reprend les réglages du maître et ajoute le son [t] aux lettres étudiées");
    await p.goto(B + "/app/#/classe/" + id + "/lecture"); await p.waitForSelector("#lsNouvelle");
    ok(erreursJs.length === 0, "aucune erreur dans la page");
    await p.context().close();
  } catch (e) { ok(false, "erreur : " + e.message); }
  finally {
    sql("UPDATE users SET pays = NULL, lecture_credits = 0, lecture_credits_jusqua = NULL WHERE id = 'dev:1'");
    sql("DELETE FROM fiches_debloquees WHERE fiche_id LIKE '%:lecture:%'");
    await nav.close(); fin();
  }
})();
