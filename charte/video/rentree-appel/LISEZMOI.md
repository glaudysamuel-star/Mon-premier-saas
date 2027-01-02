# Publicité TikTok « Rentrée du 4 janvier : le registre d'appel » (02/01/2027)

Environ 49 s, avec la voix off (`voix-off.mp3`) → `ficheo-rentree-appel.mp4`. Zooms du registre en haute définition (`cap-hd.js` → `cap-fiche-hd.png`, puis `zoom-*.png` découpés) : en-tête et élèves, tirets, barres et croix, totaux et pourcentages. L'appel chaque jour, puis les états des présences et des absences du mois déjà calculés. Captures fictives reprises de `../registre-appel/` (classe de CE1 de 32 élèves, décembre 2026). Pas de prix, pas d'adresse, pas de numéro.
Refaire : `python3 gen.py`, `node rendu.js DUREE image.mp4`, `DUREE=… python3 sons.py`. Avec la voix (`voix-off.mp3`, texte dans VOIX.md) : caler DEBUTS et FIXES dans gen.py sur les pauses, refaire le rendu et les sons à la durée de la voix, puis `python3 mixer.py` (régler DUREE et la sortie `ficheo-rentree-appel.mp4`).

## Version Facebook (02/01/2027)
- Sur Facebook, pas de « lien dans la bio » : la phrase « Essai gratuit : lien dans la bio. » est coupée de la voix (44,44 à 46,92 s, `voix-off-facebook.mp3`), l'écran de fin dit « Essai gratuit : lien sous la vidéo » (le lien va dans le texte de la publication).
- `ficheo-rentree-appel-facebook-reels.mp4` : 1080 × 1920 (Reels, stories). `ficheo-rentree-appel-facebook-4x5.mp4` : 1080 × 1350 (fil d'actualité). 46,8 s.
- Refaire : `FB=1 python3 gen.py` → `video-facebook.html` ; `PAGE=video-facebook.html node rendu.js 46.8 image-fb.mp4` ; `DUREE=46.8 python3 sons.py` ; mélange comme `mixer.py` avec `voix-off-facebook.mp3` et `image-fb.mp4` ; puis `ffmpeg -i …-reels.mp4 -vf "scale=760:1350,pad=1080:1350:160:0:color=0xF7F8FC" -c:a copy …-4x5.mp4`.
