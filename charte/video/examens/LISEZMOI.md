# Tutoriel « L’espace examens et concours » (service examens et concours de l'inspection)

- `ficheo-examens-concours.mp4` : 1080 × 1920 (vertical, pour TikTok d'abord, puis WhatsApp et Facebook), 91 s, musique et effets, **sans voix pour l'instant** (texte de la voix off dans `VOIX.md`).
- Déroulé : titre → à savoir (école publique ou privée, à l'inscription ou dans Mon compte) → étape 1 (rejoindre l'inspection, fonction « Service : examens et concours ») → étape 2 (l'inspecteur accepte, 2 personnes au plus) → étape 3 (« Examens et concours ») → tableau de bord → effectifs → la fiche A4 paysage → évaluations → CEPE → écoles saisies à la main → fin (slogan, « Abonnez-vous ! »).
- Aucun prix (règle des vidéos).
- Captures réelles de l'application, données fictives (inspection Divo 3, YAO Koffi, DIARRA Fanta, KONE Ali, BAMBA Issa ; EPP Les Flamboyants, KONAN Paul, TRAORÉ Awa ; EPV Les Cocotiers, KOUADIO Marie ; EPP Les Palmiers et EPP Les Manguiers saisies à la main), marquées « Exemple fictif ».

## Refaire la vidéo
Il faut Playwright, ffmpeg et les serveurs locaux (`tests/lancer.sh` les démarre ; ou les deux commandes de `AGENTS.md`).
1. `node captures.js` (base LOCALE seulement ; rend ensuite les comptes dev:2 à dev:8 au profil enseignant) → `cap-*.png`
2. `DUREE=91 python3 sons.py` → `bande-son.wav`
3. `node rendu.js 91 image.mp4` (`node rendu.js 91 x 5,12,20` fait seulement des captures)
4. Sans voix : `ffmpeg -i image.mp4 -i bande-son.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 160k -af loudnorm=I=-14:TP=-1.5 -shortest ficheo-examens-concours.mp4`
   Avec la voix : reprendre `../bulletins/mixer.py` et caler les scènes sur les pauses de la voix.
