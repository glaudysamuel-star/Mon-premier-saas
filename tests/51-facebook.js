// Admin → Facebook : relier la Page (jeton vérifié, chiffré, jamais renvoyé), publier un Reel tout de suite ou programmé,
// suivre son état. Tout passe par l'imitation de l'API Graph (tests/mock-saspay.js) : aucun appel réel. Comptes dev:1 (super-admin) et dev:2.
const { chromium } = require("playwright");
const { B, sql, suite, session, appel, page } = require("./outils");
const { ok, section, fin } = suite("51-facebook");
const MOCK = "http://127.0.0.1:8790";
const JETON = "EAAimitation" + "x".repeat(40);
// Petit mp4 factice : la boîte « ftyp » au début suffit au contrôle du serveur
const octetsMp4 = (n) => Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from("ftypmp42"), Buffer.alloc(n, 7)]);
const mp4 = () => new Blob([octetsMp4(2000)], { type: "video/mp4" });
const appelsFb = async () => (await fetch(MOCK + "/__facebook")).json();
async function envoyer(cookie, champs) {
  const fd = new FormData();
  for (const [k, v] of Object.entries(champs)) if (v != null) { if (k === "video") fd.append(k, v, "video.mp4"); else fd.append(k, v); }
  const r = await fetch(B + "/api/admin/facebook/reels", { method: "POST", headers: { cookie, origin: B }, body: fd });
  return { s: r.status, j: await r.json().catch(() => ({})) };
}

(async () => {
  const nav = await chromium.launch();
  try {
    sql("DELETE FROM reglages WHERE cle LIKE 'fb.%'"); sql("DELETE FROM publications_fb"); sql("DELETE FROM rate");
    const A = await session(1), S = await session(2);

    section("Accès et réglages");
    let r = await appel(S, "/api/admin/facebook");
    ok(r.s === 403, "un enseignant n'ouvre pas la page Facebook");
    r = await appel(A, "/api/admin/facebook/reglages", "POST", { pageId: "12345678", jeton: "court" });
    ok(r.s === 400 && r.j.erreurs?.jeton, "jeton mal formé refusé");
    r = await appel(A, "/api/admin/facebook/reglages", "POST", { pageId: "12348888", jeton: JETON });
    ok(r.s === 400 && /n'ouvre pas/.test(r.j.error), "jeton qui n'ouvre pas la Page refusé (vérifié auprès de Facebook)");
    r = await appel(A, "/api/admin/facebook/reglages", "POST", { pageId: "12345678", jeton: JETON });
    ok(r.s === 200 && r.j.pageNom === "Fichéo (imitation)" && !JSON.stringify(r.j).includes(JETON), "Page reliée, jeton masqué dans la réponse");
    const stocke = sql("SELECT valeur FROM reglages WHERE cle = 'fb.jeton'")[0].valeur;
    ok(stocke && !stocke.includes("EAA"), "jeton chiffré dans la base");

    section("Prolongement automatique du jeton (doc Meta « Get Long-Lived Tokens »)");
    sql("DELETE FROM reglages WHERE cle = 'wa.app_secret'");
    const COURT = "EAAuser" + "c".repeat(40);
    r = await appel(A, "/api/admin/facebook/reglages", "POST", { pageId: "12345678", jeton: COURT });
    ok(r.s === 200 && r.j.sansSecret && r.j.prolonge === false && r.j.jetonFin > 0, "sans la clé secrète : jeton de l'Explorateur changé en jeton de Page court, et le dit");
    r = await appel(A, "/api/admin/whatsapp", "POST", { appSecret: "0123456789abcdef0123456789abcdef" });
    ok(r.s === 200, "clé secrète de l'app enregistrée (onglet WhatsApp)");
    let avantP = (await appelsFb()).length;
    r = await appel(A, "/api/admin/facebook/reglages", "POST", { pageId: "12345678", jeton: COURT });
    const ap = (await appelsFb()).slice(avantP);
    ok(r.s === 200 && r.j.prolonge === true && r.j.jetonFin === 0 && !JSON.stringify(r.j).includes("EAA"), "jeton de l'Explorateur prolongé puis changé en jeton de Page permanent, rien renvoyé au navigateur");
    ok(ap.some((a) => /oauth\/access_token$/.test(a.p) && a.query.grant_type === "fb_exchange_token") && ap.some((a) => a.query.fields === "access_token"), "échange fb_exchange_token puis {page}?fields=access_token");
    r = await appel(A, "/api/admin/facebook");
    ok(r.j.jetonFin === 0 && r.j.secretApp === true, "l'admin affiche « jeton permanent »");
    ok(sql("SELECT COUNT(*) AS n FROM journal_admin WHERE detail LIKE '%0123456789abcdef%' OR detail GLOB '*EAA*'")[0].n === 0, "ni la clé secrète ni les jetons dans les journaux");
    r = await appel(A, "/api/admin/facebook/reglages", "POST", { pageId: "12348888", jeton: COURT });
    ok(r.s === 400 && /n'ouvre pas/.test(r.j.error), "jeton qui n'ouvre pas la Page : refusé");
    sql("DELETE FROM reglages WHERE cle = 'wa.app_secret'");
    r = await appel(A, "/api/admin/facebook/reglages", "POST", { pageId: "12345678", jeton: JETON });
    ok(r.s === 200 && r.j.jetonFin === 0, "un jeton de Page déjà permanent est gardé tel quel");
    r = await appel(A, "/api/admin/facebook");
    ok(r.s === 200 && r.j.jeton && !r.j.jeton.includes("imitation") && r.j.pageId === "12345678", "la page n'affiche que le jeton masqué");

    section("Envoi d'une vidéo");
    r = await envoyer(A, { video: new Blob(["pas une video"], { type: "video/mp4" }), description: "Test" });
    ok(r.s === 400 && /mp4/.test(r.j.erreurs?.video || ""), "fichier qui n'est pas un mp4 refusé");
    r = await envoyer(A, { video: mp4(), description: "" });
    ok(r.s === 400 && r.j.erreurs?.description, "description obligatoire");
    r = await envoyer(A, { video: mp4(), description: "Test", quand: String(Math.floor(Date.now() / 1000) + 120) });
    ok(r.s === 400 && r.j.erreurs?.quand, "heure trop proche refusée");
    const avant = (await appelsFb()).length;
    r = await envoyer(A, { video: mp4(), titre: "Fichéo", description: "Fichéo, toute l'école dans un seul outil #enseignant" });
    ok(r.s === 200 && r.j.etat === "traitement" && r.j.videoId, "vidéo envoyée et publiée tout de suite");
    const appels = (await appelsFb()).slice(avant);
    ok(appels.length === 3 && appels[0].params.upload_phase === "start" && appels[1].auth === "OAuth" && appels[1].entetes.offset === "0"
      && appels[1].entetes.file_size === String(2012) && appels[2].params.upload_phase === "finish" && appels[2].params.video_state === "PUBLISHED" && appels[2].params.title === "Fichéo",
      "les trois étapes de la doc Meta : start, envoi (OAuth, offset 0, file_size), finish (PUBLISHED)");
    ok(appels.every((a) => !a.query.access_token && !a.params.access_token), "le jeton n'est jamais dans l'adresse ni le corps (en-tête seulement)");
    const id = r.j.id;
    r = await appel(A, `/api/admin/facebook/reels/${id}/statut`);
    ok(r.s === 200 && r.j.etat === "publiee", "état lu chez Facebook : publiée");
    const quand = Math.floor(Date.now() / 1000) + 3 * 3600;
    r = await envoyer(A, { video: mp4(), description: "Programmée", quand: String(quand) });
    const fin2 = (await appelsFb()).pop();
    ok(r.s === 200 && r.j.etat === "programmee" && fin2.params.video_state === "SCHEDULED" && fin2.params.scheduled_publish_time === String(quand), "vidéo programmée (SCHEDULED + heure)");
    r = await envoyer(A, { video: mp4(), description: "REFUS" });
    ok(r.s === 502 && /code 1363040/.test(r.j.error) && sql("SELECT COUNT(*) AS n FROM publications_fb WHERE etat = 'erreur'")[0].n === 1, "refus de Facebook : message clair, publication notée en échec");
    ok(sql("SELECT COUNT(*) AS n FROM journal_admin WHERE action LIKE 'facebook:%' AND detail GLOB '*EAA*'")[0].n === 0, "jeton absent des journaux");

    section("Écran de l'admin");
    const p = await page(nav, "telephone", A);
    await p.goto(B + "/admin/#/facebook"); await p.waitForSelector("#fbReel");
    ok(/Fichéo \(imitation\)/.test(await p.textContent("#fbPage")) && (await p.$$("table.liste tbody tr")).length === 3, "page reliée et les 3 envois listés");
    await p.setInputFiles("[name=video]", { name: "v.mp4", mimeType: "video/mp4", buffer: octetsMp4(500) });
    await p.fill("[name=description]", "Depuis l'écran #ficheo"); await p.click("#fbEnvoyer");
    await p.waitForFunction(() => document.querySelectorAll("table.liste tbody tr").length === 4, null, { timeout: 15000 });
    ok(true, "envoi depuis l'écran : la vidéo apparaît dans la liste");
    ok(await p.evaluate(() => document.documentElement.scrollWidth) <= 360, "rien ne dépasse de l'écran du téléphone");
    section("Vidéo 4:5 du fil d'actualité (POST /{page-id}/videos)");
    let r2; let avF = (await appelsFb()).length;
    r2 = await envoyer(A, { video: mp4(), titre: "Fil", description: "Version 4:5", format: "fil" });
    const af = (await appelsFb()).slice(avF);
    ok(r2.s === 200 && r2.j.format === "fil" && r2.j.videoId && af.length === 1 && /\/12345678\/videos$/.test(af[0].p) && af[0].auth === "Bearer" && af[0].multipart?.source && af[0].multipart?.titre,
      "vidéo 4:5 envoyée en un seul formulaire (source, description, title) sur /{page}/videos, jeton dans l'en-tête");
    r2 = await appel(A, `/api/admin/facebook/reels/${r2.j.id}/statut`);
    ok(r2.s === 200 && r2.j.etat === "publiee", "état de la vidéo 4:5 lu chez Facebook");
    r2 = await envoyer(A, { video: mp4(), description: "Plus tard", format: "fil", quand: String(Math.floor(Date.now() / 1000) + 3 * 3600) });
    ok(r2.s === 400 && r2.j.erreurs?.quand, "vidéo 4:5 : pas de programmation (seulement tout de suite)");
  } finally { sql("DELETE FROM reglages WHERE cle LIKE 'fb.%'"); await nav.close(); fin(); }
})();
