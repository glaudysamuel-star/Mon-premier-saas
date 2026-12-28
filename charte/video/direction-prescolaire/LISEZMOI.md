# Vidéo « Espace directeur du préscolaire »

- `ficheo-direction-prescolaire.mp4` : 1080 × 1920 (vertical, TikTok d'abord), 57,1 s, voix off MiniMax « Female Anchor » reçue le 28/12/2026 (`voix-off.mp3`, texte : `VOIX.md`) ; sous-titres, enseignante dessinée, musique et effets (`sons.py`).
- Demande du propriétaire (28/12/2026), après la mise en ligne de la direction du préscolaire : choix « Préscolaire » à la création de l'école, code de l'école, enseignants acceptés, tableau de bord (classes, effectifs, évaluation acquis / en cours / non acquis par domaine, pour l'école puis chaque classe), aucun nom d'enfant.
- Fin : slogan, « Essai gratuit de 14 jours : lien dans la bio », « Abonnez-vous ! ».
- **Aucun prix**, aucune adresse de site. Captures fictives : `captures.js` (comptes dev:3, dev:4, dev:5, base locale).
- **`video.html` est fabriqué par `gen.py`** : ne pas le modifier à la main. Refaire : `python3 gen.py && node rendu.js 57.1 image.mp4 && DUREE=57.1 python3 sons.py && python3 mixer.py`.
