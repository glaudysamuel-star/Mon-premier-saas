# Tutoriel « Les fiches pratiques PNAPAS »

- `ficheo-tutoriel-pnapas.mp4` : 1080 × 1920 (vertical, pour TikTok d'abord), 94,5 s, **avec voix off** (`voix-off.mp3`, reçue le 23/12/2026 ; texte dans `VOIX.md`) ; sous-titres mot à mot, musique et effets fabriqués par `sons.py`.
- Demande du propriétaire (23/12/2026). Remplace la vidéo `../fiches-pnapas/` (ancienne carte unique). Déroulé : 1. Ma classe → « Fiches pratiques PNAPAS » (CP1 → CE2, français et maths ; les autres disciplines en fiches APC) ; 2. « Nouvelle fiche pratique PNAPAS » ; 3. discipline, fenêtre de l'exploitation de texte (vocabulaire ou orthographe, grammaire ou conjugaison) ; 4. thème, date, semaine, niveau remplis ; séquence de la semaine d'après le guide, seulement la partie choisie (« Le pluriel des noms en « al » ») ; 5. support et Fiche N°, matériel, documents et durée déjà notés ; 6. abonnés : « Remplir avec l'aide de l'IA », contenus, mise en situation, déroulement Je fais / Nous faisons / Tu fais ; 7. fiche A4 ou PDF, avec DRENA, IEPP, école et nom en tête ; relire et corriger → 14 jours gratuits, « FICHÉO » sur WhatsApp → slogan, « Abonnez-vous ! ».
- **`video.html` est fabriqué par `gen.py`** : ne pas le modifier à la main.
- Captures : `captures.js` (serveur local `wrangler dev` + `tests/mock-saspay.js`, compte de dev 8, classe fictive CE2 A, fiche du 15 décembre 2026, semaine 13). **L'aide par l'IA est simulée dans le navigateur** (`PROPOSITION` dans `captures.js`, aucun appel à Anthropic). Rien n'est recopié des fiches PNAPAS reçues. Aucun prix, aucune adresse de site.

## Refaire la vidéo
Il faut Playwright et ffmpeg.
1. `node captures.js` (serveurs locaux lancés), puis `python3 gen.py` → `video.html` (il affiche la durée)
2. `DUREE=<durée> python3 sons.py` → `bande-son.wav`
3. `node rendu.js <durée> image.mp4` (`node rendu.js <durée> x 5,12,20` fait seulement des captures)
4. Sans voix : `ffmpeg -i image.mp4 -i bande-son.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 160k -af loudnorm=I=-14:TP=-1.5 -shortest ficheo-tutoriel-pnapas.mp4`
   Avec la voix (`voix-off.mp3`) : relever les pauses (`ffmpeg -i voix-off.mp3 -af silencedetect=noise=-35dB:d=0.2 -f null -`), écrire le début et la fin de chaque paragraphe dans `DEBUTS` de `gen.py`, refaire 1 à 3, puis `python3 mixer.py` (régler `DUREE`).
