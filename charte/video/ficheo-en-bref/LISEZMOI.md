# Vidéo « Fichéo en bref » (ce que Fichéo fait pour l'enseignant)

- `ficheo-en-bref.mp4` : 1080 × 1920 (vertical, TikTok d'abord), 54,5 s, **sans voix pour l'instant** (texte : `VOIX.md`) ; musique et effets fabriqués ici (`sons.py`).
- Demande du propriétaire (26/12/2026), après la carte « Ce que Fichéo fait pour vous » de la page des formules : mêmes points, dans le même ordre. Liste photographiée → appel du jour → moyennes, rangs et bulletins → fiches PNAPAS → fiches de leçon APC → parents → sans connexion → préparer gratuitement, payer pour imprimer → essai gratuit → WhatsApp.
- Plus courte et plus récente que `../ce-que-fait-ficheo/` (19/12) et `../tout-ficheo/` (21/12), qui ne montrent ni la liste photographiée, ni la photo sur les bulletins, ni l'espace Parents.
- Captures reprises des autres vidéos (données fictives) : `photo-liste`, `registre-appel`, `aida-compositions`, `photos-eleves`, `aida`, `fiches-lecon`, `parents`. Aucun prix, aucune adresse de site.

## Refaire
1. `DUREE=54.5 python3 sons.py`, puis `node rendu.js 54.5 image.mp4`.
2. Sans voix : `ffmpeg -i image.mp4 -i bande-son.wav -filter_complex "[1:a]afade=t=out:st=53:d=1.5,loudnorm=I=-14:TP=-1.5[a]" -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 160k -t 54.5 ficheo-en-bref.mp4`
3. Avec la voix : `python3 ../aligner.py voix-off.mp3 VOIX.md`, recaler les scènes et `SOUS` de `video.html`, puis un `mixer.py` (comme `../parents/`).
