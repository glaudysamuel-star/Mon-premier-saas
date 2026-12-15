# Vidéo pour les conseillers pédagogiques

- `ficheo-conseillers.mp4` : 1080 × 1920 (vertical, pour WhatsApp et Facebook), 112,6 s, voix off (`voix-off.mp3`, reçue le 15/12/2026), musique et effets.
- `VOIX.md` : le texte de la voix off, scène par scène, avec les repères de temps.
- Ce qui est montré existe dans Fichéo (tableau de bord de l'école et du secteur, sélecteur d'année scolaire, fiches de l'école, bulletins de visite et d'inspection, profil conseiller gratuit). La scène 7 montre le bulletin d'inspection pédagogique noté sur 100, rempli au téléphone et imprimé en A4 (fait dans Fichéo le 15/12/2026). La scène 8 montre deux vraies captures de l'application (`cap-bulletin-*.png`, données fictives, tirées de `charte/captures/inspection/`). Chiffres et écoles fictifs, marqués « Exemple fictif ». Pas de prix, pas d'adresse.
- La scène « années passées » montre une année choisie dans le tableau de bord « dans deux ans » : aujourd'hui, seules les années saisies dans Fichéo y figurent (à partir de 2026-2027).

## Refaire la vidéo
Il faut Playwright et ffmpeg.
1. `python3 sons.py` (musique et effets fabriqués ici, sans droits d'auteur) → `bande-son.wav`
2. `node rendu.js 111 image.mp4` (animation de `video.html`, 30 images par seconde). `node rendu.js 111 x 10,25,60` fait seulement des captures.
3. `python3 mixer.py` : pose chaque paragraphe de la voix off au début de sa scène (repères dans `mixer.py`), baisse la musique sous la voix et prolonge la dernière image le temps de la dernière phrase → `ficheo-conseillers.mp4`.
   Sans voix : `ffmpeg -i image.mp4 -i bande-son.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 160k -af loudnorm=I=-14:TP=-1.5 -shortest ficheo-conseillers.mp4`

Pour changer une scène : chaque scène a son début `--t` et sa fin `--f` dans `video.html` ; ses éléments apparaissent à `--t + --d`. Les effets sonores de `sons.py` suivent les mêmes temps.
