# Vidéo « Partagez le suivi avec les parents » (espace Parents)

- `ficheo-parents.mp4` : 1080 × 1920 (vertical, TikTok d'abord), 51,5 s, **avec la voix off** (`voix-off.mp3`, reçue le 26/12/2026, posée par `mixer.py` ; texte : `VOIX.md`) ; musique et effets fabriqués ici (`sons.py`).
- Demande du propriétaire (26/12/2026) : dire aux enseignants qu'ils peuvent partager le suivi de la classe avec les parents, et montrer comment : Classe → Parents d'élèves → préparer les codes → envoyer chaque code sur WhatsApp (ou l'imprimer) → le parent choisit « Parent d'élève » et tape le code → l'enseignant accepte → il coche les évaluations à montrer → le parent voit seulement son enfant.
- Aucun prix, aucune adresse de site (remplacée par « le lien de Fichéo » sur les captures). Captures : `captures.js`, comptes fictifs (KOUAMÉ Christelle, KONAN Jeanne), classe CE1 aux noms inventés, base locale seulement ; personnages dessinés.
- Fin : slogan sous le logo, puis « Abonnez-vous ».

## Refaire
1. Lancer les serveurs locaux, puis `node captures.js`.
2. `DUREE=51.5 python3 sons.py`, puis `node rendu.js 51.5 image.mp4`.
3. `python3 mixer.py` (voix off + musique) → `ficheo-parents.mp4`.

