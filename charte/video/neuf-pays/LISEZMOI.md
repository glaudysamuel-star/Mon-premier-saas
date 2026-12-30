# Vidéo « Fichéo dans 9 pays d'Afrique »

- Demande du propriétaire (30/12/2026) : l'argument « 9 pays » comme preuve et comme promesse (« Fichéo est fait pour votre pays »).
- `ficheo-9-pays.mp4` : 1080 × 1920 (TikTok), 57,5 s, **avec voix off** (`voix-off.mp3`, reçue le 30/12/2026 ; texte dans `VOIX.md`). Facebook : `ficheo-9-pays-facebook-reels.mp4` (9:16) et `ficheo-9-pays-facebook-4x5.mp4` (fil, 4:5), 53 s, « lien sous la vidéo » à l'écran ; la phrase « Pour faire l'essai… lien dans la bio » est coupée de la voix (`voix-off-facebook.mp3` : 50,52 à 55,04 s retirés).
- Déroulé : accroche « 9 pays, un seul outil pour l'école » ; les 9 drapeaux nommés ; l'inscription par pays (numéro et nom de l'inspection : IEPP, CEB, CAP, IEF, circonscription) ; notes, moyennes et rangs calculés ; bulletins avec l'en-tête officiel (Mali, Sénégal, Bénin, Burkina) ; en Côte d'Ivoire, fiches PNAPAS, plans de session, bulletins, aide par l'IA ; ailleurs, les autres fiches arrivent avec les modèles des enseignants ; fin habituelle.
- **Ne rien promettre de plus que l'application** : vérifié dans `src/worker.js` (`PAYS`, `PAYS_SIMPLES`) le 30/12/2026. La vidéo dit « ouvert », pas un nombre d'utilisateurs par pays. Si un pays reçoit plus de fiches, mettre la vidéo à jour.
- Captures reprises de `../mali/`, `../senegal/`, `../benin/`, `../burkina/`, `../ia-essai/` (données fictives) ; `cap-entete-*.png` : haut des bulletins de ces dossiers. Drapeaux dessinés dans `gen.py`. Pas de prix, pas d'adresse, pas de numéro WhatsApp.
- **`video.html` et `video-facebook.html` sont fabriqués par `gen.py`** (`FB=1` pour Facebook) : ne pas les modifier à la main.

## Refaire la vidéo
1. `python3 gen.py` (durée D affichée) ; aperçus : `node rendu.js D x 5,12,20`
2. `node rendu.js D image.mp4` puis `DUREE=D python3 sons.py`
3. Avec la voix (`voix-off.mp3`) : `python3 ../aligner.py voix-off.mp3 VOIX.md`, recopier DEBUTS dans `gen.py`, refaire 1 et 2, régler `DUREE` dans `mixer.py`, puis `python3 mixer.py` → `ficheo-9-pays.mp4`.
4. Facebook : même chose avec `FB=1 python3 gen.py` et `PAGE=video-facebook.html node rendu.js …` ; la voix de Facebook dit « cliquez sur le lien sous la vidéo » (dernier paragraphe de `VOIX.md`, version Facebook ci-dessous). 4:5 : `ffmpeg -i reels.mp4 -vf "scale=760:1350,pad=1080:1350:160:0:color=0xF7F8FC" -c:a copy 4x5.mp4`.
