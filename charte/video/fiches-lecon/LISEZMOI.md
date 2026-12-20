# Tutoriel « Les fiches de leçon »

- `ficheo-fiches-lecon.mp4` : 1080 × 1920 (vertical, pour TikTok d'abord), 76,6 s, **avec voix off** (`voix-off.mp3`, reçue le 20/12/2026 ; texte dans `VOIX.md`) ; musique et effets fabriqués par `sons.py`.
- Demande du propriétaire (20/12/2026). Déroulé : 1. Ma classe → Fiches de leçon, CM1 et CM2 seulement (pas de PNAPAS) ; 2. « Nouvelle fiche de leçon » ; 3. discipline, puis date, niveau et semaine remplis par Fichéo ; leçon de la semaine d'après les progressions officielles, qui suit la discipline (mathématiques « Le pourcentage », puis sciences « La reproduction des vertébrés ») ; 4. séance, matériel, durée à écrire, documentation déjà notée ; 5. habiletés et contenus, situation d'apprentissage, déroulement (TC, TG, TI) ; 6. enregistré même sans connexion, fiche dans la liste ; 7. fiche A4 à imprimer ou en PDF → abonnés : aide par l'IA (voir `../aide-ia/`) → 14 jours gratuits, « FICHÉO » sur WhatsApp → slogan, « Abonnez-vous ! ».
- **`video.html` est fabriqué par `gen.py`** (voix, sous-titres et scènes au même endroit) : ne pas le modifier à la main.
- Captures : `captures.js` (serveur local `wrangler dev` + `tests/mock-saspay.js`, compte de dev 8, classe fictive CM1 A, fiche du 15 décembre 2026, semaine 13 ; contenu tapé dans la capture comme le ferait l'enseignante ; navigateur en français pour la date jj/mm/aaaa). L'aide par l'IA est cachée (réponse simulée « hors service »). Aucun prix, aucune adresse de site.

## Refaire la vidéo
Il faut Playwright et ffmpeg.
1. `python3 gen.py` → `video.html` (il affiche la durée)
2. `DUREE=<durée> python3 sons.py` → `bande-son.wav`
3. `node rendu.js <durée> image.mp4` (`node rendu.js <durée> x 5,12,20` fait seulement des captures)
4. Sans voix : `ffmpeg -i image.mp4 -i bande-son.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 160k -af loudnorm=I=-14:TP=-1.5 -shortest ficheo-fiches-lecon.mp4`
   Avec la voix (`voix-off.mp3`) : relever les pauses (`ffmpeg -i voix-off.mp3 -af silencedetect=noise=-35dB:d=0.2 -f null -`), écrire le début et la fin de chaque paragraphe dans `DEBUTS` de `gen.py`, refaire 1 à 3, puis `python3 mixer.py` (régler `DUREE`).
