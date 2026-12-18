# Tutoriel « Rejoindre le groupe VIP WhatsApp » (abonnés)

- `ficheo-groupe-vip.mp4` : 1080 × 1920 (vertical, pour TikTok d'abord, puis WhatsApp et Facebook), 70 s, musique et effets, **sans voix pour l'instant** (texte de la voix off dans `VOIX.md`).
- Déroulé : titre → étape 1 (accueil, sous les classes : carte « Fichéo sur WhatsApp », bouton vert « Groupe VIP WhatsApp ») → étape 2 (WhatsApp s'ouvre, rejoindre le groupe) → dans le groupe (astuces, questions, préoccupations, nouveautés) → pas encore abonné (bouton à cadenas vers les formules) → rappel : le cœur de Fichéo, ce sont les élèves → renseigner le nom de tous les élèves → astuce « Coller une liste » → imprimer au moins la liste de classe → fin (slogan, « Abonnez-vous ! »).
- Aucun prix (règle des vidéos). Le lien du groupe n'apparaît jamais : `captures.js` pose un lien fictif le temps des captures, puis le retire.
- Captures réelles de l'application, données fictives (TRAORÉ Awa, CE1 A de 32 élèves, EPP Les Flamboyants ; KONAN Paul en essai), marquées « Exemple fictif ».

## Refaire la vidéo
Il faut Playwright, ffmpeg et les serveurs locaux (`tests/lancer.sh` les démarre ; ou les deux commandes de `AGENTS.md`).
1. `node captures.js` (base LOCALE seulement) → `cap-*.png`
2. `DUREE=70 python3 sons.py` → `bande-son.wav`
3. `node rendu.js 70 image.mp4` (`node rendu.js 70 x 5,12,20` fait seulement des captures)
4. Sans voix : `ffmpeg -i image.mp4 -i bande-son.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 160k -af loudnorm=I=-14:TP=-1.5 -shortest ficheo-groupe-vip.mp4`
   Avec la voix : reprendre `../examens/mixer.py` et caler les scènes sur les pauses de la voix.
