# Vidéo « Un enseignant a déjà gagné 4 mois gratuits » (parrainage)

- `ficheo-parrainage-4-mois.mp4` : 1080 × 1920 (vertical, TikTok d'abord), 68,5 s, **sans voix pour l'instant** : musique et effets (`sons.py`), sous-titres calés sur une lecture estimée de `VOIX.md`.
- But : pousser les abonnés à parrainer, avec un fait réel (un enseignant a gagné 120 jours, soit 4 mois), sans nom ni témoignage inventé.
- Reprend le style et les captures de `../aida-parrainage/` (données fictives, « Votre lien personnel Fichéo » au lieu de l'adresse).
- **Si les réglages du parrainage changent (admin, onglet Parrainage), la vidéo devient fausse.**

## Refaire
1. `python3 sons.py` → `bande-son.wav` (effets lus dans `video.html`)
2. `node rendu.js 68.5 image.mp4` (`node rendu.js 68.5 x 5,12` : captures seulement)
3. `ffmpeg -y -i image.mp4 -i bande-son.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 160k -af loudnorm=I=-14:TP=-1.5 -shortest ficheo-parrainage-4-mois.mp4`

Avec la voix off : relever les pauses (`ffmpeg -i voix-off.mp3 -af silencedetect=noise=-35dB:d=0.2 -f null -`), recaler `SOUS`, les scènes et `FIN` de `video.html`, refaire 1 et 2, puis mixer comme `../aida-parrainage/mixer.py`.
