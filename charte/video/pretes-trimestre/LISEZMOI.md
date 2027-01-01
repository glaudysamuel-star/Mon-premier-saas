# Vidéo TikTok « Fiches toutes prêtes au trimestre »

- `ficheo-fiches-pretes-trimestre.mp4` : 1080 × 1920, 44 s, avec voix off (`voix-off.mp3`, texte dans `VOIX.md`). Accroche, pile de fiches (exemple fictif), une fiche par séance / au nom de votre école / du CP1 au CM2, la formule au trimestre (2e trimestre jusqu'au 28 février, 3e jusqu'au 31 mai, en plus de l'année), abonnés d'avant le 7 janvier : fiches toutes prêtes incluses jusqu'au 31 août, essai gratuit : une fiche toute prête par matière, fin : slogan, « Abonnez-vous ! », « Essai gratuit : lien dans la bio ».
- Ni prix, ni adresse, ni numéro (règle des vidéos publiques). Formule lancée le 01/01/2027.
- À ne plus publier après le 31 mai 2027 (dates des trimestres).
- Musique et effets fabriqués par `sons.py` (aucun fichier extérieur).

## Refaire
`python3 sons.py && node rendu.js 44 image.mp4`, puis
`ffmpeg -i image.mp4 -i bande-son.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 160k -af loudnorm=I=-14:TP=-1.5 -shortest ficheo-fiches-pretes-trimestre.mp4`.
