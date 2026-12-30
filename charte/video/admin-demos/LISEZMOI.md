# Tutoriel privé « Les comptes démo »

- **Vidéo privée** (pour le propriétaire ou un futur administrateur), à ne pas publier sur les réseaux : elle montre l'intérieur de l'admin. Donc ni slogan ni « Abonnez-vous ».
- `ficheo-admin-demos-sans-voix.mp4` : 1080 × 1920, 64 s, **sans voix pour l'instant** (texte : `VOIX.md`).
- Contenu : onglet « Comptes démo » (super-administrateur), un compte par pays (8 pays), « Ouvrir » puis « Copier le lien », coller dans une fenêtre de navigation privée (pas celle de l'admin), lien à usage unique de 10 minutes, compte démo Sénégal (classe, notes, bulletin), ce qui est créé reste, pas de WhatsApp et hors statistiques, carte « Par pays ».
- Captures fictives : `captures.js` (base locale, compte dev:1, compte démo Sénégal ouvert par son lien ; le lien affiché est remplacé par « lien secret à usage unique » : aucune adresse dans la vidéo).
- **`video.html` est fabriqué par `gen.py`**. Une fois la voix reçue : remplir DEBUTS (`python3 ../aligner.py voix-off.mp3 VOIX.md`), puis `python3 gen.py && node rendu.js <durée> image.mp4 && DUREE=<durée> python3 sons.py && python3 mixer.py` (mettre à jour DUREE de `mixer.py`).
