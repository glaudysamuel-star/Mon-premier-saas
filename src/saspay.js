// Fichéo — appels à l'API SasPay (côté serveur uniquement).
// Source : https://docs.saspay.me/llms-full.txt et /api-reference/openapi.json (lus le 13/12/2026).

// Le mode test ou réel est décidé par l'URL de base, jamais par le préfixe de la clé.
export const BASES = {
  sandbox: "https://sandbox-api.saspay.me/api/v1",
  live: "https://api.saspay.me/api/v1",
};

export class ErreurSasPay extends Error {
  constructor(message, status, code) { super(message); this.status = status; this.code = code; }
}

// Appel générique. La réponse SasPay est enveloppée : { success, data, code } ou { success: false, error }.
// La clé n'apparaît dans aucun message d'erreur ni journal.
export async function appel(base, cle, methode, chemin, corps, { brut = false } = {}) {
  let res;
  try {
    res = await fetch(base + chemin, {
      method: methode,
      headers: { Authorization: `Bearer ${cle}`, Accept: brut ? "application/pdf, application/json" : "application/json",
        ...(corps ? { "Content-Type": "application/json" } : {}) },
      body: corps ? JSON.stringify(corps) : undefined,
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    throw new ErreurSasPay("SasPay ne répond pas", 0, "reseau");
  }
  if (brut && res.ok) return res;
  const texte = await res.text();
  let b = null;
  try { b = JSON.parse(texte); } catch {}
  const enveloppe = b && typeof b === "object" && !Array.isArray(b) && "success" in b;
  if (!res.ok || (enveloppe && b.success === false)) {
    const err = enveloppe ? b.error : b;
    const message = (err && typeof err.message === "string" && err.message) || `Erreur SasPay ${res.status}`;
    const code = (err && typeof err.code === "string" && err.code) || (err && typeof err === "object" ? "validation" : "inconnu");
    throw new ErreurSasPay(message, res.status, code);
  }
  return enveloppe ? b.data : b;
}

// Montant en francs CFA entiers → chaîne décimale "1000.00" (jamais de nombre à virgule)
export const montantDecimal = (xof) => `${Math.trunc(xof)}.00`;

// Réseau SasPay → moyen affiché à l'enseignant
export function moyenDepuisReseau(code) {
  const c = String(code || "").toLowerCase();
  if (c.startsWith("wave")) return "WAVE";
  if (c.startsWith("orange")) return "ORANGE";
  if (c.startsWith("mtn")) return "MTN";
  if (c.startsWith("moov")) return "MOOV";
  if (c === "card") return "CARD";
  return c ? c.toUpperCase().slice(0, 20) : null;
}

// ---- Webhooks ----
// Signature : HMAC-SHA256 hexadécimal de « {X-Webhook-Timestamp}.{corps brut} » avec le secret du webhook.
// Refus si l'horodatage s'écarte de plus de 300 secondes. Comparaison en temps constant (crypto.subtle.verify).
export const TOLERANCE_WEBHOOK_S = 300;

export async function signatureValide(secret, corpsBrut, signature, horodatage, maintenantS = Math.floor(Date.now() / 1000)) {
  if (!secret || !/^\d{9,11}$/.test(horodatage || "") || !/^[0-9a-fA-F]{64}$/.test(signature || "")) return false;
  if (Math.abs(maintenantS - Number(horodatage)) > TOLERANCE_WEBHOOK_S) return false;
  const enc = new TextEncoder();
  const prefixe = enc.encode(`${horodatage}.`);
  const corps = new Uint8Array(corpsBrut);
  const message = new Uint8Array(prefixe.length + corps.length);
  message.set(prefixe); message.set(corps, prefixe.length);
  const cle = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
  const sig = Uint8Array.from(signature.toLowerCase().match(/../g), (h) => parseInt(h, 16));
  return crypto.subtle.verify("HMAC", cle, sig, message);
}
