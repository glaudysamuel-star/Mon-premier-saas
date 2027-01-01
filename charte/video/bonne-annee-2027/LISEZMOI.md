# Vidéo TikTok « Bonne année 2027 »

- `ficheo-bonne-annee-2027.mp4` : 1080 × 1920 (vertical, TikTok d'abord), 28 s, avec voix off (`voix-off.mp3`, reçue le 01/01/2027, calée à 2,5 s ; musique baissée pendant la voix) : compte à rebours 3-2-1, feux d'artifice, « Bonne année 2027 » aux enseignantes et enseignants du primaire, remerciements, vœux, slogan « En 2027, préparez moins, enseignez plus », fin : « Fichéo, toute l'école dans un seul outil », « Abonnez-vous ! », « Essai gratuit : lien dans la bio ».
- Tirée de l'affiche `../../bonne-annee-2027/` (1er janvier 2027, demande du propriétaire). Ni prix, ni adresse, ni numéro.
- Musique, tic du compte à rebours, feux d'artifice et cloches fabriqués par `sons.py` (aucun fichier extérieur).
- Texte de la voix : `VOIX.md`.

## Refaire
`python3 sons.py && node rendu.js 28 image.mp4`, puis
`ffmpeg -i image.mp4 -i bande-son.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 160k -af loudnorm=I=-14:TP=-1.5 -shortest ficheo-bonne-annee-2027.mp4`.
Les instants des feux d'artifice sont dans `data-feux` (video.html) : les sons suivent.
