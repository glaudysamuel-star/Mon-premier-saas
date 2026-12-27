# Vidéo « Votre première fiche » (relance : élèves enregistrés, rien imprimé)

- `ficheo-premiere-fiche.mp4` : 1080 × 1920 (vertical), 37 s, **avec la voix off** (`voix-off.mp3`, reçue le 27/12/2026, posée par `mixer.py` ; texte : `VOIX.md`) ; musique et effets (`sons.py`).
- Demande du propriétaire (27/12/2026) : une vidéo par cas de relance. Ce cas-ci : liste « élèves sans fiche » de l'admin (élèves ajoutés, aucune fiche imprimée). Les autres cas ont déjà la leur : `../photo-liste/` (classe sans élèves) et `../promo-7-janvier/` (essai qui finit, jusqu'au 6 janvier).
- Déroulé : élèves enregistrés → ouvrir la classe → registre d'appel → fiche de résultats → test ASER → « Imprimer ou enregistrer en PDF » → 2 minutes → WhatsApp → slogan, « Abonnez-vous ».
- Captures reprises des autres vidéos (données fictives). Aucun prix, aucune adresse de site.

## Refaire
1. `DUREE=37 python3 sons.py`, puis `node rendu.js 37 image.mp4`, puis `python3 mixer.py`.
