# Vidéo « Inscription au Bénin »

- `ficheo-benin.mp4` : 1080 × 1920 (vertical, TikTok d'abord), voix off MiniMax à recevoir (`voix-off.mp3`, texte : `VOIX.md`) ; sous-titres, enseignante dessinée, musique et effets (`sons.py`).
- Demande du propriétaire (28/12/2026), après l'ouverture de l'inscription au Bénin : choisir « Bénin », numéro WhatsApp et circonscription scolaire, notes et moyennes, bulletin à l'en-tête de la République du Bénin, modèles de fiches à envoyer sur WhatsApp.
- Fin : slogan, « Essai gratuit de 14 jours : lien dans la bio », « Abonnez-vous ! ».
- **Aucun prix**, aucune adresse de site. Captures fictives : `captures.js` (compte dev:8, base locale).
- **`video.html` est fabriqué par `gen.py`** : ne pas le modifier à la main. Une fois la voix reçue : remplir DEBUTS (../aligner.py), puis `python3 gen.py && node rendu.js <durée> image.mp4 && DUREE=<durée> python3 sons.py && python3 mixer.py` (durée et DUREE de mixer.py à mettre à jour).
