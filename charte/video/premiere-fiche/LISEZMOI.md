# Vidéo « Votre première fiche » (relance : élèves enregistrés, rien imprimé)

- `ficheo-premiere-fiche.mp4` : 1080 × 1920 (vertical), 45,5 s, **sans voix pour l'instant** (texte : `VOIX.md`) ; musique et effets (`sons.py`).
- Demande du propriétaire (27/12/2026) : une vidéo par cas de relance. Ce cas-ci : liste « élèves sans fiche » de l'admin (élèves ajoutés, aucune fiche imprimée). Les autres cas ont déjà la leur : `../photo-liste/` (classe sans élèves) et `../promo-7-janvier/` (essai qui finit, jusqu'au 6 janvier).
- Déroulé : élèves enregistrés → ouvrir la classe → registre d'appel → fiche de résultats → test ASER → « Imprimer ou enregistrer en PDF » → 2 minutes → WhatsApp → slogan, « Abonnez-vous ».
- Captures reprises des autres vidéos (données fictives). Aucun prix, aucune adresse de site.

## Refaire
1. `DUREE=45.5 python3 sons.py`, puis `node rendu.js 45.5 image.mp4`.
2. `ffmpeg -i image.mp4 -i bande-son.wav -filter_complex "[1:a]afade=t=out:st=44:d=1.5,loudnorm=I=-14:TP=-1.5[a]" -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 160k -t 45.5 ficheo-premiere-fiche.mp4`
3. Avec la voix : `python3 ../aligner.py voix-off.mp3 VOIX.md`, recaler scènes et `SOUS`, puis un `mixer.py` (comme `../ficheo-en-bref/`).
