# Tutoriel « L'assistant Fichéo : poser une question »

- `ficheo-assistant-ia.mp4` : 1080 × 1920 (vertical, pour TikTok d'abord), 53,7 s, **avec voix off** (`voix-off.mp3`, MiniMax, reçue le 20/12/2026 ; texte dans `VOIX.md`) ; musique et effets fabriqués par `sons.py`.
- Montre : le bouton « Aide » sur chaque écran, les questions toutes prêtes, une question et sa réponse (réponse d'EXEMPLE, écrite à la main), 20 questions par jour pour tous les comptes, le bouton WhatsApp pour l'équipe, l'entrée dans Mon compte.
- Captures : `node captures.js` (serveurs locaux, compte fictif dev:8, aucun appel à la vraie IA).

Comme `../formule-lecons/LISEZMOI.md` : `python3 gen.py`, `DUREE=<durée> python3 sons.py`, `node rendu.js <durée> image.mp4`, puis sans voix
`ffmpeg -i image.mp4 -i bande-son.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 160k -af loudnorm=I=-14:TP=-1.5 -shortest ficheo-assistant-ia.mp4`,
ou avec la voix : relever les pauses, remplir `DEBUTS` dans `gen.py`, refaire, puis `python3 mixer.py` (régler `DUREE`).
