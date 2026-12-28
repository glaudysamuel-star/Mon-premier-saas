// Fichéo — espace Parents, phase 1 (demande du propriétaire, 25/12/2026 : « le parent paie »).
// Le parent suit SON enfant : absences du mois, résultats des évaluations publiées par l'enseignant, moyenne annuelle.
// Règles :
// - un code par élève (préparé par l'enseignant, imprimé ou envoyé au parent) ; le parent le tape, l'enseignant VALIDE ;
// - le parent ne voit jamais un autre élève (ni nom, ni note) ; seulement la moyenne de la classe et, si l'enseignant
//   l'autorise, le rang de son enfant ;
// - les notes d'une évaluation ne se voient que si l'enseignant l'a publiée (pas pendant la saisie) ;
// - les données détaillées demandent un droit « parent » : essai gratuit du compte ou formule « Suivi parent » payée
//   (users.parent_jusqua, jusqu'au 31 août) ; c'est le serveur qui décide.
import { bareme, niveauClasse, libelleCompo, COMPOS, BAREMES } from "./synthese.js";

const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // sans 0/O, 1/I/L
export const MOTIF_CODE_PARENT = /^PA-[A-HJKMNP-Z2-9]{8}$/;
const MAX_ENFANTS = 6, MAX_PARENTS_ELEVE = 3;
const LIENS = ["mere", "pere", "tuteur"];
const objet = (o) => (o && typeof o === "object" && !Array.isArray(o) ? o : {});
const arrondi = (x) => Math.round((x + 1e-9) * 100) / 100;

export function schemaParents(db) {
  return [
    db.prepare(`CREATE TABLE IF NOT EXISTS codes_parents (code TEXT PRIMARY KEY, classe_id TEXT NOT NULL, eleve_id TEXT NOT NULL, enseignant_id TEXT NOT NULL,
      cree_le INTEGER NOT NULL, UNIQUE (classe_id, eleve_id))`),
    db.prepare(`CREATE TABLE IF NOT EXISTS liens_parents (id TEXT PRIMARY KEY, parent_id TEXT NOT NULL, classe_id TEXT NOT NULL, eleve_id TEXT NOT NULL,
      statut TEXT NOT NULL, lien TEXT, demande_le INTEGER NOT NULL, accepte_le INTEGER, UNIQUE (parent_id, classe_id, eleve_id))`),
    db.prepare(`CREATE INDEX IF NOT EXISTS liens_parents_classe ON liens_parents(classe_id)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS parents_publication (classe_id TEXT NOT NULL, k INTEGER NOT NULL, publie_le INTEGER NOT NULL, PRIMARY KEY (classe_id, k))`),
    db.prepare(`CREATE TABLE IF NOT EXISTS parents_reglages (classe_id TEXT PRIMARY KEY, rang INTEGER NOT NULL DEFAULT 0)`),
    // Absences signalées par le parent (demande du propriétaire, 26/12/2026) : une par enfant et par jour ; l'enseignant les voit dans l'appel du jour
    db.prepare(`CREATE TABLE IF NOT EXISTS absences_parents (id TEXT PRIMARY KEY, lien_id TEXT NOT NULL, classe_id TEXT NOT NULL, eleve_id TEXT NOT NULL,
      date TEXT NOT NULL, moment TEXT NOT NULL, motif TEXT NOT NULL, cree_le INTEGER NOT NULL, vu_le INTEGER, UNIQUE (lien_id, date))`),
    db.prepare(`CREATE INDEX IF NOT EXISTS absences_parents_classe ON absences_parents(classe_id, date)`),
  ];
}

export const normaliserCodeParent = (v) => {
  const t = String(v || "").toUpperCase().replace(/[\s.\-_]/g, "");
  const code = "PA-" + (t.startsWith("PA") ? t.slice(2) : t);
  return MOTIF_CODE_PARENT.test(code) ? code : null;
};
function nouveauCode() {
  const o = crypto.getRandomValues(new Uint8Array(8));
  return "PA-" + [...o].map((x) => ALPHABET[x % ALPHABET.length]).join("");
}
const nouvelId = (p) => p + [...crypto.getRandomValues(new Uint8Array(10))].map((x) => x.toString(16).padStart(2, "0")).join("");

// Droit du parent : essai gratuit du compte ou formule « Suivi parent » (jusqu'au 31 août).
// Demande du propriétaire (28/12/2026) : pour un enseignant, directeur, conseiller ou inspecteur abonné, l'espace parents
// est COMPRIS dans son abonnement (« inclus ») ; seuls les parents qui ne sont pas des professionnels de Fichéo paient « Suivi parent ».
export function droitParent(u, now = Date.now(), inclus = false) {
  if (!u || u.suspendu) return null;
  if (inclus) return "inclus";
  if ((u.parent_jusqua || 0) > now) return "abonne";
  return u.essai_fin && now < u.essai_fin ? "essai" : null;
}

const eleves = (d) => (Array.isArray(d.eleves) ? d.eleves.filter((e) => e && typeof e === "object" && typeof e.id === "string" && String(e.nom || "").trim()) : []);
const nomEleve = (e) => String(e.nom || "").replace(/\s+/g, " ").trim().slice(0, 80);

async function classeDe(env, id) {
  const r = await env.DB.prepare(`SELECT c.id, c.user_id, c.data, COALESCE(u.nom, u.name) AS enseignant FROM classes c LEFT JOIN users u ON u.id = c.user_id
    WHERE c.id = ? AND c.deleted = 0`).bind(id).first();
  if (!r) return null;
  let d = {}; try { d = objet(JSON.parse(r.data)); } catch {}
  return { ...r, d };
}

// Notes d'un élève à une évaluation, moyenne de la classe et rang (seulement des nombres pour les autres élèves)
function resultatCompo(d, k, eleveId, avecRang) {
  const b = bareme(d, k); if (!b) return null;
  const compo = objet(objet(objet(d.notes).compositions)[k]), m = objet(compo.m);
  const absents = new Set(Array.isArray(compo.absents) ? compo.absents : []);
  const libres = Array.isArray(objet(objet(d.notes).perso).libres) ? objet(d.notes).perso.libres : [];
  const moy = (id) => {
    if (absents.has(id)) return null;
    const v = b.matieres.map((x) => { const n = objet(m[x.id])[id]; return typeof n === "number" && isFinite(n) ? n : null; });
    return v.every((x) => x != null) ? arrondi(v.reduce((s, x) => s + x, 0) / b.diviseur) : null;
  };
  const toutes = eleves(d).map((e) => moy(e.id)).filter((x) => x != null);
  const moyenne = moy(eleveId);
  return {
    k, libelle: libelleCompo(niveauClasse(d), k), date: typeof compo.date === "string" ? compo.date.slice(0, 10) : "", sur: b.sur, absent: absents.has(eleveId),
    notes: b.matieres.map((x) => { const n = objet(m[x.id])[eleveId]; const l = libres.find((y) => y && y.id === x.id);
      return { id: x.id, nom: l ? String(l.nom).slice(0, 40) : null, max: x.max, note: typeof n === "number" && isFinite(n) ? n : null }; }),
    moyenne, admis: moyenne != null && moyenne >= b.seuil,
    moyenneClasse: toutes.length ? arrondi(toutes.reduce((s, x) => s + x, 0) / toutes.length) : null, classes: toutes.length,
    ...(avecRang && moyenne != null ? { rang: toutes.filter((x) => x > moyenne).length + 1 } : {}),
  };
}

// Absences d'un élève pour un mois (copie simple de public/app/presences.js : demi-journées, jours de classe habituels)
const SEMAINE_DEFAUT = { 1: "j", 2: "j", 3: "", 4: "j", 5: "j", 6: "" };
function presencesMois(d, eleveId, ym) {
  const p = objet(d.presences), mo = objet(objet(p.mois)[ym]);
  const sem = { ...SEMAINE_DEFAUT, ...objet(p.semaine) }; if (p.semaineV !== 2 && p.semaine) sem[3] = "";
  const [a, mm] = ym.split("-").map(Number), n = new Date(Date.UTC(a, mm, 0)).getUTCDate();
  const exc = objet(mo.jours), abs = objet(objet(mo.abs)[eleveId]);
  let demiPossibles = 0, demiAbs = 0; const liste = [];
  for (let j = 1; j <= n; j++) {
    const js = new Date(Date.UTC(a, mm - 1, j)).getUTCDay();
    const type = String(j) in exc ? exc[String(j)] : sem[js] || "";
    const demi = type === "j" ? 2 : type === "m" ? 1 : 0;
    demiPossibles += demi;
    const marque = abs[String(j)];
    if (!demi || !["m", "a", "j"].includes(marque)) continue;
    const d0 = type === "m" ? (marque === "a" ? 0 : 1) : marque === "j" ? 2 : 1;
    if (!d0) continue;
    demiAbs += d0; liste.push({ jour: j, marque: type === "m" ? "m" : marque });
  }
  const motif = objet(mo.motifs)[eleveId];
  return { mois: ym, absences: liste, demiAbsences: demiAbs, demiPossibles, motif: typeof motif === "string" ? motif.slice(0, 60) : "" };
}

// Type d'un jour de classe ("j" journée, "m" matin seul, "" pas de classe), comme public/app/presences.js
function typeJour(d, date) {
  const p = objet(d.presences), ym = date.slice(0, 7), j = String(Number(date.slice(8)));
  const sem = { ...SEMAINE_DEFAUT, ...objet(p.semaine) }; if (p.semaineV !== 2 && p.semaine) sem[3] = "";
  const exc = objet(objet(objet(p.mois)[ym]).jours);
  const [a, m, jj] = date.split("-").map(Number);
  return j in exc ? exc[j] || "" : sem[new Date(Date.UTC(a, m - 1, jj)).getUTCDay()] || "";
}
const MOMENTS = ["j", "m", "a"];
const ligneTexte = (v, n) => String(v || "").replace(/[\u0000-\u001f\u007f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, n);
const jourIso = (t) => new Date(t).toISOString().slice(0, 10);

export async function routesParents({ req, env, user, path, method, json, limite, tropDeTentatives, abonnementPro = async () => false }) {
  if (!path.startsWith("/api/parents")) return null;
  if (!user.cgu_at) return json({ error: "Terminez d'abord votre inscription." }, 403);
  if (user.suspendu) return json({ error: "Votre compte est suspendu. Écrivez-nous sur WhatsApp." }, 403);
  const now = Date.now(), profil = user.profil || "enseignant";
  const corps = async () => (await req.json().catch(() => null)) || {};

  // ===== Côté enseignant : sa classe =====
  const mc = path.match(/^\/api\/parents\/classe\/([A-Za-z0-9]{1,40})(\/codes|\/publier|\/rang|\/absences)?$/);
  if (mc) {
    const c = await classeDe(env, mc[1]);
    if (!c || c.user_id !== user.id) return json({ error: "Classe introuvable." }, 404);
    const ids = new Set(eleves(c.d).map((e) => e.id));
    // Absences signalées par les parents pour un jour (appel du jour) ; POST {id} : l'enseignant l'a prise en compte
    if (mc[2] === "/absences") {
      if (method === "POST") {
        const b = await corps(), id = /^ap_[a-f0-9]{20}$/.test(b.id || "") ? b.id : "";
        await env.DB.prepare(`UPDATE absences_parents SET vu_le = ? WHERE id = ? AND classe_id = ? AND vu_le IS NULL`).bind(now, id, c.id).run();
        return json({ ok: true });
      }
      if (method !== "GET") return json({ error: "Méthode non permise." }, 405);
      const q = new URL(req.url).searchParams.get("date") || "";
      if (!/^\d{4}-\d{2}-\d{2}$/.test(q)) return json({ error: "Date invalide." }, 400);
      const { results } = await env.DB.prepare(`SELECT a.id, a.eleve_id, a.moment, a.motif, a.cree_le, a.vu_le, l.lien, COALESCE(u.nom, u.name) AS nom FROM absences_parents a
        JOIN liens_parents l ON l.id = a.lien_id AND l.statut = 'accepte' JOIN users u ON u.id = l.parent_id WHERE a.classe_id = ? AND a.date = ? ORDER BY a.cree_le`).bind(c.id, q).all();
      return json({ absences: results.filter((r) => ids.has(r.eleve_id)).map((r) => ({ id: r.id, eleveId: r.eleve_id, moment: r.moment, motif: r.motif, signaleLe: r.cree_le,
        vu: !!r.vu_le, parent: r.nom || "Parent", lien: r.lien || "" })) });
    }
    if (mc[2] === "/codes" && method === "POST") {
      if (!(await limite(env, "pcodes:" + user.id, 30, 3600_000))) return tropDeTentatives();
      const { results } = await env.DB.prepare(`SELECT eleve_id FROM codes_parents WHERE classe_id = ?`).bind(c.id).all();
      const deja = new Set(results.map((r) => r.eleve_id));
      const ops = [];
      for (const id of ids) if (!deja.has(id)) ops.push(env.DB.prepare(`INSERT OR IGNORE INTO codes_parents (code, classe_id, eleve_id, enseignant_id, cree_le) VALUES (?, ?, ?, ?, ?)`).bind(nouveauCode(), c.id, id, user.id, now));
      for (let i = 0; i < ops.length; i += 50) await env.DB.batch(ops.slice(i, i + 50));
    } else if (mc[2] === "/publier" && method === "POST") {
      const b = await corps(), k = Number(b.k);
      if (!COMPOS.includes(k)) return json({ error: "Évaluation inconnue." }, 400);
      await env.DB.prepare(b.publie ? `INSERT OR REPLACE INTO parents_publication (classe_id, k, publie_le) VALUES (?, ?, ?)` : `DELETE FROM parents_publication WHERE classe_id = ? AND k = ?`)
        .bind(...(b.publie ? [c.id, k, now] : [c.id, k])).run();
    } else if (mc[2] === "/rang" && method === "POST") {
      const b = await corps();
      await env.DB.prepare(`INSERT INTO parents_reglages (classe_id, rang) VALUES (?, ?) ON CONFLICT(classe_id) DO UPDATE SET rang = excluded.rang`).bind(c.id, b.rang ? 1 : 0).run();
    } else if (mc[2] || method !== "GET") return json({ error: "Méthode non permise." }, 405);
    const [codes, liens, pub, reg] = await Promise.all([
      env.DB.prepare(`SELECT code, eleve_id FROM codes_parents WHERE classe_id = ?`).bind(c.id).all(),
      env.DB.prepare(`SELECT l.id, l.eleve_id, l.statut, l.lien, l.demande_le, COALESCE(u.nom, u.name) AS nom, u.whatsapp FROM liens_parents l JOIN users u ON u.id = l.parent_id
        WHERE l.classe_id = ? ORDER BY l.demande_le DESC LIMIT 500`).bind(c.id).all(),
      env.DB.prepare(`SELECT k FROM parents_publication WHERE classe_id = ?`).bind(c.id).all(),
      env.DB.prepare(`SELECT rang FROM parents_reglages WHERE classe_id = ?`).bind(c.id).first(),
    ]);
    return json({
      codes: Object.fromEntries(codes.results.filter((r) => ids.has(r.eleve_id)).map((r) => [r.eleve_id, r.code])),
      liens: liens.results.filter((r) => ids.has(r.eleve_id)).map((r) => ({ id: r.id, eleveId: r.eleve_id, statut: r.statut, lien: r.lien || "", demandeLe: r.demande_le, nom: r.nom || "Parent", whatsapp: r.whatsapp || "" })),
      publies: pub.results.map((r) => r.k), rang: !!(reg && reg.rang),
    });
  }
  const ml = path.match(/^\/api\/parents\/liens\/(lp_[a-f0-9]{20})\/(accepter|retirer)$/);
  if (ml && method === "POST") {
    const l = await env.DB.prepare(`SELECT l.*, c.user_id AS enseignant_id FROM liens_parents l JOIN classes c ON c.id = l.classe_id WHERE l.id = ?`).bind(ml[1]).first();
    // L'enseignant de la classe accepte ou retire ; le parent peut retirer son propre lien
    const estEns = l && l.enseignant_id === user.id, estParent = l && l.parent_id === user.id;
    if (!l || !(estEns || (estParent && ml[2] === "retirer"))) return json({ error: "Demande introuvable." }, 404);
    if (ml[2] === "accepter") await env.DB.prepare(`UPDATE liens_parents SET statut = 'accepte', accepte_le = ? WHERE id = ?`).bind(now, l.id).run();
    else await env.DB.batch([env.DB.prepare(`DELETE FROM liens_parents WHERE id = ?`).bind(l.id), env.DB.prepare(`DELETE FROM absences_parents WHERE lien_id = ?`).bind(l.id)]);
    return json({ ok: true });
  }

  // ===== Côté parent =====
  // Tous les comptes peuvent suivre leurs propres enfants (un enseignant est souvent parent d'élève, lui aussi)
  const pro = profil !== "parent";
  const droitDuCompte = async () => droitParent(user, now, pro && !user.suspendu && (await abonnementPro(user, now)));
  if (path === "/api/parents/rejoindre" && method === "POST") {
    if (!(await limite(env, "prej:" + user.id, 10, 3600_000))) return tropDeTentatives();
    const b = await corps(), code = normaliserCodeParent(b.code), lien = LIENS.includes(b.lien) ? b.lien : null;
    const erreurs = {};
    if (!code) erreurs.code = "Le code a 8 lettres et chiffres, comme PA-7K2M9QXT.";
    if (!lien) erreurs.lien = "Choisissez : mère, père ou tuteur.";
    if (Object.keys(erreurs).length) return json({ error: "Vérifiez les champs en rouge.", erreurs }, 400);
    const cp = await env.DB.prepare(`SELECT p.* FROM codes_parents p JOIN classes c ON c.id = p.classe_id AND c.deleted = 0 AND c.user_id = p.enseignant_id WHERE p.code = ?`).bind(code).first();
    if (!cp) return json({ error: "Ce code n'existe pas. Vérifiez-le avec l'enseignant.", erreurs: { code: "Code inconnu." } }, 404);
    const n = await env.DB.prepare(`SELECT COUNT(*) AS n FROM liens_parents WHERE parent_id = ?`).bind(user.id).first();
    if (n.n >= MAX_ENFANTS) return json({ error: `Vous suivez déjà ${MAX_ENFANTS} enfants : c'est le maximum.` }, 409);
    const p = await env.DB.prepare(`SELECT COUNT(*) AS n FROM liens_parents WHERE classe_id = ? AND eleve_id = ?`).bind(cp.classe_id, cp.eleve_id).first();
    if (p.n >= MAX_PARENTS_ELEVE) return json({ error: "Trois parents suivent déjà cet enfant. Demandez à l'enseignant d'en retirer un." }, 409);
    await env.DB.prepare(`INSERT OR IGNORE INTO liens_parents (id, parent_id, classe_id, eleve_id, statut, lien, demande_le) VALUES (?, ?, ?, ?, 'attente', ?, ?)`)
      .bind(nouvelId("lp_"), user.id, cp.classe_id, cp.eleve_id, lien, now).run();
    return json({ ok: true });
  }
  if (path === "/api/parents/enfants" && method === "GET") {
    const { results } = await env.DB.prepare(`SELECT l.id, l.classe_id, l.eleve_id, l.statut, l.demande_le FROM liens_parents l WHERE l.parent_id = ? ORDER BY l.demande_le`).bind(user.id).all();
    const enfants = [];
    for (const l of results) {
      const c = await classeDe(env, l.classe_id);
      const e = c && eleves(c.d).find((x) => x.id === l.eleve_id);
      // Avant l'accord de l'enseignant : ni le nom de l'enfant ni sa classe (un code deviné ne dévoile rien)
      enfants.push(l.statut === "accepte" && e ? { id: l.id, statut: "accepte", nom: nomEleve(e), classe: String(c.d.classe || niveauClasse(c.d) || "").slice(0, 60), enseignant: c.enseignant || "" }
        : { id: l.id, statut: e ? "attente" : "introuvable", demandeLe: l.demande_le });
    }
    return json({ enfants, droit: await droitDuCompte(), pro, parentJusqua: user.parent_jusqua || null, essaiFin: user.essai_fin || null });
  }
  // Le parent signale une absence (POST {date, moment, motif}) ou retire un signalement pas encore vu (DELETE ?date=)
  const ma = path.match(/^\/api\/parents\/enfant\/(lp_[a-f0-9]{20})\/absences$/);
  if (ma && (method === "POST" || method === "DELETE")) {
    const l = await env.DB.prepare(`SELECT * FROM liens_parents WHERE id = ? AND parent_id = ? AND statut = 'accepte'`).bind(ma[1], user.id).first();
    const c = l && await classeDe(env, l.classe_id);
    if (!c || !eleves(c.d).some((x) => x.id === l.eleve_id)) return json({ error: "Enfant introuvable." }, 404);
    if (!(await droitDuCompte())) return json({ error: "Le signalement des absences fait partie de la formule Suivi parent.", abonnement: true }, 402);
    if (!(await limite(env, "pabs:" + user.id, 20, 86400_000))) return tropDeTentatives();
    if (method === "DELETE") {
      const q = new URL(req.url).searchParams.get("date") || "";
      const r = await env.DB.prepare(`DELETE FROM absences_parents WHERE lien_id = ? AND date = ? AND vu_le IS NULL`).bind(l.id, q).run();
      return r.meta && r.meta.changes ? json({ ok: true }) : json({ error: "L'enseignant a déjà vu ce signalement : prévenez-le directement." }, 409);
    }
    const b = await corps(), date = /^\d{4}-\d{2}-\d{2}$/.test(b.date || "") ? b.date : "", motif = ligneTexte(b.motif, 60), erreurs = {};
    const auj = jourIso(now), min = jourIso(now - 7 * 86400_000), max = jourIso(now + 30 * 86400_000);
    let moment = MOMENTS.includes(b.moment) ? b.moment : "";
    if (!date || isNaN(Date.parse(date + "T00:00:00Z")) || jourIso(Date.parse(date + "T00:00:00Z")) !== date) erreurs.date = "Choisissez le jour de l'absence.";
    else if (date < min || date > max) erreurs.date = "Choisissez un jour entre il y a 7 jours et dans 30 jours.";
    else { const t = typeJour(c.d, date); if (!t) erreurs.date = "Il n'y a pas classe ce jour-là."; else if (t === "m") moment = "m"; }
    if (!moment) erreurs.moment = "Choisissez : toute la journée, le matin ou l'après-midi.";
    if (motif.length < 2) erreurs.motif = "Écrivez le motif, par exemple « Maladie ».";
    if (Object.keys(erreurs).length) return json({ error: "Vérifiez les champs en rouge.", erreurs }, 400);
    const deja = await env.DB.prepare(`SELECT vu_le FROM absences_parents WHERE lien_id = ? AND date = ?`).bind(l.id, date).first();
    if (deja && deja.vu_le) return json({ error: "L'enseignant a déjà vu votre signalement pour ce jour. Prévenez-le directement pour le changer." }, 409);
    const n = await env.DB.prepare(`SELECT COUNT(*) AS n FROM absences_parents WHERE lien_id = ? AND date >= ?`).bind(l.id, auj).first();
    if (!deja && n.n >= 10) return json({ error: "Vous avez déjà signalé 10 absences à venir pour cet enfant." }, 409);
    await env.DB.prepare(`INSERT INTO absences_parents (id, lien_id, classe_id, eleve_id, date, moment, motif, cree_le) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(lien_id, date) DO UPDATE SET moment = excluded.moment, motif = excluded.motif, cree_le = excluded.cree_le`)
      .bind(nouvelId("ap_"), l.id, l.classe_id, l.eleve_id, date, moment, motif, now).run();
    return json({ ok: true, date, moment });
  }
  const me = path.match(/^\/api\/parents\/enfant\/(lp_[a-f0-9]{20})$/);
  if (me && method === "GET") {
    const l = await env.DB.prepare(`SELECT * FROM liens_parents WHERE id = ? AND parent_id = ? AND statut = 'accepte'`).bind(me[1], user.id).first();
    const c = l && await classeDe(env, l.classe_id);
    const e = c && eleves(c.d).find((x) => x.id === l.eleve_id);
    if (!e) return json({ error: "Enfant introuvable." }, 404);
    const base = { nom: nomEleve(e), sexe: e.sexe === "F" ? "F" : e.sexe === "G" ? "G" : "", classe: String(c.d.classe || niveauClasse(c.d) || "").slice(0, 60),
      annee: String(c.d.annee || "").slice(0, 20), enseignant: c.enseignant || "", ecole: String(c.d.ecole || "").slice(0, 80) };
    const droit = await droitDuCompte();
    if (!droit) return json({ ...base, abonnement: true }, 402);
    const url = new URL(req.url), q = url.searchParams.get("mois");
    const ym = /^\d{4}-(0[1-9]|1[0-2])$/.test(q || "") ? q : new Date(now).toISOString().slice(0, 7);
    const [pub, reg, sig] = await Promise.all([
      env.DB.prepare(`SELECT k FROM parents_publication WHERE classe_id = ? ORDER BY k`).bind(c.id).all(),
      env.DB.prepare(`SELECT rang FROM parents_reglages WHERE classe_id = ?`).bind(c.id).first(),
      env.DB.prepare(`SELECT date, moment, motif, vu_le FROM absences_parents WHERE lien_id = ? AND date >= ? ORDER BY date LIMIT 20`).bind(l.id, jourIso(now - 7 * 86400_000)).all(),
    ]);
    const evaluations = BAREMES[niveauClasse(c.d)] ? pub.results.map((r) => resultatCompo(c.d, r.k, e.id, !!(reg && reg.rang))).filter(Boolean) : [];
    const signalements = sig.results.map((r) => ({ date: r.date, moment: r.moment, motif: r.motif, vu: !!r.vu_le }));
    return json({ ...base, droit, presences: presencesMois(c.d, e.id, ym), evaluations, niveau: niveauClasse(c.d), signalements, aujourdhui: jourIso(now) });
  }
  return json({ error: "Introuvable." }, 404);
}
