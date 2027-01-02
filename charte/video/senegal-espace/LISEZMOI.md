# TikTok « Les fiches du Sénégal » (42 s, voix reçue le 02/01/2027) : fiches de leçon et de lecture seulement (les notes sont déjà faites au Sénégal par Planète 3)

Captures de `../../captures-sn/` (données fictives : enseignante, école, classes). Pas de prix, pas d'adresse, pas de numéro.

Refaire : `python3 gen.py`, `node rendu.js 42.25 image.mp4`, `DUREE=42.25 python3 sons.py`, puis sans voix :
`ffmpeg -i image.mp4 -i bande-son.wav -map 0:v -map 1:a -c:v copy -c:a aac -t 42.25 ficheo-fiches-senegal-sans-voix.mp4`.
Avec la voix (`voix-off.mp3`, texte dans VOIX.md) : caler DEBUTS dans gen.py, refaire le rendu et les sons à la durée de la voix, puis `python3 mixer.py` (régler DUREE et le nom de sortie).
