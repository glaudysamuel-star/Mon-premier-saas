# Vidéo « Liste du personnel »

- `ficheo-liste-personnel.mp4` : 1080 × 1920 (vertical, TikTok d'abord), 57,6 s, voix off MiniMax « Female Anchor » reçue le 28/12/2026 (`voix-off.mp3`, texte : `VOIX.md`) ; sous-titres, enseignante dessinée, musique et effets (`sons.py`).
- Demande du propriétaire (28/12/2026), après la mise en ligne de la liste du personnel : le directeur tape ses enseignants, les invite sur WhatsApp, l'enseignant rejoint d'un geste, statuts, liste imprimable en A4.
- La bulle WhatsApp est dessinée (début du vrai message d'invitation, `message-invitation.txt`), avec des données fictives.
- Fin : slogan, « Essai gratuit de 14 jours : lien dans la bio », « Abonnez-vous ! ».
- **Aucun prix**, aucune adresse de site. Captures fictives : `captures.js` (comptes dev:3 et dev:4, base locale).
- **`video.html` est fabriqué par `gen.py`** : ne pas le modifier à la main. Refaire : `python3 gen.py && node rendu.js 57.6 image.mp4 && DUREE=57.6 python3 sons.py && python3 mixer.py`.
