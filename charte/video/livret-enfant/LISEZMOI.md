# Vidéo « Le livret de l'enfant »

- `ficheo-livret-enfant.mp4` : 1080 × 1920 (vertical, TikTok d'abord), 48,9 s, voix off MiniMax « Female Anchor » reçue le 28/12/2026 (`voix-off.mp3`, texte : `VOIX.md`) ; sous-titres, enseignante dessinée, musique et effets (`sons.py`).
- Demande du propriétaire (28/12/2026) : évaluation par trimestre et par domaine (acquis / en cours / non acquis), livret rempli tout seul, appréciation, impression d'une page par enfant (école, section, trimestre, signatures), à remettre aux parents.
- Fin : slogan, « Essai gratuit de 14 jours : lien dans la bio », « Abonnez-vous ! ».
- **Aucun prix**, aucune adresse de site. Captures fictives : `captures.js` (compte dev:2, base locale, classe « GS A ») ; `cap-livret-haut.png` et `cap-livret-bas.png` sont découpées dans `cap-livret-a4.png`.
- **`video.html` est fabriqué par `gen.py`** : ne pas le modifier à la main. Refaire : `python3 gen.py && node rendu.js 48.9 image.mp4 && DUREE=48.9 python3 sons.py && python3 mixer.py`.
