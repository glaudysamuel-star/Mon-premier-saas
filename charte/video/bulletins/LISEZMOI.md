# Vidéo tutoriel « Bulletins de notes »

- `ficheo-bulletins.mp4` : 1080 × 1920 (vertical, pour WhatsApp, Facebook et TikTok), 78 s, voix off (`voix-off.mp3`, nouvelle version reçue le 18/12/2026, texte dans `VOIX.md`), musique et effets ; scènes calées sur les pauses de la voix (voir `mixer.py`). Aucun prix.
- Captures réelles de l'application, données fictives (classe CE1 A, EPP Les Flamboyants, élèves fictifs).

Refaire la vidéo :
1. Serveurs locaux démarrés (voir `tests/lancer.sh`), puis `node captures.js` (refait les `cap-*.png`).
2. `DUREE=78 python3 sons.py` (musique et effets : `bande-son.wav`).
3. `node rendu.js 78 image.mp4` (`node rendu.js 78 x 5,12,20` fait seulement des captures)
4. `python3 mixer.py` : voix off depuis 0 s, musique baissée dessous → `ficheo-bulletins.mp4`
