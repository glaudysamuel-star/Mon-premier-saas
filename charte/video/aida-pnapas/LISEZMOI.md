# Vidéo de vente « Fiches pratiques PNAPAS » (méthode AIDA)

- `ficheo-aida-pnapas.mp4` : 1080 × 1920 (vertical, pour TikTok d'abord), 75,8 s, **sans voix pour l'instant** (texte à enregistrer : `VOIX.md`) ; sous-titres mot à mot, enseignante dessinée, musique et effets fabriqués par `sons.py`.
- Demande du propriétaire (23/12/2026). Méthode AIDA : **Attention** (une soirée à écrire la fiche PNAPAS à la main ; thème, séquence, contenus, mise en situation, déroulement… et demain on recommence) → **Intérêt** (sur le téléphone, CP1 → CE2, français et maths ; séquence de la semaine d'après le guide ; exploitation de texte : vocabulaire, orthographe, grammaire ou conjugaison ; « Remplir avec l'aide de l'IA », Je fais / Nous faisons / Tu fais) → **Désir** (fiche A4 prête en quelques minutes, à votre nom, avec école, IEPP et DRENA ; plus de nuits blanches, du temps pour la famille) → **Action** (14 jours gratuits, « FICHÉO » sur WhatsApp) → fin (slogan, « Abonnez-vous ! »).
- Captures reprises de `../tutoriel-pnapas/` (données fictives, aide par l'IA simulée : voir son `captures.js`). Aucun prix, aucune adresse de site, aucune personne présentée comme une vraie utilisatrice.
- **`video.html` est fabriqué par `gen.py`** : ne pas le modifier à la main.

## Refaire la vidéo
Il faut Playwright et ffmpeg.
1. `python3 gen.py` → `video.html` (il affiche la durée)
2. `DUREE=<durée> python3 sons.py` → `bande-son.wav`
3. `node rendu.js <durée> image.mp4`
4. Sans voix : `ffmpeg -i image.mp4 -i bande-son.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 160k -af loudnorm=I=-14:TP=-1.5 -shortest ficheo-aida-pnapas.mp4`
   Avec la voix (`voix-off.mp3`) : relever les pauses (`ffmpeg -i voix-off.mp3 -af silencedetect=noise=-35dB:d=0.2 -f null -`), écrire le début et la fin de chaque paragraphe dans `DEBUTS` de `gen.py`, refaire 1 à 3, puis `python3 mixer.py` (régler `DUREE`).
