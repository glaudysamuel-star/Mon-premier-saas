// Fichéo — version 3, étape 1 : profils et écoles.
// Un directeur crée son école et reçoit un code ; un enseignant tape ce code pour demander à rejoindre l'école ;
// le directeur accepte ou refuse. L'école est « vérifiée » dès que 2 enseignants (numéros WhatsApp différents
// de celui du directeur et entre eux) l'ont rejointe, ou si l'admin l'a vérifiée à la main.
// Tout est décidé ici, par le serveur : le navigateur ne fait qu'afficher.

import { prixEffectif } from "./promo.js";
import { tableauEcole, anneeEnCours, MOTIF_ANNEE } from "./synthese.js";
import { finAnneeScolaire, MIN_CLASSES_ECOLE, MAX_CLASSES_ECOLE } from "./carnet.js";
import { configPaiement, creerCommande } from "./paiement.js";
import { changementProfilInspection } from "./iepp.js";
import { rattachementDe, vueRattachement, routesSecteurDirecteur, changementProfilConseiller, opsSuppressionSecteur, opRetirerEcoleDuSecteur } from "./secteurs.js";

export const PROFILS = ["enseignant", "directeur", "conseiller", "inspection", "parent"];
// Type d'école de l'enseignant et du directeur ; celui d'une école est celui de son directeur
export const TYPES_ECOLE = ["public", "prive"];
export const SEUIL_VERIFICATION = 2;
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // sans 0/O, 1/I/L : se lit et se dicte sans erreur
export const MOTIF_CODE_ECOLE = /^EC-[A-HJKMNP-Z2-9]{6}$/;
const MAX_MEMBRES = 200;

export function normaliserCodeEcole(v) {
  const t = String(v || "").toUpperCase().replace(/[\s.\-_]/g, "");
  const c = t.startsWith("EC") ? t.slice(2) : t;
  const code = "EC-" + c;
  return MOTIF_CODE_ECOLE.test(code) ? code : null;
}
function nouveauCode() {
  const o = crypto.getRandomValues(new Uint8Array(6));
  return "EC-" + Array.from(o, (x) => ALPHABET[x % ALPHABET.length]).join("");
}
const nouvelId = (p) => p + Array.from(crypto.getRandomValues(new Uint8Array(10)), (x) => x.toString(16).padStart(2, "0")).join("");

// Nom, DRENA, inspection, secteur de l'école
export function validerEcole(b) {
  const t = (v) => String(v || "").replace(/\s+/g, " ").trim();
  // Ordre d'enseignement (28/12/2026) : le préscolaire a sa direction à part, séparée du primaire
  const e = { nom: t(b.nom), drena: t(b.drena), iepp: t(b.iepp), secteur: t(b.secteur), ordre: b.ordre === "prescolaire" ? "prescolaire" : "primaire" };
  const erreurs = {};
  const bad = (v, min, max) => v.length < min || v.length > max || /[<>{}]/.test(v);
  if (bad(e.nom, 3, 80)) erreurs.nom = "Indiquez le nom de l'école (ex. EPP Les Flamboyants).";
  if (bad(e.drena, 2, 60)) erreurs.drena = "Indiquez la DRENA (ex. Divo).";
  if (bad(e.iepp, 2, 60)) erreurs.iepp = "Indiquez l'inspection (ex. Divo 3).";
  if (bad(e.secteur, 2, 60)) erreurs.secteur = "Indiquez le secteur pédagogique (ex. Boudoukou).";
  return { ecole: e, erreurs };
}

export const ecoleDuDirecteur = (env, userId) => env.DB.prepare(`SELECT * FROM ecoles WHERE directeur_id = ?`).bind(userId).first();
export const adhesionDe = (env, userId) => env.DB.prepare(
  `SELECT m.*, e.nom AS ecole_nom, e.iepp AS ecole_iepp, e.drena AS ecole_drena, e.secteur AS ecole_secteur, e.directeur_id, e.verif_admin,
     COALESCE(d.nom, d.name) AS directeur_nom
   FROM membres m JOIN ecoles e ON e.id = m.ecole_id LEFT JOIN users d ON d.id = e.directeur_id WHERE m.user_id = ?`).bind(userId).first();

// Nombre d'enseignants qui comptent pour la vérification : acceptés, inscrits, numéros WhatsApp tous différents et différents du directeur
export async function compteVerification(env, ecole) {
  const r = await env.DB.prepare(`SELECT COUNT(DISTINCT u.whatsapp) AS n FROM membres m JOIN users u ON u.id = m.user_id
    WHERE m.ecole_id = ?1 AND m.statut = 'accepte' AND u.cgu_at IS NOT NULL AND u.whatsapp IS NOT NULL
      AND u.whatsapp IS NOT (SELECT whatsapp FROM users WHERE id = ?2)`).bind(ecole.id, ecole.directeur_id).first();
  return r ? r.n : 0;
}
// « oui » ou « non » posé par l'admin l'emporte ; sinon, vérifiée à partir de 2 enseignants
export async function etatVerification(env, ecole) {
  const n = await compteVerification(env, ecole);
  const verifiee = ecole.verif_admin === "oui" ? true : ecole.verif_admin === "non" ? false : n >= SEUIL_VERIFICATION;
  return { verifiee, enseignants: n, seuil: SEUIL_VERIFICATION, parAdmin: ecole.verif_admin || null };
}

// Ce que voit le directeur de son école (jamais l'identifiant interne d'un compte : un identifiant d'adhésion)
async function vueEcoleDirecteur(env, ecole) {
  const { results } = await env.DB.prepare(`SELECT m.id, m.statut, m.demande_le, m.accepte_le, COALESCE(u.nom, u.name) AS nom
    FROM membres m JOIN users u ON u.id = m.user_id WHERE m.ecole_id = ? ORDER BY m.statut DESC, nom COLLATE NOCASE`).bind(ecole.id).all();
  const m = (r) => ({ id: r.id, nom: r.nom || "Enseignant", demandeLe: r.demande_le, accepteLe: r.accepte_le });
  return {
    id: ecole.id, nom: ecole.nom, drena: ecole.drena, iepp: ecole.iepp, secteur: ecole.secteur, code: ecole.code, creeLe: ecole.cree_le,
    ordre: ecole.ordre === "prescolaire" ? "prescolaire" : "primaire",
    espaceJusqua: ecole.espace_jusqua || null,
    rattachement: vueRattachement(await rattachementDe(env, ecole.id)) || null,
    verification: await etatVerification(env, ecole),
    enseignants: results.filter((r) => r.statut === "accepte").map(m),
    demandes: results.filter((r) => r.statut === "en_attente").map(m),
    personnel: await personnelDe(env, ecole.id),
  };
}
// Liste du personnel (28/12/2026) : statut calculé par le serveur — « membre » (a rejoint l'école), « inscrit » (a un compte Fichéo avec ce numéro), « invite »
export const MAX_PERSONNEL = 80;
async function personnelDe(env, ecoleId) {
  const { results } = await env.DB.prepare(`SELECT p.id, p.nom, p.classe, p.whatsapp,
      EXISTS (SELECT 1 FROM users u JOIN membres m ON m.user_id = u.id WHERE u.whatsapp = p.whatsapp AND m.ecole_id = p.ecole_id AND m.statut = 'accepte') AS membre,
      EXISTS (SELECT 1 FROM users u WHERE u.whatsapp = p.whatsapp AND u.cgu_at IS NOT NULL) AS inscrit
    FROM personnel p WHERE p.ecole_id = ? ORDER BY p.nom COLLATE NOCASE`).bind(ecoleId).all();
  return results.map((r) => ({ id: r.id, nom: r.nom, classe: r.classe || "", whatsapp: r.whatsapp || "", statut: r.membre ? "membre" : r.inscrit ? "inscrit" : "invite" }));
}
// Écoles qui ont mis ce numéro dans leur liste du personnel (côté enseignant)
async function invitationsDe(env, user) {
  if (!user.whatsapp) return [];
  const { results } = await env.DB.prepare(`SELECT p.id, e.nom, COALESCE(d.nom, d.name) AS directeur FROM personnel p JOIN ecoles e ON e.id = p.ecole_id
    LEFT JOIN users d ON d.id = e.directeur_id WHERE p.whatsapp = ? AND e.directeur_id <> ? LIMIT 5`).bind(user.whatsapp, user.id).all();
  return results.map((r) => ({ id: r.id, ecole: r.nom, directeur: r.directeur || "" }));
}
export function validerPersonnel(b, normaliserWhatsapp, pays) {
  const t = (v) => String(v || "").replace(/\s+/g, " ").trim();
  const p = { nom: t(b.nom), classe: t(b.classe), whatsapp: null }, erreurs = {};
  if (p.nom.length < 2 || p.nom.length > 80 || /[<>{}]/.test(p.nom)) erreurs.nom = "Indiquez le nom de l'enseignant (ex. KOUADIO Marie).";
  if (p.classe.length > 40 || /[<>{}]/.test(p.classe)) erreurs.classe = "Indiquez la classe tenue (ex. CE1 A), 40 caractères au plus.";
  if (t(b.whatsapp)) { p.whatsapp = normaliserWhatsapp(t(b.whatsapp), pays); if (!p.whatsapp) erreurs.whatsapp = "Numéro WhatsApp incorrect (ex. 07 01 02 03 04)."; }
  return { p, erreurs };
}
const vueAdhesion = (a) => a && ({ statut: a.statut, demandeLe: a.demande_le, accepteLe: a.accepte_le,
  ecole: { nom: a.ecole_nom, iepp: a.ecole_iepp, drena: a.ecole_drena, secteur: a.ecole_secteur, directeur: a.directeur_nom || "" } });

export async function vueMonEcole(env, user) {
  const profil = PROFILS.includes(user.profil) ? user.profil : "enseignant";
  if (profil === "directeur") {
    const e = await ecoleDuDirecteur(env, user.id);
    return { profil, ecole: e ? await vueEcoleDirecteur(env, e) : null, adhesion: null };
  }
  const a = await adhesionDe(env, user.id);
  return { profil, ecole: null, adhesion: vueAdhesion(a), invitations: profil === "enseignant" && !(a && a.statut === "accepte") ? await invitationsDe(env, user) : [] };
}

// Changement de profil (inscription ou Mon compte) : renvoie un message d'erreur, ou null si c'est possible.
// Les opérations à faire en même temps sont ajoutées à `ops`.
export async function changementProfil(env, user, profil, ops) {
  const ancien = user.profil || "enseignant";
  if (profil === ancien) return null;
  if (ancien === "directeur") {
    const e = await ecoleDuDirecteur(env, user.id);
    if (e) {
      const n = await env.DB.prepare(`SELECT COUNT(*) AS n FROM membres WHERE ecole_id = ?`).bind(e.id).first();
      if (n.n > 0) return "Votre école a encore des enseignants ou des demandes. Retirez-les ou fermez l'école avant de changer de profil.";
      ops.push(opRetirerEcoleDuSecteur(env, e.id), env.DB.prepare(`DELETE FROM ecoles WHERE id = ?`).bind(e.id));
    }
  }
  const c = await changementProfilConseiller(env, user, profil, ops);
  if (c) return c;
  const ci = await changementProfilInspection(env, user, profil, ops);
  if (ci) return ci;
  if (profil === "directeur" || profil === "conseiller" || profil === "inspection" || profil === "parent") {
    const a = await adhesionDe(env, user.id);
    if (a) return `Vous êtes membre de l'école « ${a.ecole_nom} ». Quittez d'abord cette école (Mon compte, Mon école).`;
  }
  return null;
}

// Suppression du compte : son école (s'il est directeur, avec toutes les adhésions) et ses adhésions
export function opsSuppressionEcole(env, userId) {
  return [
    ...opsSuppressionSecteur(env, userId),
    env.DB.prepare(`DELETE FROM membres WHERE ecole_id IN (SELECT id FROM ecoles WHERE directeur_id = ?)`).bind(userId),
    env.DB.prepare(`DELETE FROM personnel WHERE ecole_id IN (SELECT id FROM ecoles WHERE directeur_id = ?)`).bind(userId),
    env.DB.prepare(`DELETE FROM ecoles WHERE directeur_id = ?`).bind(userId),
    env.DB.prepare(`DELETE FROM membres WHERE user_id = ?`).bind(userId),
    // Espace Parents (src/parents.js) : ses liens de parent et les codes de ses classes
    env.DB.prepare(`DELETE FROM absences_parents WHERE lien_id IN (SELECT id FROM liens_parents WHERE parent_id = ?) OR classe_id IN (SELECT id FROM classes WHERE user_id = ?)`).bind(userId, userId),
    env.DB.prepare(`DELETE FROM liens_parents WHERE parent_id = ? OR classe_id IN (SELECT id FROM classes WHERE user_id = ?)`).bind(userId, userId),
    env.DB.prepare(`DELETE FROM codes_parents WHERE enseignant_id = ?`).bind(userId),
  ];
}

export async function routesEcole({ req, env, user, path, method, json, limite, tropDeTentatives, paiement, normaliserWhatsapp }) {
  if (!path.startsWith("/api/ecole")) return null;
  if (!user.cgu_at) return json({ error: "Terminez d'abord votre inscription." }, 403);
  if (user.suspendu) return json({ error: "Votre compte est suspendu. Écrivez-nous sur WhatsApp." }, 403);
  const profil = user.profil || "enseignant";
  const now = Date.now();
  const corps = async () => (await req.json().catch(() => null)) || {};

  if (path === "/api/ecole" && method === "GET") return json(await vueMonEcole(env, user));

  // ---------- Côté enseignant ----------
  // Aperçu d'une école avant de demander à la rejoindre (le code seul ne révèle que le nom de l'école et du directeur)
  const ap = path.match(/^\/api\/ecole\/apercu\/([A-Za-z0-9%-]{4,24})$/);
  if (ap && method === "GET") {
    if (!(await limite(env, "ecode:" + user.id, 20, 600_000))) return tropDeTentatives();
    let brut = ""; try { brut = decodeURIComponent(ap[1]); } catch {}
    const code = normaliserCodeEcole(brut);
    const e = code && await env.DB.prepare(`SELECT e.*, COALESCE(d.nom, d.name) AS directeur_nom FROM ecoles e LEFT JOIN users d ON d.id = e.directeur_id WHERE e.code = ?`).bind(code).first();
    if (!e) return json({ error: "Aucune école ne correspond à ce code. Vérifiez-le auprès de votre directeur." }, 404);
    return json({ ecole: { nom: e.nom, iepp: e.iepp, drena: e.drena, secteur: e.secteur, directeur: e.directeur_nom || "", verifiee: (await etatVerification(env, e)).verifiee } });
  }

  if (path === "/api/ecole/rejoindre" && method === "POST") {
    if (!(await limite(env, "ecode:" + user.id, 20, 600_000))) return tropDeTentatives();
    if (profil !== "enseignant") return json({ error: "Seul un compte enseignant peut rejoindre une école. Changez votre profil dans Mon compte." }, 409);
    const code = normaliserCodeEcole((await corps()).code);
    const e = code && await env.DB.prepare(`SELECT * FROM ecoles WHERE code = ?`).bind(code).first();
    if (!e) return json({ error: "Aucune école ne correspond à ce code. Vérifiez-le auprès de votre directeur." }, 404);
    if (e.directeur_id === user.id) return json({ error: "C'est le code de votre propre école." }, 409);
    const a = await adhesionDe(env, user.id);
    if (a && a.statut === "accepte") return json({ error: `Vous êtes déjà membre de l'école « ${a.ecole_nom} ». Quittez-la d'abord.` }, 409);
    const n = await env.DB.prepare(`SELECT COUNT(*) AS n FROM membres WHERE ecole_id = ?`).bind(e.id).first();
    if (n.n >= MAX_MEMBRES && !(a && a.ecole_id === e.id)) return json({ error: "Cette école a atteint le nombre maximum de membres. Écrivez-nous sur WhatsApp." }, 409);
    // Une demande en attente ailleurs est remplacée par la nouvelle. Si le directeur a mis ce numéro dans sa liste du personnel, l'enseignant est accepté tout de suite.
    const liste = user.whatsapp && await env.DB.prepare(`SELECT 1 FROM personnel WHERE ecole_id = ? AND whatsapp = ?`).bind(e.id, user.whatsapp).first();
    await rejoindre(env, user.id, e.id, liste ? "accepte" : "en_attente", now);
    return json(await vueMonEcole(env, user));
  }

  // Invitation de la liste du personnel : l'enseignant dont le numéro WhatsApp est dans la liste rejoint l'école d'un geste (sans attendre le directeur)
  const iv = path.match(/^\/api\/ecole\/invitations\/(pe_[a-f0-9]{20})\/accepter$/);
  if (iv && method === "POST") {
    if (!(await limite(env, "ecode:" + user.id, 20, 600_000))) return tropDeTentatives();
    if (profil !== "enseignant") return json({ error: "Seul un compte enseignant peut rejoindre une école. Changez votre profil dans Mon compte." }, 409);
    const p = user.whatsapp && await env.DB.prepare(`SELECT p.ecole_id, e.directeur_id, e.nom FROM personnel p JOIN ecoles e ON e.id = p.ecole_id WHERE p.id = ? AND p.whatsapp = ?`).bind(iv[1], user.whatsapp).first();
    if (!p || p.directeur_id === user.id) return json({ error: "Cette invitation n'existe plus. Demandez le code de l'école à votre directeur." }, 404);
    const a = await adhesionDe(env, user.id);
    if (a && a.statut === "accepte") return json({ error: `Vous êtes déjà membre de l'école « ${a.ecole_nom} ». Quittez-la d'abord.` }, 409);
    const n = await env.DB.prepare(`SELECT COUNT(*) AS n FROM membres WHERE ecole_id = ?`).bind(p.ecole_id).first();
    if (n.n >= MAX_MEMBRES) return json({ error: "Cette école a atteint le nombre maximum de membres. Écrivez-nous sur WhatsApp." }, 409);
    await rejoindre(env, user.id, p.ecole_id, "accepte", now);
    return json(await vueMonEcole(env, user));
  }

  if (path === "/api/ecole/quitter" && method === "POST") {
    await env.DB.prepare(`DELETE FROM membres WHERE user_id = ?`).bind(user.id).run();
    return json(await vueMonEcole(env, user));
  }

  // ---------- Côté directeur ----------
  if (profil !== "directeur") return json({ error: "Cette page est réservée aux directeurs d'école. Changez votre profil dans Mon compte." }, 403);
  const ecole = await ecoleDuDirecteur(env, user.id);

  if (path === "/api/ecole" && (method === "POST" || method === "PUT")) {
    if (!(await limite(env, "ecole:" + user.id, 20, 600_000))) return tropDeTentatives();
    const { ecole: v, erreurs } = validerEcole(await corps());
    if (Object.keys(erreurs).length) return json({ error: "Vérifiez les champs en rouge.", erreurs }, 400);
    if (method === "POST") {
      if (ecole) return json({ error: "Vous avez déjà une école." }, 409);
      for (let i = 0; i < 5; i++) {
        const r = await env.DB.prepare(`INSERT INTO ecoles (id, directeur_id, nom, drena, iepp, secteur, code, cree_le, ordre) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT DO NOTHING`).bind(nouvelId("ec_"), user.id, v.nom, v.drena, v.iepp, v.secteur, nouveauCode(), now, v.ordre).run();
        if (r.meta.changes === 1) break;
        if (await ecoleDuDirecteur(env, user.id)) return json({ error: "Vous avez déjà une école." }, 409);
      }
    } else {
      if (!ecole) return json({ error: "Créez d'abord votre école." }, 404);
      await env.DB.prepare(`UPDATE ecoles SET nom = ?, drena = ?, iepp = ?, secteur = ?, ordre = ? WHERE id = ?`).bind(v.nom, v.drena, v.iepp, v.secteur, v.ordre, ecole.id).run();
    }
    return json(await vueMonEcole(env, user));
  }

  if (!ecole) return json({ error: "Créez d'abord votre école." }, 404);

  // Version 3, étape 5 : rattacher l'école au secteur d'un conseiller pédagogique
  const rs = await routesSecteurDirecteur({ env, user, ecole, path, method, json, limite, tropDeTentatives, corps });
  if (rs === "vue") return json(await vueMonEcole(env, user));
  if (rs) return rs;

  // Tableau de bord : chiffres des classes partagées, seulement pour une école vérifiée
  if (path === "/api/ecole/tableau" && method === "GET") {
    if (!(await limite(env, "tableau:" + user.id, 60, 600_000))) return tropDeTentatives();
    const verification = await etatVerification(env, ecole);
    if (!verification.verifiee) return json({ error: `Le tableau de bord s'ouvre quand votre école est vérifiée : ${SEUIL_VERIFICATION} enseignants doivent l'avoir rejointe.`, verification }, 403);
    const a = new URL(req.url).searchParams.get("annee");
    const t = await tableauEcole(env, ecole, a && MOTIF_ANNEE.test(a) ? a : anneeEnCours());
    return json({ ...t, etablissement: { id: ecole.id, nom: ecole.nom, drena: ecole.drena, iepp: ecole.iepp, secteur: ecole.secteur, ordre: ecole.ordre === "prescolaire" ? "prescolaire" : "primaire" } });
  }

  // ---------- Version 3, étape 4 : formule école et espace directeur ----------
  // Ce que le directeur peut payer : prix (réglés dans l'admin), enseignants acceptés et s'ils sont déjà couverts cette année.
  // On ne montre pas la date d'abonnement d'un enseignant, seulement « déjà couvert jusqu'au 31 août ».
  if (path === "/api/ecole/formule" && method === "GET") {
    const offres = await offresEcole(env);
    const cfg = await configPaiement(env);
    const fin = finAnneeScolaire(now);
    const { results } = await env.DB.prepare(`SELECT m.id, COALESCE(u.nom, u.name) AS nom, u.abonne_jusqua FROM membres m JOIN users u ON u.id = m.user_id
      WHERE m.ecole_id = ? AND m.statut = 'accepte' ORDER BY nom COLLATE NOCASE`).bind(ecole.id).all();
    return json({
      // Prix par classe : celui de la promotion en cours s'il y en a une (src/promo.js), le prix normal pour l'afficher barré
      prixClasse: offres.ecole ? prixEffectif(offres.ecole).prix : null, prixClasseNormal: offres.ecole ? prixEffectif(offres.ecole).prixNormal : null, prixEspace: offres.directeur ? offres.directeur.prix_xof : null,
      minClasses: MIN_CLASSES_ECOLE, finAnnee: fin, espaceJusqua: ecole.espace_jusqua || null,
      verifiee: (await etatVerification(env, ecole)).verifiee,
      ouvert: cfg.pret && (cfg.mode === "live" || paiement.estAdmin(user)), modeTest: cfg.mode === "sandbox",
      enseignants: results.map((r) => ({ id: r.id, nom: r.nom || "Enseignant", couvert: (r.abonne_jusqua || 0) >= fin })),
      moi: { couvert: (user.abonne_jusqua || 0) >= fin },
    });
  }
  if (path === "/api/ecole/formule" && method === "POST") {
    if (!(await limite(env, "cmd:" + user.id, 10, 600_000))) return tropDeTentatives();
    if (!user.whatsapp) return json({ error: "Terminez d'abord votre inscription." }, 400);
    const b = await corps();
    const offres = await offresEcole(env);
    const offre = b.offre === "ecole" ? offres.ecole : b.offre === "directeur" ? offres.directeur : null;
    if (!offre) return json({ error: "Cette formule n'existe pas." }, 400);
    if (!(await etatVerification(env, ecole)).verifiee)
      return json({ error: `Votre école doit d'abord être vérifiée : ${SEUIL_VERIFICATION} enseignants doivent l'avoir rejointe.` }, 403);
    const cfg = await configPaiement(env);
    if (!cfg.pret || (cfg.mode === "sandbox" && !paiement.estAdmin(user))) return json({ error: paiement.MSG_PAIEMENT_INDISPO, indisponible: true }, 503);
    let extra = { ecoleId: ecole.id };
    if (offre.type === "ecole") {
      // Les enseignants couverts : seulement des membres acceptés de CETTE école (identifiants d'adhésion « mb_… »)
      const brut = b.enseignants == null ? [] : b.enseignants;
      if (!Array.isArray(brut) || brut.length > MAX_CLASSES_ECOLE || !brut.every((x) => typeof x === "string" && /^mb_[a-f0-9]{20}$/.test(x)))
        return json({ error: "La liste des enseignants est invalide. Rechargez la page." }, 400);
      const ids = [...new Set(brut)];
      const membres = ids.length ? (await env.DB.prepare(`SELECT id, user_id FROM membres WHERE ecole_id = ? AND statut = 'accepte' AND id IN (${ids.map(() => "?").join(", ")})`)
        .bind(ecole.id, ...ids).all()).results : [];
      if (membres.length !== ids.length) return json({ error: "La liste des enseignants a changé. Rechargez la page." }, 409);
      const beneficiaires = membres.map((m) => m.user_id).sort();
      if (b.moi === true) beneficiaires.unshift(user.id);
      const n = beneficiaires.length;
      if (n < MIN_CLASSES_ECOLE) return json({ error: `La formule école commence à ${MIN_CLASSES_ECOLE} classes. Pour vous seul, choisissez l'espace directeur.` }, 400);
      extra = { ...extra, montant: prixEffectif(offre).prix * n, classes: n, beneficiaires: JSON.stringify(beneficiaires), nom: `${offre.nom} (${n} classes)` };
    }
    try {
      const c = await creerCommande(env, req, user, offre, extra);
      return json({ commande: paiement.vueCommande(c), checkoutUrl: c.checkout_url });
    } catch (e) {
      console.error("paiement:creation", e.status || 0, e.code || "");
      await paiement.noterErreur(env, "paiement:creation", `SasPay ${e.status || "réseau"} ${e.code || ""}`);
      return json({ error: "Le paiement n'a pas pu démarrer. Réessayez dans un instant." }, 502);
    }
  }

  // Nouveau code (si l'ancien a circulé trop largement) : les membres restent, l'ancien code ne marche plus
  if (path === "/api/ecole/code" && method === "POST") {
    if (!(await limite(env, "ecole:" + user.id, 20, 600_000))) return tropDeTentatives();
    for (let i = 0; i < 5; i++) {
      const r = await env.DB.prepare(`UPDATE OR IGNORE ecoles SET code = ? WHERE id = ?`).bind(nouveauCode(), ecole.id).run();
      if (r.meta.changes === 1) break;
    }
    return json(await vueMonEcole(env, user));
  }

  // Fermer l'école : toutes les adhésions sont supprimées
  if (path === "/api/ecole" && method === "DELETE") {
    const b = await corps();
    if (String(b.confirmation || "").trim().toUpperCase() !== "FERMER") return json({ error: "Tapez FERMER pour confirmer." }, 400);
    await env.DB.batch([
      opRetirerEcoleDuSecteur(env, ecole.id),
      env.DB.prepare(`DELETE FROM membres WHERE ecole_id = ?`).bind(ecole.id),
      env.DB.prepare(`DELETE FROM personnel WHERE ecole_id = ?`).bind(ecole.id),
      env.DB.prepare(`DELETE FROM ecoles WHERE id = ?`).bind(ecole.id),
    ]);
    return json(await vueMonEcole(env, user));
  }

  // Liste du personnel : ajouter, modifier, retirer une ligne
  if (path === "/api/ecole/personnel" && method === "POST") {
    if (!(await limite(env, "ecole:" + user.id, 100, 600_000))) return tropDeTentatives();
    const { p, erreurs } = validerPersonnel(await corps(), normaliserWhatsapp, ["BF", "BJ", "GA"].includes(user.pays) ? user.pays : "CI");
    if (Object.keys(erreurs).length) return json({ error: "Vérifiez les champs en rouge.", erreurs }, 400);
    const n = await env.DB.prepare(`SELECT COUNT(*) AS n FROM personnel WHERE ecole_id = ?`).bind(ecole.id).first();
    if (n.n >= MAX_PERSONNEL) return json({ error: `La liste compte déjà ${MAX_PERSONNEL} personnes.` }, 409);
    if (p.whatsapp && await env.DB.prepare(`SELECT 1 FROM personnel WHERE ecole_id = ? AND whatsapp = ?`).bind(ecole.id, p.whatsapp).first())
      return json({ error: "Ce numéro est déjà dans la liste.", erreurs: { whatsapp: "Ce numéro est déjà dans la liste." } }, 409);
    await env.DB.prepare(`INSERT INTO personnel (id, ecole_id, nom, classe, whatsapp, cree_le) VALUES (?, ?, ?, ?, ?, ?)`).bind(nouvelId("pe_"), ecole.id, p.nom, p.classe, p.whatsapp, now).run();
    return json(await vueMonEcole(env, user));
  }
  const pe = path.match(/^\/api\/ecole\/personnel\/(pe_[a-f0-9]{20})$/);
  if (pe && (method === "PUT" || method === "DELETE")) {
    if (!(await limite(env, "ecole:" + user.id, 100, 600_000))) return tropDeTentatives();
    let r;
    if (method === "DELETE") r = await env.DB.prepare(`DELETE FROM personnel WHERE id = ? AND ecole_id = ?`).bind(pe[1], ecole.id).run();
    else {
      const { p, erreurs } = validerPersonnel(await corps(), normaliserWhatsapp, ["BF", "BJ", "GA"].includes(user.pays) ? user.pays : "CI");
      if (Object.keys(erreurs).length) return json({ error: "Vérifiez les champs en rouge.", erreurs }, 400);
      if (p.whatsapp && await env.DB.prepare(`SELECT 1 FROM personnel WHERE ecole_id = ? AND whatsapp = ? AND id <> ?`).bind(ecole.id, p.whatsapp, pe[1]).first())
        return json({ error: "Ce numéro est déjà dans la liste.", erreurs: { whatsapp: "Ce numéro est déjà dans la liste." } }, 409);
      r = await env.DB.prepare(`UPDATE personnel SET nom = ?, classe = ?, whatsapp = ? WHERE id = ? AND ecole_id = ?`).bind(p.nom, p.classe, p.whatsapp, pe[1], ecole.id).run();
    }
    if (r.meta.changes !== 1) return json({ error: "Cette ligne n'existe plus. Rechargez la page." }, 404);
    return json(await vueMonEcole(env, user));
  }

  // Accepter, refuser une demande ; retirer un enseignant
  const mm = path.match(/^\/api\/ecole\/membres\/(mb_[a-f0-9]{20})\/(accepter|refuser|retirer)$/);
  if (mm && method === "POST") {
    if (!(await limite(env, "ecole:" + user.id, 100, 600_000))) return tropDeTentatives();
    const [, id, action] = mm;
    let r;
    if (action === "accepter") {
      r = await env.DB.prepare(`UPDATE membres SET statut = 'accepte', accepte_le = ? WHERE id = ? AND ecole_id = ? AND statut = 'en_attente'`).bind(now, id, ecole.id).run();
    } else {
      r = await env.DB.prepare(`DELETE FROM membres WHERE id = ? AND ecole_id = ? AND statut = ?`)
        .bind(id, ecole.id, action === "refuser" ? "en_attente" : "accepte").run();
    }
    if (r.meta.changes !== 1) return json({ error: "Cette demande n'existe plus. Rechargez la page." }, 404);
    return json(await vueMonEcole(env, user));
  }

  return json({ error: "Introuvable." }, 404);
}

// Adhésion d'un enseignant : une demande en attente (ou une adhésion acceptée, seulement si `statut` = « accepte ») est remplacée
function rejoindre(env, userId, ecoleId, statut, now) {
  return env.DB.prepare(`INSERT INTO membres (id, user_id, ecole_id, statut, demande_le, accepte_le) VALUES (?1, ?2, ?3, ?4, ?5, ?6)
    ON CONFLICT(user_id) DO UPDATE SET ecole_id = ?3, statut = ?4, demande_le = ?5, accepte_le = ?6 WHERE statut = 'en_attente'`)
    .bind(nouvelId("mb_"), userId, ecoleId, statut, now, statut === "accepte" ? now : null).run();
}

// Offres payées par le directeur (actives seulement)
async function offresEcole(env) {
  const { results } = await env.DB.prepare(`SELECT * FROM offres WHERE active = 1 AND type IN ('ecole', 'espace_directeur')`).all();
  return { ecole: results.find((o) => o.type === "ecole") || null, directeur: results.find((o) => o.type === "espace_directeur") || null };
}

