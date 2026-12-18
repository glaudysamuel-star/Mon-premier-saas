# Tutoriel « Débloquer votre espace directeur » (directeurs d'école)

- `ficheo-espace-directeur.mp4` : 1080 × 1920 (vertical, pour TikTok d'abord, puis WhatsApp et Facebook), 71 s, musique et effets, **sans voix pour l'instant** (texte de la voix off dans `VOIX.md`).
- Déroulé : titre → étape 1 (accueil, « Mon école ») → à savoir (école vérifiée quand 2 enseignants l'ont rejointe) → étape 2 (« Formule école ») → étape 3 (cocher ses enseignants, à partir de 3 classes, espace directeur inclus) → ou l'espace directeur seul → étape 4 (mobile money ou carte, code secret, « Merci, c'est payé ! ») → les fiches de l'école (résultats, bilan de fin d'année, effectifs) → fin (slogan, « Abonnez-vous ! »).
- **Aucun prix** (règle des vidéos) : montants et prix retirés des écrans dans `captures.js`. La page de paiement SasPay n'est pas filmée ; « Merci, c'est payé ! » vient d'une réponse simulée (aucun paiement réel).
- Captures réelles de l'application, données fictives (EPP Les Flamboyants, KONAN Paul, TRAORÉ Awa, DIARRA Fanta, YAO Koffi ; EPP Les Cocotiers, KOUADIO Marie), marquées « Exemple fictif ».

## Refaire la vidéo
Il faut Playwright, ffmpeg et les serveurs locaux (`tests/lancer.sh` les démarre ; ou les deux commandes de `AGENTS.md`).
1. `node captures.js` (base LOCALE seulement) → `cap-*.png`
2. `DUREE=71 python3 sons.py` → `bande-son.wav`
3. `node rendu.js 71 image.mp4` (`node rendu.js 71 x 5,12,20` fait seulement des captures)
4. Sans voix : `ffmpeg -i image.mp4 -i bande-son.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 160k -af loudnorm=I=-14:TP=-1.5 -shortest ficheo-espace-directeur.mp4`
   Avec la voix : reprendre `../bulletins/mixer.py` et caler les scènes sur les pauses de la voix.
