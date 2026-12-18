// Fichéo — l'inspection (IEPP) : l'inspecteur, son équipe et les secteurs de la circonscription.
// L'inspecteur (chef de circonscription) crée l'IEPP et reçoit un code (IP-XXXXXX). Son équipe (conseiller principal
// d'inspection, intendance, conseillers extrascolaires, services) le rejoint avec ce code et un rôle ; l'inspecteur accepte.
// Chaque conseiller pédagogique rattache son secteur avec le même code ; l'inspecteur accepte.
// L'IEPP est « ouverte » (tableau de bord de la circonscription) pendant l'essai de l'inspecteur ou avec la formule IEPP,
// mensuelle ou annuelle, payée par l'inspecteur ; son prix baisse quand les classes de la circonscription sont couvertes.
// Toujours des chiffres seulement : jamais le nom ni la note d'un élève. Tout est décidé ici, par le serveur.

import { PROMO, promoActive } from "./promo.js";
import { tableauEcole, anneeEnCours, MOTIF_ANNEE, NIVEAUX } from "./synthese.js";
import { etatVerification } from "./ecoles.js";
import { etatSecteur, secteurDuConseiller } from "./secteurs.js";
import { configPaiement, creerCommande } from "./paiement.js";
import { finAnneeScolaire } from "./carnet.js";
import { routesExamens, voitExamens, nbServiceExamens, ROLE_EXAMENS, MAX_SERVICE_EXAMENS } from "./examens.js";

const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const MOTIF_CODE_IEPP = /^IP-[A-HJKMNP-Z2-9]{6}$/;
const MAX_MEMBRES = 40, MAX_SECTEURS = 40;

// Rôles de l'équipe de l'inspection (organigramme d'une IEPP). L'inspecteur est le créateur : ce rôle ne se demande pas.
export const ROLES_IEPP = {
  cpi: "Conseiller principal d'inspection",
  intendance: "Intendance",
  "ex-alphabetisation": "Conseiller extrascolaire : alphabétisation",
  "ex-cantine": "Conseiller extrascolaire : cantine",
  "ex-coges": "Conseiller extrascolaire : COGES",
  "ex-vie-scolaire": "Conseiller extrascolaire : vie scolaire",
  "sv-secretariat": "Service : secrétariat",
  "sv-informatique": "Service : informatique",
  "sv-courriers": "Service : courriers",
  "sv-rh": "Service : ressources humaines",
  "sv-planification": "Service : planification et statistiques",
  "sv-smoss": "Service : SMOSS",
  "sv-archives": "Service : archives et conservation",
  "sv-examens": "Service : examens et concours",
  "sv-pedagogie": "Service : pédagogie",
  "sv-communication": "Service : communication",
  "sv-parascolaire": "Service : parascolaire",
  "sv-bcd": "Service : BCD",
  "sv-gardiennage": "Service : gardiennage",
};

// Conseillers inscrits avant le lancement des formules : impression gratuite jusqu'au 31 août 2027 (décision du propriétaire)
export const LANCEMENT_FORMULES_INSPECTION = Date.UTC(2026, 11, 17);
export const FIN_GRATUITE_CONSEILLERS = finAnneeScolaire(Date.UTC(2027, 0, 1));

// Réduction de la formule IEPP selon la part des classes de la circonscription couvertes par une formule
// (année scolaire de l'enseignant ou formule école) : plus l'inspecteur fait adopter Fichéo, moins il paie.
export const PALIERS_IEPP = [{ des: 0.6, facteur: 1 / 3 }, { des: 0.3, facteur: 2 / 3 }];
export function prixIepp(prixBase, couverture) {
  const p = PALIERS_IEPP.find((x) => couverture.taux != null && couverture.taux >= x.des);
  return p ? Math.max(100, Math.round((prixBase * p.facteur) / 100) * 100) : prixBase;
}

export function normaliserCodeIepp(v) {
  const t = String(v || "").toUpperCase().replace(/[\s.\-_]/g, "");
  const code = "IP-" + (t.startsWith("IP") ? t.slice(2) : t);
  return MOTIF_CODE_IEPP.test(code) ? code : null;
}
const nouveauCode = () => "IP-" + Array.from(crypto.getRandomValues(new Uint8Array(6)), (x) => ALPHABET[x % ALPHABET.length]).join("");
const nouvelId = (p) => p + Array.from(crypto.getRandomValues(new Uint8Array(10)), (x) => x.toString(16).padStart(2, "0")).join("");
const MOTIF_ID = (p) => new RegExp(`^${p}_[a-f0-9]{20}$`);

export function validerIepp(b) {
  const t = (v) => String(v || "").replace(/\s+/g, " ").trim();
  const s = { nom: t(b.nom), drena: t(b.drena) };
  const erreurs = {};
  const bad = (v, min, max) => v.length < min || v.length > max || /[<>{}]/.test(v);
  if (bad(s.nom, 2, 60)) erreurs.nom = "Indiquez le nom de l'inspection (ex. Divo 3).";
  if (bad(s.drena, 2, 60)) erreurs.drena = "Indiquez la DRENA (ex. Divo).";
  return { iepp: s, erreurs };
}

export const ieppDeLInspecteur = (env, userId) => env.DB.prepare(`SELECT * FROM iepps WHERE inspecteur_id = ?`).bind(userId).first();
const adhesionIepp = (env, userId) => env.DB.prepare(`SELECT m.*, i.nom AS iepp_nom, i.drena AS iepp_drena, i.inspecteur_id, COALESCE(u.nom, u.name) AS inspecteur_nom
  FROM iepp_membres m JOIN iepps i ON i.id = m.iepp_id LEFT JOIN users u ON u.id = i.inspecteur_id WHERE m.user_id = ?`).bind(userId).first();

// L'IEPP dont ce compte voit les chiffres : la sienne (inspecteur) ou celle où il a été accepté
export async function ieppDuCompte(env, user) {
  if ((user.profil || "enseignant") !== "inspection") return null;
  const propre = await ieppDeLInspecteur(env, user.id);
  if (propre) return { iepp: propre, inspecteur: true };
  const a = await adhesionIepp(env, user.id);
  if (!a || a.statut !== "accepte") return null;
  return { iepp: await env.DB.prepare(`SELECT * FROM iepps WHERE id = ?`).bind(a.iepp_id).first(), inspecteur: false, role: a.role };
}
// Ouverte : formule IEPP en cours, ou essai de l'inspecteur. Renvoie la raison (« iepp », « essai ») ou null.
export async function ouvertureIepp(env, iepp, now = Date.now()) {
  if (!iepp) return null;
  if ((iepp.acces_jusqua || 0) > now) return "iepp";
  const i = await env.DB.prepare(`SELECT essai_fin, suspendu FROM users WHERE id = ?`).bind(iepp.inspecteur_id).first();
  return i && !i.suspendu && i.essai_fin && now < i.essai_fin ? "essai" : null;
}
// Droit d'un compte « inspection » : imprimer les fiches des écoles de la circonscription quand l'IEPP est ouverte
export async function droitInspection(env, user, now = Date.now()) {
  if (user.suspendu) return null;
  const x = await ieppDuCompte(env, user);
  return x ? ouvertureIepp(env, x.iepp, now) : null;
}

// Droit d'impression d'un conseiller pédagogique (bulletins de visite, fiches des écoles de son secteur)
export async function droitConseiller(env, user, now = Date.now()) {
  if (user.suspendu || (user.profil || "enseignant") !== "conseiller") return null;
  if (user.cgu_at && user.cgu_at < LANCEMENT_FORMULES_INSPECTION && now < FIN_GRATUITE_CONSEILLERS) return "conseiller-gratuit";
  if ((user.conseiller_jusqua || 0) > now) return "espace-conseiller";
  // Cadeau de Noël : impression gratuite pour tous les conseillers jusqu'au 6 janvier 2027 inclus (src/promo.js)
  if (promoActive(now)) return "noel";
  const s = await secteurDuConseiller(env, user.id);
  if (s) {
    const r = await env.DB.prepare(`SELECT i.* FROM iepp_secteurs x JOIN iepps i ON i.id = x.iepp_id WHERE x.secteur_id = ? AND x.statut = 'accepte'`).bind(s.id).first();
    if (r && (r.acces_jusqua || 0) > now) return "iepp";
  }
  return user.essai_fin && now < user.essai_fin ? "essai" : null;
}

// ---------- Ce que voit le compte ----------
async function secteursDeLIepp(env, iepp) {
  const { results } = await env.DB.prepare(`SELECT x.id, x.statut, x.demande_le, x.accepte_le, s.id AS secteur_id, s.nom, s.drena, s.iepp, s.conseiller_id,
      COALESCE(c.nom, c.name) AS conseiller_nom
    FROM iepp_secteurs x JOIN secteurs s ON s.id = x.secteur_id LEFT JOIN users c ON c.id = s.conseiller_id
    WHERE x.iepp_id = ? ORDER BY x.statut DESC, s.nom COLLATE NOCASE`).bind(iepp.id).all();
  return results;
}
async function vueIepp(env, iepp, inspecteur, now = Date.now()) {
  const secteurs = await secteursDeLIepp(env, iepp);
  const v = { id: iepp.id, nom: iepp.nom, drena: iepp.drena, creeLe: iepp.cree_le, accesJusqua: iepp.acces_jusqua || null, ouverte: await ouvertureIepp(env, iepp, now) };
  const s = (r) => ({ id: r.id, nom: r.nom, iepp: r.iepp, drena: r.drena, conseiller: r.conseiller_nom || "", demandeLe: r.demande_le, accepteLe: r.accepte_le });
  v.secteurs = secteurs.filter((r) => r.statut === "accepte").map(s);
  if (!inspecteur) return v;
  const { results } = await env.DB.prepare(`SELECT m.id, m.role, m.statut, m.demande_le, m.accepte_le, COALESCE(u.nom, u.name) AS nom
    FROM iepp_membres m JOIN users u ON u.id = m.user_id WHERE m.iepp_id = ? ORDER BY m.statut DESC, nom COLLATE NOCASE`).bind(iepp.id).all();
  const m = (r) => ({ id: r.id, nom: r.nom || "Membre", role: r.role, roleNom: ROLES_IEPP[r.role] || "Membre", demandeLe: r.demande_le, accepteLe: r.accepte_le });
  return { ...v, code: iepp.code, demandesSecteurs: secteurs.filter((r) => r.statut === "en_attente").map(s),
    membres: results.filter((r) => r.statut === "accepte").map(m), demandes: results.filter((r) => r.statut === "en_attente").map(m) };
}
export async function vueMonIepp(env, user) {
  const roles = Object.entries(ROLES_IEPP).map(([k, nom]) => ({ k, nom }));
  const propre = await ieppDeLInspecteur(env, user.id);
  if (propre) return { profil: "inspection", inspecteur: true, iepp: await vueIepp(env, propre, true), adhesion: null, roles, examens: true, maxExamens: MAX_SERVICE_EXAMENS };
  const a = await adhesionIepp(env, user.id);
  const adhesion = a && { statut: a.statut, role: a.role, roleNom: ROLES_IEPP[a.role] || "Membre", demandeLe: a.demande_le, accepteLe: a.accepte_le,
    iepp: { nom: a.iepp_nom, drena: a.iepp_drena, inspecteur: a.inspecteur_nom || "" } };
  let iepp = null;
  if (a && a.statut === "accepte") iepp = await vueIepp(env, await env.DB.prepare(`SELECT * FROM iepps WHERE id = ?`).bind(a.iepp_id).first(), false);
  return { profil: "inspection", inspecteur: false, iepp, adhesion, roles, examens: !!iepp && a.role === ROLE_EXAMENS, maxExamens: MAX_SERVICE_EXAMENS };
}

// ---------- Changement de profil, suppression du compte ----------
export async function changementProfilInspection(env, user, profil, ops) {
  if ((user.profil || "enseignant") !== "inspection" || profil === "inspection") return null;
  const i = await ieppDeLInspecteur(env, user.id);
  if (i) {
    const n = await env.DB.prepare(`SELECT (SELECT COUNT(*) FROM iepp_membres WHERE iepp_id = ?1) + (SELECT COUNT(*) FROM iepp_secteurs WHERE iepp_id = ?1) AS n`).bind(i.id).first();
    if (n.n > 0) return "Votre inspection a encore des membres ou des secteurs. Retirez-les ou fermez l'inspection avant de changer de profil.";
    ops.push(env.DB.prepare(`DELETE FROM examens_ecoles WHERE iepp_id = ?`).bind(i.id));
    ops.push(env.DB.prepare(`DELETE FROM iepps WHERE id = ?`).bind(i.id));
  }
  ops.push(env.DB.prepare(`DELETE FROM iepp_membres WHERE user_id = ?`).bind(user.id));
  return null;
}
export function opsSuppressionIepp(env, userId) {
  return [
    env.DB.prepare(`DELETE FROM iepp_membres WHERE iepp_id IN (SELECT id FROM iepps WHERE inspecteur_id = ?)`).bind(userId),
    env.DB.prepare(`DELETE FROM iepp_secteurs WHERE iepp_id IN (SELECT id FROM iepps WHERE inspecteur_id = ?)`).bind(userId),
    env.DB.prepare(`DELETE FROM examens_ecoles WHERE iepp_id IN (SELECT id FROM iepps WHERE inspecteur_id = ?)`).bind(userId),
    env.DB.prepare(`DELETE FROM iepps WHERE inspecteur_id = ?`).bind(userId),
    env.DB.prepare(`DELETE FROM iepp_membres WHERE user_id = ?`).bind(userId),
    // Le secteur du conseiller supprimé quitte l'IEPP
    env.DB.prepare(`DELETE FROM iepp_secteurs WHERE secteur_id IN (SELECT id FROM secteurs WHERE conseiller_id = ?)`).bind(userId),
  ];
}
export const opRetirerSecteurDeLIepp = (env, secteurId) => env.DB.prepare(`DELETE FROM iepp_secteurs WHERE secteur_id = ?`).bind(secteurId);

// ---------- Chiffres de la circonscription ----------
// Écoles vérifiées des secteurs acceptés (secteur « reconnu » : au moins 2 écoles vérifiées, comme pour le conseiller)
async function ecolesDuSecteur(env, secteurId) {
  const { results } = await env.DB.prepare(`SELECT r.id AS rid, e.* FROM rattachements r JOIN ecoles e ON e.id = r.ecole_id
    WHERE r.secteur_id = ? AND r.statut = 'accepte' ORDER BY e.nom COLLATE NOCASE`).bind(secteurId).all();
  const out = [];
  for (const e of results) out.push({ e, verifiee: (await etatVerification(env, e)).verifiee });
  return out;
}
const zero = () => ({ G: 0, F: 0, T: 0 });
const ajouter = (a, b) => { for (const s of ["G", "F", "T"]) a[s] += b[s]; };
function resumeEcole(t) {
  const ev = t.ecole.evaluations[t.ecole.evaluations.length - 1] || null;
  return { classes: t.ecole.classes, couvertes: t.ecole.couvertes, effectif: t.ecole.effectif, enseignants: t.enseignants.length,
    niveaux: Object.fromEntries(t.niveaux.filter((n) => NIVEAUX.includes(n.niveau)).map((n) => [n.niveau, n.effectif])),
    derniere: ev ? { k: ev.k, classesNotees: ev.classesNotees, presents: ev.T.presents, admis: ev.T.admis } : null,
    fin: t.ecole.fin ? { effectif: t.ecole.fin.T.effectif, admis: t.ecole.fin.T.admis, redoublants: t.ecole.fin.T.redoublants, abandons: t.ecole.fin.T.abandons, exclus: t.ecole.fin.T.exclus } : null };
}
// Synthèse d'un secteur : chaque école vérifiée, et les totaux
async function syntheseSecteur(env, secteur, annee) {
  const liste = await ecolesDuSecteur(env, secteur.secteur_id);
  const reconnu = (await etatSecteur(env, { id: secteur.secteur_id })).reconnu;
  const ecoles = [], tot = { ecoles: 0, classes: 0, couvertes: 0, effectif: zero(), niveaux: Object.fromEntries(NIVEAUX.map((n) => [n, zero()])) };
  for (const { e, verifiee } of liste) {
    if (!verifiee || !reconnu) { ecoles.push({ id: e.rid, nom: e.nom, verifiee: false }); continue; }
    const r = resumeEcole(await tableauEcole(env, e, annee));
    ecoles.push({ id: e.rid, nom: e.nom, verifiee: true, ...r });
    tot.ecoles++; tot.classes += r.classes; tot.couvertes += r.couvertes; ajouter(tot.effectif, r.effectif);
    for (const [n, x] of Object.entries(r.niveaux)) ajouter(tot.niveaux[n], x);
  }
  return { id: secteur.id, nom: secteur.nom, conseiller: secteur.conseiller_nom || "", reconnu, ecoles, total: tot };
}
// Tableau de la circonscription : chaque secteur accepté et les totaux de l'IEPP
async function tableauIepp(env, iepp, annee) {
  const secteurs = (await secteursDeLIepp(env, iepp)).filter((r) => r.statut === "accepte");
  const out = [], tot = { secteurs: 0, ecoles: 0, classes: 0, couvertes: 0, effectif: zero(), niveaux: Object.fromEntries(NIVEAUX.map((n) => [n, zero()])) };
  for (const s of secteurs) {
    const x = await syntheseSecteur(env, s, annee);
    out.push({ id: x.id, nom: x.nom, conseiller: x.conseiller, reconnu: x.reconnu, ecolesInscrites: x.ecoles.length, ...x.total });
    tot.secteurs++; tot.ecoles += x.total.ecoles; tot.classes += x.total.classes; tot.couvertes += x.total.couvertes; ajouter(tot.effectif, x.total.effectif);
    for (const n of NIVEAUX) ajouter(tot.niveaux[n], x.total.niveaux[n]);
  }
  return { annee, secteurs: out, total: tot };
}
// Couverture de la circonscription (année en cours) : sert au prix de la formule IEPP
export async function couvertureIepp(env, iepp) {
  const t = await tableauIepp(env, iepp, anneeEnCours());
  const { classes, couvertes } = t.total;
  return { classes, couvertes, taux: classes ? couvertes / classes : null };
}

// ---------- Routes ----------
export async function routesIepp({ req, env, user, path, method, json, limite, tropDeTentatives, paiement }) {
  if (!path.startsWith("/api/iepp")) return null;
  if (!user.cgu_at) return json({ error: "Terminez d'abord votre inscription." }, 403);
  if (user.suspendu) return json({ error: "Votre compte est suspendu. Écrivez-nous sur WhatsApp." }, 403);
  if ((user.profil || "enseignant") !== "inspection")
    return json({ error: "Cette page est réservée à l'inspection (IEPP). Changez votre profil dans Mon compte." }, 403);
  const now = Date.now();
  const corps = async () => (await req.json().catch(() => null)) || {};
  const propre = await ieppDeLInspecteur(env, user.id);
  const annee = () => { const a = new URL(req.url).searchParams.get("annee"); return a && MOTIF_ANNEE.test(a) ? a : anneeEnCours(); };

  if (path === "/api/iepp" && method === "GET") return json(await vueMonIepp(env, user));

  // Créer ou modifier l'inspection (l'inspecteur)
  if (path === "/api/iepp" && (method === "POST" || method === "PUT")) {
    if (!(await limite(env, "iepp:" + user.id, 20, 600_000))) return tropDeTentatives();
    const { iepp: v, erreurs } = validerIepp(await corps());
    if (Object.keys(erreurs).length) return json({ error: "Vérifiez les champs en rouge.", erreurs }, 400);
    if (method === "POST") {
      if (propre) return json({ error: "Vous avez déjà créé votre inspection." }, 409);
      if (await adhesionIepp(env, user.id)) return json({ error: "Vous avez déjà demandé à rejoindre une inspection. Quittez-la d'abord." }, 409);
      for (let i = 0; i < 5; i++) {
        const r = await env.DB.prepare(`INSERT INTO iepps (id, inspecteur_id, nom, drena, code, cree_le) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING`)
          .bind(nouvelId("ip_"), user.id, v.nom, v.drena, nouveauCode(), now).run();
        if (r.meta.changes === 1) break;
        if (await ieppDeLInspecteur(env, user.id)) return json({ error: "Vous avez déjà créé votre inspection." }, 409);
      }
    } else {
      if (!propre) return json({ error: "Créez d'abord votre inspection." }, 404);
      await env.DB.prepare(`UPDATE iepps SET nom = ?, drena = ? WHERE id = ?`).bind(v.nom, v.drena, propre.id).run();
    }
    return json(await vueMonIepp(env, user));
  }

  // Membre de l'équipe : aperçu du code, demande, départ
  const ap = path.match(/^\/api\/iepp\/apercu\/([A-Za-z0-9%-]{4,24})$/);
  if (ap && method === "GET") {
    if (!(await limite(env, "icode:" + user.id, 20, 600_000))) return tropDeTentatives();
    let brut = ""; try { brut = decodeURIComponent(ap[1]); } catch {}
    const code = normaliserCodeIepp(brut);
    const i = code && await env.DB.prepare(`SELECT i.*, COALESCE(u.nom, u.name) AS inspecteur_nom FROM iepps i LEFT JOIN users u ON u.id = i.inspecteur_id WHERE i.code = ?`).bind(code).first();
    if (!i) return json({ error: "Aucune inspection ne correspond à ce code. Vérifiez-le auprès de l'inspecteur." }, 404);
    return json({ iepp: { nom: i.nom, drena: i.drena, inspecteur: i.inspecteur_nom || "" } });
  }
  if (path === "/api/iepp/rejoindre" && method === "POST") {
    if (!(await limite(env, "icode:" + user.id, 20, 600_000))) return tropDeTentatives();
    if (propre) return json({ error: "Vous êtes l'inspecteur de votre inspection : vous ne pouvez pas en rejoindre une autre." }, 409);
    const b = await corps();
    const role = Object.prototype.hasOwnProperty.call(ROLES_IEPP, b.role) ? b.role : null;
    if (!role) return json({ error: "Choisissez votre fonction à l'inspection.", erreurs: { role: "Choisissez votre fonction." } }, 400);
    const code = normaliserCodeIepp(b.code);
    const i = code && await env.DB.prepare(`SELECT * FROM iepps WHERE code = ?`).bind(code).first();
    if (!i) return json({ error: "Aucune inspection ne correspond à ce code. Vérifiez-le auprès de l'inspecteur." }, 404);
    const a = await adhesionIepp(env, user.id);
    if (a && a.statut === "accepte") return json({ error: `Vous êtes déjà membre de l'inspection « ${a.iepp_nom} ». Quittez-la d'abord.` }, 409);
    const n = await env.DB.prepare(`SELECT COUNT(*) AS n FROM iepp_membres WHERE iepp_id = ?`).bind(i.id).first();
    if (n.n >= MAX_MEMBRES && !(a && a.iepp_id === i.id)) return json({ error: "Cette inspection a atteint le nombre maximum de membres. Écrivez-nous sur WhatsApp." }, 409);
    await env.DB.prepare(`INSERT INTO iepp_membres (id, user_id, iepp_id, role, statut, demande_le) VALUES (?1, ?2, ?3, ?4, 'en_attente', ?5)
      ON CONFLICT(user_id) DO UPDATE SET iepp_id = ?3, role = ?4, statut = 'en_attente', demande_le = ?5, accepte_le = NULL WHERE statut = 'en_attente'`)
      .bind(nouvelId("im_"), user.id, i.id, role, now).run();
    return json(await vueMonIepp(env, user));
  }
  if (path === "/api/iepp/quitter" && method === "POST") {
    await env.DB.prepare(`DELETE FROM iepp_membres WHERE user_id = ?`).bind(user.id).run();
    return json(await vueMonIepp(env, user));
  }

  // Espace du service examens et concours (src/examens.js)
  if (path.startsWith("/api/iepp/examens")) {
    const x = await ieppDuCompte(env, user);
    return routesExamens({ req, env, user, x, path, method, json, limite, tropDeTentatives, annee: annee(), ouverte: x && await ouvertureIepp(env, x.iepp, now) });
  }

  // Chiffres : inspecteur et membres acceptés, quand l'IEPP est ouverte
  if (path === "/api/iepp/tableau" || path.startsWith("/api/iepp/secteurs/") && path.endsWith("/synthese") || path.startsWith("/api/iepp/ecoles/")) {
    if (method !== "GET") return json({ error: "Introuvable." }, 404);
    if (!(await limite(env, "tableau:" + user.id, 60, 600_000))) return tropDeTentatives();
    const x = await ieppDuCompte(env, user);
    if (!x) return json({ error: "Les chiffres s'ouvrent quand l'inspecteur a accepté votre demande." }, 403);
    if (!(await ouvertureIepp(env, x.iepp, now)))
      return json({ error: "La formule de l'inspection est terminée. L'inspecteur la renouvelle dans Mon inspection, Formule IEPP.", formule: true }, 403);
    const etab = { nom: x.iepp.nom, drena: x.iepp.drena };
    if (path === "/api/iepp/tableau") return json({ ...(await tableauIepp(env, x.iepp, annee())), etablissement: etab });
    const ms = path.match(/^\/api\/iepp\/secteurs\/(is_[a-f0-9]{20})\/synthese$/);
    if (ms) {
      const s = (await secteursDeLIepp(env, x.iepp)).find((r) => r.id === ms[1] && r.statut === "accepte");
      if (!s) return json({ error: "Ce secteur n'est plus dans l'inspection." }, 404);
      return json({ annee: annee(), ...(await syntheseSecteur(env, s, annee())), etablissement: etab });
    }
    const me = path.match(/^\/api\/iepp\/ecoles\/(rs_[a-f0-9]{20})\/tableau$/);
    if (me) {
      const e = await env.DB.prepare(`SELECT e.* FROM rattachements r JOIN ecoles e ON e.id = r.ecole_id
        JOIN iepp_secteurs x ON x.secteur_id = r.secteur_id AND x.statut = 'accepte' WHERE r.id = ? AND r.statut = 'accepte' AND x.iepp_id = ?`).bind(me[1], x.iepp.id).first();
      if (!e) return json({ error: "Cette école n'est plus dans l'inspection." }, 404);
      if (!(await etatVerification(env, e)).verifiee) return json({ error: "Les chiffres de cette école s'ouvrent quand elle est vérifiée (2 enseignants l'ont rejointe)." }, 403);
      const t = await tableauEcole(env, e, annee());
      return json({ ...t, etablissement: { id: me[1], nom: e.nom, drena: e.drena, iepp: e.iepp, secteur: e.secteur } });
    }
    return json({ error: "Introuvable." }, 404);
  }

  // ----- Le reste est réservé à l'inspecteur -----
  if (!propre) return json({ error: "Seul l'inspecteur peut faire cela." }, 403);

  // Formule IEPP : prix (réglés dans l'admin) et réduction selon la couverture des classes, calculée ici
  if (path === "/api/iepp/formule" && (method === "GET" || method === "POST")) {
    const { results } = await env.DB.prepare(`SELECT * FROM offres WHERE active = 1 AND type = 'iepp' ORDER BY duree_jours`).all();
    const couverture = await couvertureIepp(env, propre);
    const cfg = await configPaiement(env);
    if (method === "GET") {
      return json({ couverture, paliers: PALIERS_IEPP, accesJusqua: propre.acces_jusqua || null, ouverte: await ouvertureIepp(env, propre, now),
        ouvert: cfg.pret && (cfg.mode === "live" || paiement.estAdmin(user)), modeTest: cfg.mode === "sandbox",
        offres: results.map((o) => ({ id: o.id, nom: o.nom, duree: o.duree_jours, prixBase: o.prix_xof, prix: prixIepp(o.prix_xof, couverture) })) });
    }
    if (!(await limite(env, "cmd:" + user.id, 10, 600_000))) return tropDeTentatives();
    if (!user.whatsapp) return json({ error: "Terminez d'abord votre inscription." }, 400);
    const b = await corps();
    const offre = results.find((o) => o.id === b.offre);
    if (!offre) return json({ error: "Cette formule n'existe pas." }, 400);
    if (!cfg.pret || (cfg.mode === "sandbox" && !paiement.estAdmin(user))) return json({ error: paiement.MSG_PAIEMENT_INDISPO, indisponible: true }, 503);
    try {
      const c = await creerCommande(env, req, user, offre, { ieppId: propre.id, montant: prixIepp(offre.prix_xof, couverture), nom: `${offre.nom} (${propre.nom})` });
      return json({ commande: paiement.vueCommande(c), checkoutUrl: c.checkout_url });
    } catch (e) {
      console.error("paiement:creation", e.status || 0, e.code || "");
      await paiement.noterErreur(env, "paiement:creation", `SasPay ${e.status || "réseau"} ${e.code || ""}`);
      return json({ error: "Le paiement n'a pas pu démarrer. Réessayez dans un instant." }, 502);
    }
  }

  if (path === "/api/iepp/code" && method === "POST") {
    if (!(await limite(env, "iepp:" + user.id, 20, 600_000))) return tropDeTentatives();
    for (let i = 0; i < 5; i++) {
      const r = await env.DB.prepare(`UPDATE OR IGNORE iepps SET code = ? WHERE id = ?`).bind(nouveauCode(), propre.id).run();
      if (r.meta.changes === 1) break;
    }
    return json(await vueMonIepp(env, user));
  }
  if (path === "/api/iepp" && method === "DELETE") {
    const b = await corps();
    if (String(b.confirmation || "").trim().toUpperCase() !== "FERMER") return json({ error: "Tapez FERMER pour confirmer." }, 400);
    await env.DB.batch([
      env.DB.prepare(`DELETE FROM iepp_membres WHERE iepp_id = ?`).bind(propre.id),
      env.DB.prepare(`DELETE FROM iepp_secteurs WHERE iepp_id = ?`).bind(propre.id),
      env.DB.prepare(`DELETE FROM examens_ecoles WHERE iepp_id = ?`).bind(propre.id),
      env.DB.prepare(`DELETE FROM iepps WHERE id = ?`).bind(propre.id),
    ]);
    return json(await vueMonIepp(env, user));
  }
  const mm = path.match(/^\/api\/iepp\/(membres|secteurs)\/((?:im|is)_[a-f0-9]{20})\/(accepter|refuser|retirer)$/);
  if (mm && method === "POST") {
    if (!(await limite(env, "iepp:" + user.id, 100, 600_000))) return tropDeTentatives();
    const [, quoi, id, action] = mm;
    const table = quoi === "membres" ? "iepp_membres" : "iepp_secteurs";
    if (!MOTIF_ID(quoi === "membres" ? "im" : "is").test(id)) return json({ error: "Introuvable." }, 404);
    // Service examens et concours : 2 personnes au plus
    if (quoi === "membres" && action === "accepter") {
      const d = await env.DB.prepare(`SELECT role FROM iepp_membres WHERE id = ? AND iepp_id = ?`).bind(id, propre.id).first();
      if (d && d.role === ROLE_EXAMENS && (await nbServiceExamens(env, propre.id)) >= MAX_SERVICE_EXAMENS)
        return json({ error: `Le service examens et concours a déjà ${MAX_SERVICE_EXAMENS} membres. Retirez-en un avant d'accepter cette demande.` }, 409);
    }
    const r = action === "accepter"
      ? await env.DB.prepare(`UPDATE ${table} SET statut = 'accepte', accepte_le = ? WHERE id = ? AND iepp_id = ? AND statut = 'en_attente'`).bind(now, id, propre.id).run()
      : await env.DB.prepare(`DELETE FROM ${table} WHERE id = ? AND iepp_id = ? AND statut = ?`).bind(id, propre.id, action === "refuser" ? "en_attente" : "accepte").run();
    if (r.meta.changes !== 1) return json({ error: "Cette demande n'existe plus. Rechargez la page." }, 404);
    return json(await vueMonIepp(env, user));
  }
  return json({ error: "Introuvable." }, 404);
}

// ---------- Côté conseiller pédagogique (appelé depuis routesSecteur) ----------
// Rattacher son secteur à l'IEPP avec le code de l'inspecteur ; formule « espace conseiller » (impression)
export async function routesIeppConseiller({ req, env, user, secteur, path, method, json, limite, tropDeTentatives, paiement }) {
  const now = Date.now();
  const corps = async () => (await req.json().catch(() => null)) || {};
  if (path === "/api/secteur/formule" && (method === "GET" || method === "POST")) {
    const { results } = await env.DB.prepare(`SELECT * FROM offres WHERE active = 1 AND type = 'espace_conseiller' ORDER BY duree_jours`).all();
    const cfg = await configPaiement(env);
    if (method === "GET") {
      return json({ droit: await droitConseiller(env, user, now), conseillerJusqua: user.conseiller_jusqua || null, essaiFin: user.essai_fin || null,
        gratuitJusqua: user.cgu_at && user.cgu_at < LANCEMENT_FORMULES_INSPECTION ? FIN_GRATUITE_CONSEILLERS : null,
        noel: promoActive(now) ? { libelle: PROMO.libelle, finTexte: PROMO.finTexte, fin: PROMO.fin } : null,
        // Fiches des écoles : seulement quand le secteur est reconnu (2 écoles vérifiées) ; les bulletins de visite, toujours
        secteur: secteur ? { nom: secteur.nom, ...(await etatSecteur(env, secteur)) } : null,
        ouvert: cfg.pret && (cfg.mode === "live" || paiement.estAdmin(user)), modeTest: cfg.mode === "sandbox",
        offres: results.map((o) => ({ id: o.id, nom: o.nom, duree: o.duree_jours, prix: o.prix_xof })) });
    }
    if (!(await limite(env, "cmd:" + user.id, 10, 600_000))) return tropDeTentatives();
    if (!user.whatsapp) return json({ error: "Terminez d'abord votre inscription." }, 400);
    if (promoActive(now)) return json({ error: `${PROMO.libelle} : l'impression est gratuite jusqu'au ${PROMO.finTexte}. Rien à payer pour l'instant.`, noel: true }, 409);
    const choix = (await corps()).offre;
    const offre = results.find((o) => o.id === choix);
    if (!offre) return json({ error: "Cette formule n'existe pas." }, 400);
    if (!cfg.pret || (cfg.mode === "sandbox" && !paiement.estAdmin(user))) return json({ error: paiement.MSG_PAIEMENT_INDISPO, indisponible: true }, 503);
    try {
      const c = await creerCommande(env, req, user, offre);
      return json({ commande: paiement.vueCommande(c), checkoutUrl: c.checkout_url });
    } catch (e) {
      console.error("paiement:creation", e.status || 0, e.code || "");
      await paiement.noterErreur(env, "paiement:creation", `SasPay ${e.status || "réseau"} ${e.code || ""}`);
      return json({ error: "Le paiement n'a pas pu démarrer. Réessayez dans un instant." }, 502);
    }
  }
  if (!path.startsWith("/api/secteur/iepp")) return null;
  if (!secteur) return json({ error: "Créez d'abord votre secteur." }, 404);
  const ap = path.match(/^\/api\/secteur\/iepp\/apercu\/([A-Za-z0-9%-]{4,24})$/);
  if (ap && method === "GET") {
    if (!(await limite(env, "icode:" + user.id, 20, 600_000))) return tropDeTentatives();
    let brut = ""; try { brut = decodeURIComponent(ap[1]); } catch {}
    const code = normaliserCodeIepp(brut);
    const i = code && await env.DB.prepare(`SELECT i.*, COALESCE(u.nom, u.name) AS inspecteur_nom FROM iepps i LEFT JOIN users u ON u.id = i.inspecteur_id WHERE i.code = ?`).bind(code).first();
    if (!i) return json({ error: "Aucune inspection ne correspond à ce code. Vérifiez-le auprès de l'inspecteur." }, 404);
    return json({ iepp: { nom: i.nom, drena: i.drena, inspecteur: i.inspecteur_nom || "" } });
  }
  if (path === "/api/secteur/iepp" && method === "POST") {
    if (!(await limite(env, "icode:" + user.id, 20, 600_000))) return tropDeTentatives();
    const code = normaliserCodeIepp((await corps()).code);
    const i = code && await env.DB.prepare(`SELECT * FROM iepps WHERE code = ?`).bind(code).first();
    if (!i) return json({ error: "Aucune inspection ne correspond à ce code. Vérifiez-le auprès de l'inspecteur." }, 404);
    const a = await rattachementIepp(env, secteur.id);
    if (a && a.statut === "accepte") return json({ error: `Votre secteur est déjà dans l'inspection « ${a.iepp_nom} ». Quittez-la d'abord.` }, 409);
    const n = await env.DB.prepare(`SELECT COUNT(*) AS n FROM iepp_secteurs WHERE iepp_id = ?`).bind(i.id).first();
    if (n.n >= MAX_SECTEURS && !(a && a.iepp_id === i.id)) return json({ error: "Cette inspection a atteint le nombre maximum de secteurs. Écrivez-nous sur WhatsApp." }, 409);
    await env.DB.prepare(`INSERT INTO iepp_secteurs (id, secteur_id, iepp_id, statut, demande_le) VALUES (?1, ?2, ?3, 'en_attente', ?4)
      ON CONFLICT(secteur_id) DO UPDATE SET iepp_id = ?3, statut = 'en_attente', demande_le = ?4, accepte_le = NULL WHERE statut = 'en_attente'`)
      .bind(nouvelId("is_"), secteur.id, i.id, now).run();
    return "vue";
  }
  if (path === "/api/secteur/iepp/quitter" && method === "POST") {
    await opRetirerSecteurDeLIepp(env, secteur.id).run();
    return "vue";
  }
  return json({ error: "Introuvable." }, 404);
}
export const rattachementIepp = (env, secteurId) => env.DB.prepare(`SELECT x.*, i.nom AS iepp_nom, i.drena AS iepp_drena, COALESCE(u.nom, u.name) AS inspecteur_nom
  FROM iepp_secteurs x JOIN iepps i ON i.id = x.iepp_id LEFT JOIN users u ON u.id = i.inspecteur_id WHERE x.secteur_id = ?`).bind(secteurId).first();
export const vueRattachementIepp = (r) => r && ({ statut: r.statut, demandeLe: r.demande_le, accepteLe: r.accepte_le,
  iepp: { nom: r.iepp_nom, drena: r.iepp_drena, inspecteur: r.inspecteur_nom || "" } });
