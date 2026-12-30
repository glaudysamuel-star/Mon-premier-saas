// Publier une vidéo (Reel) sur la Page Facebook de Fichéo depuis l'admin (demande du propriétaire, 28/12/2026).
// Documentation officielle Meta lue avant d'écrire ce code (Reels Publishing API, Graph API v27.0) :
// 1. POST https://graph.facebook.com/v27.0/{page-id}/video_reels  upload_phase=start  → { video_id, upload_url }
// 2. POST https://rupload.facebook.com/video-upload/v27.0/{video-id}  en-têtes « Authorization: OAuth <jeton> », « offset: 0 », « file_size: <octets> », corps = la vidéo
// 3. POST https://graph.facebook.com/v27.0/{page-id}/video_reels  upload_phase=finish, video_id, video_state (PUBLISHED | SCHEDULED | DRAFT),
//    description, title, scheduled_publish_time (horodatage Unix, plus de 10 min et au plus 29 jours plus tard)
// 4. GET  https://graph.facebook.com/v27.0/{video-id}?fields=status
// Jeton d'accès de la Page (permissions pages_show_list, pages_read_engagement, pages_manage_posts), d'un utilisateur ayant la tâche CREATE_CONTENT.
// Vidéo : mp4, 9:16, 3 à 90 secondes. Limite de Meta : 30 Reels publiés par l'API par 24 heures et par Page.
// Le jeton est chiffré (AES-GCM, MASTER_KEY) dans « reglages » (fb.jeton) et ne quitte jamais le serveur ; seul le super-administrateur publie.
import { masterKeyPresente, lireReglages, lireSecret, ecrireReglage, masquer } from "./secrets.js";

const VERSION = "v27.0";
const MAX_OCTETS = 60 * 1024 * 1024; // la vidéo reste en mémoire du Worker (128 Mo) : 60 Mo au plus (nos Reels de 90 s font 10 à 30 Mo)
const PAR_JOUR = 30;
const DESCRIPTION_MAX = 2200;

const bases = (env) => env.DEV_LOGIN === "1"
  ? { graph: env.FACEBOOK_TEST_BASE || "http://127.0.0.1:8790/graph", rupload: env.FACEBOOK_TEST_RUPLOAD || "http://127.0.0.1:8790/rupload", video: env.FACEBOOK_TEST_BASE || "http://127.0.0.1:8790/graph" }
  : { graph: "https://graph.facebook.com", rupload: "https://rupload.facebook.com", video: "https://graph-video.facebook.com" };

export function schemaFacebook(db) {
  return [
    db.prepare(`CREATE TABLE IF NOT EXISTS publications_fb (id TEXT PRIMARY KEY, video_id TEXT, description TEXT NOT NULL, titre TEXT, etat TEXT NOT NULL,
      quand INTEGER, taille INTEGER, erreur TEXT, par TEXT NOT NULL, cree_le INTEGER NOT NULL)`),
    db.prepare(`CREATE INDEX IF NOT EXISTS publications_fb_date ON publications_fb(cree_le)`),
  ];
}

// Message d'erreur de Meta → phrase simple pour l'administrateur (le code reste visible pour chercher dans la doc)
function erreurMeta(e) {
  const code = e?.code, sous = e?.error_subcode;
  if (code === 190) return "Le jeton de la Page n'est plus valable. Créez-en un nouveau et enregistrez-le ici.";
  if (code === 10 || code === 200 || code === 3) return "La Page refuse la publication : vérifiez la permission pages_manage_posts du jeton.";
  if (code === 4 || code === 17 || code === 32 || code === 613) return "Trop de demandes envoyées à Facebook. Réessayez dans une heure.";
  return `Facebook a refusé la vidéo${code ? ` (code ${code}${sous ? "/" + sous : ""})` : ""}. Vérifiez le format : mp4 vertical, 3 à 90 secondes.`;
}

async function graph(env, jeton, chemin, { methode = "GET", params = null } = {}) {
  const url = new URL(`${bases(env).graph}/${VERSION}/${chemin}`);
  const init = { method: methode, headers: { authorization: "Bearer " + jeton }, signal: AbortSignal.timeout(30_000) };
  if (params && methode === "GET") for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  else if (params) { init.body = new URLSearchParams(params); }
  let r;
  try { r = await fetch(url, init); } catch { return { ok: false, message: "Facebook ne répond pas. Réessayez dans un instant." }; }
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) return { ok: false, message: erreurMeta(j.error), code: j.error?.code };
  return { ok: true, j };
}

// Prolongement automatique du jeton (demande du propriétaire, 30/12/2026). Doc Meta lue le 30/12/2026 :
// « Get Long-Lived Tokens » (developers.facebook.com/docs/facebook-login/guides/access-tokens/get-long-lived) :
//   GET oauth/access_token ?grant_type=fb_exchange_token&client_id={app-id}&client_secret={app-secret}&fb_exchange_token={jeton}
//   → jeton utilisateur d'environ 60 jours ; « Make this call from your server, not a client » (la clé secrète y figure).
//   Un jeton de Page obtenu avec ce jeton prolongé n'a pas de date de fin.
// - Type du jeton et identifiant de l'app : GET debug_token?input_token={jeton} (champs type, app_id, expires_at ; 0 = jamais).
// - Jeton de la Page : GET {page-id}?fields=access_token avec le jeton utilisateur.
// La clé secrète est celle de l'app Meta de Fichéo, déjà enregistrée (chiffrée) pour WhatsApp (wa.app_secret).
// Rien n'est écrit dans les journaux ; le jeton reçu et les jetons obtenus ne sont jamais renvoyés au navigateur.
async function infoJeton(env, jeton) {
  const d = await graph(env, jeton, "debug_token", { params: { input_token: jeton } });
  const x = d.ok ? d.j.data || {} : {};
  return d.ok && x.is_valid !== false ? { type: String(x.type || "").toUpperCase(), appId: String(x.app_id || ""), fin: Number.isFinite(Number(x.expires_at)) ? Number(x.expires_at) : null } : null;
}
async function jetonDePage(env, r, jeton, pageId) {
  const info = await infoJeton(env, jeton);
  if (!info || info.type !== "USER") return { jeton, prolonge: false };
  let utilisateur = jeton, prolonge = false;
  const secret = await lireSecret(env, r, "wa.app_secret");
  if (secret && /^\d{5,25}$/.test(info.appId)) {
    const e = await graph(env, jeton, "oauth/access_token", { params: { grant_type: "fb_exchange_token", client_id: info.appId, client_secret: secret, fb_exchange_token: jeton } });
    if (e.ok && typeof e.j.access_token === "string" && /^[A-Za-z0-9_-]{30,600}$/.test(e.j.access_token)) { utilisateur = e.j.access_token; prolonge = true; }
  }
  const p = await graph(env, utilisateur, pageId, { params: { fields: "access_token" } });
  if (!p.ok || typeof p.j.access_token !== "string" || !/^[A-Za-z0-9_-]{30,600}$/.test(p.j.access_token)) return { jeton, prolonge: false, erreur: true };
  return { jeton: p.j.access_token, prolonge, sansSecret: !secret };
}

async function config(env) {
  const r = await lireReglages(env);
  const jeton = await lireSecret(env, r, "fb.jeton");
  const fin = r["fb.jeton_fin"] != null && r["fb.jeton_fin"] !== "" ? Number(r["fb.jeton_fin"]) : null;
  return { r, jeton, pageId: r["fb.page_id"] || "", pageNom: r["fb.page_nom"] || "", illisible: !!(r["fb.jeton"] && !jeton), fin, secretApp: !!r["wa.app_secret"] };
}

const etatLisible = (s) => {
  const v = s?.video_status, pub = s?.publishing_phase?.status, tr = s?.processing_phase?.status;
  if (v === "error" || pub === "error" || tr === "error") return "erreur";
  if (pub === "complete") return "publiee";
  if (v === "ready") return "prete";
  return "traitement";
};

export async function routesFacebook({ req, env, user, path, method, json, journal, estSuperAdmin }) {
  if (!path.startsWith("/api/admin/facebook")) return null;
  if (!estSuperAdmin(user)) return json({ error: "Seul le super-administrateur peut publier sur la Page Facebook." }, 403);
  const db = env.DB;

  if (path === "/api/admin/facebook" && method === "GET") {
    const c = await config(env);
    const { results } = await db.prepare(`SELECT id, video_id, description, titre, etat, quand, taille, erreur, cree_le FROM publications_fb ORDER BY cree_le DESC LIMIT 20`).all();
    const jour = await db.prepare(`SELECT COUNT(*) AS n FROM publications_fb WHERE cree_le >= ? AND etat != 'erreur'`).bind(Date.now() - 86400_000).first();
    return json({ pageId: c.pageId, pageNom: c.pageNom, jeton: masquer(c.jeton), illisible: c.illisible, masterKey: masterKeyPresente(env), jetonFin: c.fin, secretApp: c.secretApp,
      parJour: PAR_JOUR, aujourdhui: jour.n, maxOctets: MAX_OCTETS, descriptionMax: DESCRIPTION_MAX, publications: results });
  }

  if (path === "/api/admin/facebook/reglages" && method === "POST") {
    const b = await req.json().catch(() => ({}));
    const pageId = String(b.pageId || "").trim(); let jeton = String(b.jeton || "").trim();
    const erreurs = {};
    if (!/^\d{5,25}$/.test(pageId)) erreurs.pageId = "L'identifiant de la Page ne contient que des chiffres.";
    if (!/^[A-Za-z0-9_-]{30,600}$/.test(jeton)) erreurs.jeton = "Collez le jeton d'accès de la Page (une longue suite de lettres et de chiffres).";
    if (Object.keys(erreurs).length) return json({ error: "Vérifiez les champs en rouge.", erreurs }, 400);
    if (!masterKeyPresente(env)) return json({ error: "Ajoutez d'abord MASTER_KEY dans Cloudflare (page « Première installation »)." }, 400);
    // Jeton utilisateur de l'Explorateur : prolongé puis changé en jeton permanent de la Page (voir jetonDePage)
    const cfg = await lireReglages(env);
    const conv = await jetonDePage(env, cfg, jeton, pageId);
    if (conv.erreur) return json({ error: "Ce jeton n'ouvre pas cette Page. Vérifiez l'identifiant de la Page et les autorisations pages_… du jeton.", erreurs: { jeton: "Jeton refusé par Facebook." } }, 400);
    jeton = conv.jeton;
    // Le jeton est essayé tout de suite : il doit ouvrir la Page indiquée
    const t = await graph(env, jeton, pageId, { params: { fields: "name" } });
    if (!t.ok) return json({ error: t.code === 190 ? "Ce jeton n'est pas valable." : "Ce jeton n'ouvre pas cette Page. Vérifiez l'identifiant et le jeton.", erreurs: { jeton: "Jeton refusé par Facebook." } }, 400);
    const nom = String(t.j.name || "").slice(0, 120);
    await ecrireReglage(env, "fb.page_id", pageId, user.id);
    await ecrireReglage(env, "fb.page_nom", nom, user.id);
    await ecrireReglage(env, "fb.jeton", jeton, user.id);
    const info = await infoJeton(env, jeton);
    const fin = info && info.fin != null ? info.fin : "";
    await ecrireReglage(env, "fb.jeton_fin", String(fin), user.id);
    await journal(env, user, "facebook:reglages", { pageId, page: nom, prolonge: conv.prolonge, permanent: fin === 0 });
    return json({ ok: true, pageId, pageNom: nom, jeton: masquer(jeton), prolonge: conv.prolonge, jetonFin: fin === "" ? null : fin, sansSecret: !!conv.sansSecret });
  }

  if (path === "/api/admin/facebook/reels" && method === "POST") {
    const c = await config(env);
    if (!c.jeton || !c.pageId) return json({ error: "Enregistrez d'abord la Page et son jeton." }, 400);
    const taille = Number(req.headers.get("content-length") || 0);
    if (taille > MAX_OCTETS + 1024 * 1024) return json({ error: "Vidéo trop lourde (60 Mo au plus)." }, 413);
    let form;
    try { form = await req.formData(); } catch { return json({ error: "Envoi de la vidéo interrompu. Réessayez." }, 400); }
    const video = form.get("video"), description = String(form.get("description") || "").trim(), titre = String(form.get("titre") || "").trim();
    const quandBrut = String(form.get("quand") || "").trim();
    // Format « fil » (vidéo 4:5 du fil d'actualité, demande du propriétaire du 30/12/2026) : doc Meta « Publish a Video »
    // (developers.facebook.com/docs/video-api/guides/publishing) et référence « Page Videos » (Graph API v27.0) lues le 30/12/2026 :
    // POST https://graph-video.facebook.com/v27.0/{page-id}/videos, champs title, description et source (la vidéo en form data),
    // jeton de la Page (tâche CREATE_CONTENT ; pages_manage_posts, pages_read_engagement, pages_show_list) → { id }.
    // La programmation n'est pas proposée pour ce format : la doc ne dit pas clairement comment l'associer à « published ».
    const format = String(form.get("format") || "reel") === "fil" ? "fil" : "reel";
    const erreurs = {};
    if (format === "fil" && quandBrut) erreurs.quand = "La vidéo 4:5 du fil d'actualité se publie tout de suite. Pour une heure choisie, prenez la version Reels.";
    if (!video || typeof video === "string" || !video.size) erreurs.video = "Choisissez la vidéo (fichier mp4).";
    else if (video.size > MAX_OCTETS) erreurs.video = "Vidéo trop lourde (60 Mo au plus).";
    if (description.length < 1 || description.length > DESCRIPTION_MAX) erreurs.description = `Écrivez la description (${DESCRIPTION_MAX} caractères au plus).`;
    if (titre.length > 100) erreurs.titre = "Titre trop long (100 caractères au plus).";
    let quand = null;
    if (quandBrut) {
      quand = Number(quandBrut);
      const s = Math.floor(Date.now() / 1000);
      if (!Number.isInteger(quand) || quand < s + 11 * 60 || quand > s + 29 * 86400) erreurs.quand = "Choisissez une heure entre 15 minutes et 29 jours à partir de maintenant.";
    }
    if (!erreurs.video) {
      // Fichier mp4 : la boîte « ftyp » est au début du fichier (seuls les 8 premiers octets sont lus)
      const tete = new Uint8Array(await video.slice(0, 8).arrayBuffer());
      if (String.fromCharCode(...tete.slice(4, 8)) !== "ftyp") erreurs.video = "Ce fichier n'est pas une vidéo mp4.";
    }
    if (Object.keys(erreurs).length) return json({ error: "Vérifiez les champs en rouge.", erreurs }, 400);
    const jour = await db.prepare(`SELECT COUNT(*) AS n FROM publications_fb WHERE cree_le >= ? AND etat != 'erreur'`).bind(Date.now() - 86400_000).first();
    if (jour.n >= PAR_JOUR) return json({ error: `Facebook accepte ${PAR_JOUR} vidéos par jour au plus. Réessayez demain.` }, 429);

    const id = "fb_" + crypto.randomUUID().replace(/-/g, "").slice(0, 16), now = Date.now();
    await db.prepare(`INSERT INTO publications_fb (id, description, titre, etat, quand, taille, par, cree_le) VALUES (?, ?, ?, 'envoi', ?, ?, ?, ?)`)
      .bind(id, description, titre || null, quand, video.size, user.id, now).run();
    const echec = async (message) => {
      await db.prepare(`UPDATE publications_fb SET etat = 'erreur', erreur = ? WHERE id = ?`).bind(message, id).run();
      await journal(env, user, "facebook:reel:erreur", { id, erreur: message });
      return json({ error: message }, 502);
    };
    if (format === "fil") {
      const fd = new FormData();
      fd.append("source", video, "video.mp4"); fd.append("description", description);
      if (titre) fd.append("title", titre);
      let v;
      try { v = await fetch(`${bases(env).video}/${VERSION}/${c.pageId}/videos`, { method: "POST", headers: { authorization: "Bearer " + c.jeton }, body: fd, signal: AbortSignal.timeout(120_000) }); }
      catch { return echec("L'envoi de la vidéo à Facebook a été coupé. Réessayez."); }
      const vj = await v.json().catch(() => ({}));
      if (!v.ok || vj.error) return echec(erreurMeta(vj.error));
      const vid = String(vj.id || "");
      if (!/^\d{1,30}$/.test(vid)) return echec("Réponse inattendue de Facebook. Réessayez.");
      await db.prepare(`UPDATE publications_fb SET video_id = ?, etat = 'traitement' WHERE id = ?`).bind(vid, id).run();
      await journal(env, user, "facebook:video", { id, videoId: vid, format: "4:5", taille: video.size });
      return json({ ok: true, id, videoId: vid, etat: "traitement", format });
    }
    // 1. Début de l'envoi
    const d = await graph(env, c.jeton, `${c.pageId}/video_reels`, { methode: "POST", params: { upload_phase: "start" } });
    if (!d.ok) return echec(d.message);
    const videoId = String(d.j.video_id || "");
    if (!/^\d{1,30}$/.test(videoId)) return echec("Réponse inattendue de Facebook. Réessayez.");
    await db.prepare(`UPDATE publications_fb SET video_id = ? WHERE id = ?`).bind(videoId, id).run();
    // 2. Envoi de la vidéo
    let u;
    try {
      u = await fetch(`${bases(env).rupload}/video-upload/${VERSION}/${videoId}`, { method: "POST",
        headers: { authorization: "OAuth " + c.jeton, offset: "0", file_size: String(video.size), "content-type": "application/octet-stream" },
        body: video, signal: AbortSignal.timeout(120_000) });
    } catch { return echec("L'envoi de la vidéo à Facebook a été coupé. Réessayez."); }
    const uj = await u.json().catch(() => ({}));
    if (!u.ok || uj.error || uj.success === false) return echec(erreurMeta(uj.error || uj.debug_info));
    // 3. Publication, tout de suite ou à l'heure choisie
    const params = { upload_phase: "finish", video_id: videoId, description, video_state: quand ? "SCHEDULED" : "PUBLISHED" };
    if (titre) params.title = titre;
    if (quand) params.scheduled_publish_time = String(quand);
    const f = await graph(env, c.jeton, `${c.pageId}/video_reels`, { methode: "POST", params });
    if (!f.ok) return echec(f.message);
    const etat = quand ? "programmee" : "traitement";
    await db.prepare(`UPDATE publications_fb SET etat = ? WHERE id = ?`).bind(etat, id).run();
    await journal(env, user, "facebook:reel", { id, videoId, etat, quand, taille: video.size });
    return json({ ok: true, id, videoId, etat });
  }

  const ms = path.match(/^\/api\/admin\/facebook\/reels\/(fb_[a-f0-9]{16})\/statut$/);
  if (ms && method === "GET") {
    const p = await db.prepare(`SELECT id, video_id, etat FROM publications_fb WHERE id = ?`).bind(ms[1]).first();
    if (!p) return json({ error: "Publication introuvable." }, 404);
    if (!p.video_id || p.etat === "erreur") return json({ id: p.id, etat: p.etat });
    const c = await config(env);
    if (!c.jeton) return json({ error: "Enregistrez d'abord la Page et son jeton." }, 400);
    const s = await graph(env, c.jeton, p.video_id, { params: { fields: "status" } });
    if (!s.ok) return json({ error: s.message }, 502);
    let etat = etatLisible(s.j.status);
    if (p.etat === "programmee" && etat !== "erreur" && etat !== "publiee") etat = "programmee";
    if (etat !== p.etat) await db.prepare(`UPDATE publications_fb SET etat = ? WHERE id = ?`).bind(etat, p.id).run();
    return json({ id: p.id, etat, statut: s.j.status || null });
  }
  return json({ error: "Page introuvable." }, 404);
}
