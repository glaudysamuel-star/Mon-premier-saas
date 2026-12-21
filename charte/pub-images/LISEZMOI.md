# Images publicitaires (Facebook, Instagram, WhatsApp)

- `ficheo-pub-1.png` à `ficheo-pub-6.png` : 1080 × 1350 (format 4:5 du fil Facebook). Thèmes : fiches PNAPAS, aide IA, notes et bulletins, registre d'appel, directeurs, conseillers.
- Style inspiré d'une publicité « grand téléphone + slogan en deux couleurs » : téléphone avec une vraie capture de l'application, feuille A4 imprimée derrière, slogan « Je …, Fichéo … », appel à l'action WhatsApp. Données fictives (« Exemple fictif »), pas de prix, pas d'adresse du site.
- Captures reprises de `../video/*/cap-*.png`.

## Refaire les images
`node rendu.js` (Playwright). Textes et captures dans la liste `A` de `rendu.js`, mise en page dans `affiche.html`.

## Version avec enseignants dessinés
- `ficheo-pub-enseignant-1.png` à `-6.png` : mêmes thèmes, avec un enseignant ou une enseignante dessiné (illustration, pas une photo), en classe (tableau noir) ou à la maison. Le personnage tient la feuille imprimée, le téléphone montre l'écran de Fichéo.
- Personnages et décors : `personnages.js` (`femme()`, `homme()`, `decor('classe' | 'maison')`). Mise en page : `affiche-perso.html`. Rendu : `node rendu-perso.js` (ou `node rendu-perso.js 3` pour une seule image).
- Pour de vraies photos : en remplaçant le personnage par une photo détourée (droits d'utilisation obligatoires, accord écrit de la personne photographiée).

## Version avec photo
- `ficheo-pub-photo-1.png` à `-3.png` (enseignante, `photo-enseignante-classe.png`) et `-4.png` à `-6.png` (enseignant, `photo-enseignant-classe.png`) : photos fournies par le propriétaire de Fichéo, personnes générées par IA : ne jamais la présenter comme une vrai utilisateur ni leur prêter un témoignage) + téléphone avec l'écran de Fichéo + slogan.
- Mise en page : `affiche-photo.html` ; rendu : `node rendu-photo.js` (liste `A` : photo, textes, capture). Pour une nouvelle photo : l'ajouter ici (format 4:5, espace libre à gauche) et une ligne dans `A`.
