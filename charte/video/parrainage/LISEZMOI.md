# Vidéo sur le parrainage (pour les enseignants)

- `ficheo-parrainage.mp4` : 1080 × 1920 (vertical, pour WhatsApp et Facebook), 74 s, musique et effets, sans voix pour l'instant.
- `VOIX.md` : le texte de la voix off, scène par scène, avec les repères de temps.
- Les règles montrées sont les réglages actuels du parrainage (admin, onglet **Parrainage**) : essai de 18 jours au lieu de 14 pour le collègue invité, 1 mois gratuit pour chaque collègue qui achète une formule, 2 mois s'il choisit l'année scolaire, au plus 365 jours gagnés par an. **Si ces réglages changent, la vidéo devient fausse** : changer les chiffres dans `video.html` et `VOIX.md`, puis refaire la vidéo.
- Captures (`cap-*.png`, tirées de `charte/captures/parrainage/`) : données fictives (KOUADIO Marie, YAO Koffi) ; l'adresse du site est remplacée par « Votre lien Fichéo ». Pas de prix.

## Refaire la vidéo
Il faut Playwright et ffmpeg.
1. `python3 sons.py` (musique et effets fabriqués ici, sans droits d'auteur) → `bande-son.wav`
2. `node rendu.js 74 image.mp4` (animation de `video.html`, 30 images par seconde). `node rendu.js 74 x 10,25,60` fait seulement des captures.
3. `ffmpeg -i image.mp4 -i bande-son.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 160k -af loudnorm=I=-14:TP=-1.5 -shortest ficheo-parrainage.mp4`
   Avec une voix off : reprendre `../directeurs/mixer.py` et les repères de `VOIX.md`.

Chaque scène a son début `--t` et sa fin `--f` dans `video.html` ; ses éléments apparaissent à `--t + --d`. Les effets de `sons.py` (liste `S`) suivent les mêmes temps.
