// Listes de relance des directeurs (carte « Directeurs » des statistiques de l'admin) : demandes à accepter,
// école sans enseignant, école pas encore créée ; bouton WhatsApp avec le message déjà écrit. Comptes dev:3, dev:4, dev:5, dev:8.
const { chromium } = require("playwright");
const { B, sql, suite, session, appel, page } = require("./outils");
const { ok, section, fin } = suite("45-relances-directeurs");

(async () => {
  const A = await session(1), E = await session(4);
  for (const n of [3, 5, 8]) await session(n);
  const now = Date.now();
  const nettoyer = () => sql("DELETE FROM membres WHERE ecole_id IN ('ec_rd_attente','ec_rd_vide') OR user_id = 'dev:4'; DELETE FROM ecoles WHERE id IN ('ec_rd_attente','ec_rd_vide') OR directeur_id IN ('dev:3','dev:5','dev:8')");
  nettoyer();
  sql(`UPDATE users SET nom = 'KOUADIO Marie', whatsapp = '+2250700000003', cgu_at = ${now}, profil = 'directeur', suspendu = 0 WHERE id = 'dev:3'`);
  sql(`UPDATE users SET nom = 'KONAN Paul', whatsapp = '+2250700000004', cgu_at = ${now}, profil = 'enseignant', suspendu = 0 WHERE id = 'dev:4'`);
  sql(`UPDATE users SET nom = 'KOUAMÉ Christelle', whatsapp = '+2250700000005', cgu_at = ${now}, profil = 'directeur', suspendu = 0 WHERE id = 'dev:5'`);
  sql(`UPDATE users SET nom = 'KONAN Jeanne', whatsapp = '+2250700000008', cgu_at = ${now}, profil = 'directeur', suspendu = 0 WHERE id = 'dev:8'`);
  sql(`INSERT INTO ecoles (id, directeur_id, nom, code, cree_le) VALUES ('ec_rd_attente', 'dev:3', 'EPP Les Palmiers', 'RDATT1', ${now}), ('ec_rd_vide', 'dev:5', 'EPP Les Cocotiers', 'RDVID1', ${now})`);
  sql(`INSERT INTO membres (id, user_id, ecole_id, statut, demande_le) VALUES ('mb_rd_1', 'dev:4', 'ec_rd_attente', 'en_attente', ${now})`);

  section("serveur");
  const r = (await appel(A, "/api/admin/statistiques")).j.directeurs.relances;
  ok(r && r.attente.some((x) => x.id === "ec_rd_attente" && x.attente === 1 && x.whatsapp === "+2250700000003"), "demande à accepter : école, nombre et numéro du directeur");
  ok(r.vides.some((x) => x.id === "ec_rd_vide") && !r.vides.some((x) => x.id === "ec_rd_attente"), "école sans enseignant (une école avec une demande n'y est pas)");
  ok(r.sansEcole.some((x) => x.id === "dev:8") && !r.sansEcole.some((x) => x.id === "dev:3"), "directeur sans école");
  sql("UPDATE users SET suspendu = 1 WHERE id = 'dev:8'");
  ok(!(await appel(A, "/api/admin/statistiques")).j.directeurs.relances.sansEcole.some((x) => x.id === "dev:8"), "compte suspendu : pas dans les listes");
  sql("UPDATE users SET suspendu = 0 WHERE id = 'dev:8'");
  ok((await appel(E, "/api/admin/statistiques")).s === 403, "un enseignant ne voit pas les listes");

  section("écran de l'admin");
  const nav = await chromium.launch();
  const p = await page(nav, "telephone", A);
  await p.goto(B + "/admin/#/statistiques");
  await p.waitForSelector('details[data-rd="attente"]');
  await p.click('details[data-rd="attente"] summary');
  const lien = p.locator('details[data-rd="attente"] a[data-rdcle="attente:ec_rd_attente"]');
  const href = decodeURIComponent(await lien.getAttribute("href"));
  ok(href.startsWith("https://wa.me/2250700000003?text=") && href.includes("1 enseignant(s) de EPP Les Palmiers") && href.includes("« Accepter »"), "bouton WhatsApp : bon numéro, message déjà écrit");
  await lien.evaluate((a) => a.removeAttribute("target"));
  await p.evaluate(() => { window.open = () => null; document.querySelectorAll("[data-rdcle]").forEach((a) => a.addEventListener("click", (e) => e.preventDefault())); });
  await lien.click();
  ok((await lien.textContent()).includes("Envoyé"), "après le clic : « ✓ Envoyé »");
  const vide = decodeURIComponent(await p.locator('a[data-rdcle="vides:ec_rd_vide"]').getAttribute("href"));
  ok(vide.includes("« Envoyer le lien sur WhatsApp »") && vide.includes("EPP Les Cocotiers"), "école vide : message pour partager le lien");
  ok(decodeURIComponent(await p.locator('a[data-rdcle="sansEcole:dev:8"]').getAttribute("href")).includes("« Créer mon école »"), "sans école : message pour créer l'école");
  await p.screenshot({ path: process.env.CAPTURE || "/dev/null", fullPage: false }).catch(() => {});
  ok(p.erreurs.length === 0, "aucune erreur JavaScript : " + p.erreurs.join(" | "));
  await nav.close();
  nettoyer();
  fin();
})().catch((e) => { console.error(e); process.exit(1); });
