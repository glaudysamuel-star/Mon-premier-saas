// Fichéo — parrainage.
// Chaque enseignant inscrit a un code (lien …/?p=CODE). Un collègue qui s'inscrit avec ce lien reçoit un essai
// plus long ; quand il paie pour la première fois (paiement vérifié SUCCESS chez SasPay), le parrain reçoit des
// jours d'abonnement gratuits. Tout est décidé ici, côté serveur ; le navigateur ne fait que transmettre le code.
// Règles : pas de récompense à l'inscription seule, une seule récompense par filleul, plafond annuel par parrain,
// récompense retirée si le paiement du filleul est remboursé. La récompense est réservée aux parrains qui ont déjà payé
// (une formule à eux, ou la formule école de leur directeur) : sinon elle est mise « en attente » et donnée à leur premier paiement.

import { ESSAI_JOURS } from "./carnet.js";

const JOUR = 86400_000;
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // sans 0/O, 1/I/L : facile à lire et à dicter
export const MOTIF_CODE = /^[A-HJKMNP-Z2-9]{6}$/;

// Réglages (onglet Parrainage de l'admin). Valeurs de départ si rien n'est enregistré.
// joursAn : récompense quand le collègue prend l'année scolaire ; joursMois : quand il achète un carnet (ou une ancienne formule courte).
export const DEFAUTS = { actif: true, joursMois: 30, joursAn: 60, bonusEssai: 4, plafond: 365 };
export const BORNES = { joursMois: [0, 365], joursAn: [0, 730], bonusEssai: [0, 30], plafond: [0, 3650] };
const CLES = { actif: "parrainage.actif", joursMois: "parrainage.jours_mois", joursAn: "parrainage.jours_an", bonusEssai: "parrainage.bonus_essai", plafond: "parrainage.plafond" };

export async function lireConfig(env) {
  const { results } = await env.DB.prepare(`SELECT cle, valeur FROM reglages WHERE cle LIKE 'parrainage.%'`).all();
  const r = Object.fromEntries(results.map((x) => [x.cle, x.valeur]));
  const cfg = { ...DEFAUTS };
  if (r[CLES.actif] != null) cfg.actif = r[CLES.actif] === "1";
  for (const k of Object.keys(BORNES)) {
    const n = parseInt(r[CLES[k]], 10);
    if (Number.isInteger(n) && n >= BORNES[k][0] && n <= BORNES[k][1]) cfg[k] = n;
  }
  return cfg;
}

export async function ecrireConfig(env, cfg, adminId) {
  const now = Date.now();
  const lignes = Object.entries(CLES).filter(([k]) => cfg[k] != null)
    .map(([k, cle]) => [cle, k === "actif" ? (cfg.actif ? "1" : "0") : String(cfg[k])]);
  await env.DB.batch(lignes.map(([cle, valeur]) => env.DB.prepare(`INSERT INTO reglages (cle, valeur, maj_le, maj_par) VALUES (?, ?, ?, ?)
    ON CONFLICT(cle) DO UPDATE SET valeur = excluded.valeur, maj_le = excluded.maj_le, maj_par = excluded.maj_par`).bind(cle, valeur, now, adminId)));
}

function nouveauCode() {
  const octets = crypto.getRandomValues(new Uint8Array(6));
  return [...octets].map((b) => ALPHABET[b % ALPHABET.length]).join("");
}

// Code du parrain, créé à la première demande (l'index UNIQUE évite deux comptes avec le même code)
export async function codeDe(env, user) {
  if (user.code_parrain) return user.code_parrain;
  for (let i = 0; i < 6; i++) {
    const code = nouveauCode();
    try {
      const r = await env.DB.prepare(`UPDATE users SET code_parrain = ? WHERE id = ? AND code_parrain IS NULL RETURNING code_parrain`).bind(code, user.id).first();
      if (r) return r.code_parrain;
      const u = await env.DB.prepare(`SELECT code_parrain FROM users WHERE id = ?`).bind(user.id).first();
      if (u && u.code_parrain) return u.code_parrain;
    } catch { /* code déjà pris : on en tire un autre */ }
  }
  throw new Error("code_parrain");
}

// Parrain valable pour ce code : compte inscrit, non suspendu
export async function parrainDuCode(env, code) {
  const c = String(code || "").trim().toUpperCase();
  if (!MOTIF_CODE.test(c)) return null;
  return env.DB.prepare(`SELECT * FROM users WHERE code_parrain = ? AND cgu_at IS NOT NULL AND suspendu = 0`).bind(c).first();
}

// À la fin de l'inscription (première fois seulement). Renvoie les jours d'essai offerts au filleul (0 si refusé).
export async function enregistrerFilleul(env, filleul, whatsapp, code, now = Date.now()) {
  const cfg = await lireConfig(env);
  if (!cfg.actif || !code) return 0;
  const p = await parrainDuCode(env, code);
  // Pas d'auto-parrainage : autre compte, autre numéro WhatsApp
  if (!p || p.id === filleul.id || (p.whatsapp && p.whatsapp === whatsapp)) return 0;
  const ins = await env.DB.prepare(`INSERT OR IGNORE INTO parrainages (filleul_id, parrain_id, inscrit_le, statut) VALUES (?, ?, ?, 'inscrit')`)
    .bind(filleul.id, p.id, now).run();
  return ins.meta && ins.meta.changes === 1 ? cfg.bonusEssai : 0;
}

// Le parrain a-t-il payé ? Une commande à lui confirmée, ou l'année reçue par la formule école payée par son directeur.
export async function aPaye(env, userId) {
  const r = await env.DB.prepare(`SELECT 1 AS ok FROM commandes WHERE user_id = ?1 AND statut = 'payee'
    UNION ALL SELECT 1 FROM droits d JOIN commandes c ON c.id = d.commande_liee WHERE d.user_id = ?1 AND d.origine = 'ecole' AND c.statut = 'payee' LIMIT 1`)
    .bind(userId).first();
  return !!r;
}

// Jours déjà offerts à ce parrain sur les 12 derniers mois (pour le plafond)
async function joursSur12Mois(env, parrainId, now) {
  const r = await env.DB.prepare(`SELECT COALESCE(SUM(jours), 0) AS n FROM parrainages WHERE parrain_id = ? AND statut = 'recompense' AND recompense_le > ?`)
    .bind(parrainId, now - 365 * JOUR).first();
  return r.n;
}

// Ajoute les jours à l'accès du parrain et garde la trace (droit « parrainage », relié à la ligne de parrainage)
async function donnerJours(env, parrainId, filleulId, jours, now) {
  const u = await env.DB.prepare(`UPDATE users SET abonne_jusqua = MAX(COALESCE(abonne_jusqua, 0), ?1) + ?2 WHERE id = ?3 RETURNING abonne_jusqua`)
    .bind(now, jours * JOUR, parrainId).first();
  const d = await env.DB.prepare(`INSERT INTO droits (user_id, commande_id, debut, fin, origine, motif, cree_le) VALUES (?, NULL, ?, ?, 'parrainage', ?, ?) RETURNING id`)
    .bind(parrainId, u.abonne_jusqua - jours * JOUR, u.abonne_jusqua, "Collègue abonné grâce à votre lien", now).first();
  await env.DB.prepare(`UPDATE parrainages SET droit_id = ? WHERE filleul_id = ?`).bind(d.id, filleulId).run();
}

// Appelée une fois l'accès du filleul accordé (paiement vérifié SUCCESS). Une seule récompense par filleul.
export async function recompenserParrain(env, cmd) {
  const lien = await env.DB.prepare(`SELECT * FROM parrainages WHERE filleul_id = ? AND statut = 'inscrit'`).bind(cmd.user_id).first();
  if (!lien) return null;
  const now = Date.now();
  const cfg = await lireConfig(env);
  const parrain = await env.DB.prepare(`SELECT * FROM users WHERE id = ?`).bind(lien.parrain_id).first();
  const filleul = await env.DB.prepare(`SELECT whatsapp FROM users WHERE id = ?`).bind(cmd.user_id).first();
  const annee = cmd.type === "annee_scolaire" || (cmd.type !== "carnet" && cmd.duree_jours >= 365);
  let jours = annee ? cfg.joursAn : cfg.joursMois, statut = "recompense", motif = null;
  if (!parrain || parrain.suspendu) { statut = "annule"; jours = 0; motif = "Parrain absent ou suspendu"; }
  else if (filleul && parrain.whatsapp && filleul.whatsapp === parrain.whatsapp) { statut = "annule"; jours = 0; motif = "Même numéro WhatsApp"; }
  else if (jours <= 0) { statut = "plafond"; jours = 0; motif = "Récompense réglée à 0 jour"; }
  else if (!(await aPaye(env, parrain.id))) { statut = "attente"; motif = "En attente du premier paiement du parrain"; }
  else if ((await joursSur12Mois(env, parrain.id, now)) + jours > cfg.plafond) { statut = "plafond"; jours = 0; motif = `Plafond de ${cfg.plafond} jours par an atteint`; }
  // Une seule fois : la ligne ne change que si elle est encore « inscrit »
  const maj = await env.DB.prepare(`UPDATE parrainages SET statut = ?, commande_id = ?, jours = ?, recompense_le = ?, motif = ? WHERE filleul_id = ? AND statut = 'inscrit'`)
    .bind(statut, cmd.id, jours, now, motif, cmd.user_id).run();
  if (!maj.meta || maj.meta.changes !== 1 || statut !== "recompense") return null;
  await donnerJours(env, parrain.id, cmd.user_id, jours, now);
  return { parrain: parrain.id, jours };
}

// Appelée après chaque paiement confirmé : si ce compte avait des récompenses en attente, elles lui sont données
// maintenant (dans la limite du plafond annuel). Une seule fois par ligne : elle ne change que si elle est encore « attente ».
export async function libererRecompenses(env, parrainId) {
  const parrain = await env.DB.prepare(`SELECT id, suspendu FROM users WHERE id = ?`).bind(parrainId).first();
  if (!parrain || parrain.suspendu || !(await aPaye(env, parrainId))) return 0;
  const { results } = await env.DB.prepare(`SELECT * FROM parrainages WHERE parrain_id = ? AND statut = 'attente' ORDER BY recompense_le`).bind(parrainId).all();
  if (!results.length) return 0;
  const cfg = await lireConfig(env);
  let donnes = 0;
  for (const l of results) {
    const now = Date.now(), jours = l.jours || 0;
    const plein = jours <= 0 || (await joursSur12Mois(env, parrainId, now)) + jours > cfg.plafond;
    const maj = await env.DB.prepare(`UPDATE parrainages SET statut = ?, jours = ?, recompense_le = ?, motif = ? WHERE filleul_id = ? AND statut = 'attente'`)
      .bind(plein ? "plafond" : "recompense", plein ? 0 : jours, now, plein ? `Plafond de ${cfg.plafond} jours par an atteint` : null, l.filleul_id).run();
    if (!maj.meta || maj.meta.changes !== 1 || plein) continue;
    await donnerJours(env, parrainId, l.filleul_id, jours, now);
    donnes += jours;
  }
  return donnes;
}

export async function annulerRecompense(env, commandeId, motif) {
  const lien = await env.DB.prepare(`SELECT * FROM parrainages WHERE commande_id = ? AND statut IN ('recompense', 'attente')`).bind(commandeId).first();
  if (!lien) return null;
  const maj = await env.DB.prepare(`UPDATE parrainages SET statut = 'annule', motif = ? WHERE filleul_id = ? AND statut = ?`)
    .bind(("Remboursé : " + motif).slice(0, 200), lien.filleul_id, lien.statut).run();
  if (!maj.meta || maj.meta.changes !== 1) return null;
  if (lien.statut === "attente") return { parrain: lien.parrain_id, jours: 0 };
  const d = lien.droit_id ? await env.DB.prepare(`SELECT * FROM droits WHERE id = ?`).bind(lien.droit_id).first() : null;
  if (d && d.fin > d.debut) {
    await env.DB.batch([
      env.DB.prepare(`UPDATE droits SET fin = debut, motif = ? WHERE id = ?`).bind(("Annulé (remboursement du collègue)").slice(0, 200), d.id),
      env.DB.prepare(`UPDATE users SET abonne_jusqua = CASE WHEN abonne_jusqua IS NULL THEN NULL ELSE abonne_jusqua - ?1 END WHERE id = ?2`).bind(d.fin - d.debut, lien.parrain_id),
    ]);
  }
  return { parrain: lien.parrain_id, jours: lien.jours };
}

// Ce que l'enseignant voit dans Mon compte
export async function vueParrainage(env, user, origine) {
  const cfg = await lireConfig(env);
  if (!cfg.actif) return { actif: false };
  const code = await codeDe(env, user);
  const s = await env.DB.prepare(`SELECT COUNT(*) AS inscrits, SUM(CASE WHEN statut IN ('recompense', 'attente') THEN 1 ELSE 0 END) AS abonnes,
      COALESCE(SUM(CASE WHEN statut = 'recompense' THEN jours ELSE 0 END), 0) AS jours,
      COALESCE(SUM(CASE WHEN statut = 'attente' THEN jours ELSE 0 END), 0) AS attente FROM parrainages WHERE parrain_id = ?`).bind(user.id).first();
  return { actif: true, code, lien: `${origine}/?p=${code}&v=2`, /* v : à changer quand l'aperçu (image, slogan) change, sinon WhatsApp garde l'ancien en mémoire */ inscrits: s.inscrits || 0, abonnes: s.abonnes || 0, joursGagnes: s.jours || 0,
    joursAttente: s.attente || 0, aPaye: await aPaye(env, user.id),
    joursMois: cfg.joursMois, joursAn: cfg.joursAn, bonusEssai: cfg.bonusEssai, essaiJours: ESSAI_JOURS, essaiTotal: ESSAI_JOURS + cfg.bonusEssai };
}

// Suppression d'un compte : ses liens de parrainage disparaissent ; les récompenses déjà données restent comptées, sans identité
export function opsSuppression(env, userId, anonyme) {
  return [
    env.DB.prepare(`DELETE FROM parrainages WHERE parrain_id = ?`).bind(userId),
    env.DB.prepare(`DELETE FROM parrainages WHERE filleul_id = ? AND statut != 'recompense'`).bind(userId),
    env.DB.prepare(`UPDATE parrainages SET filleul_id = ? WHERE filleul_id = ?`).bind(anonyme, userId),
  ];
}
