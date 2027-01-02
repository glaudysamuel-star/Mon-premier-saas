# TikTok « Les fiches du Sénégal » (42 s, voix reçue le 02/01/2027) : fiches de leçon et de lecture seulement (les notes sont déjà faites au Sénégal par Planète 3)

Captures de `../../captures-sn/` (données fictives : enseignante, école, classes). Pas de prix, pas d'adresse, pas de numéro.

Refaire : `python3 gen.py`, `node rendu.js 42.25 image.mp4`, `DUREE=42.25 python3 sons.py`, puis sans voix :
`ffmpeg -i image.mp4 -i bande-son.wav -map 0:v -map 1:a -c:v copy -c:a aac -t 42.25 ficheo-fiches-senegal-sans-voix.mp4`.
Avec la voix (`voix-off.mp3`, texte dans VOIX.md) : caler DEBUTS dans gen.py, refaire le rendu et les sons à la durée de la voix, puis `python3 mixer.py` (régler DUREE et le nom de sortie).

## Version Facebook (02/01/2027)
- Sur Facebook, pas de « lien dans la bio » : la phrase « Essai gratuit : lien dans la bio. » est coupée de la voix (37,79 à 40,0 s, `voix-off-facebook.mp3`), l'écran de fin dit « Essai gratuit : lien sous la vidéo » (le lien va dans le texte de la publication).
- `ficheo-fiches-senegal-facebook-reels.mp4` : 1080 × 1920 (Reels, stories). `ficheo-fiches-senegal-facebook-4x5.mp4` : 1080 × 1350 (fil d'actualité).
- Refaire : `FB=1 python3 gen.py` → `video-facebook.html` ; `PAGE=video-facebook.html node rendu.js 40.04 image-fb.mp4` ; `DUREE=40.04 python3 sons.py` ; mélange comme `mixer.py` avec `voix-off-facebook.mp3` ; puis `ffmpeg -i …-reels.mp4 -vf "scale=760:1350,pad=1080:1350:160:0:color=0xF7F8FC" -c:a copy …-4x5.mp4`.
