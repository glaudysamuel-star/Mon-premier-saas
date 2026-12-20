# Tutoriel « La formule Fiches de leçon + IA »

- `ficheo-fiches-lecon-ia.mp4` : 1080 × 1920 (vertical, pour TikTok d'abord), 72,6 s, **avec voix off** (`voix-off.mp3`, MiniMax, reçue le 20/12/2026) (texte refait le 20/12/2026 : fiches de leçon APC du CP1 au CM2, au CP et au CE hors français et maths ; avec la formule au mois, seulement les fiches datées dans le mois, 7 jours de marge ; l'ancienne voix disait « sans limite » et a été retirée ; nouvelle voix à recevoir, texte dans `VOIX.md`) ; musique et effets fabriqués par `sons.py`.
- Demande du propriétaire (20/12/2026). Déroulé : 1. formule pour les fiches de leçon du CM1 et du CM2 ; 2. à partir du 7 janvier, formule à part, au mois ; 3. fiche de leçon → « Débloquer l'impression » ; 4. choisir « Fiches de leçon + IA » ; 5. payer (Wave, Orange Money, MTN MoMo, Moov Money, carte), pas de prélèvement automatique ; 6. 30 jours : impression des fiches de leçon du mois (7 jours de marge avant et après) et aide par l'IA, 5 par jour ; 7. fiche de leçon à l'unité ; 8. essai : une fiche de leçon par matière ; 9. abonnés à l'année avant le 7 janvier : gardent tout jusqu'au 31 août ; 10. « FICHÉO » sur WhatsApp → slogan, « Abonnez-vous ! ».
- **`video.html` est fabriqué par `gen.py`** : ne pas le modifier à la main.
- Captures : `captures.js` (serveur local `wrangler dev` + `tests/mock-saspay.js`, compte de dev 8, classe fictive CM1 A, fiche de sciences « La reproduction des vertébrés »). La date du 7 janvier est avancée par le réglage de développement `dev.lecons.bascule` (retiré à la fin) ; la liste des offres est simulée pour montrer le bouton « Payer ». **Aucun prix à l'écran** (masqués). `cap-ia.png` vient de `../aide-ia/` (proposition de l'IA d'exemple). Aucune adresse de site.

## Refaire la vidéo
Comme `../aide-ia/LISEZMOI.md` : `python3 gen.py`, `DUREE=<durée> python3 sons.py`, `node rendu.js <durée> image.mp4`, puis sans voix
`ffmpeg -i image.mp4 -i bande-son.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 160k -af loudnorm=I=-14:TP=-1.5 -shortest ficheo-fiches-lecon-ia.mp4`,
ou avec la voix : relever les pauses, remplir `DEBUTS` dans `gen.py`, refaire, puis `python3 mixer.py` (régler `DUREE`).
