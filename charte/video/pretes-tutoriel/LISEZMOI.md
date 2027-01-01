# Tutoriel « La formule Fiches toutes prêtes au trimestre »

- `ficheo-tutoriel-trimestre.mp4` : 1080 × 1920, 54.2 s, **avec voix off** (`voix-off.mp3`, reçue le 01/01/2027 ; texte dans `VOIX.md`), sous-titres et musique ; son mélangé par `mixer.py`.
- Demande du propriétaire (01/01/2027). Déroulé : titre (abonnés à l'année) ; abonnés avant le 7 janvier : déjà compris ; classe → fiches pratiques → « Fiches toutes prêtes » ; « Voir la formule » ; la formule au trimestre déjà choisie (28 février, puis 31 mai) ; « Payer » (Wave, Orange Money, MTN, Moov, carte) ; bandeau « Fiches toutes prêtes jusqu'au 28/02/2027 » ; le mois ; tout le mois imprimé au nom de l'école ; slogan, « lien dans la bio », « Abonnez-vous ».
- Dans la voix, « fiches préconçues » ; à l'écran, l'application dit « Fiches toutes prêtes » (la voix le cite tel quel).
- Captures : `captures.js` (serveurs locaux, compte dev:8 abonné à l'année, classe fictive CP1 A, quatre fiches toutes prêtes fictives). **Aucun prix** : les montants et les autres offres sont retirés des captures ; le paiement est simulé en base. Ni adresse, ni numéro.
- **`video.html` est fabriqué par `gen.py`** : ne pas le modifier à la main.

## Refaire
1. `node captures.js` (serveurs locaux lancés), puis `python3 gen.py` (il affiche la durée D).
2. `node rendu.js D image.mp4`, `DUREE=D python3 sons.py`, puis
   `ffmpeg -i image.mp4 -i bande-son.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 160k -af loudnorm=I=-14:TP=-1.5 -shortest ficheo-tutoriel-trimestre.mp4`.
3. Avec la voix (`voix-off.mp3`) : `python3 ../aligner.py voix-off.mp3 VOIX.md`, recaler sur les pauses, recopier dans `DEBUTS` de `gen.py`, refaire 1 et 2, puis mélanger comme `../essai-imprimer/mixer.py`.
