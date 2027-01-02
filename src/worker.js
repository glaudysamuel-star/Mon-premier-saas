// Fichéo — API (Cloudflare Worker + D1)
// Les fichiers statiques (public/) sont servis directement par Cloudflare ;
// ce Worker ne reçoit que les requêtes /api/*.

import { masterKeyPresente, lireReglages, lireSecret, ecrireReglage, masquer } from "./secrets.js";
import { signatureValide } from "./saspay.js";
import { routesAdmin } from "./admin.js";
import { messageAuto, configWhatsapp, envoyerModele, versInternational, relancesEssai } from "./whatsapp.js";
import { lireConfig as configParrainage, enregistrerFilleul, parrainDuCode, vueParrainage, opsSuppression as suppressionParrainage, MOTIF_CODE } from "./parrainage.js";
import { ESSAI_JOURS, TYPES_FICHE, MOTIF_FICHE, OFFRES_ENSEIGNANT, finTrimestre, UNITES_LECON, UNITES_LECTURE, fichesValables, fichesDebloquees, debloquerFiche, finAnneeScolaire } from "./carnet.js";
import { A_VIE, aVie, basculeLecons, vueLecons, droitLecon, droitLeconFiche, droitIA, estFicheEssai, prendreEssaiLecon } from "./lecons.js";
import { routesSecteur, vueMonSecteur, conseillerReconnu } from "./secteurs.js";
import { routesIepp, droitConseiller, droitInspection, opsSuppressionIepp, ieppDuCompte } from "./iepp.js";
import { anneePassee, classesDeLAnnee } from "./synthese.js";
import { visitesPourExport, opsSuppressionVisites } from "./visites.js";
import { routesAvis, routesAvisPublics, proposerAvis, opsSuppressionAvis, avisPourExport } from "./avis.js";
import { PROFILS, TYPES_ECOLE, routesEcole, vueMonEcole, changementProfil, opsSuppressionEcole, ecoleDuDirecteur, adhesionDe } from "./ecoles.js";
import { PROMO, prixEffectif, promoActive } from "./promo.js";
import { tableExamens } from "./examens.js";
import { schemaBanque, routesBanque } from "./banque.js";
import { routesLecture, estPaysLecture, PAYS_LECTURE as PAYS_LECTURE_SN } from "./lecture-sn.js";
import { IA_PAR_JOUR, IA_ESSAI, IA_MODELE, nomGeneration, lireDemande, genererLecon, ErreurIA, LISTE_PAR_JOUR, lireImage, lireListePhoto } from "./ia.js";
import { schemaPhotos, routePhotos, opsSuppressionPhotos, opSuppressionPhotosClasse, nettoyerPhotos, photosPourExport } from "./photos.js";
import { routeWebhookWhatsapp, configBot, BOT_IA_PAR_JOUR, numerosWaExclus, empreinteWa } from "./wa-bot.js";
import { SUPPORT_PAR_JOUR, lireConversation, repondreSupport } from "./support.js";
import { schemaParents, routesParents } from "./parents.js";
import { schemaFacebook, routesFacebook } from "./facebook.js";
import { schemaDemos, routesDemos } from "./demos.js";
import { schemaInstallation, routeAppareil, routesInstallation } from "./installation.js";
import { schemaAmbassadeurs, routesAmbassadeurs, estAmbassadeur } from "./ambassadeurs.js";
import { MODES, configPaiement, creerCommande, verifierCommande, traiterWebhook, verifierEnAttente, factureSasPay, testerConnexion, urlApp, DUREE_SESSION } from "./paiement.js";

const SESSION_DAYS = 60;
const ESSAI_MS = ESSAI_JOURS * 86400_000; // essai gratuit : 14 jours à partir de la fin de l'inscription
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
    ...schemaPhotos(db),
    ...schemaParents(db),
    ...schemaFacebook(db),
    ...schemaDemos(db),
    ...schemaInstallation(db),
    ...schemaAmbassadeurs(db),
    db.prepare(`CREATE TABLE IF NOT EXISTS rate (k TEXT PRIMARY KEY, n INTEGER NOT NULL, reset_at INTEGER NOT NULL)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS impressions (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id TEXT NOT NULL, type TEXT NOT NULL, pendant TEXT NOT NULL, cree_le INTEGER NOT NULL)`),
    db.prepare(`CREATE INDEX IF NOT EXISTS impressions_user ON impressions(user_id, cree_le)`),
    // Paiement (utilisé à partir de l'étape 5.6) — montants en francs CFA entiers, jamais de nombres à virgule
    db.prepare(`CREATE TABLE IF NOT EXISTS offres (id TEXT PRIMARY KEY, nom TEXT NOT NULL, prix_xof INTEGER NOT NULL,
      duree_jours INTEGER NOT NULL, active INTEGER NOT NULL DEFAULT 1, mise_en_avant INTEGER NOT NULL DEFAULT 0, ordre INTEGER NOT NULL DEFAULT 0)`),
    // Anciennes offres (version 1) : gardées désactivées, car l'historique des paiements en dépend
    db.prepare(`INSERT OR IGNORE INTO offres (id, nom, prix_xof, duree_jours, active, mise_en_avant, ordre) VALUES
      ('mois', '1 mois', 1000, 30, 0, 0, 8), ('an', '1 an', 10000, 365, 0, 0, 9)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS commandes (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, offre_id TEXT NOT NULL,
      offre_nom TEXT NOT NULL, montant_xof INTEGER NOT NULL, duree_jours INTEGER NOT NULL, statut TEXT NOT NULL, mode TEXT NOT NULL,
      saspay_session_id TEXT, saspay_transaction_id TEXT, moyen TEXT, cree_le INTEGER NOT NULL, payee_le INTEGER,
      verifiee_le INTEGER, tentatives_verif INTEGER NOT NULL DEFAULT 0)`),
    db.prepare(`CREATE INDEX IF NOT EXISTS commandes_user ON commandes(user_id, cree_le)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS droits (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id TEXT NOT NULL,
      commande_id TEXT UNIQUE, debut INTEGER NOT NULL, fin INTEGER NOT NULL, origine TEXT NOT NULL, motif TEXT, admin_id TEXT, cree_le INTEGER NOT NULL)`),
    // Droits d'un compte : lus à chaque ouverture de l'application et, toutes les 10 minutes, pour chaque compte par les relances.
    // Sans cet index, chaque lecture parcourait toute la table (limite quotidienne de lectures D1 dépassée le 01/01/2027).
    db.prepare(`CREATE INDEX IF NOT EXISTS droits_user ON droits(user_id, fin)`),
    // Empreinte (non réversible) des comptes supprimés qui ont déjà eu leur essai : pas de second essai gratuit
    db.prepare(`CREATE TABLE IF NOT EXISTS essais_utilises (empreinte TEXT PRIMARY KEY, cree_le INTEGER NOT NULL)`),
    db.prepare(`CREATE INDEX IF NOT EXISTS commandes_tx ON commandes(saspay_transaction_id)`),
    db.prepare(`CREATE INDEX IF NOT EXISTS commandes_statut ON commandes(statut, cree_le)`),
    // Réglages de l'admin (les secrets y sont chiffrés avec MASTER_KEY)
    db.prepare(`CREATE TABLE IF NOT EXISTS reglages (cle TEXT PRIMARY KEY, valeur TEXT, maj_le INTEGER, maj_par TEXT)`),
    // Journal des actions admin (jamais de secret dedans)
    db.prepare(`CREATE TABLE IF NOT EXISTS journal_admin (id INTEGER PRIMARY KEY AUTOINCREMENT, admin_id TEXT, admin_email TEXT,
      action TEXT NOT NULL, detail TEXT, cree_le INTEGER NOT NULL)`),
    // Webhooks SasPay reçus (pour le suivi dans l'admin ; purgés après 90 jours)
    db.prepare(`CREATE TABLE IF NOT EXISTS webhooks_recus (id INTEGER PRIMARY KEY AUTOINCREMENT, mode TEXT NOT NULL, evenement TEXT,
      transaction_id TEXT, signature_ok INTEGER NOT NULL, resultat TEXT, recu_le INTEGER NOT NULL)`),
    // Erreurs du serveur (message court, jamais de secret ; purgées après 90 jours)
    db.prepare(`CREATE TABLE IF NOT EXISTS erreurs (id INTEGER PRIMARY KEY AUTOINCREMENT, lieu TEXT, message TEXT, cree_le INTEGER NOT NULL)`),
    db.prepare(`CREATE INDEX IF NOT EXISTS users_cree ON users(created_at)`),
    // Parrainage : un filleul n'a qu'un parrain ; statut inscrit → recompense | attente (parrain qui n'a pas encore payé) | plafond | annule
    db.prepare(`CREATE TABLE IF NOT EXISTS parrainages (filleul_id TEXT PRIMARY KEY, parrain_id TEXT NOT NULL, inscrit_le INTEGER NOT NULL,
      statut TEXT NOT NULL, commande_id TEXT, jours INTEGER, droit_id INTEGER, recompense_le INTEGER, motif TEXT)`),
    db.prepare(`CREATE INDEX IF NOT EXISTS parrainages_parrain ON parrainages(parrain_id, statut)`),
    db.prepare(`CREATE INDEX IF NOT EXISTS parrainages_commande ON parrainages(commande_id)`),
    // Carnet : fiches débloquées (réimpression gratuite jusqu'à « jusqua »). Une ligne par fiche et par utilisateur.
    db.prepare(`CREATE TABLE IF NOT EXISTS fiches_debloquees (user_id TEXT NOT NULL, fiche_id TEXT NOT NULL, type TEXT NOT NULL,
      debut INTEGER NOT NULL, jusqua INTEGER NOT NULL, origine TEXT NOT NULL, jeton TEXT, PRIMARY KEY (user_id, fiche_id))`),
    // Changements de données faits une seule fois (passage à la version 2, etc.)
    db.prepare(`CREATE TABLE IF NOT EXISTS migrations (nom TEXT PRIMARY KEY, faite_le INTEGER NOT NULL)`),
    // Version 3 : écoles (une par directeur, code à partager) et adhésions des enseignants (une école par enseignant)
    db.prepare(`CREATE TABLE IF NOT EXISTS ecoles (id TEXT PRIMARY KEY, directeur_id TEXT NOT NULL UNIQUE, nom TEXT NOT NULL, drena TEXT, iepp TEXT,
      secteur TEXT, code TEXT NOT NULL UNIQUE, cree_le INTEGER NOT NULL, verif_admin TEXT, verif_motif TEXT)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS membres (id TEXT PRIMARY KEY, user_id TEXT NOT NULL UNIQUE, ecole_id TEXT NOT NULL,
      statut TEXT NOT NULL, demande_le INTEGER NOT NULL, accepte_le INTEGER)`),
    db.prepare(`CREATE INDEX IF NOT EXISTS membres_ecole ON membres(ecole_id, statut)`),
    // Liste du personnel tapée par le directeur (28/12/2026) : nom, classe, WhatsApp ; l'enseignant inscrit avec ce numéro rejoint l'école d'un geste
    db.prepare(`CREATE TABLE IF NOT EXISTS personnel (id TEXT PRIMARY KEY, ecole_id TEXT NOT NULL, nom TEXT NOT NULL, classe TEXT, whatsapp TEXT, cree_le INTEGER NOT NULL)`),
    db.prepare(`CREATE INDEX IF NOT EXISTS personnel_ecole ON personnel(ecole_id)`),
    db.prepare(`CREATE INDEX IF NOT EXISTS personnel_wa ON personnel(whatsapp)`),
    // Étape 5 : secteur du conseiller pédagogique (un par conseiller) et rattachement des écoles (un secteur par école)
    db.prepare(`CREATE TABLE IF NOT EXISTS secteurs (id TEXT PRIMARY KEY, conseiller_id TEXT NOT NULL UNIQUE, nom TEXT NOT NULL, drena TEXT, iepp TEXT,
      code TEXT NOT NULL UNIQUE, cree_le INTEGER NOT NULL)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS rattachements (id TEXT PRIMARY KEY, ecole_id TEXT NOT NULL UNIQUE, secteur_id TEXT NOT NULL,
      statut TEXT NOT NULL, demande_le INTEGER NOT NULL, accepte_le INTEGER)`),
    db.prepare(`CREATE INDEX IF NOT EXISTS rattachements_secteur ON rattachements(secteur_id, statut)`),
    // Avis des utilisateurs (un par compte), publiés sur le site seulement avec l'accord de l'auteur et après relecture
    db.prepare(`CREATE TABLE IF NOT EXISTS avis (id TEXT PRIMARY KEY, user_id TEXT NOT NULL UNIQUE, note INTEGER NOT NULL, texte TEXT NOT NULL DEFAULT '',
      nom TEXT NOT NULL DEFAULT '', lieu TEXT NOT NULL DEFAULT '', publication INTEGER NOT NULL DEFAULT 0, statut TEXT NOT NULL DEFAULT 'nouveau',
      ordre INTEGER NOT NULL DEFAULT 0, cree_le INTEGER NOT NULL, modifie_le INTEGER NOT NULL, modere_le INTEGER, modere_par TEXT)`),
    db.prepare(`CREATE INDEX IF NOT EXISTS avis_statut ON avis(statut, modere_le)`),
    // Bulletins de visite de classe du conseiller pédagogique (à lui seul)
    db.prepare(`CREATE TABLE IF NOT EXISTS visites (id TEXT PRIMARY KEY, conseiller_id TEXT NOT NULL, data TEXT NOT NULL, date_visite TEXT NOT NULL,
      enseignant TEXT NOT NULL DEFAULT '', ecole TEXT NOT NULL DEFAULT '', classe TEXT NOT NULL DEFAULT '', cree_le INTEGER NOT NULL, modifie_le INTEGER NOT NULL)`),
    db.prepare(`CREATE INDEX IF NOT EXISTS visites_conseiller ON visites(conseiller_id, date_visite)`),
    // Inspection (IEPP) : une par inspecteur, son équipe (un rôle par membre) et les secteurs rattachés (src/iepp.js)
    db.prepare(`CREATE TABLE IF NOT EXISTS iepps (id TEXT PRIMARY KEY, inspecteur_id TEXT NOT NULL UNIQUE, nom TEXT NOT NULL, drena TEXT,
      code TEXT NOT NULL UNIQUE, acces_jusqua INTEGER, cree_le INTEGER NOT NULL)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS iepp_membres (id TEXT PRIMARY KEY, user_id TEXT NOT NULL UNIQUE, iepp_id TEXT NOT NULL, role TEXT NOT NULL,
      statut TEXT NOT NULL, demande_le INTEGER NOT NULL, accepte_le INTEGER)`),
    db.prepare(`CREATE INDEX IF NOT EXISTS iepp_membres_iepp ON iepp_membres(iepp_id, statut)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS iepp_secteurs (id TEXT PRIMARY KEY, secteur_id TEXT NOT NULL UNIQUE, iepp_id TEXT NOT NULL,
      statut TEXT NOT NULL, demande_le INTEGER NOT NULL, accepte_le INTEGER)`),
    db.prepare(`CREATE INDEX IF NOT EXISTS iepp_secteurs_iepp ON iepp_secteurs(iepp_id, statut)`),
    // Service examens et concours : écoles saisies à la main (absentes de Fichéo)
    ...tableExamens(db),
    // Banque de fiches toutes prêtes (src/banque.js)
    ...schemaBanque(db),
    // Aide par l'IA (fiches de leçon) : une ligne par proposition réussie, pour le quota du jour et le suivi des coûts
    db.prepare(`CREATE TABLE IF NOT EXISTS ia_generations (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id TEXT NOT NULL, jour TEXT NOT NULL,
      discipline TEXT, jetons_entree INTEGER NOT NULL DEFAULT 0, jetons_sortie INTEGER NOT NULL DEFAULT 0, cree_le INTEGER NOT NULL)`),
    db.prepare(`CREATE INDEX IF NOT EXISTS ia_generations_jour ON ia_generations(user_id, jour)`),
    // Assistant de support (src/support.js) : une ligne par question répondue (quota du jour, coûts) ; le texte n'est pas gardé
    db.prepare(`CREATE TABLE IF NOT EXISTS support_questions (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id TEXT NOT NULL, jour TEXT NOT NULL,
      jetons_entree INTEGER NOT NULL DEFAULT 0, jetons_sortie INTEGER NOT NULL DEFAULT 0, cree_le INTEGER NOT NULL)`),
    db.prepare(`CREATE INDEX IF NOT EXISTS support_questions_jour ON support_questions(user_id, jour)`),
    // Messages WhatsApp automatiques (src/whatsapp.js) : un seul envoi par compte, événement et commande
    db.prepare(`CREATE TABLE IF NOT EXISTS whatsapp_envois (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id TEXT NOT NULL, type TEXT NOT NULL, cle TEXT NOT NULL DEFAULT '',
      statut TEXT NOT NULL, detail TEXT, cree_le INTEGER NOT NULL, UNIQUE (user_id, type, cle))`),
    // Réponse automatique WhatsApp (src/wa-bot.js) : contacts (prospects), messages déjà traités, questions à l'IA. Le texte des messages n'est pas gardé.
    // Numéros auxquels la réponse automatique ne répond jamais (amis, famille) : seulement une empreinte SHA-256, pas le numéro
    db.prepare(`CREATE TABLE IF NOT EXISTS wa_exclus (empreinte TEXT PRIMARY KEY, ajoute_le INTEGER NOT NULL)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS wa_contacts (id TEXT PRIMARY KEY, numero TEXT, nom TEXT, user_id TEXT, premier_le INTEGER NOT NULL, dernier_le INTEGER NOT NULL,
      nb_messages INTEGER NOT NULL DEFAULT 0, nb_reponses INTEGER NOT NULL DEFAULT 0, derniere_reponse TEXT, accueilli INTEGER NOT NULL DEFAULT 0,
      humain_jusqua INTEGER, stop INTEGER NOT NULL DEFAULT 0)`),
    db.prepare(`CREATE INDEX IF NOT EXISTS wa_contacts_dernier ON wa_contacts(dernier_le)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS wa_messages_recus (message_id TEXT PRIMARY KEY, recu_le INTEGER NOT NULL)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS wa_questions (id INTEGER PRIMARY KEY AUTOINCREMENT, contact_id TEXT NOT NULL, jour TEXT NOT NULL,
      jetons_entree INTEGER NOT NULL DEFAULT 0, jetons_sortie INTEGER NOT NULL DEFAULT 0, cree_le INTEGER NOT NULL)`),
    db.prepare(`CREATE INDEX IF NOT EXISTS wa_questions_jour ON wa_questions(jour, contact_id)`),
    // Essai gratuit : une fiche de leçon par matière (src/lecons.js)
    db.prepare(`CREATE TABLE IF NOT EXISTS essai_lecons (user_id TEXT NOT NULL, discipline TEXT NOT NULL, fiche_id TEXT NOT NULL, cree_le INTEGER NOT NULL,
      PRIMARY KEY (user_id, discipline))`),
  ]);
  // Colonnes ajoutées au fil des versions (ajoutées seulement si elles manquent)
  const ajouts = {
    // Banque de fiches : nouvelle version d'une fiche publiée, gardée à part jusqu'à sa publication (31/12/2026)
    banque_fiches: { nouvelle: "TEXT" },
    users: { nom: "TEXT", whatsapp: "TEXT", cgu_at: "INTEGER", role: "TEXT NOT NULL DEFAULT 'user'",
      essai_fin: "INTEGER", abonne_jusqua: "INTEGER", suspendu: "INTEGER NOT NULL DEFAULT 0", source: "TEXT", code_parrain: "TEXT", drena: "TEXT", iepp: "TEXT", secteur: "TEXT",
      fiches_restantes: "INTEGER NOT NULL DEFAULT 0", fiches_jusqua: "INTEGER", profil: "TEXT NOT NULL DEFAULT 'enseignant'",
      avis_reporte_le: "INTEGER", avis_jamais: "INTEGER NOT NULL DEFAULT 0", nom_fiches: "TEXT", classes_max: "INTEGER" , conseiller_jusqua: "INTEGER", tient_classe: "INTEGER", type_ecole: "TEXT",
      lecons_jusqua: "INTEGER", lecons_credits: "INTEGER NOT NULL DEFAULT 0", lecons_credits_jusqua: "INTEGER", wa_optin: "INTEGER", pays: "TEXT", acces_vie: "INTEGER NOT NULL DEFAULT 0", parent_jusqua: "INTEGER", pretes_jusqua: "INTEGER",
      lecture_credits: "INTEGER NOT NULL DEFAULT 0", lecture_credits_jusqua: "INTEGER" },
    commandes: { motif_echec: "TEXT", checkout_url: "TEXT", dernier_etat: "TEXT", montant_paye: "TEXT", devise_payee: "TEXT", net: "TEXT", type: "TEXT", fiches: "INTEGER",
      ecole_id: "TEXT", beneficiaires: "TEXT", classes: "INTEGER", iepp_id: "TEXT" },
    offres: { type: "TEXT NOT NULL DEFAULT 'duree'", fiches: "INTEGER NOT NULL DEFAULT 0" },
    droits: { fiches: "INTEGER", commande_liee: "TEXT" },
    ecoles: { espace_jusqua: "INTEGER", ordre: "TEXT" },
  };
  for (const [table, colonnes] of Object.entries(ajouts)) {
    const cols = new Set((await db.prepare(`PRAGMA table_info(${table})`).all()).results.map((c) => c.name));
    const manquants = Object.entries(colonnes).filter(([c]) => !cols.has(c));
    // Juste après une mise en ligne, deux copies du serveur peuvent ajouter la même colonne en même temps :
    // « duplicate column name » veut dire que l'autre l'a déjà ajoutée, ce n'est pas une erreur.
    for (const [c, t] of manquants) {
      try { await db.prepare(`ALTER TABLE ${table} ADD COLUMN ${c} ${t}`).run(); }
      catch (e) { if (!/duplicate column name/i.test(String(e?.message || e))) throw e; }
    }
  }
  await db.prepare(`CREATE UNIQUE INDEX IF NOT EXISTS users_code_parrain ON users(code_parrain)`).run();
  // Index contre les lectures inutiles (02/01/2027, alerte Cloudflare « limite quotidienne d'opérations D1 à 80 % ») : sans eux,
  // chaque demande ci-dessous relisait toute sa table. Son des ventes de l'admin (toutes les 20 s) : la dernière commande payée ;
  // nettoyages de la tâche planifiée ; alerte de l'IA de l'admin (dernière réussite).
  await db.batch([
    db.prepare(`CREATE INDEX IF NOT EXISTS commandes_payee ON commandes(statut, mode, payee_le)`),
    db.prepare(`CREATE INDEX IF NOT EXISTS erreurs_cree ON erreurs(cree_le)`),
    db.prepare(`CREATE INDEX IF NOT EXISTS rate_reset ON rate(reset_at)`),
    db.prepare(`CREATE INDEX IF NOT EXISTS sessions_expire ON sessions(expires_at)`),
    db.prepare(`CREATE INDEX IF NOT EXISTS webhooks_recus_date ON webhooks_recus(recu_le)`),
    db.prepare(`CREATE INDEX IF NOT EXISTS wa_messages_recus_date ON wa_messages_recus(recu_le)`),
    db.prepare(`CREATE INDEX IF NOT EXISTS ia_generations_cree ON ia_generations(cree_le)`),
    db.prepare(`CREATE INDEX IF NOT EXISTS support_questions_cree ON support_questions(cree_le)`),
  ]);
  // Offres de la version 2 : année scolaire (fin au 31 août) et carnet de 10 fiches
  await db.prepare(`INSERT OR IGNORE INTO offres (id, nom, prix_xof, duree_jours, active, mise_en_avant, ordre, type, fiches) VALUES
    ('annee', 'Année scolaire', 2500, 365, 1, 1, 1, 'annee_scolaire', 0), ('carnet10', 'Carnet de 10 fiches', 500, 365, 1, 0, 2, 'carnet', 10)`).run();
  // Version 3, étape 4 : formule école (prix par classe) et espace directeur seul, payés par le directeur
  await db.prepare(`INSERT OR IGNORE INTO offres (id, nom, prix_xof, duree_jours, active, mise_en_avant, ordre, type, fiches) VALUES
    ('ecole', 'Formule école', 2000, 365, 1, 0, 5, 'ecole', 0), ('directeur', 'Espace directeur', 5000, 365, 1, 0, 6, 'espace_directeur', 0)`).run();
  // Inspection : espace conseiller (impression) et formule IEPP, au mois ou à l'année (l'inspection travaille 12 mois sur 12)
  await db.prepare(`INSERT OR IGNORE INTO offres (id, nom, prix_xof, duree_jours, active, mise_en_avant, ordre, type, fiches) VALUES
    ('conseiller_mois', 'Espace conseiller – 1 mois', 1000, 30, 1, 0, 7, 'espace_conseiller', 0),
    ('conseiller_an', 'Espace conseiller – 12 mois', 10000, 365, 1, 0, 8, 'espace_conseiller', 0),
    ('iepp_mois', 'Formule IEPP – 1 mois', 15000, 30, 1, 0, 9, 'iepp', 0),
    ('iepp_an', 'Formule IEPP – 12 mois', 150000, 365, 1, 0, 10, 'iepp', 0)`).run();
  // Fiches de leçon + IA (à partir du 7 janvier 2027, src/lecons.js) : au mois, ou une fiche de leçon à l'unité
  await db.prepare(`INSERT OR IGNORE INTO offres (id, nom, prix_xof, duree_jours, active, mise_en_avant, ordre, type, fiches) VALUES
    ('lecons_mois', 'Fiches de leçon + IA – 1 mois', 1000, 30, 1, 0, 3, 'lecons', 0),
    ('lecon1', '1 fiche de leçon', 200, 365, 1, 0, 4, 'lecon_unite', 1)`).run();
  // Espace Parents (src/parents.js) : formule au mois (30 jours), payée par le parent (choix du propriétaire, 25/12/2026).
  // L'ancienne formule à l'année (parent_an) est désactivée une seule fois ; l'admin peut la réactiver dans Offres.
  await db.prepare(`INSERT OR IGNORE INTO offres (id, nom, prix_xof, duree_jours, active, mise_en_avant, ordre, type, fiches) VALUES
    ('parent_mois', 'Suivi parent – 1 mois', 200, 30, 1, 1, 10, 'parent', 0)`).run();
  // Fiches toutes prêtes au trimestre (choix du propriétaire, 01/01/2027) : 2 500 F, réservée aux abonnés à l'année ;
  // le carnet de 10 fiches et les fiches de leçon + IA (au mois, à l'unité) ne sont plus vendus (désactivés une seule fois)
  await db.prepare(`INSERT OR IGNORE INTO offres (id, nom, prix_xof, duree_jours, active, mise_en_avant, ordre, type, fiches) VALUES
    ('pretes_trimestre', 'Fiches toutes prêtes – trimestre', 2500, 90, 1, 0, 2, 'fiches_pretes', 0)`).run();
  // Sénégal : fiche de lecture CI-CP à l'unité (choix du propriétaire, 01/01/2027 : payée à part, 200 F la fiche)
  await db.prepare(`INSERT OR IGNORE INTO offres (id, nom, prix_xof, duree_jours, active, mise_en_avant, ordre, type, fiches) VALUES
    ('lecture1', '1 fiche de lecture CI-CP', 200, 365, 1, 0, 5, 'lecture_unite', 1)`).run();
  if (!(await db.prepare(`SELECT 1 FROM reglages WHERE cle = 'migration.sans_carnet'`).first()))
    await db.batch([db.prepare(`UPDATE offres SET active = 0, mise_en_avant = 0 WHERE id IN ('carnet10', 'lecons_mois', 'lecon1')`),
      db.prepare(`INSERT OR IGNORE INTO reglages (cle, valeur, maj_le) VALUES ('migration.sans_carnet', '1', ?)`).bind(Date.now())]);
  if (!(await db.prepare(`SELECT 1 FROM reglages WHERE cle = 'migration.parent_mois'`).first()))
    await db.batch([db.prepare(`UPDATE offres SET active = 0, mise_en_avant = 0 WHERE id = 'parent_an'`),
      db.prepare(`INSERT OR IGNORE INTO reglages (cle, valeur, maj_le) VALUES ('migration.parent_mois', '1', ?)`).bind(Date.now())]);
  await migrationV2(db);
  schemaReady = true;
}

// Passage à la version 2 (une seule fois) : les anciennes offres ne sont plus proposées, et les inscrits non abonnés
// reçoivent un nouvel essai de 14 jours à partir de ce jour. Les abonnés gardent tous leurs jours.
async function migrationV2(db) {
  const now = Date.now();
  const r = await db.prepare(`INSERT OR IGNORE INTO migrations (nom, faite_le) VALUES ('v2-offres-essai', ?)`).bind(now).run();
  if (!r.meta || r.meta.changes !== 1) return;
  await db.batch([
    db.prepare(`UPDATE offres SET active = 0, mise_en_avant = 0 WHERE id IN ('mois', 'an')`),
    db.prepare(`UPDATE users SET essai_fin = MAX(COALESCE(essai_fin, 0), ?1) WHERE cgu_at IS NOT NULL AND essai_fin IS NOT NULL
      AND (abonne_jusqua IS NULL OR abonne_jusqua < ?2)`).bind(now + ESSAI_MS, now),
  ]);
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
  id: u.id, email: u.email, name: u.nom || u.name, picture: u.picture, whatsapp: u.whatsapp || null, waOk: u.wa_optin === 1,
  drena: u.drena || "", iepp: u.iepp || "", secteur: u.secteur || "", pays: paysDe(u), onboarded: !!((u.whatsapp || estDemo(u)) && u.cgu_at), demo: estDemo(u), // compte démo (src/demos.js) : inscrit sans numéro WhatsApp
  role: u.role || "user",
  profil: PROFILS.includes(u.profil) ? u.profil : "enseignant",
  nomFiches: u.nom_fiches || null, classesMax: classesMax(u),
  // Directeur : tient-il aussi une classe ? (inconnu pour les comptes d'avant la case : oui, rien ne change pour eux)
  tientClasse: u.tient_classe !== 0,
  // École primaire publique ou privée (enseignant et directeur) : sert aux situations du service examens et concours
  typeEcole: TYPES_ECOLE.includes(u.type_ecole) ? u.type_ecole : "",
});
// Profils qui exercent dans une école : ils indiquent si elle est publique ou privée
const exerceEnEcole = (profil) => profil === "enseignant" || profil === "directeur";
// Anti-partage d'un compte entre collègues : au plus CLASSES_MAX classes par année scolaire (l'admin peut en accorder plus ;
// les classes des années passées ne comptent pas),
// et le nom de l'enseignant imprimé sur les fiches est celui de la première classe, le même partout, non modifiable.
const CLASSES_MAX = 2;
const classesMax = (u) => (Number.isInteger(u.classes_max) && u.classes_max > 0 ? u.classes_max : CLASSES_MAX);
// Nom imprimé sur les fiches du compte : modifiable tant que le compte n'a qu'une classe et n'a rien imprimé ;
// fixé pour de bon (celui de la première classe) à la première impression ou à la création d'une 2e classe. L'admin peut le corriger.
async function nomFichesDe(env, user, { idExclu = "", candidat = "", fixer = false } = {}) {
  if (user.nom_fiches) return user.nom_fiches;
  const { results } = await env.DB.prepare(`SELECT id, data FROM classes WHERE user_id = ? AND deleted = 0 ORDER BY rowid LIMIT 3`).bind(user.id).all();
  const autres = results.filter((r) => r.id !== idExclu);
  const total = autres.length + (idExclu ? 1 : 0);
  if (!total || (!fixer && total < 2)) return null;
  let nom = ""; try { nom = autres.length ? nomPropre(JSON.parse(autres[0].data).enseignant) : ""; } catch {}
  nom = nom || nomPropre(candidat) || nomPropre(user.nom || user.name);
  if (!nom) return null;
  await env.DB.prepare(`UPDATE users SET nom_fiches = ? WHERE id = ? AND nom_fiches IS NULL`).bind(nom, user.id).run();
  return (await env.DB.prepare(`SELECT nom_fiches FROM users WHERE id = ?`).bind(user.id).first()).nom_fiches;
}
const nomPropre = (v) => String(v ?? "").replace(/[\u0000-\u001F\u007F]/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
// Droits d'impression : c'est le serveur qui décide ; le téléphone garde ces dates pour le mode hors ligne
function vueAcces(u, now = Date.now()) {
  const vie = aVie(u), essaiFin = u.essai_fin || null, abonneJusqua = vie ? A_VIE : u.abonne_jusqua || null, suspendu = !!u.suspendu;
  const abonne = !!abonneJusqua && now < abonneJusqua, essai = !abonne && !!essaiFin && now < essaiFin;
  const statut = suspendu ? "suspendu" : abonne ? "abonne" : essai ? "essai" : essaiFin ? "expire" : "nouveau";
  return { statut, essaiFin, abonneJusqua, peutImprimer: !suspendu && (abonne || essai), maintenant: now,
    fiches: suspendu ? 0 : fichesValables(u, now), fichesJusqua: u.fiches_jusqua || null, pretesJusqua: u.pretes_jusqua || null,
    // Sénégal : fiches de lecture CI-CP à l'unité restantes
    ...(PAYS_LECTURE_SN.includes(u.pays) ? { lecture: suspendu ? 0 : u.lecture_credits_jusqua && now < u.lecture_credits_jusqua ? u.lecture_credits || 0 : 0, lectureJusqua: u.lecture_credits_jusqua || null } : {}),
    ...(vie ? { aVie: true } : {}) };
}
// Avec la liste des fiches débloquées (réimpression sans connexion pendant 7 jours)
async function accesComplet(env, u, now = Date.now()) {
  const a = { ...vueAcces(u, now), debloquees: u.suspendu ? {} : await fichesDebloquees(env, u.id, now) };
  // Fiches de leçon + IA : formule au mois, fiches à l'unité, premiers abonnés, date de bascule (src/lecons.js)
  a.lecons = await vueLecons(env, u, now);
  // Directeur : fin de l'espace directeur (formule école ou espace seul), pour imprimer les fiches de l'école
  if (u.profil === "directeur") a.espaceJusqua = u.suspendu ? null : await espaceJusqua(env, u.id);
  // Conseiller reconnu : imprime les fiches des écoles de son secteur
  if (u.profil === "conseiller") { a.conseillerReconnu = await conseillerReconnu(env, u); a.conseillerImprime = await droitConseiller(env, u, now); a.conseillerJusqua = u.conseiller_jusqua || null; }
  // Inspection : imprime les fiches des écoles de la circonscription quand l'IEPP est ouverte (essai de l'inspecteur ou formule IEPP)
  if (u.profil === "inspection") { a.ieppImprime = await droitInspection(env, u, now); a.ieppJusqua = (await ieppDuCompte(env, u))?.iepp?.acces_jusqua || null; }
  return a;
}
// Abonné « professionnel » (enseignant, directeur, conseiller, inspecteur) : l'espace parents est compris (src/parents.js)
async function abonnementPro(env, u, now = Date.now()) {
  if (!u || u.suspendu) return false;
  if (aVie(u) || (u.abonne_jusqua || 0) > now || (u.lecons_jusqua || 0) > now) return true;
  if (u.profil === "directeur" && ((await espaceJusqua(env, u.id)) || 0) > now) return true;
  if (u.profil === "conseiller" && (u.conseiller_jusqua || 0) > now) return true;
  if (u.profil === "inspection" && ((await ieppDuCompte(env, u))?.iepp?.acces_jusqua || 0) > now) return true;
  return false;
}
async function espaceJusqua(env, userId) {
  const e = await env.DB.prepare(`SELECT espace_jusqua FROM ecoles WHERE directeur_id = ?`).bind(userId).first();
  return (e && e.espace_jusqua) || null;
}
// Fiches de l'école : pendant l'essai, ou avec l'espace directeur (pas avec l'année scolaire ni le carnet d'un enseignant)
async function peutImprimerEcole(env, u, now = Date.now()) {
  if (u.suspendu) return null;
  if (u.profil === "conseiller") return (await conseillerReconnu(env, u)) ? await droitConseiller(env, u, now) : null;
  if (u.profil === "inspection") return droitInspection(env, u, now);
  if ((await espaceJusqua(env, u.id) || 0) > now) return "espace";
  return u.essai_fin && now < u.essai_fin ? "essai" : null;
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

// Pays des enseignants : Côte d'Ivoire (par défaut), Burkina Faso et Bénin (28/12/2026) — ces deux-là : notes et moyennes d'abord
// Gabon (29/12/2026) : comme le Bénin ; Mali, Sénégal, Cameroun, Togo, Niger (29/12/2026) : de même
const PAYS = ["CI", "BF", "BJ", "GA", "ML", "SN", "CM", "TG", "NE"];
const PAYS_REDUITS = PAYS.filter((p) => p !== "CI");
// Pour chaque pays ouvert après le Bénin : « au … », circonscription demandée à l'inscription, et numéro WhatsApp (mobiles).
// Numéros (plans de numérotation publiés par l'UIT et les régulateurs ; préfixes mobiles larges pour ne refuser aucun vrai numéro) :
//   Mali +223 et Niger +227 : 8 chiffres ; Togo +228 : 8 chiffres (mobiles en 7 ou 9) ; Sénégal +221 : 9 chiffres en 70 à 78 ;
//   Cameroun +237 : 9 chiffres, mobiles en 6.
const PAYS_SIMPLES = {
  ML: { au: "Au Mali", ind: "223", re: /^[5-9]\d{7}$/, msg: "8 chiffres (ex. 76 12 34 56)", circ: "Indiquez votre CAP (centre d’animation pédagogique)." },
  SN: { au: "Au Sénégal", ind: "221", re: /^7[0-8]\d{7}$/, msg: "9 chiffres commençant par 70 à 78 (ex. 77 123 45 67)", circ: "Indiquez votre IEF (inspection de l’éducation et de la formation)." },
  CM: { au: "Au Cameroun", ind: "237", re: /^6\d{8}$/, msg: "9 chiffres commençant par 6 (ex. 6 77 12 34 56)", circ: "Indiquez votre inspection d’arrondissement." },
  TG: { au: "Au Togo", ind: "228", re: /^[79]\d{7}$/, msg: "8 chiffres commençant par 7 ou 9 (ex. 90 12 34 56)", circ: "Indiquez votre inspection (IEPP)." },
  NE: { au: "Au Niger", ind: "227", re: /^[7-9]\d{7}$/, msg: "8 chiffres commençant par 7, 8 ou 9 (ex. 96 12 34 56)", circ: "Indiquez votre inspection." },
};
const paysDe = (u) => (u && PAYS.includes(u.pays) ? u.pays : "CI");
// Numéro WhatsApp. Côte d'Ivoire : 10 chiffres commençant par 01, 05 ou 07 (avec ou sans +225).
// Burkina Faso : 8 chiffres commençant par 5, 6 ou 7 (mobiles), avec ou sans +226.
// Bénin : 10 chiffres commençant par 01 (numérotation à 10 chiffres depuis le 30/11/2024), avec ou sans +229 ; un ancien numéro à 8 chiffres reçoit 01 devant.
function normaliserWhatsapp(v, pays = "CI") {
  let d = String(v || "").replace(/[\s.\-()]/g, "");
  if (d.startsWith("+")) d = d.slice(1);
  if (d.startsWith("00")) d = d.slice(2);
  if (pays === "BF") {
    if (d.length === 11 && d.startsWith("226")) d = d.slice(3);
    return /^[5-7]\d{7}$/.test(d) ? "+226" + d : null;
  }
  if (pays === "BJ") {
    if ((d.length === 13 || d.length === 11) && d.startsWith("229")) d = d.slice(3);
    if (/^\d{8}$/.test(d)) d = "01" + d;
    return /^01\d{8}$/.test(d) ? "+229" + d : null;
  }
  // Gabon : numéros à 9 chiffres depuis le 6 avril 2024 (mobiles 062, 065, 066, 074, 077 ; ARCEP Gabon) ; de l'étranger,
  // +241 suivi des 8 chiffres après le 0. Rangé en +241 et 8 chiffres ; un ancien numéro à 8 chiffres (07 28 01 50) reçoit
  // le chiffre du nouveau préfixe (077 28 01 50) seulement si l'enseignant le tape (on ne devine pas l'opérateur).
  if (pays === "GA") {
    if (d.length === 11 && d.startsWith("241")) d = d.slice(3);
    if (/^[67]\d{7}$/.test(d)) d = "0" + d;
    return /^0(6[256]|7[47])\d{6}$/.test(d) ? "+241" + d.slice(1) : null;
  }
  const ps = PAYS_SIMPLES[pays];
  if (ps) {
    if (d.startsWith(ps.ind) && ps.re.test(d.slice(ps.ind.length))) d = d.slice(ps.ind.length);
    return ps.re.test(d) ? "+" + ps.ind + d : null;
  }
  if (d.length === 13 && d.startsWith("225")) d = d.slice(3);
  return /^0[157]\d{8}$/.test(d) ? "+225" + d : null;
}
// Compte de démonstration (src/demos.js) : jamais de numéro WhatsApp, donc aucun message ne part
const estDemo = (u) => !!u && /^demo:[A-Z]{2}$/.test(u.id);
function validerProfil(b, pays = "CI", profilActuel = null, demo = false) {
  const nom = String(b.nom || "").replace(/\s+/g, " ").trim();
  const erreurs = {};
  if (nom.length < 2 || nom.length > 80 || /[<>{}]/.test(nom)) erreurs.nom = "Indiquez votre nom tel qu'il doit apparaître sur vos fiches.";
  const whatsapp = normaliserWhatsapp(b.whatsapp, pays);
  if (!whatsapp) erreurs.whatsapp = pays === "BF" ? "Numéro invalide : 8 chiffres commençant par 5, 6 ou 7 (ex. 70 12 34 56)."
    : pays === "BJ" ? "Numéro invalide : 10 chiffres commençant par 01 (ex. 01 97 12 34 56)."
    : pays === "GA" ? "Numéro invalide : 9 chiffres commençant par 062, 065, 066, 074 ou 077 (ex. 077 12 34 56)."
    : PAYS_SIMPLES[pays] ? `Numéro invalide : ${PAYS_SIMPLES[pays].msg}.`
    : "Numéro invalide : 10 chiffres commençant par 01, 05 ou 07 (ex. 07 12 34 56 78).";
  // DRENA et inspection : imprimées en haut des fiches (obligatoires à l'inscription, modifiables dans Mon compte)
  const lieu = (v) => String(v || "").replace(/\s+/g, " ").trim();
  const drena = lieu(b.drena), iepp = lieu(b.iepp), secteur = lieu(b.secteur);
  if (drena.length < 2 || drena.length > 60 || /[<>{}]/.test(drena)) erreurs.drena = "Indiquez votre DRENA (ex. Divo).";
  if (iepp.length < 2 || iepp.length > 60 || /[<>{}]/.test(iepp)) erreurs.iepp = "Indiquez votre inspection (ex. Divo 3).";
  if (secteur.length < 2 || secteur.length > 60 || /[<>{}]/.test(secteur)) erreurs.secteur = "Indiquez votre secteur pédagogique (ex. Boudoukou).";
  // Burkina Faso : seule la CEB (circonscription d'éducation de base, rangée dans « iepp ») est demandée ; région facultative, pas de secteur
  // Bénin : la circonscription scolaire (rangée dans « iepp ») ; département facultatif, pas de secteur
  if (PAYS_REDUITS.includes(pays)) {
    delete erreurs.secteur;
    // Togo (02/01/2027) : la DRE (direction régionale de l'éducation) est demandée, elle est imprimée sur les bulletins
    if (!drena && pays !== "TG") delete erreurs.drena;
    if (erreurs.drena && pays === "TG") erreurs.drena = "Indiquez votre DRE (ex. Golfe-Lomé).";
    if (erreurs.iepp) erreurs.iepp = pays === "BJ" ? "Indiquez votre circonscription scolaire." : pays === "GA" ? "Indiquez votre circonscription." : PAYS_SIMPLES[pays] ? PAYS_SIMPLES[pays].circ : "Indiquez votre CEB (circonscription d’éducation de base).";
  }
  // Profil : enseignant, directeur ou conseiller (absent = inchangé)
  const profil = b.profil === undefined ? null : String(b.profil);
  if (profil !== null && !PROFILS.includes(profil)) erreurs.profil = "Choisissez votre profil.";
  // Case « Je tiens aussi une classe » du directeur (absente = inchangée)
  const tientClasse = typeof b.tientClasse === "boolean" ? (b.tientClasse ? 1 : 0) : null;
  // Type d'école (absent = inchangé)
  const typeEcole = b.typeEcole === undefined || b.typeEcole === null ? null : String(b.typeEcole);
  if (typeEcole !== null && !TYPES_ECOLE.includes(typeEcole)) erreurs.typeEcole = "Choisissez : école primaire publique ou privée.";
  if (PAYS_REDUITS.includes(pays) && profil && profil !== "enseignant") erreurs.profil = `${pays === "BJ" ? "Au Bénin" : pays === "GA" ? "Au Gabon" : PAYS_SIMPLES[pays]?.au || "Au Burkina Faso"}, Fichéo s’ouvre d’abord aux enseignants.`;
  // Parent d'élève : seulement le nom et le numéro WhatsApp
  if ((profil || profilActuel) === "parent") for (const k of ["drena", "iepp", "secteur", "typeEcole"]) delete erreurs[k];
  if (demo) delete erreurs.whatsapp;
  return { nom, whatsapp: demo ? null : whatsapp, drena, iepp, secteur: PAYS_REDUITS.includes(pays) ? "" : secteur, profil, tientClasse, typeEcole, erreurs };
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
  return json({ user: vueUser(u), acces: await accesComplet(env, u) }, 200, { "set-cookie": cookie });
}

// --- Routes ---
const estAdmin = (u) => u && (u.role === "admin" || u.role === "superadmin");
const estSuperAdmin = (u) => u && u.role === "superadmin";
const journal = (env, admin, action, detail = null) =>
  env.DB.prepare(`INSERT INTO journal_admin (admin_id, admin_email, action, detail, cree_le) VALUES (?, ?, ?, ?, ?)`)
    .bind(admin.id, admin.email || "", action, detail ? JSON.stringify(detail).slice(0, 1000) : null, Date.now()).run();

// Webhook SasPay : signature vérifiée sur le corps brut, puis vérification de la commande en tâche de fond
async function recevoirWebhook(req, env, ctx, mode) {
  if (!(await limite(env, "wh:" + ipDe(req), 300, 600_000))) return tropDeTentatives();
  const reglages = await lireReglages(env);
  const secret = await lireSecret(env, reglages, `saspay.${mode}.webhook`);
  if (!secret) return json({ error: "Webhook non configuré." }, 503);
  const brut = await req.arrayBuffer();
  if (brut.byteLength > 65536) return json({ error: "Trop volumineux." }, 413);
  const ok = await signatureValide(secret, brut, req.headers.get("x-webhook-signature"), req.headers.get("x-webhook-timestamp"));
  const now = Date.now();
  if (!ok) {
    await env.DB.prepare(`INSERT INTO webhooks_recus (mode, evenement, signature_ok, resultat, recu_le) VALUES (?, ?, 0, 'refuse', ?)`)
      .bind(mode, String(req.headers.get("x-webhook-event") || "").slice(0, 60), now).run();
    return json({ error: "Signature invalide." }, 401);
  }
  let ev = null;
  try { ev = JSON.parse(new TextDecoder().decode(brut)); } catch { return json({ error: "Corps invalide." }, 400); }
  const evenement = String((ev && ev.event) || req.headers.get("x-webhook-event") || "").slice(0, 60);
  const txId = ev && ev.data && ev.data.id ? String(ev.data.id).slice(0, 80) : null;
  const ligne = await env.DB.prepare(`INSERT INTO webhooks_recus (mode, evenement, transaction_id, signature_ok, resultat, recu_le)
    VALUES (?, ?, ?, 1, ?, ?) RETURNING id`).bind(mode, evenement, txId, evenement === "webhook.test" ? "test_ok" : "recu", now).first();
  if (["transaction.success", "transaction.failed", "transaction.cancelled"].includes(evenement)) {
    const travail = traiterWebhook(env, mode, ev)
      .then((r) => env.DB.prepare(`UPDATE webhooks_recus SET resultat = ? WHERE id = ?`).bind(r, ligne.id).run())
      .catch(() => env.DB.prepare(`UPDATE webhooks_recus SET resultat = 'erreur_verification' WHERE id = ?`).bind(ligne.id).run());
    if (ctx && ctx.waitUntil) ctx.waitUntil(travail); else await travail;
  }
  return json({ ok: true });
}

// Ce que l'enseignant voit d'une commande
const vueCommande = (c) => ({ id: c.id, offre: c.offre_nom, montant: c.montant_xof, type: c.type || "duree", fiches: c.fiches || 0, statut: c.statut, mode: c.mode,
  moyen: c.moyen, creeLe: c.cree_le, payeeLe: c.payee_le,
  echecRecent: /FAILED/.test(c.dernier_etat || "") && c.statut === "en_attente" });

const MSG_PAIEMENT_INDISPO = "Le paiement en ligne est momentanément indisponible. Réessayez plus tard ou écrivez-nous sur WhatsApp.";

async function handleApi(req, env, ctx) {
  const url = new URL(req.url);
  const path = url.pathname;
  const method = req.method;
  const secure = url.protocol === "https:";

  if (!env.DB) return json({ error: "La base de données n'est pas configurée." }, 503);
  await ensureSchema(env.DB);

  // Webhooks SasPay : une adresse par mode, chacune avec son propre secret
  const wh = path.match(/^\/api\/saspay\/webhook\/(sandbox|live)$/);
  if (wh && method === "POST") return recevoirWebhook(req, env, ctx, wh[1]);
  // Webhook WhatsApp (Meta) : vérification (GET) et messages reçus (POST signés) → réponse automatique (src/wa-bot.js)
  if (path === "/api/whatsapp/webhook") return routeWebhookWhatsapp(req, env, ctx, { url, json, limite, ipDe, noterErreur,
    contexteCompte: async (id) => { const u = await env.DB.prepare(`SELECT * FROM users WHERE id = ?`).bind(id).first(); return u && !u.suspendu ? contexteSupport(env, u) : null; } });

  // Protection simple contre les requêtes venant d'autres sites
  if (method !== "GET") {
    const origin = req.headers.get("origin");
    if (origin && origin !== url.origin) return json({ error: "Origine refusée." }, 403);
  }

  // Page de l'application restée blanche sur un téléphone (navigateur trop ancien, script bloqué) : signalée dans les Journaux.
  // Public (avant la connexion), limité par adresse IP, texte court nettoyé ; jamais de données personnelles.
  if (path === "/api/erreur-app" && method === "POST") {
    if (!(await limite(env, "errapp:" + ipDe(req), 5, 3600_000))) return json({ ok: true });
    const b = await req.json().catch(() => ({}));
    const net = (v, n) => String(v || "").replace(/[\u0000-\u001F\u007F<>]/g, " ").slice(0, n);
    await noterErreur(env, "app:page-blanche", `${net(b.message, 160)} — ${net(req.headers.get("user-agent"), 130)}`);
    return json({ ok: true });
  }
  if (path === "/api/config" && method === "GET") {
    // WhatsApp et email de contact : onglet Réglages de l'admin (sinon CONTACT_EMAIL dans Cloudflare)
    const { results } = await env.DB.prepare(`SELECT cle, valeur FROM reglages WHERE cle IN ('general.whatsapp', 'general.email')`).all();
    const r = Object.fromEntries(results.map((x) => [x.cle, x.valeur]));
    // Promotion en cours (affichée sur le site et dans l'application ; le prix payé est décidé à la commande)
    const annee = await env.DB.prepare(`SELECT prix_xof, type FROM offres WHERE type = 'annee_scolaire' AND active = 1 ORDER BY ordre LIMIT 1`).first();
    const pa = annee ? prixEffectif(annee) : { prixNormal: null };
    const ecole = await env.DB.prepare(`SELECT prix_xof, type FROM offres WHERE type = 'ecole' AND active = 1 LIMIT 1`).first();
    const pe = ecole ? prixEffectif(ecole) : { prixNormal: null };
    const promo = pa.prixNormal || pe.prixNormal ? { prix: pa.prix, prixNormal: pa.prixNormal, prixClasse: pe.prixNormal ? pe.prix : null, prixClasseNormal: pe.prixNormal,
      libelle: PROMO.libelle, finTexte: PROMO.finTexte } : null;
    // Cadeau de Noël des conseillers pédagogiques : impression gratuite pendant la promotion (src/iepp.js)
    const noelConseiller = promoActive() ? PROMO.finTexte : null;
    return json({ promo, noelConseiller, googleClientId: env.GOOGLE_CLIENT_ID || null, devLogin: env.DEV_LOGIN === "1",
      contactEmail: r["general.email"] || env.CONTACT_EMAIL || null, whatsapp: r["general.whatsapp"] ? r["general.whatsapp"].replace(/^\+/, "") : null });
  }

  // Avis publiés (page d'accueil) : sans connexion
  const rap = routesAvisPublics({ path, method, env, json, limite, ipDe, req, tropDeTentatives });
  if (rap) return rap;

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
    const n = Math.min(8, Math.max(1, parseInt(url.searchParams.get("n"), 10) || 1)); // 8 comptes de test (directeurs, enseignants, conseiller…)
    return openSession(env, { id: `dev:${n}`, email: n === 1 ? "test@exemple.ci" : `test${n}@exemple.ci`, emailVerifie: true,
      name: n === 1 ? "Enseignant Test" : n === 2 ? "Second Enseignant" : `Compte de test ${n}`, picture: "" }, secure);
  }

  // Compte de démonstration (créé par le super-administrateur, voir /api/admin/demos) : lien à usage unique, valable 10 minutes
  if (path === "/api/demo/entrer" && method === "GET") {
    const c = String(url.searchParams.get("c") || "");
    const retour = (h) => new Response(null, { status: 302, headers: { location: h, "cache-control": "no-store" } });
    if (!/^[a-f0-9-]{73}$/.test(c)) return retour("/app/");
    const h = await sha256(c);
    const d = await env.DB.prepare(`SELECT user_id FROM demo_codes WHERE code_hash = ? AND expire_le > ?`).bind(h, Date.now()).first();
    await env.DB.prepare(`DELETE FROM demo_codes WHERE code_hash = ? OR expire_le <= ?`).bind(h, Date.now()).run();
    const u = d && /^demo:[A-Z]{2}$/.test(d.user_id) ? await env.DB.prepare(`SELECT id, name FROM users WHERE id = ?`).bind(d.user_id).first() : null;
    if (!u) return retour("/app/");
    const r = await openSession(env, { id: u.id, email: "", emailVerifie: false, name: u.name, picture: "" }, secure);
    return new Response(null, { status: 302, headers: { location: "/app/", "cache-control": "no-store", "set-cookie": r.headers.get("set-cookie") } });
  }

  if (path === "/api/auth/logout" && method === "POST") {
    const token = readCookie(req, COOKIE);
    if (token) await env.DB.prepare(`DELETE FROM sessions WHERE token_hash = ?`).bind(await sha256(token)).run();
    return json({ ok: true }, 200, { "set-cookie": `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure ? "; Secure" : ""}` });
  }

  const user = await currentUser(req, env);
  if (!user) return json({ error: "Non connecté." }, 401);

  if (path === "/api/me" && method === "GET") {
    // aImprime : sert à la carte « Prochaine étape » de l'accueil (disparaît après la première impression)
    const imp = await env.DB.prepare(`SELECT 1 AS x FROM impressions WHERE user_id = ? LIMIT 1`).bind(user.id).first();
    return json({ user: { ...vueUser(user), aImprime: !!imp, ambassadeur: await estAmbassadeur(env, user.id) }, acces: await accesComplet(env, user) });
  }

  // Fin de l'inscription : nom, WhatsApp, acceptation des CGU. Démarre l'essai gratuit (une seule fois).
  if (path === "/api/me/inscription" && method === "POST") {
    if (!(await limite(env, "insc:" + user.id, 10, 600_000))) return tropDeTentatives();
    const b = await req.json().catch(() => ({}));
    // Pays : choisi à la première inscription seulement, ensuite il ne change plus
    const pays = !user.cgu_at && PAYS.includes(b.pays) ? b.pays : paysDe(user);
    const { nom, whatsapp, drena, iepp, secteur, profil, tientClasse, typeEcole, erreurs } = validerProfil(b, pays, user.profil, estDemo(user));
    // Formulaire court (02/01/2027) : un enseignant peut s'inscrire sans DRENA, inspection ni secteur (demandés ensuite, pour l'en-tête
    // de ses fiches). S'il les donne, ils sont vérifiés comme avant. Directeur, conseiller et inspection les donnent toujours.
    if ((profil || user.profil || "enseignant") === "enseignant") for (const [k, v] of [["drena", drena], ["iepp", iepp], ["secteur", secteur]]) if (!v) delete erreurs[k];
    if (exerceEnEcole(profil || user.profil || "enseignant") && !typeEcole && !TYPES_ECOLE.includes(user.type_ecole) && !erreurs.typeEcole)
      erreurs.typeEcole = "Choisissez : école primaire publique ou privée.";
    if (b.cgu !== true) erreurs.cgu = "Cochez la case pour accepter les conditions d'utilisation.";
    if (Object.keys(erreurs).length) return json({ error: "Vérifiez les champs en rouge.", erreurs }, 400);
    const opsProfil = [];
    const refus = profil ? await changementProfil(env, user, profil, opsProfil) : null;
    if (refus) return json({ error: refus, erreurs: { profil: refus } }, 409);
    const now = Date.now();
    const dejaEu = await env.DB.prepare(`SELECT 1 FROM essais_utilises WHERE empreinte = ?`).bind(await sha256("essai:" + user.id)).first();
    // Parrainage : seulement à la toute première inscription d'un compte qui n'a jamais eu d'essai
    const bonus = !user.cgu_at && !user.essai_fin && !dejaEu && typeof b.parrain === "string"
      ? await enregistrerFilleul(env, user, whatsapp, b.parrain, now) : 0;
    await env.DB.prepare(
      `UPDATE users SET nom = ?1, whatsapp = ?2, cgu_at = COALESCE(cgu_at, ?3),
         essai_fin = COALESCE(essai_fin, ?4), source = COALESCE(source, ?5), drena = ?7, iepp = ?8, secteur = ?9, pays = ?10 WHERE id = ?6`
    ).bind(nom, whatsapp, now, dejaEu ? now : now + ESSAI_MS + bonus * 86400_000, nettoyerSource(b.source), user.id, drena, iepp, secteur, pays).run();
    if (profil) await env.DB.batch([...opsProfil, env.DB.prepare(`UPDATE users SET profil = ? WHERE id = ?`).bind(profil, user.id)]);
    if (tientClasse !== null) await env.DB.prepare(`UPDATE users SET tient_classe = ? WHERE id = ?`).bind(tientClasse, user.id).run();
    if (typeEcole) await env.DB.prepare(`UPDATE users SET type_ecole = ? WHERE id = ?`).bind(typeEcole, user.id).run();
    // Accord pour les messages WhatsApp de Fichéo (case à cocher) ; message de bienvenue à la première inscription seulement
    if (typeof b.waOk === "boolean") await env.DB.prepare(`UPDATE users SET wa_optin = ? WHERE id = ?`).bind(b.waOk && !estDemo(user) ? 1 : 0, user.id).run();
    if (!user.cgu_at && b.waOk === true && profil !== "parent" && !estDemo(user)) { const t = messageAuto(env, user.id, "inscription"); if (ctx && ctx.waitUntil) ctx.waitUntil(t); else await t; }
    const u = await env.DB.prepare(`SELECT * FROM users WHERE id = ?`).bind(user.id).first();
    return json({ user: vueUser(u), acces: await accesComplet(env, u, now) });
  }

  if (path === "/api/classes" && method === "GET") {
    const nomFiches = await nomFichesDe(env, user);
    const avecNom = (d) => (nomFiches && d && typeof d === "object" ? { ...d, enseignant: nomFiches } : d);
    const { results } = await env.DB.prepare(
      `SELECT id, data, updated_at, deleted FROM classes WHERE user_id = ?`
    ).bind(user.id).all();
    return json({
      acces: await accesComplet(env, user), // les droits voyagent avec chaque synchronisation
      nomFiches, classesMax: classesMax(user),
      classes: results.map((r) => ({ id: r.id, updatedAt: r.updated_at, deleted: !!r.deleted, data: r.deleted ? null : avecNom(JSON.parse(r.data)) })),
    });
  }

  // Parrainage : un code reçu par lien est-il valable ? (affiché pendant l'inscription, sans révéler qui parraine)
  const pc = path.match(/^\/api\/parrainage\/code\/([A-Za-z0-9]{1,12})$/);
  if (pc && method === "GET") {
    if (!(await limite(env, "pcode:" + user.id, 30, 600_000))) return tropDeTentatives();
    const cfg = await configParrainage(env);
    const code = pc[1].toUpperCase();
    const p = cfg.actif && MOTIF_CODE.test(code) ? await parrainDuCode(env, code) : null;
    return json({ valide: !!p && p.id !== user.id, bonusJours: cfg.bonusEssai, essaiJours: ESSAI_JOURS });
  }

  // Mon compte : mon lien de parrainage et ce qu'il m'a rapporté
  if (path === "/api/me/parrainage" && method === "GET") {
    if (!user.cgu_at) return json({ actif: false });
    return json(await vueParrainage(env, user, urlApp(env, req)));
  }

  // Communauté WhatsApp : la chaîne (ouverte à tous les inscrits) et la communauté VIP (abonnés en cours).
  // Le lien VIP n'est donné que pendant l'abonnement (année scolaire ou espace directeur en cours, compte non suspendu),
  // décidé ici, jamais par le navigateur ; à l'expiration il n'est plus envoyé et le bouton se verrouille.
  if (path === "/api/me/communaute" && method === "GET") {
    const { results } = await env.DB.prepare(`SELECT cle, valeur FROM reglages WHERE cle IN ('general.chaine', 'general.communaute', 'general.facebook', 'general.tiktok')`).all();
    const r = Object.fromEntries(results.map((x) => [x.cle, x.valeur]));
    const reseaux = { facebook: r["general.facebook"] || null, tiktok: r["general.tiktok"] || null }; // liens publics de Fichéo
    if (!user.cgu_at) return json({ chaine: null, groupe: null, groupeExiste: false, abonne: false, jusqua: null, ...reseaux });
    const now = Date.now();
    const fin = user.suspendu ? 0 : Math.max(user.abonne_jusqua || 0, user.profil === "directeur" ? (await espaceJusqua(env, user.id)) || 0 : 0);
    const abonne = fin > now;
    return json({ chaine: r["general.chaine"] || null, groupe: abonne ? r["general.communaute"] || null : null, ...reseaux,
      groupeExiste: !!r["general.communaute"], abonne, jusqua: abonne ? fin : null });
  }

  // Application installée ou ouverte dans le navigateur (src/installation.js)
  if (path === "/api/me/appareil" && method === "POST") return routeAppareil({ req, env, user, json, limite, tropDeTentatives });

  // Mon compte : modifier son nom et son numéro WhatsApp
  if (path === "/api/me/profil" && method === "POST") {
    if (!(await limite(env, "profil:" + user.id, 20, 600_000))) return tropDeTentatives();
    const b = await req.json().catch(() => ({}));
    const { nom, whatsapp, drena, iepp, secteur, profil, tientClasse, typeEcole, erreurs } = validerProfil(b, paysDe(user), user.profil, estDemo(user));
    // Passer à un profil qui exerce dans une école : le type d'école est demandé s'il manque
    if (profil && profil !== user.profil && exerceEnEcole(profil) && !typeEcole && !TYPES_ECOLE.includes(user.type_ecole) && !erreurs.typeEcole)
      erreurs.typeEcole = "Choisissez : école primaire publique ou privée.";
    // Comptes inscrits avant ces champs : facultatifs tant qu'ils ne sont pas envoyés ; un champ laissé vide garde l'ancienne valeur
    for (const k of ["drena", "iepp", "secteur"]) if (b[k] === undefined || (String(b[k]).trim() === "" && !user[k])) delete erreurs[k];
    if (Object.keys(erreurs).length) return json({ error: "Vérifiez les champs en rouge.", erreurs }, 400);
    const opsProfil = [];
    const refus = profil ? await changementProfil(env, user, profil, opsProfil) : null;
    if (refus) return json({ error: refus, erreurs: { profil: refus } }, 409);
    const garde = (k, v) => (erreurs[k] === undefined && v.length >= 2 ? v : null);
    await env.DB.batch([...opsProfil, env.DB.prepare(`UPDATE users SET nom = ?, whatsapp = ?, drena = COALESCE(?, drena), iepp = COALESCE(?, iepp), secteur = COALESCE(?, secteur), profil = COALESCE(?, profil), tient_classe = COALESCE(?, tient_classe), type_ecole = COALESCE(?, type_ecole) WHERE id = ?`)
      .bind(nom, whatsapp, garde("drena", drena), garde("iepp", iepp), garde("secteur", secteur), profil, tientClasse, typeEcole, user.id)]);
    if (typeof b.waOk === "boolean") await env.DB.prepare(`UPDATE users SET wa_optin = ? WHERE id = ?`).bind(b.waOk && !estDemo(user) ? 1 : 0, user.id).run();
    const u = await env.DB.prepare(`SELECT * FROM users WHERE id = ?`).bind(user.id).first();
    return json({ user: vueUser(u), acces: await accesComplet(env, u) });
  }

  // Mes paiements (reçus à l'étape 5.6)
  if (path === "/api/me/paiements" && method === "GET") {
    const { results } = await env.DB.prepare(
      `SELECT id, offre_nom, montant_xof, duree_jours, type, fiches, statut, moyen, cree_le, payee_le FROM commandes
       WHERE user_id = ? AND (statut IN ('payee', 'remboursee') OR (statut = 'en_attente' AND cree_le > ?)) ORDER BY cree_le DESC LIMIT 100`
    ).bind(user.id, Date.now() - 86400_000).all();
    return json({ paiements: results });
  }

  // Export de mes données (droit d'accès et de portabilité)
  if (path === "/api/me/export" && method === "GET") {
    if (!(await limite(env, "export:" + user.id, 10, 3600_000))) return tropDeTentatives();
    const [classes, commandes, impressions, filleuls, fiches] = await Promise.all([
      env.DB.prepare(`SELECT id, data, updated_at FROM classes WHERE user_id = ? AND deleted = 0`).bind(user.id).all(),
      env.DB.prepare(`SELECT id, offre_nom, montant_xof, duree_jours, statut, moyen, cree_le, payee_le FROM commandes WHERE user_id = ?`).bind(user.id).all(),
      env.DB.prepare(`SELECT type, pendant, cree_le FROM impressions WHERE user_id = ?`).bind(user.id).all(),
      env.DB.prepare(`SELECT inscrit_le, statut, jours, recompense_le FROM parrainages WHERE parrain_id = ?`).bind(user.id).all(),
      env.DB.prepare(`SELECT fiche_id, type, debut, jusqua FROM fiches_debloquees WHERE user_id = ?`).bind(user.id).all(),
    ]);
    const iso = (t) => (t ? new Date(t).toISOString() : null);
    const monEcole = await vueMonEcole(env, user);
    const monAvis = await avisPourExport(env, user.id);
    const monSecteur = user.profil === "conseiller" ? (await vueMonSecteur(env, user)).secteur : null;
    const donnees = {
      service: "Fichéo", exporte_le: new Date().toISOString(),
      compte: { email: user.email, nom: user.nom || user.name, nom_google: user.name, whatsapp: user.whatsapp, drena: user.drena, iepp: user.iepp, secteur: user.secteur, cree_le: iso(user.created_at),
        cgu_acceptees_le: iso(user.cgu_at), essai_fin: iso(user.essai_fin), acces_jusqua: iso(user.abonne_jusqua), fiches_restantes: fichesValables(user), fiches_valables_jusqua: iso(user.fiches_jusqua), source: user.source ? JSON.parse(user.source) : null },
      profil: monEcole.profil,
      ecole_dirigee: monEcole.ecole ? { nom: monEcole.ecole.nom, drena: monEcole.ecole.drena, iepp: monEcole.ecole.iepp, secteur: monEcole.ecole.secteur, code: monEcole.ecole.code, creee_le: iso(monEcole.ecole.creeLe),
        enseignants: monEcole.ecole.enseignants.map((m) => ({ nom: m.nom, accepte_le: iso(m.accepteLe) })), demandes: monEcole.ecole.demandes.map((m) => ({ nom: m.nom, demande_le: iso(m.demandeLe) })) } : null,
      secteur_de_l_ecole: monEcole.ecole && monEcole.ecole.rattachement ? { secteur: monEcole.ecole.rattachement.secteur.nom, conseiller: monEcole.ecole.rattachement.secteur.conseiller,
        statut: monEcole.ecole.rattachement.statut, demande_le: iso(monEcole.ecole.rattachement.demandeLe), accepte_le: iso(monEcole.ecole.rattachement.accepteLe) } : null,
      secteur_conseiller: monSecteur ? { nom: monSecteur.nom, drena: monSecteur.drena, iepp: monSecteur.iepp, code: monSecteur.code, cree_le: iso(monSecteur.creeLe),
        ecoles: monSecteur.ecoles.map((e) => ({ nom: e.nom, accepte_le: iso(e.accepteLe) })), demandes: monSecteur.demandes.map((e) => ({ nom: e.nom, demande_le: iso(e.demandeLe) })) } : null,
      adhesion_ecole: monEcole.adhesion ? { ecole: monEcole.adhesion.ecole.nom, directeur: monEcole.adhesion.ecole.directeur, statut: monEcole.adhesion.statut, demande_le: iso(monEcole.adhesion.demandeLe), acceptee_le: iso(monEcole.adhesion.accepteLe) } : null,
      classes: classes.results.map((c) => ({ ...JSON.parse(c.data), modifiee_le: iso(c.updated_at) })),
      photos_des_eleves: await photosPourExport(env, user.id),
      paiements: commandes.results.map((c) => ({ ...c, cree_le: iso(c.cree_le), payee_le: iso(c.payee_le) })),
      impressions: impressions.results.map((i) => ({ ...i, cree_le: iso(i.cree_le) })),
      avis_sur_ficheo: monAvis,
      bulletins_de_visite: user.profil === "conseiller" || (await env.DB.prepare(`SELECT 1 FROM visites WHERE conseiller_id = ? LIMIT 1`).bind(user.id).first()) ? await visitesPourExport(env, user.id) : [],
      fiches_debloquees: fiches.results.map((f) => ({ fiche: f.fiche_id, type: f.type, debloquee_le: iso(f.debut), jusqua: iso(f.jusqua) })),
      parrainage: { code: user.code_parrain || null,
        collegues_invites: filleuls.results.map((f) => ({ inscrit_le: iso(f.inscrit_le), statut: f.statut, jours_offerts: f.jours || 0, le: iso(f.recompense_le) })) },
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
      ...opsSuppressionPhotos(env, user.id),
      env.DB.prepare(`DELETE FROM ia_generations WHERE user_id = ?`).bind(user.id),
      env.DB.prepare(`DELETE FROM support_questions WHERE user_id = ?`).bind(user.id),
      env.DB.prepare(`DELETE FROM whatsapp_envois WHERE user_id = ?`).bind(user.id),
      env.DB.prepare(`DELETE FROM wa_contacts WHERE user_id = ?`).bind(user.id),
      env.DB.prepare(`DELETE FROM impressions WHERE user_id = ?`).bind(user.id),
      env.DB.prepare(`DELETE FROM fiches_debloquees WHERE user_id = ?`).bind(user.id),
      env.DB.prepare(`DELETE FROM essai_lecons WHERE user_id = ?`).bind(user.id),
      env.DB.prepare(`DELETE FROM droits WHERE user_id = ?`).bind(user.id),
      ...suppressionParrainage(env, user.id, anonyme),
      ...opsSuppressionIepp(env, user.id), // avant les secteurs : le rattachement du secteur à l'IEPP part avec lui
      ...opsSuppressionEcole(env, user.id),
      ...opsSuppressionAvis(env, user.id),
      ...opsSuppressionVisites(env, user.id),
      env.DB.prepare(`UPDATE commandes SET user_id = ? WHERE user_id = ?`).bind(anonyme, user.id),
      env.DB.prepare(`DELETE FROM sessions WHERE user_id = ?`).bind(user.id),
      env.DB.prepare(`DELETE FROM users WHERE id = ?`).bind(user.id),
    ];
    if (user.essai_fin) ops.unshift(env.DB.prepare(`INSERT OR IGNORE INTO essais_utilises (empreinte, cree_le) VALUES (?, ?)`)
      .bind(await sha256("essai:" + user.id), Date.now()));
    await env.DB.batch(ops);
    return json({ ok: true }, 200, { "set-cookie": `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure ? "; Secure" : ""}` });
  }

  // ---------- Aide par l'IA : fiche de leçon APC (CP1 à CM2) et fiche de préparation du préscolaire (modele « presco »), abonnés seulement, 5 propositions par jour (en tout) ----------
  // Banque de fiches toutes prêtes (src/banque.js) : droit décidé par le serveur, comme l'aide par l'IA
  if (path === "/api/banque" || path.startsWith("/api/banque/")) {
    const rb = await routesBanque({ req, env, user, path, method, json, journal, etatIA });
    if (rb) return rb;
  }
  const rlec = await routesLecture({ req, env, user, path, method, json, limite, tropDeTentatives, lireReglages, lireSecret, noterErreur });
  if (rlec) return rlec;
  if (path === "/api/ia/lecon" && method === "GET") return json(await etatIA(env, user));
  if (path === "/api/ia/lecon" && method === "POST") {
    const etat = await etatIA(env, user);
    if (!etat.actif) return json({ error: "L'aide par l'IA n'est pas disponible pour le moment. Remplissez la fiche vous-même ou réessayez plus tard.", ...etat }, 503);
    if (!etat.abonne && etat.essai && etat.essaiRestantes <= 0) return json({ error: `Vous avez utilisé vos ${IA_ESSAI} essais gratuits de l'aide par l'IA. Abonnez-vous pour continuer.`, ...etat }, 403);
    if (!etat.abonne && !etat.essai) return json({ error: etat.formuleLecons ? "L'aide par l'IA est réservée aux premiers abonnés (abonnement à l'année pris avant le 7 janvier 2027)." : "L'aide par l'IA est réservée aux abonnés (année scolaire).", ...etat }, 403);
    if (etat.restantes <= 0) return json({ error: `Vous avez utilisé vos ${IA_PAR_JOUR} propositions d'aujourd'hui. Revenez demain.`, ...etat }, 429);
    if (!(await limite(env, "ia:" + user.id, 10, 3600_000))) return tropDeTentatives();
    const { erreur, demande } = lireDemande(await req.json().catch(() => ({})));
    if (erreur) return json({ error: erreur }, 400);
    const cle = await lireSecret(env, await lireReglages(env), "ia.anthropic.cle");
    if (!cle) return json({ error: "L'aide par l'IA n'est pas disponible pour le moment. Remplissez la fiche vous-même ou réessayez plus tard.", ...etat }, 503);
    try {
      const { fiche, usage } = await genererLecon(env, cle, demande);
      await env.DB.prepare(`INSERT INTO ia_generations (user_id, jour, discipline, jetons_entree, jetons_sortie, cree_le) VALUES (?, ?, ?, ?, ?, ?)`)
        .bind(user.id, jourIA(), nomGeneration(demande), usage.entree, usage.sortie, Date.now()).run();
      return json({ fiche, restantes: etat.restantes - 1, parJour: IA_PAR_JOUR });
    } catch (e) {
      const raison = e instanceof ErreurIA ? e.raison : "panne";
      await noterErreur(env, "ia.lecon", `${raison} ${e instanceof ErreurIA ? e.detail : e?.name || ""}`);
      if (raison === "refus") return json({ error: "L'IA n'a pas pu proposer cette fiche. Reformulez la leçon ou remplissez la fiche vous-même." }, 422);
      if (raison === "occupe") return json({ error: "L'aide par l'IA est très demandée en ce moment. Réessayez dans une minute." }, 503);
      return json({ error: "L'aide par l'IA n'a pas répondu. Réessayez dans un instant ; si cela continue, écrivez-nous sur WhatsApp." }, 502);
    }
  }

  // ---------- Photo d'une liste d'élèves lue par l'IA : tous les comptes (essai compris), 5 photos par jour ----------
  // Rien n'est ajouté à la classe ici : l'application montre les noms lus, l'enseignant les corrige puis les ajoute lui-même.
  if (path === "/api/ia/liste" && (method === "GET" || method === "POST")) {
    const reg = await lireReglages(env);
    const actif = reg["ia.actif"] === "1" && !!reg["ia.anthropic.cle"] && !user.suspendu;
    const n = (await env.DB.prepare(`SELECT COUNT(*) AS n FROM ia_generations WHERE user_id = ? AND jour = ? AND discipline = 'liste'`).bind(user.id, jourIA()).first()).n;
    const etat = { actif, restantes: Math.max(0, LISTE_PAR_JOUR - n), parJour: LISTE_PAR_JOUR };
    if (method === "GET") return json(etat);
    const indispo = "La lecture des photos n'est pas disponible pour le moment. Tapez ou collez la liste.";
    if (!actif) return json({ error: indispo, ...etat }, 503);
    if (etat.restantes <= 0) return json({ error: `Vous avez déjà envoyé ${LISTE_PAR_JOUR} photos aujourd'hui. Revenez demain, ou tapez la liste.`, ...etat }, 429);
    if (!(await limite(env, "ialiste:" + user.id, 10, 3600_000))) return tropDeTentatives();
    const { erreur, image } = lireImage(await req.json().catch(() => ({})));
    if (erreur) return json({ error: erreur }, 400);
    const cle = await lireSecret(env, reg, "ia.anthropic.cle");
    if (!cle) return json({ error: indispo, ...etat }, 503);
    try {
      const { liste, usage } = await lireListePhoto(env, cle, image);
      await env.DB.prepare(`INSERT INTO ia_generations (user_id, jour, discipline, jetons_entree, jetons_sortie, cree_le) VALUES (?, ?, 'liste', ?, ?, ?)`)
        .bind(user.id, jourIA(), usage.entree, usage.sortie, Date.now()).run();
      if (!liste.lisible) return json({ error: "Aucun nom n'a pu être lu. Reprenez la photo bien à plat, à la lumière, la liste entière dans l'image.", restantes: etat.restantes - 1 }, 422);
      return json({ eleves: liste.eleves, restantes: etat.restantes - 1, parJour: LISTE_PAR_JOUR });
    } catch (e) {
      const raison = e instanceof ErreurIA ? e.raison : "panne";
      await noterErreur(env, "ia.liste", `${raison} ${e instanceof ErreurIA ? e.detail : e?.name || ""}`);
      if (raison === "refus") return json({ error: "Cette photo n'a pas pu être lue. Tapez ou collez la liste." }, 422);
      if (raison === "occupe") return json({ error: "La lecture des photos est très demandée en ce moment. Réessayez dans une minute." }, 503);
      return json({ error: "La lecture de la photo n'a pas répondu. Réessayez dans un instant ; si cela continue, écrivez-nous sur WhatsApp." }, 502);
    }
  }

  // ---------- Assistant de support par l'IA : tous les comptes, 20 questions par jour (src/support.js) ----------
  if (path === "/api/support" && method === "GET") return json(await etatSupport(env, user));
  if (path === "/api/support" && method === "POST") {
    const etat = await etatSupport(env, user);
    const indispo = `L'assistant n'est pas disponible pour le moment. Écrivez-nous sur WhatsApp.`;
    if (!etat.actif) return json({ error: indispo, ...etat }, 503);
    if (etat.restantes <= 0) return json({ error: `Vous avez posé vos ${SUPPORT_PAR_JOUR} questions d'aujourd'hui. Revenez demain, ou écrivez-nous sur WhatsApp.`, ...etat }, 429);
    if (!(await limite(env, "support:" + user.id, 30, 3600_000))) return tropDeTentatives();
    const { erreur, messages } = lireConversation(await req.json().catch(() => ({})));
    if (erreur) return json({ error: erreur }, 400);
    const cle = await lireSecret(env, await lireReglages(env), "ia.anthropic.cle");
    if (!cle) return json({ error: indispo, ...etat }, 503);
    try {
      const { reponse, usage } = await repondreSupport(env, cle, await contexteSupport(env, user), messages);
      await env.DB.prepare(`INSERT INTO support_questions (user_id, jour, jetons_entree, jetons_sortie, cree_le) VALUES (?, ?, ?, ?, ?)`)
        .bind(user.id, jourIA(), usage.entree, usage.sortie, Date.now()).run();
      return json({ reponse, restantes: etat.restantes - 1, parJour: SUPPORT_PAR_JOUR });
    } catch (e) {
      const raison = e instanceof ErreurIA ? e.raison : "panne";
      await noterErreur(env, "ia.support", `${raison} ${e instanceof ErreurIA ? e.detail : e?.name || ""}`);
      if (raison === "refus") return json({ error: "L'assistant ne peut pas répondre à cette question. Reformulez-la, ou écrivez-nous sur WhatsApp." }, 422);
      if (raison === "occupe") return json({ error: "L'assistant est très demandé en ce moment. Réessayez dans une minute." }, 503);
      return json({ error: "L'assistant n'a pas répondu. Réessayez dans un instant ; si cela continue, écrivez-nous sur WhatsApp." }, 502);
    }
  }

  // ---------- Écoles (version 3) ----------
  // Ambassadeurs : bilan de l'ambassadeur (src/ambassadeurs.js) ; les routes /api/admin/ambassadeurs passent plus bas, après le contrôle du rôle
  if (path === "/api/me/ambassadeur") { const ra = await routesAmbassadeurs({ req, env, user, path, method, json, journal, estSuperAdmin }); if (ra) return ra; }
  const rpa = await routesParents({ req, env, user, path, method, json, limite, tropDeTentatives, abonnementPro: (u, now) => abonnementPro(env, u, now) });
  if (rpa) return rpa;
  const rav = await routesAvis({ req, env, user, path, method, json, limite, tropDeTentatives });
  if (rav) return rav;

  const re = await routesEcole({ req, env, user, path, method, json, limite, tropDeTentatives, normaliserWhatsapp,
    paiement: { estAdmin, vueCommande, noterErreur, MSG_PAIEMENT_INDISPO } });
  if (re) return re;
  const rsec = await routesSecteur({ req, env, user, path, method, json, limite, tropDeTentatives,
    paiement: { estAdmin, vueCommande, noterErreur, MSG_PAIEMENT_INDISPO } });
  if (rsec) return rsec;
  const riepp = await routesIepp({ req, env, user, path, method, json, limite, tropDeTentatives,
    paiement: { estAdmin, vueCommande, noterErreur, MSG_PAIEMENT_INDISPO } });
  if (riepp) return riepp;

  // ---------- Paiement ----------
  // Offres et disponibilité du paiement. En mode test, seuls les administrateurs peuvent payer (aucun enseignant ne paie « pour de faux »).
  if (path === "/api/paiement/offres" && method === "GET") {
    const now = Date.now(), types = (user.profil === "parent") ? ["parent"] : await offresEnseignant(env, user, now);
    const { results } = await env.DB.prepare(`SELECT id, nom, prix_xof, duree_jours, mise_en_avant, type, fiches FROM offres WHERE active = 1 AND type IN (${types.map(() => "?").join(", ")}) ORDER BY ordre`).bind(...types).all();
    const cfg = await configPaiement(env);
    const ouvert = cfg.pret && (cfg.mode === "live" || estAdmin(user));
    // Date de fin si l'enseignant achète l'année scolaire maintenant (à partir de sa fin actuelle s'il est abonné)
    const finAnnee = finAnneeScolaire(Math.max(now, user.abonne_jusqua || 0));
    // Promotion en cours : prix réduit et prix normal (barré dans l'application)
    const offres = results.map((o) => { const p = prixEffectif(o, now); return p.prixNormal ? { ...o, prix_xof: p.prix, prix_normal: p.prixNormal, promo: { libelle: PROMO.libelle, finTexte: PROMO.finTexte } } : o; })
      // Fiches toutes prêtes : date de fin si l'enseignant achète maintenant (trimestre en cours, ou suivant s'il est déjà payé)
      .map((o) => (o.type === "fiches_pretes" ? { ...o, fin: finTrimestre(Math.max(now, user.pretes_jusqua || 0)) } : o));
    // Avant le 7 janvier 2027 : l'application annonce la formule à part et l'avantage des premiers abonnés
    return json({ offres, ouvert, modeTest: cfg.mode === "sandbox", finAnnee, basculeLecons: await basculeLecons(env) });
  }

  if (path === "/api/paiement/commande" && method === "POST") {
    if (!(await limite(env, "cmd:" + user.id, 10, 600_000))) return tropDeTentatives();
    if (!user.whatsapp || !user.cgu_at) return json({ error: "Terminez d'abord votre inscription." }, 400);
    if (user.suspendu) return json({ error: "Votre compte est suspendu. Écrivez-nous sur WhatsApp." }, 403);
    const b = await req.json().catch(() => ({}));
    const offre = typeof b.offre === "string" && /^[a-z0-9_-]{1,30}$/.test(b.offre)
      ? await env.DB.prepare(`SELECT * FROM offres WHERE id = ? AND active = 1`).bind(b.offre).first() : null;
    if (offre && offre.type === "fiches_pretes" && user.profil !== "parent" && !(await offresEnseignant(env, user)).includes("fiches_pretes"))
      return json({ error: (aVie(user) || (user.abonne_jusqua || 0) > Date.now()) ? "Cette formule n'est pas proposée pour le moment. Écrivez-nous sur WhatsApp." : "Les fiches toutes prêtes s'ajoutent à l'abonnement à l'année. Prenez d'abord l'année scolaire." }, 400);
    if (!offre || !(user.profil === "parent" ? ["parent"] : await offresEnseignant(env, user)).includes(offre.type || "duree")) return json({ error: "Cette formule n'existe pas." }, 400);
    const cfg = await configPaiement(env);
    if (!cfg.pret || (cfg.mode === "sandbox" && !estAdmin(user))) return json({ error: MSG_PAIEMENT_INDISPO, indisponible: true }, 503);
    try {
      const c = await creerCommande(env, req, user, offre);
      return json({ commande: vueCommande(c), checkoutUrl: c.checkout_url });
    } catch (e) {
      console.error("paiement:creation", e.status || 0, e.code || "");
      await noterErreur(env, "paiement:creation", `SasPay ${e.status || "réseau"} ${e.code || ""}`);
      return json({ error: "Le paiement n'a pas pu démarrer. Réessayez dans un instant." }, 502);
    }
  }

  const mc = path.match(/^\/api\/paiement\/commande\/(cmd_[a-f0-9]{20})$/);
  if (mc && method === "GET") {
    if (!(await limite(env, "verif:" + user.id, 120, 600_000))) return tropDeTentatives();
    let c = await env.DB.prepare(`SELECT * FROM commandes WHERE id = ? AND user_id = ?`).bind(mc[1], user.id).first();
    if (!c) return json({ error: "Commande introuvable." }, 404);
    if (c.statut === "en_attente") { try { c = await verifierCommande(env, c); } catch (e) { console.error("paiement:verif", e.status || 0, e.code || ""); } }
    const u = await env.DB.prepare(`SELECT * FROM users WHERE id = ?`).bind(user.id).first();
    // « Reprendre » seulement pour une page encore valable et du mode de paiement actif (pas une ancienne page de test)
    const cfgActif = await configPaiement(env);
    const reprenable = c.statut === "en_attente" && c.mode === cfgActif.mode && c.cree_le > Date.now() - DUREE_SESSION;
    return json({ commande: vueCommande(c), checkoutUrl: reprenable ? c.checkout_url : null,
      ancienne: c.statut === "en_attente" && !reprenable, acces: await accesComplet(env, u) });
  }

  // Facture SasPay (PDF) d'un paiement réussi : récupérée par le serveur, la clé ne quitte jamais le serveur
  const mf = path.match(/^\/api\/me\/paiements\/(cmd_[a-f0-9]{20})\/facture$/);
  if (mf && method === "GET") {
    if (!(await limite(env, "facture:" + user.id, 20, 3600_000))) return tropDeTentatives();
    const c = await env.DB.prepare(`SELECT * FROM commandes WHERE id = ? AND user_id = ? AND statut = 'payee'`).bind(mf[1], user.id).first();
    if (!c) return json({ error: "Facture introuvable." }, 404);
    try {
      const res = await factureSasPay(env, c);
      return new Response(res.body, { headers: { "content-type": "application/pdf", "cache-control": "no-store",
        "content-disposition": `inline; filename="facture-ficheo-${c.id}.pdf"` } });
    } catch { return json({ error: "La facture n'est pas disponible pour le moment. Réessayez plus tard." }, 502); }
  }

  // ---------- Admin ----------
  if (path.startsWith("/api/admin/")) {
    if (!estAdmin(user)) return json({ error: "Accès réservé." }, 403);
    // La banque de fiches produit et publie des centaines de fiches à la suite (31/12/2026 : la limite générale de 60
    // bloquait « Produire » et « Publier la semaine ») : sa propre limite, plus large ; le coût de l'IA reste suivi dans l'admin.
    if (method !== "GET" && !(path.startsWith("/api/admin/banque")
      ? await limite(env, "admin-banque:" + user.id, 600, 600_000)
      : await limite(env, "admin:" + user.id, 60, 600_000))) return tropDeTentatives();

    // Publier une vidéo sur la Page Facebook (super-administrateur seulement) : src/facebook.js
    const fb = await routesFacebook({ req, env, user, path, method, json, journal, estSuperAdmin });
    if (fb) return fb;
    const ramb = await routesAmbassadeurs({ req, env, user, path, method, json, journal, estSuperAdmin });
    if (ramb) return ramb;
    const rbq = await routesBanque({ req, env, user, path, method, json, journal, etatIA });
    if (rbq) return rbq;

    if (path === "/api/admin/moi" && method === "GET") {
      return json({ email: user.email, nom: user.nom || user.name, role: user.role, superadmin: estSuperAdmin(user) });
    }

    if (path === "/api/admin/paiement" && method === "GET") {
      const r = await lireReglages(env);
      const app = urlApp(env, req);
      const cles = {};
      for (const m of MODES) cles[m] = { cle: masquer(await lireSecret(env, r, `saspay.${m}.cle`)), webhook: masquer(await lireSecret(env, r, `saspay.${m}.webhook`)),
        illisible: !!(r[`saspay.${m}.cle`] && !(await lireSecret(env, r, `saspay.${m}.cle`))) };
      const { results: webhooks } = await env.DB.prepare(`SELECT mode, evenement, signature_ok, resultat, recu_le FROM webhooks_recus ORDER BY id DESC LIMIT 8`).all();
      const cfg = await configPaiement(env, null, r);
      return json({ mode: cfg.actif, pays: cfg.pays, devise: cfg.devise, frais: cfg.frais, cles, masterKey: masterKeyPresente(env),
        superadmin: estSuperAdmin(user), webhooks,
        urls: { webhookSandbox: `${app}/api/saspay/webhook/sandbox`, webhookLive: `${app}/api/saspay/webhook/live`, retour: `${app}/app/?paiement=…` } });
    }

    if (path === "/api/admin/paiement" && method === "POST") {
      if (!estSuperAdmin(user)) return json({ error: "Seul le super-administrateur peut modifier le paiement." }, 403);
      const b = await req.json().catch(() => ({}));
      const erreurs = {}, aEcrire = [];
      const secret = (champ, nom, motif, message) => {
        if (b[champ] == null || b[champ] === "") return;
        const v = String(b[champ]).trim();
        if (!motif.test(v)) erreurs[champ] = message; else aEcrire.push([nom, v]);
      };
      secret("sandboxCle", "saspay.sandbox.cle", /^sk_test_[A-Za-z0-9_-]{8,200}$/, "La clé de test commence par sk_test_.");
      secret("liveCle", "saspay.live.cle", /^sk_live_[A-Za-z0-9_-]{8,200}$/, "La clé réelle commence par sk_live_.");
      secret("sandboxWebhook", "saspay.sandbox.webhook", /^[\x21-\x7E]{8,200}$/, "Secret invalide (8 caractères au moins, sans espace).");
      secret("liveWebhook", "saspay.live.webhook", /^[\x21-\x7E]{8,200}$/, "Secret invalide (8 caractères au moins, sans espace).");
      if (aEcrire.length && !masterKeyPresente(env)) return json({ error: "Ajoutez d'abord MASTER_KEY dans Cloudflare (page « Première installation »)." }, 400);
      if (b.frais != null && !["ADD_ON", "DEDUCTED"].includes(b.frais)) erreurs.frais = "Choix invalide.";
      if (b.pays != null && !/^[A-Z]{2}$/.test(b.pays)) erreurs.pays = "Code pays à 2 lettres (ex. CI).";
      if (b.mode != null && !MODES.includes(b.mode)) erreurs.mode = "Choix invalide.";
      if (Object.keys(erreurs).length) return json({ error: "Vérifiez les champs en rouge.", erreurs }, 400);
      for (const [nom, v] of aEcrire) await ecrireReglage(env, nom, v, user.id);
      if (b.frais != null) await ecrireReglage(env, "paiement.frais", b.frais, user.id);
      if (b.pays != null) await ecrireReglage(env, "paiement.pays", b.pays, user.id);
      if (b.mode != null) {
        if (b.mode === "live") {
          const r = await lireReglages(env);
          if (!(await lireSecret(env, r, "saspay.live.cle")) || !(await lireSecret(env, r, "saspay.live.webhook")))
            return json({ error: "Enregistrez d'abord la clé réelle et le secret du webhook réel.", erreurs: { mode: "Clé réelle manquante." } }, 400);
          if (b.confirmation !== "REEL") return json({ error: "Confirmation manquante.", erreurs: { mode: "Confirmez le passage en mode réel." } }, 400);
        }
        await ecrireReglage(env, "paiement.mode", b.mode, user.id);
      }
      await journal(env, user, "paiement:reglages", { modifies: [...aEcrire.map(([n]) => n), ...["frais", "pays", "mode"].filter((k) => b[k] != null).map((k) => "paiement." + k + "=" + b[k])] });
      return json({ ok: true });
    }

    // Messages WhatsApp automatiques : réglages (jeton chiffré, jamais renvoyé en clair), test, derniers envois
    if (path === "/api/admin/whatsapp" && method === "GET") {
      const r = await lireReglages(env), cfg = await configWhatsapp(env, r);
      const s = await env.DB.prepare(`SELECT type, statut, COUNT(*) AS n FROM whatsapp_envois WHERE cree_le >= ? GROUP BY type, statut`).bind(Date.now() - 30 * 86400_000).all();
      return json({ actif: cfg.actif, numeroId: cfg.numeroId, jeton: masquer(cfg.jeton), illisible: !!(r["wa.jeton"] && !cfg.jeton), langue: cfg.langue, modeles: cfg.modeles,
        masterKey: masterKeyPresente(env), superadmin: estSuperAdmin(user), envois30: s.results || [],
        bot: await etatBotAdmin(env, r, url) });
    }
    // Réponse automatique : contacts (prospects) des 30 derniers jours, pour le fichier client
    if (path === "/api/admin/whatsapp/contacts" && method === "GET") {
      const { results } = await env.DB.prepare(`SELECT c.id, c.numero, c.nom, c.premier_le, c.dernier_le, c.nb_messages, c.nb_reponses, c.derniere_reponse, c.humain_jusqua, c.stop,
        u.id AS compte, COALESCE(u.nom, u.name) AS nom_compte FROM wa_contacts c LEFT JOIN users u ON u.id = c.user_id
        WHERE c.dernier_le >= ? ORDER BY c.dernier_le DESC LIMIT 300`).bind(Date.now() - 30 * 86400_000).all();
      return json({ contacts: results || [] });
    }
    const wc = path.match(/^\/api\/admin\/whatsapp\/contacts\/([^/]{1,100})$/);
    if (wc && method === "POST") {
      const b = await req.json().catch(() => ({}));
      if (!["pause", "reprendre", "exclure"].includes(b.action)) return json({ error: "Action invalide." }, 400);
      if (b.action === "exclure") {
        // Ami ou famille : exclu pour toujours, avec le numéro exact envoyé par WhatsApp ; la fiche du contact est effacée
        const c = await env.DB.prepare(`SELECT id, numero FROM wa_contacts WHERE id = ?`).bind(decodeURIComponent(wc[1])).first();
        if (!c) return json({ error: "Contact introuvable." }, 404);
        await env.DB.batch([env.DB.prepare(`INSERT OR IGNORE INTO wa_exclus (empreinte, ajoute_le) VALUES (?, ?)`).bind(await empreinteWa(c.numero || c.id), Date.now()),
          env.DB.prepare(`DELETE FROM wa_contacts WHERE id = ?`).bind(c.id)]);
        await journal(env, user, "whatsapp:contact", { action: "exclure" });
        return json({ ok: true });
      }
      const r = await env.DB.prepare(`UPDATE wa_contacts SET humain_jusqua = ? WHERE id = ?`).bind(b.action === "pause" ? Date.now() + 24 * 3600_000 : null, decodeURIComponent(wc[1])).run();
      if (!r.meta || r.meta.changes !== 1) return json({ error: "Contact introuvable." }, 404);
      await journal(env, user, "whatsapp:contact", { action: b.action });
      return json({ ok: true });
    }
    if (path === "/api/admin/whatsapp" && method === "POST") {
      if (!estSuperAdmin(user)) return json({ error: "Seul le super-administrateur peut modifier les messages WhatsApp." }, 403);
      const b = await req.json().catch(() => ({}));
      const erreurs = {}, modifies = [];
      const champs = [["numeroId", "wa.numero_id", /^\d{5,30}$/, "L'identifiant du numéro ne contient que des chiffres."],
        ["langue", "wa.langue", /^[a-z]{2,3}(_[A-Z]{2})?$/, "Code de langue du modèle, par exemple fr."],
        ["modeleInscription", "wa.modele.inscription", /^[a-z0-9_]{1,512}$/, "Nom du modèle : lettres minuscules, chiffres et _."],
        ["modeleAbonnement", "wa.modele.abonnement", /^[a-z0-9_]{1,512}$/, "Nom du modèle : lettres minuscules, chiffres et _."],
        ["modeleFinEssai", "wa.modele.fin_essai", /^[a-z0-9_]{1,512}$/, "Nom du modèle : lettres minuscules, chiffres et _."],
        ["modeleEssaiTermine", "wa.modele.essai_termine", /^[a-z0-9_]{1,512}$/, "Nom du modèle : lettres minuscules, chiffres et _."],
        ["modeleFinParent", "wa.modele.fin_parent", /^[a-z0-9_]{1,512}$/, "Nom du modèle : lettres minuscules, chiffres et _."],
        ["modeleJ1", "wa.modele.j1_liste", /^[a-z0-9_]{1,512}$/, "Nom du modèle : lettres minuscules, chiffres et _."],
        ["modeleJ3", "wa.modele.j3_fiche", /^[a-z0-9_]{1,512}$/, "Nom du modèle : lettres minuscules, chiffres et _."],
        ["modeleJ7", "wa.modele.j7_milieu", /^[a-z0-9_]{1,512}$/, "Nom du modèle : lettres minuscules, chiffres et _."]];
      const aEcrire = [];
      for (const [k, cle, re, msg] of champs) if (b[k] != null && b[k] !== "") { const v = String(b[k]).trim(); if (!re.test(v)) erreurs[k] = msg; else aEcrire.push([cle, v]); }
      if (b.jeton != null && b.jeton !== "") { const v = String(b.jeton).trim(); if (!/^[A-Za-z0-9_-]{20,1000}$/.test(v)) erreurs.jeton = "Jeton d'accès invalide."; else aEcrire.push(["wa.jeton", v]); }
      if (b.appSecret != null && b.appSecret !== "") { const v = String(b.appSecret).trim(); if (!/^[0-9a-f]{32}$/i.test(v)) erreurs.appSecret = "Clé secrète de l'app : 32 caractères (chiffres et lettres a à f)."; else aEcrire.push(["wa.app_secret", v]); }
      if (b.verif != null && b.verif !== "") { const v = String(b.verif).trim(); if (!/^[A-Za-z0-9_-]{16,100}$/.test(v)) erreurs.verif = "Au moins 16 caractères : lettres, chiffres, - ou _."; else aEcrire.push(["wa.webhook_verif", v]); }
      if (b.actif != null && typeof b.actif !== "boolean") erreurs.actif = "Choix invalide.";
      if (b.botActif != null && typeof b.botActif !== "boolean") erreurs.botActif = "Choix invalide.";
      if (Object.keys(erreurs).length) return json({ error: "Vérifiez les champs en rouge.", erreurs }, 400);
      if (aEcrire.some(([c]) => ["wa.jeton", "wa.app_secret", "wa.webhook_verif"].includes(c)) && !masterKeyPresente(env)) return json({ error: "Ajoutez d'abord MASTER_KEY dans Cloudflare (page « Première installation »)." }, 400);
      for (const [c, v] of aEcrire) { await ecrireReglage(env, c, v, user.id); modifies.push(c); }
      if (b.actif != null) {
        const cfg = await configWhatsapp(env);
        if (b.actif && (!cfg.jeton || !cfg.numeroId)) return json({ error: "Enregistrez d'abord l'identifiant du numéro et le jeton.", erreurs: { actif: "Réglages manquants." } }, 400);
        await ecrireReglage(env, "wa.actif", b.actif ? "1" : "0", user.id); modifies.push("wa.actif=" + (b.actif ? "1" : "0"));
      }
      if (b.botActif != null) {
        const cfg = await configWhatsapp(env), bot = await configBot(env);
        if (b.botActif && (!cfg.jeton || !cfg.numeroId || !bot.appSecret || !bot.verif)) return json({ error: "Enregistrez d'abord l'identifiant du numéro, le jeton, la clé secrète de l'app et le jeton de vérification.", erreurs: { botActif: "Réglages manquants." } }, 400);
        await ecrireReglage(env, "wa.bot.actif", b.botActif ? "1" : "0", user.id); modifies.push("wa.bot.actif=" + (b.botActif ? "1" : "0"));
      }
      await journal(env, user, "whatsapp:reglages", { modifies });
      return json({ ok: true });
    }
    // Numéros exclus de la réponse automatique (répertoire du propriétaire) : on garde une empreinte, jamais le numéro
    if (path === "/api/admin/whatsapp/exclus") {
      if (method === "GET") return json({ n: (await env.DB.prepare(`SELECT COUNT(*) AS n FROM wa_exclus`).first()).n });
      if (!estSuperAdmin(user)) return json({ error: "Seul le super-administrateur peut faire cela." }, 403);
      if (!(await limite(env, "waexcl:" + user.id, 60, 3600_000))) return tropDeTentatives();
      if (method === "DELETE") { await env.DB.prepare(`DELETE FROM wa_exclus`).run(); await journal(env, user, "whatsapp:exclus", { vide: true }); return json({ ok: true, n: 0 }); }
      if (method !== "POST") return json({ error: "Méthode non permise." }, 405);
      const b = await req.json().catch(() => ({}));
      const liste = Array.isArray(b.numeros) ? b.numeros.slice(0, 1000) : [];
      const nums = [...new Set(liste.flatMap(numerosWaExclus))];
      if (!nums.length) return json({ error: "Aucun numéro reconnu.", erreurs: { numeros: "Aucun numéro reconnu (ex. 07 12 34 56 78 ou +225 07 12 34 56 78)." } }, 400);
      const now = Date.now(), ops = [];
      for (const n of nums) ops.push(env.DB.prepare(`INSERT OR IGNORE INTO wa_exclus (empreinte, ajoute_le) VALUES (?, ?)`).bind(await empreinteWa(n), now));
      for (let i = 0; i < ops.length; i += 100) await env.DB.batch(ops.slice(i, i + 100));
      await journal(env, user, "whatsapp:exclus", { ajoutes: nums.length });
      return json({ ok: true, reconnus: liste.filter((x) => numerosWaExclus(x).length).length, n: (await env.DB.prepare(`SELECT COUNT(*) AS n FROM wa_exclus`).first()).n });
    }
    // Relier le compte WhatsApp Business à l'app (doc Meta : POST /{WABA-ID}/subscribed_apps, puis GET pour vérifier)
    if (path === "/api/admin/whatsapp/abonner" && method === "POST") {
      if (!estSuperAdmin(user)) return json({ error: "Seul le super-administrateur peut faire cela." }, 403);
      if (!(await limite(env, "waabo:" + user.id, 10, 3600_000))) return tropDeTentatives();
      const b = await req.json().catch(() => ({}));
      const waba = String(b.waba || "").replace(/\s/g, "");
      if (!/^\d{5,25}$/.test(waba)) return json({ error: "Vérifiez les champs en rouge.", erreurs: { waba: "Seulement des chiffres (l'identifiant du compte WhatsApp Business)." } }, 400);
      const cfg = await configWhatsapp(env);
      if (!cfg.jeton) return json({ error: "Enregistrez d'abord le jeton d'accès WhatsApp." }, 400);
      const base = env.DEV_LOGIN === "1" ? env.WHATSAPP_TEST_BASE || "http://127.0.0.1:8790/graph" : "https://graph.facebook.com";
      const h = { authorization: "Bearer " + cfg.jeton };
      try {
        const p = await fetch(`${base}/v23.0/${waba}/subscribed_apps`, { method: "POST", headers: h });
        const pj = await p.json().catch(() => ({}));
        if (!p.ok || pj.success !== true) {
          await journal(env, user, "whatsapp:abonner", { ok: false, code: pj?.error?.code ?? p.status });
          return json({ error: `Meta a refusé (${p.status}${pj?.error?.code ? ", code " + pj.error.code : ""}). Vérifiez l'identifiant du compte et que le jeton a les permissions whatsapp_business_management et whatsapp_business_messaging.${pj?.error?.message ? " Message de Meta : « " + String(pj.error.message).slice(0, 200) + " »" : ""}` }, 400);
        }
        const g = await fetch(`${base}/v23.0/${waba}/subscribed_apps`, { headers: h });
        const gj = await g.json().catch(() => ({}));
        const apps = (Array.isArray(gj.data) ? gj.data : []).map((x) => String(x?.whatsapp_business_api_data?.name || x?.whatsapp_business_api_data?.id || "").slice(0, 80)).filter(Boolean);
        await journal(env, user, "whatsapp:abonner", { ok: true, apps });
        return json({ ok: true, apps });
      } catch { return json({ error: "Meta ne répond pas. Réessayez dans un instant." }, 502); }
    }
    if (path === "/api/admin/whatsapp/tester" && method === "POST") {
      if (!estSuperAdmin(user)) return json({ error: "Seul le super-administrateur peut envoyer un test." }, 403);
      if (!(await limite(env, "watest:" + user.id, 10, 3600_000))) return tropDeTentatives();
      const b = await req.json().catch(() => ({}));
      const to = versInternational(normaliserWhatsapp(b.numero) || b.numero), type = b.type === "abonnement" ? "abonnement" : "inscription";
      if (!to) return json({ error: "Vérifiez les champs en rouge.", erreurs: { numero: "Numéro ivoirien : 10 chiffres (ex. 07 12 34 56 78)." } }, 400);
      const cfg = await configWhatsapp(env);
      if (!cfg.jeton || !cfg.numeroId || !cfg.modeles[type]) return json({ error: "Enregistrez d'abord l'identifiant du numéro, le jeton et le nom du modèle." }, 400);
      try {
        await envoyerModele(env, cfg, to, cfg.modeles[type], type === "abonnement" ? ["KOUADIO Marie", "l'année scolaire"] : ["KOUADIO Marie"]);
        await journal(env, user, "whatsapp:test", { type, ok: true });
        return json({ ok: true });
      } catch (e) {
        await journal(env, user, "whatsapp:test", { type, ok: false, code: e.code || e.status || "reseau", meta: e.meta || "" });
        return json({ error: `WhatsApp a refusé l'envoi (${e.status || "réseau"}${e.code ? ", code " + e.code : ""}). Vérifiez le numéro de test, le jeton et le nom du modèle (approuvé par Meta).${e.meta ? " Message de Meta : « " + e.meta + " »" : ""}` }, 502);
      }
    }

    // Aide par l'IA : clé Anthropic (chiffrée, jamais renvoyée en clair), interrupteur, utilisation
    if (path === "/api/admin/ia" && method === "GET") {
      const r = await lireReglages(env);
      const cle = await lireSecret(env, r, "ia.anthropic.cle");
      const depuis = Date.now() - 30 * 86400_000;
      const u = await env.DB.prepare(`SELECT COUNT(*) AS n, COUNT(DISTINCT user_id) AS comptes, COALESCE(SUM(jetons_entree), 0) AS entree, COALESCE(SUM(jetons_sortie), 0) AS sortie
        FROM ia_generations WHERE cree_le >= ?`).bind(depuis).first();
      const auj = await env.DB.prepare(`SELECT COUNT(*) AS n FROM ia_generations WHERE jour = ?`).bind(jourIA()).first();
      const su = await env.DB.prepare(`SELECT COUNT(*) AS n, COUNT(DISTINCT user_id) AS comptes, COALESCE(SUM(jetons_entree), 0) AS entree, COALESCE(SUM(jetons_sortie), 0) AS sortie
        FROM support_questions WHERE cree_le >= ?`).bind(depuis).first();
      const sAuj = await env.DB.prepare(`SELECT COUNT(*) AS n FROM support_questions WHERE jour = ?`).bind(jourIA()).first();
      return json({ actif: r["ia.actif"] === "1", cle: masquer(cle), illisible: !!(r["ia.anthropic.cle"] && !cle), masterKey: masterKeyPresente(env),
        superadmin: estSuperAdmin(user), parJour: IA_PAR_JOUR, modele: IA_MODELE,
        usage: { aujourdhui: auj.n, jours30: u.n, comptes30: u.comptes, jetonsEntree30: u.entree, jetonsSortie30: u.sortie },
        support: { parJour: SUPPORT_PAR_JOUR, aujourdhui: sAuj.n, jours30: su.n, comptes30: su.comptes, jetonsEntree30: su.entree, jetonsSortie30: su.sortie } });
    }
    if (path === "/api/admin/ia" && method === "POST") {
      if (!estSuperAdmin(user)) return json({ error: "Seul le super-administrateur peut modifier l'aide par l'IA." }, 403);
      const b = await req.json().catch(() => ({}));
      const modifies = [];
      if (b.cle != null && b.cle !== "") {
        const v = String(b.cle).trim();
        if (!/^sk-ant-[A-Za-z0-9_-]{20,300}$/.test(v)) return json({ error: "Vérifiez les champs en rouge.", erreurs: { cle: "La clé Anthropic commence par sk-ant-." } }, 400);
        if (!masterKeyPresente(env)) return json({ error: "Ajoutez d'abord MASTER_KEY dans Cloudflare (page « Première installation »)." }, 400);
        await ecrireReglage(env, "ia.anthropic.cle", v, user.id); modifies.push("ia.anthropic.cle");
      }
      if (b.actif != null) {
        if (typeof b.actif !== "boolean") return json({ error: "Choix invalide.", erreurs: { actif: "Choix invalide." } }, 400);
        if (b.actif && !(await lireSecret(env, await lireReglages(env), "ia.anthropic.cle")))
          return json({ error: "Enregistrez d'abord la clé Anthropic.", erreurs: { actif: "Clé manquante." } }, 400);
        await ecrireReglage(env, "ia.actif", b.actif ? "1" : "0", user.id); modifies.push("ia.actif=" + (b.actif ? "1" : "0"));
      }
      await journal(env, user, "ia:reglages", { modifies });
      return json({ ok: true });
    }

    if (path === "/api/admin/paiement/tester" && method === "POST") {
      const b = await req.json().catch(() => ({}));
      if (!MODES.includes(b.mode)) return json({ error: "Mode inconnu." }, 400);
      const r = await testerConnexion(env, b.mode);
      await journal(env, user, "paiement:test_connexion", { mode: b.mode, ok: r.ok });
      return json(r);
    }

    const av = path.match(/^\/api\/admin\/commandes\/(cmd_[a-f0-9]{20})\/verifier$/);
    if (av && method === "POST") {
      const c = await env.DB.prepare(`SELECT * FROM commandes WHERE id = ?`).bind(av[1]).first();
      if (!c) return json({ error: "Commande introuvable." }, 404);
      try {
        const apres = await verifierCommande(env, c);
        await journal(env, user, "commande:verifier", { id: c.id, avant: c.statut, apres: apres.statut });
        return json({ statut: apres.statut, etat: apres.dernier_etat });
      } catch (e) { return json({ error: `SasPay n'a pas pu répondre (${e.status || "réseau"}).` }, 502); }
    }

    const dm = await routesDemos({ env, user, path, method, json, journal, estSuperAdmin });
    if (dm) return dm;
    const ri = await routesInstallation({ env, path, method, json, lireReglages });
    if (ri) return ri;
    const r = await routesAdmin({ req, env, user, path, method, url, json, journal, vueAcces, estSuperAdmin, normaliserWhatsapp });
    if (r) return r;
    return json({ error: "Introuvable." }, 404);
  }

  // Statistique d'impression (l'impression elle-même se fait sur le téléphone)
  if (path === "/api/impressions" && method === "POST") {
    if (!(await limite(env, "impr:" + user.id, 200, 3600_000))) return tropDeTentatives();
    const b = await req.json().catch(() => ({}));
    const type = TYPES_FICHE.includes(b.type) ? b.type : null;
    if (!type) return json({ error: "Type de fiche inconnu." }, 400);
    const a = vueAcces(user), now = Date.now();
    let pendant = a.peutImprimer ? a.statut : "refuse";
    if (type === "ecole") pendant = (await peutImprimerEcole(env, user, now)) || "refuse";
    // Fiche de leçon : formule à part à partir du 7 janvier 2027 (src/lecons.js), ou fiche débloquée
    else if (type === "lecon") {
      pendant = (await droitLeconFiche(env, user, a, b.fiche, now)).droit || "refuse"; // formule au mois : fiche datée dans le mois
      // Essai : seulement la fiche d'essai de chaque matière
      if (pendant === "essai" && !(typeof b.fiche === "string" && (await estFicheEssai(env, user.id, b.fiche)))) pendant = "refuse";
      if (pendant === "refuse" && !user.suspendu && typeof b.fiche === "string" && MOTIF_FICHE.test(b.fiche)) {
        const d = await env.DB.prepare(`SELECT origine FROM fiches_debloquees WHERE user_id = ? AND fiche_id = ? AND jusqua > ?`).bind(user.id, b.fiche, now).first();
        if (d) pendant = d.origine === "lecon" ? "unite" : "carnet";
      }
    }
    // Fiche de lecture CI-CP (Sénégal) : seulement une fiche débloquée avec une fiche de lecture achetée (jamais l'année, l'essai ni le carnet)
    else if (type === "lecture") {
      pendant = "refuse";
      if (!user.suspendu && typeof b.fiche === "string" && MOTIF_FICHE.test(b.fiche)) {
        const d = await env.DB.prepare(`SELECT 1 FROM fiches_debloquees WHERE user_id = ? AND fiche_id = ? AND jusqua > ? AND origine = 'lecture'`).bind(user.id, b.fiche, now).first();
        if (d) pendant = "unite";
      }
    }
    // Bulletin de visite : conseiller inscrit avant les formules, espace conseiller, formule IEPP ou essai (src/iepp.js)
    else if (type === "visite") pendant = (await droitConseiller(env, user, now)) || "refuse";
    else if (!a.peutImprimer && !user.suspendu && typeof b.fiche === "string" && MOTIF_FICHE.test(b.fiche)) {
      const d = await env.DB.prepare(`SELECT 1 FROM fiches_debloquees WHERE user_id = ? AND fiche_id = ? AND jusqua > ?`).bind(user.id, b.fiche, now).first();
      if (d) pendant = "carnet";
    }
    await env.DB.prepare(`INSERT INTO impressions (user_id, type, pendant, cree_le) VALUES (?, ?, ?, ?)`).bind(user.id, type, pendant, now).run();
    // Première impression réussie : on propose de donner un avis (le serveur décide, une seule fois, puis 7 jours après « Plus tard »)
    const avis = pendant !== "refuse" && (await proposerAvis(env, user, now));
    // Première impression : le nom de l'enseignant est fixé pour toutes les fiches du compte
    const nomFiches = pendant !== "refuse" ? await nomFichesDe(env, user, { fixer: true }) : user.nom_fiches || null;
    return json({ ok: true, peutImprimer: pendant !== "refuse", proposerAvis: avis, nomFiches });
  }

  // Carnet : débloquer une fiche (retire 1 fiche du carnet ; réimpression gratuite pendant 7 jours)
  if (path === "/api/fiches/debloquer" && method === "POST") {
    if (!(await limite(env, "fiche:" + user.id, 40, 600_000))) return tropDeTentatives();
    const b = await req.json().catch(() => ({}));
    const type = TYPES_FICHE.includes(b.type) ? b.type : null;
    const fiche = typeof b.fiche === "string" && MOTIF_FICHE.test(b.fiche) ? b.fiche : null;
    if (!type || !fiche) return json({ error: "Fiche inconnue." }, 400);
    if (user.suspendu) return json({ error: "Votre compte est suspendu. Écrivez-nous sur WhatsApp." }, 403);
    const now = Date.now();
    // Bulletin de visite : réservé au conseiller (espace conseiller, formule IEPP ou essai), jamais avec le carnet
    if (type === "visite") {
      if (user.profil !== "conseiller") return json({ error: "Les bulletins de visite sont réservés aux conseillers pédagogiques." }, 403);
      if (await droitConseiller(env, user, now)) return json({ resultat: "illimite", acces: await accesComplet(env, user, now) });
      return json({ error: "Pour imprimer vos bulletins : espace conseiller, dans Mon secteur.", resultat: "formule", acces: await accesComplet(env, user, now) }, 403);
    }
    // Fiche de lecture CI-CP (Sénégal) : une fiche de lecture achetée à l'unité, rien d'autre (src/lecture-sn.js)
    if (type === "lecture") {
      if (!estPaysLecture(user)) return json({ error: "Les fiches de lecture CI-CP sont proposées aux enseignants du Sénégal." }, 403);
      if (!/^[A-Za-z0-9]{1,64}:lecture:[A-Za-z0-9]{1,64}$/.test(fiche)) return json({ error: "Fiche inconnue." }, 400);
      const r = await debloquerFiche(env, user.id, fiche, type, now, UNITES_LECTURE);
      const u = await env.DB.prepare(`SELECT * FROM users WHERE id = ?`).bind(user.id).first();
      const acces = await accesComplet(env, u, now);
      if (r.resultat === "vide") return json({ error: "Vous n'avez plus de fiche de lecture. Prenez-en une (200 F) pour imprimer celle-ci.", resultat: "vide", acces }, 409);
      return json({ resultat: r.resultat, jusqua: r.jusqua, acces });
    }
    // Fiches de l'école : jamais avec le carnet, seulement l'essai ou l'espace directeur
    if (type === "ecole") {
      if (await peutImprimerEcole(env, user, now)) return json({ resultat: "illimite", acces: await accesComplet(env, user, now) });
      return json({ error: "Pour imprimer les fiches de l'école : formule école ou espace directeur, dans Mon école.", resultat: "formule", acces: await accesComplet(env, user, now) }, 403);
    }
    // Fiche de leçon : formule au mois, premiers abonnés, essai (et jusqu'au 6 janvier 2027 l'année scolaire) ; sinon,
    // à partir du 7 janvier, une fiche de leçon achetée à l'unité (jamais le carnet)
    const unite = type === "lecon" && now >= (await basculeLecons(env));
    const dl = type === "lecon" ? await droitLeconFiche(env, user, vueAcces(user, now), fiche, now) : null;
    const droit = dl ? dl.droit : vueAcces(user, now).peutImprimer;
    let essaiPris = null;
    if (droit === "essai" && type === "lecon") {
      // Essai : une fiche de leçon par matière ; une autre fiche de la même matière passe par le carnet ou les fiches à l'unité
      const e = await prendreEssaiLecon(env, user.id, fiche, now);
      if (e.ok) return json({ resultat: "essai", discipline: e.discipline, acces: await accesComplet(env, user, now) });
      if (e.raison === "introuvable") return json({ error: "Votre fiche n'est pas encore enregistrée. Connectez-vous à internet, attendez « Enregistré », puis réessayez.", resultat: "introuvable" }, 409);
      essaiPris = e.discipline;
    } else if (droit) return json({ resultat: "illimite", acces: await accesComplet(env, user, now) });
    const r = await debloquerFiche(env, user.id, fiche, type, now, unite ? UNITES_LECON : undefined);
    const u = await env.DB.prepare(`SELECT * FROM users WHERE id = ?`).bind(user.id).first();
    const acces = await accesComplet(env, u, now);
    if (r.resultat === "vide" && dl && dl.horsMois) return json({ error: "Avec la formule au mois, vous imprimez les fiches de leçon datées pendant votre mois (7 jours de marge avant et après). Changez la date de la fiche, ou prenez une fiche de leçon à l'unité.", resultat: "vide", horsMois: true, unite, acces }, 409);
    if (r.resultat === "vide" && essaiPris) return json({ error: "Pendant l'essai gratuit, vous pouvez imprimer une fiche de leçon par matière, et celle de cette matière est déjà utilisée. Choisissez une formule pour imprimer celle-ci.", resultat: "vide", essaiPris, unite, acces }, 409);
    if (r.resultat === "vide") return json({ error: unite ? "Vous n'avez plus de fiche de leçon à l'unité. Choisissez une formule pour imprimer." : "Votre carnet est vide. Choisissez une formule pour imprimer.", resultat: "vide", unite, acces }, 409);
    return json({ resultat: r.resultat, jusqua: r.jusqua, acces });
  }

  // Photos des élèves (en-tête des bulletins) : src/photos.js
  if (path.startsWith("/api/classes/") && /\/photos(\/|$)/.test(path)) {
    const r = await routePhotos(req, env, user, path, method, { json, limite, tropDeTentatives });
    if (r) return r;
  }

  const m = path.match(/^\/api\/classes\/([A-Za-z0-9_-]{8,64})$/);
  if (m && (method === "PUT" || method === "DELETE")) {
    if (!(await limite(env, "sync:" + user.id, 600, 600_000))) return tropDeTentatives();
    const id = m[1];
    const owner = await env.DB.prepare(`SELECT user_id, updated_at, deleted, json_extract(data, '$.annee') AS annee FROM classes WHERE id = ?`).bind(id).first();
    if (owner && owner.user_id !== user.id) return json({ error: "Classe introuvable." }, 404);
    const body = await req.json().catch(() => ({}));
    const updatedAt = Number(body.updatedAt) || Date.now();
    // La version la plus récente gagne
    if (owner && owner.updated_at > updatedAt) return json({ ok: true, stale: true, updatedAt: owner.updated_at });
    if (method === "DELETE") {
      await env.DB.batch([env.DB.prepare(
        `INSERT INTO classes (id, user_id, data, updated_at, deleted) VALUES (?, ?, '{}', ?, 1)
         ON CONFLICT(id) DO UPDATE SET data = '{}', updated_at = excluded.updated_at, deleted = 1`
      ).bind(id, user.id, updatedAt), opSuppressionPhotosClasse(env, user.id, id)]);
      return json({ ok: true, updatedAt });
    }
    const d = body.data && typeof body.data === "object" && !Array.isArray(body.data) ? body.data : {};
    // Limite de classes par année scolaire : vérifiée pour une nouvelle classe (ou une classe supprimée qu'on recrée),
    // et pour une classe d'une année passée qu'on remet à l'année en cours
    const existe = !!owner && !owner.deleted;
    if (!anneePassee(d.annee) && (!existe || anneePassee(owner.annee))) {
      const n = await classesDeLAnnee(env.DB, user.id, id), max = classesMax(user);
      if (n >= max) return json({ error: `Votre compte a déjà ${max} classes pour cette année scolaire. Pour en ajouter une autre, écrivez-nous sur WhatsApp.`, code: "limite_classes", max, existe }, 409);
    }
    // Nom de l'enseignant : fixé par la première classe enregistrée, puis repris dans toutes les classes du compte
    const nomFiches = await nomFichesDe(env, user, { idExclu: id, candidat: d.enseignant });
    if (nomFiches) d.enseignant = nomFiches;
    const data = JSON.stringify(d);
    if (data.length > 500_000) return json({ error: "Classe trop volumineuse." }, 413);
    await env.DB.prepare(
      `INSERT INTO classes (id, user_id, data, updated_at, deleted) VALUES (?, ?, ?, ?, 0)
       ON CONFLICT(id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at, deleted = 0`
    ).bind(id, user.id, data, updatedAt).run();
    return json({ ok: true, updatedAt, nomFiches: nomFiches || null });
  }

  return json({ error: "Introuvable." }, 404);
}

// Erreur enregistrée pour l'onglet Journaux de l'admin : lieu et message courts, sans en-têtes ni corps de requête
// Offres que l'enseignant peut acheter (src/carnet.js) ; les fiches toutes prêtes au trimestre : abonnés à l'année seulement,
// et seulement si la fin du trimestre en cours est connue (FINS_TRIMESTRE)
async function offresEnseignant(env, user, now = Date.now()) {
  const pretes = !!user && !user.suspendu && (aVie(user) || (user.abonne_jusqua || 0) > now) && !!finTrimestre(Math.max(now, user.pretes_jusqua || 0));
  // Sénégal : la fiche de lecture CI-CP à l'unité s'ajoute aux formules (src/lecture-sn.js)
  return [...OFFRES_ENSEIGNANT.filter((t) => t !== "fiches_pretes" || pretes), ...(estPaysLecture(user) ? ["lecture_unite"] : [])];
}
// Jour du quota de l'aide par l'IA (heure d'Abidjan = UTC)
const jourIA = (now = Date.now()) => new Date(now).toISOString().slice(0, 10);
// État de l'aide par l'IA pour un compte : en service, abonné, propositions restantes aujourd'hui
async function etatIA(env, user) {
  const reg = await lireReglages(env);
  const actif = reg["ia.actif"] === "1" && !!reg["ia.anthropic.cle"];
  const now = Date.now();
  // « abonne » : le compte a droit à l'IA (formule Fiches de leçon + IA, premiers abonnés, ou abonnés jusqu'au 6 janvier 2027)
  const abonne = await droitIA(env, user, vueAcces(user, now), now);
  const formuleLecons = now >= (await basculeLecons(env));
  const n = (await env.DB.prepare(`SELECT COUNT(*) AS n FROM ia_generations WHERE user_id = ? AND jour = ? AND discipline <> 'liste' AND discipline NOT LIKE 'banque-%'`).bind(user.id, jourIA()).first()).n;
  const restantes = Math.max(0, IA_PAR_JOUR - n);
  // Essai gratuit (choix du propriétaire, 30/12/2026) : IA_ESSAI propositions pour tout l'essai, comptées par le serveur
  const essai = !abonne && !user.suspendu && vueAcces(user, now).statut === "essai";
  if (!essai) return { actif, abonne, formuleLecons, restantes, parJour: IA_PAR_JOUR };
  const total = (await env.DB.prepare(`SELECT COUNT(*) AS n FROM ia_generations WHERE user_id = ? AND discipline <> 'liste' AND discipline NOT LIKE 'banque-%'`).bind(user.id).first()).n;
  const essaiRestantes = Math.max(0, IA_ESSAI - total);
  return { actif, abonne, formuleLecons, essai: true, essaiRestantes, essaiTotal: IA_ESSAI, restantes: Math.min(restantes, essaiRestantes), parJour: IA_PAR_JOUR };
}

// Assistant de support : en service (même interrupteur et même clé que l'aide pour les fiches de leçon), questions restantes aujourd'hui
async function etatSupport(env, user) {
  const reg = await lireReglages(env);
  const actif = reg["ia.actif"] === "1" && !!reg["ia.anthropic.cle"] && !user.suspendu;
  const n = (await env.DB.prepare(`SELECT COUNT(*) AS n FROM support_questions WHERE user_id = ? AND jour = ?`).bind(user.id, jourIA()).first()).n;
  return { actif, restantes: Math.max(0, SUPPORT_PAR_JOUR - n), parJour: SUPPORT_PAR_JOUR };
}
// Ce que l'assistant sait du compte (dates et droits décidés par le serveur ; jamais d'email, de numéro ni de clé)
async function contexteSupport(env, user, now = Date.now()) {
  const a = await accesComplet(env, user, now), L = a.lecons || {};
  const jour = (t) => (t ? new Date(t - 1).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }) : "");
  const { results } = await env.DB.prepare(`SELECT json_extract(data, '$.niveau') AS niveau, json_extract(data, '$.annee') AS annee FROM classes WHERE user_id = ? AND deleted = 0`).bind(user.id).all();
  const statut = { abonne: `abonné à l'année scolaire jusqu'au ${jour(a.abonneJusqua)}`, essai: `en essai gratuit jusqu'au ${jour(a.essaiFin)}`,
    expire: "essai gratuit terminé, pas d'année scolaire en cours", nouveau: "nouveau compte", suspendu: "compte suspendu (écrire sur WhatsApp)" }[a.statut] || a.statut;
  return [
    `Date du jour : ${new Date(now).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}.`,
    `Profil : ${user.profil || "enseignant"}.`,
    `Accès : ${statut}.`,
    a.fiches ? `Carnet : ${a.fiches} fiche(s) restante(s), valables jusqu'au ${jour(a.fichesJusqua)}.` : "Carnet : aucune fiche.",
    `Fiches de leçon et aide par l'IA : formule à part à partir du ${jour(L.bascule + 1)}.`
      + (L.jusqua && L.jusqua > now ? ` Formule « Fiches de leçon + IA » jusqu'au ${jour(L.jusqua)}.` : "")
      + (L.fondateurJusqua && L.fondateurJusqua > now ? ` Premier abonné : fiches de leçon et IA incluses jusqu'au ${jour(L.fondateurJusqua)}.` : "")
      + (L.credits ? ` ${L.credits} fiche(s) de leçon à l'unité.` : ""),
    `Classes : ${results.length ? results.map((c) => `${c.niveau || "niveau non indiqué"}${c.annee ? " (" + c.annee + ")" : ""}`).join(", ") : "aucune"}.`,
  ].join("\n");
}

// Réponse automatique WhatsApp : état pour l'admin (secrets seulement masqués) et chiffres des 30 derniers jours
async function etatBotAdmin(env, r, url) {
  const bot = await configBot(env, r), depuis = Date.now() - 30 * 86400_000;
  const c = await env.DB.prepare(`SELECT COUNT(*) AS contacts, SUM(nb_messages) AS messages, SUM(nb_reponses) AS reponses, SUM(CASE WHEN user_id IS NOT NULL THEN 1 ELSE 0 END) AS inscrits,
    SUM(CASE WHEN humain_jusqua > ? THEN 1 ELSE 0 END) AS humain FROM wa_contacts WHERE dernier_le >= ?`).bind(Date.now(), depuis).first();
  const q = await env.DB.prepare(`SELECT COUNT(*) AS n FROM wa_questions WHERE cree_le >= ?`).bind(depuis).first();
  return { actif: bot.actif, appSecret: masquer(bot.appSecret), verif: masquer(bot.verif), ia: bot.iaActive && !!bot.cleIA, iaParJour: BOT_IA_PAR_JOUR,
    adresse: `${url.origin}/api/whatsapp/webhook`, contacts30: c.contacts || 0, messages30: c.messages || 0, reponses30: c.reponses || 0, inscrits30: c.inscrits || 0, humain: c.humain || 0, ia30: q.n || 0 };
}

async function noterErreur(env, lieu, e) {
  try {
    const msg = String((e && (e.message || e.code)) || e || "erreur").replace(/(sk_(test|live)_|sk-ant-|whsec_)[A-Za-z0-9_-]+/g, "$1•••").slice(0, 300);
    await env.DB.prepare(`INSERT INTO erreurs (lieu, message, cree_le) VALUES (?, ?, ?)`).bind(String(lieu).slice(0, 120), msg, Date.now()).run();
  } catch {}
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    if (url.pathname.startsWith("/api/")) {
      try { return await handleApi(req, env, ctx); }
      catch (e) {
        console.error("api", e && e.message);
        await noterErreur(env, url.pathname, e);
        return json({ error: "Erreur du serveur. Réessayez dans un instant." }, 500);
      }
    }
    return env.ASSETS.fetch(req);
  },
  // Toutes les 10 minutes : vérifie les paiements restés en attente (si l'enseignant a fermé la page, si un webhook s'est perdu)
  async scheduled(event, env, ctx) {
    if (!env.DB) return;
    await ensureSchema(env.DB);
    ctx.waitUntil(verifierEnAttente(env).catch((e) => noterErreur(env, "tache:verification", e)));
    // Relances WhatsApp : une fois par heure (elles parcourent tous les comptes ; toutes les 10 minutes, c’était 6 fois trop de lectures) ; à chaque passage en local pour les tests
    if (new Date().getUTCMinutes() < 10 || env.DEV_LOGIN === "1") ctx.waitUntil(relancesEssai(env).catch((e) => noterErreur(env, "tache:relances", e)));
    if (new Date().getUTCMinutes() < 10) ctx.waitUntil(nettoyerPhotos(env).catch((e) => noterErreur(env, "tache:photos", e))); // une fois par heure
    // Nettoyages : une fois par heure (toutes les 10 minutes, c'était 6 fois trop de lectures)
    if (new Date().getUTCMinutes() < 10) {
      ctx.waitUntil(env.DB.prepare(`DELETE FROM erreurs WHERE cree_le < ?`).bind(Date.now() - 90 * 86400_000).run());
      ctx.waitUntil(env.DB.prepare(`DELETE FROM wa_messages_recus WHERE recu_le < ?`).bind(Date.now() - 30 * 86400_000).run());
      ctx.waitUntil(env.DB.prepare(`DELETE FROM wa_contacts WHERE dernier_le < ?`).bind(Date.now() - 365 * 86400_000).run()); // prospects : 12 mois sans message
    }
  },
};
