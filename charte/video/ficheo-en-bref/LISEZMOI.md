# Vidéo « Fichéo en bref » (ce que Fichéo fait pour l'enseignant)

- `ficheo-en-bref.mp4` : 1080 × 1920 (vertical, TikTok d'abord), 49 s, **avec la voix off** (`voix-off.mp3`, reçue le 27/12/2026, posée par `mixer.py` ; texte : `VOIX.md`) ; musique et effets fabriqués ici (`sons.py`).
- Demande du propriétaire (26/12/2026), après la carte « Ce que Fichéo fait pour vous » de la page des formules : mêmes points, dans le même ordre. Liste photographiée → appel du jour → moyennes, rangs et bulletins → fiches PNAPAS → fiches de leçon APC → parents → sans connexion → préparer gratuitement, payer pour imprimer → essai gratuit → WhatsApp.
- Plus courte et plus récente que `../ce-que-fait-ficheo/` (19/12) et `../tout-ficheo/` (21/12), qui ne montrent ni la liste photographiée, ni la photo sur les bulletins, ni l'espace Parents.
- Captures reprises des autres vidéos (données fictives) : `photo-liste`, `registre-appel`, `aida-compositions`, `photos-eleves`, `aida`, `fiches-lecon`, `parents`. Aucun prix, aucune adresse de site.

## Refaire
1. `DUREE=49 python3 sons.py`, puis `node rendu.js 49 image.mp4`, puis `python3 mixer.py`.
