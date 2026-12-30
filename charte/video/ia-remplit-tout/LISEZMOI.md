# Vidéo « L'IA remplit vos fiches de fond en comble »

- Demande du propriétaire (30/12/2026), après le changement du même jour : l'IA remplit toutes les cases, même sur une fiche vide, et le plan hebdomadaire s'imprime au modèle officiel en couleur.
- `ficheo-ia-remplit-tout.mp4` : 1080 × 1920 (TikTok d'abord), 46,3 s, **avec voix off** (`voix-off.mp3`, reçue le 30/12/2026 ; texte dans `VOIX.md`), musique et effets de `sons.py`. Version Facebook : la phrase « Pour faire l'essai… lien dans la bio » est coupée de la voix (38,2 à 43,6 s, `voix-off-facebook.mp3`), l'écran de fin dit « lien sous la vidéo » (40,9 s).
- Déroulé : titre (l'IA remplit tout : plan de session, plan par groupes, fiche de réflexion, fiche de leçon) ; plan de session vide → objectifs et 8 séances ; plan imprimé au modèle officiel en couleur avec DRENA, IEP et école ; plan de lecture par groupes de niveau ; fiche de réflexion vide → toutes les rubriques ; relire, corriger, imprimer ; slogan, essai gratuit de 14 jours « lien dans la bio », « Abonnez-vous ».
- Pas de numéro WhatsApp, aucune adresse de site, aucun prix, aucune date limite (la vidéo reste valable après le 7 janvier).
- Captures : `captures.js` (serveurs locaux, compte dev:8, classe fictive CE1 A). **L'aide par l'IA y est simulée dans le navigateur** : aucun appel à Anthropic ; les propositions montrées sont des exemples écrits pour la vidéo (`EXEMPLES`), ce que dit la mention à l'écran.
- **`video.html` est fabriqué par `gen.py`** : ne pas le modifier à la main.

## Refaire la vidéo
1. `python3 gen.py` → `video.html` (il affiche la durée D) ; aperçus : `node rendu.js D x 5,12,20`
2. `node rendu.js D image.mp4` puis `DUREE=D python3 sons.py`
3. Avec la voix (`voix-off.mp3`) : `python3 ../aligner.py voix-off.mp3 VOIX.md`, recopier DEBUTS dans `gen.py`, refaire 1 et 2, régler `DUREE` dans `mixer.py`, puis `python3 mixer.py` → `ficheo-ia-remplit-tout.mp4`.
