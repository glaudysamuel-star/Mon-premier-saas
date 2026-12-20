# Tutoriel « L'aide par l'IA »

- `ficheo-aide-ia.mp4` : 1080 × 1920 (vertical, pour TikTok d'abord), 62,8 s, **avec voix off** (`voix-off.mp3`, reçue le 20/12/2026 ; texte dans `VOIX.md`) ; musique et effets fabriqués par `sons.py`.
- Demande du propriétaire (20/12/2026). Déroulé : 1. CM1 et CM2, Ma classe → Fiches de leçon ; 2. en-tête rempli par Fichéo (date, semaine, leçon du guide), l'enseignant ajoute séance, matériel, durée ; 3. « Remplir avec l'aide de l'IA », quelques secondes ; 4. habiletés et contenus, situation d'apprentissage, déroulement (TC, TG, TI) ; 5. une proposition : relire et corriger, l'enseignant reste l'auteur ; 6. fiche A4 prête à imprimer ou en PDF ; 7. réservé aux abonnés, 5 propositions par jour → « FICHÉO » sur WhatsApp → slogan, « Abonnez-vous ! ».
- **`video.html` est fabriqué par `gen.py`** (voix, sous-titres et scènes au même endroit) : ne pas le modifier à la main.
- Captures : `captures.js` (serveur local `wrangler dev` + `tests/mock-saspay.js`, compte de dev 8, classe fictive CM1 A, fiche de sciences du 14 décembre 2026, semaine 13 : « La reproduction des vertébrés »). **L'aide par l'IA y est simulée dans le navigateur** : aucun appel à Anthropic ; la proposition montrée est un exemple écrit pour la vidéo (`PROPOSITION` dans `captures.js`). Aucun prix, aucune adresse de site.

## Refaire la vidéo
Il faut Playwright et ffmpeg.
1. `python3 gen.py` → `video.html` (il affiche la durée)
2. `DUREE=<durée> python3 sons.py` → `bande-son.wav`
3. `node rendu.js <durée> image.mp4` (`node rendu.js <durée> x 5,12,20` fait seulement des captures)
4. Sans voix : `ffmpeg -i image.mp4 -i bande-son.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 160k -af loudnorm=I=-14:TP=-1.5 -shortest ficheo-aide-ia.mp4`
   Avec la voix (`voix-off.mp3`) : relever les pauses (`ffmpeg -i voix-off.mp3 -af silencedetect=noise=-35dB:d=0.2 -f null -`), écrire le début et la fin de chaque paragraphe dans `DEBUTS` de `gen.py`, refaire 1 à 3, puis `python3 mixer.py` (régler `DUREE`).
