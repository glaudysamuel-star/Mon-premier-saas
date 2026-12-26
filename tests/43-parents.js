// Espace Parents, phase 1 (src/parents.js) : code par élève, validation par l'enseignant, ce que voit le parent,
// publication des évaluations, rang facultatif, droit payant (essai ou « Suivi parent »). Comptes dev:6 (enseignant) et dev:7 (parent).
const { chromium } = require("playwright");
const { B, M, J, SECRET, sql, sleep, suite, session, appel, page, sansLimite } = require("./outils");
const { ok, section, fin } = suite("43-parents");

(async () => {
  const ens = await session(6), par = await session(7), autre = await session(8);
  const now = Date.now();
  sql("DELETE FROM rate");
  sql("DELETE FROM liens_parents; DELETE FROM codes_parents; DELETE FROM parents_publication; DELETE FROM parents_reglages; DELETE FROM classes WHERE user_id IN ('dev:6','dev:7','dev:8')");
  sql(`UPDATE users SET nom = 'KONAN Paul', whatsapp = '+2250700000006', cgu_at = ${now}, essai_fin = ${now + 5 * J}, profil = 'enseignant', suspendu = 0, drena = 'Divo', iepp = 'Divo 3', secteur = 'Boudoukou', type_ecole = 'public', pays = 'CI' WHERE id = 'dev:6'`);
  sql(`UPDATE users SET nom = NULL, whatsapp = NULL, cgu_at = NULL, essai_fin = NULL, profil = 'enseignant', parent_jusqua = NULL, suspendu = 0, drena = NULL, iepp = NULL, secteur = NULL, type_ecole = NULL, pays = NULL WHERE id = 'dev:7'`);
  sql(`UPDATE users SET nom = 'Autre', whatsapp = '+2250700000008', cgu_at = ${now}, essai_fin = ${now + 5 * J}, profil = 'enseignant', suspendu = 0 WHERE id = 'dev:8'`);

  // Classe de CE1 avec deux élèves, une évaluation complète et des absences en décembre 2026
  const data = { classe: "CE1 A", niveau: "CE1", ecole: "EPP Divo 2", annee: "2026-2027",
    eleves: [{ id: "e1", nom: "KOUADIO Marie", sexe: "F" }, { id: "e2", nom: "TRAORÉ Ali", sexe: "G" }],
    notes: { compositions: { 1: { date: "2026-12-10", absents: [], m: {} } } },
    presences: { mois: { "2026-12": { jours: {}, abs: { e1: { "1": "j", "3": "m" } }, motifs: { e1: "Malade" } } } } };
  const cl = await appel(ens, "/api/classes/clParent1", "PUT", { updatedAt: now, data });
  ok(cl.s === 200, "la classe de l'enseignant est enregistrée");
  // barème réel : on remplit chaque matière pour les deux élèves
  const r0 = await appel(ens, "/api/parents/classe/clParent1");
  ok(r0.s === 200 && r0.j.publies.length === 0 && r0.j.rang === false, "page « Parents d'élèves » de la classe : rien de publié au départ");

  section("Codes des parents");
  const c1 = await appel(ens, "/api/parents/classe/clParent1/codes", "POST");
  ok(c1.s === 200 && /^PA-[A-Z2-9]{8}$/.test(c1.j.codes.e1) && c1.j.codes.e2 && c1.j.codes.e1 !== c1.j.codes.e2, "un code différent par élève (PA-XXXXXXXX)");
  const c2 = await appel(ens, "/api/parents/classe/clParent1/codes", "POST");
  ok(c2.j.codes.e1 === c1.j.codes.e1, "préparer les codes une 2e fois garde les mêmes codes");
  ok((await appel(autre, "/api/parents/classe/clParent1")).s === 404, "un autre enseignant ne voit pas la page de cette classe");

  section("Inscription du parent");
  const ins = await appel(par, "/api/me/inscription", "POST", { pays: "CI", nom: "KOUADIO Jeanne", whatsapp: "0500000007", profil: "parent", cgu: true });
  ok(ins.s === 200 && ins.j.user.profil === "parent", "un parent s'inscrit avec son nom et son WhatsApp seulement");
  const of = await appel(par, "/api/paiement/offres");
  ok(of.s === 200 && of.j.offres.length === 1 && of.j.offres[0].type === "parent" && of.j.offres[0].id === "parent_mois" && of.j.offres[0].prix_xof === 200 && of.j.offres[0].duree_jours === 30, "le parent voit seulement la formule « Suivi parent – 1 mois » (200 F)");
  const ofe = await appel(ens, "/api/paiement/offres");
  ok(!ofe.j.offres.some((o) => o.type === "parent"), "l'enseignant ne voit pas la formule parent");
  ok((await appel(par, "/api/paiement/commande", "POST", { offre: "annee" })).s === 400, "le parent ne peut pas acheter une formule d'enseignant");

  section("Demande et validation");
  ok((await appel(par, "/api/parents/rejoindre", "POST", { code: "PA-AAAAAAAA", lien: "mere" })).s === 404, "un code inconnu est refusé");
  ok((await appel(par, "/api/parents/rejoindre", "POST", { code: c1.j.codes.e1 })).s === 400, "le lien (mère, père, tuteur) est demandé");
  ok((await appel(ens, "/api/parents/rejoindre", "POST", { code: c1.j.codes.e1, lien: "mere" })).s === 403, "un enseignant ne peut pas se lier comme parent");
  const dem = await appel(par, "/api/parents/rejoindre", "POST", { code: c1.j.codes.e1.toLowerCase().replace("-", " "), lien: "mere" });
  ok(dem.s === 200, "le code tapé en minuscules avec un espace est accepté");
  const en1 = await appel(par, "/api/parents/enfants");
  ok(en1.j.enfants.length === 1 && en1.j.enfants[0].statut === "attente" && !en1.j.enfants[0].nom && !/KOUADIO Marie/.test(JSON.stringify(en1.j)), "avant l'accord : ni le nom de l'enfant ni sa classe");
  const lid = en1.j.enfants[0].id;
  ok((await appel(par, `/api/parents/enfant/${lid}`)).s === 404, "avant l'accord : aucune donnée de l'enfant");
  ok((await appel(autre, `/api/parents/liens/${lid}/accepter`, "POST")).s === 404, "un autre enseignant ne peut pas accepter");
  ok((await appel(par, `/api/parents/liens/${lid}/accepter`, "POST")).s === 404, "le parent ne peut pas s'accepter lui-même");
  const vue = await appel(ens, "/api/parents/classe/clParent1");
  ok(vue.j.liens.length === 1 && vue.j.liens[0].nom === "KOUADIO Jeanne" && vue.j.liens[0].whatsapp === "+2250500000007" && vue.j.liens[0].eleveId === "e1", "l'enseignant voit la demande (nom, WhatsApp, élève)");
  ok((await appel(ens, `/api/parents/liens/${lid}/accepter`, "POST")).s === 200, "l'enseignant accepte");

  section("Ce que voit le parent");
  const en2 = await appel(par, "/api/parents/enfants");
  ok(en2.j.enfants[0].statut === "accepte" && en2.j.enfants[0].nom === "KOUADIO Marie" && en2.j.droit === "essai", "après l'accord : le nom de l'enfant, essai gratuit en cours");
  const e = await appel(par, `/api/parents/enfant/${lid}?mois=2026-12`);
  ok(e.s === 200 && e.j.nom === "KOUADIO Marie" && e.j.classe === "CE1 A", "fiche de l'enfant");
  ok(e.j.presences.demiAbsences === 3 && e.j.presences.absences.length === 2 && e.j.presences.motif === "Malade", "absences du mois : 1 jour et demi, motif de l'enseignant");
  ok(e.j.evaluations.length === 0, "rien de publié : aucune note");
  ok(!/TRAOR/.test(e.t) && !/e2/.test(e.t), "jamais le nom ni l'identifiant d'un autre élève");

  // Notes : on lit le barème de la classe dans la page « Notes » ; ici, toutes les matières à 8 pour e1, 4 pour e2
  const { bareme } = await import("../src/synthese.js");
  const bm = bareme(data, 1); data.notes.compositions[1].m = Object.fromEntries(bm.matieres.map((x) => [x.id, { e1: x.max * 0.8, e2: x.max * 0.4 }]));
  await appel(ens, "/api/classes/clParent1", "PUT", { updatedAt: Date.now(), data });
  ok((await appel(ens, "/api/parents/classe/clParent1/publier", "POST", { k: 1, publie: true })).s === 200, "l'enseignant publie l'évaluation 1");
  ok((await appel(ens, "/api/parents/classe/clParent1/publier", "POST", { k: 9, publie: true })).s === 400, "une évaluation inconnue est refusée");
  const e2 = await appel(par, `/api/parents/enfant/${lid}?mois=2026-12`);
  const v = e2.j.evaluations[0];
  ok(v && v.moyenne === bm.sur * 0.8 && v.admis && v.moyenneClasse === bm.sur * 0.6 && v.rang === undefined, "évaluation publiée : moyenne, moyenne de la classe, pas de rang");
  ok(!/TRAOR/.test(e2.t), "toujours aucun autre élève");
  await appel(ens, "/api/parents/classe/clParent1/rang", "POST", { rang: true });
  const e3 = await appel(par, `/api/parents/enfant/${lid}`);
  ok(e3.j.evaluations[0].rang === 1 && e3.j.evaluations[0].classes === 2, "rang autorisé : 1er sur 2");
  await appel(ens, "/api/parents/classe/clParent1/publier", "POST", { k: 1, publie: false });
  ok((await appel(par, `/api/parents/enfant/${lid}`)).j.evaluations.length === 0, "l'enseignant cache l'évaluation : le parent ne la voit plus");

  console.log("— Le parent signale une absence");
  { const iso = (t) => new Date(t).toISOString().slice(0, 10), jour = (w) => { let t = Date.now() + J; while (new Date(t).getUTCDay() !== w) t += J; return iso(t); };
    const jeudi = jour(4), mercredi = jour(3), url = `/api/parents/enfant/${lid}/absences`;
    ok((await appel(par, url, "POST", { date: mercredi, moment: "j", motif: "Maladie" })).j.erreurs?.date, "pas de classe le mercredi : refusé");
    ok((await appel(par, url, "POST", { date: iso(Date.now() + 40 * J), moment: "j", motif: "Maladie" })).s === 400, "plus de 30 jours à l'avance : refusé");
    ok((await appel(par, url, "POST", { date: jeudi, moment: "j", motif: "" })).j.erreurs?.motif, "le motif est demandé");
    ok((await appel(par, url, "POST", { date: jeudi, moment: "m", motif: "Rendez-vous <b>médecin</b>" })).s === 200, "le parent signale une absence le matin avec le motif");
    ok((await appel(par, url, "POST", { date: jeudi, moment: "j", motif: "Maladie" })).s === 200, "il la corrige (toute la journée, maladie)");
    const vp = (await appel(par, `/api/parents/enfant/${lid}`)).j.signalements;
    ok(vp.length === 1 && vp[0].moment === "j" && vp[0].motif === "Maladie" && !vp[0].vu, "le parent voit son signalement, pas encore vu");
    ok((await appel(autre, `/api/parents/classe/clParent1/absences?date=${jeudi}`)).s === 404, "un autre enseignant ne voit pas les signalements");
    ok((await appel(par, `/api/parents/classe/clParent1/absences?date=${jeudi}`)).s === 404, "le parent ne voit pas la liste de la classe");
    const va = await appel(ens, `/api/parents/classe/clParent1/absences?date=${jeudi}`);
    ok(va.s === 200 && va.j.absences.length === 1 && va.j.absences[0].eleveId === "e1" && va.j.absences[0].parent === "KOUADIO Jeanne" && va.j.absences[0].motif === "Maladie", "l'enseignant voit l'absence signalée ce jour-là (élève, parent, motif)");
    ok((await appel(ens, `/api/parents/classe/clParent1/absences?date=${mercredi}`)).j.absences.length === 0, "rien un autre jour");
    ok((await appel(ens, `/api/parents/classe/clParent1/absences`, "POST", { id: va.j.absences[0].id })).s === 200, "l'enseignant la reporte dans son appel");
    ok((await appel(par, `/api/parents/enfant/${lid}`)).j.signalements[0].vu, "le parent voit « Vu par l'enseignant »");
    ok((await appel(par, `${url}?date=${jeudi}`, "DELETE")).s === 409 && (await appel(par, url, "POST", { date: jeudi, moment: "m", motif: "Autre" })).s === 409, "après lecture : ni annulation ni changement");
    const vendredi = jour(5);
    await appel(par, url, "POST", { date: vendredi, moment: "a", motif: "Voyage" });
    ok((await appel(par, `${url}?date=${vendredi}`, "DELETE")).s === 200 && (await appel(ens, `/api/parents/classe/clParent1/absences?date=${vendredi}`)).j.absences.length === 0, "avant lecture : le parent peut annuler");
  }

  section("Droit payant");
  sql(`UPDATE users SET essai_fin = ${now - J} WHERE id = 'dev:7'`);
  const e4 = await appel(par, `/api/parents/enfant/${lid}`);
  ok(e4.s === 402 && e4.j.abonnement && !e4.j.presences, "essai terminé : seulement le nom, la formule est proposée");
  // Paiement par l'imitation locale de SasPay (mode test) : accès accordé seulement après la vérification
  const A = await session(1); sansLimite();
  await appel(A, "/api/admin/paiement", "POST", { sandboxCle: "sk_test_imitation_ABCD1234wxyz", sandboxWebhook: SECRET, mode: "sandbox" });
  sql(`UPDATE users SET role = 'admin' WHERE id = 'dev:7'`); // le mode test est réservé aux admins
  const cmd = await appel(par, "/api/paiement/commande", "POST", { offre: "parent_mois" });
  ok(cmd.s === 200, "le parent ouvre le paiement de la formule Suivi parent");
  const sid = sql(`SELECT saspay_session_id s FROM commandes WHERE id = '${cmd.j.commande.id}'`)[0].s;
  await fetch(`${M}/__payer?s=${sid}&phone=0500000000&network=orange_ci&webhook=${SECRET}`); await sleep(1500);
  await appel(par, `/api/paiement/commande/${cmd.j.commande.id}`);
  const pj = sql(`SELECT parent_jusqua p FROM users WHERE id = 'dev:7'`)[0].p;
  ok(Math.abs(pj - (now + 30 * J)) < 600_000, "paiement réussi : Suivi parent pour 30 jours");
  ok((await appel(par, `/api/parents/enfant/${lid}`)).s === 200, "formule Suivi parent : l'enfant se voit de nouveau");
  sql(`UPDATE users SET role = 'user' WHERE id = 'dev:7'`);

  section("Rappel WhatsApp avant la fin du mois");
  {
    sql("DELETE FROM whatsapp_envois WHERE user_id = 'dev:7'"); sql("DELETE FROM reglages WHERE cle LIKE 'wa.%'"); sql("DELETE FROM rate");
    const r = await appel(A, "/api/admin/whatsapp", "POST", { numeroId: "123456789012345", jeton: "EAAtest_jeton_local_" + "x".repeat(60) + "WXYZ", modeleFinParent: "ficheo_fin_parent", modeleFinEssai: "ficheo_fin_essai", langue: "fr", actif: true });
    ok(r.s === 200 && (await appel(A, "/api/admin/whatsapp")).j.modeles.fin_parent === "ficheo_fin_parent", "modèle « suivi parent bientôt fini » enregistré");
    const graphe = async () => (await (await fetch(M + "/__graph")).json());
    const tache = async () => { await fetch(B + "/cdn-cgi/handler/scheduled?cron=*/10+*+*+*+*"); await sleep(1500); };
    sql(`UPDATE users SET wa_optin = 1, parent_jusqua = ${Date.now() + J}, essai_fin = ${Date.now() - J}, cgu_at = ${Date.now() - 20 * J} WHERE id = 'dev:7'`);
    const avant = (await graphe()).length;
    await tache();
    const g = await graphe(), d = g.slice(avant).filter((x) => x.to === "2250500000007");
    ok(d.length === 1 && d[0].modele === "ficheo_fin_parent" && d[0].params[0] === "KOUADIO Jeanne", "2 jours avant la fin du mois : rappel au parent (jamais le message « essai » des enseignants)");
    await tache();
    ok((await graphe()).slice(avant).filter((x) => x.to === "2250500000007").length === 1, "un seul rappel pour le même mois");
    sql(`UPDATE users SET parent_jusqua = ${Date.now() + 31 * J} WHERE id = 'dev:7'`); await tache();
    ok((await graphe()).slice(avant).filter((x) => x.to === "2250500000007").length === 1, "mois repayé : pas de rappel avant la fin du nouveau mois");
    sql("DELETE FROM reglages WHERE cle LIKE 'wa.%'"); sql("DELETE FROM whatsapp_envois WHERE user_id = 'dev:7'");
  }

  section("Retrait");
  ok((await appel(ens, `/api/parents/liens/${lid}/retirer`, "POST")).s === 200, "l'enseignant retire le parent");
  ok((await appel(par, "/api/parents/enfants")).j.enfants.length === 0 && (await appel(par, `/api/parents/enfant/${lid}`)).s === 404, "le parent ne voit plus l'enfant");

  section("Écrans");
  const nav = await chromium.launch();
  try {
    await appel(par, "/api/parents/rejoindre", "POST", { code: c1.j.codes.e1, lien: "mere" });
    const lid2 = (await appel(par, "/api/parents/enfants")).j.enfants[0].id;
    await appel(ens, `/api/parents/liens/${lid2}/accepter`, "POST");
    await appel(ens, "/api/parents/classe/clParent1/publier", "POST", { k: 1, publie: true });
    const p = await page(nav, "telephone", par);
    await p.goto(B + "/app/#/"); await p.waitForSelector("#enfants .class-card");
    ok(/KOUADIO Marie/.test(await p.textContent("#enfants")), "accueil du parent : « Mes enfants » avec l'enfant");
    await p.click("#enfants a.class-card"); await p.waitForSelector("#enfant h1");
    const t = await p.textContent("#enfant");
    ok(/Présences/.test(t) && /Moyenne/.test(t), "page de l'enfant : présences et résultats");
    await p.waitForTimeout(800); await p.screenshot({ path: "/tmp/claude-0/s/632421285704/scratchpad/parent-enfant.png", fullPage: true });
    const q = await page(nav, "telephone", ens);
    await q.goto(B + "/app/#/"); await q.waitForSelector('a[href="#/classe/clParent1"]'); await q.click('a[href="#/classe/clParent1"]'); await q.waitForSelector("#carteParents");
    ok(true, "la classe montre la carte « Parents d'élèves »");
    await q.click("#carteParents"); await q.waitForSelector("#parentsClasse section");
    ok(/KOUADIO Jeanne/.test(await q.textContent("#parentsClasse")), "page de l'enseignant : le parent accepté");
    await q.waitForTimeout(800); await q.screenshot({ path: "/tmp/claude-0/s/632421285704/scratchpad/parents-classe.png", fullPage: true });
    await q.click('a[href$="/parents/codes"]'); await q.waitForSelector(".code-parent");
    ok((await q.$$(".code-parent")).length === 2, "papiers des codes : un par élève");
    await q.waitForTimeout(800); await q.screenshot({ path: "/tmp/claude-0/s/632421285704/scratchpad/parents-codes.png", fullPage: true });
    ok(!p.erreurs.length && !q.erreurs.length, "aucune erreur JavaScript" + (p.erreurs.concat(q.erreurs).length ? " : " + p.erreurs.concat(q.erreurs).join(" | ") : ""));
  } finally { await nav.close(); }
  sql("DELETE FROM liens_parents; DELETE FROM codes_parents; DELETE FROM parents_publication; DELETE FROM parents_reglages; DELETE FROM classes WHERE id = 'clParent1'");
  sql(`UPDATE users SET profil = 'enseignant', parent_jusqua = NULL WHERE id = 'dev:7'`);
  fin();
})().catch((e) => { console.error(e); process.exitCode = 1; });
