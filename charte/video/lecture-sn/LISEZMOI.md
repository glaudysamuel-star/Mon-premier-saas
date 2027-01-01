# Tutoriel « Votre fiche de lecture CI-CP » (Sénégal)

- Demande du propriétaire (01/01/2027) : vidéo pour l'enseignant du Sénégal qui a envoyé son canevas de lecture, pour qu'il essaie la fiche, avec la proposition de devenir ambassadeur (rémunéré).
- `ficheo-fiche-lecture-sn.mp4` : 1080 × 1920, 61.6 s, **avec voix off** (`voix-off.mp3`, reçue le 01/01/2027 ; texte dans `VOIX.md`), sous-titres et musique ; son mélangé par `mixer.py`.
- Déroulé : titre ; inscription « Sénégal » et classe ; carte « Fiches de lecture CI-CP » ; « Nouvelle fiche de lecture » ; son, phrase-clé, mot-clé ; aide par l'IA ; la fiche (en-tête du maître, moyens) ; les séances et les syllabes ; ambassadeur ; remarques sur WhatsApp et slogan.
- Captures : `node charte/video/lecture-sn/captures.js` **depuis la racine du dépôt** (serveurs locaux lancés). Compte dev:7, enseignante, école et classe fictives. Aucun prix, aucune adresse, aucun numéro. La fiche est débloquée en base locale pour être lisible.
- **`video.html` est fabriqué par `gen.py`** : ne pas le modifier à la main.

## Refaire
1. `python3 gen.py` (il affiche la durée D), `node rendu.js D image.mp4`, `DUREE=D python3 sons.py`.
2. Sans voix : `ffmpeg -i image.mp4 -i bande-son.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 160k -af loudnorm=I=-14:TP=-1.5 -shortest ficheo-fiche-lecture-sn-sans-voix.mp4`.
3. Avec la voix (`voix-off.mp3`) : `python3 ../aligner.py voix-off.mp3 VOIX.md`, recaler sur les pauses, recopier dans `DEBUTS`, refaire 1, mettre la durée dans `mixer.py`, puis `python3 mixer.py`.
