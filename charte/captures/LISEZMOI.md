# Captures de l'espace enseignant (pour les publicités)

Données **fictives** : enseignante « KOUADIO Marie », classe CE1 B, EPP Les Flamboyants (IEPP Yopougon 2), 20 élèves.
Aucune vraie personne, aucun numéro réel, aucune adresse du site sur les images.
Captures faites sur l'application réelle, en local (`wrangler dev`), avec un compte de test.

- `telephone/` : 16 écrans de téléphone (1170 × 2532), dans l'ordre du parcours.
- `fiches/` : les fiches **telles qu'elles sortent de l'imprimante** (PDF A4 et images) : fiche de résultats ASER, plan de session hebdomadaire, fiche de réflexion hebdomadaire. Ce sont les canevas officiels, remplis par l'application.
- `videos/` : vidéos de navigation verticales 1080 × 1920, sans son (un rond bleu montre chaque toucher) :
  - `navigation-aser.mp4` (≈ 35 s) : passer le test ASER à 3 élèves, puis les résultats et la progression ;
  - `navigation-plan.mp4` (≈ 20 s) : ouvrir le plan de la semaine, écrire une observation, voir la fiche à imprimer ;
  - `navigation-classe.mp4` (≈ 29 s) : créer une classe, remplir l'en-tête, coller une liste de 18 élèves (garçons et filles reconnus), revenir à « Mes classes » ;
  - `navigation-reflexion.mp4` (≈ 17 s) : ouvrir la fiche de réflexion, la parcourir, voir la fiche à imprimer.

Pour refaire les captures : remplir une classe de démonstration en local, puis Playwright (téléphone 390 × 844, échelle 3, `locale: fr-FR` et `LANG=fr_FR.UTF-8` pour les dates au format 14/12/2026).
