# Tutoriel « Commencer l’essai gratuit : choisir son profil »

- `ficheo-inscription.mp4` : 1080 × 1920 (vertical, pour WhatsApp, Facebook et TikTok), 107 s, voix off (`voix-off.mp3`, reçue le 17/12/2026), musique et effets ; texte de la voix dans `VOIX.md`.
- Déroulé : titre → 1. le lien, « Essayer gratuitement 14 jours » → 2. connexion Google (texte seulement : l'écran Google n'est pas filmé) → 3. le profil (enseignant, directeur, conseiller) → 4. coordonnées, conditions, « Commencer mon essai gratuit » → enseignants : renseigner TOUS les élèves (« le début d'une nouvelle ère »), puis « Exporter la liste (Excel) » → directeurs : case « Je tiens aussi une classe » (cochée s'il tient une classe, vide sinon), puis partager le code de l'école à tous les adjoints → conseillers : partager le code du secteur à tous les directeurs du secteur → fin.
- Captures réelles de l'application et du site, données fictives (TRAORÉ Awa, KONAN Paul, BAMBA Issa, EPP Les Flamboyants, secteur Les Palmiers ; élèves fictifs), marquées « Exemple fictif ». Aucun prix.

## Refaire la vidéo
Il faut Playwright, ffmpeg et les serveurs locaux (`tests/lancer.sh` les démarre ; ou les deux commandes de `AGENTS.md`).
1. `node captures.js` (base LOCALE seulement) → `cap-*.png`
2. `python3 sons.py` → `bande-son.wav`
3. `node rendu.js 107 image.mp4` (`node rendu.js 107 x 5,12,20` fait seulement des captures)
4. Sans voix : `ffmpeg -i image.mp4 -i bande-son.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 160k -af loudnorm=I=-14:TP=-1.5 -shortest ficheo-inscription.mp4`
   Avec la voix : reprendre `../plan-session-lecture/mixer.py` et caler les scènes sur les pauses de la voix.

4. `DUREE=107 python3 sons.py`, puis `python3 mixer.py` pose la voix off et produit `ficheo-inscription.mp4`.
