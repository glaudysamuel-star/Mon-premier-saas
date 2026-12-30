# Vidéo « L'aide par l'IA : 3 essais gratuits »

- `ficheo-ia-essai.mp4` : 1080 × 1920 (vertical, TikTok d'abord), 64,3 s, **avec voix off** (`voix-off.mp3`, reçue le 30/12/2026 ; texte dans `VOIX.md`) ; musique et effets fabriqués par `sons.py`.
- Demande du propriétaire (30/12/2026). Déroulé : titre ; 3 essais offerts pendant l'essai gratuit, sur la fiche de son choix ; fiche de leçon (bouton, déroulement prêt en une minute) ; préscolaire (programme officiel repris, déroulement pour les tout-petits) ; plan de session (objectif de la semaine → toutes les séances) ; fiche de réflexion (quelques mots → mis au propre, suggestions) ; relire, corriger, imprimer, l'enseignant reste l'auteur ; abonnement à l'année scolaire avant le 7 janvier : IA comprise jusqu'au 31 août, puis formule à part (scène ajoutée à la demande du propriétaire, 30/12/2026, règle de `src/lecons.js`) ; slogan, essai gratuit de 14 jours « lien dans la bio », « Abonnez-vous ».
- Remplace, pour la promotion, `../aide-ia/` (20/12/2026 : fiches de leçon seulement, abonnés, fin sur WhatsApp).
- Pas de numéro WhatsApp (demande du 29/12/2026), aucune adresse de site, aucun prix.
- Captures : `captures.js` (serveurs locaux, compte dev:8 en essai gratuit, trois classes fictives). **L'aide par l'IA y est simulée dans le navigateur** : aucun appel à Anthropic ; les propositions montrées sont des exemples écrits pour la vidéo (`EXEMPLES`), ce que dit la mention à l'écran. Chaque bouton est montré avec « 3 essais ».
- **`video.html` est fabriqué par `gen.py`** : ne pas le modifier à la main.

## Refaire la vidéo
1. `python3 gen.py` → `video.html` (il affiche la durée D) ; aperçus : `node rendu.js D x 5,12,20`
2. `node rendu.js D image.mp4` puis `DUREE=D python3 sons.py`
3. Avec la voix (`voix-off.mp3`) : `python3 ../aligner.py voix-off.mp3 VOIX.md`, recopier DEBUTS dans `gen.py`, refaire 1 et 2, régler `DUREE` dans `mixer.py`, puis `python3 mixer.py` → `ficheo-ia-essai.mp4`.

**À ne plus publier à partir du 7 janvier 2027** : la scène « avant le 7 janvier » ne sera plus vraie. Après cette date, retirer le paragraphe « offre » de `gen.py` et refaire la vidéo.
