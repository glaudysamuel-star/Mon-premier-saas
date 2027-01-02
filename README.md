# Fichéo

Vos fiches PNAPAS, prêtes en quelques minutes : plan de session hebdomadaire, test ASER, fiche de réflexion hebdomadaire, pour les enseignants du primaire en Côte d'Ivoire.

En ligne : https://ficheo.glaudysamuel.workers.dev

- Assistant d'aide « Poser une question » (#/aide) : IA côté serveur, 20 questions par jour, tous les comptes.

## Ce qu'il y a dans ce dépôt
| Dossier | Contenu |
|---|---|
| `public/` | Tout ce que voit le visiteur : site public (`index.html`, `tarifs.html`…), application (`app/`), logos |
| `site/` | **Source** des pages publiques : `site/pages/*.html` + le fabricant `site/build.py` |
| `src/worker.js` | Le serveur (API) : connexion, synchronisation, compte, routes de paiement et d'admin, tâche planifiée |
| `src/paiement.js`, `src/saspay.js` | Paiement SasPay : commandes, vérification, webhooks (voir `AGENTS.md`) |
| `src/admin.js` | Routes de l'administration : vue d'ensemble, utilisateurs, paiements (remboursement, CSV), offres, réglages, sauvegarde, journaux |
| `src/secrets.js` | Réglages de l'admin et chiffrement des secrets avec `MASTER_KEY` |
| `public/admin/` | Administration (`/admin/`), réservée aux comptes admin |
| `AGENTS.md`, `CLAUDE.md`, `.claude/skills/` | Règles pour les assistants de code, dont les règles officielles SasPay |
| `tests/` | Tests de bout en bout (`bash tests/lancer.sh`), bilan dans `TESTS.md` |
| `charte/` | Charte graphique, logos, maquettes |
| `wrangler.jsonc` | Réglages Cloudflare (nom, base de données, variables) |
| `*.md` | Documents du projet : RECHERCHE, CAHIER_DES_CHARGES, ARCHITECTURE, DECISIONS, TODO, TESTS, GUIDE_MISE_EN_LIGNE (hébergement, domaine, sauvegardes, liste de contrôle), GUIDE_ADMIN (utiliser l'admin au quotidien) |

## Modifier une page publique
1. Modifiez le fichier dans `site/pages/` (jamais directement `public/*.html`, qui est fabriqué).
2. Lancez `python3 site/build.py` : les pages, `sitemap.xml` et `robots.txt` sont refabriqués.
3. Envoyez sur GitHub (branche `main`) : Cloudflare met le site à jour tout seul en 1 à 2 minutes.

## Installer Fichéo sur un téléphone
Fichéo s'installe sans Play Store ni App Store, depuis le navigateur (application web installable : `public/app/manifest.webmanifest` + `public/app/sw.js`).
- Dans l'application : carte « Installer Fichéo » sur *Mes classes* (et bouton dans *Mon compte*). Sur Android, un toucher ouvre la fenêtre d'installation du téléphone ; sur iPhone, elle montre les 3 gestes (Partager → Sur l'écran d'accueil → Ajouter). « Plus tard » la cache 14 jours. Rien ne s'affiche si Fichéo est déjà installé.
- Page publique `/installer` (source `site/pages/installer.html`) : le guide en images pour Android et iPhone, à partager sur WhatsApp.
- Icônes PNG (Android 192/512, « maskable », iPhone 180) : refaites depuis le logo avec `node charte/icones/fabriquer-icones.js`.

## Parrainage
Chaque enseignant a un lien personnel (`…/?p=CODE`) dans *Mon compte → Inviter des collègues*. Le collègue invité a un essai plus long ; à son premier paiement confirmé par SasPay, le parrain reçoit des jours gratuits, automatiquement, s'il a lui-même déjà payé (une formule, ou la formule école de son directeur). Sinon la récompense est « en attente » et s'ajoute à son accès dès son premier paiement. Code serveur : `src/parrainage.js` (table `parrainages`) ; règles réglables dans l'admin, onglet **Parrainage** ; mode d'emploi dans `GUIDE_ADMIN.md`.

## Burkina Faso (notes et moyennes d'abord)
À l'inscription, l'enseignant choisit son pays. Burkina Faso : numéro +226 (8 chiffres), CEB au lieu de l'IEPP, profil enseignant seulement (`users.pays`, décidé par le serveur, fixé à la première inscription). Dans la classe : seulement « Notes et moyennes » (et l'invitation à envoyer ses modèles de fiches sur WhatsApp). L'enseignant écrit ses matières et la note maximale de chacune (`d.notes.perso.libres`), moyenne sur 10 ou 20 ; moyennes, rangs, bilan (moyenne simple par défaut), fiches et bulletins à l'en-tête « BURKINA FASO — La Patrie ou la Mort, nous Vaincrons ». Lien des publicités : `?pays=bf` présélectionne le pays. Admin : fiche du compte → « Changer de pays » (motif obligatoire, journal), par exemple pour un compte de démonstration.

## Sénégal : fiches de lecture CI-CP
Dans une classe d'un enseignant du Sénégal, la carte « Fiches de lecture CI-CP » ouvre `public/app/lecture-sn.js`. L'enseignant écrit un son : Fichéo prépare les 4 séances (phrase-clé et mot-clé, isolement du son, formation syllabique, association syllabique) et forme les syllabes. L'IA peut proposer des mots, des phrases et des dictées (`src/lecture-sn.js`). L'aperçu est gratuit. L'impression coûte 200 F la fiche (offre `lecture1`), à part de l'année scolaire, et le serveur en décide (voir DECISIONS.md, 01/01/2027).

La carte « Fiches de leçon » (Sénégal, CI au CM2, toutes disciplines) ouvre `public/app/lecon-sn.js` : en-tête du maître, compétence de base, palier, OA, objet, objectif, justification, prérequis, moyens, références et plan de la leçon, remplis par le maître. Impression : type `leconsn`, mêmes droits que les autres fiches.

## Publier sur Facebook (admin)
Onglet « Facebook » de l'admin : envoyer une vidéo verticale (Reel) sur la Page Facebook de Fichéo, tout de suite ou programmée (API Reels de Meta, `src/facebook.js`). Jeton de la Page chiffré, super-administrateur seulement. Mode d'emploi : GUIDE_ADMIN.md.

## Bénin (comme le Burkina Faso, depuis le 28/12/2026)
À l'inscription, troisième choix « Bénin » : numéro +229 à 10 chiffres commençant par 01 (un ancien numéro à 8 chiffres reçoit 01 devant), circonscription scolaire (CS, rangée dans `iepp`) au lieu de l'IEPP, département facultatif (rangé dans `drena`), pas de secteur, profil enseignant seulement. L'application est la même qu'au Burkina (notes, moyennes, rangs, bulletins) ; fiches et bulletins portent « RÉPUBLIQUE DU BÉNIN », « Fraternité – Justice – Travail », DÉPARTEMENT et CS. Lien direct : `/app/?pays=bj`. Test : `tests/50-benin.js`.

## Journal de classe
Au CP1 : « Journal de classe » dans la classe (`public/app/journal.js`). Une semaine = une double page A4 (à gauche le français oral : discriminations, expression orale, graphisme ; à droite prélecture, enrichissement du vocabulaire, mathématiques, EDHC / AEC, EPS), quatre jours (lundi, mardi, jeudi, vendredi), dates mises par Fichéo, titre de la leçon sous chaque rubrique (case vide = lignes à remplir à la main), « Visa du Directeur ». Page de garde : ministère, direction régionale, IEPP, année, école, directeur (saisi dans le journal), cours, maître. Impression de type `journal` (comme les autres fiches). Modèle reçu : journal du CP1 de l'IEPP 2 de Tiassalé ; autres niveaux à venir avec leur modèle.

## Réponse automatique sur WhatsApp
Quelqu'un écrit au numéro WhatsApp de Fichéo : le serveur répond aussitôt (accueil avec le lien d'essai, puis l'assistant IA répond aux questions ; « HUMAIN » passe la main à l'équipe, « STOP » arrête). Webhook `/api/whatsapp/webhook` (signature Meta vérifiée), `src/wa-bot.js`, réglages et contacts dans l'admin. Mise en service : `GUIDE_ADMIN.md`.

## Communauté WhatsApp
Sur l'accueil de tous les inscrits : « Chaîne WhatsApp Fichéo » (vert, ouverte à tous) et « Groupe VIP WhatsApp ». Le bouton VIP est vert et ouvre le groupe pendant l'abonnement (année scolaire en cours, ou espace directeur en cours) ; sinon il est orange avec un cadenas, « Réservé aux abonnés », et mène aux formules (pour donner envie de s'abonner). Liens réglés dans l'admin (onglet **Réglages**, clés `general.chaine` et `general.communaute`) ; le serveur (`GET /api/me/communaute`) ne donne le lien VIP que pendant l'abonnement, avec sa date de fin pour que le téléphone verrouille le bouton à l'expiration même sans réseau. En dessous, côte à côte : **Facebook** (bleu) et **TikTok** (noir), liens de la page Facebook et du compte TikTok de Fichéo réglés au même endroit (`general.facebook`, `general.tiktok`) ; le serveur n'accepte que des liens des domaines officiels, nettoyés (sans « ?… », un lien de vidéo TikTok mène au profil). La carte s'appelle « Rejoignez Fichéo ».

## Avis des utilisateurs
Après sa première impression réussie, l'utilisateur est invité à noter Fichéo (1 à 5 étoiles) et à écrire un avis ; « Plus tard » le repropose 7 jours après, « Ne plus me demander » jamais. Il peut aussi le faire dans *Mon compte → Mon avis sur Fichéo*. Les avis sont relus dans l'admin (onglet **Avis**) ; la section « Ils utilisent Fichéo » de la page d'accueil n'affiche que les avis publiés **dont l'auteur a accepté la publication**, et reste cachée s'il n'y en a aucun. Depuis le 16/12/2026, c'est une **bande qui défile** juste sous le haut de la page (avant « Les modules »), suivie du bouton « Rejoindre ces enseignants : essai gratuit 14 jours » ; toucher un avis arrête la bande et l'ouvre en entier ; sans animation (réglage du téléphone), la bande se fait glisser au doigt. Code serveur : `src/avis.js` (table `avis`) ; application : `public/app/avis.js`.

## Un compte par enseignant
Au plus **2 classes par année scolaire** et par compte ; les classes des années passées restent (historique) et ne comptent pas. Le nom de l'enseignant de la première classe est imprimé sur toutes les fiches du compte : modifiable tant qu'il n'y a qu'une classe et aucune impression, puis fixé par le serveur. L'admin peut accorder plus de classes et corriger le nom (fiche utilisateur, « Classes et nom sur les fiches »). Code : `src/worker.js` (`nomFichesDe`, `PUT /api/classes/:id`) et `src/synthese.js` (`classesDeLAnnee`).

## Notes et moyennes
Module de l'application : `public/app/notes.js` (écrans, barèmes, calculs, fiches, export Excel). Depuis *Ma classe → Notes et moyennes* : 4 évaluations (au CM2, les 3e et 4e sont les examens blancs), saisie matière par matière au téléphone, moyennes, rangs avec ex aequo, appréciations, bilan annuel (deux formules au choix), fiches A4 et export CSV pour Excel.
- **Les barèmes** sont tous dans `BAREMES` en haut de `notes.js` (repris du concurrent, à faire vérifier par un enseignant avant l'annonce publique ; CE1 et CE2 corrigés le 17/12/2026 : six matières, total 120, moyenne sur 10). Du CE1 au CM2, la carte **Barème des compositions** a deux onglets : **Barème officiel** (celui de `BAREMES`) et **Mon barème** (l'enseignant coche ses matières, choisit le maximum de chacune de 5 à 100 et la moyenne sur 10 ou sur 20 ; bouton « Remplir : 4 matières » : 40, 40, 40, 20 au CE, 50, 50, 50, 20 au CM ; valable pour les 4 compositions, le bilan, les fiches et les bulletins). Le diviseur suit. Au CP (depuis le 23/12/2026), **Mon barème** propose les matières du CP (graphisme, dictée, écriture, copie, expression écrite, AEC, EDHC, maths, lecture, poésie-chant), sans le bouton « Remplir » : par exemple chaque matière sur 15.
- Les notes sont dans le document de la classe (`data.notes`), donc enregistrées hors connexion et synchronisées comme le reste.
- **Fiches imprimées** sur les modèles papier fournis par des enseignants (IEPP Divo 3) : CP1 à CM1 en A4 vertical (« DRENA / IEPP / EPP », « Évaluation N° … du … », Rang en 1re colonne, élèves par ordre alphabétique, tableau STATISTIQUES, signatures) ; CM2 en A4 paysage sur le modèle officiel de la cellule des évaluations, avec ses couleurs (matricule, sexe M/F, noms des filles en gras, décision, rang, tableau inscrits / composés / admis / absents). La DRENA, l'inspection et le secteur pédagogique viennent de l'inscription ; le matricule ne se saisit qu'au CM2.
- Imprimer et exporter suivent les mêmes droits que les autres fiches (essai, année scolaire ou fiche débloquée avec le carnet) ; la saisie et les résultats à l'écran sont libres.

## Scolarité des élèves (RED / NON RED, Sco-Clas, Sco-Total)
Dans *Ma classe*, le bouton « ⋮ » d'un élève ouvre ses détails : statut **RED** (redoublant : il reprend la classe) ou **NON RED**, **Sco-Clas** (années dans cette classe : 2 s'il la reprend, 3 s'il la reprend une 2e fois) et **Sco-Total** (années d'école depuis le CP1, cette année comprise). Fichéo propose le Sco-Total sans autre redoublement (rang du niveau + Sco-Clas − 1 : CP2 = 2, reprise du CP2 = 3) ; l'enseignant l'augmente si l'élève a redoublé une classe précédente. Fonction `scolarite()` dans `public/app/app.js`. La liste des élèves affiche « RED » et le nombre de redoublants. Ces données serviront au tableau récapitulatif officiel (photo du modèle attendue).

## Tableau récapitulatif
Module de l'application : `public/app/recap.js`. Depuis *Ma classe → Tableau récapitulatif* : tableau de scolarité (garçons, puis filles : matricule, âge, scolarité en classe, scolarité totale, totaux par colonne), tableau alphabétique avec les dates de naissance, chants et récitations (texte libre), tableau des âges, tableau des effectifs (effectifs, RED, NON RED) et signatures. A4 vertical sur 2 pages (jusqu'à environ 75 élèves).
- **Âge** : compté le jour de l'inscription de l'élève dans la classe (champ « Date d'inscription » des détails de l'élève ; par défaut, le jour où il a été ajouté dans Fichéo).
- **Colonnes** (`RC_GRILLES`) : CP âges 4 à 10 puis « 10+ », Sco-Total 1 à 4 ; CE âges 6 à 13 puis « 13+ », Sco-Total 3 à 6 ; CM âges 8 à 14 puis « 14+ », Sco-Total 5 à 10 ; scolarité en classe 1, 2, 3.
- L'écran signale les élèves sans sexe, sans date de naissance, trop jeunes pour les colonnes ou avec un Sco-Total hors colonnes. Le matricule est facultatif à tous les niveaux (obligatoire seulement sur la fiche CM2). Impression : type `recap`, mêmes droits que les autres fiches.

## Présences (registre d'appel)
Dans *Ma classe → Présences* : l'enseignant fait l'appel chaque jour, par demi-journée (tous présents au départ ; il touche « Matin » ou « Après-midi » pour un absent). Fichéo compte les absences, les présences possibles et les pourcentages (classe, filles, garçons), et imprime la **fiche du mois** sur le modèle du registre de contrôle par demi-journée (source : DPFC ; modèle fourni par le propriétaire) : A4 paysage, « – » absence du matin, « | » de l'après-midi, « + » de la journée, motif des absences, totaux, et le bilan (élèves inscrits, présences possibles, absences, pourcentages). Jours de classe habituels réglables (lundi, mardi, jeudi et vendredi en journée entière par défaut : pas de classe le mercredi en Côte d'Ivoire, colonnes des mercredis grisées) et exceptions jour par jour (férié, congé, matin seulement). Code : `public/app/presences.js` ; données dans le document de la classe (`d.presences`) ; impression de type `presences`.

## Exports Excel
Fichiers CSV lus par Excel ou Google Sheets en français (« ; », UTF-8 avec BOM ; une cellule qui commence par `=`, `+`, `-` ou `@` est préfixée d'une apostrophe pour ne jamais devenir une formule). Fonction commune : `telechargerCsv` dans `public/app/app.js`.
- **Liste de la classe** (*Ma classe → Exporter la liste (Excel)*) : n°, nom, sexe, date de naissance, âge, matricule, statut RED / NON RED, Sco-Clas, Sco-Total. **Gratuite** : ce sont les données de l'enseignant.
- **Tableau récapitulatif** (*Tableau récapitulatif → Exporter (Excel)*) : en-tête, garçons, filles, tableau alphabétique, âges, effectifs, chants et récitations. Payant comme son impression (essai, année scolaire, ou fiche « recap » débloquée avec le carnet) ; compté `recap-export`.
- **Notes** : évaluations et bilan annuel (déjà existant, compté `notes-export`).

## Bulletins de notes
Dans *Notes et moyennes → Bulletins de notes* : un bulletin par élève (A4 portrait, une page par élève) pour chaque évaluation — notes par matière avec le maximum et une appréciation, total, moyenne, rang, moyenne de la classe, plus forte et plus faible moyenne — et un **bulletin de fin d'année** : moyennes et rangs des 4 évaluations, moyenne annuelle (même formule que le bilan annuel), rang, et **décision du maître** cochée (admis en classe supérieure, redouble, exclu, abandon : celle de *Fin d'année*), du CP1 au CM1 : pas de bulletin de fin d'année au CM2, dont le passage dépend du CEPE. Observation du maître proposée selon la moyenne, modifiable élève par élève (`d.notes.obs`). On imprime toute la classe d'un coup ou un seul élève. Les mentions importantes sont en couleur : titre, total, moyenne (vert si admis, rouge sinon), rang, appréciation (vert, orange ou rouge) et décision cochée. Code : `public/app/bulletins.js` ; impression de type `bulletin` (une fiche par évaluation pour toute la classe), mêmes droits que les autres fiches.

## Liste de classe
Dans *Ma classe → Imprimer la liste de classe* : liste A4 portrait (en-tête du ministère, DRENA, IEPP, école ; classe, enseignant ; N°, matricule, nom et prénoms, sexe, date de naissance, observations ; effectif, garçons, filles ; « Fait à … le … »). Case « Ranger par ordre alphabétique ». Impression de type `liste`, mêmes droits que les autres fiches.

## Certificat de scolarité
Dans *Ma classe → détails d'un élève (⋯) → Certificat de scolarité* : l'enseignant imprime le certificat sur le modèle du primaire (en-tête du ministère, DRENA, IEPP et école de l'enseignant ; identité de l'élève ; tableau « Sa scolarité s'établit comme suit » ; appréciation générale, travail, conduite, motif du départ ; cadre du directeur : nom, cachet, signature). A4 portrait. La ligne de l'année en cours se remplit seule (classe, moyenne annuelle, classement, décision de fin d'année) quand le bilan annuel est calculé (CP1 à CM1) ; le tableau ne contient que l'année en cours. Compléments facultatifs rangés dans l'élève (`e.cert` : lieu de naissance, acte de naissance, appréciation, travail, conduite, motif) et nom du directeur dans la classe (`d.directeurNom`). Code : `public/app/certificat.js` ; impression de type `certificat`, mêmes droits que les autres fiches.

## Effectifs prévisionnels de fin de trimestre (directeur)
Dans *Mon école → Tableau de bord → Effectifs → Fiche « Effectifs prévisionnels de fin de trimestre »* : fiche A4 paysage sur le modèle du primaire public (secteur pédagogique, école, année ; colonnes CP1 à CM2 et TOTAL ; lignes « Effectif total actualisé » et « Effectif total actualisé majoré de 10 % » ; « Fait à …, le … », « Le Directeur »). Remplie avec les effectifs des classes partagées avec l'école. Majoré de 10 % : arrondi à l'élève supérieur, niveau par niveau ; le total majoré est la somme des niveaux. Une classe sans niveau n'est pas comptée (avertissement à l'écran). Code : `public/app/ecole.js` (`ficheEffectifs`) ; impression de type `ecole`, mêmes droits que les autres fiches de l'école.

## Répartition mensuelle
Dans *Ma classe → Répartition mensuelle* : les leçons du mois, semaine par semaine, pour chaque discipline (poésie, lecture, expression orale, expression écrite, exploitation de texte 1 et 2, sciences, histoire-géographie, EDHC, AEC, mathématiques, EPS ; au CP : lecture-écriture, expression orale et écrite, poésie, EDHC, AEC, mathématiques, EPS). Les textes viennent des **progressions officielles DPFC** (programmes éducatifs et guides d'exécution, CP1 à CM2) transcrites dans `public/app/progressions.js`. Chaque mois regroupe les semaines du guide (septembre S1–S2 … juin S31–S32) ; l'enseignant peut décaler les semaines d'un mois et corriger chaque case. Fiche du mois sur une page A4 portrait entière : le tableau s'étire sur toute la hauteur (disciplines × semaines, « Du … au … » à remplir, signatures du maître et du directeur). Code : `public/app/repartition.js` ; données dans le document de la classe (`d.repartition`, seules les cases modifiées) ; impression de type `repartition`.

## Fiches de leçon (APC, CM1 et CM2)
Deux cartes distinctes dans *Ma classe* : **Fiches de leçon APC** (du CP1 au CM2, toutes les disciplines, `#/classe/:id/lecons`) et **Fiches pratiques PNAPAS** (du CP1 au CE2, français et mathématiques seulement, `#/classe/:id/pnapas`). Au CP et au CE, l'enseignant choisit le modèle pour le français et les maths ; chaque fiche garde son modèle (`modele: "apc" | "pnapas"`), et l'aide par l'IA suit ce modèle (vérifié par le serveur). La fiche pratique PNAPAS imprimée a son en-tête (Thème, Classe, Séquence, Semaine, Séance, Durée, Support, Date, Matériel, Fiche N°, Documents), puis Contenus et Déroulement (apprenant.e.s). La fiche de préparation d'une séance (A4 portrait) suit le modèle APC des enseignants : en-tête (leçon, séance, matériel, documentation, date, niveau, semaine, durée), tableau des habiletés et des contenus, situation d'apprentissage, déroulement (phases et étapes, activités de l'enseignant, stratégie pédagogique, activités des élèves).
- **Cases remplies par Fichéo, sans rien inventer** : le niveau (celui de la classe), la date (le jour de création, modifiable), la semaine (déduite de la date avec les semaines du mois de la Répartition mensuelle), la leçon (celle de la Répartition mensuelle pour la discipline et la semaine : progression officielle, ou case corrigée par l'enseignant), la documentation et la durée (celles de la dernière fiche de la même discipline ; « Guide pédagogique » la première fois). Tant que l'enseignant n'y touche pas, la semaine et la leçon suivent la date et la discipline ; une leçon écrite à la main est gardée (bouton « Reprendre celle du guide »).
- **Formules (01/01/2027)** : le carnet de 10 fiches, « Fiches de leçon + IA » (au mois) et la fiche de leçon à l'unité ne sont plus vendus ; ce qui a été acheté reste valable. L'**année scolaire** comprend l'impression de ses propres fiches de leçon. Les **fiches toutes prêtes** s'ajoutent avec la formule **« Fiches toutes prêtes – trimestre »** (2 500 F, jusqu'à la fin du trimestre scolaire : `FINS_TRIMESTRE` dans `src/carnet.js` : 28/02/2027 et 31/05/2027), réservée aux abonnés à l'année. Les **premiers abonnés** (année payée avant le 7 janvier 2027) gardent les fiches toutes prêtes et l'aide par l'IA jusqu'au 31 août 2027. Pendant l'essai : une fiche de leçon et une fiche toute prête par matière (bouton « Imprimer » sur chaque fiche toute prête, ou « Ajouter à mes fiches » pour la changer). Règles dans `src/lecons.js` et `src/banque.js` ; voir DECISIONS.
- **Aide par l'IA (abonnés)** : bouton « Remplir avec l'aide de l'IA » sous l'en-tête. D'après la leçon, la séance, le matériel et la durée, l'IA propose les habiletés et contenus, la situation d'apprentissage et le déroulement ; l'enseignant relit et corrige avant d'imprimer (message affiché). Une confirmation est demandée si la fiche est déjà commencée. Réservé aux abonnés (année scolaire) jusqu'au 6 janvier 2027, puis à la formule « Fiches de leçon + IA » et aux premiers abonnés ; 5 propositions par jour et par enseignant (les échecs ne comptent pas), connexion internet nécessaire. Hors service, la carte n'apparaît pas ; pour un non-abonné, elle mène aux formules.
- **Fiches toutes prêtes (banque, CM1, décembre à février)** : carte en haut de *Fiches de leçon APC* (`#/classe/:id/banque`). Une fiche par séance, produite une fois par l'IA et publiée par le propriétaire (Admin → Banque de fiches). Le maître qui a droit à l'aide par l'IA ajoute une fiche à sa classe (elle devient la sienne) ou imprime tout un mois, ou une discipline du mois, avec son en-tête ; [ÉCOLE] et [LOCALITÉ] deviennent son école et son secteur. Serveur : `src/banque.js` (tables `banque_fiches`, `banque_seances`) ; écrans : `public/app/banque.js`, `public/admin/banque.js`.
  - Serveur : `src/ia.js` (kit officiel `@anthropic-ai/sdk`, modèle Claude Haiku 5.5, réponse JSON imposée puis vérifiée et raccourcie aux limites de la fiche) ; routes `GET`/`POST /api/ia/lecon` dans `src/worker.js` (en service, abonné, CM1-CM2, quota du jour, limite de 10 essais par heure ; refus et pannes : message clair, jamais de détail technique) ; table `ia_generations` (une ligne par proposition réussie : jour, discipline, jetons, pour le quota et le coût ; supprimée avec le compte).
  - Admin : **Réglages → Aide par l'IA** (super-admin) : clé Anthropic chiffrée (`ia.anthropic.cle`, jamais réaffichée, seulement « sk-ant-••••1234 »), interrupteur `ia.actif`, utilisation et coût approximatif des 30 derniers jours.
- Code : `public/app/lecons.js` ; données dans le document de la classe (`d.lecons`, 120 fiches au plus par classe) ; impression de type `lecon`.

## Photo de la liste d'élèves et « Prochaine étape »
- Dans une classe, « Photo ou liste à coller » puis « Photographier la liste » : la photo (cahier d'appel, liste imprimée ou écrite à la main) est réduite dans le téléphone, envoyée au serveur, lue par Claude Haiku 5.5 (`POST /api/ia/liste`, `src/ia.js`), puis oubliée. Les noms arrivent dans la zone de texte : l'enseignant vérifie, puis touche « Ajouter ».
- Tous les comptes (essai compris), 5 photos par jour, quota séparé des fiches de leçon. Seulement si l'aide par l'IA est en service dans l'admin.
- Accueil : carte « Prochaine étape » (2 sur 3 : ajoutez vos élèves, avec la photo ; 3 sur 3 : imprimez votre première fiche, ou saisissez vos notes au Burkina). Elle disparaît après la première impression (`aImprime` dans `/api/me`).

## Photos des élèves (bulletins)
- *Bulletins de notes → Photos des élèves* : une case par élève ; l'enseignant la touche, photographie l'élève avec son téléphone. La photo est recadrée en portrait et réduite dans le téléphone (240 × 320 px, JPEG, 10 à 20 Ko), puis gardée par le serveur (`src/photos.js`, table `photos_eleves`), à part des données de la classe pour que la synchronisation reste légère.
- Sur chaque bulletin (évaluations et fin d'année), la photo s'imprime à droite de l'identité de l'élève. Si la classe n'a aucune photo, rien ne change ; sinon un élève sans photo a un cadre « Photo » vide.
- Seul le compte de l'enseignant y accède. Effacée avec « Retirer », avec la classe, avec le compte, et par un ménage horaire quand l'élève est retiré de la classe. Comprise dans « Télécharger mes données ».

## Groupes d'EPS
Module de l'application : `public/app/eps.js`. Depuis *Ma classe → Groupes d’EPS* : l'enseignant choisit le nombre de groupes (2 à 8), Fichéo mélange les élèves et met autant de filles et de garçons dans chaque groupe (à un près). L'enseignant change un élève de groupe avec la liste à côté de son nom, renomme les groupes (« Les Lions »…), place les nouveaux élèves sans défaire les groupes, et imprime la **fiche des groupes** (A4, en-tête DRENA / IEPP / EPP, un tableau par groupe avec effectif, garçons et filles).
- Les groupes sont dans le document de la classe (`data.eps`), donc enregistrés hors connexion et synchronisés comme le reste.
- L'impression suit les mêmes droits que les autres fiches (type `eps`).

## Profils et écoles (version 3)
- À l'inscription, chacun choisit son profil : enseignant tenant de classe, directeur d'école, conseiller pédagogique ou inspection (IEPP). Le profil se change dans *Mon compte*.
- Le directeur crée son école dans *Mon école* et envoie le lien de l'école sur WhatsApp (`…/app/?ecole=EC-XXXXXX`). L'enseignant touche le lien, se connecte, et la page « Rejoindre une école » s'ouvre avec le bouton de demande (il peut aussi taper le code dans *Mon compte → Mon école*). Le directeur accepte ensuite sa demande. L'école est vérifiée quand 2 enseignants l'ont rejointe.
- **Tableau de bord** (école vérifiée) : effectifs, moyennes, admis et ASER par classe, par niveau et pour l'école, et la fiche imprimable « Résultats de l'école ». Seulement des chiffres, jamais les noms ni les notes des élèves ; chaque enseignant choisit les classes qu'il partage.
- **Bilan de fin d'année** : l'enseignant indique pour chaque élève admis, redouble, abandon ou exclu (*Notes et moyennes → Fin d'année* ; du CP1 au CM1, la moyenne annuelle le propose). Le directeur voit les totaux et imprime la fiche « Bilan de fin d'année » sur le modèle de l'IEPP (A4 paysage).
- **Conseiller pédagogique** (tableau de bord gratuit ; impression : voir *Espace Inspection* ci-dessous) : il crée son secteur dans *Mon secteur* et partage son code (`SC-XXXXXX`). Le directeur le tape dans *Mon école → Secteur pédagogique* ; le conseiller accepte. Quand 2 écoles vérifiées ont rejoint le secteur, le conseiller voit le tableau de bord de chaque école vérifiée (mêmes chiffres que le directeur, jamais de nom d'élève) et imprime les fiches de l'école. Dans *Mon secteur → Bulletins de visite et d'inspection*, il remplit sur le téléphone le **bulletin d'inspection pédagogique** (noté sur 100, totaux calculés), le **bulletin « développement de compétences »** (TS à NA, recto-verso avec bilan) ou le **bulletin de visite de classe** (TB à Insf.), et l'imprime en A4 sur le modèle de l'inspection ; lui seul voit ses bulletins (`src/visites.js`, `public/app/visites.js`, modèles dans `MODELES_CONSEILLER.md`).
- **Formule école** (Mon école → Formule école) : le directeur coche ses enseignants (et lui-même s'il a une classe) et paie en une fois, 2 000 F par classe à partir de 3 classes. Chacun reçoit l'année scolaire ; l'espace directeur (impression des fiches de l'école) est inclus. **Espace directeur** seul : 5 000 F jusqu'au 31 août. Les fiches de l'école s'impriment pendant l'essai ou avec l'espace directeur.
- Code serveur : `src/ecoles.js` (tables `ecoles` et `membres`) et `src/synthese.js` (calculs du tableau, recopiés de `notes.js` et `aser.js` : un barème modifié doit l'être aux deux endroits) ; écrans : `public/app/ecole.js` ; admin : onglet **Écoles**.

## Espace Inspection (IEPP)
- Profil **Inspection (IEPP)**. L'inspecteur crée son inspection dans *Mon inspection* (nom, DRENA) et partage son code (`IP-XXXXXX`). Son équipe (CPI, services, intendance, conseillers extrascolaires, tous avec le profil Inspection) tape le code et choisit sa fonction ; l'inspecteur accepte. Les conseillers pédagogiques tapent le même code dans *Mon secteur → Inspection* ; l'inspecteur accepte le secteur.
- **Tableau de la circonscription** : par secteur reconnu, les écoles vérifiées, leurs classes, élèves (garçons, filles), effectifs par niveau et classes couvertes par une formule ; on descend jusqu'au tableau d'une école et à ses fiches. Seulement des chiffres, jamais de nom d'élève.
- **Formule IEPP** (une seule personne paie : l'inspecteur) : 15 000 F le mois ou 150 000 F l'année (12 mois, pas d'arrêt au 31 août). Elle ouvre les chiffres et l'impression à toute l'équipe et aux conseillers des secteurs rattachés. Prix réduit d'un tiers quand 30 % des classes de la circonscription ont une formule, de deux tiers à 60 %. Gratuite pendant l'essai de 14 jours de l'inspecteur.
- **Espace conseiller** (impression des bulletins de visite et des fiches des écoles du secteur) : 1 000 F le mois ou 10 000 F l'année, ou inclus si son secteur est dans une IEPP qui a la formule, ou pendant son essai. Les **bulletins de visite** s'impriment avec ce droit même sans secteur ; les **fiches des écoles** demandent en plus un secteur reconnu (2 écoles vérifiées). La page *Impression* (aussi sur l'accueil du conseiller) montre ce qui est ouvert et ce qui ne l'est pas encore (« 1 sur 2 »), et prévient avant de payer. **Cadeau de Noël** : impression gratuite pour tous les conseillers jusqu'au 6 janvier 2027 inclus (même date de fin que la promotion, `src/promo.js`) ; le prix normal revient seul le 7 janvier. Les conseillers inscrits avant le 17/12/2026 impriment gratuitement jusqu'au 31/08/2027.
- Prix réglés dans l'admin (*Offres*, types « Espace conseiller » et « Formule IEPP »). Code : `src/iepp.js` (tables `iepps`, `iepp_membres`, `iepp_secteurs`), écrans `public/app/iepp.js`.

## Service examens et concours (IEPP)
- **Type d'école** : à l'inscription, l'enseignant et le directeur indiquent si leur école est **primaire publique ou privée** (refus clair sinon). Les comptes plus anciens voient un rappel sur l'accueil et dans *Mon compte*. Le type d'une école est celui de son directeur.
- **CM1 et CM2** : pas de fiches PNAPAS (plans de session, test ASER, fiches de réflexion) : leurs cartes sont masquées dans *Ma classe*, une phrase l'explique, et un lien direct affiche un message qui renvoie vers les fiches de leçon APC. Ces classes gardent les notes, les présences, la répartition mensuelle, les fiches de leçon APC, etc. Changer le niveau change les cartes aussitôt.
- **Préscolaire** : dans *Ma classe → Niveau*, « Petite section », « Moyenne section », « Grande section ». Une classe du préscolaire n'a que l'appel, la liste de classe et les effectifs (pas de notes, d'ASER ni de fiches PNAPAS) ; ses effectifs comptent dans le tableau de l'école et de l'inspection.
  - **Fiches de préparation au modèle officiel (30/12/2026)** : programme éducatif et guides d'exécution de la petite, moyenne et grande section (Côte d'Ivoire). L'enseignant choisit la discipline (AEC, AEM, EDHC, EPS, Français, Mathématiques) et la leçon : Fichéo écrit le thème, la leçon, le tableau des habiletés et des contenus et l'exemple de situation du programme ; séance, matériel, documentation, durée (celle des exemples du guide), semaine et date ; déroulement en 4 colonnes (étapes, activités de l'enseignant, stratégies pédagogiques, activités des élèves). Tout reste modifiable ; fiche A4, impression `prepa`. Données : `public/app/presco-prog.js` (204 leçons, chargé seulement à l'ouverture d'une fiche). Les fiches créées avant gardent leur ancien modèle.
  - **Évaluation et livrets selon le programme officiel (30/12/2026)** : par trimestre et par compétence du programme éducatif (22 en petite section, 24 en moyenne et grande section), groupées par discipline (AEC, AEM, EDHC, EPS, Français, Mathématiques) ; chaque enfant Acquis / En cours / Non acquis (le programme ne fixe pas d'échelle : choix Fichéo). Livret A4 d'une page par enfant (disciplines, compétences, appréciation, signatures enseignant / directeur / parents), impression `livret`. Tableau de bord du directeur par compétence. Les évaluations faites avant par domaine restent enregistrées et s'impriment sur le livret d'un enfant qui n'a que celles-là. Code : `public/app/presco.js` (`PR_COMP`), données `d.presco`.
- **Espace « Examens et concours »** (*Mon inspection*) : pour les membres de l'équipe acceptés avec la fonction « Service : examens et concours » (**2 personnes au plus**, l'inspecteur ne peut pas en accepter une 3e) et pour l'inspecteur. Ouvert avec la formule IEPP ou pendant l'essai de l'inspecteur (rien de plus à payer).
  - **Liste du personnel (28/12/2026)** : dans *Mon école*, le directeur tape lui-même ses enseignants (nom, classe tenue, WhatsApp), voit qui a rejoint l'école, qui est inscrit et qui n'est pas encore sur Fichéo, invite chacun sur WhatsApp et imprime la liste. Un enseignant inscrit avec un numéro de la liste rejoint l'école d'un geste, sans accord du directeur.
  - **Direction du préscolaire (28/12/2026)** : le préscolaire a sa direction à part. À la création de *Mon école*, le directeur choisit « Primaire » ou « Préscolaire ». Le tableau de bord montre, par trimestre et par domaine, le nombre d'enfants acquis / en cours / non acquis, pour l'école et pour chaque classe (aucun nom d'enfant).
  - **Effectifs par classe et par école** : primaire public, primaire privé, préscolaire (public et privé) et récapitulatif, en garçons, filles, total ; fiche A4 paysage sur le modèle de l'inspection (« SITUATION N° … », numéro tapé avant d'imprimer).
  - **Résultats des évaluations** (1 à 4) : présents, admis et taux par niveau et par école ; fiche par école.
  - **CEPE** : par école, inscrits (élèves de CM2), présents (sans les abandons), admis (« admis » dans la décision de fin d'année du maître de CM2) et taux ; fiche par école.
  - **Écoles saisies à la main** : pour une école qui n'utilise pas encore Fichéo, le service tape ses effectifs (et, s'il le veut, son CEPE) ; elles sont marquées « saisie » et l'auteur est gardé. À retirer quand l'école rejoint Fichéo.
  - Les chiffres viennent des écoles vérifiées des secteurs reconnus et rattachés à l'inspection, au fur et à mesure que directeurs et enseignants les remplissent. Jamais un nom ni une note d'élève.
- Code : `src/examens.js` (table `examens_ecoles`, routes `/api/iepp/examens…`), écrans et fiches `public/app/examens.js`, test `tests/30-examens.js`.

## Formules : année scolaire et carnet de fiches
- **Essai** de 14 jours après l'inscription (18 pour un collègue invité). Saisir, calculer et voir les aperçus restent toujours gratuits.
- **Année scolaire** (2 500 F) : impression et export illimités jusqu'au 31 août qui suit (achat du 1er juin au 31 août : 31 août de l'année suivante). **Carnet de 10 fiches** (plus vendu depuis le 01/01/2027 ; les fiches achetées restent utilisables) : chaque fiche se débloque au moment d'imprimer, puis se réimprime gratuitement pendant 7 jours, même sans connexion.
- Tout est décidé par le serveur : `src/carnet.js` (date de fin, fiches restantes, retrait d'une fiche en une seule transaction), `src/paiement.js` (droits accordés après `verify` SUCCESS), route `POST /api/fiches/debloquer`. L'admin peut ajouter des fiches (motif obligatoire) ; un carnet remboursé perd ses fiches non utilisées.

## Police des fiches imprimées
**Plans de session** (`public/app/plans.js`) : au choix, le plan hebdomadaire (lundi à vendredi, 2 séances par jour, A4 portrait) ou le plan **par groupes de niveau** en Lecture ou en Mathématiques (lundi, mardi, jeudi, vendredi ; chaque jour « Les 2 groupes de niveaux » 15 min puis chaque groupe 30 min ; objectifs du mois et de la semaine par groupe ; fiche A4 paysage sur 2 pages, IEP, école et année repris de la classe). Plusieurs plans peuvent couvrir la même semaine.

Les fiches (ASER, plan de session, réflexion) utilisent des polices fournies par Fichéo, dans `public/app/polices/` : « Fiche Sans » (Arimo, mêmes dimensions qu'Arial) et « Fiche Serif » (Tinos, mêmes dimensions que Times New Roman), licence Apache 2.0. Ainsi le PDF garde l'aspect des fiches officielles, même sur un téléphone réglé avec une police fantaisie. Le bouton Imprimer attend leur chargement ; elles restent disponibles hors connexion.
Les fiches de notes suivent les modèles papier des IEPP et ajoutent « Fiche Calibri » (Carlito, mêmes dimensions que Calibri) et « Fiche Etroite » (Saira Condensed, proche d'Agency FB des titres de colonnes), licence SIL OFL 1.1 (texte dans `LICENCE.txt`).

## Lancer sur son ordinateur (développeurs)
```
npx wrangler@4 dev
```
Pour tester sans Google, créez un fichier `.dev.vars` (jamais envoyé sur GitHub, jamais en production) contenant :
```
DEV_LOGIN=1
MASTER_KEY=<43 caractères, fabriquée par la page « Première installation » de /admin/>
SUPERADMIN_EMAIL=test@exemple.ci
```
`SASPAY_TEST_BASE` (facultatif, seulement avec `DEV_LOGIN=1`) fait viser au mode test une imitation locale de SasPay. Ajoutez `--test-scheduled` à `wrangler dev` pour déclencher la tâche planifiée avec `/cdn-cgi/handler/scheduled`.

## Mettre en ligne
Guide complet (domaine, HTTPS, sauvegardes, liste de contrôle du lancement) : `GUIDE_MISE_EN_LIGNE.md`.
Chaque envoi sur la branche `main` de GitHub est déployé automatiquement par Cloudflare (Workers Builds, commande de déploiement `npx wrangler deploy`, commande de construction vide).

## Réglages dans Cloudflare
Dans Cloudflare → Workers & Pages → ficheo → Settings → Variables and Secrets :
| Nom | Type | Rôle |
|---|---|---|
| `GOOGLE_CLIENT_ID` | dans `wrangler.jsonc` | Connexion Google |
| `CONTACT_EMAIL` | Text | Facultatif : email de contact (se règle maintenant dans /admin/ → Réglages, qui a la priorité) |
| `MASTER_KEY` | **Secret** | Chiffre les clés SasPay enregistrées dans l'admin. Fabriquée par /admin/ (page « Première installation ») |
| `SUPERADMIN_EMAIL` | Text | Votre adresse Gmail : ce compte devient super-administrateur |
| `APP_URL` | Text | `https://ficheo.glaudysamuel.workers.dev` (adresses de retour et de webhook) |

Les clés SasPay **ne vont pas** dans Cloudflare : elles se collent dans `/admin/` → Paiement, où elles sont chiffrées.
Une tâche planifiée (toutes les 10 minutes, dans `wrangler.jsonc`) vérifie les paiements restés en attente.

## Habillage de Noël
Du 15 décembre au 6 janvier, le site et l'application portent un bonnet de Noël sur le logo (et, sur le site, une guirlande et un bandeau « Joyeuses fêtes »). Tout est automatique, selon la date ; code dans `public/site.js`, `public/app/app.js` (classe `noel`) et les feuilles de style. Aperçu à tout moment : ajouter `?noel=1` à l'adresse.

## Promotion de Noël
Du 15 décembre 2026 au 6 janvier 2027 inclus, l'année scolaire coûte 2 000 F au lieu de 2 500 F, et la formule école 1 500 F par classe au lieu de 2 000 F (elle reste moins chère qu'une année seule). C'est le serveur qui décide du prix payé (`src/promo.js`, utilisé par `src/paiement.js`) ; `/api/config` et `/api/paiement/offres` annoncent la promotion, le site (accueil, tarifs, FAQ, bandeau de Noël) et l'application affichent le prix barré. Le 7 janvier à 0 h (heure d'Abidjan), le prix de l'admin (onglet Offres) revient tout seul. Pour une prochaine promotion, changer `PROMO` dans `src/promo.js`.

## Espace Parents
Profil « Parent d’élève » : le parent tape le code de son enfant (préparé par l’enseignant dans la classe, page « Parents d’élèves »), l’enseignant accepte, puis le parent voit les absences et les notes publiées de son enfant seulement. Essai gratuit, puis formule « Suivi parent » payée par le parent. **Depuis le 28/12/2026**, un enseignant, directeur, conseiller ou inspecteur abonné suit aussi ses propres enfants (menu du compte → « Mes enfants ») : c'est **compris dans son abonnement** ; seuls les parents qui ne sont pas des professionnels inscrits sur Fichéo paient « Suivi parent ». Serveur : `src/parents.js` ; écrans : `public/app/parents.js` ; test : `tests/43-parents.js`.

## Anciens navigateurs
Avant chaque mise en ligne (et avant `wrangler dev`), `outils/compat.mjs` copie `public/` dans `.compat/public/` et réécrit le JavaScript pour les anciens navigateurs (Chrome 61 et plus) : c'est ce dossier qui est servi. On écrit toujours le code dans `public/`. Il faut `npm install` (esbuild).

## Gabon
Depuis le 29/12/2026, comme au Bénin : « Gabon » à l'inscription (lien `…/app/?pays=ga`), numéro WhatsApp à 9 chiffres (062, 065, 066, 074, 077 ; rangé en +241 et 8 chiffres), circonscription et province, enseignant seulement ; notes, moyennes, rangs et bulletins avec l'en-tête « République gabonaise – Union, Travail, Justice ». Test : `tests/55-gabon.js`.

## Comptes démo et statistiques par pays
Depuis le 30/12/2026 : admin → Comptes démo (super-administrateur) ouvre, par un lien à usage unique de 10 minutes, un compte de démonstration pour chacun des 8 pays autres que la Côte d'Ivoire (`src/demos.js`). Ces comptes n'ont pas de numéro WhatsApp et ne comptent pas dans les statistiques. Admin → Statistiques : carte « Par pays » pour les 9 pays.

## Ambassadeurs
Depuis le 29/12/2026 : le super-administrateur nomme un ambassadeur (admin → Ambassadeurs). L'ambassadeur reçoit 20 % des abonnements payés par ses filleuls pendant 24 mois ; Fichéo calcule sa part, le propriétaire envoie l'argent et note le versement. Page de l'ambassadeur : `#/ambassadeur`. Code : `src/ambassadeurs.js`, `public/app/ambassadeur.js`, `public/admin/ambassadeurs.js`. Test : `tests/56-ambassadeurs.js`.

## Mali, Sénégal, Cameroun, Togo, Niger
Depuis le 29/12/2026, comme au Bénin et au Gabon : chaque pays a son bouton (avec son drapeau) à l'inscription, son lien (`?pays=ml`, `sn`, `cm`, `tg`, `ne`), ses numéros WhatsApp et l'en-tête de sa République sur les fiches. Test : `tests/57-pays.js`.

- Préscolaire : la fiche de préparation a aussi le bouton « Remplir avec l'aide de l'IA » (abonnés, mêmes 5 propositions par jour).
- Essai gratuit : 3 propositions de l'aide par l'IA pour tout l'essai, puis « Abonnez-vous pour continuer ».
- Aide par l'IA aussi sur le plan de session (hebdomadaire et par groupes de niveau) et sur la fiche de réflexion (mise au propre des notes du maître et suggestions).
