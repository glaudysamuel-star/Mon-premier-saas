# Vidéo « Fichéo pour le préscolaire »

- `ficheo-prescolaire.mp4` : 1080 × 1920 (vertical, TikTok d'abord), 71,7 s, voix off MiniMax « Female Anchor » reçue le 28/12/2026 (`voix-off.mp3`, texte : `VOIX.md`) ; sous-titres, enseignante dessinée, musique et effets (`sons.py`).
- Demande du propriétaire (28/12/2026), après la mise en ligne du préscolaire (`public/app/presco.js`) : petite, moyenne et grande section ; fiches de préparation (domaines, objectif, matériel, déroulement, fiche A4) ; évaluation sans notes (acquis, en cours, non acquis) ; livret de l'enfant pour les parents ; appel et registre du mois.
- Fin : slogan, puis « Essai gratuit de 14 jours : lien dans la bio » (demande du 28/12/2026, pour toutes les vidéos), puis « Abonnez-vous ! ».
- **Aucun prix**, aucune adresse de site. Captures fictives : `captures.js` (compte dev:2, base locale, classe « GS A ») ; `cap-appel.png` reprise de `../registre-appel/`.
- **`video.html` est fabriqué par `gen.py`** : ne pas le modifier à la main. Refaire : `python3 gen.py && node rendu.js 71.7 image.mp4 && DUREE=71.7 python3 sons.py && python3 mixer.py`.
