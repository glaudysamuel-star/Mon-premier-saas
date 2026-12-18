# Vidéo tutoriel « Bulletins de notes »

- `ficheo-bulletins.mp4` : 1080 × 1920 (vertical, pour WhatsApp, Facebook et TikTok), 73 s, musique et effets, **sans voix pour l'instant** (texte de la voix off dans `VOIX.md`). Aucun prix.
- Captures réelles de l'application, données fictives (classe CE1 A, EPP Les Flamboyants, élèves fictifs).

Refaire la vidéo :
1. Serveurs locaux démarrés (voir `tests/lancer.sh`), puis `node captures.js` (refait les `cap-*.png`).
2. `DUREE=73 python3 sons.py` (musique et effets : `bande-son.wav`).
3. `node rendu.js 73 image.mp4` (`node rendu.js 73 x 5,12,20` fait seulement des captures)
4. `ffmpeg -i image.mp4 -i bande-son.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 160k -shortest ficheo-bulletins.mp4`
