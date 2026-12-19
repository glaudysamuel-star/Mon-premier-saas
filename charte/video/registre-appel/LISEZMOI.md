# Tutoriel « Le registre d'appel »

- `ficheo-registre-appel.mp4` : 1080 × 1920 (vertical, pour TikTok d'abord), 97,9 s, **sans voix pour l'instant** (texte à enregistrer dans `VOIX.md`) ; musique et effets fabriqués par `sons.py`.
- Demande du propriétaire (19/12/2026). Déroulé : 1. Ma classe → Présences ; 2. tous présents au départ, toucher Matin ou Après-midi pour un absent, absents comptés, enregistré même sans connexion ; 3. chiffres du mois (présences possibles, absences, % classe / filles / garçons) ; 4. motif des absences, imprimé sur la fiche ; 5. jours sans classe (mercredi et samedi déjà réglés ; jour férié ou congé avec « Ce jour ») ; 6. fiche du mois remplie (– matin, | après-midi, + journée) ; 7. imprimer ou PDF, A4 paysage → l'appel et les chiffres sont gratuits, l'impression va avec l'essai ou l'abonnement → 14 jours gratuits, « FICHÉO » sur WhatsApp → slogan, « Abonnez-vous ! ».
- **`video.html` est fabriqué par `gen.py`** (voix, sous-titres et scènes au même endroit) : ne pas le modifier à la main.
- Captures : `captures.js` (serveur local `wrangler dev` + `tests/mock-saspay.js`, compte de dev 8, classe fictive de 32 élèves, décembre 2026). Aucun prix, aucune adresse de site.

## Refaire la vidéo
Il faut Playwright et ffmpeg.
1. `python3 gen.py` → `video.html` (il affiche la durée)
2. `DUREE=<durée> python3 sons.py` → `bande-son.wav`
3. `node rendu.js <durée> image.mp4` (`node rendu.js <durée> x 5,12,20` fait seulement des captures)
4. Sans voix : `ffmpeg -i image.mp4 -i bande-son.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 160k -af loudnorm=I=-14:TP=-1.5 -shortest ficheo-registre-appel.mp4`
   Avec la voix (`voix-off.mp3`) : relever les pauses (`ffmpeg -i voix-off.mp3 -af silencedetect=noise=-35dB:d=0.2 -f null -`), écrire le début et la fin de chaque paragraphe dans `DEBUTS` de `gen.py`, refaire 1 à 3, puis `python3 mixer.py` (régler `DUREE`).
