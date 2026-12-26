# Vidéo « Partagez le suivi avec les parents » (espace Parents)

- `ficheo-parents.mp4` : 1080 × 1920 (vertical, TikTok d'abord), 58 s, **sans voix pour l'instant** (texte de la voix off : `VOIX.md`) ; musique et effets fabriqués ici (`sons.py`).
- Demande du propriétaire (26/12/2026) : dire aux enseignants qu'ils peuvent partager le suivi de la classe avec les parents, et montrer comment : Classe → Parents d'élèves → préparer les codes → envoyer chaque code sur WhatsApp (ou l'imprimer) → le parent choisit « Parent d'élève » et tape le code → l'enseignant accepte → il coche les évaluations à montrer → le parent voit seulement son enfant.
- Aucun prix, aucune adresse de site (remplacée par « le lien de Fichéo » sur les captures). Captures : `captures.js`, comptes fictifs (KOUAMÉ Christelle, KONAN Jeanne), classe CE1 aux noms inventés, base locale seulement ; personnages dessinés.
- Fin : slogan sous le logo, puis « Abonnez-vous ».

## Refaire
1. Lancer les serveurs locaux, puis `node captures.js`.
2. `DUREE=58 python3 sons.py`, puis `node rendu.js 58 image.mp4`.
3. `ffmpeg -i image.mp4 -i bande-son.wav -filter_complex "[1:a]afade=t=out:st=56.5:d=1.5,loudnorm=I=-14:TP=-1.5[a]" -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 160k -t 58 ficheo-parents.mp4`

Avec une voix off : faire comme `../photos-eleves/` (recaler les scènes et `SOUS` de `video.html` sur les pauses de la voix, puis un `mixer.py`).
