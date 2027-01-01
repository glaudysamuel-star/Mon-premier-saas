# TESTS — Fichéo (phase 6)

Dernier passage complet : **15/12/2026**. Résultat : **927 vérifications réussies, 0 échec** (tableau récapitulatif, 23 vérifications dans `21-recap.js` ; scolarité des élèves, 9 vérifications dans `20-scolarite.js` ; groupes d’EPS, 23 vérifications dans `19-eps.js` ; bulletins du conseiller : visite, inspection et développement de compétences, 56 vérifications dans `18-visites.js` ; un compte par enseignant : 2 classes par année scolaire et nom fixé sur les fiches, 31 vérifications dans `17-classes.js` ; avis des utilisateurs, 50 dans `16-avis.js` ; polices de la marque, 9 dans `15-polices.js` ; conseiller pédagogique, 57 dans `13-conseiller.js` ; lien d’invitation WhatsApp, 27 dans `14-invitation.js`).

## Comment relancer les tests
1. Avoir le fichier `.dev.vars` décrit dans le README (connexion de test `DEV_LOGIN=1`, `MASTER_KEY` de test, `SUPERADMIN_EMAIL=test@exemple.ci`, `SASPAY_TEST_BASE=http://127.0.0.1:8790/api/v1`).
2. Lancer `bash tests/lancer.sh` (tout), ou `bash tests/lancer.sh 02 03` (seulement certains fichiers).
3. Le script démarre le serveur local et l'imitation de SasPay. Il lance les tests, puis arrête ce qu'il a démarré et affiche un bilan.

Les tests tournent **en local**, sur une base de données locale, jamais sur la base en ligne. Ils utilisent un vrai navigateur (Chromium) :
- en taille **téléphone** : 360 × 740 ;
- en taille **ordinateur** : 1280 × 900.

Pour le paiement, ils utilisent une **imitation de SasPay** (`tests/mock-saspay.js`) qui reprend les adresses, les champs et les statuts de la spécification officielle (OpenAPI). Elle reprend aussi les numéros de test : fin 0 = réussi, fin 1 = échec, fin 9 = en attente.

| Fichier | Ce qu'il teste | Résultat |
|---|---|---|
| `tests/01-parcours.js` | Parcours enseignant complet, téléphone puis ordinateur, et site public | ✅ 111 / 111 (18/12/2026 : plan hebdomadaire sans mercredi, nom du ministère) |
| `tests/02-paiement.js` | Tous les scénarios de paiement en mode test, avec l'année scolaire (fin au 31 août, rachat) et le carnet | ✅ 54 / 54 |
| `tests/03-protection.js` | Pas de fiche imprimable sans droit, un paiement = un seul droit | ✅ 34 / 34 |
| `tests/04-securite.js` | Admin sans droits, données des autres, entrées invalides, attaques courantes | ✅ 45 / 45 |
| `tests/05-admin.js` | Toutes les fonctions de l'admin, écrans téléphone et ordinateur | ✅ 98 / 98 (16/12/2026 : modèle « Bienvenue + chaîne WhatsApp ») |
| `tests/06-parrainage.js` | Parrainage : lien, essai de 18 jours, 30 jours au parrain pour un carnet et 60 pour l'année scolaire, récompense après paiement confirmé (une seule fois), remboursement, plafond, admin, désactivation, export | ✅ 43 / 43 (15/12/2026 : récompense en attente tant que le parrain n'a pas payé)|
| `tests/07-notes.js` | Notes et moyennes : barèmes CP1 à CM2, moyennes, rangs ex aequo, appréciations, absents, bilan annuel (2 formules), saisie au téléphone, synchronisation, fiche sur le modèle « DRENA / IEPP / EPP » (ordre alphabétique, statistiques, polices), modèle officiel CM2 en paysage, export Excel, bulletins de notes (un par élève, fin d’année avec décision du maître, pas au CM2), barème officiel et « Mon barème » (calculs, écran, note trop haute refusée, retour au barème officiel), accès expiré | ✅ 86 / 86 | — 19/12/2026 : « Mon barème » ; 18/12/2026 : bulletins de notes, sans bulletin de fin d’année au CM2 ; 17/12/2026 : nouveau barème CE1 et CE2 (6 matières, ÷ 12)
| `tests/08-carnet.js` | Carnet de fiches : carnet vide refusé, retrait d'une fiche, réimpression gratuite 7 jours (aussi sans réseau), deux appuis rapides = une seule fiche, carnet expiré, essai et suspension, bouton « Imprimer (1 fiche de votre carnet…) », ajout par l'admin, remboursement ; passage à la version 2 | ✅ 49 / 49 |
| `tests/09-ecoles.js` | Profils et écoles : choix du profil, création de l'école et code, aperçu, demande, acceptation et refus, autre directeur sans droit, vérification par 2 enseignants (numéros différents), garde-fous du changement de profil, admin (liste, vérification à la main, journal, filtre), export, quitter, retirer, nouveau code, limite de tentatives, compte suspendu, écrans téléphone (directeur, enseignant, inscription), fermeture et suppression du compte | ✅ 80 / 80 (17/12/2026 : case « Je tiens aussi une classe » du directeur) |
| `tests/10-tableau-ecole.js` | Tableau de bord du directeur : chiffres du serveur identiques aux calculs de l'application (classes tirées au hasard du CP1 au CM2 : effectifs, évaluations, bilan annuel, ASER), aucune donnée d'élève renvoyée, école non vérifiée, classes non partagées, supprimées ou d'une autre école, autre année, totaux par niveau et pour l'école, enseignant qui part, droits d'impression de la fiche, écrans du directeur (tuiles, évaluations, ASER, fiche, hors connexion, accès expiré) et de l'enseignant (classes partagées), une classe avec « Mon barème » (moyennes sur 20 ramenées avec un niveau sur 10) | ✅ 46 / 46 |
| `tests/11-fin-annee.js` | Bilan de fin d'année : décision de chaque élève (proposée par la moyenne, choix de l'enseignant, choix invalide ignoré), chiffres du serveur identiques à l'application, totaux par niveau et pour l'école, aucune donnée d'élève renvoyée, écran de l'enseignant (CM2 sans proposition, « Admis » aux restants, synchronisation), vue « Fin d'année » et fiche du directeur sur le modèle de l'IEPP (lignes, colonnes, total, pied, A4 paysage) | ✅ 33 / 33 |
| `tests/12-formule-ecole.js` | Formule école et espace directeur (mode test, imitation de SasPay) : offres absentes de la page des enseignants, école vérifiée obligatoire, mode test réservé aux administrateurs, au moins 3 classes, enseignants d'une autre école ou identifiants invalides refusés, montant « 6000.00 », double appui, droits après verify SUCCESS une seule fois (enseignant déjà abonné qui garde ses jours, directeur avec une classe, espace directeur), fiches de l'école sans toucher au carnet, espace seul, prix modifié dans l'admin, remboursement, écrans (cases cochées, minimum, page de paiement, retour vers Mon école, fiche verrouillée) | ✅ 46 / 46 (prix par classe selon la promotion en cours) |
| `tests/13-conseiller.js` | Conseiller pédagogique : secteur et code, champs invalides, aperçu du code (rien d'interne), rattachement par le directeur, accord et refus du conseiller, secteur reconnu à 2 écoles vérifiées (école non vérifiée qui ne compte pas), tableau d'une école identique à celui du directeur, aucune donnée d'élève, école non vérifiée ou hors secteur fermée, synthèse du secteur, impression gratuite, départ d'une école, nouveau code, école retirée ou fermée, changement de profil refusé, export, admin, écrans téléphone (conseiller et directeur), suppression du compte | ✅ 57 / 57 |
| `tests/14-invitation.js` | Lien d'invitation WhatsApp : lien avec le code dans le message, directeur qui touche son propre lien, enseignant inscrit (demande en un appui, pas de doublon), nouvel enseignant (connexion puis inscription, page « Rejoindre » ouverte toute seule), lien de parrainage gardé, code invalide, mauvais profil, « Fermer cette invitation », code changé, lien du conseiller pour les directeurs | ✅ 27 / 27 |
| `tests/15-polices.js` | Polices de la marque servies par Fichéo : chargées sur l'accueil, les tarifs, l'application et l'admin même quand Google Fonts est bloqué, et toujours là hors connexion une fois l'application mise en cache | ✅ 9 / 9 |
| `tests/16-avis.js` | Avis sur Fichéo : proposé seulement après une impression réussie, « Plus tard » (7 jours) et « Ne plus me demander », validation par le serveur (note, longueur, nom, caractères de contrôle, un avis par compte), fenêtre après l'impression sur téléphone, page « Mon avis », admin (accès réservé, publication impossible sans l'accord de l'auteur, texte jamais interprété comme du HTML, journal, fiche utilisateur), page d'accueil (section cachée sans avis, seules note / texte / nom / lieu exposés), modification qui repasse en relecture, masquage, export et suppression du compte ; bande des avis sur la page d'accueil (sous le haut de la page, défilement, copie cachée aux lecteurs d'écran, bouton d'inscription, arrêt et ouverture au toucher, relance, immobile sans animation) | ✅ 56 / 56 |
| `tests/17-classes.js` | Un compte par enseignant : 2 classes par année scolaire (3e refusée par le serveur avec un message WhatsApp, place libérée par une suppression, classe supprimée recréée = nouvelle classe), classes des années passées gardées et hors limite (remise à l'année en cours refusée, la classe garde son année), nom de la première classe repris dans les autres et imposé par le serveur, fixé à la première impression, indépendant du nom du compte ; admin (accès réservé, contrôles, 3 classes accordées et nom corrigé, journal, fiche utilisateur) ; téléphone (nom modifiable avec avertissement puis verrouillé avec lien WhatsApp, fenêtre « 2 classes par année au maximum », classe en trop refusée retirée du téléphone, 360 px, aucune erreur JavaScript) | ✅ 32 / 32 |
| `tests/18-visites.js` | Bulletins du conseiller : réservés au conseiller, validation par le serveur (date, classe, nom, effectifs, texte nettoyé, appréciations TB à Insf.), un bulletin vu seulement par son auteur, liste résumée, impression gratuite notée « conseiller », export ; bulletin d'inspection noté sur 100 (5 rubriques 10/20/50/15/5, demi-points, notes hors maximum refusées, modèle inconnu = visite) ; bulletin « développement de compétences » (39 éléments TS à NA, statut de l'école, profils, PNAPAS, bilan nettoyé et limité, nom et prénoms séparés, fiche recto-verso sur 2 pages) ; téléphone (choix du modèle, pré-remplissage école/classe/maître/effectif, dernière visite proposée, brouillon gardé, notes et totaux en direct, 360 px), fiches A4 des deux modèles sur 1 page, suppression du bulletin et du compte | ✅ 56 / 56 |
| `tests/19-eps.js` | Groupes d'EPS : répartition équilibrée (2 à 8 groupes, filles, garçons et effectifs à un près), élèves mélangés, nouvel élève placé sans déplacer les autres, téléphone (carte dans Ma classe, élève sans sexe signalé, nombre de groupes, changement de groupe, renommage, « Sans groupe », 360 px), enregistrement sur le serveur, fiche A4 sur 1 page, impression comptée, accès expiré (filigrane) | ✅ 23 / 23 |
| `tests/20-scolarite.js` | Scolarité des élèves : calcul (CP1 → 1, CP2 → 2, reprise → RED, Sco-Clas 2 et Sco-Total 3, 2e reprise → 3 et 4, CM2 → 6, Sco-Total trop petit corrigé), détails de l'élève au téléphone (NON RED par défaut, RED, explication, 360 px), « RED » et total des redoublants dans la liste, enregistrement sur le serveur, retour à NON RED | ✅ 9 / 9 |
| `tests/21-recap.js` | Tableau récapitulatif : colonnes CP / CE / CM, âge au jour de l'inscription (ou de l'ajout), « 13+ », totaux par colonne (âges, scolarité en classe et totale, RED), élèves sans sexe / sans date / trop jeunes signalés, téléphone (carte, date d'inscription et matricule dans les détails, chants et récitations enregistrés, 360 px), fiche A4 sur 2 pages (en-tête, garçons, filles, alphabétique, âges, effectifs, signatures), 70 élèves sur 2 pages, impression comptée, accès expiré | ✅ 23 / 23 |
| `tests/22-noel.js` | Habillage de Noël : bonnet sur le logo, guirlande et bandeau du site, bonnet dans l'application ; rien hors période | ✅ 10 / 10 |
| `tests/23-promo.js` | Promotion de Noël : année scolaire 2 000 F et formule école 1 500 F par classe jusqu'au 6 janvier (règle, retour aux prix normaux le 7), prix payé et demandé à SasPay, offres, site et application (prix barré, bandeau) | ✅ 22 / 22 |
| `tests/24-communaute.js` | Communauté WhatsApp : liens de la chaîne et du groupe VIP réglés dans l'admin (validation, réservé au super-admin) ; chaîne verte pour tous ; groupe VIP vert pendant l'abonnement, orange avec cadenas « Réservé aux abonnés » vers les formules sinon ; verrouillé à l'expiration, rouvert au réabonnement ; lien copié depuis WhatsApp (avec « ?mode=… » ou dans le message d'invitation) accepté et nettoyé ; boutons Facebook et TikTok (liens des domaines officiels seulement, nettoyés, réservés au super-admin, sans débordement sur téléphone) ; retrait | ✅ 34 / 34 (19/12/2026 : Facebook et TikTok) |
| `tests/25-presences.js` | Présences : calculs du mois (demi-journées, jours fériés, matin seulement, pourcentages classe / filles / garçons), appel au téléphone, second toucher, jours sans classe (mercredi par défaut, ancien réglage relu sans le mercredi), motifs, synchronisation, fiche du mois A4 paysage (signes, colonnes grisées, bilan, 1 page pour 27 élèves), impression comptée, accès expiré | ✅ 33 / 33 |
| `tests/26-repartition.js` | Répartition mensuelle : progressions bien formées pour les 6 niveaux, disciplines (12, ou 8 au CP), leçons de contrôle du guide, EPS du CM1 = CM2, EDHC et AEC par quinzaine, poésie « (suite) », semaines de chaque mois, décalage et cases modifiées ; téléphone (carte, décembre S11–S13, 360 px, case modifiée et vidée, semaines réglées), enregistrement sur le serveur, fiche A4 portrait page entière sur 1 page (CM2, CP1, CM2 sur 6 semaines), place pour les signatures et les cachets, impression comptée, classe sans niveau, accès expiré | ✅ 49 / 49 |
| `tests/27-exports.js` | Exports Excel : liste de la classe (bouton, nom du fichier, colonnes, dates jj/mm/aaaa, âge, RED / NON RED, cases vides, nom commençant par « = » neutralisé, gratuite et non comptée, toujours possible après l'essai) ; tableau récapitulatif (en-tête, garçons, filles, alphabétique, âges, effectifs, chants, compté `recap-export`, refusé après l'essai avec renvoi vers les formules) | ✅ 22 / 22 |
| `tests/29-iepp.js` | Espace Inspection : réservé au profil inspection, création (champs vérifiés, code IP-, une seule par inspecteur), équipe (aperçu du code, fonction obligatoire, en attente sans chiffres, acceptation), rattachement du secteur par le conseiller, tableau de la circonscription (totaux, niveaux, classes couvertes, aucun élève ni numéro), synthèse du secteur et tableau d'une école, prix réduit (≥ 30 % : −1/3, ≥ 60 % : −2/3), ouverture pendant l'essai de l'inspecteur puis fermeture et formule IEPP, droits du conseiller (IEPP, essai, refus, espace conseiller, gratuit pour les inscrits d'avant le 17/12/2026 ; jusqu'au 6 janvier 2027, cadeau de Noël : droit « noel », aucun paiement possible, écran sans bouton de paiement), secteur pas encore reconnu (bulletins ouverts, fiches des écoles fermées, « 1 sur 2 » affiché), carte Impression sur l'accueil, écrans au téléphone, départ, fermeture (FERMER), suppression du compte | ✅ 65 / 65 |
| `tests/30-examens.js` | Service examens et concours : type d'école obligatoire pour l'enseignant et le directeur (refus clair, valeur inconnue refusée, pas demandé au conseiller, demandé au passage au profil enseignant), classe de petite section comptée sans notes, espace fermé en attente, refusé aux autres fonctions de l'équipe, aux directeurs, enseignants et conseillers, 3e personne au service refusée (2 au plus), type de chaque école (celui du directeur, « non précisé » sinon), effectifs par niveau G/F/T préscolaire compris, évaluation 1 (présents, admis), CEPE (inscrits, présents sans les abandons, admis), aucun nom d'élève, écoles saisies à la main (champs vérifiés, CEPE incohérent refusé, auteur, modification par l'autre membre, 404), écrans au téléphone sans débordement, fiche « Effectif par classe et par école » (public, privé, préscolaire, récapitulatif, numéro de situation, imprimée sans filigrane), fiches CEPE et évaluation, saisie au téléphone, rappel « publique ou privée ? » dans Mon compte, fermeture de l'inspection | ✅ 41 / 41 |
| `tests/31-lecons.js` | Exploitation de texte : vocabulaire, orthographe, grammaire ou conjugaison ; Fiches de leçon APC (CM1 et CM2) : semaine d'après la date (décembre S11–S13, week-end, fin de mois, novembre, janvier commencé un vendredi, septembre en fin de mois, juillet-août, date invalide, décalage de la Répartition), leçon du guide, case corrigée de la Répartition reprise, semaine choisie à la main, leçon écrite gardée, discipline absente au CP ; téléphone (carte, date, niveau, discipline, documentation par défaut, séance et matériel remplis par Fichéo et modifiables, leçon qui suit la date, la discipline et la semaine, bouton « Reprendre celle du guide », habiletés et étapes, 360 px), enregistrement sur le serveur, fiche A4 portrait sur 1 page, impression comptée `lecon`, fiche suivante (discipline et durée reprises), fiches PNAPAS masquées au CM1 (cartes, liens directs vers plans, ASER, fiche ASER, réflexions), classe de CP1 (pas de carte, lien direct renvoyé vers les plans de session ; ASER et réflexions présents ; passage en CM2 et retour), classe sans niveau, accès expiré  ; aperçu verrouillé : filigrane au nom et au numéro, moitié gauche floutée sous l'en-tête dès l'ouverture, flouté en arrière-plan et après 30 s | ✅ 43 / 43 |
| `tests/32-ia.js` | Aide par l'IA (fiche de leçon) : hors service sans clé, réglage réservé au super-admin, clé refusée si elle ne commence pas par sk-ant-, clé chiffrée, jamais renvoyée (masquée), absente du journal, abonnés seulement, demande vérifiée (niveau, discipline, leçon, corps illisible), proposition remise aux limites de la fiche (lignes vides retirées, situation coupée, retours à la ligne), envoi (modèle, JSON imposé, réflexion adaptative, en-tête nettoyé), jetons notés, refus / panne / clé refusée avec un message clair sans détail technique, échecs non comptés, 5 par jour puis « Revenez demain », lendemain, compte suspendu, utilisation dans l'admin ; téléphone (bouton, confirmation avant de remplacer, fiche remplie et synchronisée, non abonné : lien vers les formules, hors service : rien), carte de l'admin avec la clé masquée | ✅ 41 / 41 |
| `tests/33-formule-lecons.js` | Fiches de leçon (formules retirées de la vente le 01/01/2027, année scolaire avec ses fiches de leçon, fiches toutes prêtes au trimestre) : essai limité à une fiche de leçon par matière (fiche d'essai, réimpression, deuxième fiche refusée, matière lue sur le serveur, carnet puis fiche à l'unité pour les suivantes, bouton « votre fiche d'essai en sciences » au téléphone) ; jusqu'au 6 janvier rien ne change (essai, carnet et année couvrent les fiches de leçon, IA pour les abonnés, offres pas encore proposées ni achetables, date de bascule envoyée au téléphone, annonce des premiers abonnés) ; après la bascule (date avancée par un réglage de développement) : année et carnet ne couvrent plus les fiches de leçon ni l'IA, offres à 1 000 F / 30 jours et 200 F, fiche à l'unité (retrait, déjà débloquée, expirée, carnet intact), premiers abonnés et jours offerts avant la bascule, fin de l'avantage, essai sans IA, formule au mois (fiches datées dans le mois payé, 7 jours de marge ; fiche hors du mois refusée avec message), compte suspendu ; paiement en mode test (30 jours, deuxième mois ajouté, montant décidé par le serveur, fiche à l'unité), remboursements, offres et fiche utilisateur dans l'admin ; téléphone (message « leur propre formule », formule choisie d'avance, « sauf les fiches de leçon », bouton à l'unité, impression libre) | ✅ 50 / 50 |
| `tests/34-support.js` | Assistant d'aide « Poser une question » : hors service sans l'aide IA, conversation vérifiée par le serveur, tous les comptes, Claude Haiku 5.5 (règles en cache), contexte sans email ni clé, conversation non gardée, refus et pannes avec message clair (non comptés), 20 questions par jour, utilisation dans l'admin, écran #/aide (suggestions, panne, rechargement, nouvelle conversation, accès depuis Mon compte et le menu, hors service) | ✅ 28 / 28 |
| `tests/35-whatsapp.js` | Messages WhatsApp automatiques : réglages super-admin (champs vérifiés, jeton chiffré et masqué), bienvenue à la première inscription avec accord seulement (une fois), confirmation après un paiement avec la formule, échec noté sans bloquer le paiement, arrêt dans Mon compte, test depuis l'admin, case non cochée d'avance, relances de fin d’essai, message exact de Meta au test | ✅ 28 / 28 |
| `tests/38-burkina.js` | Burkina Faso : inscription (numéro +226, CEB, enseignant seulement, pays fixé), page classe réduite aux notes, matières libres, moyennes et rangs, bilan simple, fiche et bulletin sans en-tête ivoirien, synchronisation, admin : changer le pays d'un compte | ✅ 22 / 22 |
| `tests/50-benin.js` | Bénin : inscription (numéro +229 à 10 chiffres, ancien numéro complété par 01, circonscription scolaire, enseignant seulement), page classe réduite aux notes, fiche (DÉPARTEMENT, CS) et bulletin « RÉPUBLIQUE DU BÉNIN ». |
| `tests/51-facebook.js` | Admin → Facebook : jeton vérifié, chiffré et masqué, envoi d'un Reel en 3 étapes (imitation de l'API Graph), programmation, état, refus de Facebook, écran du téléphone. |
| `tests/40-photos-eleves.js` | Photos des élèves sur les bulletins : JPEG vérifié, taille, élève de la classe du compte, réservé au compte, export ; écran : photo prise, recadrée et réduite, compteur, photo sur chaque bulletin, cadre vide sans photo, « Retirer » ; effacement avec l'élève et la classe | ✅ 23 / 23 |
| `tests/41-acces-vie.js` | Accès à vie : réservé au super-administrateur, motif obligatoire, impression illimitée sans date de fin, fiches de leçon et IA comprises, toujours 2 classes, journal, « à vie » dans Mon compte, retrait | ✅ 12 / 12 |
| `tests/42-installer.js` | Page « Installez Fichéo » : après l'inscription sur Android (3 gestes, puis bouton « Installer » quand Chrome le permet, « Fichéo est installé »), « Continuer sans installer », de nouveau à la connexion un autre jour ; iPhone (Safari), navigateur de Facebook (copier le lien), application déjà installée et ordinateur : pas de page | ✅ 13 / 13 |
| `tests/43-parents.js` | Espace Parents : codes par élève, demande et accord de l’enseignant, rien avant l’accord, jamais un autre élève, absences du mois, évaluations publiées ou cachées, rang facultatif, formule parent seule, essai terminé puis Suivi parent, retrait, écrans (40 contrôles) |
| `tests/52-parents-pros.js` | Espace parents compris dans l’abonnement des enseignants, directeurs, conseillers et inspecteurs ; sans abonnement, rien après l’essai ; menu « Mes enfants » et retour. |
| `tests/53-eps.js` | Fiche de leçon APC d’EPS : étapes de l’EPS et « Exemple de situation » (application et consigne de l’IA) ; pas dans les autres matières. |
| `tests/54-compat.js` | Anciens navigateurs : JavaScript servi sans « ?. » ni « ?? » ; connexion lente : « Chargement… » puis l’application ; erreur de script : message « navigateur trop ancien ». |
| `tests/55-gabon.js` | Gabon : inscription (numéro +241, circonscription, enseignant seulement, lien ?pays=ga), page classe réduite, bulletin avec l’en-tête du Gabon. |
| `tests/56-ambassadeurs.js` | Ambassadeurs : nomination (super-admin seulement), calcul des 20 % (paiements réels, après la nomination, 24 mois), versements plafonnés, remboursement déduit, page de l’ambassadeur, retrait. |
| `tests/57-pays.js` | Mali, Sénégal, Cameroun, Togo, Niger : règles du serveur, neuf pays avec drapeau à l’inscription, lien ?pays=…, numéro enregistré, page classe réduite, bulletin avec l’en-tête de chaque République. |
| `tests/58-banque.js` | Banque de fiches toutes prêtes (bouton « Imprimer » d’une seule fiche, aussi pendant l’essai, limité à la fiche de la matière) : plan du modèle des fiches pratiques du CE2 (dictée préparée, lecture en 4 séances, impression sur le modèle), essai gratuit (une fiche par matière), modèle « Fiche APC recadrée », séances réglées, production par l'IA (imitation), relecture et publication, contenu réservé à la formule « Fiches de leçon + IA », ajout à la classe (situation à l'école du maître), impression d'un mois. |
| `tests/60-lecture-sn.js` | Sénégal, fiche de lecture CI-CP : offre à 200 F réservée au Sénégal, aide par l’IA (son validé, réponse nettoyée, 5 par jour), déblocage seulement avec une fiche de lecture achetée (ni l’année ni le carnet), page de paiement sur le Sénégal, écran (carte, syllabes formées, 4 séances, aperçu verrouillé). |
| `tests/31-lecons.js` (mis à jour) | Fiche APC : compétence et thème remplis d’après le programme officiel (CP1, EDHC, semaine 4), thème modifié gardé à l’impression. |
| `tests/45-relances.js` | Carte « Relancer » des statistiques de l’admin : listes des maîtres (classe sans élèves, sans fiche, fin d’essai ; abonné ou ayant imprimé exclu), directeurs, conseillers et inspecteurs (demandes, vides, pas encore créés) ; comptes suspendus exclus, enseignant refusé ; boutons WhatsApp avec le bon numéro et le message (version Burkina), « ✓ Envoyé » |
| `tests/46-abonnes-origine.js` | Tuile « Abonnés actifs » de l’admin : origine de chaque abonnement en cours (payé, école, offert, parrainage), achats sans abonnement écartés, total juste. |
| `tests/49-personnel.js` | Liste du personnel : ajout (numéro au bon format), erreurs, doublon, modification, droits (autre directeur, enseignant), statuts, invitation d'un geste, code accepté tout de suite pour un numéro de la liste, demande en attente sinon, écran, lien WhatsApp, fiche à imprimer. |
| `tests/48-direction-presco.js` | Direction du préscolaire : école « préscolaire », valeur inconnue refusée, comptes A / EC / NA par trimestre et par compétence officielle dans le tableau de bord (clé inconnue ou ancien domaine non comptés), aucun nom d'enfant, écran. |
| `tests/47-prescolaire.js` | Préscolaire : cartes de la classe, fiche de préparation au modèle officiel (leçon d'AEC de la grande section choisie dans le programme : thème, habiletés, situation, durée ; séance ; 4 colonnes ; fiche A4), évaluation A / EC / NA par compétence officielle (six disciplines, 3 compétences en mathématiques, 7 en AEM de grande section), livrets (une page A4 par enfant, compétences par discipline, cases cochées, appréciation), enregistrement sur le serveur. |
| `tests/39-photo-liste.js` | Photo de la liste d'élèves lue par l'IA (imitation, aucun coût) : hors service sans clé, ouverte aux comptes en essai, image vérifiée, noms nettoyés, illisible et panne avec un message clair, 5 photos par jour, quota des leçons non touché ; écran : noms dans la zone de texte puis ajout ; carte « Prochaine étape » de l'accueil (2 sur 3, 3 sur 3, disparaît après une impression) | ✅ 28 / 28 |
| `tests/37-journal.js` | Journal de classe : carte au CP1 seulement, semaine (dates sans mercredi), saisie jour par jour, double page A4 (en-têtes, rubriques, titres saisis, visa, IEPP), impression comptée, page de garde, synchronisation | ✅ 13 / 13 |
| `tests/36-wa-bot.js` | Réponse automatique WhatsApp : réglages super-admin (clé secrète et jeton vérifiés, chiffrés, masqués), vérification de l'adresse par Meta, signature X-Hub-Signature-256 (refus sans ou mauvaise), accueil avec prénom et lien d'essai, message lu, doublon traité une fois, réponse d'attente sans IA, réponse de l'IA sans markdown, première écriture par une question, HUMAIN (pause, relance par l'admin), message vocal, STOP, message ancien, autre numéro, accusés de réception, contacts de l'admin, texte jamais gardé | ✅ 35 / 35 |
| `tests/28-ecole-documents.js` | Effectifs prévisionnels de fin de trimestre (colonnes CP1 à CM2 et total, deux CE1 additionnés, majoré de 10 % arrondi à l'élève supérieur, total = somme des niveaux, en-tête, classe sans niveau signalée, A4 paysage, imprimable pendant l'essai, téléphone) ; certificat de scolarité (bouton dans les détails de l'élève, en-tête ministère / DRENA / IEPP / école, nom, « née le », matricule, une seule ligne de scolarité, l'année en cours, remplie avec moyenne annuelle, classement et décision, compléments affichés en direct et enregistrés sur le serveur pour cet élève seulement, nom du directeur commun à la classe, page A4 portrait, impression comptée `certificat`, élève inconnu, filigrane après l'essai qui reste après une modification) | ✅ 22 / 22 |

## Ce qui passe

### Parcours de bout en bout (téléphone et ordinateur)
- **Site public :**
  - les 10 pages s'affichent sans débordement sur téléphone (dont « Installer Fichéo ») ;
  - une adresse inconnue donne une page « introuvable » claire.
- **Connexion et inscription :**
  - inscription avec champs vides : messages clairs ;
  - numéro WhatsApp faux : refusé, avec un exemple ;
  - puis inscription réussie, avec les 3 jours d'essai affichés et le lien « S'abonner ».
- **Classe et élèves :**
  - les élèves peuvent être saisis un par un ou à partir d'une liste collée ;
  - la classe est enregistrée sur le serveur.
- **Connexion coupée :**
  - l'application le signale et garde ce qui est saisi ;
  - au retour du réseau, tout part sur le serveur (6 élèves retrouvés).
- **Second appareil** : la classe y est retrouvée.
- **Fiches :**
  - ASER (3 élèves évalués), plan de session et fiche de réflexion sont saisis, puis affichés en aperçu ;
  - pendant l'essai, l'impression marche avec la mention « essai gratuit » en bas de page (vérifiée dans le PDF réel) ;
  - chaque impression est comptée.
- **Mon compte :**
  - un numéro faux est refusé, un bon numéro est enregistré ;
  - l'export de mes données est complet.
- **Aucune erreur JavaScript** et aucun débordement horizontal.
- **Installer Fichéo sur l'écran d'accueil :**
  - le manifeste donne les icônes PNG 192 et 512 (dont « maskable »), toutes servies, avec l'icône iPhone 180 px ;
  - sans invitation du navigateur (ordinateur) : pas de carte ;
  - Android (invitation simulée) : la carte apparaît, le bouton ouvre la fenêtre d'installation, et la carte disparaît une fois l'appli installée ;
  - iPhone : le bouton montre les 3 gestes ; « Plus tard » cache la carte à la prochaine ouverture ; le bouton reste dans Mon compte ;
  - la page `/installer` a son bouton de partage WhatsApp.
  - Limite : la vraie fenêtre d'installation d'Android et le menu de Safari ne s'ouvrent pas dans le navigateur de test : à essayer sur un vrai téléphone.

### Paiement (mode test du fournisseur)
- **Réglages :**
  - la clé et le secret du webhook sont enregistrés **chiffrés**, et le navigateur ne reçoit que la clé masquée (`sk_test_••••wxyz`) ;
  - une clé mal formée est refusée ;
  - « Tester la connexion » fonctionne ;
  - le mode réel est impossible sans clé réelle.
- **En mode test**, seuls les administrateurs peuvent payer : un enseignant ne voit pas de bouton Payer.
- **Le montant vient du serveur** : un montant envoyé par le navigateur est ignoré.
- **La session de paiement** est envoyée avec :
  - un montant en texte (`"10000.00"`) ;
  - XOF et CI ;
  - les frais déduits ;
  - une durée de validité d'1 heure.
- **Scénarios :**
  - **Échec** (numéro qui finit par 1) : aucun accès. L'app propose « Reprendre le paiement ».
  - **Succès** (Wave) : 365 jours accordés, commande « payée », moyen de paiement enregistré.
  - **Attente** (numéro qui finit par 9) : aucun accès tant que ce n'est pas payé.
  - **Abandon :**
    - une page de paiement expirée ferme la commande ;
    - une commande de plus d'1 heure propose « Payer à nouveau » au lieu de l'ancienne page ;
    - après 72 h, la commande est fermée automatiquement.
  - **Retour sans paiement** : l'app affiche « vérification » et n'accorde rien.
  - **Double notification** : l'accès n'est accordé qu'une fois.
  - **Double appui sur « Payer »** : une seule commande.
  - **Enseignant qui ne revient pas dans l'app** : la notification de SasPay suffit à valider le paiement.
  - **Ni retour ni notification** : la vérification automatique toutes les 10 minutes valide le paiement.
  - **Échec non relié à la page de paiement** : la commande est retrouvée par sa description, et le paiement réussi suivant est validé.
  - **SasPay refuse la durée de validité** : le paiement démarre quand même.
- **Notifications refusées** :
  - mauvaise signature ;
  - pas de signature ;
  - notification de plus de 5 minutes (rejeu) ;
  - webhook réel non configuré.
- **Facture :**
  - téléchargée en PDF via le serveur ;
  - un autre enseignant ne peut voir ni cette facture, ni la commande.
- **Secrets** : aucun dans les journaux.

### Protection
- **Essai** : les 3 fiches s'impriment, avec la mention « essai gratuit ».
- **Abonné** : les 3 fiches s'impriment, sans mention.
- **Essai terminé**, y compris en ouvrant directement l'adresse de chaque fiche :
  - pas de bouton Imprimer ;
  - filigrane « APERÇU – FICHÉO » sur l'aperçu ;
  - copie de l'aperçu bloquée ;
  - message clair et bouton « Débloquer l'impression » ;
  - l'impression forcée par le menu du navigateur donne **seulement** « Abonnez-vous pour imprimer cette fiche », sans aucune donnée de la fiche (vérifié dans le PDF).
- **C'est le serveur qui décide** : si le navigateur prétend être « abonné », c'est ignoré et l'impression est notée « refusée ».
- **Adresses de téléchargement** : il n'en existe aucune. Les fiches sont fabriquées sur le téléphone, et 8 adresses essayées répondent toutes 404. L'export de mes données est un fichier de données, pas une fiche imprimable.
- **Compte suspendu** : impression et paiement bloqués, message clair.
- **Horloge du téléphone :**
  - reculée de 3 jours hors connexion : impression bloquée, message clair ;
  - fausse mais réseau présent : l'heure du serveur fait foi.
- **Un paiement = un seul droit :**
  - une commande payée consultée et revérifiée plusieurs fois donne toujours un seul droit, sans durée en plus ;
  - la base refuse un 2ᵉ droit pour la même commande ;
  - un autre compte ne peut pas se servir de la commande.

### Sécurité
- **Admin sans droits** :
  - les 20 adresses de l'admin répondent 401 sans connexion et 403 pour un enseignant ;
  - rien n'est modifié, aucune donnée n'est renvoyée ;
  - la page `/admin/` ouverte par un enseignant n'affiche rien.
- **Admin simple** (pas super-admin) :
  - ne peut pas modifier les offres, les réglages ou SasPay ;
  - ne peut pas suspendre le super-admin.
- **Données d'un autre enseignant** :
  - impossible d'écrire dans sa classe ou de la supprimer (404), et sa classe reste intacte ;
  - mes listes, mon export, mes paiements ne contiennent que mes données.
- **Sessions :**
  - le cookie est HttpOnly et SameSite ;
  - un cookie inventé est refusé ;
  - l'ancienne session ne marche plus après déconnexion ;
  - une requête venant d'un autre site est refusée.
- **Entrées invalides** (refusées par le serveur avec un message simple, sans détail technique) :
  - nom avec balises, champs vides, nom trop long, numéro étranger ;
  - corps illisible, formule avec injection SQL, type inconnu ;
  - classe trop volumineuse ;
  - jours négatifs, non numériques ou trop nombreux, ou ajoutés sans motif.
- **Injections :**
  - une recherche avec `'; DROP TABLE users; --` ou `%` est sans effet ;
  - un nom d'élève piégé (`<img onerror=…>`) s'affiche comme du texte et n'est jamais exécuté.
- **Secrets et en-têtes :**
  - aucune clé ni aucun secret dans `/api/config`, les réponses de l'admin ou le code envoyé au navigateur ;
  - en-têtes de sécurité (CSP, anti-cadre, nosniff) sur le site, l'app et l'admin ;
  - réponses de l'API jamais mises en cache.
- **Limites de tentatives :**
  - la 21ᵉ connexion en 10 minutes est bloquée ;
  - les commandes créées en rafale sont bloquées.
- **Vérifié aussi sur le site en ligne** (lecture seule, 14/12/2026) :
  - admin, classes et compte répondent 401 sans connexion ;
  - la connexion de test est fermée ;
  - une requête d'un autre site est refusée (403) ;
  - les en-têtes de sécurité sont présents, sans aucun secret dans `/api/config`.

### Admin
- **Contacter (fiche d'un utilisateur) :** modèles d'aide pour un Essai, relance par email seulement pour un Nouveau (avec le lien de l'application), message modifié bien repris dans le lien WhatsApp (caractères spéciaux encodés), lien email avec objet et message.
- **Vue d'ensemble :**
  - chiffre d'affaires (payé et reçu), où les paiements de test ne comptent pas ;
  - série de 30 jours ;
  - revenus par formule.
- **Utilisateurs :**
  - recherche par email ou numéro ;
  - filtres ;
  - export CSV (accents, formules désamorcées) ;
  - fiche ;
  - ajout de jours (à partir d'aujourd'hui ou à la fin de l'accès en cours, avec motif) ;
  - suspension et réactivation.
- **Paiements :**
  - « Marquer remboursé » : motif obligatoire, une seule fois, durée retirée ;
  - filtres ;
  - export CSV avec le net reçu.
- **Offres :**
  - valeurs invalides refusées ;
  - un changement de prix est visible côté enseignant ;
  - impossible de désactiver toutes les offres.
- **Réglages** : numéro et email invalides refusés, réglages appliqués.
- **Journaux** : chaque action est inscrite, sans aucun secret.
- **Sauvegarde** (super-admin) :
  - le fichier contient comptes, classes et paiements ;
  - il ne contient ni sessions, ni clés SasPay ;
  - rechargé dans une base vide, il redonne exactement les mêmes nombres de lignes ;
  - il est refusé aux enseignants et aux admins simples, et chaque téléchargement est inscrit au journal.
- **Écrans :**
  - les 9 écrans s'affichent sans débordement sur téléphone et sur ordinateur ;
  - l'ajout de jours depuis la fenêtre fonctionne ;
  - aucune erreur JavaScript.

## Ce qui a échoué
- **Aucun défaut de l'application** n'a été trouvé pendant cette phase. Les défauts trouvés pendant le développement ont été corrigés et sont notés dans DECISIONS.md :
  - frais SasPay ajoutés au prix ;
  - webhook d'échec non relié ;
  - ancienne page de paiement expirée ;
  - débordements de l'admin sur téléphone.
- **Erreurs dans les tests eux-mêmes**, corrigées dans les tests :
  - la mention d'essai était cherchée dans la page, alors qu'elle n'existe que dans la marge du PDF ;
  - le test attendait un blocage quand l'heure du téléphone est fausse mais le réseau présent, alors que l'heure du serveur fait foi (comportement voulu) ;
  - le test attendait le code 403 pour la suspension du super-admin, mais elle est refusée en 400 avec un message clair ;
  - le test prenait pour un secret le simple nom « MASTER_KEY » dans l'aide d'installation.

## Ce qui n'a pas pu être testé (ou seulement à la main)
- **« Impossible de modifier au-delà de la limite »** : ne s'applique pas à Fichéo. Le choix validé est de ne jamais prendre les données en otage : après l'essai, l'enseignant peut toujours saisir et modifier, **seule l'impression est fermée**. Le test vérifie que la modification reste possible et que l'impression est bloquée.
- **Contournement du verrou par une personne très habile** : le verrou est dans l'application (choix 5A, DECISIONS 5.3–5.4). Quelqu'un qui modifie le code de la page dans son navigateur peut imprimer. Le filigrane et le prix bas en limitent l'intérêt. Ce n'est pas un défaut à corriger, c'est une limite connue.
- **Vraie connexion Google** : en local, on utilise une connexion de test. Elle a été vérifiée à la main en ligne pendant le développement.
- **Vrai SasPay** : les scénarios ci-dessus utilisent l'imitation locale. À la main, avec le vrai SasPay :
  - en sandbox : paiement réussi et paiement refusé (13/12/2026) ;
  - en réel : un paiement Wave de 1 000 F réussi (14/12/2026).
  - Pas encore essayés en réel : un paiement refusé, un paiement resté en attente, Orange Money, MTN, Moov et carte bancaire.
- **Remboursement d'argent** : il se fait dans SasPay. Fichéo ne fait que le noter (« Marquer remboursé »).
- **Vrais téléphones Android, vraie 3G lente et vraies imprimantes** : les tests utilisent Chromium en taille téléphone, et l'impression est vérifiée sur le PDF produit. Les vieux navigateurs (Chrome antérieur à la version 131) peuvent ne pas imprimer la mention d'essai (accepté, voir DECISIONS).
- **Charge** (beaucoup d'enseignants en même temps) : non testée. Cloudflare Workers et D1 tiennent largement le volume attendu au lancement.
- **Emails** : Fichéo n'envoie pas encore d'emails (prévu avec le nom de domaine).

## À vérifier vous-même sur votre téléphone (10 minutes)
1. Ouvrir le site, se connecter avec Google, ouvrir une classe : tout s'affiche bien.
2. Mettre le téléphone en mode avion, ajouter un élève, puis remettre le réseau : « Enregistré » revient.
3. Imprimer une fiche ASER vers « Enregistrer en PDF » : le tableau tient sur la page.
4. Sur un 2ᵉ compte Google dont l'essai est fini : aperçu avec filigrane, pas de bouton Imprimer.
5. Dans l'admin, sur le téléphone : Vue d'ensemble, Utilisateurs, Paiements s'affichent en cartes lisibles.
6. Quand l'occasion se présente : un vrai paiement Orange Money ou MTN, puis vérifier « payée » dans Paiements.

- `32-ia.js` : aussi le préscolaire (modèle refusé hors PS/MS/GS, bouton sur la fiche de préparation, habiletés et situation du programme envoyées et gardées, déroulement rempli, compteur commun).
- `32-ia.js` : essai gratuit (3 essais pour tout l'essai, refus après 3 même d'autres jours, bouton « il vous reste 1 essai », lien vers les formules ensuite) ; remise à zéro refaite après la création des comptes (base neuve).
- `49-ia-plans.js` : aide IA sur le plan hebdomadaire, le plan par groupes et la fiche de réflexion (demandes refusées sans objectif ou sans notes, 3 essais communs, colonnes vides gardées vides, abonné à 5 par jour).
- `50-demos.js` : comptes démo par pays (réservés au super-administrateur, lien à usage unique et limité à 10 minutes, compte sans WhatsApp et sans admin), statistiques par pays sans les démos, changement de pays parmi les 9.

- `51-installation.js` : signalement de l'appareil, page « Installation » de l'admin (chiffres, liste, messages Android et iPhone), bandeau d'alerte de l'aide par l'IA.
- `52-identite-fiches.js` : identité (nom, école, IEPP, DRENA, secteur) en haut de chaque page de toutes les fiches ; impression bloquée et formulaire tant qu'une information manque.
- 53-concours : classement du concours ambassadeur par pays (abonnés réels seulement, mode test exclu, compte suspendu retiré, écran de l'onglet Parrainage).
- 54-tunnel : page /essai (pays, boutons, aucun prix) et suite WhatsApp de l'essai (J+1 sans élèves, J+3 sans fiche, J+7 sans paiement, une seule fois, rien aux comptes anciens).
- 32-ia (complété) : compétence et thème proposés, repris seulement si vides ; illustration gardée seulement si son type est connu ; aperçu dans l'étape, choix à la main, illustrations sur la fiche imprimée.
- 32-ia (complété) : préscolaire, illustration de l'IA gardée et dessinée, objets à compter choisis à la main.
- `32-ia.js` : fiche demandée par écrit (autre niveau que la classe : message clair ; « Leçon de sciences sur le paludisme » : fiche créée, leçon « Le paludisme », IA lancée sans autre clic, demande envoyée à l'IA). 70 vérifications.
- `32-ia.js` : relecture après l'IA (encadré « relisez-la avant d'imprimer », 4 parties à cocher avant la fiche à imprimer, plus de rappel ensuite). 73 vérifications. `31-lecons.js` : séance vide non imprimée sur la fiche du CP.
- `tests/59-niveau-choix.js` : classe sans niveau, choix « Primaire / Préscolaire » puis la classe ou la section, niveau enregistré.
