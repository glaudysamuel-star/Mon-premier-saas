# Tutoriel « Comment marche Fichéo » (5 étapes)

- `ficheo-comment-ca-marche.mp4` : 1080 × 1920 (vertical, pour TikTok d'abord), 67,9 s, **avec voix off** (`voix-off.mp3`, reçue le 19/12/2026, texte dans `VOIX.md`) ; paragraphes placés d'après les pauses et leur nombre de syllabes, sous-titres du numéro placés à la main ; musique et effets baissés sous la voix.
- Demande du propriétaire (19/12/2026), après la question d'une utilisatrice sur le groupe WhatsApp : « Comment cette application marche ? ».
- Déroulé : les 5 étapes → 1. S'inscrire (« Essayer gratuitement 14 jours », Google, profil, DRENA, IEPP, secteur) → 2. Créer sa classe (élèves une seule fois) → 3. Saisir les notes (totaux, moyennes, rangs, fiche de résultats) → 4. Fiches PNAPAS (ASER, plan de session, réflexion) → 5. Imprimer ou PDF → bonus : sans connexion (« Enregistré ») → 14 jours gratuits, « FICHÉO » sur WhatsApp → slogan, « Abonnez-vous ! ».
- Captures reprises des autres vidéos (données fictives) : `../inscription/` (site, profils, formulaire), `../aida-deux-enseignants/` (élèves, ASER, réflexion, plan), `../aida-compositions/` (saisie, résultats, fiche de résultats), `../plan-session-lecture/` (Ma classe, fiche à imprimer). Aucun prix, aucune adresse de site.

## Refaire la vidéo
Il faut Playwright et ffmpeg.
1. `python3 sons.py` → `bande-son.wav` (effets lus dans `video.html`)
2. `node rendu.js 67.9 image.mp4` (`node rendu.js 67.9 x 5,12,20` fait seulement des captures)
3. `python3 mixer.py` → `ficheo-comment-ca-marche.mp4` (voix, musique et effets).
   Pour une nouvelle voix : relever les pauses (`ffmpeg -i voix-off.mp3 -af silencedetect=noise=-35dB:d=0.2 -f null -`), caler `SOUS`, les scènes et `FIN` de `video.html`, refaire 1 et 2 (`DUREE=… python3 sons.py`), puis `python3 mixer.py` (régler `DUREE`).
