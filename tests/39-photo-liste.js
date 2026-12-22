// Photo d'une liste d'élèves lue par l'IA : hors service sans clé, ouverte à tous les comptes (essai compris), 5 photos par jour,
// quota séparé de celui des fiches de leçon, image vérifiée par le serveur, noms nettoyés, illisible et panne avec un message clair,
// bouton dans « Coller une liste » : les noms arrivent dans la zone de texte, l'enseignant vérifie puis ajoute.
// Tout passe par l'imitation de l'API Anthropic (tests/mock-saspay.js) : aucun appel réel, aucun coût. Comptes dev:1 (super-admin) et dev:2.
const fs = require("fs");
const { chromium } = require("playwright");
const { B, M, sleep, sql, suite, session, appel, remiseAZero, page, largeur } = require("./outils");
const { ok, section, fin } = suite("39-photo-liste");

const CLE = "sk-ant-api03-imitation-locale-" + "A".repeat(24) + "WXYZ";
const IMG = "/9j/" + "A".repeat(400); // « JPEG » factice assez long : l'imitation renvoie une liste
const ID = "photoListeTest";

(async () => {
  const nav = await chromium.launch();
  try {
    remiseAZero();
    sql("DELETE FROM ia_generations"); sql("DELETE FROM reglages WHERE cle LIKE 'ia.%'"); sql("DELETE FROM rate");
    const A = await session(1), S = await session(2);

    section("Hors service tant que l'aide par l'IA est coupée");
    let r = await appel(S, "/api/ia/liste");
    ok(r.s === 200 && r.j.actif === false && r.j.parJour === 5, "état : hors service, 5 photos par jour");
    r = await appel(S, "/api/ia/liste", "POST", { image: IMG });
    ok(r.s === 503 && /Tapez ou collez/.test(r.j.error), "hors service : message clair");
    ok((await appel(A, "/api/admin/ia", "POST", { cle: CLE, actif: true })).s === 200, "aide par l'IA mise en service par l'admin");

    section("Image vérifiée par le serveur");
    sql("UPDATE users SET abonne_jusqua = NULL WHERE id = 'dev:2'");
    r = await appel(S, "/api/ia/liste");
    ok(r.j.actif === true && r.j.restantes === 5, "ouvert aussi aux comptes en essai (non abonnés)");
    ok((await appel(S, "/api/ia/liste", "POST", {})).s === 400, "sans photo : refusé");
    r = await appel(S, "/api/ia/liste", "POST", { image: "iVBORw0KGgo" + "A".repeat(300) });
    ok(r.s === 400 && /Reprenez la photo/.test(r.j.error), "pas un JPEG : refusé");
    ok((await appel(S, "/api/ia/liste", "POST", { image: "/9j/" + "A".repeat(1_500_001) })).s === 400, "photo trop lourde : refusée");
    ok((await appel(S, "/api/ia/liste", "POST", { image: "/9j/AAA<script>" })).s === 400, "caractères interdits : refusé");

    section("Lecture de la photo");
    r = await appel(S, "/api/ia/liste", "POST", { image: IMG });
    const envois = await (await fetch(M + "/__anthropic")).json(), d = envois[envois.length - 1];
    ok(r.s === 200 && JSON.stringify(r.j.eleves) === JSON.stringify([{ nom: "KOUADIO Marie", sexe: "F" }, { nom: "KONAN Paul", sexe: "G" }, { nom: "TRAORÉ Awa", sexe: "" }]),
      "noms nettoyés : numéro retiré, doublon et ligne vide enlevés, balise retirée");
    ok(d.image && d.image.type === "base64" && d.image.media === "image/jpeg" && d.model === "claude-haiku-5-5" && d.format === "json_schema", "photo envoyée à Claude (Haiku 5.5), réponse en JSON imposé");
    ok(r.j.restantes === 4 && sql("SELECT discipline FROM ia_generations WHERE user_id = 'dev:2'")[0].discipline === "liste", "photo comptée (4 restantes)");
    ok((await appel(S, "/api/ia/lecon")).j.restantes === 5, "le quota des fiches de leçon n'est pas touché");
    r = await appel(S, "/api/ia/liste", "POST", { image: "/9j/AAAA" });
    ok(r.s === 422 && /Reprenez la photo bien à plat/.test(r.j.error), "photo illisible : conseil pour la reprendre");
    const avant = sql("SELECT COUNT(*) n FROM ia_generations")[0].n;
    r = await appel(S, "/api/ia/liste", "POST", { image: "/9j/UEFOTk" + "A".repeat(300) });
    ok(r.s === 502 && /Réessayez/.test(r.j.error) && !/api_error|500/.test(r.t), "panne : message clair, sans détail technique");
    ok(sql("SELECT COUNT(*) n FROM ia_generations")[0].n === avant && sql("SELECT COUNT(*) n FROM erreurs WHERE lieu = 'ia.liste'")[0].n >= 1, "panne : quota non entamé, erreur notée pour l'admin");

    section("5 photos par jour");
    for (let i = 0; i < 3; i++) sql(`INSERT INTO ia_generations (user_id, jour, discipline, jetons_entree, jetons_sortie, cree_le) VALUES ('dev:2', '${new Date().toISOString().slice(0, 10)}', 'liste', 1, 1, ${Date.now()})`);
    r = await appel(S, "/api/ia/liste", "POST", { image: IMG });
    ok(r.s === 429 && r.j.restantes === 0 && /Revenez demain/.test(r.j.error), "6e photo du jour refusée");
    sql("DELETE FROM ia_generations WHERE user_id = 'dev:2'");

    section("Application (téléphone)");
    sql("DELETE FROM classes WHERE user_id = 'dev:2'"); sql("DELETE FROM impressions WHERE user_id = 'dev:2'");
    await appel(S, `/api/classes/${ID}`, "PUT", { data: { classe: "CM1 A", niveau: "CM1", eleves: [] }, updatedAt: Date.now() });
    const p = await page(nav, "telephone", S);
    const erreursJs = []; p.on("pageerror", (e) => erreursJs.push(e.message));
    await p.goto(`${B}/app/`); await p.waitForSelector(`a[href="#/classe/${ID}"]`);
    ok(/Ajoutez vos élèves/.test(await p.textContent("#carteEtape")) && /photographiez/.test(await p.textContent("#carteEtape")), "accueil : « Prochaine étape 2 sur 3 : Ajoutez vos élèves », avec la photo");
    await p.click("#etapeListe"); await p.waitForSelector("#pasteTitle");
    ok(await p.isVisible("#pasteText"), "le bouton de la carte ouvre directement la fenêtre de la liste");
    await p.click("#pasteCancel");
    ok(/Photo ou liste à coller/.test(await p.textContent("#pasteList")), "bouton de la classe : « Photo ou liste à coller »");
    await p.click("#pasteList"); await p.waitForSelector("#photoBloc:not([hidden])");
    ok(await p.isVisible("#photoListe"), "bouton « Photographier la liste » dans « Coller une liste »");
    // Vraie photo JPEG (capture d'écran) : réduite dans le téléphone puis envoyée
    const fichier = "/tmp/claude-0/s/632421285704/scratchpad/liste-test.jpg";
    fs.writeFileSync(fichier, await p.screenshot({ type: "jpeg", quality: 90 }));
    await p.setInputFiles("#photoFichier", fichier);
    await p.waitForFunction(() => /noms? lus?/.test(document.querySelector("#photoAide").textContent), null, { timeout: 15000 });
    ok((await p.inputValue("#pasteText")) === "KOUADIO Marie F\nKONAN Paul G\nTRAORÉ Awa", "noms lus mis dans la zone de texte, à vérifier");
    ok(/Ajouter 3 élèves/.test(await p.textContent("#pasteOk")) && await p.isEnabled("#photoListe"), "bouton « Ajouter 3 élèves » prêt, nouvelle photo possible");
    ok(await largeur(p) <= 360, "rien ne dépasse sur un écran de 360 px");
    await p.screenshot({ path: "/tmp/claude-0/s/632421285704/scratchpad/photo-liste.png" });
    await p.click("#pasteOk"); await sleep(400);
    ok((await p.locator("#pupils li").count()) === 3, "3 élèves ajoutés à la classe");
    await sleep(1500); await p.goto(`${B}/app/#/`); await p.waitForSelector("#carteEtape");
    ok(/Imprimez votre première fiche/.test(await p.textContent("#carteEtape")) && (await p.getAttribute("#etapeFiche", "href")) === `#/classe/${ID}`, "accueil : « 3 sur 3 : Imprimez votre première fiche »");
    await p.screenshot({ path: "/tmp/claude-0/s/632421285704/scratchpad/etape.png" });
    sql(`INSERT INTO impressions (user_id, type, pendant, cree_le) VALUES ('dev:2', 'liste', 'essai', ${Date.now()})`);
    await p.reload(); await p.waitForSelector("#newClass"); await sleep(800);
    ok(!(await p.$("#carteEtape")), "après une première impression : la carte disparaît");
    await p.goto(`${B}/app/#/classe/${ID}`); await p.waitForSelector("#pasteList");
    // Illisible côté écran
    await p.click("#pasteList"); await p.waitForSelector("#photoBloc:not([hidden])");
    await p.route("**/api/ia/liste", (rt) => rt.request().method() === "POST" ? rt.fulfill({ status: 422, contentType: "application/json", body: JSON.stringify({ error: "Aucun nom n'a pu être lu. Reprenez la photo bien à plat, à la lumière, la liste entière dans l'image." }) }) : rt.continue());
    await p.setInputFiles("#photoFichier", fichier);
    await p.waitForFunction(() => /bien à plat/.test(document.querySelector("#photoAide").textContent), null, { timeout: 15000 });
    ok((await p.inputValue("#pasteText")) === "", "photo illisible : message clair, rien n'est ajouté");
    ok(!erreursJs.length, "aucune erreur JavaScript" + (erreursJs.length ? " : " + erreursJs.join(" | ") : ""));
    fs.unlinkSync(fichier);
  } catch (e) { ok(false, "exception : " + e.message); }
  finally {
    await appel(await session(2), `/api/classes/${ID}`, "DELETE", { updatedAt: Date.now() }).catch(() => {});
    await nav.close(); fin();
  }
})();
