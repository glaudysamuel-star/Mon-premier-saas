// Fichéo — espace du service examens et concours de l'inspection (IEPP).
// Deux personnes au plus par IEPP (fonction « Service : examens et concours », acceptées par l'inspecteur) ; l'inspecteur le voit aussi.
// Il voit, pour toutes les écoles de la circonscription, les situations du service au fur et à mesure que directeurs et enseignants
// les remplissent dans Fichéo : effectifs par classe et par école (primaire public, primaire privé, préscolaire, récapitulatif),
// résultats des évaluations par niveau, et CEPE (décisions de fin d'année des classes de CM2).
// Une école qui n'utilise pas encore Fichéo peut être saisie à la main par le service (effectifs et CEPE), marquée comme telle.
// Toujours des chiffres seulement : jamais le nom ni la note d'un élève. Tout est décidé ici, par le serveur.

import { tableauEcole, NIVEAUX, PRESCO, COMPOS, libelleCompo } from "./synthese.js";
import { etatVerification, TYPES_ECOLE } from "./ecoles.js";
import { etatSecteur } from "./secteurs.js";

export const ROLE_EXAMENS = "sv-examens";
export const MAX_SERVICE_EXAMENS = 2;
const MAX_SAISIES = 300;
const NIVEAUX_TOUS = [...PRESCO, ...NIVEAUX];
const nouvelId = () => "xe_" + Array.from(crypto.getRandomValues(new Uint8Array(10)), (x) => x.toString(16).padStart(2, "0")).join("");
const MOTIF_ID = /^xe_[a-f0-9]{20}$/;

export const tableExamens = (db) => [
  db.prepare(`CREATE TABLE IF NOT EXISTS examens_ecoles (id TEXT PRIMARY KEY, iepp_id TEXT NOT NULL, nom TEXT NOT NULL, type TEXT NOT NULL,
    effectifs TEXT NOT NULL, cepe TEXT, annee TEXT NOT NULL, maj_le INTEGER NOT NULL, maj_par TEXT)`),
  db.prepare(`CREATE INDEX IF NOT EXISTS examens_ecoles_iepp ON examens_ecoles(iepp_id, annee)`),
];

// Membres acceptés du service dans une IEPP (pour la limite de 2)
export const nbServiceExamens = async (env, ieppId) =>
  (await env.DB.prepare(`SELECT COUNT(*) AS n FROM iepp_membres WHERE iepp_id = ? AND role = ? AND statut = 'accepte'`).bind(ieppId, ROLE_EXAMENS).first()).n;
// Le compte voit-il l'espace ? L'inspecteur, ou un membre accepté du service examens et concours
export const voitExamens = (x) => !!x && (x.inspecteur || x.role === ROLE_EXAMENS);

// ---------- Validation d'une école saisie à la main ----------
const entier = (v) => { const n = Number(v); return v === "" || v == null ? 0 : Number.isInteger(n) && n >= 0 && n <= 999 ? n : null; };
export function validerSaisie(b) {
  const erreurs = {};
  const nom = String(b.nom || "").replace(/\s+/g, " ").trim();
  if (nom.length < 2 || nom.length > 60 || /[<>{}]/.test(nom)) erreurs.nom = "Indiquez le nom de l'école (ex. EPP Les Palmiers).";
  const type = TYPES_ECOLE.includes(b.type) ? b.type : null;
  if (!type) erreurs.type = "Choisissez : publique ou privée.";
  const e = b.effectifs && typeof b.effectifs === "object" ? b.effectifs : {};
  const effectifs = {};
  for (const n of NIVEAUX_TOUS) {
    const x = e[n] && typeof e[n] === "object" ? e[n] : {};
    const G = entier(x.G), F = entier(x.F);
    if (G == null || F == null) { erreurs.effectifs = "Effectifs : des nombres entiers de 0 à 999."; continue; }
    if (G || F) effectifs[n] = { G, F };
  }
  let cepe = null;
  if (b.cepe && typeof b.cepe === "object") {
    cepe = {};
    for (const s of ["G", "F"]) {
      const x = b.cepe[s] && typeof b.cepe[s] === "object" ? b.cepe[s] : {};
      const v = { inscrits: entier(x.inscrits), presents: entier(x.presents), admis: entier(x.admis) };
      if (Object.values(v).some((y) => y == null)) { erreurs.cepe = "CEPE : des nombres entiers de 0 à 999."; continue; }
      if (v.presents > v.inscrits || v.admis > v.presents) erreurs.cepe = "CEPE : admis ≤ présents ≤ inscrits.";
      cepe[s] = v;
    }
    if (!erreurs.cepe && !cepe.G.inscrits && !cepe.F.inscrits) cepe = null;
  }
  return { saisie: { nom, type, effectifs, cepe }, erreurs };
}

// ---------- Chiffres d'une école Fichéo ----------
const gft = (x) => ({ G: x?.G || 0, F: x?.F || 0, T: x?.T || 0 });
function chiffresEcole(t) {
  const effectifs = {}, evaluations = {};
  for (const n of t.niveaux) if (NIVEAUX_TOUS.includes(n.niveau)) effectifs[n.niveau] = gft(n.effectif);
  for (const k of COMPOS) {
    const parNiv = {};
    for (const n of t.niveaux) {
      const ev = NIVEAUX.includes(n.niveau) && n.evaluations.find((e) => e.k === k);
      if (!ev) continue;
      parNiv[n.niveau] = { libelle: libelleCompo(n.niveau, k), classesNotees: ev.classesNotees,
        ...Object.fromEntries(["G", "F", "T"].map((s) => [s, { presents: ev[s].presents, admis: ev[s].admis }])) };
    }
    if (Object.keys(parNiv).length) evaluations[k] = parNiv;
  }
  // CEPE : décisions de fin d'année des classes de CM2 (admis = admis au CEPE ; abandons = non présentés)
  const cm2 = t.niveaux.find((n) => n.niveau === "CM2");
  let cepe = null;
  if (cm2?.fin && cm2.fin.T.effectif && cm2.fin.T.effectif > cm2.fin.T.nonDecides) {
    cepe = Object.fromEntries(["G", "F", "T"].map((s) => [s, { inscrits: cm2.fin[s].effectif, presents: cm2.fin[s].presents, admis: cm2.fin[s].admis, nonDecides: cm2.fin[s].nonDecides }]));
  }
  return { effectifs, evaluations, cepe, classes: t.ecole.classes };
}

// ---------- Les situations de la circonscription ----------
export async function situationsExamens(env, iepp, annee) {
  const { results: secteurs } = await env.DB.prepare(`SELECT x.secteur_id, s.nom FROM iepp_secteurs x JOIN secteurs s ON s.id = x.secteur_id
    WHERE x.iepp_id = ? AND x.statut = 'accepte' ORDER BY s.nom COLLATE NOCASE`).bind(iepp.id).all();
  const ecoles = [];
  for (const s of secteurs) {
    const reconnu = (await etatSecteur(env, { id: s.secteur_id })).reconnu;
    const { results } = await env.DB.prepare(`SELECT r.id AS rid, e.*, u.type_ecole FROM rattachements r JOIN ecoles e ON e.id = r.ecole_id
      LEFT JOIN users u ON u.id = e.directeur_id WHERE r.secteur_id = ? AND r.statut = 'accepte' ORDER BY e.nom COLLATE NOCASE`).bind(s.secteur_id).all();
    for (const e of results) {
      const base = { id: e.rid, nom: e.nom, secteur: s.nom, source: "ficheo", type: TYPES_ECOLE.includes(e.type_ecole) ? e.type_ecole : "" };
      const verifiee = reconnu && (await etatVerification(env, e)).verifiee;
      if (!verifiee) { ecoles.push({ ...base, verifiee: false }); continue; }
      ecoles.push({ ...base, verifiee: true, ...chiffresEcole(await tableauEcole(env, e, annee)) });
    }
  }
  const { results: saisies } = await env.DB.prepare(`SELECT x.*, COALESCE(u.nom, u.name) AS auteur FROM examens_ecoles x LEFT JOIN users u ON u.id = x.maj_par
    WHERE x.iepp_id = ? AND x.annee = ? ORDER BY x.nom COLLATE NOCASE`).bind(iepp.id, annee).all();
  for (const x of saisies) {
    let eff = {}, cepe = null;
    try { eff = JSON.parse(x.effectifs) || {}; } catch {}
    try { cepe = x.cepe ? JSON.parse(x.cepe) : null; } catch {}
    const effectifs = Object.fromEntries(Object.entries(eff).map(([n, v]) => [n, { G: v.G, F: v.F, T: v.G + v.F }]));
    if (cepe) cepe.T = { inscrits: cepe.G.inscrits + cepe.F.inscrits, presents: cepe.G.presents + cepe.F.presents, admis: cepe.G.admis + cepe.F.admis };
    ecoles.push({ id: x.id, nom: x.nom, secteur: "", source: "saisie", type: x.type, verifiee: true, effectifs, evaluations: {}, cepe,
      majLe: x.maj_le, auteur: x.auteur || "" });
  }
  return { annee, ecoles };
}

// ---------- Routes (appelées depuis routesIepp, compte « inspection » déjà vérifié) ----------
export async function routesExamens({ req, env, user, x, path, method, json, limite, tropDeTentatives, annee, ouverte }) {
  if (!path.startsWith("/api/iepp/examens")) return null;
  if (!x) return json({ error: "L'espace s'ouvre quand l'inspecteur a accepté votre demande." }, 403);
  if (!voitExamens(x)) return json({ error: "Cet espace est réservé au service examens et concours et à l'inspecteur." }, 403);
  if (!ouverte) return json({ error: "La formule de l'inspection est terminée. L'inspecteur la renouvelle dans Mon inspection, Formule IEPP.", formule: true }, 403);
  const etab = { nom: x.iepp.nom, drena: x.iepp.drena };
  if (path === "/api/iepp/examens" && method === "GET") {
    if (!(await limite(env, "tableau:" + user.id, 60, 600_000))) return tropDeTentatives();
    return json({ ...(await situationsExamens(env, x.iepp, annee)), etablissement: etab, niveaux: NIVEAUX, presco: PRESCO });
  }
  // École saisie à la main (absente de Fichéo) : créer, modifier, retirer
  const m = path.match(/^\/api\/iepp\/examens\/ecoles(?:\/([a-z0-9_]{1,40}))?$/);
  if (!m) return json({ error: "Introuvable." }, 404);
  if (!(await limite(env, "examens:" + user.id, 120, 600_000))) return tropDeTentatives();
  const now = Date.now();
  if (m[1] && !MOTIF_ID.test(m[1])) return json({ error: "Cette école n'existe plus. Rechargez la page." }, 404);
  if (!m[1] && method === "POST" || m[1] && method === "PUT") {
    const { saisie: v, erreurs } = validerSaisie((await req.json().catch(() => null)) || {});
    if (Object.keys(erreurs).length) return json({ error: "Vérifiez les champs en rouge.", erreurs }, 400);
    if (!m[1]) {
      const n = await env.DB.prepare(`SELECT COUNT(*) AS n FROM examens_ecoles WHERE iepp_id = ?`).bind(x.iepp.id).first();
      if (n.n >= MAX_SAISIES) return json({ error: "Nombre maximum d'écoles saisies atteint. Écrivez-nous sur WhatsApp." }, 409);
      const id = nouvelId();
      await env.DB.prepare(`INSERT INTO examens_ecoles (id, iepp_id, nom, type, effectifs, cepe, annee, maj_le, maj_par) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
        .bind(id, x.iepp.id, v.nom, v.type, JSON.stringify(v.effectifs), v.cepe ? JSON.stringify(v.cepe) : null, annee, now, user.id).run();
      return json({ id });
    }
    const r = await env.DB.prepare(`UPDATE examens_ecoles SET nom = ?, type = ?, effectifs = ?, cepe = ?, maj_le = ?, maj_par = ? WHERE id = ? AND iepp_id = ?`)
      .bind(v.nom, v.type, JSON.stringify(v.effectifs), v.cepe ? JSON.stringify(v.cepe) : null, now, user.id, m[1], x.iepp.id).run();
    if (r.meta.changes !== 1) return json({ error: "Cette école n'existe plus. Rechargez la page." }, 404);
    return json({ id: m[1] });
  }
  if (m[1] && method === "DELETE") {
    const r = await env.DB.prepare(`DELETE FROM examens_ecoles WHERE id = ? AND iepp_id = ?`).bind(m[1], x.iepp.id).run();
    if (r.meta.changes !== 1) return json({ error: "Cette école n'existe plus. Rechargez la page." }, 404);
    return json({ ok: true });
  }
  return json({ error: "Introuvable." }, 404);
}
