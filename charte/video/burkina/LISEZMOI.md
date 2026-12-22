# Vidéo « Enseignants du Burkina Faso » (notes et moyennes)

- `ficheo-burkina.mp4` : 1080 × 1920 (vertical, TikTok d'abord), 44 s, voix off `voix-off.mp3` (reçue le 22/12/2026, texte dans `VOIX.md`), musique et effets fabriqués ici.
- But : faire venir les premiers enseignants burkinabè sur ce que Fichéo fait déjà pour eux : matières écrites par l'enseignant, saisie des notes, totaux, moyennes, rangs, fiche des résultats et bulletins (en-tête « BURKINA FASO »). Aucun prix.
- Captures : `captures.js` (compte fictif inscrit au Burkina Faso, CM2 de 30 élèves aux noms inventés, base locale seulement). Personnages dessinés (dessins originaux), pas de vraie personne.
- Fin : slogan sous le logo, puis « Abonnez-vous ».

## Refaire
1. Serveurs locaux, puis `node captures.js`
2. `DUREE=46 python3 sons.py` → `bande-son.wav`
3. `node rendu.js 46 image.mp4` (`node rendu.js 46 x 2,12` : captures seulement)
4. `ffmpeg -i image.mp4 -i bande-son.wav -filter_complex "[1:a]afade=t=out:st=44.5:d=1.5,loudnorm=I=-14:TP=-1.5[a]" -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 160k -t 46 ficheo-burkina.mp4`

Avec une voix off : relever ses pauses (`ffmpeg -i voix-off.mp3 -af silencedetect=noise=-35dB:d=0.2 -f null -`), recaler `SOUS`, les scènes et `FIN` de `video.html`, puis mixer comme `../parrainage-4-mois/mixer.py`.

Voix off posée le 22/12/2026 : scènes et sous-titres recalés sur ses pauses (vidéo de 44 s). Refaire : `DUREE=44 python3 sons.py`, `node rendu.js 44 image.mp4`, puis `python3 mixer.py`.
