// Fichéo — fiches de leçon et aide par l'IA : formule à part à partir du 7 janvier 2027.
// Jusqu'au 6 janvier inclus : rien ne change (l'essai, l'année scolaire et le carnet couvrent les fiches de leçon ;
// l'IA est réservée aux abonnés).
// À partir du 7 janvier à 0 h (heure d'Abidjan = UTC) :
//  - formule « Fiches de leçon + IA » au mois (offre de type « lecons », colonne users.lecons_jusqua) ;
//  - ou une fiche de leçon à l'unité (offre « lecon_unite », réserve users.lecons_credits, src/carnet.js UNITES_LECON) ;
//  - l'année scolaire et le carnet ne couvrent plus les fiches de leçon ni l'IA ;
//  - premiers abonnés : une année scolaire payée avant le 7 janvier garde les fiches de leçon et l'IA jusqu'à sa fin (31 août) ;
//  - l'essai gratuit permet d'imprimer une fiche de leçon par matière (pour essayer, avant comme après le 7 janvier) et donne
//    3 propositions de l'IA pour tout l'essai (IA_ESSAI, src/ia.js ; décidé dans src/worker.js, etatIA).
// Tout est décidé ici, côté serveur ; le téléphone reçoit les dates pour le mode hors ligne.

export const BASCULE_LECONS = Date.UTC(2027, 0, 7);

// En développement seulement, les tests peuvent avancer la date de bascule (réglage « dev.lecons.bascule »)
// Accès à vie offert par le super-administrateur (users.acces_vie) : toutes les fonctionnalités, sans date de fin.
// Date « sans fin » envoyée à l'application (1er janvier 2100) ; l'application affiche « à vie ».
export const A_VIE = Date.UTC(2100, 0, 1);
export const aVie = (u) => !!u && !!u.acces_vie && !u.suspendu;

export async function basculeLecons(env) {
  if (env.DEV_LOGIN !== "1") return BASCULE_LECONS;
  const r = await env.DB.prepare(`SELECT valeur FROM reglages WHERE cle = 'dev.lecons.bascule'`).first().catch(() => null);
  const v = Number(r && r.valeur);
  return Number.isFinite(v) && v > 0 ? v : BASCULE_LECONS;
}

// Premiers abonnés : fin la plus tardive des accès (année scolaire ou ancienne formule en jours, formule école
// payée par le directeur, geste de l'admin, parrainage) accordés avant la bascule. 0 s'il n'y en a pas.
export async function fondateurJusqua(env, userId, bascule) {
  const r = await env.DB.prepare(
    `SELECT MAX(d.fin) AS fin FROM droits d LEFT JOIN commandes c ON c.id = d.commande_id
       WHERE d.user_id = ? AND d.cree_le < ? AND d.fin > d.debut AND (c.id IS NULL OR c.type IS NULL OR c.type IN ('annee_scolaire', 'duree'))`
  ).bind(userId, bascule).first();
  return (r && r.fin) || 0;
}

// Droits du compte pour les fiches de leçon, pour l'application (dates seulement)
export async function vueLecons(env, u, now = Date.now()) {
  const bascule = await basculeLecons(env);
  if (aVie(u)) return { bascule, jusqua: A_VIE, fondateurJusqua: null, credits: 0, creditsJusqua: null, essai: await essaiLecons(env, u.id), periodes: [[0, A_VIE]], aVie: true };
  const credits = u.lecons_credits_jusqua && now < u.lecons_credits_jusqua ? u.lecons_credits || 0 : 0;
  return { bascule, jusqua: u.lecons_jusqua || null, fondateurJusqua: (await fondateurJusqua(env, u.id, bascule)) || null,
    credits: u.suspendu ? 0 : credits, creditsJusqua: u.lecons_credits_jusqua || null, essai: await essaiLecons(env, u.id),
    periodes: (u.lecons_jusqua || 0) > now ? await periodesLecons(env, u) : [] };
}

// Impression d'une fiche de leçon sans rien débloquer : « lecons », « fondateur », un statut (« abonne », « essai ») ou null.
// acces = vueAcces(u) (statut de l'essai et de l'année scolaire)
export async function droitLecon(env, u, acces, now = Date.now()) {
  if (u.suspendu) return null;
  if (aVie(u) || (u.lecons_jusqua || 0) > now) return "lecons";
  const bascule = await basculeLecons(env);
  if (now < bascule) return acces.peutImprimer ? acces.statut : null;
  if ((await fondateurJusqua(env, u.id, bascule)) > now) return "fondateur";
  // Abonnés à l'année d'après le 7 janvier : impression de leurs propres fiches de leçon, sans l'aide par l'IA (choix du propriétaire, 01/01/2027)
  if (acces.statut === "abonne") return "annee";
  return acces.statut === "essai" ? "essai" : null;
}

// Formule au mois : seules les fiches DATÉES pendant un mois payé s'impriment (demande du propriétaire, 20/12/2026 :
// sinon un enseignant imprimerait en 30 jours toutes les fiches de l'année). Marge de 7 jours avant et après chaque mois
// (préparer la semaine suivante, réimprimer une fiche de la semaine passée).
export const MARGE_LECONS = 7 * 86400_000;
// Périodes couvertes : chaque mois payé (droits des commandes « lecons », remboursements exclus) et les 30 derniers jours
// de la formule en cours (jours donnés par l'admin). Liste de [début, fin] en ms, marges comprises.
export async function periodesLecons(env, u) {
  if (!u.lecons_jusqua) return [];
  const { results } = await env.DB.prepare(
    `SELECT d.debut, d.fin FROM droits d JOIN commandes c ON c.id = d.commande_id WHERE d.user_id = ? AND c.type = 'lecons' AND d.fin > d.debut`
  ).bind(u.id).all();
  const p = results.map((r) => [r.debut - MARGE_LECONS, r.fin + MARGE_LECONS]);
  p.push([u.lecons_jusqua - 30 * 86400_000 - MARGE_LECONS, u.lecons_jusqua + MARGE_LECONS]);
  return p;
}
export function dansPeriodes(periodes, date) {
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const t = Date.parse(date + "T12:00:00Z");
  return Number.isFinite(t) && periodes.some(([a, b]) => t >= a && t <= b);
}
// Date de la fiche, lue dans la classe enregistrée sur le serveur (jamais envoyée par le navigateur)
export async function dateFicheLecon(env, userId, fiche) {
  const m = MOTIF_LECON.exec(fiche || "");
  if (!m) return null;
  const l = await env.DB.prepare(
    `SELECT json_extract(j.value, '$.date') AS d FROM classes c, json_each(c.data, '$.lecons') j
       WHERE c.id = ? AND c.user_id = ? AND c.deleted = 0 AND json_extract(j.value, '$.id') = ? LIMIT 1`
  ).bind(m[1], userId, m[2]).first();
  return l && typeof l.d === "string" ? l.d : null;
}
// Droit pour UNE fiche de leçon : { droit, horsMois }. Formule au mois : la fiche doit être datée dans un mois payé ;
// sinon, les autres droits (premiers abonnés, essai, année scolaire avant le 7 janvier) s'appliquent comme sans la formule.
export async function droitLeconFiche(env, u, acces, fiche, now = Date.now()) {
  const d = await droitLecon(env, u, acces, now);
  if (d !== "lecons" || aVie(u)) return { droit: d, horsMois: false };
  if (dansPeriodes(await periodesLecons(env, u), await dateFicheLecon(env, u.id, fiche))) return { droit: d, horsMois: false };
  return { droit: await droitLecon(env, { ...u, lecons_jusqua: null }, acces, now), horsMois: true };
}

// Aide par l'IA : formule au mois, premiers abonnés, et jusqu'à la bascule les abonnés (jamais l'essai)
export async function droitIA(env, u, acces, now = Date.now()) {
  const d = await droitLecon(env, u, acces, now);
  return !!d && d !== "essai" && d !== "annee";
}

// Essai gratuit : une seule fiche de leçon par matière (choix du propriétaire, 20/12/2026). La première fiche imprimée
// d'une matière devient la fiche d'essai de cette matière (table essai_lecons) : elle se réimprime pendant tout l'essai,
// même après des corrections ; les autres fiches de cette matière se débloquent avec une formule.
const MOTIF_LECON = /^([A-Za-z0-9_-]{1,64}):lecon:([A-Za-z0-9_-]{1,64})$/;

// Matières déjà prises pendant l'essai : { matière: identifiant de la fiche }
export async function essaiLecons(env, userId) {
  const { results } = await env.DB.prepare(`SELECT discipline, fiche_id FROM essai_lecons WHERE user_id = ?`).bind(userId).all();
  return Object.fromEntries(results.map((r) => [r.discipline, r.fiche_id]));
}

export async function estFicheEssai(env, userId, fiche) {
  return !!(await env.DB.prepare(`SELECT 1 FROM essai_lecons WHERE user_id = ? AND fiche_id = ?`).bind(userId, fiche).first());
}

// Prend la fiche d'essai d'une matière. La matière est lue dans la classe enregistrée sur le serveur (jamais envoyée par le navigateur).
// Renvoie { ok: true, discipline } ; { ok: false, discipline, raison: "prise" } (matière déjà utilisée par une autre fiche) ;
// { ok: false, raison: "introuvable" } (fiche pas encore enregistrée sur le serveur).
export async function prendreEssaiLecon(env, userId, fiche, now = Date.now()) {
  const m = MOTIF_LECON.exec(fiche || "");
  if (!m) return { ok: false, raison: "introuvable" };
  const l = await env.DB.prepare(
    `SELECT json_extract(j.value, '$.discipline') AS d FROM classes c, json_each(c.data, '$.lecons') j
       WHERE c.id = ? AND c.user_id = ? AND c.deleted = 0 AND json_extract(j.value, '$.id') = ? LIMIT 1`
  ).bind(m[1], userId, m[2]).first();
  const discipline = l && typeof l.d === "string" && /^[a-z0-9_-]{1,20}$/.test(l.d) ? l.d : null;
  if (!discipline) return { ok: false, raison: "introuvable" };
  await env.DB.prepare(`INSERT OR IGNORE INTO essai_lecons (user_id, discipline, fiche_id, cree_le) VALUES (?, ?, ?, ?)`).bind(userId, discipline, fiche, now).run();
  const r = await env.DB.prepare(`SELECT fiche_id FROM essai_lecons WHERE user_id = ? AND discipline = ?`).bind(userId, discipline).first();
  return r && r.fiche_id === fiche ? { ok: true, discipline } : { ok: false, discipline, raison: "prise" };
}
