// Fichéo — réglages de l'admin, et chiffrement des secrets avec MASTER_KEY (AES-GCM 256 bits).
// Un secret n'est jamais renvoyé au navigateur ni écrit dans un journal : seulement une version masquée.

const enc = new TextEncoder();
const dec = new TextDecoder();
const versB64 = (u8) => btoa(String.fromCharCode(...u8));
const depuisB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
function depuisB64url(s) {
  s = s.replace(/-/g, "+").replace(/_/g, "/");
  while (s.length % 4) s += "=";
  return depuisB64(s);
}

// MASTER_KEY : 32 octets aléatoires écrits en base64url (43 caractères), fabriquée par la page « Première installation »
export const masterKeyPresente = (env) => typeof env.MASTER_KEY === "string" && /^[A-Za-z0-9_-]{43}$/.test(env.MASTER_KEY.trim());

async function cleAes(env) {
  if (!masterKeyPresente(env)) throw new Error("MASTER_KEY absente ou mal formée");
  return crypto.subtle.importKey("raw", depuisB64url(env.MASTER_KEY.trim()).slice(0, 32), "AES-GCM", false, ["encrypt", "decrypt"]);
}

// Le nom du réglage sert de « donnée associée » : un secret copié sous un autre nom ne se déchiffre pas
export async function chiffrer(env, texte, nom) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: enc.encode(nom) }, await cleAes(env), enc.encode(texte));
  return `v1.${versB64(iv)}.${versB64(new Uint8Array(ct))}`;
}

export async function dechiffrer(env, valeur, nom) {
  const [v, iv, ct] = String(valeur || "").split(".");
  if (v !== "v1" || !iv || !ct) throw new Error("format");
  const clair = await crypto.subtle.decrypt({ name: "AES-GCM", iv: depuisB64(iv), additionalData: enc.encode(nom) }, await cleAes(env), depuisB64(ct));
  return dec.decode(clair);
}

// Version affichable : « sk_test_••••AbCd »
export function masquer(secret) {
  if (!secret) return null;
  const prefixe = (secret.match(/^(sk_(?:test|live)_|sk-ant-)/) || [""])[0];
  return `${prefixe}••••${secret.slice(-4)}`;
}

// ---- Réglages (table reglages) ----
export const SECRETS = new Set(["saspay.sandbox.cle", "saspay.live.cle", "saspay.sandbox.webhook", "saspay.live.webhook", "ia.anthropic.cle", "wa.jeton", "wa.app_secret", "wa.webhook_verif", "fb.jeton"]);

export async function lireReglages(env) {
  const { results } = await env.DB.prepare(`SELECT cle, valeur FROM reglages`).all();
  return Object.fromEntries(results.map((r) => [r.cle, r.valeur]));
}

// Lit un secret en clair (côté serveur uniquement). null s'il manque ou ne se déchiffre plus (MASTER_KEY changée).
export async function lireSecret(env, reglages, nom) {
  if (!reglages[nom]) return null;
  try { return await dechiffrer(env, reglages[nom], nom); } catch { return null; }
}

export async function ecrireReglage(env, nom, valeur, adminId) {
  const stocke = SECRETS.has(nom) ? await chiffrer(env, valeur, nom) : valeur;
  await env.DB.prepare(
    `INSERT INTO reglages (cle, valeur, maj_le, maj_par) VALUES (?1, ?2, ?3, ?4)
     ON CONFLICT(cle) DO UPDATE SET valeur = ?2, maj_le = ?3, maj_par = ?4`
  ).bind(nom, stocke, Date.now(), adminId).run();
}
