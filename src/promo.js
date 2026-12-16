// Fichéo — promotion de Noël : l'année scolaire à 2 000 F et la formule école à 1 500 F par classe, jusqu'au 6 janvier 2027 inclus.
// Le serveur décide seul du prix payé (jamais le navigateur). Le 7 janvier à 0 h (heure d'Abidjan = UTC), les prix
// de l'admin (onglet Offres) reviennent tout seuls. Pendant la promotion, l'impression des conseillers pédagogiques est gratuite
// (src/iepp.js, droitConseiller : droit « noel »).
// Si l'admin a mis un prix plus bas que la promotion, c'est le sien qui compte.
export const PROMO = { prix: { annee_scolaire: 2000, ecole: 1500 }, fin: Date.UTC(2027, 0, 7), libelle: "Cadeau de Noël", finTexte: "6 janvier" };

export const promoActive = (now = Date.now()) => now < PROMO.fin;

// Prix à payer pour une offre (ligne de la table offres ; pour la formule école, prix PAR CLASSE) ; prixNormal seulement pendant la promotion
export function prixEffectif(offre, now = Date.now()) {
  const normal = Number(offre && offre.prix_xof) || 0, promo = offre && PROMO.prix[offre.type];
  if (promo && promoActive(now) && normal > promo) return { prix: promo, prixNormal: normal };
  return { prix: normal, prixNormal: null };
}
