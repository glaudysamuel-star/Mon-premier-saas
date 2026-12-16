// Fichéo — version 3, étape 5 : le conseiller pédagogique et son secteur.
// Le conseiller crée son secteur et reçoit un code (SC-XXXXXX) ; le directeur tape ce code dans « Mon école » ;
// le conseiller accepte. Le conseiller est « reconnu » quand 2 écoles vérifiées ont rejoint son secteur.
// Il voit alors, pour chaque école vérifiée de son secteur, les mêmes chiffres que le directeur (jamais de nom d'élève).
// Tout est décidé ici, par le serveur : le navigateur ne fait qu'afficher.

import { tableauEcole, anneeEnCours, MOTIF_ANNEE } from "./synthese.js";
import { etatVerification } from "./ecoles.js";
import { routesVisites } from "./visites.js";
import { routesIeppConseiller, rattachementIepp, vueRattachementIepp, droitConseiller, opRetirerSecteurDeLIepp } from "./iepp.js";

export const SEUIL_SECTEUR = 2;
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const MOTIF_CODE_SECTEUR = /^SC-[A-HJKMNP-Z2-9]{6}$/;
export const MOTIF_RATTACHEMENT = /^rs_[a-f0-9]{20}$/;
const MAX_ECOLES = 80;

export function normaliserCodeSecteur(v) {
  const t = String(v || "").toUpperCase().replace(/[\s.\-_]/g, "");
  const code = "SC-" + (t.startsWith("SC") ? t.slice(2) : t);
  return MOTIF_CODE_SECTEUR.test(code) ? code : null;
}
const nouveauCode = () => "SC-" + Array.from(crypto.getRandomValues(new Uint8Array(6)), (x) => ALPHABET[x % ALPHABET.length]).join("");
const nouvelId = (p) => p + Array.from(crypto.getRandomValues(new Uint8Array(10)), (x) => x.toString(16).padStart(2, "0")).join("");

export function validerSecteur(b) {
  const t = (v) => String(v || "").replace(/\s+/g, " ").trim();
  const s = { nom: t(b.nom), drena: t(b.drena), iepp: t(b.iepp) };
  const erreurs = {};
  const bad = (v, min, max) => v.length < min || v.length > max || /[<>{}]/.test(v);
  if (bad(s.nom, 2, 60)) erreurs.nom = "Indiquez le nom du secteur pédagogique (ex. Boudoukou).";
  if (bad(s.drena, 2, 60)) erreurs.drena = "Indiquez la DRENA (ex. Divo).";
  if (bad(s.iepp, 2, 60)) erreurs.iepp = "Indiquez l'inspection (ex. Divo 3).";
  return { secteur: s, erreurs };
}

export const secteurDuConseiller = (env, userId) => env.DB.prepare(`SELECT * FROM secteurs WHERE conseiller_id = ?`).bind(userId).first();
// Rattachement d'une école (avec le secteur et le nom du conseiller)
export const rattachementDe = (env, ecoleId) => env.DB.prepare(
  `SELECT r.*, s.nom AS secteur_nom, s.iepp AS secteur_iepp, s.drena AS secteur_drena, COALESCE(c.nom, c.name) AS conseiller_nom
   FROM rattachements r JOIN secteurs s ON s.id = r.secteur_id LEFT JOIN users c ON c.id = s.conseiller_id WHERE r.ecole_id = ?`).bind(ecoleId).first();

// Ce que le directeur voit du secteur de son école
export const vueRattachement = (r) => r && ({ statut: r.statut, demandeLe: r.demande_le, accepteLe: r.accepte_le,
  secteur: { nom: r.secteur_nom, iepp: r.secteur_iepp, drena: r.secteur_drena, conseiller: r.conseiller_nom || "" } });

// Écoles du secteur (acceptées et demandes), avec l'état de vérification de chacune
async function ecolesDuSecteur(env, secteur) {
  const { results } = await env.DB.prepare(`SELECT r.id, r.statut, r.demande_le, r.accepte_le, e.id AS ecole_id, e.directeur_id, e.verif_admin,
      e.nom, e.iepp, e.drena, e.secteur, COALESCE(d.nom, d.name) AS directeur_nom
    FROM rattachements r JOIN ecoles e ON e.id = r.ecole_id LEFT JOIN users d ON d.id = e.directeur_id
    WHERE r.secteur_id = ? ORDER BY r.statut DESC, e.nom COLLATE NOCASE`).bind(secteur.id).all();
  const out = [];
  for (const r of results) {
    const v = await etatVerification(env, { id: r.ecole_id, directeur_id: r.directeur_id, verif_admin: r.verif_admin });
    out.push({ r, verifiee: v.verifiee });
  }
  return out;
}
export async function etatSecteur(env, secteur, liste) {
  const l = liste || await ecolesDuSecteur(env, secteur);
  const n = l.filter((x) => x.r.statut === "accepte" && x.verifiee).length;
  return { reconnu: n >= SEUIL_SECTEUR, ecoles: n, seuil: SEUIL_SECTEUR };
}
export async function conseillerReconnu(env, user) {
  if ((user.profil || "enseignant") !== "conseiller" || user.suspendu) return false;
  const s = await secteurDuConseiller(env, user.id);
  return !!s && (await etatSecteur(env, s)).reconnu;
}

// Ce que voit le conseiller (jamais l'identifiant interne d'une école : un identifiant de rattachement)
async function vueSecteur(env, s) {
  const liste = await ecolesDuSecteur(env, s);
  const e = ({ r, verifiee }) => ({ id: r.id, nom: r.nom, iepp: r.iepp, drena: r.drena, secteur: r.secteur, directeur: r.directeur_nom || "",
    verifiee, demandeLe: r.demande_le, accepteLe: r.accepte_le });
  return {
    id: s.id, nom: s.nom, drena: s.drena, iepp: s.iepp, code: s.code, creeLe: s.cree_le,
    etat: await etatSecteur(env, s, liste),
    ecoles: liste.filter((x) => x.r.statut === "accepte").map(e),
    demandes: liste.filter((x) => x.r.statut === "en_attente").map(e),
  };
}
export async function vueMonSecteur(env, user) {
  const s = await secteurDuConseiller(env, user.id);
  const v = s ? await vueSecteur(env, s) : null;
  if (v) v.inspection = vueRattachementIepp(await rattachementIepp(env, s.id)) || null;
  return { profil: "conseiller", secteur: v, impression: await droitConseiller(env, user) };
}

// Changement de profil : le conseiller ne quitte son profil que si son secteur est vide (il est alors supprimé)
export async function changementProfilConseiller(env, user, profil, ops) {
  if ((user.profil || "enseignant") !== "conseiller" || profil === "conseiller") return null;
  const s = await secteurDuConseiller(env, user.id);
  if (!s) return null;
  const n = await env.DB.prepare(`SELECT COUNT(*) AS n FROM rattachements WHERE secteur_id = ?`).bind(s.id).first();
  if (n.n > 0) return "Votre secteur a encore des écoles ou des demandes. Retirez-les ou fermez le secteur avant de changer de profil.";
  ops.push(opRetirerSecteurDeLIepp(env, s.id), env.DB.prepare(`DELETE FROM secteurs WHERE id = ?`).bind(s.id));
  return null;
}
// Suppression du compte : son secteur (avec ses rattachements) et le rattachement de l'école qu'il dirige
export function opsSuppressionSecteur(env, userId) {
  return [
    env.DB.prepare(`DELETE FROM rattachements WHERE secteur_id IN (SELECT id FROM secteurs WHERE conseiller_id = ?)`).bind(userId),
    env.DB.prepare(`DELETE FROM secteurs WHERE conseiller_id = ?`).bind(userId),
    env.DB.prepare(`DELETE FROM rattachements WHERE ecole_id IN (SELECT id FROM ecoles WHERE directeur_id = ?)`).bind(userId),
  ];
}
export const opRetirerEcoleDuSecteur = (env, ecoleId) => env.DB.prepare(`DELETE FROM rattachements WHERE ecole_id = ?`).bind(ecoleId);

// ---------- Côté directeur (appelé depuis routesEcole) ----------
export async function routesSecteurDirecteur({ env, user, ecole, path, method, json, limite, tropDeTentatives, corps }) {
  const ap = path.match(/^\/api\/ecole\/secteur\/apercu\/([A-Za-z0-9%-]{4,24})$/);
  if (ap && method === "GET") {
    if (!(await limite(env, "scode:" + user.id, 20, 600_000))) return tropDeTentatives();
    let brut = ""; try { brut = decodeURIComponent(ap[1]); } catch {}
    const code = normaliserCodeSecteur(brut);
    const s = code && await env.DB.prepare(`SELECT s.*, COALESCE(c.nom, c.name) AS conseiller_nom FROM secteurs s LEFT JOIN users c ON c.id = s.conseiller_id WHERE s.code = ?`).bind(code).first();
    if (!s) return json({ error: "Aucun secteur ne correspond à ce code. Vérifiez-le auprès de votre conseiller pédagogique." }, 404);
    return json({ secteur: { nom: s.nom, iepp: s.iepp, drena: s.drena, conseiller: s.conseiller_nom || "" } });
  }
  if (path === "/api/ecole/secteur" && method === "POST") {
    if (!(await limite(env, "scode:" + user.id, 20, 600_000))) return tropDeTentatives();
    const code = normaliserCodeSecteur((await corps()).code);
    const s = code && await env.DB.prepare(`SELECT * FROM secteurs WHERE code = ?`).bind(code).first();
    if (!s) return json({ error: "Aucun secteur ne correspond à ce code. Vérifiez-le auprès de votre conseiller pédagogique." }, 404);
    if (s.conseiller_id === user.id) return json({ error: "C'est le code de votre propre secteur." }, 409);
    const a = await rattachementDe(env, ecole.id);
    if (a && a.statut === "accepte") return json({ error: `Votre école est déjà dans le secteur « ${a.secteur_nom} ». Quittez-le d'abord.` }, 409);
    const n = await env.DB.prepare(`SELECT COUNT(*) AS n FROM rattachements WHERE secteur_id = ?`).bind(s.id).first();
    if (n.n >= MAX_ECOLES && !(a && a.secteur_id === s.id)) return json({ error: "Ce secteur a atteint le nombre maximum d'écoles. Écrivez-nous sur WhatsApp." }, 409);
    const now = Date.now();
    // Une demande en attente ailleurs est remplacée par la nouvelle
    await env.DB.prepare(`INSERT INTO rattachements (id, ecole_id, secteur_id, statut, demande_le) VALUES (?1, ?2, ?3, 'en_attente', ?4)
      ON CONFLICT(ecole_id) DO UPDATE SET secteur_id = ?3, statut = 'en_attente', demande_le = ?4, accepte_le = NULL WHERE statut = 'en_attente'`)
      .bind(nouvelId("rs_"), ecole.id, s.id, now).run();
    return "vue";
  }
  if (path === "/api/ecole/secteur/quitter" && method === "POST") {
    await opRetirerEcoleDuSecteur(env, ecole.id).run();
    return "vue";
  }
  return null;
}

// ---------- Côté conseiller ----------
export async function routesSecteur({ req, env, user, path, method, json, limite, tropDeTentatives, paiement }) {
  if (!path.startsWith("/api/secteur")) return null;
  if (!user.cgu_at) return json({ error: "Terminez d'abord votre inscription." }, 403);
  if (user.suspendu) return json({ error: "Votre compte est suspendu. Écrivez-nous sur WhatsApp." }, 403);
  if ((user.profil || "enseignant") !== "conseiller")
    return json({ error: "Cette page est réservée aux conseillers pédagogiques. Changez votre profil dans Mon compte." }, 403);
  const now = Date.now();
  const corps = async () => (await req.json().catch(() => null)) || {};
  // Bulletins de visite de classe : au conseiller, même sans secteur (src/visites.js)
  const rv = await routesVisites({ req, env, user, path, method, json, limite, tropDeTentatives });
  if (rv) return rv;
  const secteur = await secteurDuConseiller(env, user.id);

  if (path === "/api/secteur" && method === "GET") return json(await vueMonSecteur(env, user));
  // Inspection : rattacher le secteur à l'IEPP, et formule « espace conseiller » (src/iepp.js)
  const ri = await routesIeppConseiller({ req, env, user, secteur, path, method, json, limite, tropDeTentatives, paiement });
  if (ri === "vue") return json(await vueMonSecteur(env, user));
  if (ri) return ri;

  if (path === "/api/secteur" && (method === "POST" || method === "PUT")) {
    if (!(await limite(env, "secteur:" + user.id, 20, 600_000))) return tropDeTentatives();
    const { secteur: v, erreurs } = validerSecteur(await corps());
    if (Object.keys(erreurs).length) return json({ error: "Vérifiez les champs en rouge.", erreurs }, 400);
    if (method === "POST") {
      if (secteur) return json({ error: "Vous avez déjà un secteur." }, 409);
      for (let i = 0; i < 5; i++) {
        const r = await env.DB.prepare(`INSERT INTO secteurs (id, conseiller_id, nom, drena, iepp, code, cree_le) VALUES (?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT DO NOTHING`).bind(nouvelId("se_"), user.id, v.nom, v.drena, v.iepp, nouveauCode(), now).run();
        if (r.meta.changes === 1) break;
        if (await secteurDuConseiller(env, user.id)) return json({ error: "Vous avez déjà un secteur." }, 409);
      }
    } else {
      if (!secteur) return json({ error: "Créez d'abord votre secteur." }, 404);
      await env.DB.prepare(`UPDATE secteurs SET nom = ?, drena = ?, iepp = ? WHERE id = ?`).bind(v.nom, v.drena, v.iepp, secteur.id).run();
    }
    return json(await vueMonSecteur(env, user));
  }

  if (!secteur) return json({ error: "Créez d'abord votre secteur." }, 404);

  // Synthèse du secteur : pour chaque école vérifiée, classes, élèves et dernière évaluation (seulement si le conseiller est reconnu)
  if (path === "/api/secteur/synthese" && method === "GET") {
    if (!(await limite(env, "tableau:" + user.id, 60, 600_000))) return tropDeTentatives();
    const liste = await ecolesDuSecteur(env, secteur);
    const etat = await etatSecteur(env, secteur, liste);
    if (!etat.reconnu) return json({ error: `Les chiffres de votre secteur s'ouvrent quand ${SEUIL_SECTEUR} écoles vérifiées l'ont rejoint.`, etat }, 403);
    const a = new URL(req.url).searchParams.get("annee");
    const annee = a && MOTIF_ANNEE.test(a) ? a : anneeEnCours();
    const ecoles = [];
    for (const { r, verifiee } of liste.filter((x) => x.r.statut === "accepte")) {
      if (!verifiee) { ecoles.push({ id: r.id, nom: r.nom, verifiee: false }); continue; }
      const t = await tableauEcole(env, { id: r.ecole_id, directeur_id: r.directeur_id }, annee);
      const ev = t.ecole.evaluations[t.ecole.evaluations.length - 1] || null;
      ecoles.push({ id: r.id, nom: r.nom, verifiee: true, classes: t.ecole.classes, effectif: t.ecole.effectif, enseignants: t.enseignants.length,
        derniere: ev ? { k: ev.k, classesNotees: ev.classesNotees, presents: ev.T.presents, admis: ev.T.admis } : null });
    }
    return json({ annee, etat, ecoles, etablissement: { nom: secteur.nom, iepp: secteur.iepp, drena: secteur.drena } });
  }

  // Tableau de bord d'une école du secteur : mêmes chiffres que le directeur
  const mt = path.match(/^\/api\/secteur\/ecoles\/(rs_[a-f0-9]{20})\/tableau$/);
  if (mt && method === "GET") {
    if (!(await limite(env, "tableau:" + user.id, 60, 600_000))) return tropDeTentatives();
    const r = await env.DB.prepare(`SELECT e.* FROM rattachements r JOIN ecoles e ON e.id = r.ecole_id WHERE r.id = ? AND r.secteur_id = ? AND r.statut = 'accepte'`)
      .bind(mt[1], secteur.id).first();
    if (!r) return json({ error: "Cette école n'est plus dans votre secteur." }, 404);
    if (!(await etatSecteur(env, secteur)).reconnu) return json({ error: `Les chiffres de votre secteur s'ouvrent quand ${SEUIL_SECTEUR} écoles vérifiées l'ont rejoint.` }, 403);
    if (!(await etatVerification(env, r)).verifiee) return json({ error: "Les chiffres de cette école s'ouvrent quand elle est vérifiée (2 enseignants l'ont rejointe)." }, 403);
    const a = new URL(req.url).searchParams.get("annee");
    const t = await tableauEcole(env, r, a && MOTIF_ANNEE.test(a) ? a : anneeEnCours());
    // L'identifiant de l'école n'est jamais montré au conseiller : on donne celui du rattachement
    return json({ ...t, etablissement: { id: mt[1], nom: r.nom, drena: r.drena, iepp: r.iepp, secteur: r.secteur } });
  }

  if (path === "/api/secteur/code" && method === "POST") {
    if (!(await limite(env, "secteur:" + user.id, 20, 600_000))) return tropDeTentatives();
    for (let i = 0; i < 5; i++) {
      const r = await env.DB.prepare(`UPDATE OR IGNORE secteurs SET code = ? WHERE id = ?`).bind(nouveauCode(), secteur.id).run();
      if (r.meta.changes === 1) break;
    }
    return json(await vueMonSecteur(env, user));
  }

  if (path === "/api/secteur" && method === "DELETE") {
    const b = await corps();
    if (String(b.confirmation || "").trim().toUpperCase() !== "FERMER") return json({ error: "Tapez FERMER pour confirmer." }, 400);
    await env.DB.batch([
      opRetirerSecteurDeLIepp(env, secteur.id),
      env.DB.prepare(`DELETE FROM rattachements WHERE secteur_id = ?`).bind(secteur.id),
      env.DB.prepare(`DELETE FROM secteurs WHERE id = ?`).bind(secteur.id),
    ]);
    return json(await vueMonSecteur(env, user));
  }

  const mm = path.match(/^\/api\/secteur\/ecoles\/(rs_[a-f0-9]{20})\/(accepter|refuser|retirer)$/);
  if (mm && method === "POST") {
    if (!(await limite(env, "secteur:" + user.id, 100, 600_000))) return tropDeTentatives();
    const [, id, action] = mm;
    const r = action === "accepter"
      ? await env.DB.prepare(`UPDATE rattachements SET statut = 'accepte', accepte_le = ? WHERE id = ? AND secteur_id = ? AND statut = 'en_attente'`).bind(now, id, secteur.id).run()
      : await env.DB.prepare(`DELETE FROM rattachements WHERE id = ? AND secteur_id = ? AND statut = ?`).bind(id, secteur.id, action === "refuser" ? "en_attente" : "accepte").run();
    if (r.meta.changes !== 1) return json({ error: "Cette demande n'existe plus. Rechargez la page." }, 404);
    return json(await vueMonSecteur(env, user));
  }

  return json({ error: "Introuvable." }, 404);
}
