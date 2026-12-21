# Vidéo « Tout ce que fait Fichéo » (toutes les fonctionnalités, chaque profil)

- `ficheo-tout-ficheo.mp4` : 1080 × 1920 (vertical, TikTok d'abord), 100 s, voix off (MiniMax, `voix-off.mp3`, texte dans `VOIX.md`), musique et effets.
- Demande du propriétaire (21/12/2026) : toutes les fonctionnalités sauf l'administration et les paiements, avec l'essai gratuit (14 jours, 18 si un collègue invite).
- Déroulé : titre → enseignants (fiches PNAPAS) → fiches de leçon APC + IA → ma classe (liste, appel, répartition, EPS, récap, certificat) → notes (moyennes, résultats, bilan, bulletins, Excel) → sans connexion, installable → directeurs → conseillers → inspections (circonscription, examens et concours) → assistant Aide → parrainage et communauté WhatsApp → essai 14 / 18 jours → « FICHÉO » sur WhatsApp → fin.
- Captures reprises des autres vidéos (données fictives, « Exemple fictif »). Aucun prix.

## Refaire la vidéo
1. `python3 gen.py` → `video.html` (avec la voix : remplir `DEBUTS` d'après `silencedetect`)
2. `DUREE=123.2 python3 sons.py` → `bande-son.wav`
3. `node rendu.js 123.2 image.mp4`
4. Sans voix : `ffmpeg -i image.mp4 -i bande-son.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 160k -af loudnorm=I=-14:TP=-1.5 -shortest ficheo-tout-ficheo.mp4` ; avec la voix (`voix-off.mp3`) : régler `DUREE` dans `mixer.py`, puis `python3 mixer.py`.
