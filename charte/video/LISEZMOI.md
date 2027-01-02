# Vidéo TikTok de Fichéo

Ajouter la bande son à la vidéo : `ffmpeg -i ficheo-tiktok.mp4 -i bande-son.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 160k -af loudnorm=I=-14:TP=-1.5 -shortest ficheo-tiktok-son.mp4`

- `ficheo-tiktok-voix.mp4` : **version avec voix off**, 26,5 s : voix, musique baissée pendant la voix, effets.
- `ficheo-tiktok-son.mp4` : version sans voix, 1080 × 1920 (9:16), 23,5 s, avec musique de marimba et effets sonores.
- `ficheo-tiktok-effets.mp4` : effets sonores seuls, pour ajouter une musique de la bibliothèque TikTok par-dessus.
- `ficheo-tiktok.mp4` : image seule, sans son.
- Les sons sont fabriqués par `sons.py` (aucun fichier extérieur, donc aucun droit d'auteur). Pour refaire la bande son : `python3 sons.py`, puis ajoutez-la à la vidéo avec ffmpeg (commande en tête de ce fichier).
- Textes placés hors des zones couvertes par l'interface de TikTok (haut, côté droit, bas).
- Pas de prix ni d'abonnement : on montre le service rendu.
- Pour modifier : changez `video.html` (animation CSS, couleurs et polices de la charte), puis lancez `node rendu.js 23.5 ficheo-tiktok.mp4`. Il faut Playwright et ffmpeg.

## Refaire la version avec voix off
`DUREE=26.5 python3 sons.py && python3 voix.py VOCAL.m4a`, puis `node rendu.js 26.5 image.mp4` et ajouter `bande-son-voix.wav` avec la commande ffmpeg du haut. Les blocs de parole sont repérés dans `voix.py` (`PLACEMENT`) : à refaire pour un nouveau vocal.

## Autres tutoriels
- `plan-session-lecture/` : « Plan de session en lecture » pour les enseignants (70 s, voir son `LISEZMOI.md`).
- `abonnement/` : « S’abonner et payer » pour les enseignants (63 s, voir son `LISEZMOI.md`).
- `inscription/` : « Commencer l’essai gratuit : choisir son profil » (enseignant, directeur, conseiller ; 107 s avec voix off, voir son `LISEZMOI.md`).
- `bulletins/` : « Bulletins de notes » (un bulletin par élève, bulletin de fin d’année ; 78 s avec voix off, voir son `LISEZMOI.md`).
- `espace-directeur/` : « Débloquer votre espace directeur » (Mon école → Formule école, ou espace directeur seul ; 71 s, voir son `LISEZMOI.md`).
- `examens/` : « L’espace examens et concours » pour le service examens et concours de l'inspection (effectifs, évaluations, CEPE, écoles saisies à la main ; 88,5 s avec voix off, voir son `LISEZMOI.md`).
- `groupe-vip/` : « Rejoindre le groupe VIP WhatsApp » pour les abonnés (bouton sur l'accueil ; rappel : d'abord le nom de tous les élèves, puis imprimer la liste de classe ; 79 s avec voix off, voir son `LISEZMOI.md`).
- `aida/` : vidéo de vente « Vos fiches prêtes en quelques minutes » (méthode AIDA, sous-titres mot à mot, enseignante dessinée ; 61,5 s avec voix off, voir son `LISEZMOI.md`).
- `aida-compositions/` : vidéo de vente « Une seule saisie pour toutes les compositions » (même modèle AIDA : la classe saisie une fois, les évaluations 1 à 4, les fiches de résultats et le bilan annuel ; 55,5 s avec voix off, voir son `LISEZMOI.md`).
- `aida-deux-enseignants/` : vidéo de vente « M. Konan et M. Digbeu » (même modèle AIDA : deux enseignants de la même école, l'un à la main, l'autre avec Fichéo ; 76,5 s avec voix off, voir son `LISEZMOI.md`).
- `aida-parrainage/` : vidéo de vente « Gagnez des jours gratuits avec votre lien » (même modèle AIDA : Mon compte → Inviter des collègues → Partager sur WhatsApp ; 18 jours d'essai pour le collègue, 1 ou 2 mois gratuits pour vous ; 76,5 s avec voix off, voir son `LISEZMOI.md`).
- `parrainage-4-mois/` : « Un enseignant a déjà gagné 4 mois gratuits » (parrainage : fait réel, exemple 2 collègues à l'année = 4 mois, Mon compte → Inviter des collègues → Partager sur WhatsApp, 18 jours pour le collègue, jusqu'à 12 mois par an ; 63,5 s avec voix off, voir son `LISEZMOI.md`).
- `burkina/` : « Enseignants du Burkina Faso, finies les nuits à calculer les moyennes » (matières écrites par l'enseignant, notes, totaux, moyennes, rangs, fiche et bulletin « BURKINA FASO », WhatsApp puis « Burkina Faso » à l'inscription ; 44 s avec voix off).
- `photo-liste/` : « Photographiez votre liste d'élèves » (60 noms à taper, cahier d'appel en photo, « Photographier la liste », noms lus puis vérifiés, classe prête en 1 minute, fiches remplies, essai gratuit, WhatsApp ; 45,5 s avec voix off).
- `prochaine-etape/` : « Prochaine étape » (par où commencer ? la carte de l'accueil, étape 1 la classe, étape 2 les élèves en photo, étape 3 la première fiche, essai gratuit, WhatsApp ; 42,5 s avec voix off).
- `photos-eleves/` : « Photos des élèves » (la photo sur le bulletin, Bulletins de notes → Photos des élèves, toucher un élève et le photographier, toute la classe, impression, accord des parents, essai gratuit, WhatsApp ; 44,5 s avec voix off, élèves dessinés).
- `fiches-pnapas/` : « Fiches pratiques PNAPAS avec l'aide par l'IA » (CP–CE, français et maths, Je fais / Nous faisons / Tu fais, fiche A4, relire et corriger, WhatsApp ; 50 s, sans voix pour l'instant, texte dans `VOIX.md`).
- `avis-enseignants/` : vidéo « Les enseignants parlent de Fichéo » (avis réels publiés sur le site, mot pour mot ; où les lire : page d'accueil, « Ils utilisent Fichéo » ; 61 s sans voix, voir son `LISEZMOI.md`).
- `comment-ca-marche/` : tutoriel « Comment marche Fichéo » (5 étapes : s'inscrire, créer sa classe, saisir les notes, fiches PNAPAS, imprimer ; sans connexion ; 67,9 s avec voix off, voir son `LISEZMOI.md`).
- `ce-que-fait-ficheo/` : « Ce que Fichéo fait pour vous » (7 points : la classe, les notes, les fiches PNAPAS, le registre d'appel, les documents de la classe, imprimer, sans connexion ; 78,7 s avec voix off, voir son `LISEZMOI.md`).
- `registre-appel/` : tutoriel « Le registre d'appel » (ouvrir Présences, faire l'appel matin / après-midi, chiffres du mois, motif, jours sans classe, fiche du mois A4 paysage, imprimer ; 97,9 s sans voix pour l'instant, texte dans son `VOIX.md`).
- `aide-ia/` : tutoriel « L'aide par l'IA » (fiche de leçon du CM1 et du CM2 : en-tête rempli par Fichéo, bouton « Remplir avec l'aide de l'IA », habiletés, situation et déroulement proposés, relire et corriger, fiche A4, abonnés, 5 par jour ; 62,8 s avec voix off, voir son `LISEZMOI.md`).
- `aida-pnapas/` : vidéo de vente « Fiches pratiques PNAPAS » (méthode AIDA : la soirée à écrire la fiche → sur le téléphone, séquence du guide, exploitation de texte, aide par l'IA → fiche A4 à votre nom en quelques minutes, plus de nuits blanches → 14 jours gratuits, WhatsApp ; 75,8 s, sans voix pour l'instant, texte dans son `VOIX.md`).
- `promo-7-janvier/` : vidéo publicitaire « Abonnez-vous avant le 7 janvier » (prix réduit sans montant, fiches de leçon + IA comprises pour les premiers abonnés, toutes les fonctionnalités, Abonnement / WhatsApp). 54 s, avec voix off. À retirer à partir du 7 janvier 2027.
- `tutoriel-pnapas/` : tutoriel « Les fiches pratiques PNAPAS » (Ma classe → Fiches pratiques PNAPAS, CP1–CE2, français et maths ; nouvelle fiche ; exploitation de texte : vocabulaire ou orthographe, grammaire ou conjugaison ; thème, séquence du guide, support, Fiche N° ; aide par l'IA (abonnés) ; fiche A4 avec DRENA, IEPP, école et nom ; 94,5 s avec voix off, voir son `LISEZMOI.md`). Remplace `fiches-pnapas/`.
- `fiches-lecon/` : tutoriel « Les fiches de leçon » (CM1 et CM2 : nouvelle fiche, en-tête et leçon du guide remplis par Fichéo, séance, matériel, durée, habiletés, situation, déroulement, enregistré sans connexion, fiche A4 ; 76,6 s avec voix off, voir son `LISEZMOI.md`).
- `formule-lecons/` : tutoriel « La formule Fiches de leçon + IA » (fiches APC du CP1 au CM2, hors français et maths au CP et au CE ; à partir du 7 janvier : débloquer, choisir la formule, payer sans prélèvement automatique, 30 jours : fiches du mois (7 jours de marge) + IA 5 par jour, fiche à l'unité, essai : une fiche par matière, abonnés avant le 7 janvier gardés jusqu'au 31 août ; 77,8 s, nouvelle voix à recevoir, voir son `LISEZMOI.md`).
- `assistant-ia/` : tutoriel « L'assistant Fichéo » (bouton Aide, question toute prête ou écrite, réponse, 20 questions par jour, WhatsApp pour l'équipe, Mon compte).
- `code-ecole/` : tutoriel directeurs « Le code de votre école » (partager le code, l'enseignant demande à rejoindre, accepter, pourquoi le tableau de bord est fermé, vérification par 2 enseignants ou par l'équipe Fichéo).
- `tout-ficheo/` : « Tout ce que fait Fichéo » (toutes les fonctionnalités par profil, sans administration ni paiements, essai 14 / 18 jours).
- `promo-fiches-ia/` : vidéo promo AIDA « Fiches de leçon + IA : abonnez-vous jusqu'au 6 janvier 2027 » (réservé aux abonnés, inclus jusqu'au 31 août pour les abonnés à l'année avant le 7 janvier, ensuite option payante au mois ou à la fiche, déjà abonnés : déjà inclus, partager ; 74,4 s avec voix off ; voir son `LISEZMOI.md`).

## Règle pour les tutoriels (depuis le 18/12/2026)
Les vidéos tutoriels sont publiées d'abord sur TikTok, puis sur les autres réseaux : la voix off (`VOIX.md`) se termine par « Abonnez-vous » et l'écran de fin affiche « Abonnez-vous ! ».
Slogan de fin de toutes les vidéos (choisi le 18/12/2026) : « Fichéo, toute l'école dans un seul outil. » Il est dit dans la voix off et affiché sous le logo, avant « Abonnez-vous ».
- `parents/` : « Partagez le suivi avec les parents » (Classe → Parents d'élèves, un code par élève envoyé sur WhatsApp ou imprimé, le parent tape le code, l'enseignant accepte et choisit les évaluations à montrer, le parent voit seulement son enfant ; 51,5 s, avec voix off).
- `absences-parents/` : « Le parent signale une absence » (le parent envoie jour, moment et motif ; l'enseignant le voit dans l'appel du jour et touche « Marquer absent » ; 48 s, avec voix off).
- `ficheo-en-bref/` : « Fichéo en bref » (les points de la carte « Ce que Fichéo fait pour vous » : liste photographiée, appel, moyennes et bulletins, PNAPAS, leçons APC, parents, sans connexion ; 49 s, avec voix off).
- `premiere-fiche/` : « Votre première fiche » (relance des enseignants qui ont des élèves mais n'ont rien imprimé ; 37 s, avec voix off).
- `ia-avant-7-janvier/` : vidéo courte « L'IA toute l'année : abonnez-vous avant le 7 janvier » (aujourd'hui comprise dans l'année, dès le 7 janvier au mois ; 38,7 s avec voix off ; à ne plus diffuser à partir du 7 janvier, voir son `LISEZMOI.md`).
- `prescolaire/` : « Fichéo pour le préscolaire » (PS, MS, GS : fiches de préparation, évaluation acquis / en cours / non acquis, livret de l'enfant, appel ; fin : essai gratuit de 14 jours, lien dans la bio ; 71,7 s avec voix off, voir son `LISEZMOI.md`).
- `direction-prescolaire/` : « Espace directeur du préscolaire » (école « Préscolaire », code, enseignants, tableau de bord acquis / en cours / non acquis, aucun nom d'enfant ; 57,1 s avec voix off, voir son `LISEZMOI.md`).
- `livret-enfant/` : « Le livret de l'enfant » (préscolaire : évaluation A / EC / NA, livret rempli tout seul, appréciation, une page par enfant à remettre aux parents ; 48,9 s avec voix off, voir son `LISEZMOI.md`).
- `liste-personnel/` : « Liste du personnel » (le directeur tape ses enseignants, les invite sur WhatsApp, ils rejoignent d'un geste, liste en A4 ; 57,6 s avec voix off, voir son `LISEZMOI.md`).
- `benin/` : « Inscription au Bénin » (choisir « Bénin », numéro et circonscription scolaire, notes et moyennes, bulletin de la République du Bénin, modèles de fiches sur WhatsApp ; 49,1 s avec voix off, voir son `LISEZMOI.md`).
- `admin-facebook/` : tutoriel **privé** « Publier sur Facebook depuis l'admin » (à ne pas publier ; voix off à recevoir, voir son `LISEZMOI.md`).
- `deux-facons/` : tutoriel « Deux façons de créer votre fiche » (« Demandez votre fiche » : une phrase, Fichéo trouve la leçon et l'IA remplit tout ; « Nouvelle fiche pratique PNAPAS » : tout choisir soi-même, IA si on veut ; relire et cocher les 5 parties avant d'imprimer ; 71 s avec voix off, voir son `LISEZMOI.md`).
- `bonne-annee-2027/` : « Bonne année 2027 » (vœux aux enseignants du primaire, compte à rebours, feux d'artifice, slogan « En 2027, préparez moins, enseignez plus », Abonnez-vous, lien dans la bio ; 28 s avec voix off).
- `pretes-trimestre/` : « Fiches toutes prêtes au trimestre » (nouvelle formule du 01/01/2027, sans prix, avec les abonnés d'avant le 7 janvier et l'essai gratuit ; 44 s avec voix off, texte dans `VOIX.md` ; ne plus publier après le 31 mai 2027).
- `fiches-preconcues/` : « Fiches préconçues » (promotion des fiches toutes prêtes, commence par « Enseignant du primaire. Vous l'avez demandé, Fichéo l'a fait. » ; 40,5 s avec voix off ; ne plus publier après le 31 mai 2027).
- `essai-imprimer/` : tutoriel « Imprimer une fiche préconçue pendant l'essai » (bouton « Imprimer » des fiches toutes prêtes, une par matière ; 43,9 s avec voix off).
- `pretes-tutoriel/` : tutoriel « La formule Fiches toutes prêtes au trimestre » (voir la formule, payer, imprimer tout le mois ; 54.2 s avec voix off).
- `lecture-sn/` : tutoriel « Votre fiche de lecture CI-CP » pour l'enseignant du Sénégal (61.6 s avec voix off), avec l'invitation à devenir ambassadeur.
- `reflexion-reprise/` : TikTok « Votre fiche de réflexion prête pour la reprise » (02/01/2027, 34,6 s), script de la tâche du matin.
- `reflexion-tuto/` : tutoriel « La fiche de réflexion hebdomadaire » (02/01/2027, 56,7 s, avec voix).
- `senegal-espace/` : TikTok « Les fiches du Sénégal » (fiches de leçon et de lecture), captures fictives, 02/01/2027.
- `togo-espace/` : TikTok « L'espace du Togo » (notes par trimestre, bulletins, examens blancs du CEPD), captures fictives, 02/01/2027. Voix reçue le 02/01/2027 : `ficheo-espace-togo.mp4` (37,7 s).
- `rentree-appel/` : publicité TikTok « Rentrée du 4 janvier : le registre d'appel » (49 s, avec des zooms du registre), captures de `registre-appel/`, 02/01/2027. En attente de la voix.
