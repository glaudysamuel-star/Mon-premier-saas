// Carte « Relancer » des statistiques de l'admin : listes de relance des maîtres, directeurs, conseillers et inspecteurs,
// avec un bouton WhatsApp et le message déjà écrit. Comptes dev:2 à dev:8 (profils changés pendant le test, remis à la fin).
const { chromium } = require("playwright");
const { B, J, sql, suite, session, appel, page } = require("./outils");
const { ok, section, fin } = suite("45-relances");

(async () => {
  sql("DELETE FROM rate");
  const A = await session(1);
  for (const n of [2, 3, 4, 5, 6, 8]) await session(n);
  const now = Date.now();
  const nettoyer = () => sql(`DELETE FROM membres WHERE user_id = 'dev:4' OR ecole_id LIKE 'ec_rd_%'; DELETE FROM ecoles WHERE id LIKE 'ec_rd_%' OR directeur_id IN ('dev:3','dev:5','dev:8');
    DELETE FROM rattachements WHERE secteur_id LIKE 'sec_rd_%'; DELETE FROM secteurs WHERE id LIKE 'sec_rd_%' OR conseiller_id IN ('dev:3','dev:5','dev:8');
    DELETE FROM iepp_membres WHERE user_id = 'dev:4' OR iepp_id LIKE 'ie_rd_%'; DELETE FROM iepp_secteurs WHERE iepp_id LIKE 'ie_rd_%'; DELETE FROM iepps WHERE id LIKE 'ie_rd_%' OR inspecteur_id IN ('dev:3','dev:5','dev:8');
    DELETE FROM classes WHERE id LIKE 'cl_rd_%'; DELETE FROM impressions WHERE user_id IN ('dev:2','dev:6')`);
  const profil = (id, nom, p, extra = "") => sql(`UPDATE users SET nom = '${nom}', whatsapp = '+22507000000${id.slice(-1)}0', cgu_at = ${now}, profil = '${p}', suspendu = 0, abonne_jusqua = NULL ${extra} WHERE id = '${id}'`);
  const R = async () => (await appel(A, "/api/admin/statistiques")).j.relances;
  nettoyer();

  section("maîtres et directeurs");
  profil("dev:2", "KONAN Aya", "enseignant", `, essai_fin = ${now + 3 * J}, pays = 'CI'`);
  profil("dev:6", "KONAN Paul", "enseignant", `, essai_fin = ${now + 20 * J}, pays = 'BF'`);
  sql(`INSERT INTO classes (id, user_id, data, updated_at) VALUES ('cl_rd_1', 'dev:2', '{"classe":"CE1","eleves":[]}', ${now}), ('cl_rd_2', 'dev:6', '{"classe":"CM1","eleves":[{"id":"e1","nom":"BAMBA Issa"}]}', ${now})`);
  profil("dev:3", "KOUADIO Marie", "directeur"); profil("dev:4", "KONE Ali", "enseignant"); profil("dev:5", "KOUAMÉ Christelle", "directeur"); profil("dev:8", "KONAN Jeanne", "directeur");
  sql(`INSERT INTO ecoles (id, directeur_id, nom, code, cree_le) VALUES ('ec_rd_attente', 'dev:3', 'EPP Les Palmiers', 'RDATT1', ${now}), ('ec_rd_vide', 'dev:5', 'EPP Les Cocotiers', 'RDVID1', ${now})`);
  sql(`INSERT INTO membres (id, user_id, ecole_id, statut, demande_le) VALUES ('mb_rd_1', 'dev:4', 'ec_rd_attente', 'en_attente', ${now})`);
  let r = await R();
  ok(r.maitres.sans_eleves.some((x) => x.id === "dev:2") && !r.maitres.sans_eleves.some((x) => x.id === "dev:6"), "maître : classe sans élèves");
  ok(r.maitres.sans_fiche.some((x) => x.id === "dev:6" && x.pays === "BF") && !r.maitres.sans_fiche.some((x) => x.id === "dev:2"), "maître : élèves sans fiche imprimée (avec le pays)");
  ok(r.maitres.fin_7j.some((x) => x.id === "dev:2" && x.fin === now + 3 * J) && !r.maitres.fin_7j.some((x) => x.id === "dev:6"), "maître : essai qui finit dans 7 jours");
  sql(`INSERT INTO impressions (user_id, type, pendant, cree_le) VALUES ('dev:6', 'appel', 'essai', ${now})`);
  ok(!(await R()).maitres.sans_fiche.some((x) => x.id === "dev:6"), "maître qui a imprimé : plus dans la liste");
  sql(`UPDATE users SET abonne_jusqua = ${now + 100 * J} WHERE id = 'dev:2'`);
  ok(!(await R()).maitres.fin_7j.some((x) => x.id === "dev:2"), "maître abonné : pas relancé");
  sql(`UPDATE users SET abonne_jusqua = NULL WHERE id = 'dev:2'`);
  ok(r.directeurs.attente.some((x) => x.id === "ec_rd_attente" && x.n === 1 && x.lieu === "EPP Les Palmiers" && x.nom === "KOUADIO Marie"), "directeur : demande à accepter");
  ok(r.directeurs.vides.some((x) => x.id === "ec_rd_vide") && !r.directeurs.vides.some((x) => x.id === "ec_rd_attente"), "directeur : école sans enseignant");
  ok(r.directeurs.sansEcole.some((x) => x.id === "dev:8"), "directeur : école pas encore créée");
  sql("UPDATE users SET suspendu = 1 WHERE id = 'dev:8'");
  ok(!(await R()).directeurs.sansEcole.some((x) => x.id === "dev:8"), "compte suspendu : dans aucune liste");
  sql("UPDATE users SET suspendu = 0 WHERE id = 'dev:8'");
  ok((await appel(await session(4), "/api/admin/statistiques")).s === 403, "un enseignant ne voit pas les listes");

  section("écran de l'admin");
  const nav = await chromium.launch();
  const p = await page(nav, "telephone", A);
  await p.goto(B + "/admin/#/statistiques");
  await p.waitForSelector("#relances details[data-rd='maitres']");
  ok(await p.evaluate(() => document.querySelector("#relances").getBoundingClientRect().top < innerHeight), "carte « Relancer » en haut de la page");
  await p.click("details[data-rd='directeurs'] > summary"); await p.click("details[data-rd='directeurs.attente'] > summary");
  const lien = p.locator('a[data-rdcle="attente:ec_rd_attente"]');
  const href = decodeURIComponent(await lien.getAttribute("href"));
  ok(href.startsWith("https://wa.me/2250700000030?text=") && href.includes("1 enseignant(s) de EPP Les Palmiers") && href.includes("« Accepter »"), "directeur : bon numéro, message déjà écrit");
  await p.evaluate(() => document.querySelectorAll("[data-rdcle]").forEach((a) => a.addEventListener("click", (e) => e.preventDefault())));
  await lien.click();
  ok((await lien.textContent()).includes("Envoyé"), "après le clic : « ✓ Envoyé »");
  const fin7 = decodeURIComponent(await p.locator('a[data-rdcle="maitres.fin_7j:dev:2"]').getAttribute("href"));
  ok(fin7.includes("Votre essai gratuit se termine le") && fin7.includes("« Voir les formules »"), "maître, fin d'essai : date et « Voir les formules »");
  sql(`DELETE FROM impressions WHERE user_id = 'dev:6'`);
  await p.reload(); await p.waitForSelector("#relances");
  const bf = decodeURIComponent(await p.locator('a[data-rdcle="maitres.sans_fiche:dev:6"]').getAttribute("href"));
  ok(bf.includes("« Notes et moyennes »") && !bf.includes("ASER"), "maître du Burkina : message adapté (notes, pas d'ASER)");
  ok(decodeURIComponent(await p.locator('a[data-rdcle="maitres.sans_eleves:dev:2"]').getAttribute("href")).includes("en photo votre liste"), "maître, classe sans élèves : la photo de la liste");

  section("conseillers");
  nettoyer();
  for (const [id, nom] of [["dev:3", "KOUADIO Marie"], ["dev:5", "KOUAMÉ Christelle"], ["dev:8", "KONAN Jeanne"]]) profil(id, nom, "conseiller");
  sql(`INSERT INTO secteurs (id, conseiller_id, nom, code, cree_le) VALUES ('sec_rd_a', 'dev:3', 'Divo 2', 'SRDA1', ${now}), ('sec_rd_v', 'dev:5', 'Lakota 1', 'SRDV1', ${now})`);
  sql(`INSERT INTO rattachements (id, ecole_id, secteur_id, statut, demande_le) VALUES ('ra_rd_1', 'ec_rd_x1', 'sec_rd_a', 'en_attente', ${now}), ('ra_rd_2', 'ec_rd_x2', 'sec_rd_a', 'en_attente', ${now})`);
  r = await R();
  ok(r.conseillers.attente.some((x) => x.id === "sec_rd_a" && x.n === 2 && x.lieu === "Divo 2"), "conseiller : 2 écoles à accepter");
  ok(r.conseillers.vides.some((x) => x.id === "sec_rd_v") && !r.conseillers.vides.some((x) => x.id === "sec_rd_a"), "conseiller : secteur sans école");
  ok(r.conseillers.sans.some((x) => x.id === "dev:8"), "conseiller : secteur pas encore créé");
  await p.reload(); await p.waitForSelector("#relances");
  ok(decodeURIComponent(await p.locator('a[data-rdcle="conseillers.attente:sec_rd_a"]').getAttribute("href")).includes("2 école(s) ont demandé à rejoindre votre secteur Divo 2"), "conseiller : message des demandes");
  ok(decodeURIComponent(await p.locator('a[data-rdcle="conseillers.sans:dev:8"]').getAttribute("href")).includes("« Créer mon secteur »"), "conseiller : message pour créer le secteur");

  section("inspecteurs");
  nettoyer();
  for (const [id, nom] of [["dev:3", "KOUADIO Marie"], ["dev:5", "KOUAMÉ Christelle"], ["dev:8", "KONAN Jeanne"]]) profil(id, nom, "inspection");
  profil("dev:4", "KONE Ali", "inspection");
  sql(`INSERT INTO iepps (id, inspecteur_id, nom, code, cree_le) VALUES ('ie_rd_a', 'dev:3', 'Divo 3', 'IRDA1', ${now}), ('ie_rd_v', 'dev:5', 'Lakota', 'IRDV1', ${now})`);
  sql(`INSERT INTO iepp_membres (id, user_id, iepp_id, role, statut, demande_le) VALUES ('im_rd_1', 'dev:4', 'ie_rd_a', 'cpp', 'en_attente', ${now})`);
  sql(`INSERT INTO iepp_secteurs (id, secteur_id, iepp_id, statut, demande_le) VALUES ('is_rd_1', 'sec_rd_z', 'ie_rd_a', 'en_attente', ${now})`);
  r = await R();
  ok(r.inspecteurs.attente.some((x) => x.id === "ie_rd_a" && x.n === 2), "inspecteur : demandes (secteur + membre de l'équipe)");
  ok(r.inspecteurs.vides.some((x) => x.id === "ie_rd_v"), "inspecteur : inspection sans secteur");
  ok(r.inspecteurs.sans.some((x) => x.id === "dev:8") && !r.inspecteurs.sans.some((x) => x.id === "dev:4"), "compte Inspection sans inspection (un membre en attente n'y est pas)");
  await p.reload(); await p.waitForSelector("#relances");
  ok(decodeURIComponent(await p.locator('a[data-rdcle="inspecteurs.vides:ie_rd_v"]').getAttribute("href")).includes("« Envoyer le code sur WhatsApp »"), "inspecteur : message pour envoyer le code");
  ok(p.erreurs.length === 0, "aucune erreur JavaScript : " + p.erreurs.join(" | "));
  if (process.env.CAPTURE) { await p.click("details[data-rd='maitres'] > summary"); await p.click("details[data-rd='maitres.fin_7j'] > summary"); await p.screenshot({ path: process.env.CAPTURE }); }
  await nav.close();
  nettoyer();
  for (const id of ["dev:3", "dev:4", "dev:5", "dev:8"]) sql(`UPDATE users SET profil = 'enseignant' WHERE id = '${id}'`);
  fin();
})().catch((e) => { console.error(e); process.exit(1); });
