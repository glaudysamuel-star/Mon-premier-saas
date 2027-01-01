# Tutoriel « Imprimer une fiche préconçue pendant l'essai »

- `ficheo-essai-imprimer.mp4` : 1080 × 1920, 43,9 s, **avec voix off** (`voix-off.mp3`, reçue le 01/01/2027 ; texte dans `VOIX.md`), sous-titres et musique ; son mélangé par `mixer.py`.
- Demande du propriétaire (01/01/2027), après l'ajout du bouton « Imprimer » sur chaque fiche toute prête. Déroulé : titre ; classe → fiches pratiques → carte « Fiches toutes prêtes » ; choisir le mois ; « Imprimer » sur la fiche voulue ; la fiche au nom de l'école → « Imprimer ou enregistrer en PDF » ; une fiche par matière (« déjà prise », les autres matières libres) ; « Ajouter à mes fiches » pour la changer ; slogan, essai gratuit « lien dans la bio », « Abonnez-vous ».
- Dans la voix et les sous-titres, les fiches s'appellent « fiches préconçues » ; à l'écran, l'application dit « Fiches toutes prêtes » (la voix le cite tel quel).
- Captures : `captures.js` (serveurs locaux, compte dev:8 en essai, classe fictive CP1 A, quatre fiches toutes prêtes fictives ajoutées puis retirées). Ni prix, ni adresse, ni numéro.
- **`video.html` est fabriqué par `gen.py`** : ne pas le modifier à la main.

## Refaire
1. `node captures.js` (serveurs locaux lancés), puis `python3 gen.py` (il affiche la durée D).
2. `node rendu.js D image.mp4`, `DUREE=D python3 sons.py`, puis
   `ffmpeg -i image.mp4 -i bande-son.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 160k -af loudnorm=I=-14:TP=-1.5 -shortest ficheo-essai-imprimer.mp4`.
3. Avec la voix (`voix-off.mp3`) : `python3 ../aligner.py voix-off.mp3 VOIX.md`, recaler sur les pauses, recopier dans `DEBUTS` de `gen.py`, refaire 1 et 2, et mélanger comme `../ia-essai/mixer.py`.
