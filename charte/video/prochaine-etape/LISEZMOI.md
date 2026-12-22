# Vidéo « Prochaine étape » (bien démarrer en 3 étapes)

- `ficheo-prochaine-etape.mp4` : 1080 × 1920 (vertical, TikTok d'abord), 42,5 s, voix off `voix-off.mp3` (reçue le 22/12/2026, texte dans `VOIX.md`) ; musique et effets fabriqués ici.
- But : montrer aux nouveaux inscrits la carte « Prochaine étape » de l'accueil : créer la classe, ajouter les élèves (en photo), imprimer la première fiche. Aucun prix.
- Captures : `captures.js`, avec un compte fictif, une classe CM1 et des noms inventés, sur la base locale seulement. `cap-lus.png` vient de `../photo-liste/`. Le personnage est un dessin original, pas une vraie personne.
- Fin : slogan sous le logo, puis « Abonnez-vous ».

## Refaire
1. Lancer les serveurs locaux, puis `node captures.js`.
2. `DUREE=43 python3 sons.py`, puis `node rendu.js 43 image.mp4`.
3. `ffmpeg -i image.mp4 -i bande-son.wav -filter_complex "[1:a]afade=t=out:st=41.5:d=1.5,loudnorm=I=-14:TP=-1.5[a]" -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 160k -t 43 ficheo-prochaine-etape.mp4`

Avec une voix off : faire comme `../photo-liste/` (recaler les scènes et `SOUS` sur les pauses de la voix, puis `mixer.py`).

Voix off posée le 22/12/2026 : scènes et sous-titres recalés sur ses pauses (42,5 s). Refaire : `DUREE=42.5 python3 sons.py`, `node rendu.js 42.5 image.mp4`, puis `python3 mixer.py`.
