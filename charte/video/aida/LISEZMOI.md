# Vidéo de vente « Vos fiches prêtes en quelques minutes » (méthode AIDA)

- `ficheo-aida.mp4` : 1080 × 1920 (vertical, pour TikTok d'abord), 72 s, musique et effets, **sans voix pour l'instant** (texte de la voix off dans `VOIX.md`, sous-titres déjà à l'écran).
- Méthode AIDA : **Attention** (dimanche soir, les fiches, tout recommencer lundi) → **Intérêt** (la liste des élèves une seule fois, les fiches PNAPAS, notes, moyennes, rang, bulletins, présences) → **Désir** (fiches prêtes à imprimer, au bon modèle, sur le téléphone même sans réseau, du temps pour soi) → **Action** (14 jours gratuits, « FICHÉO » sur WhatsApp) → fin (slogan, « Abonnez-vous ! »).
- Style : fond clair quadrillé, sous-titres animés mot à mot (mot clé surligné en mangue), enseignante dessinée (dessin original aux couleurs de Fichéo), captures réelles de l'application. Inspiré d'un format TikTok courant ; aucun nom, logo ni dessin d'un autre créateur n'est repris.
- Aucun prix (règle des vidéos). Données fictives (TRAORÉ Awa, CE1 A de 32 élèves, EPP Les Flamboyants), marquées « Exemple fictif ».

## Refaire la vidéo
Il faut Playwright, ffmpeg et les serveurs locaux (`tests/lancer.sh` les démarre ; ou les deux commandes de `AGENTS.md`).
1. `node captures.js` (base LOCALE seulement) → `cap-*.png`
2. `DUREE=72 python3 sons.py` → `bande-son.wav`
3. `node rendu.js 72 image.mp4` (`node rendu.js 72 x 5,12,20` fait seulement des captures)
4. Sans voix : `ffmpeg -i image.mp4 -i bande-son.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 160k -af loudnorm=I=-14:TP=-1.5 -shortest ficheo-aida.mp4`
   Avec la voix : caler le tableau `SOUS` (début et fin de chaque phrase) et les `--t` / `--f` des scènes de `video.html` sur les pauses de la voix, puis reprendre `../groupe-vip/mixer.py`.
