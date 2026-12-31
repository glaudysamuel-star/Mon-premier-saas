# Tutoriel « Deux façons de créer votre fiche »

- Demande du propriétaire (31/12/2026) : expliquer la différence entre les deux façons de créer une fiche pratique PNAPAS avec l'IA.
  1. **« Demandez votre fiche »** : l'enseignant écrit la leçon (ex. « Lecture, la lettre n, séance 2 »), touche « Créer la fiche » ; Fichéo trouve la discipline, la leçon et la séance dans la progression, puis l'IA remplit la fiche toute seule.
  2. **« Nouvelle fiche pratique PNAPAS »** (bouton orange) : l'enseignant choisit lui-même la discipline, la date, la leçon et la séance, puis touche « Remplir avec l'aide de l'IA », ou écrit lui-même.
  - Dans les deux cas : relire, cocher les 5 parties (dont la durée), puis imprimer.
- `ficheo-deux-facons.mp4` : 1080 × 1920 (TikTok d'abord), 71 s, **avec voix off** (`voix-off.mp3`, reçue le 31/12/2026 ; texte dans `VOIX.md`), musique et effets de `sons.py` (`python3 mixer.py`). `ficheo-deux-facons-sans-voix.mp4` : version sans voix.
- Fin : slogan « Fichéo, toute l'école dans un seul outil », essai gratuit de 14 jours « lien dans la bio », « Abonnez-vous ! ». Pas de prix, pas d'adresse de site, pas de numéro WhatsApp.
- Captures : `captures.js` (serveurs locaux, compte dev:8, classe fictive CP1 A). **L'aide par l'IA y est simulée dans le navigateur** : aucun appel à Anthropic ; la fiche remplie montrée est un exemple écrit pour la vidéo (`EXEMPLE`), ce que dit la mention « Exemple fictif » à l'écran.
- **`video.html` est fabriqué par `gen.py`** : ne pas le modifier à la main.

## Refaire la vidéo
1. `python3 gen.py` → `video.html` (il affiche la durée D) ; aperçus : `node rendu.js D x 5,12,20`
2. `node rendu.js D image.mp4` puis `DUREE=D python3 sons.py`, puis ajouter `bande-son.wav` (commande ffmpeg de `../LISEZMOI.md`).
3. Avec la voix (`voix-off.mp3`, à recevoir) : `python3 ../aligner.py voix-off.mp3 VOIX.md`, recopier DEBUTS dans `gen.py`, refaire 1 et 2, puis poser la voix comme dans `../ia-remplit-tout/mixer.py`.
