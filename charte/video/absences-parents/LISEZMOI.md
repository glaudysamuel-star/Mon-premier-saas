# Vidéo « Le parent signale une absence » (espace Parents)

- `ficheo-absences-parents.mp4` : 1080 × 1920 (vertical, TikTok d'abord), 54 s, **sans voix pour l'instant** (texte : `VOIX.md`) ; musique et effets fabriqués ici (`sons.py`).
- Demande du propriétaire (26/12/2026). Déroulé : page de l'enfant → « Signaler une absence » → jour, moment, motif → envoyé → l'enseignant le voit dans l'appel du jour → « Marquer absent » → le parent voit « Vu par l'enseignant ».
- Aucun prix, aucune adresse de site. Captures : `captures.js`, comptes fictifs (KOUAMÉ Christelle, KONAN Jeanne), classe CE1 aux noms inventés, base locale seulement ; dates au format français ; personnages dessinés.
- Fin : slogan sous le logo, puis « Abonnez-vous ».

## Refaire
1. Lancer les serveurs locaux, puis `node captures.js`.
2. `DUREE=54 python3 sons.py`, puis `node rendu.js 54 image.mp4`.
3. `ffmpeg -i image.mp4 -i bande-son.wav -filter_complex "[1:a]afade=t=out:st=52.5:d=1.5,loudnorm=I=-14:TP=-1.5[a]" -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 160k -t 54 ficheo-absences-parents.mp4`
