// Fichéo — paiement des abonnements avec SasPay (checkout hébergé).
// Règle d'or : l'accès n'est accordé que si SasPay confirme SUCCESS (GET /payments/{id}/verify/), et une seule fois.

import { BASES, appel, montantDecimal, moyenDepuisReseau, ErreurSasPay } from "./saspay.js";
import { lireReglages, lireSecret } from "./secrets.js";
import { recompenserParrain, libererRecompenses } from "./parrainage.js";
import { finAnneeScolaire, ajouterFiches, UNITES_LECON, UNITES_LECTURE, finTrimestre } from "./carnet.js";
import { prixEffectif } from "./promo.js";
import { messageAuto, libelleFormule } from "./whatsapp.js";

export const MODES = ["sandbox", "live"];
const PAYS_DEFAUT = "CI";
const DEVISE = "XOF";

// Configuration du paiement pour un mode donné (par défaut : le mode actif choisi dans l'admin)
export async function configPaiement(env, mode = null, reglages = null) {
  reglages = reglages || (await lireReglages(env));
  const actif = MODES.includes(reglages["paiement.mode"]) ? reglages["paiement.mode"] : "sandbox";
  mode = mode || actif;
  // En local uniquement (DEV_LOGIN=1), le mode test peut viser une imitation de SasPay pour les tests automatiques
  const base = mode === "sandbox" && env.DEV_LOGIN === "1" && env.SASPAY_TEST_BASE ? env.SASPAY_TEST_BASE : BASES[mode];
  const cle = await lireSecret(env, reglages, `saspay.${mode}.cle`);
  return {
    mode, actif, base, cle,
    secretWebhook: await lireSecret(env, reglages, `saspay.${mode}.webhook`),
    pays: /^[A-Z]{2}$/.test(reglages["paiement.pays"] || "") ? reglages["paiement.pays"] : PAYS_DEFAUT,
    devise: DEVISE,
    frais: reglages["paiement.frais"] === "ADD_ON" ? "ADD_ON" : "DEDUCTED",
    pret: !!cle,
  };
}

// Une page de paiement SasPay reste valable 1 heure (au-delà, « Reprendre » n'est plus proposé)
// 24 h (au lieu d'1 h) : l'enseignant qui doit recharger son compte Mobile Money peut revenir payer sur la même page
export const DUREE_SESSION = 24 * 3600_000;

export const urlApp = (env, req) => (env.APP_URL || new URL(req.url).origin).replace(/\/+$/, "");

// ---- Création d'une commande et de sa session de paiement ----
// extra (formule école et espace directeur) : { ecoleId, montant, classes, beneficiaires (JSON des comptes couverts), nom }
export async function creerCommande(env, req, user, offre, extra = {}) {
  const cfg = await configPaiement(env);
  if (!cfg.pret) throw new ErreurSasPay("Paiement non configuré", 0, "non_configure");
  const now = Date.now();

  // SasPay ne gère pas Idempotency-Key sur /checkout-sessions/ : un double appui réutilise la commande en attente
  // Prix : celui de l'offre, ou celui de la promotion en cours (src/promo.js)
  const montant = extra.montant || prixEffectif(offre, now).prix, nom = extra.nom || offre.nom;
  // (pour la formule école : seulement si ce sont les mêmes enseignants, donc le même prix)
  const recente = await env.DB.prepare(
    `SELECT * FROM commandes WHERE user_id = ? AND offre_id = ? AND mode = ? AND statut = 'en_attente'
       AND checkout_url IS NOT NULL AND cree_le > ? AND montant_xof = ? AND COALESCE(beneficiaires, '') = ? ORDER BY cree_le DESC LIMIT 1`
  ).bind(user.id, offre.id, cfg.mode, now - DUREE_SESSION + 10 * 60_000, montant, extra.beneficiaires || "").first();
  if (recente) {
    try {
      const s = await appel(cfg.base, cfg.cle, "GET", `/checkout-sessions/${encodeURIComponent(recente.saspay_session_id)}/status/`);
      if (s.status === "PENDING") return recente;
    } catch {}
  }

  const id = "cmd_" + [...crypto.getRandomValues(new Uint8Array(10))].map((b) => b.toString(16).padStart(2, "0")).join("");
  await env.DB.prepare(
    `INSERT INTO commandes (id, user_id, offre_id, offre_nom, montant_xof, duree_jours, type, fiches, statut, mode, cree_le, ecole_id, beneficiaires, classes, iepp_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'creation', ?, ?, ?, ?, ?, ?)`
  ).bind(id, user.id, offre.id, nom, montant, offre.duree_jours, offre.type || "duree", offre.fiches || 0, cfg.mode, now,
    extra.ecoleId || null, extra.beneficiaires || null, extra.classes || null, extra.ieppId || null).run();

  let session;
  try {
    const corps = {
      amount: montantDecimal(montant),
      currency: cfg.devise,
      description: `Fichéo — ${nom} (commande ${id})`,
      // Sénégal : la page de paiement s'ouvre sur le pays de l'enseignant (champ « country » : présélection, doc SasPay)
      country: user.pays === "SN" ? "SN" : cfg.pays,
      customer_email: user.email || "",
      customer_name: (user.nom || user.name || "Enseignant").slice(0, 100),
      customer_phone: user.whatsapp || "",
      // Le retour n'a lieu qu'après un paiement réussi (doc SasPay) ; l'app vérifie de toute façon la commande
      return_url: `${urlApp(env, req)}/app/?paiement=${id}`,
      metadata: { order_id: id, user_id: user.id },
      fee_charge_mode: cfg.frais,
      // Durée de validité fixée par Fichéo (champ expires_at de la doc) : au-delà, on propose un nouveau paiement
      expires_at: new Date(now + DUREE_SESSION).toISOString(),
    };
    try {
      session = await appel(cfg.base, cfg.cle, "POST", "/checkout-sessions/", corps);
    } catch (e) {
      // Si SasPay refusait la date de validité, on réessaie une fois sans elle plutôt que de bloquer le paiement
      if (e.status !== 400 && e.status !== 422) throw e;
      delete corps.expires_at;
      session = await appel(cfg.base, cfg.cle, "POST", "/checkout-sessions/", corps);
    }
  } catch (e) {
    await env.DB.prepare(`UPDATE commandes SET statut = 'erreur', dernier_etat = ? WHERE id = ?`)
      .bind(`creation:${e.status || 0}:${e.code || ""}`.slice(0, 80), id).run();
    throw e;
  }
  if (!session || typeof session.checkout_url !== "string" || !/^https?:\/\//.test(session.checkout_url) || !session.id) {
    await env.DB.prepare(`UPDATE commandes SET statut = 'erreur', dernier_etat = 'creation:reponse' WHERE id = ?`).bind(id).run();
    throw new ErreurSasPay("Réponse SasPay inattendue", 0, "reponse");
  }
  await env.DB.prepare(`UPDATE commandes SET statut = 'en_attente', saspay_session_id = ?, checkout_url = ? WHERE id = ?`)
    .bind(String(session.id), session.checkout_url, id).run();
  return { ...(await env.DB.prepare(`SELECT * FROM commandes WHERE id = ?`).bind(id).first()) };
}

// ---- Vérification d'une commande auprès de SasPay ----
// Appelée au retour de l'enseignant, à la réception d'un webhook, par la tâche planifiée et par l'admin.
export async function verifierCommande(env, cmd) {
  if (!cmd || cmd.statut === "payee" || !cmd.saspay_session_id) return cmd;
  const cfg = await configPaiement(env, cmd.mode); // toujours le mode de la commande, pas le mode actif
  if (!cfg.cle) return cmd;
  const now = Date.now();
  let etat = cmd.dernier_etat, txId = cmd.saspay_transaction_id, statut = cmd.statut;

  const s = await appel(cfg.base, cfg.cle, "GET", `/checkout-sessions/${encodeURIComponent(cmd.saspay_session_id)}/status/`);
  if (s.transaction_id) txId = String(s.transaction_id);
  etat = `session:${s.status || "?"}${s.transaction_status ? "/" + s.transaction_status : ""}`;

  if (txId) {
    const v = await appel(cfg.base, cfg.cle, "GET", `/payments/${encodeURIComponent(txId)}/verify/`);
    etat = `paiement:${v.status}`;
    if (v.status === "SUCCESS") {
      await env.DB.prepare(`UPDATE commandes SET saspay_transaction_id = ?, verifiee_le = ?, dernier_etat = ?,
        montant_paye = ?, devise_payee = ?, net = ? WHERE id = ?`)
        .bind(txId, now, etat, String(v.debited_amount ?? v.requested_amount ?? ""), String(v.currency || ""), String(v.net_amount ?? ""), cmd.id).run();
      await accorderAcces(env, cmd, cfg, txId);
      return env.DB.prepare(`SELECT * FROM commandes WHERE id = ?`).bind(cmd.id).first();
    }
  }
  // Raison d'un échec donnée par SasPay (GET /transactions/{id}/ : attempts[].error_message), pour l'admin seulement
  if (txId && /FAILED/.test(etat + (s.transaction_status || ""))) {
    try {
      const tx = await appel(cfg.base, cfg.cle, "GET", `/transactions/${encodeURIComponent(txId)}/`);
      const motif = (Array.isArray(tx.attempts) ? tx.attempts : []).map((x) => String(x.error_message || x.error_code || "").trim()).filter(Boolean).pop();
      if (motif) await env.DB.prepare(`UPDATE commandes SET motif_echec = ? WHERE id = ?`).bind(motif.slice(0, 200), cmd.id).run();
    } catch {}
  }
  // Session expirée ou annulée sans paiement réussi : la commande est close
  if (s.status === "EXPIRED" || s.status === "CANCELLED") statut = "echouee";
  await env.DB.prepare(`UPDATE commandes SET statut = ?, saspay_transaction_id = ?, verifiee_le = ?, dernier_etat = ?,
    tentatives_verif = tentatives_verif + 1 WHERE id = ? AND statut != 'payee'`)
    .bind(statut, txId || null, now, etat.slice(0, 80), cmd.id).run();
  return env.DB.prepare(`SELECT * FROM commandes WHERE id = ?`).bind(cmd.id).first();
}

// Accès accordé une seule fois par commande : la contrainte UNIQUE sur droits.commande_id fait foi
async function accorderAcces(env, cmd, cfg, txId) {
  const now = Date.now();
  const ins = await env.DB.prepare(
    `INSERT OR IGNORE INTO droits (user_id, commande_id, debut, fin, origine, cree_le) VALUES (?, ?, 0, 0, 'paiement', ?)`
  ).bind(cmd.user_id, cmd.id, now).run();
  if (!ins.meta || ins.meta.changes !== 1) return false; // déjà accordé (webhook reçu deux fois, etc.)
  let debut = now, fin = now, fiches = null;
  if (cmd.type === "carnet") {
    // Carnet : les fiches s'ajoutent aux fiches restantes (valables 12 mois) ; aucun jour d'accès
    fiches = cmd.fiches || 0;
    await ajouterFiches(env, cmd.user_id, fiches, now);
  } else if (cmd.type === "lecon_unite") {
    // Fiche de leçon à l'unité : s'ajoute aux fiches de leçon restantes (valables 12 mois), à part du carnet
    fiches = cmd.fiches || 1;
    await ajouterFiches(env, cmd.user_id, fiches, now, UNITES_LECON);
  } else if (cmd.type === "lecture_unite") {
    // Sénégal : fiche de lecture CI-CP à l'unité (src/lecture-sn.js), réserve à part, valable 12 mois
    fiches = cmd.fiches || 1;
    await ajouterFiches(env, cmd.user_id, fiches, now, UNITES_LECTURE);
  } else if (cmd.type === "lecons") {
    // Fiches de leçon + IA : en jours (30), à partir de la fin actuelle si elle est à venir
    ({ debut, fin } = await prolongerJours(env, "users", "lecons_jusqua", cmd.user_id, cmd.duree_jours, now));
  } else if (cmd.type === "fiches_pretes") {
    // Fiches toutes prêtes : jusqu'à la fin du trimestre en cours, ou du suivant si le trimestre en cours est déjà payé
    for (let i = 0; i < 5; i++) {
      const u = await env.DB.prepare(`SELECT pretes_jusqua AS j FROM users WHERE id = ?`).bind(cmd.user_id).first();
      if (!u) break;
      const depart = Math.max(now, u.j || 0), f = finTrimestre(depart);
      if (!f) break; // aucun trimestre connu : l'admin voit la commande payée sans jours et peut la rembourser
      const r = await env.DB.prepare(`UPDATE users SET pretes_jusqua = ?1 WHERE id = ?2 AND COALESCE(pretes_jusqua, 0) = ?3`).bind(f, cmd.user_id, u.j || 0).run();
      if (r.meta && r.meta.changes === 1) { debut = depart; fin = f; break; }
    }
  } else if (cmd.type === "annee_scolaire") {
    ({ debut, fin } = await prolongerAnnee(env, "users", "abonne_jusqua", cmd.user_id, now));
  } else if (cmd.type === "ecole" || cmd.type === "espace_directeur") {
    // Espace directeur (inclus dans la formule école) : jusqu'au 31 août, à partir de sa fin actuelle
    if (cmd.ecole_id) ({ debut, fin } = await prolongerAnnee(env, "ecoles", "espace_jusqua", cmd.ecole_id, now));
    if (cmd.type === "ecole") {
      // Chaque enseignant couvert reçoit l'année scolaire, comme s'il l'avait achetée (un abonné garde ses jours)
      let liste = []; try { liste = JSON.parse(cmd.beneficiaires || "[]"); } catch {}
      for (const uid of liste.filter((x) => typeof x === "string").slice(0, 200)) {
        const p = await prolongerAnnee(env, "users", "abonne_jusqua", uid, now);
        if (p.fin > p.debut) await env.DB.prepare(`INSERT INTO droits (user_id, commande_id, debut, fin, origine, motif, cree_le, commande_liee) VALUES (?, NULL, ?, ?, 'ecole', ?, ?, ?)`)
          .bind(uid, p.debut, p.fin, "Formule école payée par le directeur", now, cmd.id).run();
      }
    }
  } else if (cmd.type === "parent") {
    // Suivi parent (src/parents.js) : formule au mois en jours (30), à partir de la fin actuelle si elle est à venir ;
    // une formule de 365 jours ou plus va jusqu'au 31 août
    ({ debut, fin } = (cmd.duree_jours || 0) >= 365 ? await prolongerAnnee(env, "users", "parent_jusqua", cmd.user_id, now)
      : await prolongerJours(env, "users", "parent_jusqua", cmd.user_id, cmd.duree_jours || 30, now));
  } else if (cmd.type === "espace_conseiller") {
    // Espace conseiller : impression des bulletins et des fiches du secteur, en jours (30 ou 365), à partir de la fin actuelle
    ({ debut, fin } = await prolongerJours(env, "users", "conseiller_jusqua", cmd.user_id, cmd.duree_jours, now));
  } else if (cmd.type === "iepp") {
    // Formule IEPP : toute l'inspection (équipe et conseillers des secteurs rattachés), en jours (30 ou 365)
    if (cmd.iepp_id) ({ debut, fin } = await prolongerJours(env, "iepps", "acces_jusqua", cmd.iepp_id, cmd.duree_jours, now));
  } else {
    // Ancienne formule en jours : un nouvel achat s'ajoute à la fin de l'abonnement en cours
    const duree = cmd.duree_jours * 86400_000;
    const u = await env.DB.prepare(
      `UPDATE users SET abonne_jusqua = MAX(COALESCE(abonne_jusqua, 0), ?1) + ?2 WHERE id = ?3 RETURNING abonne_jusqua`
    ).bind(now, duree, cmd.user_id).first();
    fin = u ? u.abonne_jusqua : now + duree; debut = fin - duree;
  }
  let moyen = null;
  try { moyen = moyenDepuisReseau((await appel(cfg.base, cfg.cle, "GET", `/transactions/${encodeURIComponent(txId)}/`)).network_code); } catch {}
  await env.DB.batch([
    env.DB.prepare(`UPDATE droits SET debut = ?, fin = ?, fiches = ? WHERE commande_id = ?`).bind(debut, fin, fiches, cmd.id),
    env.DB.prepare(`UPDATE commandes SET statut = 'payee', payee_le = ?, moyen = COALESCE(?, moyen) WHERE id = ?`).bind(now, moyen, cmd.id),
  ]);
  // Parrainage : premier paiement d'un collègue invité → jours offerts au parrain (une seule fois)
  try { await recompenserParrain(env, cmd); } catch (e) { console.error("parrainage:recompense", e && e.message); }
  // Récompenses en attente : réservées aux parrains qui ont payé, elles sont données à ce premier paiement
  // (à l'acheteur, et aux enseignants couverts par la formule école)
  try {
    let comptes = [cmd.user_id];
    if (cmd.type === "ecole") { try { comptes = comptes.concat(JSON.parse(cmd.beneficiaires || "[]").filter((x) => typeof x === "string").slice(0, 200)); } catch {} }
    for (const id of comptes) await libererRecompenses(env, id);
  } catch (e) { console.error("parrainage:liberer", e && e.message); }
  // Message WhatsApp automatique de confirmation (si l'enseignant l'a accepté) ; n'empêche jamais l'accès
  await messageAuto(env, cmd.user_id, "abonnement", cmd.id, libelleFormule(cmd.type));
  return true;
}

// Durée en jours sur une ligne (inspection : 12 mois sur 12, pas l'année scolaire), à partir de la fin actuelle si elle est à venir
async function prolongerJours(env, table, colonne, id, jours, now) {
  const duree = Math.max(1, jours || 0) * 86400_000;
  for (let i = 0; i < 5; i++) {
    const u = await env.DB.prepare(`SELECT ${colonne} AS j FROM ${table} WHERE id = ?`).bind(id).first();
    if (!u) break;
    const debut = Math.max(now, u.j || 0), fin = debut + duree;
    const r = await env.DB.prepare(`UPDATE ${table} SET ${colonne} = ?1 WHERE id = ?2 AND COALESCE(${colonne}, 0) = ?3`).bind(fin, id, u.j || 0).run();
    if (r.meta && r.meta.changes === 1) return { debut, fin };
  }
  return { debut: now, fin: now };
}

// Année scolaire sur une ligne (users.abonne_jusqua ou ecoles.espace_jusqua) : fin au 31 août qui suit, à partir de la fin
// actuelle si elle est encore à venir. Mise à jour conditionnelle : si la date a changé entre-temps (parrainage…), on recalcule.
async function prolongerAnnee(env, table, colonne, id, now) {
  for (let i = 0; i < 5; i++) {
    const u = await env.DB.prepare(`SELECT ${colonne} AS j FROM ${table} WHERE id = ?`).bind(id).first();
    if (!u) break;
    const debut = Math.max(now, u.j || 0), fin = finAnneeScolaire(debut);
    const r = await env.DB.prepare(`UPDATE ${table} SET ${colonne} = ?1 WHERE id = ?2 AND COALESCE(${colonne}, 0) = ?3`).bind(fin, id, u.j || 0).run();
    if (r.meta && r.meta.changes === 1) return { debut, fin };
  }
  return { debut: now, fin: now };
}

// ---- Webhook : retrouve la commande, puis la vérifie (le webhook seul n'accorde jamais l'accès) ----
export async function traiterWebhook(env, mode, evenement) {
  const data = evenement && evenement.data;
  const txId = data && data.id ? String(data.id) : null;
  if (!txId) return "sans_transaction";
  let cmd = await env.DB.prepare(`SELECT * FROM commandes WHERE saspay_transaction_id = ? AND mode = ?`).bind(txId, mode).first();
  const cfg = await configPaiement(env, mode);
  if (!cmd && cfg.cle) {
    // Le webhook ne porte pas notre numéro de commande, mais la description de la transaction le contient
    // (« … (commande cmd_…) », voir creerCommande). GET /transactions/{id}/ renvoie ce champ.
    try {
      const tx = await appel(cfg.base, cfg.cle, "GET", `/transactions/${encodeURIComponent(txId)}/`);
      const m = String((tx && tx.description) || "").match(/\(commande (cmd_[0-9a-f]{20})\)/);
      if (m) cmd = await env.DB.prepare(`SELECT * FROM commandes WHERE id = ? AND mode = ?`).bind(m[1], mode).first();
    } catch {}
  }
  if (!cmd && cfg.cle) {
    // Sinon : on interroge les sessions en attente récentes (y compris celles qui ont déjà eu une tentative échouée)
    const { results } = await env.DB.prepare(
      `SELECT * FROM commandes WHERE mode = ? AND statut = 'en_attente' AND saspay_session_id IS NOT NULL
         AND cree_le > ? ORDER BY cree_le DESC LIMIT 15`
    ).bind(mode, Date.now() - 72 * 3600_000).all();
    for (const c of results) {
      try {
        const s = await appel(cfg.base, cfg.cle, "GET", `/checkout-sessions/${encodeURIComponent(c.saspay_session_id)}/status/`);
        if (s.transaction_id && String(s.transaction_id) === txId) { cmd = c; break; }
      } catch {}
    }
  }
  if (!cmd) return "commande_introuvable";
  const apres = await verifierCommande(env, cmd);
  return `commande:${apres.statut}`;
}

// ---- Tâche planifiée (toutes les 10 minutes) : vérifie les commandes encore en attente ----
export async function verifierEnAttente(env) {
  const now = Date.now();
  const { results } = await env.DB.prepare(
    `SELECT * FROM commandes WHERE statut = 'en_attente' AND saspay_session_id IS NOT NULL AND cree_le > ?
       AND (verifiee_le IS NULL OR verifiee_le < ?) ORDER BY cree_le DESC LIMIT 15`
  ).bind(now - 72 * 3600_000, now - 9 * 60_000).all();
  for (const c of results) { try { await verifierCommande(env, c); } catch {} }
  // Après 72 h sans paiement, la commande est abandonnée
  await env.DB.prepare(`UPDATE commandes SET statut = 'echouee', dernier_etat = 'abandon:72h' WHERE statut IN ('en_attente', 'creation') AND cree_le < ?`)
    .bind(now - 72 * 3600_000).run();
  await env.DB.prepare(`DELETE FROM webhooks_recus WHERE recu_le < ?`).bind(now - 90 * 86400_000).run();
  await env.DB.prepare(`DELETE FROM rate WHERE reset_at < ?`).bind(now).run();
}

// Facture PDF SasPay (seulement pour un paiement réussi)
export async function factureSasPay(env, cmd) {
  const cfg = await configPaiement(env, cmd.mode);
  if (!cfg.cle || !cmd.saspay_transaction_id) throw new ErreurSasPay("Facture indisponible", 0, "indisponible");
  return appel(cfg.base, cfg.cle, "GET", `/transactions/${encodeURIComponent(cmd.saspay_transaction_id)}/invoice/`, null, { brut: true });
}

// « Tester la connexion » : GET /pricing/my-rates/ prouve que la clé et l'URL de base vont ensemble
export async function testerConnexion(env, mode) {
  const cfg = await configPaiement(env, mode);
  if (!cfg.cle) return { ok: false, message: `Aucune clé ${mode === "live" ? "réelle" : "de test"} enregistrée.` };
  try {
    const tarifs = await appel(cfg.base, cfg.cle, "GET", "/pricing/my-rates/");
    const liste = Array.isArray(tarifs) ? tarifs : (tarifs && tarifs.results) || [];
    const reseaux = liste.filter((t) => t.country_code === cfg.pays && t.payin && t.payin.available).map((t) => t.network_name || t.network_code);
    return { ok: true, message: `Connexion réussie (${mode === "live" ? "mode réel" : "mode test"}).`, reseaux };
  } catch (e) {
    const msg = e.status === 401 ? "Clé refusée par SasPay. Vérifiez qu'elle correspond bien à ce mode (test : sk_test_, réel : sk_live_) et qu'elle n'a pas été révoquée."
      : e.status === 403 ? "SasPay refuse l'accès (compte suspendu ou clé sans droit d'encaissement)."
      : e.status === 429 ? "Trop d'appels vers SasPay. Réessayez dans une minute."
      : e.code === "reseau" ? "SasPay ne répond pas. Réessayez dans un moment."
      : `SasPay a répondu par une erreur (${e.status || "?"}).`;
    return { ok: false, message: msg };
  }
}
