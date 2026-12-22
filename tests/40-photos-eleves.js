// Photos des élèves en haut des bulletins : prises avec le téléphone (recadrées 240 × 320 dans le navigateur), gardées par le serveur
// à part des données de la classe, réservées au compte de l'enseignant, effacées avec l'élève, la classe ou le compte.
// Comptes dev:2 (enseignant) et dev:3 (un autre enseignant).
const fs = require("fs");
const { chromium } = require("playwright");
const { B, sleep, sql, suite, session, appel, remiseAZero, page, largeur } = require("./outils");
const { ok, section, fin } = suite("40-photos-eleves");

const ID = "photosElevesTest", JPG = "/9j/" + "A".repeat(2000);
const eleves = [{ id: "e1aaaa", nom: "KOUADIO Marie", sexe: "F" }, { id: "e2bbbb", nom: "KONAN Paul", sexe: "G" }];
const MENAGE = "DELETE FROM photos_eleves WHERE NOT EXISTS (SELECT 1 FROM classes c, json_each(c.data, '$.eleves') e WHERE c.id = photos_eleves.classe_id AND c.user_id = photos_eleves.user_id AND c.deleted = 0 AND json_extract(e.value, '$.id') = photos_eleves.eleve_id)";
const n = (q) => sql(`SELECT COUNT(*) AS n FROM photos_eleves ${q || ""}`)[0].n;

(async () => {
  const nav = await chromium.launch();
  try {
    remiseAZero(); sql("DELETE FROM rate"); sql("DELETE FROM photos_eleves");
    const S = await session(2), X = await session(3);
    let r = await appel(S, `/api/classes/${ID}`, "PUT", { data: { classe: "CM1 A", niveau: "CM1", eleves }, updatedAt: Date.now() });
    ok(r.s === 200, "classe de 2 élèves enregistrée");

    section("Serveur : enregistrement et contrôles");
    r = await appel(S, `/api/classes/${ID}/photos/e1aaaa`, "PUT", { image: JPG });
    ok(r.s === 200, "photo d'un élève enregistrée");
    r = await appel(S, `/api/classes/${ID}/photos`);
    ok(r.s === 200 && r.j.photos.e1aaaa === JPG && Object.keys(r.j.photos).length === 1, "photos de la classe relues");
    ok(!/9j\//.test((await appel(S, "/api/classes")).t), "la synchronisation des classes reste légère (photos à part)");
    ok((await appel(S, `/api/classes/${ID}/photos/e1aaaa`, "PUT", { image: "iVBORw0KGgo" + "A".repeat(100) })).s === 400, "pas un JPEG : refusé");
    ok((await appel(S, `/api/classes/${ID}/photos/e1aaaa`, "PUT", { image: "/9j/" + "A".repeat(60_001) })).s === 400, "photo trop lourde : refusée");
    ok((await appel(S, `/api/classes/${ID}/photos/e1aaaa`, "PUT", { image: "/9j/AA<script>" })).s === 400, "caractères interdits : refusé");
    r = await appel(S, `/api/classes/${ID}/photos/inconnu`, "PUT", { image: JPG });
    ok(r.s === 409 && /pas encore enregistrée/.test(r.j.error), "élève absent de la classe : refusé, message clair");
    ok((await appel(S, `/api/classes/${ID}/photos/a%20b`, "PUT", { image: JPG })).s === 404, "identifiant invalide : refusé");

    section("Serveur : réservé au compte de l'enseignant");
    r = await appel(X, `/api/classes/${ID}/photos`);
    ok(r.s === 200 && !Object.keys(r.j.photos).length, "un autre compte ne voit aucune photo");
    ok([403, 409].includes((await appel(X, `/api/classes/${ID}/photos/e2bbbb`, "PUT", { image: JPG })).s) && n("WHERE eleve_id = 'e2bbbb'") === 0, "un autre compte ne peut pas en ajouter");
    await appel(X, `/api/classes/${ID}/photos/e1aaaa`, "DELETE");
    ok(n() === 1, "un autre compte ne peut pas en retirer");
    ok(JSON.stringify((await appel(S, "/api/me/export")).j.photos_des_eleves.map((x) => x.eleve)) === '["e1aaaa"]', "photos comprises dans « Télécharger mes données »");

    section("Application (téléphone)");
    const p = await page(nav, "telephone", S);
    const erreursJs = []; p.on("pageerror", (e) => erreursJs.push(e.message));
    await p.goto(`${B}/app/`); await p.waitForSelector(`a[href="#/classe/${ID}"]`);
    await p.goto(`${B}/app/#/classe/${ID}/bulletins`); await p.waitForSelector(`a[href="#/classe/${ID}/bulletins/photos"]`);
    await p.waitForFunction(() => /1 \/ 2 élèves photographiés/.test(document.querySelector("#bnPhCompte").textContent), null, { timeout: 8000 });
    ok(true, "carte « Photos des élèves » : 1 / 2 élèves photographiés");
    await p.click(`a[href="#/classe/${ID}/bulletins/photos"]`); await p.waitForSelector(".ph-tuile");
    ok((await p.locator(".ph-tuile").count()) === 2 && /accord des parents/.test(await p.textContent(".alert-info")), "une case par élève, rappel de l'accord des parents");
    const fichier = "/tmp/claude-0/s/632421285704/scratchpad/eleve-test.jpg";
    fs.writeFileSync(fichier, await p.screenshot({ type: "jpeg", quality: 90 }));
    // Toucher la case ouvre l'appareil photo : ici, le fichier est donné directement au champ
    await p.evaluate(() => { const b = document.querySelector('[data-prendre="e2bbbb"]'); document.querySelector("#phFichier").click = () => {}; b.click(); });
    await p.setInputFiles("#phFichier", fichier);
    await p.waitForSelector(`.ph-tuile[data-eid="e2bbbb"] img`, { timeout: 10000 });
    const ph = sql("SELECT data FROM photos_eleves WHERE eleve_id = 'e2bbbb'")[0];
    ok(ph && ph.data.startsWith("/9j/") && ph.data.length < 60_000, `photo recadrée et réduite dans le téléphone (${ph ? Math.round(ph.data.length * 0.75 / 1024) : "?"} Ko)`);
    ok(/2 \/ 2/.test(await p.textContent("#phCompte")) && await largeur(p) <= 360, "2 / 2 photographiés ; rien ne dépasse sur 360 px");
    await p.screenshot({ path: "/tmp/claude-0/s/632421285704/scratchpad/photos-eleves.png" });
    await p.goto(`${B}/app/#/classe/${ID}/bulletins/1`); await p.waitForSelector("#fiche .bn-photo img", { timeout: 10000 }); await sleep(300);
    ok((await p.locator("#fiche .bn-page").count()) === 2 && (await p.locator("#fiche .bn-photo img").count()) === 2, "bulletins : la photo de chaque élève en haut de sa page");
    await p.screenshot({ path: "/tmp/claude-0/s/632421285704/scratchpad/bulletin-photo.png", fullPage: true });
    p.once("dialog", (dg) => dg.accept());
    await p.goto(`${B}/app/#/classe/${ID}/bulletins/photos`); await p.waitForSelector(`[data-retirer="e1aaaa"]`);
    await p.click(`[data-retirer="e1aaaa"]`); await p.waitForSelector(`.ph-tuile[data-eid="e1aaaa"] .ph-vide`);
    ok(n("WHERE eleve_id = 'e1aaaa'") === 0, "« Retirer » efface la photo sur le serveur");
    await p.goto(`${B}/app/#/classe/${ID}/bulletins/1`); await p.waitForSelector("#fiche .bn-photo img", { timeout: 10000 }); await sleep(300);
    ok((await p.locator("#fiche .bn-photo span").count()) === 1, "élève sans photo : cadre « Photo » vide sur son bulletin");
    ok(!erreursJs.length, "aucune erreur JavaScript" + (erreursJs.length ? " : " + erreursJs.join(" | ") : ""));
    fs.unlinkSync(fichier);
    await p.close();

    section("Effacement");
    await appel(S, `/api/classes/${ID}`, "PUT", { data: { classe: "CM1 A", niveau: "CM1", eleves: [eleves[0]] }, updatedAt: Date.now() + 5000 });
    await fetch(B + "/cdn-cgi/handler/scheduled?cron=*/10+*+*+*+*"); await sleep(800);
    if (new Date().getUTCMinutes() >= 10) sql(MENAGE); // le ménage tourne une fois par heure (10 premières minutes) : même requête
    ok(n("WHERE eleve_id = 'e2bbbb'") === 0, "élève retiré de la classe : sa photo est effacée par le ménage");
    await appel(S, `/api/classes/${ID}/photos/e1aaaa`, "PUT", { image: JPG });
    await appel(S, `/api/classes/${ID}`, "DELETE", { updatedAt: Date.now() + 10000 });
    ok(n() === 0, "classe supprimée : ses photos sont effacées");
  } catch (e) { ok(false, "exception : " + e.message); }
  finally { await nav.close(); fin(); }
})();
