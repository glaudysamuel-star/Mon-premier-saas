# Tutoriel « Rejoindre le groupe VIP WhatsApp » (abonnés)

- `ficheo-groupe-vip.mp4` : 1080 × 1920 (vertical, pour TikTok d'abord, puis WhatsApp et Facebook), 79 s, **avec voix off** (`voix-off.mp3`, reçue le 18/12/2026, texte dans `VOIX.md`), musique et effets baissés sous la voix. Les scènes sont calées sur les paragraphes de la voix (voir `mixer.py`).
- Déroulé : titre → étape 1 (accueil, sous les classes : carte « Fichéo sur WhatsApp », bouton vert « Groupe VIP WhatsApp ») → étape 2 (WhatsApp s'ouvre, rejoindre le groupe) → dans le groupe (astuces, questions, préoccupations, nouveautés) → pas encore abonné (bouton à cadenas vers les formules) → rappel : le cœur de Fichéo, ce sont les élèves → renseigner le nom de tous les élèves → astuce « Coller une liste » → imprimer au moins la liste de classe → fin (slogan, « Abonnez-vous ! »).
- Aucun prix (règle des vidéos). Le lien du groupe n'apparaît jamais : `captures.js` pose un lien fictif le temps des captures, puis le retire.
- Captures réelles de l'application, données fictives (TRAORÉ Awa, CE1 A de 32 élèves, EPP Les Flamboyants ; KONAN Paul en essai), marquées « Exemple fictif ».

## Refaire la vidéo
Il faut Playwright, ffmpeg et les serveurs locaux (`tests/lancer.sh` les démarre ; ou les deux commandes de `AGENTS.md`).
1. `node captures.js` (base LOCALE seulement) → `cap-*.png`
2. `DUREE=79 python3 sons.py` → `bande-son.wav`
3. `node rendu.js 79 image.mp4` (`node rendu.js 79 x 5,12,20` fait seulement des captures)
4. `python3 mixer.py` → `ficheo-groupe-vip.mp4` (voix, musique et effets). Pour une nouvelle voix : relever les pauses (`ffmpeg -i voix-off.mp3 -af silencedetect=noise=-35dB:d=0.2 -f null -`) et recaler les `--t` / `--f` de `video.html`.
