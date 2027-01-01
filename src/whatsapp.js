// Fichéo — messages WhatsApp automatiques (API Cloud de WhatsApp, Meta), envoyés par le serveur seulement.
// Documentation officielle lue le 20/12/2026 (developers.facebook.com/docs/whatsapp) :
// - un message que Fichéo envoie en premier doit être un MODÈLE (template) approuvé par Meta ;
//   les messages libres ne sont permis que dans les 24 h après un message de l'enseignant ;
// - envoi : POST https://graph.facebook.com/v23.0/{ID du numéro}/messages, en-tête « Authorization: Bearer <jeton> »,
//   corps { messaging_product: "whatsapp", recipient_type: "individual", to, type: "template", template: { name, language: { code }, components } } ;
// - l'enseignant doit avoir accepté de recevoir des messages de Fichéo (opt-in) : case à l'inscription (users.wa_optin).
// Réglages de l'admin : wa.actif, wa.numero_id, wa.jeton (chiffré), wa.langue, wa.modele.inscription, wa.modele.abonnement,
// wa.modele.fin_essai (2 jours avant la fin de l'essai), wa.modele.essai_termine (essai fini, pas encore abonné).
import { lireReglages, lireSecret } from "./secrets.js";

export const WA_VERSION = "v23.0";
export const TYPES_WA = ["inscription", "abonnement", "fin_essai", "essai_termine", "fin_parent", "j1_liste", "j3_fiche", "j7_milieu"];
const FORMULES = { annee_scolaire: "l'année scolaire", carnet: "le carnet de fiches", lecons: "Fiches de leçon + IA (30 jours)", lecon_unite: "une fiche de leçon à l'unité",
  ecole: "la formule école", espace_directeur: "l'espace directeur", espace_conseiller: "l'espace conseiller", iepp: "la formule IEPP", parent: "le suivi parent (1 mois)", fiches_pretes: "les fiches toutes prêtes (trimestre)", duree: "l'abonnement" };
export const libelleFormule = (type) => FORMULES[type] || "votre formule";

// Numéro enregistré → format international sans « + » : Côte d'Ivoire (ex. 0708080808 → 2250708080808), Burkina Faso (+22670123456 → 22670123456)
export const versInternational = (n) => { const d = String(n || "").replace(/\D/g, ""); return /^0\d{9}$/.test(d) ? "225" + d : /^225\d{10}$/.test(d) || /^226\d{8}$/.test(d) || /^229\d{10}$/.test(d) || /^241\d{8}$/.test(d) || /^(223|227|228)\d{8}$/.test(d) || /^(221|237)\d{9}$/.test(d) ? d : null; };
const texteParam = (v) => String(v ?? "").replace(/[\n\r\t]+/g, " ").replace(/ {4,}/g, "   ").trim().slice(0, 60) || "-";

export async function configWhatsapp(env, reglages = null) {
  const r = reglages || (await lireReglages(env));
  const jeton = await lireSecret(env, r, "wa.jeton");
  return { actif: r["wa.actif"] === "1", numeroId: r["wa.numero_id"] || "", jeton, langue: r["wa.langue"] || "fr",
    modeles: { inscription: r["wa.modele.inscription"] || "", abonnement: r["wa.modele.abonnement"] || "",
      fin_essai: r["wa.modele.fin_essai"] || "", essai_termine: r["wa.modele.essai_termine"] || "", fin_parent: r["wa.modele.fin_parent"] || "",
      j1_liste: r["wa.modele.j1_liste"] || "", j3_fiche: r["wa.modele.j3_fiche"] || "", j7_milieu: r["wa.modele.j7_milieu"] || "" } };
}

// Envoie un modèle. Lance une erreur { status, code } si Meta refuse. Jamais le jeton dans une erreur.
export async function envoyerModele(env, cfg, to, nom, params) {
  const base = env.DEV_LOGIN === "1" ? env.WHATSAPP_TEST_BASE || "http://127.0.0.1:8790/graph" : "https://graph.facebook.com";
  const corps = { messaging_product: "whatsapp", recipient_type: "individual", to, type: "template",
    template: { name: nom, language: { code: cfg.langue }, components: params.length ? [{ type: "body", parameters: params.map((t) => ({ type: "text", text: texteParam(t) })) }] : [] } };
  const r = await fetch(`${base}/${WA_VERSION}/${encodeURIComponent(cfg.numeroId)}/messages`, {
    method: "POST", headers: { "content-type": "application/json", authorization: "Bearer " + cfg.jeton }, body: JSON.stringify(corps), signal: AbortSignal.timeout(10_000) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    const e = new Error("whatsapp"); e.status = r.status; e.code = j?.error?.code ?? "";
    // Message de Meta (jamais de secret dedans) : montré au super-admin seulement, pour savoir quoi corriger dans Meta
    e.meta = String([j?.error?.message, j?.error?.error_data?.details].filter(Boolean).join(" — ")).replace(/<[^>]*>/g, "").replace(/[\u0000-\u001F<>]/g, " ").slice(0, 300);
    throw e;
  }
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

// Relances de fin d'essai (tâche planifiée, toutes les 10 minutes) : « fin_essai » 2 jours avant la fin, « essai_termine » dans les 3 jours après.
// Seulement les comptes qui ont accepté les messages, ont eu un vrai essai et n'ont aucun accès payé en cours. Une fois par essai (clé = fin de l'essai).
// Entre 8 h et 19 h (heure d'Abidjan = UTC), au plus 40 messages par passage (limites de Meta).
export async function relancesEssai(env, now = Date.now()) {
  const cfg = await configWhatsapp(env);
  if (!cfg.actif || !cfg.jeton || !cfg.numeroId) return 0;
  const h = new Date(now).getUTCHours();
  if (env.DEV_LOGIN !== "1" && (h < 8 || h >= 19)) return 0;
  const J = 86400_000;
  let n = 0;
  for (const [type, de, a] of [["fin_essai", now, now + 2 * J], ["essai_termine", now - 3 * J, now]]) {
    if (!cfg.modeles[type] || n >= 40) continue;
    const { results } = await env.DB.prepare(
      `SELECT u.id, u.essai_fin FROM users u
       WHERE u.wa_optin = 1 AND COALESCE(u.suspendu, 0) = 0 AND u.cgu_at IS NOT NULL AND u.whatsapp IS NOT NULL
         AND COALESCE(u.profil, 'enseignant') <> 'parent'
         AND u.essai_fin > ?1 AND u.essai_fin <= ?2 AND u.essai_fin - u.cgu_at >= ?3
         AND COALESCE(u.abonne_jusqua, 0) <= ?4
         AND NOT EXISTS (SELECT 1 FROM droits d WHERE d.user_id = u.id AND (d.fin > ?4 OR d.origine = 'paiement'))
         AND NOT EXISTS (SELECT 1 FROM whatsapp_envois w WHERE w.user_id = u.id AND w.type = ?5 AND w.cle = CAST(u.essai_fin AS TEXT))
       ORDER BY u.essai_fin LIMIT ?6`).bind(de, a, J, now, type, 40 - n).all();
    for (const u of results || []) { await messageAuto(env, u.id, type, String(u.essai_fin)); n++; }
  }
  // Suite de messages pendant l'essai (tunnel de vente, 30/12/2026) : un message selon où l'enseignant s'est arrêté, une seule fois par compte.
  // J+1 : classe sans élèves → « photographiez votre liste » ; J+3 : élèves mais aucune fiche imprimée → « imprimez votre première fiche » ;
  // J+7 : milieu de l'essai, toujours rien payé. Fenêtre de 2 jours : un compte ancien ne reçoit rien au lancement. Tous les pays.
  const AVEC_ELEVES = `json_array_length(COALESCE(json_extract(c.data, '$.eleves'), '[]')) > 0`;
  const SUITE = [
    ["j1_liste", 1, `EXISTS (SELECT 1 FROM classes c WHERE c.user_id = u.id AND c.deleted = 0) AND NOT EXISTS (SELECT 1 FROM classes c WHERE c.user_id = u.id AND c.deleted = 0 AND ${AVEC_ELEVES})`],
    ["j3_fiche", 3, `EXISTS (SELECT 1 FROM classes c WHERE c.user_id = u.id AND c.deleted = 0 AND ${AVEC_ELEVES}) AND NOT EXISTS (SELECT 1 FROM impressions i WHERE i.user_id = u.id)`],
    ["j7_milieu", 7, `u.essai_fin > ?4 + 2 * ?3`]];
  for (const [type, jour, cond] of SUITE) {
    if (!cfg.modeles[type] || n >= 40) continue;
    const { results } = await env.DB.prepare(
      `SELECT u.id FROM users u
       WHERE u.wa_optin = 1 AND COALESCE(u.suspendu, 0) = 0 AND u.cgu_at IS NOT NULL AND u.whatsapp IS NOT NULL
         AND COALESCE(u.profil, 'enseignant') = 'enseignant'
         AND u.cgu_at <= ?1 AND u.cgu_at > ?2 AND u.essai_fin > ?4
         AND COALESCE(u.abonne_jusqua, 0) <= ?4
         AND NOT EXISTS (SELECT 1 FROM droits d WHERE d.user_id = u.id AND d.origine = 'paiement')
         AND NOT EXISTS (SELECT 1 FROM commandes k WHERE k.user_id = u.id AND k.statut = 'payee')
         AND NOT EXISTS (SELECT 1 FROM whatsapp_envois w WHERE w.user_id = u.id AND w.type = ?5)
         AND ${cond}
       ORDER BY u.cgu_at LIMIT ?6`).bind(now - jour * J, now - (jour + 2) * J, J, now, type, 40 - n).all();
    for (const u of results || []) { await messageAuto(env, u.id, type); n++; }
  }
  // Parents (src/parents.js) : rappel 2 jours avant la fin du suivi (mois payé, ou essai gratuit sans paiement).
  // Une fois par date de fin (clé = la date) : un parent qui repaie un mois aura un nouveau rappel le mois suivant.
  if (cfg.modeles.fin_parent && n < 40) {
    const { results } = await env.DB.prepare(
      `SELECT id, CASE WHEN COALESCE(parent_jusqua, 0) > COALESCE(essai_fin, 0) THEN parent_jusqua ELSE essai_fin END AS fin FROM users
       WHERE profil = 'parent' AND wa_optin = 1 AND COALESCE(suspendu, 0) = 0 AND cgu_at IS NOT NULL AND whatsapp IS NOT NULL
         AND CASE WHEN COALESCE(parent_jusqua, 0) > COALESCE(essai_fin, 0) THEN parent_jusqua ELSE essai_fin END > ?1
         AND CASE WHEN COALESCE(parent_jusqua, 0) > COALESCE(essai_fin, 0) THEN parent_jusqua ELSE essai_fin END <= ?2
         AND EXISTS (SELECT 1 FROM liens_parents l WHERE l.parent_id = users.id AND l.statut = 'accepte')
         AND NOT EXISTS (SELECT 1 FROM whatsapp_envois w WHERE w.user_id = users.id AND w.type = 'fin_parent'
           AND w.cle = CAST(CASE WHEN COALESCE(parent_jusqua, 0) > COALESCE(essai_fin, 0) THEN parent_jusqua ELSE essai_fin END AS TEXT))
       LIMIT ?3`).bind(now, now + 2 * J, 40 - n).all();
    for (const u of results || []) { await messageAuto(env, u.id, "fin_parent", String(u.fin)); n++; }
  }
  return n;
}
