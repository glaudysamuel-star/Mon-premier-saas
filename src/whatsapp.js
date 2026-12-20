// Fichéo — messages WhatsApp automatiques (API Cloud de WhatsApp, Meta), envoyés par le serveur seulement.
// Documentation officielle lue le 20/12/2026 (developers.facebook.com/docs/whatsapp) :
// - un message que Fichéo envoie en premier doit être un MODÈLE (template) approuvé par Meta ;
//   les messages libres ne sont permis que dans les 24 h après un message de l'enseignant ;
// - envoi : POST https://graph.facebook.com/v23.0/{ID du numéro}/messages, en-tête « Authorization: Bearer <jeton> »,
//   corps { messaging_product: "whatsapp", recipient_type: "individual", to, type: "template", template: { name, language: { code }, components } } ;
// - l'enseignant doit avoir accepté de recevoir des messages de Fichéo (opt-in) : case à l'inscription (users.wa_optin).
// Réglages de l'admin : wa.actif, wa.numero_id, wa.jeton (chiffré), wa.langue, wa.modele.inscription, wa.modele.abonnement.
import { lireReglages, lireSecret } from "./secrets.js";

export const WA_VERSION = "v23.0";
export const TYPES_WA = ["inscription", "abonnement"];
const FORMULES = { annee_scolaire: "l'année scolaire", carnet: "le carnet de fiches", lecons: "Fiches de leçon + IA (30 jours)", lecon_unite: "une fiche de leçon à l'unité",
  ecole: "la formule école", espace_directeur: "l'espace directeur", espace_conseiller: "l'espace conseiller", iepp: "la formule IEPP", duree: "l'abonnement" };
export const libelleFormule = (type) => FORMULES[type] || "votre formule";

// Numéro ivoirien enregistré (10 chiffres, ex. 0708080808) → format international sans « + » (ex. 2250708080808)
export const versInternational = (n) => { const d = String(n || "").replace(/\D/g, ""); return /^0\d{9}$/.test(d) ? "225" + d : /^225\d{10}$/.test(d) ? d : null; };
const texteParam = (v) => String(v ?? "").replace(/[\n\r\t]+/g, " ").replace(/ {4,}/g, "   ").trim().slice(0, 60) || "-";

export async function configWhatsapp(env, reglages = null) {
  const r = reglages || (await lireReglages(env));
  const jeton = await lireSecret(env, r, "wa.jeton");
  return { actif: r["wa.actif"] === "1", numeroId: r["wa.numero_id"] || "", jeton, langue: r["wa.langue"] || "fr",
    modeles: { inscription: r["wa.modele.inscription"] || "", abonnement: r["wa.modele.abonnement"] || "" } };
}

// Envoie un modèle. Lance une erreur { status, code } si Meta refuse. Jamais le jeton dans une erreur.
export async function envoyerModele(env, cfg, to, nom, params) {
  const base = env.DEV_LOGIN === "1" ? env.WHATSAPP_TEST_BASE || "http://127.0.0.1:8790/graph" : "https://graph.facebook.com";
  const corps = { messaging_product: "whatsapp", recipient_type: "individual", to, type: "template",
    template: { name: nom, language: { code: cfg.langue }, components: params.length ? [{ type: "body", parameters: params.map((t) => ({ type: "text", text: texteParam(t) })) }] : [] } };
  const r = await fetch(`${base}/${WA_VERSION}/${encodeURIComponent(cfg.numeroId)}/messages`, {
    method: "POST", headers: { "content-type": "application/json", authorization: "Bearer " + cfg.jeton }, body: JSON.stringify(corps), signal: AbortSignal.timeout(10_000) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error("whatsapp"); e.status = r.status; e.code = j?.error?.code ?? ""; throw e; }
  return j?.messages?.[0]?.id || "";
}

// Message automatique (une seule fois par compte et par événement). Ne lance jamais d'erreur : l'inscription ou le paiement ne doit pas échouer à cause de WhatsApp.
export async function messageAuto(env, userId, type, cle = "", formule = "") {
  try {
    const cfg = await configWhatsapp(env);
    const modele = cfg.modeles[type];
    if (!cfg.actif || !cfg.jeton || !cfg.numeroId || !modele) return "inactif";
    const u = await env.DB.prepare(`SELECT nom, name, whatsapp, wa_optin, suspendu FROM users WHERE id = ?`).bind(userId).first();
    const to = u && versInternational(u.whatsapp);
    if (!u || !to || u.wa_optin !== 1 || u.suspendu) return "sans-accord";
    const ins = await env.DB.prepare(`INSERT OR IGNORE INTO whatsapp_envois (user_id, type, cle, statut, cree_le) VALUES (?, ?, ?, 'envoi', ?)`).bind(userId, type, cle, Date.now()).run();
    if (!ins.meta || ins.meta.changes !== 1) return "deja";
    const nom = texteParam(u.nom || u.name || "");
    let statut = "envoye", detail = "";
    try { detail = await envoyerModele(env, cfg, to, modele, type === "abonnement" ? [nom, formule] : [nom]); }
    catch (e) { statut = "echec"; detail = `${e.status || "reseau"} ${e.code || ""}`.trim(); }
    await env.DB.prepare(`UPDATE whatsapp_envois SET statut = ?, detail = ? WHERE user_id = ? AND type = ? AND cle = ?`).bind(statut, detail.slice(0, 120), userId, type, cle).run();
    if (statut === "echec") await env.DB.prepare(`INSERT INTO erreurs (lieu, message, cree_le) VALUES ('whatsapp', ?, ?)`).bind(`${type} ${detail}`.slice(0, 200), Date.now()).run().catch(() => {});
    return statut;
  } catch (e) { console.error("whatsapp", e && e.message); return "erreur"; }
}
