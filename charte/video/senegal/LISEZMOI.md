# Vidéo « Fichéo arrive au Sénégal »

- `ficheo-senegal.mp4` : 1080 × 1920 (vertical, TikTok d'abord). Voix off reçue le 29/12/2026 (`voix-off.mp3`, texte : `VOIX.md`), 42 s.
- Demande du propriétaire (29/12/2026) : annoncer l'espace des enseignants du Sénégal (inscription avec le Sénégal, matières et note maximale, notes, moyennes et rangs, bulletins avec l'en-tête de la République du Sénégal et de l'IEF). Modèle à reprendre pour les autres pays.
- Pas de numéro WhatsApp (demande du 29/12/2026) : on renvoie vers le lien d'inscription dans la bio. Aucune adresse de site, aucun prix.
- Données fictives (base locale, compte dev:2 remis en Côte d'Ivoire à la fin) : `node captures.js` (serveurs locaux lancés). Puis `python3 gen.py`, aperçu `node rendu.js <durée> x.mp4 t1,t2,…`.
- Avec la voix : `python3 ../aligner.py voix-off.mp3 VOIX.md`, recopier DEBUTS dans gen.py, puis `python3 gen.py && node rendu.js <D> image.mp4 && DUREE=<D> python3 sons.py && python3 mixer.py` (DUREE de mixer.py = D).
- Fin : slogan, essai gratuit de 14 jours « lien dans la bio », « Abonnez-vous ».
