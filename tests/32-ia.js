// Aide par l'IA pour les fiches de leçon APC (CM1, CM2) : réglage de la clé Anthropic (chiffrée, masquée, super-admin seulement),
// interrupteur, abonnés seulement, 5 propositions par jour, demande vérifiée, réponse raccourcie, refus et pannes avec un message clair,
// bouton dans l'application. Tout passe par l'imitation de l'API Anthropic (tests/mock-saspay.js) : aucun appel réel, aucun coût.
// Comptes dev:1 (super-admin) et dev:2. Ne dépend d'aucun autre test.
const { chromium } = require("playwright");
const { B, M, J, sleep, sql, suite, session, appel, remiseAZero, page } = require("./outils");
const { ok, section, fin } = suite("32-ia");

const CLE = "sk-ant-api03-imitation-locale-" + "A".repeat(24) + "WXYZ"; // fausse clé, reconnue seulement par l'imitation locale
const demande = (o = {}) => ({ niveau: "CM1", discipline: "sciences", lecon: "Le corps humain", seance: "Identification des parties du corps humain (1)",
  materiel: "Planche", documentation: "Guide pédagogique", duree: "30 min", semaine: 12, ...o });

(async () => {
  const nav = await chromium.launch();
  try {
    remiseAZero();
    sql("DELETE FROM ia_generations"); sql("DELETE FROM reglages WHERE cle LIKE 'ia.%'");
    const A = await session(1), S = await session(2);
    remiseAZero(); // (base neuve : les comptes viennent d'être créés, on leur donne un profil et un essai)

    section("Hors service tant que la clé n'est pas enregistrée");
    let r = await appel(S, "/api/ia/lecon");
    ok(r.s === 200 && r.j.actif === false && r.j.parJour === 5, "état : hors service, 5 propositions par jour");
    r = await appel(S, "/api/ia/lecon", "POST", demande());
    ok(r.s === 503 && /pas disponible/.test(r.j.error), "hors service : message clair, rien n'est envoyé");

    section("Admin : clé Anthropic et interrupteur");
    ok((await appel(S, "/api/admin/ia")).s === 403 && (await appel(S, "/api/admin/ia", "POST", { cle: CLE })).s === 403, "un enseignant n'a pas accès au réglage");
    r = await appel(A, "/api/admin/ia", "POST", { actif: true });
    ok(r.s === 400 && r.j.erreurs.actif, "mise en service refusée sans clé");
    r = await appel(A, "/api/admin/ia", "POST", { cle: "sk_live_pas-la-bonne-cle-1234567890" });
    ok(r.s === 400 && /sk-ant-/.test(r.j.erreurs.cle), "clé qui ne commence pas par sk-ant- : refusée");
    r = await appel(A, "/api/admin/ia", "POST", { cle: CLE, actif: true });
    ok(r.s === 200, "clé enregistrée et aide mise en service");
    r = await appel(A, "/api/admin/ia");
    ok(r.j.actif === true && r.j.cle === "sk-ant-••••WXYZ" && !r.t.includes(CLE) && r.j.modele === "claude-haiku-5-5", "la clé n'est jamais renvoyée : seulement « sk-ant-••••WXYZ »");
    const stockee = sql("SELECT valeur FROM reglages WHERE cle = 'ia.anthropic.cle'")[0].valeur;
    ok(/^v1\./.test(stockee) && !stockee.includes("sk-ant"), "clé chiffrée dans la base");
    ok(sql("SELECT detail FROM journal_admin WHERE action = 'ia:reglages' ORDER BY id DESC LIMIT 1").every((x) => !x.detail.includes(CLE)), "journal de l'admin sans la clé");

    section("Abonnés seulement");
    sql(`UPDATE users SET essai_fin = ${Date.now() + 3 * J} WHERE id = 'dev:2'`); // (base neuve : le compte vient d'être créé)
    r = await appel(S, "/api/ia/lecon");
    ok(r.j.actif === true && r.j.abonne === false && r.j.essai === true && r.j.essaiRestantes === 3 && r.j.restantes === 3, "essai gratuit : 3 essais de l'IA pour tout l'essai");
    const jours = ["2026-01-01", "2026-01-02", "2026-01-03"]; // 3 propositions déjà faites, d'autres jours
    for (const j of jours) sql(`INSERT INTO ia_generations (user_id, jour, discipline, jetons_entree, jetons_sortie, cree_le) VALUES ('dev:2', '${j}', 'sciences', 1, 1, 1)`);
    r = await appel(S, "/api/ia/lecon", "POST", demande());
    ok(r.s === 403 && /3 essais gratuits/.test(r.j.error) && r.j.essaiRestantes === 0, "essai gratuit : après 3 essais (même d'autres jours), refusé avec « abonnez-vous »");
    sql("DELETE FROM ia_generations");
    sql(`UPDATE users SET essai_fin = ${Date.now() - J} WHERE id = 'dev:2'`);
    r = await appel(S, "/api/ia/lecon", "POST", demande());
    ok(r.s === 403 && /abonnés/.test(r.j.error) && !r.j.essai, "essai terminé : refusé, réservé aux abonnés");
    sql(`UPDATE users SET abonne_jusqua = ${Date.now() + 30 * J} WHERE id = 'dev:2'`);

    section("Demande vérifiée par le serveur");
    ok((await appel(S, "/api/ia/lecon", "POST", demande({ niveau: "PS" }))).s === 400, "préscolaire : refusé (du CP1 au CM2)");
    let rp = await appel(S, "/api/ia/lecon", "POST", demande({ niveau: "CP2", discipline: "ecriture" }));
    ok(rp.s === 400 && /CE1/.test(rp.j.error), "écriture : fiche à part au CE seulement (au CP, lecture-écriture)");
    const { lireDemande } = await import("../src/ia.js"); // même vérification que la route, sans appel (limite de tentatives)
    ok(/CP1 au CE2/.test(lireDemande(demande({ discipline: "lecture", modele: "pnapas" })).erreur || ""), "fiche pratique PNAPAS au CM1 : refusée (du CP1 au CE2)");
    ok(/français et les mathématiques/.test(lireDemande(demande({ niveau: "CE1", discipline: "edhc", modele: "pnapas" })).erreur || ""), "fiche pratique PNAPAS en EDHC : refusée (français et maths seulement)");
    const dpn = lireDemande(demande({ niveau: "CE2", discipline: "maths", modele: "pnapas", theme: "Les nombres", support: "Image du livre" })).demande;
    ok(dpn && dpn.modele === "pnapas" && dpn.theme === "Les nombres" && lireDemande(demande({ theme: "X", support: "Y", competence: "C1" })).demande.support === "" && lireDemande(demande({ theme: "X", competence: "C1" })).demande.competence === "C1" && lireDemande(demande({ theme: "X" })).demande.theme === "X" && dpn.competence === "", "PNAPAS au CE2 en maths : thème et support ; APC : compétence et thème, pas de support");
    ok(!("avecSituation" in dpn), "PNAPAS : plus de choix avec ou sans situation (toujours une mise en situation)");
    ok((await appel(S, "/api/ia/lecon", "POST", demande({ discipline: "danse" }))).s === 400, "discipline inconnue : refusée");
    ok(lireDemande(demande({ discipline: "histoire" })).demande?.discipline === "histoire" && lireDemande(demande({ discipline: "geo" })).demande?.discipline === "geo", "histoire et géographie acceptées séparément");
    ok((await appel(S, "/api/ia/lecon", "POST", demande({ lecon: " " }))).s === 400, "sans leçon : refusé");
    ok((await appel(S, "/api/ia/lecon", "POST", "pas du json")).s === 400, "corps illisible : refusé");

    section("Proposition de l'IA");
    await fetch(M + "/__anthropic"); // (vide au départ)
    r = await appel(S, "/api/ia/lecon", "POST", demande({ lecon: "Le corps humain\u0000" + "y".repeat(400) }));
    ok(r.s === 200 && r.j.restantes === 4, "proposition reçue ; encore 4 aujourd'hui");
    const f = r.j.fiche || {};
    ok(f.habiletes?.length === 2 && f.habiletes[0].h === "Identifier" && f.habiletes[0].c, "habiletés : lignes vides retirées, clés de la fiche (h, c)");
    ok(f.competence === "Traiter une situation relative au corps humain" && f.theme === "Le corps humain", "compétence et thème proposés (champs de la fiche)");
    ok(f.situation?.length === 1500, "situation trop longue : coupée à 1 500 caractères");
    ok(f.deroulement?.length === 3 && f.deroulement[1].strat === "TG" && f.deroulement[1].ens.includes("\n"), "déroulement : 3 étapes, retours à la ligne gardés");
    ok(f.deroulement[1].ill?.t === "numeration" && f.deroulement[1].ill.d === "6745" && !f.deroulement[0].ill && !JSON.stringify(f).includes("pirate"), "illustration gardée (type connu seulement)");
    const envois = await (await fetch(M + "/__anthropic")).json(), dernier = envois[envois.length - 1];
    ok(dernier.model === "claude-haiku-5-5" && dernier.format === "json_schema" && dernier.thinking === "adaptive" && dernier.version, "envoi : Claude Haiku 5.5, réponse JSON imposée, version d'API");
    ok(dernier.cle === CLE.slice(0, 12) && /Niveau : CM1/.test(dernier.msg) && /Discipline : Sciences/.test(dernier.msg) && !/\u0000/.test(dernier.msg) && !/y{201}/.test(dernier.msg),
      "envoi : clé déchiffrée côté serveur, en-tête de la fiche nettoyé et raccourci");
    const g = sql("SELECT user_id, discipline, jetons_entree, jetons_sortie FROM ia_generations")[0];
    ok(g && g.user_id === "dev:2" && g.discipline === "sciences" && g.jetons_entree === 900 && g.jetons_sortie === 1200, "proposition notée (jetons, pour suivre le coût)");

    section("Refus et pannes : message clair, quota non entamé");
    r = await appel(S, "/api/ia/lecon", "POST", demande({ lecon: "REFUS" }));
    ok(r.s === 422 && /Reformulez/.test(r.j.error), "refus de l'IA : message clair");
    r = await appel(S, "/api/ia/lecon", "POST", demande({ lecon: "PANNE" }));
    ok(r.s === 502 && /WhatsApp/.test(r.j.error) && !/500|api_error|imitation/.test(r.j.error), "panne : message sans détail technique, avec WhatsApp");
    r = await appel(S, "/api/ia/lecon", "POST", demande({ lecon: "CLE" }));
    ok(r.s === 502, "clé refusée par Anthropic : même message pour l'enseignant");
    ok(sql("SELECT message FROM erreurs WHERE lieu = 'ia.lecon'").every((e) => !e.message.includes(CLE.slice(8))) && sql("SELECT COUNT(*) n FROM erreurs WHERE lieu = 'ia.lecon'")[0].n >= 3,
      "erreurs notées pour l'admin, sans la clé");
    ok((await appel(S, "/api/ia/lecon")).j.restantes === 4, "les échecs ne comptent pas dans les 5 du jour");

    section("5 propositions par jour");
    sql("DELETE FROM rate"); // les essais ci-dessus comptent dans la limite de 10 par heure
    for (let i = 0; i < 4; i++) r = await appel(S, "/api/ia/lecon", "POST", demande());
    ok(r.s === 200 && r.j.restantes === 0, "5e proposition : plus rien aujourd'hui");
    r = await appel(S, "/api/ia/lecon", "POST", demande());
    ok(r.s === 429 && /Revenez demain/.test(r.j.error), "6e : refusée, « Revenez demain »");
    sql("UPDATE ia_generations SET jour = '2000-01-01'");
    ok((await appel(S, "/api/ia/lecon")).j.restantes === 5, "le lendemain : de nouveau 5");
    sql("UPDATE users SET suspendu = 1 WHERE id = 'dev:2'");
    ok((await appel(S, "/api/ia/lecon", "POST", demande())).s === 403, "compte suspendu : refusé");
    sql("UPDATE users SET suspendu = 0 WHERE id = 'dev:2'");
    r = await appel(A, "/api/admin/ia");
    ok(r.j.usage.jours30 === 5 && r.j.usage.comptes30 === 1 && r.j.usage.jetonsEntree30 === 4500, "admin : utilisation des 30 derniers jours");

    section("Application (téléphone)");
    sql("DELETE FROM ia_generations"); sql("DELETE FROM rate");
    for (const c of (await appel(S, "/api/classes")).j.classes.filter((c) => !c.deleted)) await appel(S, `/api/classes/${c.id}`, "DELETE", { updatedAt: Date.now() });
    const id = "iaCm" + Date.now().toString(36), lid = "lc" + Date.now().toString(36);
    const lecon = { id: lid, creeLe: Date.now(), discipline: "sciences", date: "2026-12-08", semaine: null, semaineAuto: true, lecon: "Le corps humain", leconAuto: false, competence: "", competenceAuto: false, theme: "", themeAuto: false,
      seance: "Identification (1)", materiel: "Planche", documentation: "Guide pédagogique", duree: "30 min", habiletes: [{ h: "Lire", c: "un texte" }], situation: "Ma situation", deroulement: [{ phase: "", ens: "", strat: "", elev: "" }] };
    await appel(S, `/api/classes/${id}`, "PUT", { data: { classe: "CM1 A", niveau: "CM1", annee: "2026-2027", ecole: "EPP Les Flamboyants", eleves: [], lecons: [lecon] }, updatedAt: Date.now() });
    const p = await page(nav, "telephone", S);
    await p.goto(`${B}/app/`); await p.waitForSelector(`a[href="#/classe/${id}"]`);
    await p.goto(`${B}/app/#/classe/${id}/lecon/${lid}`); await p.waitForSelector("#lcIABtn", { timeout: 10000 }).catch(() => {});
    ok(await p.isVisible("#lcIABtn") && /Encore 5 propositions/.test(await p.textContent("#lcIAInfo")), "abonné : bouton « Remplir avec l'aide de l'IA », 5 propositions restantes");
    let dialogue = "";
    p.once("dialog", (dl) => { dialogue = dl.message(); dl.accept(); });
    await p.click("#lcIABtn");
    await p.waitForSelector("#lcIAMsg", { timeout: 15000 }).catch(() => {});
    ok(/remplacer/.test(dialogue), "fiche déjà commencée : confirmation avant de remplacer");
    ok(/relisez-la et corrigez-la/.test(await p.textContent("#lcIAMsg")) && /Encore 4/.test(await p.textContent("#lcIAInfo")), "après : « relisez et corrigez », encore 4");
    ok(/Awa se blesse/.test(await p.inputValue("#lcSit")) && await p.inputValue('[data-hab="h"][data-i="0"]') === "Identifier" && (await p.$$("#lcDer details")).length === 3,
      "habiletés, situation et déroulement remplis");
    ok(!!(await p.$('[data-illap="1"] .ill-num')) && await p.inputValue('[data-ill="t"][data-i="1"]') === "numeration", "étape 2 : tableau de numération dessiné, modifiable");
    await p.selectOption('[data-ill="t"][data-i="0"]', "base10"); await p.fill('[data-ill="d"][data-i="0"]', "2483");
    ok((await p.$$('[data-illap="0"] .ill-b10 svg')).length === 17, "illustration choisie à la main : matériel base 10 de 2 483 (2 cubes, 4 plaques, 8 barres, 3 carrés)");
    await sleep(1800);
    const enr = (await appel(S, "/api/classes")).j.classes.find((c) => c.id === id);
    ok(enr && enr.data.lecons[0].deroulement.length === 3 && enr.data.lecons[0].lecon === "Le corps humain", "fiche enregistrée (synchronisée), en-tête inchangé");
    ok(enr.data.lecons[0].competence === "Traiter une situation relative au corps humain" && enr.data.lecons[0].theme === "Le corps humain", "compétence et thème vides : remplis par la proposition de l'IA");
    await p.goto(`${B}/app/#/classe/${id}/lecon/${lid}/fiche`); await p.waitForSelector(".lc-fiche", { timeout: 10000 }).catch(() => {});
    ok((await p.$$(".lc-fiche .ill-num")).length === 1 && (await p.$$(".lc-fiche .ill-b10")).length === 1, "fiche imprimée : les 2 illustrations dans la colonne des élèves");
    await p.screenshot({ path: "/tmp/claude-0/s/632421285704/scratchpad/fiche-ill.png", fullPage: true });
    ok(p.erreurs.length === 0, "aucune erreur JavaScript" + (p.erreurs.length ? " : " + p.erreurs.join(" | ") : ""));
    section("Préscolaire : fiche de préparation (même route, mêmes 5 par jour)");
    ok(/préscolaire/.test(lireDemande({ modele: "presco", niveau: "CM1", discipline: "aec", lecon: "MODELAGE" }).erreur || ""), "modèle préscolaire en CM1 : refusé");
    ok(/discipline/.test(lireDemande({ modele: "presco", niveau: "GS", discipline: "sciences", lecon: "MODELAGE" }).erreur || ""), "discipline hors programme du préscolaire : refusée");
    const idp = "iaPs" + Date.now().toString(36), fp = "pr" + Date.now().toString(36);
    const prepa = { id: fp, creeLe: Date.now(), date: "2026-12-30", discipline: "aec", theme: "ARTS PLASTIQUES", lecon: "MODELAGE", seance: "Séance 1/3 : les boules",
      materiel: "", documentation: "", duree: "20 min", habiletes: [["Identifier", "la pâte à modeler"], ["Réaliser", "des boules"]], situation: "Les élèves de la GS préparent la fête.", etapes: [{ etape: "", maitre: "", strategie: "", enfants: "" }] };
    await appel(S, `/api/classes/${idp}`, "PUT", { data: { classe: "GS A", niveau: "GS", annee: "2026-2027", ecole: "EPP Les Flamboyants", eleves: [], presco: { prepas: [prepa] } }, updatedAt: Date.now() });
    await p.goto(`${B}/app/#/`); await p.reload(); await p.waitForSelector(`a[href="#/classe/${idp}"]`, { timeout: 10000 }).catch(() => {});
    await p.goto(`${B}/app/#/classe/${idp}/prepa/${fp}`); await p.waitForSelector("#prIABtn", { timeout: 10000 }).catch(() => {});
    ok(await p.isVisible("#prIABtn") && /Encore 4 propositions/.test(await p.textContent("#prIAInfo")), "préscolaire : bouton de l'IA, même compteur (encore 4)");
    await p.click("#prIABtn");
    await p.waitForSelector("#prIAMsg", { timeout: 15000 }).catch(() => {});
    ok(/relisez-la/.test(await p.textContent("#prIAMsg").catch(() => "")) && /Encore 3/.test(await p.textContent("#prIAInfo").catch(() => "")), "après : « relisez et corrigez », encore 3");
    const ep = (await (await fetch(M + "/__anthropic")).json()).at(-1);
    ok(/préscolaire/.test(ep.msg) && /grande section/.test(ep.msg) && /Identifier : la pâte à modeler/.test(ep.msg) && /Situation du programme/.test(ep.msg), "envoi : section, habiletés et situation du programme");
    await sleep(1800);
    const ps = (await appel(S, "/api/classes")).j.classes.find((c) => c.id === idp)?.data.presco.prepas[0] || {};
    ok(ps.etapes?.length === 3 && ps.etapes[0].etape === "Présentation – Rappel" && ps.habiletes[0][1] === "la pâte à modeler" && /fête/.test(ps.situation) && ps.documentation === "Programme éducatif et guide d’exécution",
      "déroulement rempli ; habiletés et situation du programme gardées ; documentation remise");
    ok(sql(`SELECT discipline FROM ia_generations WHERE discipline = 'ps-aec'`).length === 1, "proposition notée (préscolaire, AEC)");
    ok(ps.etapes[1].ill?.t === "numeration" && !!(await p.$('[data-i="1"] [data-pillap] .ill-num')), "préscolaire : illustration de l'IA gardée et dessinée dans l'étape");
    await p.selectOption('[data-i="0"] [data-pill="t"]', "objets"); await p.fill('[data-i="0"] [data-pill="d"]', "5 triangles");
    ok((await p.$$('[data-i="0"] [data-pillap] .ill-objets svg')).length === 5, "préscolaire : illustration choisie à la main (5 triangles à compter)");
    ok(p.erreurs.length === 0, "aucune erreur JavaScript" + (p.erreurs.length ? " : " + p.erreurs.join(" | ") : ""));
    // Fiche demandée par écrit : Fichéo trouve la discipline, crée la fiche et lance l'IA tout seul, avec la demande de l'enseignant
    sql("DELETE FROM rate");
    await p.goto(`${B}/app/#/classe/${id}/lecons`); await p.waitForSelector("#lcCmd");
    await p.fill("#lcCmd", "Leçon du CM2 sur le paludisme"); await p.click("#lcCmdBtn");
    ok(/cette classe est en CM1/.test(await p.textContent("#lcCmdMsg")), "demande écrite : autre niveau que la classe, message clair");
    await p.fill("#lcCmd", "Leçon de sciences sur le paludisme"); await p.click("#lcCmdBtn");
    await p.waitForSelector("#lcIAMsg", { timeout: 20000 }).catch(() => {});
    const envoi = (await (await fetch(M + "/__anthropic")).json()).at(-1), texteEnvoi = JSON.stringify(envoi);
    ok(await p.inputValue("#lcLecon") === "Le paludisme" && /relisez-la et corrigez-la/.test(await p.textContent("#lcIAMsg").catch(() => "")),
      "demande écrite : fiche créée (leçon « Le paludisme ») et remplie par l'IA sans autre clic");
    ok(/Leçon : Le paludisme/.test(texteEnvoi) && /Demande écrite de l'enseignant/.test(texteEnvoi) && /sciences sur le paludisme/.test(texteEnvoi), "demande écrite : envoyée à l'IA avec la leçon");
    ok(/relisez-la avant d’imprimer/.test(await p.textContent("#lcRevoir")) && /intitulé exact de la leçon/.test(await p.textContent("#lcRevoir")), "fiche remplie par l'IA : liste « relisez avant d'imprimer » en haut");
    await p.click("#lcImprimer"); await p.waitForSelector("#lcVerOk");
    ok(await p.isDisabled("#lcVerOk") && (await p.$$("[data-coche]")).length === 5 && /La durée/.test(await p.textContent(".sheet")) && !p.url().endsWith("/fiche"), "Fiche à imprimer : d'abord 5 parties à cocher (dont la durée), bouton grisé");
    for (const c of await p.$$("[data-coche]")) await c.check();
    await p.click("#lcVerOk"); await p.waitForSelector("#fiche", { timeout: 10000 }).catch(() => {});
    ok(p.url().endsWith("/fiche") && !/pas encore relue/.test(await p.textContent("#view")), "tout coché : la fiche à imprimer s'ouvre, sans rappel");
    sql("DELETE FROM ia_generations WHERE id = (SELECT MAX(id) FROM ia_generations)"); // (la suite compte les propositions d'avant)
    sql("UPDATE users SET abonne_jusqua = NULL WHERE id = 'dev:2'");
    sql(`UPDATE users SET essai_fin = ${Date.now() + 3 * J} WHERE id = 'dev:2'`); // essai : 2 propositions déjà faites, il reste 1 essai
    await p.goto(`${B}/app/#/classe/${id}`); await p.goto(`${B}/app/#/classe/${id}/lecon/${lid}`); await p.waitForSelector("#lcIABtn", { timeout: 10000 }).catch(() => {});
    ok(await p.isVisible("#lcIABtn") && /il vous reste 1 essai de l’IA/.test(await p.textContent("#lcIAInfo")), "essai gratuit : bouton, « il vous reste 1 essai »");
    p.once("dialog", (dl) => dl.accept());
    await p.click("#lcIABtn"); await p.waitForSelector("#lcIAMsg", { timeout: 15000 }).catch(() => {});
    ok(/Abonnez-vous/.test(await p.textContent("#lcIAInfo")) && await p.isDisabled("#lcIABtn"), "dernier essai utilisé : bouton grisé, « abonnez-vous »");
    await p.goto(`${B}/app/#/classe/${idp}`); await p.goto(`${B}/app/#/classe/${idp}/prepa/${fp}`); await p.waitForSelector("#prIA:not([hidden])", { timeout: 10000 }).catch(() => {});
    ok(!(await p.$("#prIABtn")) && /3 essais gratuits/.test(await p.textContent("#prIA")) && await p.$('#prIA a[href^="#/abonnement"]'), "préscolaire, essais épuisés : lien vers les formules");
    sql(`UPDATE users SET essai_fin = ${Date.now() - J} WHERE id = 'dev:2'`);
    await p.goto(`${B}/app/#/classe/${id}`); await p.goto(`${B}/app/#/classe/${id}/lecon/${lid}`);
    await p.waitForSelector("#lcIA:not([hidden])", { timeout: 10000 }).catch(() => {});
    ok(!(await p.$("#lcIABtn")) && await p.$('#lcIA a[href="#/abonnement"]'), "non abonné : pas de bouton, lien vers les formules");
    await appel(A, "/api/admin/ia", "POST", { actif: false });
    await p.goto(`${B}/app/#/classe/${id}`); await p.goto(`${B}/app/#/classe/${id}/lecon/${lid}`); await p.waitForSelector("#lcLecon"); await sleep(800);
    ok(await p.isHidden("#lcIA"), "aide hors service : rien n'apparaît");

    section("Admin (écran)");
    const pa = await page(nav, "ordinateur", A);
    await pa.goto(`${B}/admin/#/reglages`); await pa.waitForSelector("#fIA", { timeout: 10000 }).catch(() => {});
    ok(/sk-ant-••••WXYZ/.test(await pa.getAttribute('#fIA [name="cle"]', "placeholder") || "") && !(await pa.content()).includes(CLE), "carte « Aide par l'IA » : clé masquée");
  } finally {
    sql("DELETE FROM ia_generations"); sql("DELETE FROM reglages WHERE cle LIKE 'ia.%'"); sql(`UPDATE users SET abonne_jusqua = NULL, suspendu = 0, essai_fin = ${Date.now() + 3 * J} WHERE id = 'dev:2'`);
    await nav.close();
    fin();
  }
})();
