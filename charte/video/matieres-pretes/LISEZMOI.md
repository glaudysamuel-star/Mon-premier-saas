# Vidéo « Vos matières sont déjà prêtes »

- Demande du propriétaire (30/12/2026) : annoncer aux enseignants des 8 pays hors Côte d'Ivoire que leurs matières sont prêtes d'office (matières ivoiriennes du niveau, modifiables), et les inviter à écrire à Fichéo (photo d'une fiche, nom de leurs matières, toute idée) en montrant la carte « Écrivez à Fichéo » de Notes et moyennes.
- Pas de numéro WhatsApp à l'écran (le bouton seulement ; le filigrane de l'aperçu est caché dans les captures), pas d'adresse, pas de prix. Données fictives, « Exemple fictif ».
- Captures : `node captures.js` (serveurs locaux lancés ; compte dev:2 mis au Sénégal, remis en Côte d'Ivoire à la fin). Puis `python3 gen.py`, aperçu `node rendu.js <durée> x.mp4 t1,t2,…`.
- Avec la voix (`voix-off.mp3`, texte : `VOIX.md`) : `python3 ../aligner.py voix-off.mp3 VOIX.md`, recopier DEBUTS dans gen.py, puis `python3 gen.py && node rendu.js <D> image.mp4 && DUREE=<D> python3 sons.py && python3 mixer.py` (DUREE de mixer.py = D). Facebook : `FB=1 python3 gen.py`.
- Fin : slogan, essai gratuit de 14 jours « lien dans la bio », « Abonnez-vous ».
