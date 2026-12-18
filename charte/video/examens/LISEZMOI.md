# Tutoriel « L’espace examens et concours » (service examens et concours de l'inspection)

- `ficheo-examens-concours.mp4` : 1080 × 1920 (vertical, pour TikTok d'abord, puis WhatsApp et Facebook), 88,5 s, **avec voix off** (`voix-off.mp3`, reçue le 18/12/2026, texte dans `VOIX.md`), musique et effets baissés sous la voix. Les scènes sont calées sur les paragraphes de la voix (voir `mixer.py`).
- Déroulé : titre → à savoir (école publique ou privée, à l'inscription ou dans Mon compte) → étape 1 (rejoindre l'inspection, fonction « Service : examens et concours ») → étape 2 (l'inspecteur accepte, 2 personnes au plus) → étape 3 (« Examens et concours ») → tableau de bord → effectifs → la fiche A4 paysage → évaluations → CEPE → écoles saisies à la main → fin (slogan, « Abonnez-vous ! »).
- Aucun prix (règle des vidéos).
- Captures réelles de l'application, données fictives (inspection Divo 3, YAO Koffi, DIARRA Fanta, KONE Ali, BAMBA Issa ; EPP Les Flamboyants, KONAN Paul, TRAORÉ Awa ; EPV Les Cocotiers, KOUADIO Marie ; EPP Les Palmiers et EPP Les Manguiers saisies à la main), marquées « Exemple fictif ».

## Refaire la vidéo
Il faut Playwright, ffmpeg et les serveurs locaux (`tests/lancer.sh` les démarre ; ou les deux commandes de `AGENTS.md`).
1. `node captures.js` (base LOCALE seulement ; rend ensuite les comptes dev:2 à dev:8 au profil enseignant) → `cap-*.png`
2. `DUREE=88.5 python3 sons.py` → `bande-son.wav`
3. `node rendu.js 88.5 image.mp4` (`node rendu.js 88.5 x 5,12,20` fait seulement des captures)
4. `python3 mixer.py` → `ficheo-examens-concours.mp4` (voix, musique et effets). Pour une nouvelle voix : relever les pauses (`ffmpeg -i voix-off.mp3 -af silencedetect=noise=-35dB:d=0.2 -f null -`) et recaler les `--t` / `--f` de `video.html`.
