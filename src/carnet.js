// Fichéo — formules de la version 2 : année scolaire et carnet de fiches.
// Tout est décidé ici, côté serveur : la date de fin de l'année scolaire, le nombre de fiches restantes,
// et le retrait d'une fiche du carnet (une seule opération, jamais deux fois, jamais sans fiche restante).

const JOUR = 86400_000;
export const ESSAI_JOURS = 14; // essai gratuit (sans le bonus de parrainage)
export const DUREE_FICHE = 7 * JOUR; // une fiche débloquée se réimprime gratuitement pendant 7 jours
export const VALIDITE_CARNET = 365 * JOUR; // les fiches achetées sont valables 12 mois
export const TYPES_OFFRE = ["duree", "annee_scolaire", "carnet", "ecole", "espace_directeur", "espace_conseiller", "iepp", "lecons", "lecon_unite", "fiches_pretes", "lecture_unite"];
// Offres proposées aux enseignants (page Abonnement) ; « ecole » et « espace_directeur » se paient depuis Mon école
// Le carnet de 10 fiches, « Fiches de leçon + IA » au mois et la fiche de leçon à l'unité ne sont plus vendus (choix du
// propriétaire, 01/01/2027) : ceux qui les ont achetés gardent ce qu'ils ont payé. « fiches_pretes » : fiches toutes prêtes
// jusqu'à la fin du trimestre scolaire, réservée aux abonnés à l'année (src/worker.js, route des commandes).
export const OFFRES_ENSEIGNANT = ["duree", "annee_scolaire", "fiches_pretes"];
// Fins des trimestres scolaires (dernier jour compris, heure d'Abidjan = UTC), données par le propriétaire :
// 2e trimestre jusqu'au 28 février 2027, 3e trimestre jusqu'au 31 mai 2027 (01/01/2027). Ajouter ici les trimestres
// de l'année suivante : après la dernière date, la formule n'est plus proposée.
export const FINS_TRIMESTRE = ["2027-02-28", "2027-05-31"];
// Fin (exclue, en ms) du trimestre en cours à la date « depart » : lendemain 0 h du dernier jour ; null si aucun trimestre connu
export function finTrimestre(depart) {
  for (const j of FINS_TRIMESTRE) { const [a, m, d] = j.split("-").map(Number), fin = Date.UTC(a, m - 1, d + 1); if (fin > depart) return fin; }
  return null;
}
// Formule école : prix de l'offre « ecole » × nombre de classes, au moins 3 classes (sinon moins cher que l'espace directeur seul)
export const MIN_CLASSES_ECOLE = 3;
export const MAX_CLASSES_ECOLE = 60;
// Fiches qui peuvent être débloquées (mêmes noms que les statistiques d'impression)
export const TYPES_FICHE = ["aser", "plan", "reflexion", "notes-compo", "notes-bilan", "notes-export", "ecole", "visite", "eps", "recap", "presences", "repartition", "lecon", "recap-export", "certificat", "liste", "bulletin", "journal", "prepa", "livret", "lecture", "leconsn"];
// Identifiant d'une fiche : « classe:aser », « classe:plan:id », « classe:notes:2 », « classe:notes:bilan »…
export const MOTIF_FICHE = /^[A-Za-z0-9_-]{1,64}:[a-z]{2,12}(:[A-Za-z0-9_-]{1,64})?$/;

// Fin de l'année scolaire : le 31 août qui suit (à minuit, heure d'Abidjan = UTC).
// Achat (ou fin actuelle) entre le 1er juin et le 31 août : 31 août de l'année suivante.
export function finAnneeScolaire(depart) {
  const d = new Date(depart);
  const annee = d.getUTCMonth() >= 5 ? d.getUTCFullYear() + 1 : d.getUTCFullYear(); // mois 5 = juin
  return Date.UTC(annee, 8, 1); // 1er septembre à 0 h = fin du 31 août
}

// Fiches encore utilisables (0 si le carnet a expiré)
export const fichesValables = (u, now = Date.now()) => (u.fiches_jusqua && now < u.fiches_jusqua ? u.fiches_restantes || 0 : 0);

// Deux réserves de fiches à l'unité : le carnet (toutes les fiches sauf, à partir du 7 janvier 2027, les fiches de leçon)
// et les fiches de leçon achetées une par une. Noms de colonnes fixes, jamais venus de la requête.
export const CARNET = { restantes: "fiches_restantes", jusqua: "fiches_jusqua", origine: "carnet" };
export const UNITES_LECON = { restantes: "lecons_credits", jusqua: "lecons_credits_jusqua", origine: "lecon" };
// Sénégal : fiches de lecture CI-CP achetées une par une (src/lecture-sn.js), à part du carnet et des fiches de leçon
export const UNITES_LECTURE = { restantes: "lecture_credits", jusqua: "lecture_credits_jusqua", origine: "lecture" };

// Ajoute des fiches au carnet (achat, geste de l'admin). Les fiches restantes repartent pour 12 mois.
export async function ajouterFiches(env, userId, n, now = Date.now(), r = CARNET) {
  return env.DB.prepare(
    `UPDATE users SET ${r.restantes} = (CASE WHEN COALESCE(${r.jusqua}, 0) > ?1 THEN COALESCE(${r.restantes}, 0) ELSE 0 END) + ?2,
       ${r.jusqua} = MAX(COALESCE(${r.jusqua}, 0), ?1 + ?3) WHERE id = ?4 RETURNING ${r.restantes} AS restantes, ${r.jusqua} AS jusqua`
  ).bind(now, n, VALIDITE_CARNET, userId).first();
}

// Fiches débloquées encore valables : { idFiche: jusqu'à }
export async function fichesDebloquees(env, userId, now = Date.now()) {
  const { results } = await env.DB.prepare(
    `SELECT fiche_id, jusqua FROM fiches_debloquees WHERE user_id = ? AND jusqua > ? ORDER BY jusqua DESC LIMIT 300`
  ).bind(userId, now).all();
  return Object.fromEntries(results.map((r) => [r.fiche_id, r.jusqua]));
}

// Débloque une fiche en retirant 1 fiche du carnet. Les deux écritures sont faites ensemble (transaction D1) :
// 1) la fiche est enregistrée seulement si le carnet n'est pas vide et qu'elle n'est pas déjà débloquée ;
// 2) le carnet perd une fiche seulement si l'étape 1 a bien eu lieu pour CETTE demande (jeton unique).
// Deux appuis rapides ne retirent donc qu'une fiche.
// Renvoie { resultat: "debloquee" | "deja" | "vide", jusqua }
export async function debloquerFiche(env, userId, ficheId, type, now = Date.now(), r = CARNET) {
  const jeton = [...crypto.getRandomValues(new Uint8Array(12))].map((b) => b.toString(16).padStart(2, "0")).join("");
  const jusqua = now + DUREE_FICHE;
  await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO fiches_debloquees (user_id, fiche_id, type, debut, jusqua, origine, jeton)
         SELECT id, ?2, ?3, ?4, ?5, '${r.origine}', ?6 FROM users WHERE id = ?1 AND ${r.restantes} > 0 AND COALESCE(${r.jusqua}, 0) > ?4
       ON CONFLICT(user_id, fiche_id) DO UPDATE SET type = excluded.type, debut = excluded.debut, jusqua = excluded.jusqua,
         origine = excluded.origine, jeton = excluded.jeton WHERE fiches_debloquees.jusqua <= ?4`
    ).bind(userId, ficheId, type, now, jusqua, jeton),
    env.DB.prepare(
      `UPDATE users SET ${r.restantes} = ${r.restantes} - 1 WHERE id = ?1 AND ${r.restantes} > 0
         AND EXISTS (SELECT 1 FROM fiches_debloquees WHERE user_id = ?1 AND fiche_id = ?2 AND jeton = ?3)`
    ).bind(userId, ficheId, jeton),
  ]);
  const ligne = await env.DB.prepare(`SELECT jusqua, jeton FROM fiches_debloquees WHERE user_id = ? AND fiche_id = ?`).bind(userId, ficheId).first();
  if (ligne && ligne.jeton === jeton) return { resultat: "debloquee", jusqua: ligne.jusqua };
  if (ligne && ligne.jusqua > now) return { resultat: "deja", jusqua: ligne.jusqua };
  return { resultat: "vide" };
}
