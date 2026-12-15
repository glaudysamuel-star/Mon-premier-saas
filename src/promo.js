// Fichéo — promotion de Noël : l'année scolaire à 2 000 F, jusqu'au 6 janvier 2027 inclus.
// Le serveur décide seul du prix payé (jamais le navigateur). Le 7 janvier à 0 h (heure d'Abidjan = UTC), le prix
// de l'admin (onglet Offres) revient tout seul. Si l'admin a mis un prix plus bas que la promotion, c'est le sien qui compte.
export const PROMO = { type: "annee_scolaire", prix: 2000, fin: Date.UTC(2027, 0, 7), libelle: "Cadeau de Noël", finTexte: "6 janvier" };

export const promoActive = (now = Date.now()) => now < PROMO.fin;

// Prix à payer pour une offre (ligne de la table offres) ; prixNormal seulement pendant la promotion
export function prixEffectif(offre, now = Date.now()) {
  const normal = Number(offre && offre.prix_xof) || 0;
  if (offre && offre.type === PROMO.type && promoActive(now) && normal > PROMO.prix) return { prix: PROMO.prix, prixNormal: normal };
  return { prix: normal, prixNormal: null };
}
