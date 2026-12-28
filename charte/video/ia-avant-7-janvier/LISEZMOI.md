# Vidéo courte « L'IA toute l'année : abonnez-vous avant le 7 janvier »

- `ficheo-ia-avant-7-janvier.mp4` : 1080 × 1920 (vertical, TikTok d'abord), 38,7 s, voix off MiniMax « Female Anchor » reçue le 28/12/2026 (`voix-off.mp3`, texte : `VOIX.md`) ; sous-titres, enseignante dessinée, musique et effets (`sons.py`).
- Demande du propriétaire (28/12/2026) : expliquer qu'il vaut mieux s'abonner avant le 7 janvier pour garder l'aide de l'IA toute l'année scolaire ; à partir du 7 janvier, elle passe en abonnement au mois. Vérifié dans `src/lecons.js` (premiers abonnés : année payée avant le 7 janvier, IA et fiches de leçon jusqu'au 31 août 2027).
- Scènes : plus que quelques jours (7 janv.) → l'IA aujourd'hui comprise dans l'année → comparaison aujourd'hui / dès le 7 janvier (à payer chaque mois) → abonné avant le 7 janvier : l'IA toute l'année, jusqu'au 31 août, 0 de plus → Ouvrez Fichéo → Abonnement, WhatsApp → slogan, « Abonnez-vous ! ».
- **Aucun prix**, aucune adresse de site. Capture `cap-ia.png` reprise de `../promo-fiches-ia/` (données fictives).
- À ne plus diffuser à partir du 7 janvier 2027.
- **`video.html` est fabriqué par `gen.py`** : ne pas le modifier à la main. Refaire : `python3 gen.py && node rendu.js 38.69 image.mp4 && DUREE=38.69 python3 sons.py && python3 mixer.py`.
