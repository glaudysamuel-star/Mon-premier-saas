# Vidéo promo « Fiches de leçon + IA : abonnez-vous jusqu'au 6 janvier 2027 » (méthode AIDA)

- `ficheo-promo-fiches-ia.mp4` : 1080 × 1920 (vertical, pour TikTok d'abord), 74,4 s, **avec voix off** (`voix-off.mp3`, reçue le 20/12/2026 ; texte dans `VOIX.md`). Le 20/12/2026, le début du texte devient « Enseignants, du CP1 au CM2 » (fiches APC pour toutes les classes) : la vidéo actuelle dit encore « CM1 et CM2 » ; nouvelle voix à recevoir, puis recaler `DEBUTS` ; musique et effets fabriqués par `sons.py`.
- Demande du propriétaire (20/12/2026) : montrer qu'il faut s'abonner maintenant pour avoir les fiches de leçon et l'aide par l'IA, réservées aux abonnés ; offre jusqu'au 6 janvier 2027 ; ensuite option payante au mois ou à la fiche ; inviter à s'abonner et à partager.
- AIDA : **Attention** (vos soirées sur les fiches) → **Intérêt** (leçon, séance et matériel remplis ; l'IA propose habiletés, situation, déroulement ; fiche A4 prête) → **Désir** (réservé aux abonnés ; abonnés à l'année avant le 7 janvier : inclus jusqu'au 31 août ; après : option payante au mois (seulement les fiches du mois) ou à la fiche ; abonnés maintenant : fiches de toute l'année, rien de plus à payer ; déjà abonnés à l'année : déjà inclus) → **Action** (n'attendez pas, partagez la vidéo, « FICHÉO » sur WhatsApp) → fin (slogan, « Abonnez-vous ! »).
- **Aucun prix**, aucune adresse de site. Captures fictives : `captures.js` (compte dev:8, base locale) → `cap-avantage.png`, `cap-lecon.png` ; `cap-ia.png` et `cap-verrou.png` viennent de `../formule-lecons/`, `cap-fiche-a4.png` de `../aide-ia/`.
- **`video.html` est fabriqué par `gen.py`** : ne pas le modifier à la main.
- Après le 6 janvier 2027, la vidéo devient fausse : ne plus la publier.

## Refaire la vidéo
Comme `../formule-lecons/LISEZMOI.md` : `python3 gen.py`, `DUREE=<durée> python3 sons.py`, `node rendu.js <durée> image.mp4`, puis sans voix
`ffmpeg -i image.mp4 -i bande-son.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 160k -af loudnorm=I=-14:TP=-1.5 -shortest ficheo-promo-fiches-ia.mp4`,
ou avec la voix : relever les pauses, remplir `DEBUTS` dans `gen.py`, refaire, puis `python3 mixer.py` (régler `DUREE` et le nom de sortie).
