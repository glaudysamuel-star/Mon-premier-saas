# Vidéo TikTok de Fichéo

Ajouter la bande son à la vidéo : `ffmpeg -i ficheo-tiktok.mp4 -i bande-son.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 160k -af loudnorm=I=-14:TP=-1.5 -shortest ficheo-tiktok-son.mp4`

- `ficheo-tiktok-son.mp4` : **version à publier**, 1080 × 1920 (9:16), 23,5 s, avec musique de marimba et effets sonores.
- `ficheo-tiktok-effets.mp4` : effets sonores seuls, pour ajouter une musique de la bibliothèque TikTok par-dessus.
- `ficheo-tiktok.mp4` : image seule, sans son.
- Les sons sont fabriqués par `sons.py` (aucun fichier extérieur, donc aucun droit d'auteur). Pour refaire la bande son : `python3 sons.py`, puis ajoutez-la à la vidéo avec ffmpeg (commande en tête de ce fichier).
- Textes placés hors des zones couvertes par l'interface de TikTok (haut, côté droit, bas).
- Pas de prix ni d'abonnement : on montre le service rendu.
- Pour modifier : changez `video.html` (animation CSS, couleurs et polices de la charte), puis lancez `node rendu.js 23.5 ficheo-tiktok.mp4`. Il faut Playwright et ffmpeg.
