# Vidéo TikTok « Fiches préconçues »

- `ficheo-fiches-preconcues.mp4` : 1080 × 1920, 40,5 s, avec voix off (`voix-off.mp3`, texte dans `VOIX.md`).
- Demande du propriétaire (01/01/2027) : les fiches toutes prêtes s'appellent ici « fiches préconçues », et la vidéo commence par « Enseignant du primaire. Vous l'avez demandé, Fichéo l'a fait. »
- Scènes : accroche, pile de fiches (exemple fictif), une fiche par séance / au nom de votre école / du CP1 au CM2, formule au trimestre (28 février, 31 mai, en plus de l'année), abonnés d'avant le 7 janvier (incluses jusqu'au 31 août), essai gratuit (une fiche préconçue par matière), fin : slogan, « Abonnez-vous ! », « lien dans la bio ».
- Ni prix, ni adresse, ni numéro. **Ne plus publier après le 31 mai 2027.**

## Refaire
`python3 sons.py && node rendu.js 40.5 image.mp4`, puis
`ffmpeg -i image.mp4 -i bande-son.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 160k -af loudnorm=I=-14:TP=-1.5 -shortest ficheo-fiches-preconcues.mp4`.
