# Vidéo de vente « M. Konan et M. Digbeu » (méthode AIDA)

- `ficheo-deux-enseignants.mp4` : 1080 × 1920 (vertical, pour TikTok d'abord), 76,5 s, **avec voix off** (`voix-off.mp3`, reçue le 19/12/2026, texte dans `VOIX.md`) ; sous-titres et scènes calés phrase par phrase sur la voix, musique et effets baissés sous la voix.
- Deux enseignants de la même école (EPP Les Flamboyants, fictive) : M. Konan (anciennes méthodes : tout à la main, en retard malgré ses efforts) et M. Digbeu (Fichéo : fiches PNAPAS en quelques minutes, compositions, fiches de résultats et bulletins calculés, fiches à l'heure chez le directeur, en règle devant le conseiller et l'inspecteur, registre d'appel et tableau d'affichage à jour).
- Personnages fictifs, dessins originaux (aucun dessin d'un autre créateur). Captures réelles de l'application, données fictives, reprises des vidéos `aida/`, `aida-compositions/`, `directeurs/` et des captures `../captures/recap` et `../captures/fiches`. Aucun prix.

## Refaire la vidéo
1. `DUREE=76.5 python3 sons.py` → `bande-son.wav`
2. `node rendu.js 76.5 image.mp4` (`node rendu.js 76.5 x 5,12,20` fait seulement des captures)
3. Sans voix : `ffmpeg -i image.mp4 -i bande-son.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 160k -af loudnorm=I=-14:TP=-1.5 -shortest ficheo-deux-enseignants.mp4`
   Avec la voix (`voix-off.mp3`) : relever les pauses, caler `SOUS`, les scènes de `video.html` et les effets de `sons.py`, refaire 1 et 2, puis `python3 mixer.py` (régler `DUREE`).
