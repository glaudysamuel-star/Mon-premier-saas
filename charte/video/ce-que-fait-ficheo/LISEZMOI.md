# Vidéo « Ce que Fichéo fait pour vous » (pour les enseignants, 7 points)

- `ficheo-ce-que-fait-ficheo.mp4` : 1080 × 1920 (vertical, pour TikTok d'abord), 86 s. **Version sans voix** pour l'instant (musique et effets) : texte de la voix off dans `VOIX.md`.
- Demande du propriétaire (19/12/2026), après la question d'une utilisatrice sur le groupe WhatsApp. Même contenu que la réponse préparée : 1. la classe saisie une fois ; 2. les notes (calculs, fiche de résultats, bilan annuel, bulletins) ; 3. les fiches PNAPAS (ASER, plan de session, réflexion, répartition mensuelle) ; 4. le registre d'appel ; 5. les documents de la classe (liste, tableau récapitulatif, certificat de scolarité, groupes d'EPS) ; 6. imprimer ou PDF ; 7. sans connexion → « plus de temps pour vos élèves » → 14 jours gratuits, « FICHÉO » sur WhatsApp → slogan, « Abonnez-vous ! ».
- **`video.html` est fabriqué par `gen.py`** (voix, sous-titres et scènes au même endroit) : ne pas le modifier à la main.
- Captures reprises des autres vidéos et de `charte/captures/eps/` (données fictives). Aucun prix, aucune adresse de site.

## Refaire la vidéo
Il faut Playwright et ffmpeg.
1. `python3 gen.py` → `video.html` (il affiche la durée)
2. `DUREE=<durée> python3 sons.py` → `bande-son.wav`
3. `node rendu.js <durée> image.mp4` (`node rendu.js <durée> x 5,12,20` fait seulement des captures)
4. Sans voix : `ffmpeg -i image.mp4 -i bande-son.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 160k -af loudnorm=I=-14:TP=-1.5 -shortest ficheo-ce-que-fait-ficheo.mp4`
   Avec la voix (`voix-off.mp3`) : relever les pauses (`ffmpeg -i voix-off.mp3 -af silencedetect=noise=-35dB:d=0.2 -f null -`), écrire le début et la fin de chaque paragraphe dans `DEBUTS` de `gen.py`, refaire 1 à 3, puis `python3 mixer.py` (régler `DUREE`).
