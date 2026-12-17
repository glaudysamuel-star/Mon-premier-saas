# Tutoriel « S’abonner et payer » (enseignants)

- `ficheo-abonnement.mp4` : 1080 × 1920 (vertical, pour WhatsApp, Facebook et TikTok), 63 s, musique et effets, **sans voix pour l'instant** (texte de la voix off dans `VOIX.md`). Chaque étape est écrite à l'écran.
- Déroulé : titre → 1. « Voir les formules » (accueil, ou Mon compte) → 2. choisir la formule (année scolaire ou carnet de 10 fiches) → 3. « Payer », page de paiement sécurisée, moyen de paiement (Wave, Orange Money, MTN MoMo, Moov Money, carte) → 4. valider sur le téléphone : « Merci, c'est payé ! » → à savoir (pas de prélèvement automatique, saisie gratuite, vérification automatique, WhatsApp) → fin.
- **Aucun prix** (règle des vidéos) : prix, mention de promotion et montant du bouton retirés des captures (`captures.js`).
- La page de paiement du prestataire n'est pas filmée ni imitée : la vidéo montre seulement la liste des moyens de paiement.
- Captures réelles de l'application, données fictives (TRAORÉ Awa, CE1 A, EPP Les Flamboyants), marquées « Exemple fictif ». L'écran « Merci, c'est payé ! » est obtenu en simulant la réponse du serveur : aucun paiement réel.

## Refaire la vidéo
Il faut Playwright, ffmpeg et les serveurs locaux (`tests/lancer.sh` les démarre ; ou les deux commandes de `AGENTS.md`).
1. `node captures.js` (base LOCALE seulement) → `cap-*.png`
2. `python3 sons.py` → `bande-son.wav`
3. `node rendu.js 63 image.mp4` (`node rendu.js 63 x 5,12,20` fait seulement des captures)
4. Sans voix : `ffmpeg -i image.mp4 -i bande-son.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 160k -af loudnorm=I=-14:TP=-1.5 -shortest ficheo-abonnement.mp4`
   Avec la voix : reprendre `../plan-session-lecture/mixer.py` et caler les scènes sur les pauses de la voix.
