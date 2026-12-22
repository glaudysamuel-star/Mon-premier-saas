# Vidéo « Photographiez votre liste d'élèves »

- `ficheo-photo-liste.mp4` : 1080 × 1920 (vertical, TikTok d'abord), 45,5 s, voix off `voix-off.mp3` (reçue le 22/12/2026, texte dans `VOIX.md`) ; musique et effets fabriqués ici.
- But : faire connaître la photo de la liste d'élèves. Seuls 37 % des inscrits ajoutent leurs élèves : c'est l'étape où beaucoup s'arrêtent. Aucun prix.
- Captures : `captures.js`, avec un compte fictif, une classe CM1 et des noms inventés, sur la base locale seulement. La lecture de la photo est imitée dans la page : aucun appel à l'IA, aucune vraie liste. Le cahier d'appel est dessiné dans `video.html` avec les mêmes noms inventés. Le personnage est un dessin original, pas une vraie personne.
- Fin : slogan sous le logo, puis « Abonnez-vous ».

## Refaire
1. Lancer les serveurs locaux, puis `node captures.js`.
2. `DUREE=43 python3 sons.py` → `bande-son.wav`.
3. `node rendu.js 43 image.mp4` (avec `node rendu.js 43 x 2,12` : seulement des images d'aperçu).
4. `ffmpeg -i image.mp4 -i bande-son.wav -filter_complex "[1:a]afade=t=out:st=41.5:d=1.5,loudnorm=I=-14:TP=-1.5[a]" -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 160k -t 43 ficheo-photo-liste.mp4`

Voix off posée le 22/12/2026 : scènes et sous-titres recalés sur ses pauses (45,5 s). Refaire : `DUREE=45.5 python3 sons.py`, `node rendu.js 45.5 image.mp4`, puis `python3 mixer.py`.
