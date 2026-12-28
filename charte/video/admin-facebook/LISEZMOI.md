# Tutoriel privé « Publier sur Facebook depuis l'admin »

- **Vidéo privée** (pour le propriétaire ou un futur administrateur), à ne pas publier sur les réseaux : elle montre l'intérieur de l'admin. Donc ni slogan ni « Abonnez-vous ».
- `ficheo-admin-facebook.mp4` : 1080 × 1920, voix off MiniMax à recevoir (`voix-off.mp3`, texte : `VOIX.md`).
- Contenu : onglet « Facebook », relier la Page (identifiant + jeton, chiffré), ne jamais envoyer le jeton, choisir la vidéo, titre et description, tout de suite ou programmée, envoyer, suivre l'état (« Actualiser »), 30 vidéos par jour.
- Captures fictives : `captures.js` (compte dev:1, base locale, imitation de l'API Graph : aucun vrai jeton).
- **`video.html` est fabriqué par `gen.py`**. Une fois la voix reçue : remplir DEBUTS (../aligner.py), puis `python3 gen.py && node rendu.js <durée> image.mp4 && DUREE=<durée> python3 sons.py && python3 mixer.py` (mettre à jour DUREE de mixer.py).
