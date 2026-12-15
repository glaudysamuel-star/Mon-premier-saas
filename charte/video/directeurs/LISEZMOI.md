# Vidéo pour les directeurs d'école

- `ficheo-directeurs.mp4` : 1080 × 1920 (vertical, pour WhatsApp et Facebook), 118,5 s, voix off (`voix-off.mp3`, reçue le 15/12/2026), musique et effets.
- `VOIX.md` : le texte de la voix off, scène par scène, avec les repères de temps.
- Message : le gain de temps pour les enseignants, le directeur et le conseiller pédagogique, et l'inscription de toute l'école (un seul lien, formule école payée en une fois). Pas de prix, pas d'adresse, données fictives (EPP Les Flamboyants, marquées « Exemple fictif »).
- La scène « Dans l'application » montre deux vraies captures (`cap-tableau-*.png`, tirées de `charte/captures/directeur/`, données fictives).

## Refaire la vidéo
Il faut Playwright et ffmpeg.
1. `python3 sons.py` (musique et effets fabriqués ici, sans droits d'auteur) → `bande-son.wav`
2. `node rendu.js 118.5 image.mp4` (animation de `video.html`, 30 images par seconde). `node rendu.js 118.5 x 10,25,60` fait seulement des captures.
3. `python3 mixer.py` : pose chaque paragraphe de la voix off au début de sa scène (repères dans `mixer.py`) et baisse la musique sous la voix → `ficheo-directeurs.mp4`.
   Sans voix : `ffmpeg -i image.mp4 -i bande-son.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 160k -af loudnorm=I=-14:TP=-1.5 -shortest ficheo-directeurs.mp4`

Pour changer une scène : chaque scène a son début `--t` et sa fin `--f` dans `video.html` ; ses éléments apparaissent à `--t + --d`. Les effets sonores de `sons.py` (liste `S`) et `mixer.py` (liste `SCENES`) suivent les mêmes temps.
