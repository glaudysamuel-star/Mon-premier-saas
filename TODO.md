# TODO — Fichéo

## En cours
- [x] Phase 0 — questions
- [x] Phase 1 — recherche (RECHERCHE.md), validée
- [x] Phase 2 — cahier des charges, validé
- [x] Phase 3 — architecture, validée
- [x] Phase 4 — design, validé
- [x] Phase 5 — développement
  - [x] 5.1 Site public (sur la branche, pas encore en ligne)
  - [x] 5.2 Comptes (WhatsApp, CGU, essai) — sur la branche
  - [x] 5.3–5.4 Verrou d'impression, filigrane, mention d'essai — sur la branche
  - [x] 5.5 Mon compte (statut, paiements, coordonnées, export, suppression) — sur la branche
  - [x] 5.6 Paiement SasPay (imitation locale testée, 36/36) — sur la branche
    - [x] Mis en ligne (branche main) le 13/12/2026, paiement en mode test réservé aux admins
    - [ ] Côté propriétaire : MASTER_KEY, SUPERADMIN_EMAIL, APP_URL dans Cloudflare (étapes dans /admin/)
    - [ ] Test avec la vraie sandbox SasPay (clé sk_test_ collée dans /admin/ après mise en ligne), dont `webhook.test`
    - [ ] Vérifier en sandbox que `GET /transactions/{id}/` et le webhook donnent bien `network_code` / `data.id` comme dans la doc
  - [x] 5.7 Admin : vue d'ensemble, utilisateurs (jours, suspension, CSV), paiements (filtres, remboursé, CSV), offres, réglages (WhatsApp, email), journaux (actions, webhooks, erreurs) — testé 62/62 en local
    - [ ] Plus tard : réglages SEO, textes légaux et connexion Google dans l'admin (aujourd'hui dans les pages du site)
    - [ ] Si un prix ou le numéro WhatsApp change : mettre à jour aussi les pages publiques (site/build.py)
- [x] Phase 6 — tests : 245/245 en local (`bash tests/lancer.sh`), bilan dans TESTS.md
  - [ ] Côté propriétaire : les 6 vérifications à la main de TESTS.md (téléphone, Orange Money ou MTN réel)
- [x] Phase 7 — mise en ligne : GUIDE_MISE_EN_LIGNE.md (hébergement, base, sauvegardes, HTTPS, domaine, liste de contrôle) et GUIDE_ADMIN.md ; bouton « Télécharger la sauvegarde » (super-admin)
  - [ ] Côté propriétaire : cocher la liste de contrôle de GUIDE_MISE_EN_LIGNE.md (2 étapes Cloudflare/GitHub/SasPay — Google fait le 14/12/2026, pages légales, ARTCI, paiement Orange Money ou MTN)
  - [x] 1ʳᵉ sauvegarde téléchargée et rangée dans Google Drive (14/12/2026)
  - [ ] Sauvegarde mensuelle : prochaine vers le 14/01/2027
  - [ ] Plus tard : offre Workers Paid (5 $/mois) dès les premiers revenus réguliers (Time Travel 30 jours, plus de temps de calcul)
  - [ ] Plus tard : nom de domaine (APP_URL, origines Google, webhooks SasPay, SITE_URL de site/build.py, renvoi des pages publiques seulement)
  - [ ] Plus tard : pixel publicitaire avec bandeau d'accord, avant toute campagne

- [x] Installation sur l'écran d'accueil : carte « Installer Fichéo », bouton dans Mon compte, page `/installer`, icônes PNG (14/12/2026)
  - [ ] Côté propriétaire : essayer le bouton sur un vrai Android (Chrome) et un vrai iPhone (Safari)
  - [ ] Plus tard : Play Store (emballage de l'appli web) après le nom de domaine et la vérification des règles de paiement de Google ; App Store en dernier

- [x] Admin : encadré « Contacter » (WhatsApp et email préremplis selon le statut) — 14/12/2026

- [x] Parrainage : lien personnel dans Mon compte, essai de 7 jours pour l'invité, 1 mois (2 pour l'année) au parrain après paiement confirmé, plafond, onglet admin — 14/12/2026
  - [ ] Côté propriétaire : relire l'article 4 des CGU (parrainage) ; ajuster les règles dans l'admin si besoin
  - [ ] Plus tard, si demandé : commission en argent (liste des commissions à payer à la main, retraits SasPay impossibles sans IP fixe)

- [x] Fiches imprimées : polices intégrées (Arimo et Tinos, comme Arial et Times New Roman), même si le téléphone a une police fantaisie ; fiche ASER sur une seule feuille A4 — 14/12/2026
  - [ ] Côté propriétaire : demander au testeur de rouvrir Fichéo (connecté à internet une fois) et de réimprimer la fiche ASER

- [ ] Nouvelle version « application complète » (étude du concurrent HDM : ETUDE_CONCURRENT.md) — en attente des décisions : modules, documents officiels, abonnement, slogan
  - [x] Cahier des charges version 2 écrit (CAHIER_DES_CHARGES_V2.md) et validé le 14/12/2026
  - [x] Étape 1 : niveau de la classe, matricule et date de naissance des élèves
  - [x] Étape 2 : module Notes et moyennes (CP1 à CM2)
  - [ ] Côté propriétaire : faire vérifier les barèmes (`BAREMES` dans `public/app/notes.js`) par un enseignant de chaque niveau avant l’annonce
  - [x] Étape 3 : offres Année scolaire 2 500 F et carnet de 10 fiches 500 F, essai 14 jours, nouvel essai pour les inscrits (15/12/2026, en ligne avec l'étape 4)
  - [ ] Côté propriétaire : après la mise en ligne, payer un carnet de 500 F en réel et vérifier l'impression avec le carnet
  - [x] Étape 4 : nouveau site et slogan « Moins de paperasse, plus de temps pour vos élèves. » (15/12/2026, en ligne avec l'étape 3)
  - [ ] Côté propriétaire : s'assurer d'avoir le droit d'utiliser la photo de l'enseignante de l'accueil (accord écrit si c'est une vraie personne, licence si elle vient d'une banque d'images)
  - [ ] Côté propriétaire : partager le lien du site dans un groupe WhatsApp pour vérifier la nouvelle image d'aperçu (WhatsApp garde parfois l'ancienne quelques jours)
- [ ] Version 3 : trois profils (CAHIER_DES_CHARGES.md, choix du 15/12/2026)
  - [x] Cahier des charges version 3 écrit (15/12/2026)
  - [x] Étape 1 : profils (enseignant, directeur, conseiller), écoles, code d'école, demandes, vérification par 2 enseignants, admin « Écoles » (15/12/2026, en ligne avec l'étape 2)
  - [x] Étape 2 : tableau de bord du directeur (chiffres par classe et par niveau, calculés par le serveur ; écoles vérifiées seulement), fiche « Résultats de l'école » (15/12/2026, en ligne avec l'étape 1)
  - [ ] Côté propriétaire : faire valider la fiche « Résultats de l'école » par un directeur (colonnes, titre), et demander s'il existe un modèle officiel de l'IEPP
  - [ ] Côté propriétaire : essayer avec un vrai directeur et 2 enseignants (création de l'école, code envoyé sur WhatsApp, demandes, tableau de bord)
  - [x] Étape 3 : bilan de fin d'année : décision par élève (admis, redouble, abandon, exclu), vue « Fin d'année » du tableau de bord, fiche sur le modèle de l'IEPP Divo 3 (15/12/2026)
  - [x] Côté propriétaire : photo du modèle « Bilan de fin d'année » (reçue le 15/12/2026)
  - [ ] Côté propriétaire : faire confirmer par un directeur les calculs du bilan de fin d'année (présents = effectif − abandons ; % admis, redoublants et exclus sur les présents ; un exclu compte dans les présents)
  - [x] Étape 4 : formule école (2 000 F par classe, au moins 3 classes, espace directeur inclus) et espace directeur seul (5 000 F), payés depuis Mon école ; tarifs, FAQ et CGV à jour (15/12/2026)
  - [ ] Côté propriétaire : faire un vrai paiement de formule école (3 classes) et vérifier que chaque enseignant voit son année scolaire
  - [ ] Côté propriétaire : faire relire par un juriste les nouveaux articles des CGV (formule école, espace directeur)
  - [x] Étape 5, partie 1 : secteur du conseiller (code SC-XXXXXX), rattachement des écoles par leur directeur, secteur reconnu à 2 écoles vérifiées, tableau de bord de chaque école vérifiée, fiches de l'école imprimables gratuitement (15/12/2026)
  - [x] Étape 5, partie 2 : bulletins du conseiller, au choix : inspection pédagogique noté sur 100 (modèle IEPP Divo 3) et visite de classe (TB à Insf.), remplis sur le téléphone, imprimés en A4 (15/12/2026)
  - [x] Côté propriétaire : bulletins authentiques de l'IEPP Divo 3 reçus le 15/12/2026 (inspection pédagogique ; développement de compétences, recto seulement)
  - [x] Côté propriétaire : verso du « Bulletin de visite de classe : développement de compétences » reçu ; 3e modèle ajouté (15/12/2026)
  - [ ] Côté propriétaire : faire confirmer par un conseiller le sens des colonnes NA et INEX (le modèle ne les explique pas)
  - [ ] Côté propriétaire : faire essayer le bulletin d'inspection à un vrai conseiller (notes, totaux, impression A4)
  - [x] Côté propriétaire : photos reçues le 15/12/2026 (bulletin de visite primaire, page 1 coupée ; modèle du secondaire ; fiche APC non officielle), retranscrites dans MODELES_CONSEILLER.md
  - [ ] Côté propriétaire : photo de la fin de la page 1 et de la page 2 du bulletin de visite du primaire (modèle 2018-2019)
  - [ ] Côté propriétaire : dire si la fiche APC est pour les enseignants, le conseiller, ou les deux
  - [ ] Côté propriétaire : essayer avec un vrai conseiller et 2 écoles (code du secteur envoyé sur WhatsApp aux directeurs)
  - [ ] Plus tard, si besoin : reconnaître un secteur à la main depuis l'admin (comme pour les écoles)
- [x] Polices de la marque servies par Fichéo (plus de Google Fonts), aussi hors connexion (15/12/2026)
- [x] Vidéo tutoriel « fiche de résultats » (classe fictive de 45 élèves, sous-titres) : `charte/captures/videos/tutoriel-fiche-resultats.mp4` (15/12/2026)
  - [ ] Côté propriétaire : générer la voix off avec le texte de `charte/captures/VOIX-TUTORIEL.md`, puis l'envoyer pour le montage
- [x] Avis des utilisateurs : proposé après la première impression, relu dans l'admin (onglet Avis), affiché sur la page d'accueil avec l'accord de l'auteur (15/12/2026)
  - [ ] Côté propriétaire : relire et publier les premiers avis (Admin → Avis → À relire)
- [x] Un compte par enseignant : 2 classes par année scolaire, nom de la première classe fixé sur toutes les fiches, réglable dans l'admin (15/12/2026)
  - [ ] Côté propriétaire : regarder dans l'admin les comptes qui ont plus de 2 classes cette année (vrai double flux ou partage du compte ?)
- [x] Vidéo pour les conseillers pédagogiques (charte/video/conseillers, 90 s, sans voix) et texte de la voix off (15/12/2026)
  - [ ] Côté propriétaire : enregistrer la voix off (VOIX.md) et l'envoyer pour le montage final
- [x] Groupes d'EPS : groupes équilibrés filles / garçons, ajustés à la main, noms des groupes, fiche A4 (15/12/2026)
  - [ ] Côté propriétaire : faire essayer à un enseignant (nombre de groupes habituel, faut-il un capitaine ou une couleur par groupe sur la fiche ?)
- [x] Scolarité des élèves : RED / NON RED, Sco-Clas, Sco-Total dans les détails de l'élève (définitions du propriétaire, 15/12/2026)
- [ ] Suite des modules vus chez le concurrent : présences (photo du registre d'appel), tableau récapitulatif officiel (photo), bulletin individuel (photo), répartition mensuelle (progressions officielles)

## Bloqué / à faire de votre côté
- [x] SasPay : frais « Déduits » réglés (sandbox et réel), vérifié par le paiement réel du 14/12/2026. Ancienne note : Sinon SasPay ignore DEDUCTED et ajoute ses frais au prix (test du 13/12/2026 : 1 000 F + 53 F de frais = 1 053 F débités).
- [ ] Ajouter `CONTACT_EMAIL` (Text) dans Cloudflare pour afficher l'email de contact sur les pages
- [ ] Informations légales (passages surlignés dans mentions légales, CGV, confidentialité ; déclaration ARTCI)
- [ ] Faire relire CGU, CGV et confidentialité par un juriste
- [ ] Informations légales pour les mentions légales et les CGV (nom ou raison sociale, adresse, RCCM s'il existe).
- [ ] Photos des parties 2 officielles de la fiche de réflexion (autres niveaux et matières).
- [ ] Plus tard : nom de domaine (ficheo.com), puis activation des emails.
