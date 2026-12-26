# Vidéo « Le parent signale une absence » (espace Parents)

- `ficheo-absences-parents.mp4` : 1080 × 1920 (vertical, TikTok d'abord), 48 s, **avec la voix off** (`voix-off.mp3`, reçue le 26/12/2026, posée par `mixer.py` ; texte : `VOIX.md`) ; musique et effets fabriqués ici (`sons.py`).
- Demande du propriétaire (26/12/2026). Déroulé : page de l'enfant → « Signaler une absence » → jour, moment, motif → envoyé → l'enseignant le voit dans l'appel du jour → « Marquer absent » → le parent voit « Vu par l'enseignant ».
- Aucun prix, aucune adresse de site. Captures : `captures.js`, comptes fictifs (KOUAMÉ Christelle, KONAN Jeanne), classe CE1 aux noms inventés, base locale seulement ; dates au format français ; personnages dessinés.
- Fin : slogan sous le logo, puis « Abonnez-vous ».

## Refaire
1. Lancer les serveurs locaux, puis `node captures.js`.
2. `DUREE=48 python3 sons.py`, puis `node rendu.js 48 image.mp4`.
3. `python3 mixer.py` (voix off + musique) → `ficheo-absences-parents.mp4`.
