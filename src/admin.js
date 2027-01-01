// Fichéo — routes de l'administration (étape 5.7).
// Appelées depuis src/worker.js APRÈS la vérification du rôle (estAdmin) et de la limite de tentatives.
// Règles : tout est validé ici ; les écritures sensibles (offres, réglages) sont réservées au super-admin ;
// chaque action est inscrite dans journal_admin, sans aucun secret ni donnée inutile.

import { ajouterFiches } from "./carnet.js";
import { vueLecons } from "./lecons.js";
import { PROFILS, etatVerification, ecoleDuDirecteur, adhesionDe } from "./ecoles.js";
import { secteurDuConseiller, etatSecteur, rattachementDe } from "./secteurs.js";
import { routesAvisAdmin, avisDe } from "./avis.js";
import { classesDeLAnnee } from "./synthese.js";
import { lireConfig as configParrainage, ecrireConfig as ecrireParrainage, annulerRecompense, BORNES as BORNES_PARRAINAGE } from "./parrainage.js";

const JOUR = 86400_000;
const STATUTS_COMMANDE = ["en_attente", "payee", "echouee", "erreur", "remboursee", "creation"];
const STATUTS_USER = ["essai", "abonne", "expire", "nouveau", "suspendu"];

// Condition SQL du statut d'un compte (même logique que vueAcces dans worker.js)
function condStatut(statut) {
  switch (statut) {
    case "suspendu": return "u.suspendu = 1";
    case "abonne": return "u.suspendu = 0 AND COALESCE(u.abonne_jusqua, 0) > ?N";
    case "essai": return "u.suspendu = 0 AND COALESCE(u.abonne_jusqua, 0) <= ?N AND COALESCE(u.essai_fin, 0) > ?N";
    case "expire": return "u.suspendu = 0 AND COALESCE(u.abonne_jusqua, 0) <= ?N AND u.essai_fin IS NOT NULL AND u.essai_fin <= ?N";
    case "nouveau": return "u.suspendu = 0 AND u.essai_fin IS NULL AND COALESCE(u.abonne_jusqua, 0) <= ?N";
    default: return null;
  }
}

// CSV pour Excel en français : séparateur « ; », BOM UTF-8, et protection contre les formules (=, +, -, @)
function csv(lignes, colonnes) {
  const cell = (v) => {
    let s = v == null ? "" : String(v);
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return "﻿" + [colonnes.map(([, titre]) => cell(titre)).join(";"),
    ...lignes.map((l) => colonnes.map(([cle]) => cell(l[cle])).join(";"))].join("\r\n");
}
const fichierCsv = (contenu, nom) => new Response(contenu, { headers: {
  "content-type": "text/csv; charset=utf-8", "cache-control": "no-store",
  "content-disposition": `attachment; filename="${nom}-${new Date().toISOString().slice(0, 10)}.csv"` } });
const iso = (t) => (t ? new Date(t).toISOString().replace("T", " ").slice(0, 16) : "");

const texteCourt = (v, min, max) => {
  const s = String(v ?? "").replace(/\s+/g, " ").trim();
  return s.length >= min && s.length <= max && !/[<>{}]/.test(s) ? s : null;
};
const entier = (v, min, max) => (Number.isInteger(v) && v >= min && v <= max ? v : null);

export async function routesAdmin({ req, env, user, path, method, url, json, journal, vueAcces, estSuperAdmin, normaliserWhatsapp }) {
  const db = env.DB;
  const now = Date.now();
  const lireCorps = async () => req.json().catch(() => ({}));
  const reserveSuperAdmin = () => json({ error: "Réservé au super-administrateur." }, 403);

  // ---------- Avis des utilisateurs (relecture avant publication sur le site) ----------
  const rav = await routesAvisAdmin({ req, env, user, path, method, url, json, journal });
  if (rav) return rav;

  // ---------- Statistiques par profil, écoles publiques / privées, directeurs (demande du propriétaire, 24/12/2026) ----------
  // Comptes inscrits (inscription terminée) seulement. Lu à chaque appel : l'écran se met à jour tout seul toutes les 30 s.
  if (path === "/api/admin/statistiques" && method === "GET") {
    const [profils, types, ecolesType, ecoles, secteurs, iepps, drenas, ieppsAbonnes, secteursAbonnes, sansEcoleDir, relSecteurs, relConsSans, relIepps, relInspSans, relSansEleves, relSansFiche, relFin7, relSansClasse, parPays] = await Promise.all([
      db.prepare(`SELECT COALESCE(profil, 'enseignant') AS profil, COUNT(*) AS inscrits,
          SUM(CASE WHEN suspendu = 0 AND (COALESCE(abonne_jusqua, 0) > ?1 OR acces_vie = 1) THEN 1 ELSE 0 END) AS abonnes,
          SUM(CASE WHEN suspendu = 0 AND COALESCE(abonne_jusqua, 0) <= ?1 AND acces_vie = 0 AND COALESCE(essai_fin, 0) > ?1 THEN 1 ELSE 0 END) AS essais,
          SUM(CASE WHEN cgu_at >= ?2 THEN 1 ELSE 0 END) AS nouveaux7,
          SUM(CASE WHEN COALESCE(last_login, 0) >= ?3 THEN 1 ELSE 0 END) AS actifs24,
          SUM(CASE WHEN COALESCE(pays, 'CI') = 'BF' THEN 1 ELSE 0 END) AS burkina
        FROM users WHERE cgu_at IS NOT NULL AND id NOT LIKE 'demo:%' GROUP BY 1`).bind(now, now - 7 * JOUR, now - JOUR).all(),
      db.prepare(`SELECT COALESCE(profil, 'enseignant') AS profil, COALESCE(type_ecole, '') AS type, COUNT(*) AS n
        FROM users WHERE cgu_at IS NOT NULL AND id NOT LIKE 'demo:%' AND COALESCE(profil, 'enseignant') IN ('enseignant', 'directeur') GROUP BY 1, 2`).all(),
      db.prepare(`SELECT COALESCE(u.type_ecole, '') AS type, COUNT(*) AS n FROM ecoles e LEFT JOIN users u ON u.id = e.directeur_id GROUP BY 1`).all(),
      db.prepare(`SELECT e.id, e.nom, e.drena, e.iepp, COALESCE(u.type_ecole, '') AS type, COALESCE(u.nom, u.name) AS directeur, u.whatsapp, e.cree_le, COALESCE(u.suspendu, 0) AS suspendu,
          (SELECT COUNT(*) FROM membres m WHERE m.ecole_id = e.id AND m.statut = 'accepte') AS enseignants,
          (SELECT COUNT(*) FROM membres m WHERE m.ecole_id = e.id AND m.statut = 'en_attente') AS attente,
          EXISTS (SELECT 1 FROM rattachements r WHERE r.ecole_id = e.id AND r.statut = 'accepte') AS secteur
        FROM ecoles e LEFT JOIN users u ON u.id = e.directeur_id`).all(),
      db.prepare(`SELECT COUNT(*) AS secteurs, (SELECT COUNT(*) FROM rattachements WHERE statut = 'accepte') AS ecoles FROM secteurs`).first(),
      db.prepare(`SELECT COUNT(*) AS iepps, (SELECT COUNT(*) FROM iepp_secteurs WHERE statut = 'accepte') AS secteurs,
          (SELECT COUNT(*) FROM iepp_membres WHERE statut = 'accepte') AS membres FROM iepps`).first(),
      // Toutes les DRENA (pas seulement 10) : inscrits et abonnés actifs (année scolaire ou accès à vie, compte non suspendu)
      db.prepare(`SELECT TRIM(drena) AS drena, COUNT(*) AS n,
          SUM(CASE WHEN suspendu = 0 AND (COALESCE(abonne_jusqua, 0) > ?1 OR acces_vie = 1) THEN 1 ELSE 0 END) AS abonnes
        FROM users WHERE cgu_at IS NOT NULL AND id NOT LIKE 'demo:%' AND TRIM(COALESCE(drena, '')) != ''
        GROUP BY TRIM(drena) COLLATE NOCASE ORDER BY abonnes DESC, n DESC`).bind(now).all(),
      // Abonnés par IEPP (avec sa DRENA : deux IEPP de même nom dans deux DRENA restent séparées)
      db.prepare(`SELECT TRIM(iepp) AS iepp, TRIM(COALESCE(drena, '')) AS drena, COUNT(*) AS n,
          SUM(CASE WHEN suspendu = 0 AND (COALESCE(abonne_jusqua, 0) > ?1 OR acces_vie = 1) THEN 1 ELSE 0 END) AS abonnes
        FROM users WHERE cgu_at IS NOT NULL AND id NOT LIKE 'demo:%' AND TRIM(COALESCE(iepp, '')) != ''
        GROUP BY TRIM(iepp) COLLATE NOCASE, TRIM(COALESCE(drena, '')) COLLATE NOCASE ORDER BY abonnes DESC, n DESC`).bind(now).all(),
      // Abonnés par secteur pédagogique (avec son IEPP : deux secteurs de même nom dans deux IEPP restent séparés)
      db.prepare(`SELECT TRIM(secteur) AS secteur, TRIM(COALESCE(iepp, '')) AS iepp, COUNT(*) AS n,
          SUM(CASE WHEN suspendu = 0 AND (COALESCE(abonne_jusqua, 0) > ?1 OR acces_vie = 1) THEN 1 ELSE 0 END) AS abonnes
        FROM users WHERE cgu_at IS NOT NULL AND id NOT LIKE 'demo:%' AND TRIM(COALESCE(secteur, '')) != ''
        GROUP BY TRIM(secteur) COLLATE NOCASE, TRIM(COALESCE(iepp, '')) COLLATE NOCASE ORDER BY abonnes DESC, n DESC`).bind(now).all(),
      // Listes de relance des directeurs (27/12/2026) : directeurs inscrits qui n'ont pas encore créé leur école
      db.prepare(`SELECT u.id, COALESCE(u.nom, u.name) AS directeur, u.whatsapp, u.cgu_at FROM users u
        WHERE u.profil = 'directeur' AND u.cgu_at IS NOT NULL AND COALESCE(u.suspendu, 0) = 0
          AND NOT EXISTS (SELECT 1 FROM ecoles e WHERE e.directeur_id = u.id) ORDER BY u.cgu_at DESC LIMIT 200`).all(),
      // Relances des conseillers : leur secteur (écoles acceptées, demandes), et ceux qui n'ont pas encore créé de secteur
      db.prepare(`SELECT s.id, s.nom AS lieu, COALESCE(u.nom, u.name) AS nom, u.whatsapp, s.cree_le,
          (SELECT COUNT(*) FROM rattachements r WHERE r.secteur_id = s.id AND r.statut = 'accepte') AS membres,
          (SELECT COUNT(*) FROM rattachements r WHERE r.secteur_id = s.id AND r.statut = 'en_attente') AS n
        FROM secteurs s JOIN users u ON u.id = s.conseiller_id WHERE COALESCE(u.suspendu, 0) = 0`).all(),
      db.prepare(`SELECT u.id, COALESCE(u.nom, u.name) AS nom, u.whatsapp FROM users u
        WHERE u.profil = 'conseiller' AND u.cgu_at IS NOT NULL AND COALESCE(u.suspendu, 0) = 0
          AND NOT EXISTS (SELECT 1 FROM secteurs s WHERE s.conseiller_id = u.id) ORDER BY u.cgu_at DESC LIMIT 200`).all(),
      // Relances des inspecteurs : leur inspection (secteurs acceptés ; demandes de secteurs et de membres de l'équipe), et les comptes « inspection » sans inspection
      db.prepare(`SELECT i.id, i.nom AS lieu, COALESCE(u.nom, u.name) AS nom, u.whatsapp, i.cree_le,
          (SELECT COUNT(*) FROM iepp_secteurs x WHERE x.iepp_id = i.id AND x.statut = 'accepte') AS membres,
          (SELECT COUNT(*) FROM iepp_secteurs x WHERE x.iepp_id = i.id AND x.statut = 'en_attente')
            + (SELECT COUNT(*) FROM iepp_membres m WHERE m.iepp_id = i.id AND m.statut = 'en_attente') AS n
        FROM iepps i JOIN users u ON u.id = i.inspecteur_id WHERE COALESCE(u.suspendu, 0) = 0`).all(),
      db.prepare(`SELECT u.id, COALESCE(u.nom, u.name) AS nom, u.whatsapp FROM users u
        WHERE u.profil = 'inspection' AND u.cgu_at IS NOT NULL AND COALESCE(u.suspendu, 0) = 0
          AND NOT EXISTS (SELECT 1 FROM iepps i WHERE i.inspecteur_id = u.id) AND NOT EXISTS (SELECT 1 FROM iepp_membres m WHERE m.user_id = u.id)
        ORDER BY u.cgu_at DESC LIMIT 200`).all(),
      // Relances des maîtres (enseignants inscrits, rien payé, pas d'accès en cours) : classe sans élèves, élèves sans fiche imprimée, essai qui finit dans 7 jours
      ...[`EXISTS (SELECT 1 FROM classes c WHERE c.user_id = u.id AND c.deleted = 0)
          AND NOT EXISTS (SELECT 1 FROM classes c WHERE c.user_id = u.id AND c.deleted = 0 AND json_array_length(COALESCE(json_extract(c.data, '$.eleves'), '[]')) > 0) ORDER BY u.cgu_at DESC`,
        `EXISTS (SELECT 1 FROM classes c WHERE c.user_id = u.id AND c.deleted = 0 AND json_array_length(COALESCE(json_extract(c.data, '$.eleves'), '[]')) > 0)
          AND NOT EXISTS (SELECT 1 FROM impressions i WHERE i.user_id = u.id) ORDER BY u.cgu_at DESC`,
        `u.essai_fin > ?1 AND u.essai_fin <= ?2 ORDER BY u.essai_fin ASC`,
        // Inscrits sans aucune classe (31/12/2026, demande du propriétaire)
        `NOT EXISTS (SELECT 1 FROM classes c WHERE c.user_id = u.id AND c.deleted = 0) ORDER BY u.cgu_at DESC`].map((cond) => db.prepare(
        `SELECT u.id, COALESCE(u.nom, u.name) AS nom, u.whatsapp, COALESCE(u.pays, 'CI') AS pays, u.essai_fin AS fin FROM users u
         WHERE u.cgu_at IS NOT NULL AND COALESCE(u.suspendu, 0) = 0 AND COALESCE(u.profil, 'enseignant') = 'enseignant'
           AND COALESCE(u.abonne_jusqua, 0) <= ?1 AND COALESCE(u.acces_vie, 0) = 0
           AND NOT EXISTS (SELECT 1 FROM commandes k WHERE k.user_id = u.id AND k.statut = 'payee' AND k.mode = 'live')
           AND ${cond} LIMIT 200`).bind(...(cond.includes("?2") ? [now, now + 7 * JOUR] : [now])).all()),
      // Par pays (30/12/2026) : les 9 pays de l'inscription ; comptes de démonstration (src/demos.js) exclus
      db.prepare(`SELECT COALESCE(pays, 'CI') AS pays, COUNT(*) AS inscrits,
          SUM(CASE WHEN suspendu = 0 AND (COALESCE(abonne_jusqua, 0) > ?1 OR acces_vie = 1) THEN 1 ELSE 0 END) AS abonnes,
          SUM(CASE WHEN suspendu = 0 AND COALESCE(abonne_jusqua, 0) <= ?1 AND acces_vie = 0 AND COALESCE(essai_fin, 0) > ?1 THEN 1 ELSE 0 END) AS essais,
          SUM(CASE WHEN cgu_at >= ?2 THEN 1 ELSE 0 END) AS nouveaux7,
          SUM(CASE WHEN COALESCE(last_login, 0) >= ?3 THEN 1 ELSE 0 END) AS actifs24
        FROM users WHERE cgu_at IS NOT NULL AND id NOT LIKE 'demo:%' GROUP BY 1`).bind(now, now - 7 * JOUR, now - JOUR).all(),
    ]);
    const liste = ecoles.results, nb = liste.map((e) => e.enseignants).sort((a, b) => a - b);
    const somme = nb.reduce((a, b) => a + b, 0);
    const tranche = (min, max) => nb.filter((n) => n >= min && n <= max).length;
    const directeursInscrits = (profils.results.find((p) => p.profil === "directeur") || {}).inscrits || 0;
    return json({
      le: now, profils: profils.results, pays: parPays.results, types: types.results, ecolesType: ecolesType.results,
      directeurs: {
        inscrits: directeursInscrits, ecoles: liste.length, sansEcole: Math.max(0, directeursInscrits - liste.length),
        enseignants: somme, moyenne: liste.length ? Math.round((somme / liste.length) * 10) / 10 : 0,
        mediane: nb.length ? (nb.length % 2 ? nb[(nb.length - 1) / 2] : (nb[nb.length / 2 - 1] + nb[nb.length / 2]) / 2) : 0,
        max: nb.length ? nb[nb.length - 1] : 0, attente: liste.reduce((a, e) => a + e.attente, 0),
        avecSecteur: liste.filter((e) => e.secteur).length,
        tranches: [["Aucun enseignant", tranche(0, 0)], ["1 à 2", tranche(1, 2)], ["3 à 5", tranche(3, 5)], ["6 à 10", tranche(6, 10)], ["Plus de 10", tranche(11, 1e9)]],
        top: [...liste].sort((a, b) => b.enseignants - a.enseignants).slice(0, 10)
          .map((e) => ({ nom: e.nom, directeur: e.directeur, drena: e.drena, iepp: e.iepp, type: e.type, enseignants: e.enseignants, attente: e.attente })),
      },
      // Toutes les listes de relance, par groupe (carte « Relancer » en haut des statistiques)
      relances: (() => {
        const ligne = (x) => ({ id: x.id, nom: x.nom, whatsapp: x.whatsapp, lieu: x.lieu || "", n: x.n || 0, pays: x.pays, fin: x.fin });
        const espace = (res, sans) => ({ attente: res.results.filter((x) => x.n > 0).sort((a, b) => b.n - a.n).slice(0, 200).map(ligne),
          vides: res.results.filter((x) => !x.n && !x.membres).sort((a, b) => b.cree_le - a.cree_le).slice(0, 200).map(ligne), sans: sans.results.map(ligne) });
        return {
          maitres: { sans_eleves: relSansEleves.results.map(ligne), sans_fiche: relSansFiche.results.map(ligne), fin_7j: relFin7.results.map(ligne), sans_classe: relSansClasse.results.map(ligne) },
          directeurs: { attente: liste.filter((e) => !e.suspendu && e.attente > 0).sort((a, b) => b.attente - a.attente).slice(0, 200)
              .map((e) => ({ id: e.id, nom: e.directeur, whatsapp: e.whatsapp, lieu: e.nom, n: e.attente })),
            vides: liste.filter((e) => !e.suspendu && !e.enseignants && !e.attente).sort((a, b) => b.cree_le - a.cree_le).slice(0, 200)
              .map((e) => ({ id: e.id, nom: e.directeur, whatsapp: e.whatsapp, lieu: e.nom, n: 0 })),
            sansEcole: sansEcoleDir.results.map((u) => ({ id: u.id, nom: u.directeur, whatsapp: u.whatsapp, lieu: "", n: 0 })) },
          conseillers: espace(relSecteurs, relConsSans), inspecteurs: espace(relIepps, relInspSans),
        };
      })(),
      conseillers: secteurs, inspection: iepps, drenas: drenas.results, ieppsAbonnes: ieppsAbonnes.results, secteursAbonnes: secteursAbonnes.results,
    });
  }

  // ---------- Dernière vente réelle (son « caisse » de l'admin, interrogé toutes les 20 s) ----------
  if (path === "/api/admin/derniere-vente" && method === "GET") {
    const v = await db.prepare(`SELECT c.id, c.payee_le, c.montant_xof, c.offre_nom, COALESCE(u.nom, u.name) AS nom FROM commandes c LEFT JOIN users u ON u.id = c.user_id
      WHERE c.statut = 'payee' AND c.mode = 'live' AND c.payee_le IS NOT NULL ORDER BY c.payee_le DESC LIMIT 1`).first();
    return json({ vente: v || null });
  }

  // ---------- Vue d'ensemble ----------
  if (path === "/api/admin/vue" && method === "GET") {
    const debutJour = now - (now % JOUR); // Abidjan est à l'heure UTC toute l'année
    const ca = (depuis) => db.prepare(
      `SELECT COUNT(*) AS ventes, COALESCE(SUM(montant_xof), 0) AS brut, COALESCE(SUM(CAST(net AS INTEGER)), 0) AS net
       FROM commandes WHERE statut = 'payee' AND mode = 'live' AND payee_le >= ?`).bind(depuis).first();
    const inscrits = (depuis) => db.prepare(`SELECT COUNT(*) AS n FROM users WHERE cgu_at IS NOT NULL AND cgu_at >= ?`).bind(depuis).first();
    const [jour, semaine, mois, total, insJour, insSemaine, insMois, insTotal, payeurs, payeurs30, parOffre, serieVentes, serieInscrits,
      derniers, enAttente, whRefuses, erreurs, statuts, origines, usage] = await Promise.all([
      ca(debutJour), ca(now - 7 * JOUR), ca(now - 30 * JOUR), ca(0),
      inscrits(debutJour), inscrits(now - 7 * JOUR), inscrits(now - 30 * JOUR), inscrits(0),
      db.prepare(`SELECT COUNT(DISTINCT c.user_id) AS n FROM commandes c JOIN users u ON u.id = c.user_id
        WHERE c.statut = 'payee' AND c.mode = 'live' AND u.cgu_at IS NOT NULL`).first(),
      db.prepare(`SELECT COUNT(DISTINCT c.user_id) AS n FROM commandes c JOIN users u ON u.id = c.user_id
        WHERE c.statut = 'payee' AND c.mode = 'live' AND u.cgu_at >= ?`).bind(now - 30 * JOUR).first(),
      db.prepare(`SELECT offre_nom, COUNT(*) AS ventes, SUM(montant_xof) AS brut FROM commandes
        WHERE statut = 'payee' AND mode = 'live' GROUP BY offre_nom ORDER BY brut DESC`).all(),
      db.prepare(`SELECT payee_le / ${JOUR} AS j, SUM(montant_xof) AS brut, COUNT(*) AS ventes FROM commandes
        WHERE statut = 'payee' AND mode = 'live' AND payee_le >= ? GROUP BY j`).bind(debutJour - 29 * JOUR).all(),
      db.prepare(`SELECT cgu_at / ${JOUR} AS j, COUNT(*) AS n FROM users WHERE cgu_at >= ? GROUP BY j`).bind(debutJour - 29 * JOUR).all(),
      db.prepare(`SELECT c.id, c.offre_nom, c.montant_xof, c.moyen, c.payee_le, COALESCE(u.nom, u.name) AS nom FROM commandes c
        LEFT JOIN users u ON u.id = c.user_id WHERE c.statut = 'payee' AND c.mode = 'live' ORDER BY c.payee_le DESC LIMIT 5`).all(),
      // En attente depuis plus d'une heure : « tentés » = une transaction existe (l'opérateur n'a pas encore confirmé),
      // sinon l'enseignant a seulement ouvert la page de paiement sans payer (page valable 24 h, puis « Échouée »)
      db.prepare(`SELECT COUNT(*) AS n, SUM(CASE WHEN saspay_transaction_id IS NOT NULL THEN 1 ELSE 0 END) AS tentes
        FROM commandes WHERE statut = 'en_attente' AND mode = 'live' AND cree_le < ?`).bind(now - 3600_000).first(),
      db.prepare(`SELECT COUNT(*) AS n FROM webhooks_recus WHERE signature_ok = 0 AND recu_le > ?`).bind(now - JOUR).first(),
      db.prepare(`SELECT COUNT(*) AS n FROM erreurs WHERE cree_le > ?`).bind(now - JOUR).first(),
      db.prepare(`SELECT
          SUM(CASE WHEN suspendu = 0 AND COALESCE(abonne_jusqua, 0) > ?1 THEN 1 ELSE 0 END) AS abonnes,
          SUM(CASE WHEN suspendu = 0 AND COALESCE(abonne_jusqua, 0) <= ?1 AND COALESCE(essai_fin, 0) > ?1 THEN 1 ELSE 0 END) AS essais
        FROM users`).bind(now).first(),
      // Origine de l'abonnement de chaque abonné actif (demande du propriétaire, 28/12/2026) : le droit en cours qui finit le plus tard
      // parmi ceux qui donnent des jours d'abonnement (paiement de l'année scolaire, formule école, jours ajoutés par l'admin, parrainage).
      // Les achats sans jours d'abonnement (carnet, fiches de leçon, suivi parent, espaces conseiller, directeur, IEPP) sont écartés.
      db.prepare(`SELECT o, COUNT(*) AS n FROM (SELECT (SELECT d.origine FROM droits d LEFT JOIN commandes c ON c.id = d.commande_id
            WHERE d.user_id = u.id AND d.fin > ?1 AND d.origine IN ('paiement', 'ecole', 'manuel', 'parrainage')
              AND (d.origine <> 'paiement' OR COALESCE(c.type, '') NOT IN ('carnet', 'lecon_unite', 'lecons', 'fiches_pretes', 'parent', 'espace_conseiller', 'iepp', 'ecole', 'espace_directeur'))
            ORDER BY d.fin DESC LIMIT 1) AS o
          FROM users u WHERE u.suspendu = 0 AND COALESCE(u.abonne_jusqua, 0) > ?1) GROUP BY o`).bind(now).all(),
      // Utilisation : parmi les inscrits, combien ont commencé à se servir de Fichéo (classe, élèves, impression), sont revenus, finissent leur essai bientôt
      db.prepare(`SELECT
          SUM(CASE WHEN EXISTS (SELECT 1 FROM classes c WHERE c.user_id = u.id AND c.deleted = 0) THEN 1 ELSE 0 END) AS classe,
          SUM(CASE WHEN EXISTS (SELECT 1 FROM classes c WHERE c.user_id = u.id AND c.deleted = 0 AND json_array_length(c.data, '$.eleves') > 0) THEN 1 ELSE 0 END) AS eleves,
          SUM(CASE WHEN EXISTS (SELECT 1 FROM impressions i WHERE i.user_id = u.id) THEN 1 ELSE 0 END) AS imprime,
          SUM(CASE WHEN COALESCE(u.last_login, 0) >= ?2 THEN 1 ELSE 0 END) AS revenus7,
          SUM(CASE WHEN COALESCE(u.abonne_jusqua, 0) <= ?1 AND u.essai_fin > ?1 AND u.essai_fin <= ?3 THEN 1 ELSE 0 END) AS finEssai7
        FROM users u WHERE u.cgu_at IS NOT NULL`).bind(now, now - 7 * JOUR, now + 7 * JOUR).first(),
    ]);
    // Série sur 30 jours, jour par jour (zéros compris)
    const ventesParJour = new Map(serieVentes.results.map((r) => [r.j, r]));
    const inscritsParJour = new Map(serieInscrits.results.map((r) => [r.j, r.n]));
    const serie = [];
    for (let i = 29; i >= 0; i--) {
      const j = (debutJour - i * JOUR) / JOUR;
      serie.push({ jour: j * JOUR, brut: ventesParJour.get(j)?.brut || 0, ventes: ventesParJour.get(j)?.ventes || 0, inscrits: inscritsParJour.get(j) || 0 });
    }
    return json({
      ca: { jour, semaine, mois, total },
      inscrits: { jour: insJour.n, semaine: insSemaine.n, mois: insMois.n, total: insTotal.n },
      actifs: { abonnes: statuts.abonnes || 0, essais: statuts.essais || 0,
        origines: Object.fromEntries(["paiement", "ecole", "manuel", "parrainage", null].map((k) => [k ?? "autre", (origines.results || []).find((x) => x.o === k)?.n || 0])) },
      conversion: { payeurs: payeurs.n, inscrits: insTotal.n, payeurs30: payeurs30.n, inscrits30: insMois.n },
      usage: { inscrits: insTotal.n, classe: usage.classe || 0, eleves: usage.eleves || 0, imprime: usage.imprime || 0, payeurs: payeurs.n,
        revenus7: usage.revenus7 || 0, finEssai7: usage.finEssai7 || 0 },
      parOffre: parOffre.results, serie, derniers: derniers.results,
      alertes: { enAttente: enAttente.n, enAttenteTentes: enAttente.tentes || 0, webhooksRefuses: whRefuses.n, erreurs: erreurs.n },
    });
  }

  // ---------- Utilisateurs ----------
  if (path === "/api/admin/utilisateurs" && method === "GET") {
    const q = String(url.searchParams.get("q") || "").trim().slice(0, 80);
    const statut = url.searchParams.get("statut");
    const page = Math.max(0, Math.min(1000, parseInt(url.searchParams.get("page"), 10) || 0));
    const export_ = url.searchParams.get("format") === "csv";
    const conds = [], params = { N: now };
    if (q) { conds.push(`(u.email LIKE ?Q ESCAPE '\\' OR u.nom LIKE ?Q ESCAPE '\\' OR u.name LIKE ?Q ESCAPE '\\' OR u.whatsapp LIKE ?Q ESCAPE '\\')`);
      params.Q = "%" + q.replace(/[\\%_]/g, (c) => "\\" + c).replace(/^0/, "") + "%"; }
    if (STATUTS_USER.includes(statut)) conds.push(condStatut(statut));
    const profil = url.searchParams.get("profil");
    if (PROFILS.includes(profil)) conds.push(profil === "enseignant" ? `COALESCE(u.profil, 'enseignant') = 'enseignant'` : `u.profil = '${profil}'`);
    const where = conds.length ? "WHERE " + conds.join(" AND ") : "";
    // Paramètres nommés → positionnels (D1 accepte ?1, ?2…)
    const ordre = [];
    const sqlWhere = where.replace(/\?([NQ])/g, (_, k) => { if (!ordre.includes(k)) ordre.push(k); return "?" + (ordre.indexOf(k) + 1); });
    const vals = ordre.map((k) => params[k]);
    const limite = export_ ? 5000 : 50;
    const { results } = await db.prepare(
      `SELECT u.id, u.email, COALESCE(u.nom, u.name) AS nom, u.whatsapp, u.role, u.created_at, u.last_login, u.cgu_at,
              u.essai_fin, u.abonne_jusqua, u.suspendu, COALESCE(u.profil, 'enseignant') AS profil, u.type_ecole,
              (SELECT COUNT(*) FROM commandes c WHERE c.user_id = u.id AND c.statut = 'payee' AND c.mode = 'live') AS achats,
              (SELECT COALESCE(SUM(montant_xof), 0) FROM commandes c WHERE c.user_id = u.id AND c.statut = 'payee' AND c.mode = 'live') AS total
       FROM users u ${sqlWhere} ORDER BY u.created_at DESC LIMIT ${limite + 1} OFFSET ${export_ ? 0 : page * limite}`
    ).bind(...vals).all();
    const lignes = results.slice(0, limite).map((u) => ({ ...u, statut: vueAcces(u, now).statut }));
    if (export_) {
      await journal(env, user, "utilisateurs:export", { nombre: lignes.length, filtre: statut || null, recherche: !!q });
      const PROFIL_CSV = { enseignant: "Enseignant", directeur: "Directeur", conseiller: "Conseiller", inspection: "Inspection" };
      const lisibles = lignes.map((u) => ({ ...u, profil: PROFIL_CSV[u.profil] || "Enseignant", inscrit: iso(u.cgu_at || u.created_at), essai: iso(u.essai_fin), abonne: iso(u.abonne_jusqua) }));
      return fichierCsv(csv(lisibles, [["nom", "Nom"], ["email", "Email"], ["whatsapp", "WhatsApp"], ["profil", "Profil"], ["statut", "Statut"],
        ["inscrit", "Inscrit le"], ["essai", "Fin d'essai"], ["abonne", "Accès jusqu'au"], ["achats", "Achats"], ["total", "Total payé (F)"]]),
        "ficheo-utilisateurs");
    }
    return json({ utilisateurs: lignes, suite: results.length > limite, page });
  }

  const mu = path.match(/^\/api\/admin\/utilisateurs\/([A-Za-z0-9:%_.-]{3,160})(?:\/(jours|fiches|suspension|classes|pays|vie))?$/);
  if (mu) {
    // L'identifiant arrive encodé dans l'adresse (« : » devient %3A)
    let idCible; try { idCible = decodeURIComponent(mu[1]); } catch { idCible = ""; }
    if (!/^[A-Za-z0-9:_.-]{3,120}$/.test(idCible)) return json({ error: "Utilisateur introuvable." }, 404);
    const cible = await db.prepare(`SELECT * FROM users WHERE id = ?`).bind(idCible).first();
    if (!cible) return json({ error: "Utilisateur introuvable." }, 404);

    if (!mu[2] && method === "GET") {
      const [commandes, droits, impressions, classes, journalCible, parrain, filleuls, debloquees] = await Promise.all([
        db.prepare(`SELECT id, offre_nom, montant_xof, type, fiches, statut, mode, moyen, cree_le, payee_le FROM commandes WHERE user_id = ? ORDER BY cree_le DESC LIMIT 50`).bind(cible.id).all(),
        db.prepare(`SELECT d.debut, d.fin, d.fiches, d.origine, d.motif, d.commande_id, d.cree_le, a.email AS admin_email FROM droits d
          LEFT JOIN users a ON a.id = d.admin_id WHERE d.user_id = ? ORDER BY d.cree_le DESC LIMIT 50`).bind(cible.id).all(),
        db.prepare(`SELECT type, pendant, COUNT(*) AS n FROM impressions WHERE user_id = ? GROUP BY type, pendant`).bind(cible.id).all(),
        db.prepare(`SELECT COUNT(*) AS n FROM classes WHERE user_id = ? AND deleted = 0`).bind(cible.id).first(),
        db.prepare(`SELECT admin_email, action, detail, cree_le FROM journal_admin WHERE detail LIKE ? ORDER BY id DESC LIMIT 20`)
          .bind(`%"user":"${cible.id.replace(/[%_"]/g, "")}"%`).all(),
        db.prepare(`SELECT p.parrain_id AS id, COALESCE(u.nom, u.name) AS nom, p.statut, p.jours FROM parrainages p LEFT JOIN users u ON u.id = p.parrain_id
          WHERE p.filleul_id = ?`).bind(cible.id).first(),
        db.prepare(`SELECT p.filleul_id AS id, COALESCE(u.nom, u.name) AS nom, p.statut, p.jours, p.inscrit_le, p.motif FROM parrainages p
          LEFT JOIN users u ON u.id = p.filleul_id WHERE p.parrain_id = ? ORDER BY p.inscrit_le DESC LIMIT 50`).bind(cible.id).all(),
        db.prepare(`SELECT fiche_id, type, debut, jusqua FROM fiches_debloquees WHERE user_id = ? ORDER BY debut DESC LIMIT 50`).bind(cible.id).all(),
      ]);
      let source = null; try { source = cible.source ? JSON.parse(cible.source) : null; } catch {}
      // École : celle qu'il dirige, ou celle qu'il a rejointe (ou demandée)
      const dirigee = await ecoleDuDirecteur(env, cible.id), adh = dirigee ? null : await adhesionDe(env, cible.id);
      const ecole = dirigee ? await vueEcoleAdmin(env, dirigee) : null;
      // Conseiller : son secteur (nom, code, écoles, reconnu ou non)
      const sec = cible.profil === "conseiller" ? await secteurDuConseiller(env, cible.id) : null;
      const secteur = sec ? { nom: sec.nom, code: sec.code, iepp: sec.iepp, drena: sec.drena, ...(await etatSecteur(env, sec)),
        rattachees: (await db.prepare(`SELECT COUNT(*) AS n FROM rattachements WHERE secteur_id = ? AND statut = 'accepte'`).bind(sec.id).first()).n } : null;
      const av = await avisDe(env, cible.id);
      return json({
        utilisateur: { id: cible.id, email: cible.email, nom: cible.nom || cible.name, nomGoogle: cible.name, whatsapp: cible.whatsapp,
          profil: PROFILS.includes(cible.profil) ? cible.profil : "enseignant", ecole, secteur,
          adhesion: adh ? { ecoleId: adh.ecole_id, ecole: adh.ecole_nom, directeur: adh.directeur_nom, statut: adh.statut, demandeLe: adh.demande_le, accepteLe: adh.accepte_le } : null,
          pays: (cible.pays && cible.pays !== "CI" ? cible.pays : "CI"), nomFiches: cible.nom_fiches || null, classesMax: Number.isInteger(cible.classes_max) && cible.classes_max > 0 ? cible.classes_max : 2,
          aVie: !!cible.acces_vie, role: cible.role, inscritLe: cible.cgu_at, creeLe: cible.created_at, vuLe: cible.last_login, suspendu: !!cible.suspendu, source },
        superadmin: estSuperAdmin(user), acces: vueAcces(cible, now), lecons: await vueLecons(env, cible, now), commandes: commandes.results, droits: droits.results,
        impressions: impressions.results, classes: classes.n, classesAnnee: await classesDeLAnnee(db, cible.id), journal: journalCible.results,
        parrainage: { code: cible.code_parrain || null, parrain, filleuls: filleuls.results }, fichesDebloquees: debloquees.results,
        avis: av ? { id: av.id, note: av.note, texte: av.texte, statut: av.statut, publication: !!av.publication, modifieLe: av.modifie_le }
          : { aucun: true, jamais: !!cible.avis_jamais, reporteLe: cible.avis_reporte_le || null },
      });
    }

    // Ajouter des jours d'accès (paiement reçu autrement, geste commercial, correction) : motif obligatoire
    if (mu[2] === "jours" && method === "POST") {
      const b = await lireCorps();
      const jours = entier(b.jours, 1, 3650), motif = texteCourt(b.motif, 3, 200);
      const erreurs = {};
      if (!jours) erreurs.jours = "Entre 1 et 3650 jours.";
      if (!motif) erreurs.motif = "Indiquez un motif (3 à 200 caractères).";
      if (Object.keys(erreurs).length) return json({ error: "Vérifiez les champs en rouge.", erreurs }, 400);
      const u = await db.prepare(`UPDATE users SET abonne_jusqua = MAX(COALESCE(abonne_jusqua, 0), ?1) + ?2 WHERE id = ?3 RETURNING abonne_jusqua`)
        .bind(now, jours * JOUR, cible.id).first();
      await db.prepare(`INSERT INTO droits (user_id, commande_id, debut, fin, origine, motif, admin_id, cree_le) VALUES (?, NULL, ?, ?, 'manuel', ?, ?, ?)`)
        .bind(cible.id, u.abonne_jusqua - jours * JOUR, u.abonne_jusqua, motif, user.id, now).run();
      await journal(env, user, "utilisateur:jours", { user: cible.id, email: cible.email, jours, motif, jusqua: iso(u.abonne_jusqua) });
      return json({ ok: true, abonneJusqua: u.abonne_jusqua });
    }

    // Accès à vie (super-administrateur seulement) : toutes les fonctionnalités, fiches de leçon et aide par l'IA comprises,
    // sans date de fin. Le nombre de classes ne change pas (2, sauf réglage « Classes » de l'admin). Retirable. Motif obligatoire, noté dans le journal. Les 5 propositions de l'IA par jour restent.
    if (mu[2] === "vie" && method === "POST") {
      if (!estSuperAdmin(user)) return json({ error: "Réservé au super-administrateur." }, 403);
      const b = await lireCorps();
      const actif = b.actif === true, motif = texteCourt(b.motif, 3, 200);
      if (!motif) return json({ error: "Vérifiez les champs en rouge.", erreurs: { motif: "Indiquez un motif (3 à 200 caractères)." } }, 400);
      if (actif) await db.prepare(`UPDATE users SET acces_vie = 1 WHERE id = ?`).bind(cible.id).run();
      else await db.prepare(`UPDATE users SET acces_vie = 0 WHERE id = ?`).bind(cible.id).run();
      await journal(env, user, actif ? "utilisateur:vie" : "utilisateur:vie-retire", { user: cible.id, email: cible.email, motif });
      return json({ ok: true, aVie: actif });
    }

    // Ajouter des fiches au carnet (paiement reçu autrement, geste commercial, correction) : motif obligatoire
    if (mu[2] === "fiches" && method === "POST") {
      const b = await lireCorps();
      const fiches = entier(b.fiches, 1, 100), motif = texteCourt(b.motif, 3, 200);
      const erreurs = {};
      if (!fiches) erreurs.fiches = "Entre 1 et 100 fiches.";
      if (!motif) erreurs.motif = "Indiquez un motif (3 à 200 caractères).";
      if (Object.keys(erreurs).length) return json({ error: "Vérifiez les champs en rouge.", erreurs }, 400);
      const u = await ajouterFiches(env, cible.id, fiches, now);
      await db.prepare(`INSERT INTO droits (user_id, commande_id, debut, fin, fiches, origine, motif, admin_id, cree_le) VALUES (?, NULL, ?, ?, ?, 'manuel', ?, ?, ?)`)
        .bind(cible.id, now, now, fiches, motif, user.id, now).run();
      await journal(env, user, "utilisateur:fiches", { user: cible.id, email: cible.email, fiches, motif, restantes: u.restantes, jusqua: iso(u.jusqua) });
      return json({ ok: true, fiches: u.restantes, fichesJusqua: u.jusqua });
    }

    // Classes : nombre maximum (au départ 2) et nom imprimé sur les fiches (fixé par la première classe) — motif obligatoire
    // Pays du compte (un des 9 pays de l'inscription) : pour une erreur à l'inscription.
    // Le numéro WhatsApp n'est pas modifié ; hors Côte d'Ivoire, l'application montre seulement les notes, moyennes et bulletins.
    if (mu[2] === "pays" && method === "POST") {
      const b = await lireCorps();
      const pays = ["CI", "BF", "BJ", "GA", "ML", "SN", "CM", "TG", "NE"].includes(b.pays) ? b.pays : null, motif = texteCourt(b.motif, 3, 200);
      const erreurs = {};
      if (!pays) erreurs.pays = "Choisissez un pays.";
      if (!motif) erreurs.motif = "Indiquez un motif (3 à 200 caractères).";
      if (Object.keys(erreurs).length) return json({ error: "Vérifiez les champs en rouge.", erreurs }, 400);
      await db.prepare(`UPDATE users SET pays = ? WHERE id = ?`).bind(pays, cible.id).run();
      await journal(env, user, "utilisateur:pays", { user: cible.id, email: cible.email, pays, avant: (cible.pays && cible.pays !== "CI" ? cible.pays : "CI"), motif });
      return json({ ok: true, pays });
    }
    if (mu[2] === "classes" && method === "POST") {
      const b = await lireCorps();
      const max = entier(b.max, 1, 20), motif = texteCourt(b.motif, 3, 200);
      const nom = String(b.nomFiches ?? "").replace(/[\u0000-\u001F\u007F]/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
      const erreurs = {};
      if (!max) erreurs.max = "Entre 1 et 20 classes.";
      if (nom.length < 2) erreurs.nomFiches = "Indiquez le nom de l'enseignant (2 caractères au moins).";
      if (!motif) erreurs.motif = "Indiquez un motif (3 à 200 caractères).";
      if (Object.keys(erreurs).length) return json({ error: "Vérifiez les champs en rouge.", erreurs }, 400);
      await db.prepare(`UPDATE users SET classes_max = ?, nom_fiches = ? WHERE id = ?`).bind(max, nom, cible.id).run();
      await journal(env, user, "utilisateur:classes", { user: cible.id, email: cible.email, max, nomFiches: nom, avant: { max: cible.classes_max || 2, nomFiches: cible.nom_fiches }, motif });
      return json({ ok: true, max, nomFiches: nom });
    }

    // Suspendre ou réactiver : le compte suspendu se connecte et exporte ses données, mais n'imprime plus et ne paie plus
    if (mu[2] === "suspension" && method === "POST") {
      const b = await lireCorps();
      if (typeof b.suspendu !== "boolean") return json({ error: "Choix invalide." }, 400);
      const motif = texteCourt(b.motif, 3, 200);
      if (!motif) return json({ error: "Indiquez un motif.", erreurs: { motif: "Indiquez un motif (3 à 200 caractères)." } }, 400);
      if (cible.id === user.id) return json({ error: "Vous ne pouvez pas suspendre votre propre compte." }, 400);
      if (cible.role === "superadmin") return json({ error: "Le compte super-administrateur ne peut pas être suspendu." }, 400);
      await db.prepare(`UPDATE users SET suspendu = ? WHERE id = ?`).bind(b.suspendu ? 1 : 0, cible.id).run();
      await journal(env, user, b.suspendu ? "utilisateur:suspendre" : "utilisateur:reactiver", { user: cible.id, email: cible.email, motif });
      return json({ ok: true, suspendu: b.suspendu });
    }
    return json({ error: "Introuvable." }, 404);
  }

  // ---------- Écoles (version 3) ----------
  if (path === "/api/admin/ecoles" && method === "GET") {
    const q = String(url.searchParams.get("q") || "").trim().slice(0, 80);
    const like = "%" + q.replace(/[\\%_]/g, (c) => "\\" + c) + "%";
    const { results } = await db.prepare(`SELECT e.* FROM ecoles e LEFT JOIN users d ON d.id = e.directeur_id
      WHERE ?1 = '' OR e.nom LIKE ?2 ESCAPE '\\' OR e.iepp LIKE ?2 ESCAPE '\\' OR e.code LIKE ?2 ESCAPE '\\' OR d.nom LIKE ?2 ESCAPE '\\' OR d.email LIKE ?2 ESCAPE '\\'
      ORDER BY e.cree_le DESC LIMIT 200`).bind(q, like).all();
    return json({ ecoles: await Promise.all(results.map((e) => vueEcoleAdmin(env, e))) });
  }
  // Vérifier ou retirer la vérification d'une école à la main (« auto » : revient à la règle des 2 enseignants)
  const mev = path.match(/^\/api\/admin\/ecoles\/(ec_[a-f0-9]{20})\/verification$/);
  if (mev && method === "POST") {
    const b = await lireCorps();
    if (!["oui", "non", "auto"].includes(b.etat)) return json({ error: "Choix invalide." }, 400);
    const motif = texteCourt(b.motif, 3, 200);
    if (!motif) return json({ error: "Indiquez un motif.", erreurs: { motif: "Indiquez un motif (3 à 200 caractères)." } }, 400);
    const e = await db.prepare(`UPDATE ecoles SET verif_admin = ?, verif_motif = ? WHERE id = ? RETURNING *`)
      .bind(b.etat === "auto" ? null : b.etat, motif, mev[1]).first();
    if (!e) return json({ error: "École introuvable." }, 404);
    await journal(env, user, "ecole:verification", { ecole: e.id, nom: e.nom, user: e.directeur_id, etat: b.etat, motif });
    return json({ ok: true, ecole: await vueEcoleAdmin(env, e) });
  }

  // ---------- Paiements (liste filtrable, export, remboursement) ----------
  if (path === "/api/admin/commandes" && method === "GET") {
    const statut = url.searchParams.get("statut"), mode = url.searchParams.get("mode");
    const q = String(url.searchParams.get("q") || "").trim().slice(0, 80);
    const export_ = url.searchParams.get("format") === "csv";
    const conds = [], vals = [];
    if (STATUTS_COMMANDE.includes(statut)) { conds.push("c.statut = ?"); vals.push(statut); }
    if (mode === "live" || mode === "sandbox") { conds.push("c.mode = ?"); vals.push(mode); }
    if (q) { conds.push(`(u.email LIKE ? ESCAPE '\\' OR u.nom LIKE ? ESCAPE '\\' OR c.id = ?)`);
      const motif = "%" + q.replace(/[\\%_]/g, (c) => "\\" + c) + "%"; vals.push(motif, motif, q); }
    const { results } = await db.prepare(
      `SELECT c.id, c.user_id, c.offre_nom, c.montant_xof, c.statut, c.mode, c.moyen, c.cree_le, c.payee_le, c.dernier_etat, c.motif_echec,
              c.montant_paye, c.net, c.saspay_transaction_id, u.email, COALESCE(u.nom, u.name) AS nom, u.whatsapp,
              (SELECT COUNT(*) FROM commandes p WHERE p.user_id = c.user_id AND p.statut = 'payee' AND p.cree_le > c.cree_le) AS payee_apres
       FROM commandes c LEFT JOIN users u ON u.id = c.user_id ${conds.length ? "WHERE " + conds.join(" AND ") : ""}
       ORDER BY c.cree_le DESC LIMIT ${export_ ? 5000 : 100}`).bind(...vals).all();
    if (export_) {
      await journal(env, user, "commandes:export", { nombre: results.length, statut: statut || null, mode: mode || null });
      return fichierCsv(csv(results.map((c) => ({ ...c, cree: iso(c.cree_le), payee: iso(c.payee_le), mode: c.mode === "live" ? "réel" : "test" })),
        [["id", "Commande"], ["cree", "Créée le"], ["payee", "Payée le"], ["nom", "Enseignant"], ["email", "Email"], ["offre_nom", "Formule"],
         ["montant_xof", "Prix (F)"], ["montant_paye", "Payé par le client"], ["net", "Reçu (net)"], ["moyen", "Moyen"], ["statut", "Statut"],
         ["mode", "Mode"], ["saspay_transaction_id", "Transaction SasPay"]]), "ficheo-paiements");
    }
    return json({ commandes: results });
  }

  const mr = path.match(/^\/api\/admin\/commandes\/(cmd_[a-f0-9]{20})\/rembourser$/);
  if (mr && method === "POST") {
    const b = await lireCorps();
    const motif = texteCourt(b.motif, 3, 200);
    if (!motif) return json({ error: "Indiquez un motif.", erreurs: { motif: "Indiquez un motif (3 à 200 caractères)." } }, 400);
    const c = await db.prepare(`SELECT * FROM commandes WHERE id = ?`).bind(mr[1]).first();
    if (!c) return json({ error: "Commande introuvable." }, 404);
    if (c.statut !== "payee") return json({ error: "Seule une commande payée peut être marquée remboursée." }, 409);
    // Une seule fois : la mise à jour ne passe que si la commande est encore « payée »
    const maj = await db.prepare(`UPDATE commandes SET statut = 'remboursee', dernier_etat = ? WHERE id = ? AND statut = 'payee'`)
      .bind(("rembourse:" + motif).slice(0, 80), c.id).run();
    if (!maj.meta || maj.meta.changes !== 1) return json({ error: "Commande déjà traitée." }, 409);
    // L'accès lié à ce paiement est retiré : la durée achetée est ôtée de la date de fin
    const d = await db.prepare(`SELECT * FROM droits WHERE commande_id = ?`).bind(c.id).first();
    let jusqua = null, fichesRetirees = null;
    if (c.type === "carnet" && d && d.fiches > 0) {
      // Carnet : on retire les fiches achetées encore dans le carnet (celles déjà utilisées ne peuvent pas être reprises)
      const avant = await db.prepare(`SELECT fiches_restantes FROM users WHERE id = ?`).bind(c.user_id).first();
      await db.batch([
        db.prepare(`UPDATE users SET fiches_restantes = MAX(0, COALESCE(fiches_restantes, 0) - ?1) WHERE id = ?2`).bind(d.fiches, c.user_id),
        db.prepare(`UPDATE droits SET fiches = 0, motif = ? WHERE id = ?`).bind(("Remboursé : " + motif).slice(0, 200), d.id),
      ]);
      fichesRetirees = Math.min(d.fiches, (avant && avant.fiches_restantes) || 0);
    } else if (c.type === "lecon_unite" && d && d.fiches > 0) {
      // Fiches de leçon à l'unité : même règle que le carnet, sur la réserve des fiches de leçon
      const avant = await db.prepare(`SELECT lecons_credits FROM users WHERE id = ?`).bind(c.user_id).first();
      await db.batch([
        db.prepare(`UPDATE users SET lecons_credits = MAX(0, COALESCE(lecons_credits, 0) - ?1) WHERE id = ?2`).bind(d.fiches, c.user_id),
        db.prepare(`UPDATE droits SET fiches = 0, motif = ? WHERE id = ?`).bind(("Remboursé : " + motif).slice(0, 200), d.id),
      ]);
      fichesRetirees = Math.min(d.fiches, (avant && avant.lecons_credits) || 0);
    } else if (c.type === "lecons" && d) {
      // Fiches de leçon + IA : la durée achetée est ôtée de la fin de cette formule (pas de l'année scolaire)
      if (d.fin > d.debut) await db.batch([
        db.prepare(`UPDATE droits SET fin = debut, motif = ? WHERE id = ?`).bind(("Remboursé : " + motif).slice(0, 200), d.id),
        db.prepare(`UPDATE users SET lecons_jusqua = CASE WHEN lecons_jusqua IS NULL THEN NULL ELSE lecons_jusqua - ?1 END WHERE id = ?2`).bind(d.fin - d.debut, c.user_id),
      ]);
    } else if (c.type === "fiches_pretes" && d) {
      // Fiches toutes prêtes au trimestre : la durée achetée est ôtée de la fin de cette formule (pas de l'année scolaire)
      if (d.fin > d.debut) await db.batch([
        db.prepare(`UPDATE droits SET fin = debut, motif = ? WHERE id = ?`).bind(("Remboursé : " + motif).slice(0, 200), d.id),
        db.prepare(`UPDATE users SET pretes_jusqua = CASE WHEN pretes_jusqua IS NULL THEN NULL ELSE pretes_jusqua - ?1 END WHERE id = ?2`).bind(d.fin - d.debut, c.user_id),
      ]);
    } else if ((c.type === "ecole" || c.type === "espace_directeur") && d) {
      // Formule école / espace directeur : l'espace perd la durée achetée, chaque enseignant couvert aussi
      const raison = ("Remboursé : " + motif).slice(0, 200);
      const ops = [db.prepare(`UPDATE droits SET fin = debut, motif = ? WHERE id = ?`).bind(raison, d.id)];
      if (d.fin > d.debut && c.ecole_id) ops.push(db.prepare(`UPDATE ecoles SET espace_jusqua = CASE WHEN espace_jusqua IS NULL THEN NULL ELSE espace_jusqua - ?1 END WHERE id = ?2`)
        .bind(d.fin - d.debut, c.ecole_id));
      const liees = (await db.prepare(`SELECT * FROM droits WHERE commande_liee = ? AND fin > debut`).bind(c.id).all()).results;
      for (const l of liees) {
        ops.push(db.prepare(`UPDATE users SET abonne_jusqua = CASE WHEN abonne_jusqua IS NULL THEN NULL ELSE abonne_jusqua - ?1 END WHERE id = ?2`).bind(l.fin - l.debut, l.user_id));
        ops.push(db.prepare(`UPDATE droits SET fin = debut, motif = ? WHERE id = ?`).bind(raison, l.id));
      }
      await db.batch(ops);
      fichesRetirees = null;
    } else if (d && d.fin > d.debut) {
      const duree = d.fin - d.debut;
      await db.prepare(`UPDATE droits SET fin = debut, motif = ? WHERE id = ?`).bind(("Remboursé : " + motif).slice(0, 200), d.id).run();
      const u = await db.prepare(`UPDATE users SET abonne_jusqua = CASE WHEN abonne_jusqua IS NULL THEN NULL ELSE abonne_jusqua - ?1 END
        WHERE id = ?2 RETURNING abonne_jusqua`).bind(duree, c.user_id).first();
      jusqua = u ? u.abonne_jusqua : null;
    }
    // Si ce paiement avait valu des jours gratuits à un parrain, ils lui sont retirés
    const annule = await annulerRecompense(env, c.id, motif);
    await journal(env, user, "commande:rembourser", { id: c.id, user: c.user_id, montant: c.montant_xof, motif, jusqua: iso(jusqua),
      ...(fichesRetirees != null ? { fiches_retirees: fichesRetirees } : {}),
      ...(annule ? { parrainage_annule: annule.parrain, jours_retires: annule.jours } : {}) });
    return json({ ok: true, abonneJusqua: jusqua, fichesRetirees });
  }

  // ---------- Offres et prix ----------
  if (path === "/api/admin/offres" && method === "GET") {
    const { results } = await db.prepare(`SELECT o.*, (SELECT COUNT(*) FROM commandes c WHERE c.offre_id = o.id AND c.statut = 'payee' AND c.mode = 'live') AS ventes
      FROM offres o ORDER BY ordre`).all();
    return json({ offres: results, superadmin: estSuperAdmin(user) });
  }
  const mo = path.match(/^\/api\/admin\/offres\/([a-z0-9_-]{1,30})$/);
  if (mo && method === "POST") {
    if (!estSuperAdmin(user)) return reserveSuperAdmin();
    const o = await db.prepare(`SELECT * FROM offres WHERE id = ?`).bind(mo[1]).first();
    if (!o) return json({ error: "Offre introuvable." }, 404);
    const b = await lireCorps();
    // Le type d'une offre ne change pas : la durée ne compte que pour « duree », le nombre de fiches que pour « carnet »
    const type = o.type || "duree";
    const v = { nom: texteCourt(b.nom, 2, 40), prix_xof: entier(b.prix_xof, 100, 1_000_000),
      duree_jours: type === "duree" ? entier(b.duree_jours, 1, 3650) : o.duree_jours, fiches: type === "carnet" || type === "lecon_unite" ? entier(b.fiches, 1, 100) : o.fiches || 0,
      ordre: entier(b.ordre, 0, 99), active: typeof b.active === "boolean" ? b.active : null, mise_en_avant: typeof b.mise_en_avant === "boolean" ? b.mise_en_avant : null };
    const erreurs = {};
    if (!v.nom) erreurs.nom = "Nom de 2 à 40 caractères.";
    if (v.prix_xof == null) erreurs.prix_xof = "Prix entier entre 100 et 1 000 000 F.";
    if (v.duree_jours == null) erreurs.duree_jours = "Durée entre 1 et 3650 jours.";
    if (v.fiches == null) erreurs.fiches = "Entre 1 et 100 fiches.";
    if (v.ordre == null) erreurs.ordre = "Ordre entre 0 et 99.";
    if (v.active == null || v.mise_en_avant == null) erreurs.active = "Choix invalide.";
    if (Object.keys(erreurs).length) return json({ error: "Vérifiez les champs en rouge.", erreurs }, 400);
    if (!v.active) {
      // Il faut toujours au moins une offre pour les enseignants (les offres des directeurs et celles des fiches de leçon peuvent toutes être coupées)
      const autres = ["ecole", "espace_directeur", "espace_conseiller", "iepp", "lecons", "lecon_unite", "fiches_pretes", "parent"].includes(type) ? { n: 1 }
        : await db.prepare(`SELECT COUNT(*) AS n FROM offres WHERE active = 1 AND id != ? AND type NOT IN ('ecole', 'espace_directeur', 'espace_conseiller', 'iepp', 'lecons', 'lecon_unite', 'fiches_pretes', 'parent')`).bind(o.id).first();
      if (!autres.n) return json({ error: "Gardez au moins une offre active.", erreurs: { active: "Au moins une offre doit rester active." } }, 400);
    }
    await db.prepare(`UPDATE offres SET nom = ?, prix_xof = ?, duree_jours = ?, fiches = ?, ordre = ?, active = ?, mise_en_avant = ? WHERE id = ?`)
      .bind(v.nom, v.prix_xof, v.duree_jours, v.fiches, v.ordre, v.active ? 1 : 0, v.mise_en_avant ? 1 : 0, o.id).run();
    const avant = {}, apres = {};
    for (const k of ["nom", "prix_xof", "duree_jours", "fiches", "ordre", "active", "mise_en_avant"]) {
      const a = typeof v[k] === "boolean" ? (o[k] ? true : false) : o[k];
      if (a !== v[k]) { avant[k] = a; apres[k] = v[k]; }
    }
    await journal(env, user, "offre:modifier", { offre: o.id, avant, apres });
    return json({ ok: true });
  }

  // ---------- Parrainage : réglages, chiffres, meilleurs parrains, derniers filleuls ----------
  if (path === "/api/admin/parrainage" && method === "GET") {
    const [config, totaux, parrains, derniers] = await Promise.all([
      configParrainage(env),
      db.prepare(`SELECT COUNT(*) AS inscrits, SUM(CASE WHEN statut = 'recompense' THEN 1 ELSE 0 END) AS abonnes,
        COALESCE(SUM(CASE WHEN statut = 'recompense' THEN jours ELSE 0 END), 0) AS jours, COUNT(DISTINCT parrain_id) AS parrains FROM parrainages`).first(),
      db.prepare(`SELECT p.parrain_id AS id, COALESCE(u.nom, u.name) AS nom, u.whatsapp, COUNT(*) AS inscrits,
          SUM(CASE WHEN p.statut = 'recompense' THEN 1 ELSE 0 END) AS abonnes, COALESCE(SUM(CASE WHEN p.statut = 'recompense' THEN p.jours ELSE 0 END), 0) AS jours
        FROM parrainages p LEFT JOIN users u ON u.id = p.parrain_id GROUP BY p.parrain_id ORDER BY abonnes DESC, inscrits DESC LIMIT 30`).all(),
      db.prepare(`SELECT p.filleul_id, COALESCE(f.nom, f.name) AS filleul, p.parrain_id, COALESCE(u.nom, u.name) AS parrain, p.statut, p.jours, p.inscrit_le, p.recompense_le, p.motif
        FROM parrainages p LEFT JOIN users f ON f.id = p.filleul_id LEFT JOIN users u ON u.id = p.parrain_id ORDER BY p.inscrit_le DESC LIMIT 50`).all(),
    ]);
    return json({ config, totaux: { inscrits: totaux.inscrits || 0, abonnes: totaux.abonnes || 0, jours: totaux.jours || 0, parrains: totaux.parrains || 0 },
      parrains: parrains.results, derniers: derniers.results, superadmin: estSuperAdmin(user) });
  }
  if (path === "/api/admin/parrainage" && method === "POST") {
    if (!estSuperAdmin(user)) return reserveSuperAdmin();
    const b = await lireCorps();
    const erreurs = {}, cfg = {};
    if (typeof b.actif !== "boolean") erreurs.actif = "Choix invalide."; else cfg.actif = b.actif;
    for (const [k, [min, max]] of Object.entries(BORNES_PARRAINAGE)) {
      const v = entier(b[k], min, max);
      if (v == null) erreurs[k] = `Nombre entier entre ${min} et ${max}.`; else cfg[k] = v;
    }
    if (Object.keys(erreurs).length) return json({ error: "Vérifiez les champs en rouge.", erreurs }, 400);
    const avant = await configParrainage(env);
    await ecrireParrainage(env, cfg, user.id);
    await journal(env, user, "parrainage:reglages", { avant, apres: cfg });
    return json({ ok: true });
  }

  // ---------- Réglages généraux (non secrets) ----------
  if (path === "/api/admin/reglages" && method === "GET") {
    const { results } = await db.prepare(`SELECT cle, valeur FROM reglages WHERE cle IN ('general.whatsapp', 'general.email', 'general.communaute', 'general.chaine', 'general.facebook', 'general.tiktok')`).all();
    const r = Object.fromEntries(results.map((x) => [x.cle, x.valeur]));
    return json({ whatsapp: r["general.whatsapp"] || null, communaute: r["general.communaute"] || null, chaine: r["general.chaine"] || null,
      facebook: r["general.facebook"] || null, tiktok: r["general.tiktok"] || null, email: r["general.email"] || env.CONTACT_EMAIL || null,
      emailDepuisCloudflare: !r["general.email"] && !!env.CONTACT_EMAIL, superadmin: estSuperAdmin(user) });
  }
  if (path === "/api/admin/reglages" && method === "POST") {
    if (!estSuperAdmin(user)) return reserveSuperAdmin();
    const b = await lireCorps();
    const erreurs = {}, ecrits = [];
    if (b.whatsapp != null && b.whatsapp !== "") {
      const w = normaliserWhatsapp(b.whatsapp);
      if (!w) erreurs.whatsapp = "Numéro ivoirien de 10 chiffres (ex. 05 65 10 71 55)."; else ecrits.push(["general.whatsapp", w]);
    }
    if (b.email != null && b.email !== "") {
      const e = String(b.email).trim().toLowerCase();
      if (e.length > 120 || !/^[^\s@<>"']+@[^\s@<>"']+\.[a-z]{2,}$/.test(e)) erreurs.email = "Adresse email invalide."; else ecrits.push(["general.email", e]);
    }
    // Liens WhatsApp : chaîne ouverte à tous (general.chaine) et groupe des abonnés (general.communaute) ; vide = pas de lien
    // On accepte le lien tel que WhatsApp le donne (avec « ?mode=… » à la fin, ou dans le message d'invitation entier)
    // et on garde seulement le lien propre : https://chat.whatsapp.com/CODE ou https://whatsapp.com/channel/CODE
    const lienWhatsapp = (texte) => {
      const m = String(texte).match(/https:\/\/(chat\.whatsapp\.com\/(?:invite\/)?([A-Za-z0-9]{10,40})|(?:www\.)?whatsapp\.com\/channel\/([A-Za-z0-9]{10,40}))(?=$|[\/?#\s.,;!)])/);
      return !m ? null : m[2] ? "https://chat.whatsapp.com/" + m[2] : "https://whatsapp.com/channel/" + m[3];
    };
    const effaces = [];
    for (const [champ, cle] of [["communaute", "general.communaute"], ["chaine", "general.chaine"]]) {
      if (b[champ] === "") effaces.push(cle);
      else if (b[champ] != null) {
        const c = String(b[champ]).length > 1000 ? null : lienWhatsapp(b[champ]);
        if (!c) erreurs[champ] = champ === "chaine" ? "Lien introuvable. Dans WhatsApp : ouvrez la chaîne, touchez son nom, puis Partager → Copier le lien."
          : "Lien introuvable. Dans WhatsApp : ouvrez le groupe, touchez son nom, puis Inviter via un lien → Copier le lien.";
        else ecrits.push([cle, c]);
      }
    }
    // Réseaux sociaux : page Facebook et compte TikTok de Fichéo (boutons de l'accueil). Lien propre seulement, sur les domaines officiels.
    for (const [champ, cle, lire, aide] of [["facebook", "general.facebook", lienFacebook, "Lien introuvable. Ouvrez la page Facebook de Fichéo, touchez « … » puis « Copier le lien »."],
      ["tiktok", "general.tiktok", lienTiktok, "Lien introuvable. Dans TikTok : ouvrez le profil Fichéo, touchez la flèche « Partager » puis « Copier le lien »."]]) {
      if (b[champ] === "") effaces.push(cle);
      else if (b[champ] != null) {
        const c = String(b[champ]).length > 1000 ? null : lire(b[champ]);
        if (!c) erreurs[champ] = aide; else ecrits.push([cle, c]);
      }
    }
    if (Object.keys(erreurs).length) return json({ error: "Vérifiez les champs en rouge.", erreurs }, 400);
    for (const cle of effaces) await db.prepare(`DELETE FROM reglages WHERE cle = ?`).bind(cle).run();
    for (const [cle, valeur] of ecrits) await db.prepare(`INSERT INTO reglages (cle, valeur, maj_le, maj_par) VALUES (?, ?, ?, ?)
      ON CONFLICT(cle) DO UPDATE SET valeur = excluded.valeur, maj_le = excluded.maj_le, maj_par = excluded.maj_par`).bind(cle, valeur, now, user.id).run();
    await journal(env, user, "reglages:general", { ...Object.fromEntries(ecrits.map(([k, v]) => [k, v])), ...Object.fromEntries(effaces.map((k) => [k, "(retiré)"])) });
    return json({ ok: true });
  }

  // ---------- Sauvegarde complète (super-admin) ----------
  // Fichier SQL rejouable avec `wrangler d1 execute ficheo-db --remote --file=…` (structure + données).
  // Exclus : sessions et compteurs de tentatives (inutiles), clés SasPay chiffrées (jamais envoyées au navigateur).
  if (path === "/api/admin/sauvegarde" && method === "GET") {
    if (!estSuperAdmin(user)) return reserveSuperAdmin();
    const EXCLUES = ["sessions", "rate"];
    const { results: objets } = await db.prepare(`SELECT type, name, sql FROM sqlite_master
      WHERE type IN ('table', 'index') AND sql IS NOT NULL AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%' ORDER BY type DESC, name`).all();
    const valeur = (v) => v == null ? "NULL" : typeof v === "number" ? String(v) : `'${String(v).replace(/'/g, "''")}'`;
    const lignes = [`-- Sauvegarde Fichéo du ${new Date(now).toISOString()} (contient des données personnelles : à garder en lieu sûr)`,
      "-- Restauration : npx wrangler d1 execute ficheo-db --remote --file=CE_FICHIER.sql", ""];
    const comptes = {};
    for (const o of objets) {
      if (EXCLUES.includes(o.name) || (o.type === "index" && EXCLUES.some((t) => o.sql.includes(` ${t} `) || o.sql.includes(` ${t}(`)))) continue;
      lignes.push(o.sql.replace(/^CREATE (UNIQUE )?(TABLE|INDEX) (IF NOT EXISTS )?/i, (_, u, t) => `CREATE ${u || ""}${t} IF NOT EXISTS `) + ";");
    }
    for (const o of objets.filter((x) => x.type === "table" && !EXCLUES.includes(x.name))) {
      const filtre = o.name === "reglages" ? " WHERE cle NOT LIKE 'saspay.%'" : "";
      comptes[o.name] = 0;
      for (let depart = 0; ; depart += 500) {
        const { results } = await db.prepare(`SELECT * FROM "${o.name}"${filtre} ORDER BY rowid LIMIT 500 OFFSET ?`).bind(depart).all();
        for (const r of results) {
          const cols = Object.keys(r);
          lignes.push(`INSERT OR REPLACE INTO "${o.name}" (${cols.map((c) => `"${c}"`).join(", ")}) VALUES (${cols.map((c) => valeur(r[c])).join(", ")});`);
        }
        comptes[o.name] += results.length;
        if (results.length < 500) break;
      }
    }
    await journal(env, user, "base:sauvegarde", comptes);
    return new Response(lignes.join("\n") + "\n", { headers: { "content-type": "application/sql; charset=utf-8", "cache-control": "no-store",
      "content-disposition": `attachment; filename="ficheo-sauvegarde-${new Date(now).toISOString().slice(0, 10)}.sql"` } });
  }

  // ---------- Journaux ----------
  if (path === "/api/admin/journaux" && method === "GET") {
    const [actions, webhooks, erreurs] = await Promise.all([
      db.prepare(`SELECT admin_email, action, detail, cree_le FROM journal_admin ORDER BY id DESC LIMIT 100`).all(),
      db.prepare(`SELECT mode, evenement, transaction_id, signature_ok, resultat, recu_le FROM webhooks_recus ORDER BY id DESC LIMIT 100`).all(),
      db.prepare(`SELECT lieu, message, cree_le FROM erreurs ORDER BY id DESC LIMIT 100`).all(),
    ]);
    return json({ actions: actions.results, webhooks: webhooks.results, erreurs: erreurs.results });
  }

  return null; // route inconnue ici : worker.js répond 404
}

// Une école vue par l'admin : directeur, code, membres, vérification
async function vueEcoleAdmin(env, e) {
  const [rs, d, n] = await Promise.all([
    rattachementDe(env, e.id),
    env.DB.prepare(`SELECT id, email, COALESCE(nom, name) AS nom, whatsapp FROM users WHERE id = ?`).bind(e.directeur_id).first(),
    env.DB.prepare(`SELECT SUM(statut = 'accepte') AS enseignants, SUM(statut = 'en_attente') AS demandes FROM membres WHERE ecole_id = ?`).bind(e.id).first(),
  ]);
  return { id: e.id, nom: e.nom, drena: e.drena, iepp: e.iepp, secteur: e.secteur, code: e.code, creeLe: e.cree_le,
    directeur: d ? { id: d.id, email: d.email, nom: d.nom, whatsapp: d.whatsapp } : null,
    enseignants: n.enseignants || 0, demandes: n.demandes || 0, verification: await etatVerification(env, e), motif: e.verif_motif || null,
    espaceJusqua: e.espace_jusqua || null,
    secteurConseiller: rs ? { nom: rs.secteur_nom, conseiller: rs.conseiller_nom || "", statut: rs.statut } : null };
}

// Liens des réseaux sociaux collés par l'administrateur (seul ou dans un texte). On ne garde qu'un lien propre en https,
// sur les domaines officiels ; tout le reste (autre site, « javascript: », sous-domaine trompeur) est refusé.
function premierLien(texte) {
  for (const m of String(texte).matchAll(/https?:\/\/[^\s<>"']+/g)) {
    try { return new URL(m[0].replace(/[.,;!)]+$/, "")); } catch {}
  }
  return null;
}
export function lienFacebook(texte) {
  const u = premierLien(texte);
  if (!u || !["facebook.com", "www.facebook.com", "m.facebook.com", "web.facebook.com", "fb.com", "www.fb.com", "fb.me"].includes(u.hostname.toLowerCase())) return null;
  const chemin = u.pathname.replace(/\/+$/, "");
  if (!/^(\/[A-Za-z0-9._-]{1,100}){1,4}$/.test(chemin)) return null;
  if (u.hostname === "fb.me") return "https://fb.me" + chemin;
  const id = /^\/profile\.php$/.test(chemin) ? u.searchParams.get("id") : null;
  if (/^\/profile\.php$/.test(chemin) && !/^\d{5,25}$/.test(id || "")) return null;
  return "https://www.facebook.com" + chemin + (id ? "?id=" + id : "");
}
export function lienTiktok(texte) {
  const u = premierLien(texte);
  if (!u) return null;
  const h = u.hostname.toLowerCase(), chemin = u.pathname.replace(/\/+$/, "");
  if (["tiktok.com", "www.tiktok.com", "m.tiktok.com"].includes(h)) {
    const m = chemin.match(/^\/(@[A-Za-z0-9._]{2,30})(?:\/video\/\d{5,25})?$/); // un lien de vidéo mène au profil
    return m ? "https://www.tiktok.com/" + m[1] : null;
  }
  if (["vm.tiktok.com", "vt.tiktok.com"].includes(h)) return /^\/[A-Za-z0-9]{5,20}$/.test(chemin) ? `https://${h}${chemin}/` : null;
  return null;
}

