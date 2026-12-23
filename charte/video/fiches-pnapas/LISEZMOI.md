# Vidéo « Fiches pratiques PNAPAS avec l'aide par l'IA »

- `ficheo-fiches-pnapas.mp4` : 1080 × 1920 (vertical, TikTok d'abord), 50 s, musique et effets fabriqués ici (`sons.py`), sans voix pour l'instant (texte à enregistrer : `VOIX.md`).
- But : au CP et au CE, Ma classe → Fiches de leçon ; disciplines de français et maths ; en-tête rempli par Fichéo ; « Remplir avec l'aide de l'IA » ; déroulement « Je fais / Nous faisons / Tu fais » ; fiche « FICHE PRATIQUE PNAPAS » en A4 ou PDF ; relire et corriger. Aucun prix, aucune adresse de site.
- Captures : `captures.js` (serveurs locaux, compte de dev 8, classe CE2 A fictive). Le texte « Le marché du village » est inventé ; **l'IA est simulée dans le navigateur** (`PROPOSITION` dans `captures.js`, aucun appel à Anthropic). Rien n'est recopié des fiches PNAPAS reçues.
- Fin : slogan sous le logo, puis « Abonnez-vous ».

## Refaire
1. Lancer les serveurs locaux, puis `node captures.js`.
2. `DUREE=50 python3 sons.py`, puis `node rendu.js 50 image.mp4` (`node rendu.js 50 x 2,6,10` : aperçus seulement).
3. `ffmpeg -i image.mp4 -i bande-son.wav -filter_complex "[1:a]afade=t=out:st=48.5:d=1.5,loudnorm=I=-14:TP=-1.5[a]" -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 160k -t 50 ficheo-fiches-pnapas.mp4`

Avec une voix off : recaler les scènes (`--t`, `--f`) et `SOUS` de `video.html` sur les pauses de la voix (`ffmpeg -i voix-off.mp3 -af silencedetect=noise=-35dB:d=0.2 -f null -`), refaire l'étape 2, puis `python3 mixer.py` (régler `DUREE`).
