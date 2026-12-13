// Fichéo — API (Cloudflare Worker + D1)
// Les fichiers statiques (public/) sont servis directement par Cloudflare ;
// ce Worker ne reçoit que les requêtes /api/*.

const SESSION_DAYS = 60;
const ESSAI_MS = 72 * 3600_000; // essai gratuit : 3 jours à partir de la fin de l'inscription
const COOKIE = "ficheo_session";
let schemaReady = false;

async function ensureSchema(db) {
  if (schemaReady) return;
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY, email TEXT, name TEXT, picture TEXT,
      created_at INTEGER NOT NULL, last_login INTEGER)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL, expires_at INTEGER NOT NULL)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS classes (
      id TEXT PRIMARY KEY, user_id TEXT NOT NULL, data TEXT NOT NULL,
      updated_at INTEGER NOT NULL, deleted INTEGER NOT NULL DEFAULT 0)`),
    db.prepare(`CREATE INDEX IF NOT EXISTS classes_user ON classes(user_id)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS rate (k TEXT PRIMARY KEY, n INTEGER NOT NULL, reset_at INTEGER NOT NULL)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS impressions (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id TEXT NOT NULL, type TEXT NOT NULL, pendant TEXT NOT NULL, cree_le INTEGER NOT NULL)`),
    db.prepare(`CREATE INDEX IF NOT EXISTS impressions_user ON impressions(user_id, cree_le)`),
    // Paiement (utilisé à partir de l'étape 5.6) — montants en francs CFA entiers, jamais de nombres à virgule
    db.prepare(`CREATE TABLE IF NOT EXISTS offres (id TEXT PRIMARY KEY, nom TEXT NOT NULL, prix_xof INTEGER NOT NULL,
      duree_jours INTEGER NOT NULL, active INTEGER NOT NULL DEFAULT 1, mise_en_avant INTEGER NOT NULL DEFAULT 0, ordre INTEGER NOT NULL DEFAULT 0)`),
    db.prepare(`INSERT OR IGNORE INTO offres (id, nom, prix_xof, duree_jours, mise_en_avant, ordre) VALUES
      ('mois', '1 mois', 1000, 30, 0, 1), ('an', '1 an', 10000, 365, 1, 2)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS commandes (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, offre_id TEXT NOT NULL,
      offre_nom TEXT NOT NULL, montant_xof INTEGER NOT NULL, duree_jours INTEGER NOT NULL, statut TEXT NOT NULL, mode TEXT NOT NULL,
      saspay_session_id TEXT, saspay_transaction_id TEXT, moyen TEXT, cree_le INTEGER NOT NULL, payee_le INTEGER,
      verifiee_le INTEGER, tentatives_verif INTEGER NOT NULL DEFAULT 0)`),
    db.prepare(`CREATE INDEX IF NOT EXISTS commandes_user ON commandes(user_id, cree_le)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS droits (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id TEXT NOT NULL,
      commande_id TEXT UNIQUE, debut INTEGER NOT NULL, fin INTEGER NOT NULL, origine TEXT NOT NULL, motif TEXT, admin_id TEXT, cree_le INTEGER NOT NULL)`),
    // Empreinte (non réversible) des comptes supprimés qui ont déjà eu leur essai : pas de second essai gratuit
    db.prepare(`CREATE TABLE IF NOT EXISTS essais_utilises (empreinte TEXT PRIMARY KEY, cree_le INTEGER NOT NULL)`),
  ]);
  // Colonnes ajoutées au fil des versions (ajoutées seulement si elles manquent)
  const cols = new Set((await db.prepare(`PRAGMA table_info(users)`).all()).results.map((c) => c.name));
  const ajouts = {
    nom: "TEXT", whatsapp: "TEXT", cgu_at: "INTEGER", role: "TEXT NOT NULL DEFAULT 'user'",
    essai_fin: "INTEGER", abonne_jusqua: "INTEGER", suspendu: "INTEGER NOT NULL DEFAULT 0", source: "TEXT",
  };
  const manquants = Object.entries(ajouts).filter(([c]) => !cols.has(c));
  if (manquants.length) await db.batch(manquants.map(([c, t]) => db.prepare(`ALTER TABLE users ADD COLUMN ${c} ${t}`)));
  schemaReady = true;
}

const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers },
  });

async function sha256(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function b64urlToBytes(s) {
  s = s.replace(/-/g, "+").replace(/_/g, "/");
  while (s.length % 4) s += "=";
  return Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
}

// --- Vérification du jeton Google (Google Identity Services) ---
let jwksCache = { keys: null, until: 0 };
async function googleKeys() {
  if (jwksCache.keys && Date.now() < jwksCache.until) return jwksCache.keys;
  const res = await fetch("https://www.googleapis.com/oauth2/v3/certs");
  if (!res.ok) throw new Error("certs");
  const { keys } = await res.json();
  jwksCache = { keys, until: Date.now() + 3600_000 };
  return keys;
}

async function verifyGoogleToken(token, clientId) {
  const [h, p, s] = token.split(".");
  if (!h || !p || !s) throw new Error("format");
  const header = JSON.parse(new TextDecoder().decode(b64urlToBytes(h)));
  const payload = JSON.parse(new TextDecoder().decode(b64urlToBytes(p)));
  const jwk = (await googleKeys()).find((k) => k.kid === header.kid);
  if (!jwk || header.alg !== "RS256") throw new Error("key");
  const key = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  const ok = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, b64urlToBytes(s), new TextEncoder().encode(`${h}.${p}`));
  if (!ok) throw new Error("signature");
  if (payload.aud !== clientId) throw new Error("aud");
  if (!["accounts.google.com", "https://accounts.google.com"].includes(payload.iss)) throw new Error("iss");
  if (payload.exp * 1000 < Date.now()) throw new Error("exp");
  return payload;
}

// --- Sessions ---
function readCookie(req, name) {
  const m = (req.headers.get("cookie") || "").match(new RegExp(`(?:^|; )${name}=([^;]+)`));
  return m ? m[1] : null;
}

async function currentUser(req, env) {
  const token = readCookie(req, COOKIE);
  if (!token) return null;
  return env.DB.prepare(
    `SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = ? AND s.expires_at > ?`
  ).bind(await sha256(token), Date.now()).first();
}

// Ce que le navigateur reçoit du compte (jamais de champ interne)
const vueUser = (u) => ({
  id: u.id, email: u.email, name: u.nom || u.name, picture: u.picture, whatsapp: u.whatsapp || null,
  onboarded: !!(u.whatsapp && u.cgu_at), role: u.role || "user",
});
// Droits d'impression : c'est le serveur qui décide ; le téléphone garde ces dates pour le mode hors ligne
function vueAcces(u, now = Date.now()) {
  const essaiFin = u.essai_fin || null, abonneJusqua = u.abonne_jusqua || null, suspendu = !!u.suspendu;
  const abonne = !!abonneJusqua && now < abonneJusqua, essai = !abonne && !!essaiFin && now < essaiFin;
  const statut = suspendu ? "suspendu" : abonne ? "abonne" : essai ? "essai" : essaiFin ? "expire" : "nouveau";
  return { statut, essaiFin, abonneJusqua, peutImprimer: !suspendu && (abonne || essai), maintenant: now };
}

// Limitation des tentatives : au plus `max` appels par fenêtre de `fenetreMs` pour une clé
async function limite(env, cle, max, fenetreMs) {
  const now = Date.now();
  const r = await env.DB.prepare(
    `INSERT INTO rate (k, n, reset_at) VALUES (?1, 1, ?2)
     ON CONFLICT(k) DO UPDATE SET n = CASE WHEN reset_at < ?3 THEN 1 ELSE n + 1 END,
                                  reset_at = CASE WHEN reset_at < ?3 THEN ?2 ELSE reset_at END
     RETURNING n`
  ).bind(cle, now + fenetreMs, now).first();
  return r.n <= max;
}
const ipDe = (req) => req.headers.get("cf-connecting-ip") || "local";
const tropDeTentatives = () => json({ error: "Trop de tentatives. Patientez quelques minutes puis réessayez." }, 429);

// Numéro WhatsApp ivoirien : 10 chiffres commençant par 01, 05 ou 07 (avec ou sans +225)
function normaliserWhatsapp(v) {
  let d = String(v || "").replace(/[\s.\-()]/g, "");
  if (d.startsWith("+")) d = d.slice(1);
  if (d.startsWith("00")) d = d.slice(2);
  if (d.length === 13 && d.startsWith("225")) d = d.slice(3);
  return /^0[157]\d{8}$/.test(d) ? "+225" + d : null;
}
function validerProfil(b) {
  const nom = String(b.nom || "").replace(/\s+/g, " ").trim();
  const erreurs = {};
  if (nom.length < 2 || nom.length > 80 || /[<>{}]/.test(nom)) erreurs.nom = "Indiquez votre nom tel qu'il doit apparaître sur vos fiches.";
  const whatsapp = normaliserWhatsapp(b.whatsapp);
  if (!whatsapp) erreurs.whatsapp = "Numéro invalide : 10 chiffres commençant par 01, 05 ou 07 (ex. 07 12 34 56 78).";
  return { nom, whatsapp, erreurs };
}
// Source de la visite (publicité, lien) : seulement des champs connus, courts
function nettoyerSource(src) {
  if (!src || typeof src !== "object") return null;
  const ok = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "fbclid", "ttclid", "gclid", "referrer", "page", "le"];
  const out = {};
  for (const k of ok) if (src[k] != null) out[k] = String(src[k]).slice(0, 200);
  return Object.keys(out).length ? JSON.stringify(out) : null;
}

async function openSession(env, user, secure) {
  const now = Date.now();
  // Le compte dont l'email est SUPERADMIN_EMAIL (adresse vérifiée par Google) devient super-admin
  const superadmin = !!(user.emailVerifie && env.SUPERADMIN_EMAIL && user.email &&
    user.email.toLowerCase() === env.SUPERADMIN_EMAIL.trim().toLowerCase());
  await env.DB.prepare(
    `INSERT INTO users (id, email, name, picture, created_at, last_login, role) VALUES (?1, ?2, ?3, ?4, ?5, ?5, ?6)
     ON CONFLICT(id) DO UPDATE SET email = ?2, name = ?3, picture = ?4, last_login = ?5,
       role = CASE WHEN ?6 = 'superadmin' THEN 'superadmin' ELSE role END`
  ).bind(user.id, user.email || "", user.name || "", user.picture || "", now, superadmin ? "superadmin" : "user").run();
  const token = crypto.randomUUID() + crypto.randomUUID();
  const expires = now + SESSION_DAYS * 86400_000;
  await env.DB.batch([
    env.DB.prepare(`DELETE FROM sessions WHERE expires_at < ?`).bind(now),
    env.DB.prepare(`INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)`).bind(await sha256(token), user.id, expires),
  ]);
  const cookie = `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_DAYS * 86400}${secure ? "; Secure" : ""}`;
  const u = await env.DB.prepare(`SELECT * FROM users WHERE id = ?`).bind(user.id).first();
  return json({ user: vueUser(u), acces: vueAcces(u) }, 200, { "set-cookie": cookie });
}

// --- Routes ---
async function handleApi(req, env) {
  const url = new URL(req.url);
  const path = url.pathname;
  const method = req.method;
  const secure = url.protocol === "https:";

  if (!env.DB) return json({ error: "La base de données n'est pas configurée." }, 503);
  await ensureSchema(env.DB);

  // Protection simple contre les requêtes venant d'autres sites
  if (method !== "GET") {
    const origin = req.headers.get("origin");
    if (origin && origin !== url.origin) return json({ error: "Origine refusée." }, 403);
  }

  if (path === "/api/config" && method === "GET") {
    // contactEmail : réglage CONTACT_EMAIL (Cloudflare), puis l'onglet Réglages de l'admin (Phase 5.7)
    return json({ googleClientId: env.GOOGLE_CLIENT_ID || null, devLogin: env.DEV_LOGIN === "1", contactEmail: env.CONTACT_EMAIL || null });
  }

  if (path.startsWith("/api/auth/") && method === "POST" && path !== "/api/auth/logout") {
    if (!(await limite(env, "auth:" + ipDe(req), 20, 600_000))) return tropDeTentatives();
  }

  if (path === "/api/auth/google" && method === "POST") {
    if (!env.GOOGLE_CLIENT_ID) return json({ error: "Connexion Google non configurée." }, 503);
    const { credential } = await req.json().catch(() => ({}));
    if (!credential) return json({ error: "Jeton manquant." }, 400);
    let p;
    try { p = await verifyGoogleToken(credential, env.GOOGLE_CLIENT_ID); }
    catch { return json({ error: "Connexion Google refusée. Réessayez." }, 401); }
    return openSession(env, { id: "g:" + p.sub, email: p.email, emailVerifie: p.email_verified === true || p.email_verified === "true", name: p.name, picture: p.picture }, secure);
  }

  // Connexion de test, uniquement en local (variable DEV_LOGIN=1 dans .dev.vars)
  if (path === "/api/auth/dev" && method === "POST" && env.DEV_LOGIN === "1") {
    return openSession(env, { id: "dev:1", email: "test@exemple.ci", name: "Enseignant Test", picture: "" }, secure);
  }

  if (path === "/api/auth/logout" && method === "POST") {
    const token = readCookie(req, COOKIE);
    if (token) await env.DB.prepare(`DELETE FROM sessions WHERE token_hash = ?`).bind(await sha256(token)).run();
    return json({ ok: true }, 200, { "set-cookie": `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure ? "; Secure" : ""}` });
  }

  const user = await currentUser(req, env);
  if (!user) return json({ error: "Non connecté." }, 401);

  if (path === "/api/me" && method === "GET") return json({ user: vueUser(user), acces: vueAcces(user) });

  // Fin de l'inscription : nom, WhatsApp, acceptation des CGU. Démarre l'essai gratuit (une seule fois).
  if (path === "/api/me/inscription" && method === "POST") {
    if (!(await limite(env, "insc:" + user.id, 10, 600_000))) return tropDeTentatives();
    const b = await req.json().catch(() => ({}));
    const { nom, whatsapp, erreurs } = validerProfil(b);
    if (b.cgu !== true) erreurs.cgu = "Cochez la case pour accepter les conditions d'utilisation.";
    if (Object.keys(erreurs).length) return json({ error: "Vérifiez les champs en rouge.", erreurs }, 400);
    const now = Date.now();
    const dejaEu = await env.DB.prepare(`SELECT 1 FROM essais_utilises WHERE empreinte = ?`).bind(await sha256("essai:" + user.id)).first();
    await env.DB.prepare(
      `UPDATE users SET nom = ?1, whatsapp = ?2, cgu_at = COALESCE(cgu_at, ?3),
         essai_fin = COALESCE(essai_fin, ?4), source = COALESCE(source, ?5) WHERE id = ?6`
    ).bind(nom, whatsapp, now, dejaEu ? now : now + ESSAI_MS, nettoyerSource(b.source), user.id).run();
    const u = await env.DB.prepare(`SELECT * FROM users WHERE id = ?`).bind(user.id).first();
    return json({ user: vueUser(u), acces: vueAcces(u, now) });
  }

  if (path === "/api/classes" && method === "GET") {
    const { results } = await env.DB.prepare(
      `SELECT id, data, updated_at, deleted FROM classes WHERE user_id = ?`
    ).bind(user.id).all();
    return json({
      acces: vueAcces(user), // les droits voyagent avec chaque synchronisation
      classes: results.map((r) => ({ id: r.id, updatedAt: r.updated_at, deleted: !!r.deleted, data: r.deleted ? null : JSON.parse(r.data) })),
    });
  }

  // Mon compte : modifier son nom et son numéro WhatsApp
  if (path === "/api/me/profil" && method === "POST") {
    if (!(await limite(env, "profil:" + user.id, 20, 600_000))) return tropDeTentatives();
    const { nom, whatsapp, erreurs } = validerProfil(await req.json().catch(() => ({})));
    if (Object.keys(erreurs).length) return json({ error: "Vérifiez les champs en rouge.", erreurs }, 400);
    await env.DB.prepare(`UPDATE users SET nom = ?, whatsapp = ? WHERE id = ?`).bind(nom, whatsapp, user.id).run();
    const u = await env.DB.prepare(`SELECT * FROM users WHERE id = ?`).bind(user.id).first();
    return json({ user: vueUser(u), acces: vueAcces(u) });
  }

  // Mes paiements (reçus à l'étape 5.6)
  if (path === "/api/me/paiements" && method === "GET") {
    const { results } = await env.DB.prepare(
      `SELECT id, offre_nom, montant_xof, duree_jours, statut, moyen, cree_le, payee_le FROM commandes
       WHERE user_id = ? AND statut IN ('payee', 'remboursee', 'en_attente') ORDER BY cree_le DESC LIMIT 100`
    ).bind(user.id).all();
    return json({ paiements: results });
  }

  // Export de mes données (droit d'accès et de portabilité)
  if (path === "/api/me/export" && method === "GET") {
    if (!(await limite(env, "export:" + user.id, 10, 3600_000))) return tropDeTentatives();
    const [classes, commandes, impressions] = await Promise.all([
      env.DB.prepare(`SELECT id, data, updated_at FROM classes WHERE user_id = ? AND deleted = 0`).bind(user.id).all(),
      env.DB.prepare(`SELECT id, offre_nom, montant_xof, duree_jours, statut, moyen, cree_le, payee_le FROM commandes WHERE user_id = ?`).bind(user.id).all(),
      env.DB.prepare(`SELECT type, pendant, cree_le FROM impressions WHERE user_id = ?`).bind(user.id).all(),
    ]);
    const iso = (t) => (t ? new Date(t).toISOString() : null);
    const donnees = {
      service: "Fichéo", exporte_le: new Date().toISOString(),
      compte: { email: user.email, nom: user.nom || user.name, nom_google: user.name, whatsapp: user.whatsapp, cree_le: iso(user.created_at),
        cgu_acceptees_le: iso(user.cgu_at), essai_fin: iso(user.essai_fin), acces_jusqua: iso(user.abonne_jusqua), source: user.source ? JSON.parse(user.source) : null },
      classes: classes.results.map((c) => ({ ...JSON.parse(c.data), modifiee_le: iso(c.updated_at) })),
      paiements: commandes.results.map((c) => ({ ...c, cree_le: iso(c.cree_le), payee_le: iso(c.payee_le) })),
      impressions: impressions.results.map((i) => ({ ...i, cree_le: iso(i.cree_le) })),
    };
    return new Response(JSON.stringify(donnees, null, 2), { headers: {
      "content-type": "application/json; charset=utf-8", "cache-control": "no-store",
      "content-disposition": `attachment; filename="ficheo-mes-donnees-${new Date().toISOString().slice(0, 10)}.json"` } });
  }

  // Suppression du compte : classes, élèves, fiches, sessions effacés ; commandes gardées sans nom ni numéro (comptabilité)
  if (path === "/api/me" && method === "DELETE") {
    const b = await req.json().catch(() => ({}));
    if (String(b.confirmation || "").trim().toUpperCase() !== "SUPPRIMER") return json({ error: "Tapez SUPPRIMER pour confirmer." }, 400);
    const anonyme = "supprime:" + (await sha256("compte:" + user.id)).slice(0, 16);
    const ops = [
      env.DB.prepare(`DELETE FROM classes WHERE user_id = ?`).bind(user.id),
      env.DB.prepare(`DELETE FROM impressions WHERE user_id = ?`).bind(user.id),
      env.DB.prepare(`DELETE FROM droits WHERE user_id = ?`).bind(user.id),
      env.DB.prepare(`UPDATE commandes SET user_id = ? WHERE user_id = ?`).bind(anonyme, user.id),
      env.DB.prepare(`DELETE FROM sessions WHERE user_id = ?`).bind(user.id),
      env.DB.prepare(`DELETE FROM users WHERE id = ?`).bind(user.id),
    ];
    if (user.essai_fin) ops.unshift(env.DB.prepare(`INSERT OR IGNORE INTO essais_utilises (empreinte, cree_le) VALUES (?, ?)`)
      .bind(await sha256("essai:" + user.id), Date.now()));
    await env.DB.batch(ops);
    return json({ ok: true }, 200, { "set-cookie": `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure ? "; Secure" : ""}` });
  }

  // Statistique d'impression (l'impression elle-même se fait sur le téléphone)
  if (path === "/api/impressions" && method === "POST") {
    if (!(await limite(env, "impr:" + user.id, 200, 3600_000))) return tropDeTentatives();
    const b = await req.json().catch(() => ({}));
    const type = ["aser", "plan", "reflexion"].includes(b.type) ? b.type : null;
    if (!type) return json({ error: "Type de fiche inconnu." }, 400);
    const a = vueAcces(user);
    await env.DB.prepare(`INSERT INTO impressions (user_id, type, pendant, cree_le) VALUES (?, ?, ?, ?)`)
      .bind(user.id, type, a.peutImprimer ? a.statut : "refuse", Date.now()).run();
    return json({ ok: true, peutImprimer: a.peutImprimer });
  }

  const m = path.match(/^\/api\/classes\/([A-Za-z0-9_-]{8,64})$/);
  if (m && (method === "PUT" || method === "DELETE")) {
    if (!(await limite(env, "sync:" + user.id, 600, 600_000))) return tropDeTentatives();
    const id = m[1];
    const owner = await env.DB.prepare(`SELECT user_id, updated_at FROM classes WHERE id = ?`).bind(id).first();
    if (owner && owner.user_id !== user.id) return json({ error: "Classe introuvable." }, 404);
    const body = await req.json().catch(() => ({}));
    const updatedAt = Number(body.updatedAt) || Date.now();
    // La version la plus récente gagne
    if (owner && owner.updated_at > updatedAt) return json({ ok: true, stale: true, updatedAt: owner.updated_at });
    if (method === "DELETE") {
      await env.DB.prepare(
        `INSERT INTO classes (id, user_id, data, updated_at, deleted) VALUES (?, ?, '{}', ?, 1)
         ON CONFLICT(id) DO UPDATE SET data = '{}', updated_at = excluded.updated_at, deleted = 1`
      ).bind(id, user.id, updatedAt).run();
      return json({ ok: true, updatedAt });
    }
    const data = JSON.stringify(body.data || {});
    if (data.length > 500_000) return json({ error: "Classe trop volumineuse." }, 413);
    await env.DB.prepare(
      `INSERT INTO classes (id, user_id, data, updated_at, deleted) VALUES (?, ?, ?, ?, 0)
       ON CONFLICT(id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at, deleted = 0`
    ).bind(id, user.id, data, updatedAt).run();
    return json({ ok: true, updatedAt });
  }

  return json({ error: "Introuvable." }, 404);
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname.startsWith("/api/")) {
      try { return await handleApi(req, env); }
      catch (e) { console.error(e); return json({ error: "Erreur du serveur. Réessayez dans un instant." }, 500); }
    }
    return env.ASSETS.fetch(req);
  },
};
