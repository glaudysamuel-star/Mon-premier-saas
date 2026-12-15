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
  - `navigation-classe-voix.mp4` (≈ 33 s) : la même, **avec voix off** (MiniMax « Female Anchor »), musique marimba et un son à chaque toucher ;
  - `navigation-aser-voix.mp4` (≈ 41 s) : test ASER **avec voix off**, musique, sons, et l'image de fin de la vidéo motion (logo + « Vos fiches PNAPAS, prêtes en quelques minutes ») ; `navigation-aser2.mp4` est l'enregistrement sans son qui lui sert de base ;
  - `navigation-plan-voix.mp4` (≈ 32 s) : plan de session **avec voix off**, musique, sons et image de fin ; `navigation-plan2.mp4` est l'enregistrement sans son qui lui sert de base ;
  - `navigation-reflexion-voix.mp4` (≈ 34 s) : fiche de réflexion **avec voix off**, musique, sons et image de fin ; `navigation-reflex2.mp4` est l'enregistrement sans son qui lui sert de base ;
  - `dictee-vocale-voix.mp4` (≈ 39 s) : démo de la **dictée vocale** du clavier (présentatrice + enseignante qui dicte), fiche qui arrive en zoom, ligne dictée en gros plan, image de fin. Le clavier est dessiné (`clavier.js`, sans marque) : la dictée est une fonction du téléphone, les mots s'écrivent vraiment dans l'application. `navigation-dictee.mp4` est l'enregistrement sans son ;
  - `navigation-reflexion.mp4` (≈ 17 s) : ouvrir la fiche de réflexion, la parcourir, voir la fiche à imprimer.

Pour refaire les captures : remplir une classe de démonstration en local, puis Playwright (téléphone 390 × 844, échelle 3, `locale: fr-FR` et `LANG=fr_FR.UTF-8` pour les dates au format 14/12/2026).

## Voix off et sons d'une vidéo de navigation

Pendant l'enregistrement, le script note le moment de chaque toucher et de chaque touche du clavier (`marques-classe.json`).
`montage.py` place la voix sur ces moments, ajoute un son à chaque toucher, une musique de marimba qui baisse quand la voix parle, puis :

    cd charte/captures
    python3 montage.py VOIX-CLASSE.mp3 classe   # → videos/navigation-classe-voix.mp4
    python3 montage.py VOIX-ASER.mp3 aser2      # → videos/navigation-aser-voix.mp4 (avec l'image de fin de ../video/ficheo-tiktok-voix.mp4)
    python3 montage.py VOIX-PLAN.mp3 plan2      # → videos/navigation-plan-voix.mp4 (avec l'image de fin)
    python3 montage.py VOIX-REFLEXION.mp3 reflex2  # → videos/navigation-reflexion-voix.mp4 (avec l'image de fin)
    python3 montage.py VOIX-PRESENTATRICE.mp3 dictee VOIX-ENSEIGNANTE.mp3  # → videos/dictee-vocale-voix.mp4

Le placement de chaque phrase est écrit dans `montage.py` (une liste par vidéo).

Toutes les vidéos avec voix finissent sur l'image `publicite/statut-whatsapp.jpg` (léger zoom avant), en fondu, pour laisser finir « Fichéo. Vos fiches PNAPAS, prêtes en quelques minutes. ».
Le fichier de voix lui-même n'est pas dans Git.

## Visuels publicitaires (`publicite/`)

- `enseignante-ficheo.jpg` : photo d'une enseignante, l'écran du téléphone remplacé par Fichéo (`incruste.py`).
- `affiche-ficheo.jpg` (2428 × 3296), `statut-whatsapp.jpg` (1080 × 1920, aussi image de fin des vidéos), `carre-facebook.jpg` (1080 × 1080).
  Fabriqués par `node publicite/fabriquer.js` à partir de `affiche.html`, `statut.html` et `carre.html`. Ni prix, ni adresse du site.

- `videos/navigation-dicteeliste.mp4` (muette, 33 s) : ajouter une classe et dicter la liste des élèves au micro du clavier (un nom par ligne, « fille » ou « garçon » à la fin). Repères : `marques-dicteeliste.json`. Version avec les deux voix, la musique, les sons et l'image de fin : `videos/dictee-liste-voix.mp4` (42 s, `python3 montage.py PRESENTATRICE.mp3 dicteeliste ENSEIGNANTE.mp3`).

- `videos/navigation-installer.mp4` (muette, 17 s ; la vidéo utile commence à la marque « debut », 1,8 s) : installer Fichéo sur l'écran d'accueil d'un téléphone Android — carte « Installer Fichéo », fenêtre d'installation, icône qui apparaît sur l'écran d'accueil, ouverture en plein écran. Le décor du téléphone (barre du navigateur, fenêtre, écran d'accueil) est dessiné par `telephone.js` : c'est une reconstitution générique, sans marque. Repères : `marques-installer.json`. Version avec voix, musique, sons et image de fin : `videos/installer-android-voix.mp4` (24 s, `python3 montage.py VOIX.mp3 installer`).
- `videos/navigation-installeriphone.mp4` (muette, 22 s ; début utile à la marque « debut ») : la même chose sur iPhone — carte « Installer Fichéo », guide des 3 gestes, Partager, « Sur l'écran d'accueil », « Ajouter », icône, ouverture en plein écran. Décor Safari et iPhone dessiné par `telephone.js` (générique, sans marque). Repères : `marques-installeriphone.json`. Version avec voix, musique, sons et image de fin : `videos/installer-iphone-voix.mp4` (30 s, `python3 montage.py VOIX.mp3 installeriphone`).
- `publicite/couverture-facebook.jpg` (1640 × 624) : photo de couverture de la Page Facebook ; tout le contenu tient dans la partie centrale que Facebook montre sur téléphone. `publicite/profil-facebook.png` (720 × 720) : photo de profil (logo sur fond bleu, prévu pour l'affichage en rond). Refaits avec `node publicite/fabriquer.js`.

## Tutoriel « fiche de résultats » (`videos/tutoriel-fiche-resultats.mp4`)

Vidéo verticale 1080 × 1920, 88 s, **sous-titres incrustés** (pas de voix : elle se comprend sans le son), musique marimba et un son à chaque toucher.
Parcours : ouvrir la classe → « Notes et moyennes » → évaluation 1 → date → saisie des notes des **45 élèves** (les premiers à vitesse réelle, puis en accéléré, ce que dit le sous-titre), un élève absent (« Abs ») → résultats (moyennes, rangs, taux de réussite) → fiche à imprimer, avec un zoom sur l'en-tête, le tableau et les statistiques → « Imprimer ou enregistrer en PDF ».
Carton de titre au début (« Votre fiche de résultats en 4 étapes »), image de fin `publicite/statut-whatsapp.jpg`. Données fictives (`tutoriel-classe.js`), ni prix ni adresse du site.

Pour la refaire, avec `wrangler dev` lancé sur le port 8787 (base locale, `DEV_LOGIN=1`) :

    LANG=fr_FR.UTF-8 node tutoriel-notes.js DOSSIER   # prépare le compte de démonstration et filme l'application
    node tutoriel-cartons.js DOSSIER                  # carton de titre et bandeaux de sous-titres
    python3 tutoriel.py DOSSIER                       # → videos/tutoriel-fiche-resultats.mp4

Les sous-titres sont écrits dans `tutoriel-notes.js` (appels `dit("…")`).

Version avec **voix off** : `videos/tutoriel-fiche-resultats-voix.mp4` (89 s), voix MiniMax « Female Anchor » du 15/12/2026 (texte : `VOIX-TUTORIEL.md`), qui finit sur le slogan « Moins de paperasse, plus de temps pour vos élèves. », comme l'image de fin (faite par `tutoriel-cartons.js` à partir de `publicite/statut.html`).

    python3 tutoriel.py DOSSIER VOIX.mp3              # → videos/tutoriel-fiche-resultats-voix.mp4

Le placement de chaque phrase (début et fin dans le fichier de voix, sous-titre sur lequel elle tombe) est dans `PLACEMENT`, dans `tutoriel.py`. Le fichier de voix n'est pas dans Git.
