# Vidéo « Espace parents compris dans l'abonnement »

- `ficheo-parents-abonnes.mp4` : 1080 × 1920 (vertical, TikTok d'abord). Voix off reçue le 29/12/2026 (`voix-off.mp3`, texte : `VOIX.md`), 50 s.
- Demande du propriétaire (29/12/2026) : présenter aux enseignants abonnés l'espace parents, compris dans leur abonnement (menu du compte → « Mes enfants », code de l'enseignant de l'enfant, absences et notes, signaler une absence) ; aussi pour les directeurs, conseillers et inspecteurs abonnés.
- Données fictives (base locale) : `node captures.js` (serveurs locaux lancés). Puis `python3 gen.py`, aperçu `node rendu.js <durée> x.mp4 t1,t2,…`.
- Avec la voix : `python3 ../aligner.py voix-off.mp3 VOIX.md`, recopier DEBUTS dans gen.py, puis `python3 gen.py && node rendu.js <D> image.mp4 && DUREE=<D> python3 sons.py && python3 mixer.py` (DUREE de mixer.py = D).
- Fin : slogan, essai gratuit de 14 jours « lien dans la bio », « Abonnez-vous ». Aucune adresse de site, aucun prix.
