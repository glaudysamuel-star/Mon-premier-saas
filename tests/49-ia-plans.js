// Aide par l'IA sur le plan de session (hebdomadaire et par groupes de niveau) et sur la fiche de réflexion,
// avec les 3 essais de l'essai gratuit (communs à toutes les fiches). Tout passe par l'imitation de l'API (tests/mock-saspay.js).
// Comptes dev:1 (super-admin) et dev:2 (en essai). Ne dépend d'aucun autre test.
const { chromium } = require("playwright");
const { B, J, sleep, sql, suite, session, appel, remiseAZero, page } = require("./outils");
const { ok, section, fin } = suite("49-ia-plans");

const CLE = "sk-ant-api03-imitation-locale-" + "A".repeat(24) + "WXYZ"; // fausse clé, reconnue seulement par l'imitation locale
const JOURS = ["lundi", "mardi", "jeudi", "vendredi"];
const vide = (n, duree) => Object.fromEntries(JOURS.map((j) => [j, Array.from({ length: n }, (_, i) => ({ obj: "", act: "", strat: "", mat: "", duree: duree ? duree(i) : "", ...(n === 2 ? { com: "" } : {}) }))]));

(async () => {
  const nav = await chromium.launch();
  try {
    const A = await session(1), S = await session(2);
    remiseAZero(); sql("DELETE FROM ia_generations");
    await appel(A, "/api/admin/ia", "POST", { cle: CLE, actif: true });

    section("Demandes vérifiées par le serveur");
    let r = await appel(S, "/api/ia/lecon", "POST", { modele: "reflexion", rubriques: [{ k: "", label: "" }] });
    ok(r.s === 400, "fiche de réflexion sans rubrique : refusée");
    r = await appel(S, "/api/ia/lecon", "POST", { modele: "planG", discipline: "lecture", groupes: [{ nom: "A" }] });
    ok(r.s === 400, "plan par groupes sans les deux groupes : refusé");
    ok(sql("SELECT COUNT(*) AS n FROM ia_generations")[0].n === 0, "demandes refusées : aucun essai compté");

    const id = "iaPl" + Date.now().toString(36);
    const plan = { id: "pl1", creeLe: Date.now(), semaine: "12", du: "2027-01-11", au: "2027-01-15", niveau: "CE1", objMensuel: "Les nombres jusqu'à 100", objSemaine: "Compter jusqu'à 20", jours: vide(2) };
    plan.jours.lundi[0].com = "Bien suivi";
    const planG = { id: "pg1", creeLe: Date.now(), modele: "groupes", discipline: "lecture", semaine: "12", du: "2027-01-11", au: "2027-01-15", mois: "Janvier",
      groupes: [{ nom: "Débutant-Lettre-Mot", objMois: "", objSem: "Lire des syllabes" }, { nom: "Paragraphe-Histoire-Compréhension", objMois: "", objSem: "Lire un paragraphe" }], jours: vide(3, (i) => (i ? "30 min" : "15 min")) };
    await appel(S, `/api/classes/${id}`, "PUT", { data: { classe: "CE1 A", niveau: "CE1", annee: "2026-2027", enseignant: "YAO Koffi", eleves: [], plans: [plan, planG], reflexions: [] }, updatedAt: Date.now() });
    const p = await page(nav, "telephone", S);
    await p.goto(`${B}/app/`); await p.waitForSelector(`a[href="#/classe/${id}"]`, { timeout: 20000 });

    section("Plan de session hebdomadaire");
    await p.goto(`${B}/app/#/classe/${id}/plan/pl1`); await p.waitForSelector("#iaBtn", { timeout: 15000 }).catch(() => {});
    ok(await p.isVisible("#iaBtn") && /il vous reste 3 essais/.test(await p.textContent("#iaInfo")), "bouton de l'IA, « il vous reste 3 essais »");
    await p.click("#iaBtn"); await p.waitForSelector("#iaMsg", { timeout: 15000 }).catch(() => {});
    ok(/relisez-la/.test(await p.textContent("#iaMsg").catch(() => "")) && /il vous reste 2 essais/.test(await p.textContent("#iaInfo")), "après : « relisez et corrigez », il reste 2 essais");
    await sleep(1800);
    let cl = (await appel(S, "/api/classes")).j.classes.find((x) => x.id === id).data;
    let x = cl.plans.find((y) => y.id === "pl1");
    ok(JOURS.every((j) => x.jours[j].length === 2 && x.jours[j].every((s) => /Compter/.test(s.obj) && s.duree === "30 min")) && /vendredi, séance 2|jour 4, séance 2/.test(x.jours.vendredi[1].obj),
      "8 séances remplies (4 jours × 2), dans l'ordre");
    ok(x.jours.lundi[0].com === "Bien suivi" && x.objSemaine === "Compter jusqu'à 20" && x.objMensuel === "Les nombres jusqu'à 100", "commentaires et objectifs écrits gardés");

    section("Plan hebdomadaire imprimé : modèle officiel en couleur");
    await p.goto(`${B}/app/#/classe/${id}/plan/pl1/fiche`); await p.waitForSelector("#fiche");
    ok(!!(await p.$(".pg-haut")) && !!(await p.$(".pg-titre")) && /RÉPUBLIQUE DE CÔTE D’IVOIRE/.test(await p.textContent("#fiche")) && /COMMENTAIRES/.test(await p.textContent("#fiche")) && (await p.$$(".pg-teinte")).length > 0,
      "en-tête officiel, titre encadré, lignes en couleur, colonne commentaires");

    section("Plan de session par groupes de niveau");
    await p.goto(`${B}/app/#/classe/${id}/plans`); await p.goto(`${B}/app/#/classe/${id}/plan/pg1`); await p.waitForSelector("#iaBtn", { timeout: 15000 }).catch(() => {});
    ok(await p.isVisible("#iaBtn") && /il vous reste 2 essais/.test(await p.textContent("#iaInfo")), "même compteur d'essais (2)");
    await p.click("#iaBtn"); await p.waitForSelector("#iaMsg", { timeout: 15000 }).catch(() => {});
    await sleep(1800);
    cl = (await appel(S, "/api/classes")).j.classes.find((y) => y.id === id).data; x = cl.plans.find((y) => y.id === "pg1");
    ok(["lundi", "mardi", "jeudi"].every((j) => x.jours[j].length === 3 && x.jours[j].every((s) => /syllabes/.test(s.obj))) && x.jours.vendredi.every((s) => s.obj === ""),
      "3 lignes par jour remplies ; jour manquant dans la réponse : laissé vide");
    ok(x.jours.lundi[0].duree === "15 min" && x.jours.lundi[1].duree === "30 min", "durées gardées");
    ok(x.groupes[0].objSem === "Lire des syllabes" && x.groupes[0].objMois === "Mois proposé 1" && x.groupes[1].objMois === "Mois proposé 2", "objectifs vides proposés par l'IA, objectifs écrits gardés");
    const envoi = (await (await fetch(require("./outils").M + "/__anthropic")).json()).at(-1);
    ok(/Débutant-Lettre-Mot/.test(envoi.msg) && /Lire un paragraphe/.test(envoi.msg) && /lecture/.test(envoi.msg), "envoi : noms et objectifs des deux groupes");

    section("Fiche de réflexion");
    await p.goto(`${B}/app/#/classe/${id}/reflexions`); await p.waitForSelector("#newRef"); await p.click("#newRef");
    await p.waitForSelector("#iaBtn", { timeout: 15000 }).catch(() => {});
    ok(await p.isVisible("#iaBtn") && /il vous reste 1 essai de l’IA/.test(await p.textContent("#iaInfo")), "bouton, il reste 1 essai");
    await p.fill("textarea[data-c=ame] >> nth=0", "eleves lents a la recherche"); await sleep(1500);
    p.once("dialog", (dl) => dl.accept());
    await p.click("#iaBtn"); await p.waitForSelector("#iaMsg", { timeout: 15000 }).catch(() => {});
    ok(/Abonnez-vous/.test(await p.textContent("#iaInfo").catch(() => "")) && await p.isDisabled("#iaBtn"), "dernier essai utilisé : bouton grisé, « abonnez-vous »");
    await sleep(1800);
    cl = (await appel(S, "/api/classes")).j.classes.find((y) => y.id === id).data;
    const rf = cl.reflexions[0], lignes = Object.entries(rf.rep || {}).filter(([, v]) => v.pos || v.ame || v.sug);
    ok(lignes.length >= 10 && lignes.every(([, v]) => v.pos && v.ame && v.sug) && rf.rep.routine?.ame === "Les élèves ont manqué de temps pour la recherche.",
      `toute la fiche remplie (${lignes.length} rubriques, 3 colonnes chacune)`);
    const envoiRf = (await (await fetch(require("./outils").M + "/__anthropic")).json()).at(-1);
    ok(/eleves lents/.test(envoiRf.msg) && /Plan de la semaine/.test(envoiRf.msg) && /Compter jusqu'à 20/.test(envoiRf.msg), "envoi : notes du maître et plan de la même semaine");
    ok(JSON.stringify(sql("SELECT discipline FROM ia_generations ORDER BY id").map((y) => y.discipline)) === JSON.stringify(["plan", "plan-lecture", "reflexion"]), "3 essais notés : plan, plan-lecture, reflexion");
    r = await appel(S, "/api/ia/lecon", "POST", { modele: "plan", niveau: "CE1", objSemaine: "Compter" });
    ok(r.s === 403 && /3 essais gratuits/.test(r.j.error), "4e demande pendant l'essai : refusée, « abonnez-vous »");
    ok(p.erreurs.length === 0, "aucune erreur JavaScript" + (p.erreurs.length ? " : " + p.erreurs.join(" | ") : ""));

    section("Abonné : 5 par jour, même bouton");
    sql(`UPDATE users SET abonne_jusqua = ${Date.now() + 30 * J} WHERE id = 'dev:2'`); sql("DELETE FROM ia_generations");
    await p.goto(`${B}/app/#/classe/${id}/plans`); await p.goto(`${B}/app/#/classe/${id}/plan/pl1`); await p.waitForSelector("#iaBtn", { timeout: 15000 }).catch(() => {});
    ok(/Encore 5 propositions aujourd’hui/.test(await p.textContent("#iaInfo").catch(() => "")), "abonné : « encore 5 propositions aujourd'hui »");
  } finally {
    sql("DELETE FROM ia_generations"); sql("DELETE FROM reglages WHERE cle LIKE 'ia.%'"); sql(`UPDATE users SET abonne_jusqua = NULL, essai_fin = ${Date.now() + 3 * J} WHERE id = 'dev:2'`);
    await nav.close();
    fin();
  }
})();
