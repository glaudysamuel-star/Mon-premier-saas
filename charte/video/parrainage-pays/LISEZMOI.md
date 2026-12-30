# Vidéo « Parrainage dans les 8 pays et ambassadeurs »

- Demande du propriétaire (30/12/2026) : le parrainage pour les enseignants hors Côte d'Ivoire (Sénégal, Mali, Burkina Faso, Bénin, Cameroun, Togo, Niger, Gabon), et l'annonce : Fichéo recherche un ambassadeur dans chacun de ces pays ; **jusqu'au 2 janvier 2027 à minuit**, l'enseignant qui aura le plus de parrainages dans son pays sera choisi comme ambassadeur, rémunéré sur chaque compte abonné avec son lien pendant 24 mois.
- Règles reprises du code (`src/parrainage.js`, `src/ambassadeurs.js`) : le collègue invité a un essai plus long ; le parrain gagne des jours gratuits quand le collègue paie ; l'ambassadeur touche une part des abonnements payés par ses filleuls pendant 24 mois ; **condition pour être nommé : avoir payé l'abonnement annuel** (dit dans la vidéo). Aucun pourcentage, aucun prix à l'écran.
- `ficheo-parrainage-pays.mp4` (TikTok, 51,9 s, avec la voix) ; `-facebook-reels.mp4` et `-facebook-4x5.mp4` (46,7 s, sans « lien dans la bio »).
- Captures : `captures.js` (compte fictif du Sénégal, NDIAYE Fatou ; la collègue invitée SARR Moussa). Les chiffres de la carte « Inviter des collègues » sont fictifs (réponse remplacée dans le navigateur), ce que dit la mention à l'écran.
- Pas de numéro WhatsApp, aucune adresse de site, aucun prix.
- **À ne plus publier après le 2 janvier 2027 à minuit** (fin de la campagne).

## Refaire la vidéo
Comme `../ia-remplit-tout/` : `python3 gen.py`, `node rendu.js D image.mp4`, `DUREE=D python3 sons.py`, puis avec la voix `python3 ../aligner.py voix-off.mp3 VOIX.md`, DEBUTS dans `gen.py`, `python3 mixer.py`.
