# Tutoriel « Débloquer votre espace conseiller » (conseillers pédagogiques)

- `ficheo-espace-conseiller.mp4` : 1080 × 1920 (vertical, pour WhatsApp et Facebook), 78 s, musique et effets, **sans voix off** : chaque étape est écrite à l'écran (beaucoup regardent sans le son). Texte d'une voix off possible dans `VOIX.md`.
- Déroulé : titre → étape 1 (accueil, « Mon secteur », carte « Impression ») → cadeau de Noël (gratuit jusqu'au 6 janvier) → étape 2, dès le 7 janvier (1 mois ou 12 mois, paiement par mobile money ou carte) → étape 3 (valider sur le téléphone : « Merci, c'est payé ! ») → astuce (formule IEPP de l'inspection : code IP-…, impression comprise) → à savoir (bulletins de visite tout de suite ; fiches des écoles quand 2 écoles vérifiées ont rejoint le secteur, capture « 1 sur 2 ») → fin (Mon secteur → Impression ; le tableau de bord reste gratuit).
- **Aucun prix** (règle des vidéos) : les boutons « 1 mois » et « 12 mois » sont montrés sans leur prix, la vidéo dit « le prix s'affiche dans l'application ».
- Captures réelles de l'application (`cap-*.png`), données fictives (secteur Les Palmiers, BAMBA Issa, EPP Les Flamboyants), marquées « Exemple fictif ». L'écran d'après le 6 janvier et l'écran « Merci, c'est payé ! » sont obtenus en simulant la réponse du serveur dans `captures.js` : aucun paiement réel.
- Après le 6 janvier 2027, la scène « Cadeau de Noël » et le badge de fin deviennent faux : retirer la scène 3 de `video.html` (et ses effets dans `sons.py`) ou ne plus diffuser cette version.

## Refaire la vidéo
Il faut Playwright, ffmpeg et les serveurs locaux (`tests/lancer.sh` les démarre ; ou les deux commandes de `AGENTS.md`).
1. `node captures.js` (base LOCALE seulement) → `cap-*.png`
2. `python3 sons.py` → `bande-son.wav`
3. `node rendu.js 78 image.mp4` (`node rendu.js 78 x 3,12,24` fait seulement des captures)
4. `ffmpeg -i image.mp4 -i bande-son.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 160k -af loudnorm=I=-14:TP=-1.5 -shortest ficheo-espace-conseiller.mp4`
