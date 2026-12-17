# Tutoriel « Plan de session en lecture » (enseignants)

- `ficheo-plan-session-lecture.mp4` : 1080 × 1920 (vertical, pour WhatsApp, Facebook et TikTok), 70 s, **voix off** (`voix-off.mp3`, reçue le 17/12/2026, texte dans `VOIX.md`), musique et effets. Les scènes sont calées sur les paragraphes de la voix (débuts relevés sur ses pauses, voir `mixer.py`). Chaque étape est écrite à l'écran.
- Déroulé : titre → 1. Ma classe › « Plans de session » → 2. « Nouveau plan » › « Lecture, par groupes de niveau » → 3. en-tête et objectifs des groupes → 4. chaque jour (les 2 groupes 15 min, puis chaque groupe 30 min ; lundi, mardi, jeudi, vendredi) → 5. fiche à imprimer (A4 paysage, 2 pages) → astuces (repartir de la semaine précédente, mathématiques, sans connexion) → fin.
- Captures réelles de l'application (`cap-*.png`), données fictives (TRAORÉ Awa, CE1 A, EPP Les Flamboyants, IEP Divo 3), marquées « Exemple fictif ». Le contenu du plan est écrit pour la vidéo : rien n'est repris de fiches d'autres auteurs.
- Aucun prix.

## Refaire la vidéo
Il faut Playwright, ffmpeg et les serveurs locaux (`tests/lancer.sh` les démarre ; ou les deux commandes de `AGENTS.md`).
1. `node captures.js` (base LOCALE seulement) → `cap-*.png`
2. `python3 sons.py` → `bande-son.wav`
3. `node rendu.js 70 image.mp4` (`node rendu.js 70 x 5,12,20` fait seulement des captures)
4. `python3 mixer.py` : voix off depuis 0 s, musique baissée dessous → `ficheo-plan-session-lecture.mp4`
   Sans voix : `ffmpeg -i image.mp4 -i bande-son.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 160k -af loudnorm=I=-14:TP=-1.5 -shortest ficheo-plan-session-lecture.mp4`
