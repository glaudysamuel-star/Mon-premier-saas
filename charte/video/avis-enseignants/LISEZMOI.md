# Vidéo « Les enseignants parlent de Fichéo » (avis réels)

- `ficheo-avis-enseignants.mp4` : 1080 × 1920 (vertical, pour TikTok d'abord), 61 s, motion design avec musique et effets (sans voix off).
- **Avis réels** : ceux publiés sur la page d'accueil du site (`GET /api/avis/publics`, relevés le 19/12/2026), donc publiés avec l'accord de leur auteur ET de l'administrateur. Textes recopiés **mot pour mot**, fautes comprises ; « … » marque seulement la coupe de la fin d'un avis (la demande sur le test ASER de BAMBA H.). Nom affiché et lieu : ceux choisis par l'auteur.
- Retiré : l'avis du propriétaire de Fichéo, qui n'est pas un témoignage d'utilisateur.
- Déroulé : titre « Les enseignants parlent de Fichéo » → 7 avis, un par carte (étoiles, texte, auteur, fonction et inspection) → « 5/5, tous les avis publiés sur notre site » → **où lire les avis** : page d'accueil du site Fichéo, rubrique « Ils utilisent Fichéo » (capture du site en local, sans barre d'adresse) → 14 jours gratuits, « FICHÉO » sur WhatsApp → slogan et « Abonnez-vous ! ». Aucun prix (le haut de la page d'accueil, qui peut montrer une promotion, n'est pas utilisé), aucune adresse de site.
- **Quand de nouveaux avis sont publiés** (ou qu'un avis est retiré) : mettre à jour `AVIS` dans `gen.py` avec les textes exacts, puis refaire la vidéo. Un avis retiré par son auteur doit sortir de la vidéo.

## Refaire la vidéo
Il faut Playwright et ffmpeg.
1. `node captures.js` (serveur local) → `cap-site-avis.png`
2. `python3 gen.py` → `video.html` (depuis `modele.html` et `AVIS` ; il affiche la durée)
3. `DUREE=<durée> python3 sons.py` → `bande-son.wav` (effets lus dans `video.html`)
4. `node rendu.js <durée> image.mp4` (`node rendu.js <durée> x 5,12,20` fait seulement des captures)
5. `ffmpeg -i image.mp4 -i bande-son.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 160k -af loudnorm=I=-14:TP=-1.5 -shortest ficheo-avis-enseignants.mp4`
