# Vidéo de vente « Gagnez des jours gratuits avec votre lien » (parrainage, méthode AIDA)

- `ficheo-aida-parrainage.mp4` : 1080 × 1920 (vertical, pour TikTok d'abord), 76,5 s, **avec voix off** (`voix-off.mp3`, reçue le 19/12/2026, texte dans `VOIX.md`) ; sous-titres et scènes calés paragraphe par paragraphe sur la voix (pauses relevées avec silencedetect, paragraphes placés d'après leur nombre de syllabes), musique et effets baissés sous la voix.
- Même modèle que `../aida-compositions/`. Message : un enseignant gagne des jours gratuits en partageant son lien personnel (Mon compte → Inviter des collègues → Partager sur WhatsApp). Le collègue invité a 18 jours d'essai au lieu de 14 ; 1 mois gratuit par collègue qui achète une formule, 2 mois pour l'année scolaire ; au plus 365 jours par an ; jours en attente jusqu'au premier paiement.
- Inspirée d'une capture de la carte réelle envoyée par le propriétaire (non conservée : elle montrait l'adresse du site et de vrais chiffres). Ici : chiffres fictifs, lien affiché « Votre lien personnel Fichéo ».
- Méthode AIDA : **Attention** (fin de l'essai, « comment tu fais ? ») → **Intérêt** (Mon compte, le lien prêt, WhatsApp, 18 jours pour le collègue) → **Désir** (1 mois, 2 mois, 150 jours, les jours qui attendent) → **Action** (trois gestes, « FICHÉO » sur WhatsApp) → fin (slogan, « Abonnez-vous ! »).
- **Si les réglages du parrainage changent (admin, onglet Parrainage), la vidéo devient fausse** : changer `captures.js`, `video.html` et `VOIX.md`, puis refaire.

## Refaire la vidéo
Il faut Playwright, ffmpeg et les serveurs locaux (`tests/lancer.sh` les démarre ; ou les deux commandes de `AGENTS.md`).
1. `node captures.js` (base LOCALE seulement) → `cap-*.png` (compte dev:8 ; la réponse de `/api/me/parrainage` est remplacée dans le navigateur par des chiffres fictifs)
2. `python3 sons.py` → `bande-son.wav` (les effets sont lus dans `video.html` : recaler les scènes suffit)
3. `node rendu.js 76.5 image.mp4` (`node rendu.js 76.5 x 5,12,20` fait seulement des captures)
4. `python3 mixer.py` → `ficheo-aida-parrainage.mp4` (voix, musique et effets).
   Pour une nouvelle voix : relever les pauses (`ffmpeg -i voix-off.mp3 -af silencedetect=noise=-35dB:d=0.2 -f null -`), caler `SOUS`, les scènes et `FIN` de `video.html`, refaire 2 et 3 (`DUREE=… python3 sons.py`), puis `python3 mixer.py` (régler `DUREE`).
