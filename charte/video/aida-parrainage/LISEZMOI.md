# Vidéo de vente « Gagnez des jours gratuits avec votre lien » (parrainage, méthode AIDA)

- `ficheo-aida-parrainage.mp4` : 1080 × 1920 (vertical, pour TikTok d'abord), 82,5 s. **Version sans voix** pour l'instant (musique et effets) : texte de la voix off dans `VOIX.md` ; temps estimés sur la longueur du texte, à recaler quand la voix sera enregistrée.
- Même modèle que `../aida-compositions/`. Message : un enseignant gagne des jours gratuits en partageant son lien personnel (Mon compte → Inviter des collègues → Partager sur WhatsApp). Le collègue invité a 18 jours d'essai au lieu de 14 ; 1 mois gratuit par collègue qui achète une formule, 2 mois pour l'année scolaire ; au plus 365 jours par an ; jours en attente jusqu'au premier paiement.
- Inspirée d'une capture de la carte réelle envoyée par le propriétaire (non conservée : elle montrait l'adresse du site et de vrais chiffres). Ici : chiffres fictifs, lien affiché « Votre lien personnel Fichéo ».
- Méthode AIDA : **Attention** (fin de l'essai, « comment tu fais ? ») → **Intérêt** (Mon compte, le lien prêt, WhatsApp, 18 jours pour le collègue) → **Désir** (1 mois, 2 mois, 150 jours, les jours qui attendent) → **Action** (trois gestes, « FICHÉO » sur WhatsApp) → fin (slogan, « Abonnez-vous ! »).
- **Si les réglages du parrainage changent (admin, onglet Parrainage), la vidéo devient fausse** : changer `captures.js`, `video.html` et `VOIX.md`, puis refaire.

## Refaire la vidéo
Il faut Playwright, ffmpeg et les serveurs locaux (`tests/lancer.sh` les démarre ; ou les deux commandes de `AGENTS.md`).
1. `node captures.js` (base LOCALE seulement) → `cap-*.png` (compte dev:8 ; la réponse de `/api/me/parrainage` est remplacée dans le navigateur par des chiffres fictifs)
2. `python3 sons.py` → `bande-son.wav` (les effets sont lus dans `video.html` : recaler les scènes suffit)
3. `node rendu.js 82.5 image.mp4` (`node rendu.js 82.5 x 5,12,20` fait seulement des captures)
4. Sans voix : `ffmpeg -i image.mp4 -i bande-son.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 160k -af loudnorm=I=-14:TP=-1.5 -shortest ficheo-aida-parrainage.mp4`
   Avec la voix (`voix-off.mp3`) : relever les pauses (`ffmpeg -i voix-off.mp3 -af silencedetect=noise=-35dB:d=0.2 -f null -`), caler `SOUS`, les scènes et `FIN` de `video.html`, refaire 2 et 3 (`DUREE=… python3 sons.py`), puis `python3 mixer.py` (régler `DUREE`).
