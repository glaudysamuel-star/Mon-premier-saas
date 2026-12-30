# Tutoriel « Votre première classe » (8 pays hors Côte d'Ivoire)

- Demande du propriétaire (30/12/2026) : montrer aux enseignants des 8 autres pays comment enregistrer leur première classe avec l'appareil photo (c'est là que tout commence : sans élèves, rien à calculer), puis imprimer la fiche des résultats de la première évaluation (premier trimestre).
- Parcours réel de l'application en ligne : Nouvelle classe, informations, carte Élèves « Photo ou liste à coller » puis « Photographier la liste », noms lus, Ajouter ; Notes et moyennes (matières prêtes) ; évaluation 1 ; fiche des résultats, « Imprimer ».
- Données fictives (compte dev:8 inscrit au Mali, noms inventés), « Exemple fictif ». Lecture de la photo imitée dans la page : aucun appel à l'IA. Filigrane caché (il montre le numéro). Pas de numéro, pas d'adresse, pas de prix.
- Captures : `node captures.js` (serveurs locaux lancés). Puis `python3 gen.py`, aperçu `node rendu.js <durée> x.mp4 t1,t2,…`.
- Avec la voix (`voix-off.mp3`, texte : `VOIX.md`) : `python3 ../aligner.py voix-off.mp3 VOIX.md`, recopier DEBUTS dans gen.py, puis `python3 gen.py && node rendu.js <D> image.mp4 && DUREE=<D> python3 sons.py && python3 mixer.py` (DUREE de mixer.py = D). Facebook : `FB=1 python3 gen.py`.
- Fin : slogan, essai gratuit de 14 jours « lien dans la bio », « Abonnez-vous ».
