# Vidéo « Photos des élèves » (la photo de chaque élève sur son bulletin)

- `ficheo-photos-eleves.mp4` : 1080 × 1920 (vertical, TikTok d'abord), 44,5 s, voix off `voix-off.mp3` (reçue le 22/12/2026, texte dans `VOIX.md`) ; musique et effets fabriqués ici.
- But : montrer « Bulletins de notes → Photos des élèves » : toucher un élève, le photographier avec le téléphone, la photo s'imprime en haut de son bulletin. Rappel : dans le compte de l'enseignant seulement, avec l'accord des parents. Aucun prix.
- Captures : `captures.js`, compte fictif, classe CM1 aux noms inventés, base locale seulement. Les « photos » des élèves sont des **portraits dessinés** (dessins originaux, `eleve-dessin.jpg`), jamais des photos d'enfants réels ; la vidéo l'écrit à l'écran.
- Fin : slogan sous le logo, puis « Abonnez-vous ».

## Refaire
1. Lancer les serveurs locaux, puis `node captures.js`.
2. `DUREE=46 python3 sons.py`, puis `node rendu.js 46 image.mp4`.
3. `ffmpeg -i image.mp4 -i bande-son.wav -filter_complex "[1:a]afade=t=out:st=44.5:d=1.5,loudnorm=I=-14:TP=-1.5[a]" -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 160k -t 46 ficheo-photos-eleves.mp4`

Avec une voix off : faire comme `../prochaine-etape/` (recaler les scènes et `SOUS` sur les pauses de la voix, puis `mixer.py`).

Voix off posée le 22/12/2026 : scènes et sous-titres recalés sur ses pauses (44,5 s). Refaire : `DUREE=44.5 python3 sons.py`, `node rendu.js 44.5 image.mp4`, puis `python3 mixer.py`.
