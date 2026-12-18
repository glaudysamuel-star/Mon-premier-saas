# Vidéo de vente « Vos fiches prêtes en quelques minutes » (méthode AIDA)

- `ficheo-aida.mp4` : 1080 × 1920 (vertical, pour TikTok d'abord), 61,5 s, **avec voix off** (`voix-off.mp3`, reçue le 18/12/2026, texte dans `VOIX.md`) ; sous-titres et scènes calés phrase par phrase sur la voix, musique et effets baissés sous la voix.
- Méthode AIDA : **Attention** (dimanche soir, les fiches, tout recommencer lundi) → **Intérêt** (la liste des élèves une seule fois, les fiches PNAPAS, notes, moyennes, rang, bulletins, présences) → **Désir** (fiches prêtes à imprimer, au bon modèle, sur le téléphone même sans réseau, du temps pour soi) → **Action** (14 jours gratuits, « FICHÉO » sur WhatsApp) → fin (slogan, « Abonnez-vous ! »).
- Style : fond clair quadrillé, sous-titres animés mot à mot (mot clé surligné en mangue), enseignante dessinée (dessin original aux couleurs de Fichéo), captures réelles de l'application. Inspiré d'un format TikTok courant ; aucun nom, logo ni dessin d'un autre créateur n'est repris.
- Aucun prix (règle des vidéos). Données fictives (TRAORÉ Awa, CE1 A de 32 élèves, EPP Les Flamboyants), marquées « Exemple fictif ».

## Refaire la vidéo
Il faut Playwright, ffmpeg et les serveurs locaux (`tests/lancer.sh` les démarre ; ou les deux commandes de `AGENTS.md`).
1. `node captures.js` (base LOCALE seulement) → `cap-*.png`
2. `DUREE=61.5 python3 sons.py` → `bande-son.wav`
3. `node rendu.js 61.5 image.mp4` (`node rendu.js 61.5 x 5,12,20` fait seulement des captures)
4. `python3 mixer.py` → `ficheo-aida.mp4` (voix, musique et effets).
   Pour une nouvelle voix : relever les pauses (`ffmpeg -i voix-off.mp3 -af silencedetect=noise=-35dB:d=0.2 -f null -`), puis caler le tableau `SOUS` (début et fin de chaque phrase) et les `--t` / `--f` des scènes de `video.html`.
