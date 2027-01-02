# DECISIONS — Fichéo

Les choix faits et pourquoi. Les plus récents en bas.

## Avant le Prompt 2 (déjà en ligne)
- **Hébergement** : Cloudflare Workers (gratuit), base D1, adresse ficheo.glaudysamuel.workers.dev.
- **Connexion** : Google uniquement. Pas de mot de passe, donc aucun mot de passe à stocker.
- **Hors ligne d'abord** : les données sont sur le téléphone puis synchronisées (le plus récent gagne).
- **Fiches imprimées** en noir et blanc, A4 portrait, à l'identique du canevas officiel, sans logo Fichéo.
- **Fiche de réflexion** : une seule fiche pour tous les niveaux (CP1 à CE2) et toutes les matières. La partie 2 (domaines et rubriques) est écrite par le maître et reprise d'une semaine à l'autre.

## Phase 0 — réponses du 13/12/2026
| # | Question | Choix |
|---|---|---|
| 1 | Début de l'essai de 3 jours | À l'inscription |
| 2 | Fiches imprimées pendant l'essai | Mention en bas : « Imprimé avec Fichéo – essai gratuit » |
| 3 | Après l'essai sans abonnement | Saisie et aperçu (filigrane) possibles, impression bloquée |
| 4 | Renouvellement | Pass 30 jours (1 000 F) ou 1 an (10 000 F), sans prélèvement automatique, rappel 3 jours avant la fin |
| 5 | Protection | Impression bloquée dans l'application et aperçu avec filigrane (pas de PDF côté serveur) |
| 6 | Hors connexion | Un abonné peut imprimer jusqu'à la date de fin enregistrée sur son téléphone |
| 7 | Numéro WhatsApp | Obligatoire à l'inscription, sans code de vérification |
| 8 | Messages automatiques | Emails automatiques + boutons WhatsApp support ; WhatsApp automatique plus tard |
| 9 | Nom de domaine | Pas pour l'instant |
| 10 | SasPay | Compte marchand déjà vérifié |

## Décisions prises par moi (détails mineurs)
- **Emails (8a et 9c)** : sans nom de domaine, un service d'envoi ne peut pas envoyer d'emails fiables. Tant qu'il n'y a pas de domaine, **pas d'email automatique**. Les rappels se font **dans l'application** (bandeau « Votre abonnement finit dans 3 jours ») et le support passe par WhatsApp (0565107155). Les emails seront activés dès l'achat d'un domaine, sans changer le reste.
- **Un seul abonnement par maître**, valable pour toutes ses classes.
- **« 1 an » = 365 jours** ; **« 1 mois » = 30 jours**. Un nouveau pass acheté avant la fin **s'ajoute** à la date de fin (pas de jours perdus).
- **Pays par défaut** : Côte d'Ivoire (CI), devise XOF. Loi applicable : loi n° 2013-450 (ARTCI).
- **Nom officiel du programme** : PNAPAS = Programme National d'Amélioration des Premiers Apprentissages Scolaires (documents DPFC). Charte corrigée.
- **Première version de l'admin réduite** : utilisateurs, paiements, offres, réglages paiement. Les pixels publicitaires viendront avant les premières publicités.
- **Pas d'IA** dans la première version (voir RECHERCHE.md).

## Phase 2 — réponses du 13/12/2026 (cahier des charges validé)
- **Remboursement** : seulement en cas de double paiement, ou d'argent débité sans activation possible. Demande par WhatsApp sous 7 jours.
- **Offre annuelle** affichée « 1 an – 10 000 F (2 mois offerts) ».
- **Comptes déjà créés** : leur essai de 3 jours commence le jour de la mise en ligne du paiement.
- **Mention d'essai** en bas des fiches : « Imprimé avec Fichéo – essai gratuit ».

## Phase 3 — architecture (proposée)
- Cloudflare Workers + D1 + JavaScript sans framework (voir ARCHITECTURE.md).
- Variables hors admin : DB, MASTER_KEY (secret), APP_URL, SUPERADMIN_EMAIL. Tout le reste dans l'admin.
- `MASTER_KEY` fabriquée sur le téléphone de l'admin (page « Première installation »), jamais transmise par le chat.
- Sauvegarde : Time Travel D1 (7 jours) + export mensuel depuis l'admin.

## Phase 5.1 — site public
- Pages publiques fabriquées par `site/build.py` (en-tête et pied de page communs, sitemap et robots.txt automatiques).
- **Email de contact** : pas écrit dans le code. Il vient de la variable `CONTACT_EMAIL` (puis de l'admin) et s'affiche via `/site.js`.
- **Pas de bandeau cookies pour l'instant** : seul le cookie de connexion (indispensable) est utilisé. Le bandeau arrivera avec les pixels (V2).
- **Témoignages** (remplacé le 15/12/2026 par les avis réels, voir « Avis des utilisateurs ») : emplacement prévu mais masqué (commentaire dans `site/pages/index.html`) jusqu'aux premiers avis réels.
- **En-têtes de sécurité** (CSP, X-Frame-Options…) dans `public/_headers` ; page 404 de Fichéo via `not_found_handling`.
- Le site public n'est **pas encore mis en ligne** : il annonce l'essai et les prix, à publier en même temps que le paiement.

## Phase 5.2 — comptes
- **L'essai démarre à la fin de l'écran « Bienvenue »** (WhatsApp + CGU), pas à la simple connexion Google. Les comptes déjà créés passent par cet écran à leur prochaine visite : leur essai démarre donc après la mise en ligne (choix 3a).
- **Numéro WhatsApp** : 10 chiffres commençant par 01, 05 ou 07 (avec ou sans +225), enregistré au format +225XXXXXXXXXX. Pas de code de vérification (choix 7a).
- **Email** : vérifié par Google. Le super-admin est le compte dont l'email (vérifié) est égal à `SUPERADMIN_EMAIL`.
- **Pas de mot de passe** (connexion Google uniquement) : pas de « mot de passe oublié ». Protection anti-robots assurée par Google ; Cloudflare Turnstile pourra être ajouté depuis l'admin si des abus apparaissent.
- **Limites de tentatives** : 20 connexions par 10 min par adresse IP, 10 envois d'inscription par 10 min par compte, 600 synchronisations par 10 min par compte.
- **Les droits d'impression voyagent avec chaque synchronisation** (`acces` dans /api/me et /api/classes) et sont gardés sur le téléphone pour le hors ligne.
- **Salutation avec le nom complet** (« Bonjour KOUAMÉ Awa ») car le nom de famille vient souvent en premier.

## Phase 5.3–5.4 — verrou d'impression
- **Une seule règle pour les 3 fiches** (`porteImpression` dans app.js) : imprimer, imprimer avec la mention d'essai, ou verrouiller.
- **Mention d'essai** imprimée dans la marge du bas de la page (`@page @bottom-center`), donc sans déplacer le tableau ni ajouter de page. Les vieux navigateurs (Chrome antérieur à la version 131) peuvent ne pas l'afficher : c'est accepté, la mention n'est pas une protection.
- **Verrouillé** : filigrane « APERÇU – FICHÉO » sur l'aperçu, bouton « Débloquer l'impression » vers #/abonnement, impression forcée (menu du navigateur) remplacée par « Abonnez-vous pour imprimer cette fiche », clic long, copie et glisser désactivés sur l'aperçu.
- **Horloge** : le téléphone garde l'heure du serveur ; hors ligne, si l'heure recule de plus d'1 h par rapport à la dernière heure constatée, l'impression est bloquée jusqu'au retour du réseau. Dès que le serveur répond, son heure fait foi (un téléphone avancé par erreur n'est pas bloqué).
- **Journal des impressions** (`/api/impressions`) : statistique seulement, n'empêche jamais d'imprimer hors ligne.
- **Limite honnête** : le verrou est dans l'application (choix 5A). Une personne très habile peut le contourner ; le filigrane et le prix bas en limitent l'intérêt.

## Phase 5.5 — Mon compte
- **Écran #/compte** (menu → « Mon compte ») : statut et date de fin, bouton S'abonner/Prolonger, liste des paiements, nom et WhatsApp modifiables (mêmes règles qu'à l'inscription, contrôlées par le serveur), email Google en lecture seule, aide WhatsApp.
- **Export** (`GET /api/me/export`) : un fichier JSON avec compte, classes (élèves et fiches compris), paiements et impressions. Limité à 10 par heure.
- **Suppression** (`DELETE /api/me`) : il faut taper SUPPRIMER. Classes, élèves, fiches, sessions et compte sont effacés ; les commandes restent pour la comptabilité mais sans lien avec la personne (identifiant remplacé par une empreinte). Un abonnement en cours est perdu, sans remboursement (annoncé avant la confirmation).
- **Pas de second essai gratuit** : une empreinte non réversible du compte Google (SHA-256) est gardée après suppression ; si le même compte se réinscrit, son essai est déjà terminé. Mentionné dans la politique de confidentialité.
- **Tables de paiement créées dès maintenant** (`offres`, `commandes`, `droits`) pour que la suppression et l'historique soient prêts ; elles seront remplies à l'étape 5.6.

## Phase 5.6 — Paiement SasPay
- **Documentation officielle lue en entier** (llms-full.txt, openapi.json, skill, agents-md) avant d'écrire le code. Règles copiées dans `AGENTS.md` (+ `CLAUDE.md` qui l'importe) ; guide officiel rangé dans `.claude/skills/saspay-integration/`.
- **Checkout hébergé** (`POST /checkout-sessions/`) : l'enseignant choisit Wave, Orange Money, MTN, Moov ou carte sur la page SasPay. Montant en chaîne décimale (`"1000.00"`), devise XOF, pays CI, `metadata {order_id, user_id}`, `return_url = /app/?paiement=<commande>`.
- **Frais payés par Fichéo** (`DEDUCTED`, choix 1a) : l'enseignant paie exactement le prix affiché. Effectif seulement si l'option « Autoriser le choix du mode de frais par l'API » est activée chez SasPay ; sinon le réglage du compte SasPay s'applique.
- **Accès accordé seulement sur preuve** : statut de session (`GET /checkout-sessions/{id}/status/`) puis `GET /payments/{transaction_id}/verify/` = `SUCCESS`. Une seule fois par commande (contrainte `UNIQUE` sur `droits.commande_id`). Un nouvel achat s'ajoute à la fin de l'abonnement en cours.
- **Trois chemins de vérification** : retour de l'enseignant (l'app interroge le serveur toutes les 3 s puis 15 s), webhook, et tâche planifiée toutes les 10 minutes (commandes de moins de 72 h). Après 72 h sans paiement, la commande est close.
- **Webhooks** : une adresse par mode (`/api/saspay/webhook/sandbox` et `/live`), chacune avec son secret. Signature HMAC-SHA256 vérifiée sur le corps brut, refus au-delà de 300 s, comparaison en temps constant. Le webhook **ne fait que déclencher une vérification** : il n'accorde jamais l'accès à lui seul. Comme il ne contient pas `metadata`, la commande est retrouvée par l'identifiant de transaction, sinon en interrogeant les sessions en attente.
- **Double appui** : SasPay ne gère pas `Idempotency-Key` sur les sessions ; une commande en attente de moins de 30 min pour la même formule est réutilisée.
- **Échec** : SasPay ne ramène pas l'enseignant sur Fichéo après un échec. L'app garde la commande en cours sur le téléphone, affiche « Un paiement est en cours de vérification » sur l'accueil, et propose « Reprendre le paiement » ou « Choisir une autre formule ».
- **Mode test réservé aux admins** : tant que le mode est « test », seuls les administrateurs voient le bouton Payer ; les enseignants voient « Paiement bientôt disponible ». Personne ne paie « pour de faux ».
- **Mode réel** : impossible sans clé `sk_live_` et secret du webhook réel enregistrés, et après une confirmation. Seul le super-admin modifie ces réglages ; chaque modification est écrite dans `journal_admin` (sans aucun secret).
- **Secrets** : clés et secrets webhook chiffrés en AES-GCM avec `MASTER_KEY` (le nom du réglage sert de donnée associée), jamais renvoyés au navigateur (affichage `sk_test_••••wxyz`), jamais dans les journaux. `MASTER_KEY` est fabriquée sur l'appareil de l'admin (page « Première installation »).
- **Facture SasPay** : PDF récupéré par le serveur (`GET /transactions/{id}/invoice/`), seulement pour une commande payée et pour son propriétaire.
- **Admin minimal en 5.6** : onglets Paiement et Commandes (avec bouton « Vérifier »). Le reste de l'admin arrive en 5.7.
- **Limite honnête des tests** : la clé de test n'a pas pu être transmise à cette session de développement. Le parcours complet a été testé avec une imitation locale de SasPay qui suit la spécification officielle (36 vérifications). Le test avec la vraie sandbox se fera depuis `/admin/` une fois en ligne.
- **Secret du webhook** : le tableau de bord SasPay demande de saisir soi-même le nouveau secret (« Changer le secret »). L'admin Fichéo propose donc « Générer un secret » (32 octets aléatoires fabriqués sur l'appareil, préfixe whsec_), copié automatiquement, à coller dans SasPay puis à enregistrer dans Fichéo.

## 13/12/2026 — Premiers paiements de test réels (sandbox SasPay)
- Paiement réussi (numéro finissant par 0) : accès accordé, commande payée. Paiement refusé (finissant par 1) : aucun accès, commande en attente, SasPay laisse l'enseignant réessayer sur la même page.
- Frais : SasPay ignore `fee_charge_mode` si l'option « Autoriser le choix du mode de frais par l'API » n'est pas activée. Le mode « Déduits » a été choisi dans le compte SasPay sandbox (à refaire en réel).
- Webhook `transaction.failed` : SasPay ne relie pas toujours la tentative échouée à la session, d'où « commande_introuvable ». La commande est maintenant retrouvée par la description de la transaction (champ `description` de `GET /transactions/{id}/`, qui contient le numéro de commande). Le webhook ne fait toujours que déclencher une vérification.
- Écran d'abonnement : « Chargement… » puis « Réessayer » sur connexion lente, au lieu d'un faux « bientôt disponible ». Admin sur téléphone : tableaux en cartes.

## 14/12/2026 — Pages de paiement valables 1 heure
- Après le passage en réel, le bandeau « paiement en cours » renvoyait vers une ancienne page de test expirée. Désormais : `expires_at` = 1 heure à la création de la session (champ documenté de `POST /checkout-sessions/` ; si SasPay le refusait en 400/422, on réessaie une fois sans lui).
- « Reprendre le paiement » n'est proposé que pour une commande de moins d'une heure ET du mode actif. Sinon l'app affiche « Paiement non terminé » avec « Payer à nouveau », et retire le bandeau. La tâche planifiée continue de vérifier ces commandes pendant 72 h : un paiement validé tard donne quand même l'accès.
- Webhook réel : enregistrer le secret dans Fichéo AVANT de créer le webhook dans SasPay (SasPay teste l'adresse à la création, et Fichéo répond 503 tant que le secret manque).

## 14/12/2026 — Paiement réel validé
- Premier paiement réel (1 mois, Wave) : l'enseignant a payé 1 000 F, le solde SasPay a reçu 961 F (39 F de frais déduits). Commande payée, accès de 30 jours, webhook réel `transaction.success` à signature valide.
- Constaté : à la création d'un webhook, SasPay envoie un événement `webhook.ping` (absent du catalogue de la doc). Fichéo l'enregistre simplement comme reçu, sans autre action.

## 14/12/2026 — Étape 5.7 : l'administration
- Écrans : Vue d'ensemble, Utilisateurs, Paiements, Offres, SasPay, Réglages, Journaux. Code serveur dans `src/admin.js`.
- Chiffre d'affaires : paiements RÉELS seulement (les tests ne comptent pas), « brut » = prix payé par l'enseignant, « reçu » = net SasPay après frais. Jours comptés à l'heure d'Abidjan (UTC).
- Ajout de jours : 1 à 3650 jours, motif obligatoire, ajoutés à la fin de l'accès en cours ; enregistré comme période « manuel » avec l'admin et le motif.
- Suspension : motif obligatoire ; impossible de suspendre son propre compte ou le super-admin. Le compte suspendu se connecte et exporte ses données, mais n'imprime ni ne paie.
- « Marquer remboursé » : seulement une commande payée, une seule fois, motif obligatoire, à faire APRÈS le remboursement dans SasPay. La durée achetée est retirée de la date de fin d'accès.
- Droits : tout admin lit et gère les utilisateurs et paiements ; seul le super-admin modifie les offres, les réglages et SasPay.
- Exports CSV pour Excel (séparateur « ; », BOM UTF-8), cellules commençant par = + - @ désamorcées ; chaque export est inscrit au journal.
- Erreurs du serveur enregistrées (lieu + message court, clés masquées), purgées après 90 jours.
- Réglages : numéro WhatsApp du support et email de contact. SEO, textes légaux et connexion Google restent dans les pages du site pour l'instant (pages statiques). Les pages publiques gardent prix et WhatsApp écrits dans `site/build.py`.


## 14/12/2026 — Phase 6 : les tests
- Tests automatiques dans `tests/` (Playwright + base locale + imitation SasPay), lancés par `bash tests/lancer.sh` : 245 vérifications, toutes réussies. Bilan détaillé et limites dans `TESTS.md`.
- Les tests ne touchent jamais la base en ligne (`--local`). Sur le site en ligne, seulement des vérifications en lecture seule ; on n'y appelle pas le webhook, pour ne pas créer de fausse alerte « webhook refusé » dans l'admin.
- « Impossible de modifier au-delà de la limite » ne s'applique pas : après l'essai, la saisie reste libre et seule l'impression est fermée (données jamais prises en otage).

## 14/12/2026 — Phase 7 : mise en ligne
- Fichéo reste sur Cloudflare Workers (offre gratuite) à l'adresse workers.dev, déjà en HTTPS. Passage conseillé à Workers Paid (5 $/mois) dès les premiers revenus : historique de la base de 30 jours au lieu de 7, pas de limite de 100 000 requêtes par jour, plus de 10 ms de calcul par requête (doc Cloudflare lue le 14/12/2026).
- Sauvegarde : Time Travel D1 (automatique) + bouton super-admin « Télécharger la sauvegarde » (`GET /api/admin/sauvegarde`). C'est un fichier SQL (structure + données) rejouable avec `wrangler d1 execute --remote --file`. Il exclut les sessions, les compteurs de tentatives et les clés SasPay, même chiffrées. Chaque téléchargement est journalisé. Testé : rechargé dans une base vide, il redonne les mêmes données. Limite : sur l'offre gratuite, une base devenue grosse peut dépasser le temps de calcul ; on utilise alors `wrangler d1 export`.
- Nom de domaine (plus tard) : domaine personnalisé du Worker, avec certificat HTTPS automatique. L'adresse workers.dev reste ouverte pour l'application installée (fiches non synchronisées gardées par le navigateur à cette adresse) ; seules les pages publiques seront renvoyées vers le nouveau domaine.
- Pas de pixel publicitaire tant qu'il n'y a pas de bandeau d'accord (promis sur la page Cookies).

## 14/12/2026 — Slogan
- Le slogan devient « Vos fiches PNAPAS, prêtes en quelques minutes » partout : pages du site (titres, aperçu des liens, pied de page), application, manifeste, image d'aperçu `public/og.png` (source : `charte/og/`, `node charte/og/fabriquer.js`), charte et vidéo TikTok.

## 14/12/2026 — Installation sur l'écran d'accueil (sans magasin d'applications)
- Fichéo était déjà installable (vérifié avec Chrome : aucune erreur d'installabilité), mais rien ne le proposait à l'enseignant. Ajouts : carte « Installer Fichéo » sur *Mes classes*, bouton dans *Mon compte*, page `/installer` (guide Android + iPhone, partage WhatsApp, lien dans le pied de page et la FAQ).
- Android : on garde l'invitation du navigateur (`beforeinstallprompt`) et on l'ouvre quand l'enseignant touche le bouton. iPhone : Apple ne permet pas l'installation en un toucher, donc on montre les 3 gestes. Sur ordinateur, la carte n'apparaît que si le navigateur propose l'installation.
- « Plus tard » cache la carte 14 jours (sur ce téléphone) ; le bouton reste dans *Mon compte*. Après installation (`appinstalled`) ou si Fichéo est ouvert depuis son icône, plus rien ne s'affiche.
- Icônes PNG ajoutées : iPhone n'utilise pas d'icône SVG pour l'écran d'accueil (il prenait une capture de la page) ; Android reçoit 192/512 px et une icône « maskable » (dessin dans le cercle central, fond plein).
- Les libellés des menus du navigateur (« Installer l'application », « Ajouter à l'écran d'accueil », « Sur l'écran d'accueil ») varient selon les téléphones et les versions : le guide cite les deux formulations Android. Les dessins de la page sont des schémas simplifiés, pas des captures.
- Play Store / App Store : reportés (voir la conversation du 14/12/2026) : règles de paiement des magasins à vérifier, nom de domaine à choisir d'abord.

## 14/12/2026 — Admin : contacter un enseignant
- Sur la fiche d'un utilisateur, encadré « Contacter » : modèle de message selon le statut, modifiable, puis lien WhatsApp (`wa.me/…?text=`) ou email (`mailto:` avec objet et message) déjà remplis. Rien n'est envoyé par le serveur : l'admin relit et envoie lui-même depuis son téléphone.
- Les modèles restent des messages d'aide, sans prix ni abonnement : à l'inscription, le numéro WhatsApp est demandé « pour vous aider en cas de besoin, jamais de publicité ».
- Le lien de l'application vient de l'adresse de l'admin (`location.origin`) et le numéro d'assistance du réglage WhatsApp : rien à changer le jour du nom de domaine.

## 14/12/2026 — Parrainage
- Récompense en **jours d'abonnement**, pas en argent : automatique (aucun envoi d'argent à faire), sans risque de trésorerie, et les retraits SasPay exigent une adresse IP fixe déclarée, que Cloudflare Workers n'a pas. Une commission en argent pourra s'ajouter plus tard (liste des commissions à payer à la main).
- Règles de départ (modifiables dans l'admin, onglet Parrainage) : 30 jours au parrain quand le collègue paie un mois, 60 jours s'il paie une offre de 365 jours ou plus ; 4 jours d'essai en plus pour le collègue (7 au lieu de 3) ; plafond 365 jours par parrain sur 12 mois.
- La récompense n'est donnée qu'au **premier paiement vérifié SUCCESS** du collègue (même chemin que l'accès : `accorderAcces` → `recompenserParrain`), une seule fois par collègue (mise à jour conditionnelle `statut = 'inscrit'`). Rien à l'inscription : pas d'intérêt à créer de faux comptes.
- Le code (6 caractères sans 0/O/1/I/L) est créé à la première demande ; lien `…/?p=CODE`, gardé 60 jours sur l'appareil (le premier reçu compte), envoyé à l'inscription. Le serveur vérifie tout : code existant, parrain inscrit et non suspendu, pas le même compte ni le même numéro WhatsApp, seulement à la toute première inscription d'un compte sans essai passé.
- Remboursement du collègue → jours du parrain retirés. Suppression d'un compte → ses liens de parrainage disparaissent ; une récompense déjà donnée reste comptée, sans identité.
- Le parrain ne voit que des nombres (inscrits, abonnés, jours gagnés), jamais le nom ni les paiements des collègues. Le message de partage est un message d'aide, sans prix ni abonnement.
- CGU (article 4) et politique de confidentialité mises à jour.

## 14/12/2026 — Polices des fiches imprimées intégrées à Fichéo
- Constat : un PDF de testeur (Chrome 143 sur Android) était imprimé dans une police fantaisie (« OneDestiny »). Sur Android, `Arial` et `Times New Roman` n'existent pas : le téléphone met sa police système, parfois une police décorative choisie par l'utilisateur.
- Décision : Fichéo apporte ses propres polices, hébergées sur le même site (`public/app/polices/`) : Arimo (mêmes dimensions qu'Arial) sous le nom « Fiche Sans » et Tinos (mêmes dimensions que Times New Roman) sous le nom « Fiche Serif ». Licence Apache 2.0 (`LICENCE.txt`). Les fiches gardent exactement la mise en page des modèles officiels.
- Le bouton Imprimer attend que ces polices soient chargées (4 s au plus) ; elles sont gardées dans le cache de l'application (service worker v20) pour imprimer hors connexion.
- Les fichiers « latin étendu » ne se téléchargent que si un caractère rare l'exige (`unicode-range`) : environ 80 Ko pour l'usage normal.
- Fiche ASER : la hauteur des lignes passe de 2,95 à 2,85 mm. Les 2 pages officielles tiennent sur une seule feuille A4 (avant, 1 mm de trop créait une 2ᵉ feuille presque vide).

## 14/12/2026 — Version 2, étape 1 : niveau de la classe et détails des élèves
- Ma classe : champ **Niveau** (CP1 à CM2). Tant qu'il n'est pas choisi, il suit le nom de la classe (« CE1 A » → CE1). Il servira aux matières et barèmes des moyennes, et préremplit le niveau des plans de session.
- Chaque élève a une fiche détail (bouton ⋯ à la place de la corbeille, pour garder la ligne lisible sur un petit écran) : matricule et date de naissance facultatifs, âge calculé, et « Retirer de la classe ».

## 14/12/2026 — Version 2, étape 2 : Notes et moyennes
- Un seul fichier `public/app/notes.js`, sur le modèle des autres modules (ASER, plans, réflexion). Les notes vivent dans le document de la classe (`data.notes.compositions[c].m[matière][élève]`, absents dans `absents`) : rien à changer côté serveur pour la synchronisation, et tout marche hors connexion.
- **Barèmes** de départ repris du concurrent (CP1 et CP2 sur 10 avec 6 puis 9 matières ; CE1 sur 10, total 110 ; CE2, CM1, CM2 sur 20, total 170 ; EPS en plus aux examens blancs du CM2). **Corrigé le 17/12/2026 par la propriétaire** : CE1 et CE2 sur 10, six matières (exploitation de texte, éveil au milieu, maths sur 30 ; dictée, lecture, poésie-chant sur 10), total 120, diviseur 12. Ils tiennent dans une seule table (`BAREMES`) pour être corrigés facilement. Du CE1 au CM2, chaque IEPP a ses habitudes : l'enseignant peut changer les maximums, le diviseur se recalcule (total des maximums ÷ 10 ou 20).
- **Calculs** : moyenne = total ÷ diviseur, arrondie au centième. Un élève sans toutes ses notes, ou marqué absent, n'a ni moyenne ni rang (pas de moyenne trompeuse). Ex aequo : même rang, le suivant saute (1er ex, 1re ex, 3e). Admis à partir de la moitié (5/10, 10/20).
- **Bilan annuel** (pas au CM2, qui prépare le CEPE) : deux formules au choix, « (moyenne C1-C3 + C4 × 2) ÷ 3 » par défaut, ou « (C1 + C2 + C3 + C4 × 2) ÷ 5 » sur les compositions faites.
- **Saisie au téléphone** : une matière à la fois, champ numérique, « Suivant » du clavier passe à l'élève suivant, virgule acceptée, note hors barème signalée en rouge et jamais enregistrée.
- **Payant / gratuit** : saisir et voir les résultats est libre ; imprimer les fiches (composition, bilan, liste des admis) et exporter vers Excel demandent l'essai ou un abonnement, comme les autres fiches. Le serveur accepte les nouveaux types `notes-compo`, `notes-bilan`, `notes-export` dans le journal des impressions.
- Export en CSV (séparateur « ; », virgule décimale, BOM) plutôt qu'un vrai fichier Excel : léger, sans bibliothèque, et Excel comme Google Sheets l'ouvrent directement en français. Les cellules qui commencent par = + - @ sont neutralisées.

## 14/12/2026 — Fiches de notes sur les modèles papier des IEPP
- Le propriétaire a fourni les modèles utilisés (IEPP Divo 3) : CP, CE, CM1 (vertical) et le modèle officiel CM2 de la cellule des évaluations (paysage). Les fiches de Fichéo les reproduisent : même canevas, mêmes colonnes, mêmes intitulés, mêmes polices (équivalents libres : Carlito pour Calibri, Saira Condensed pour Agency FB, Tinos pour Times New Roman, Arimo pour Arial). Les photos ne sont pas versionnées (elles contiennent de vrais noms d'élèves).
- « Composition » devient « **Évaluation** » partout (vocabulaire des fiches). Ordre des matières repris des fiches : CP « Dictée, Écriture, Copie, Exp. écrite, AEC, EDHC, Math, Lecture, Poésie-chant » ; CE, CM1, CM2 « Exploitation de texte, Éveil au milieu, Dictée (ORTH), Math ».
- Au CE, pas de Lecture ni de Poésie-chant (confirmé par le propriétaire : la colonne vue sur une feuille CE vient d'un modèle CP réutilisé).
- Élèves par **ordre alphabétique** sur les fiches et à la saisie (choix du propriétaire), rang écrit à côté.
- Modèle officiel **seulement pour le CM2** (choix du propriétaire). Nouveau champ de classe « Secteur pédagogique » pour son en-tête. Les bandeaux jaune et bleu du modèle (consignes de saisie du fichier Excel de l'IEPP, téléphone de la cellule) ne sont pas repris : ils ne concernent pas la fiche remplie. « Fait à …, le … » reste en pointillés, à compléter à la main au moment de signer.
- Le modèle « Bilan de fin d'année » (par école : effectifs, abandons, présents, admis, redoublants, exclus par cours et par sexe) est une fiche du **directeur** : il sera fait avec le profil directeur (version 3, ETUDE_CONCURRENT.md section 5). Il demandera de noter les abandons et exclusions par élève.

## 14/12/2026 — Retours du propriétaire sur les fiches de notes
- CP1, évaluation 1 : la discrimination visuelle est retirée (5 matières, moyenne = total ÷ 5).
- CM2 : couleurs du modèle officiel (titre rouge cerné de noir, bandeau jaune « NB » en rouge, bandeau bleu « Pour toutes informations contacter … » aligné de « Nom & prénoms » à « TOT », en-tête de tableau blanc) et lignes « Cellule des évaluations, CEL, E-mail » dans l'en-tête. Contact, téléphone et e-mail de la cellule se renseignent dans *Notes et moyennes* (classe de CM2), car ils changent d'une IEPP à l'autre ; sans eux, le bandeau dit « contacter la cellule des évaluations ».
- **Toutes les cases remplies** dès que l'enseignant a tout saisi : total, moyenne, rang, décision, effectifs, admis, pourcentages, et la colonne **Observation** (appréciation de la moyenne du groupe : « Assez bien (moy. 13,27) »). Un élève absent à une évaluation porte « Abs » dans le bilan annuel. S'il manque des notes, l'écran des résultats et celui de la fiche nomment les élèves et les matières à compléter, au lieu d'imprimer une fiche à moitié vide sans prévenir.
- **DRENA, inspection et secteur pédagogique** demandés à l'inscription (obligatoires, vérifiés par le serveur, modifiables dans *Mon compte*). Elles remplissent les nouvelles classes et les classes où elles manquent, et les en-têtes des fiches quand la classe ne les a pas. Les comptes déjà inscrits peuvent les ajouter dans *Mon compte*.
- **Matricule seulement au CM2** : un champ « Matricule » sous le nom de chaque élève dans *Ma classe* (CM2 uniquement), aussi dans la fiche de l'élève ; retiré des autres niveaux. La fiche officielle rappelle combien d'élèves n'ont pas encore de matricule.


## 15/12/2026 — Administration : réseau coupé

- **Constat du propriétaire** : sur téléphone (4G), l'onglet Avis affichait « Failed to fetch ». Ce message vient du navigateur : la requête n'est pas arrivée jusqu'à Fichéo (coupure du réseau). Le serveur, lui, répond toujours par un message en français.
- **Correction** : dans l'administration, une lecture coupée par le réseau est retentée 2 fois toute seule (jamais un envoi, pour ne rien faire en double). Si le réseau ne revient pas : « Pas de connexion avec Fichéo. Vérifiez internet, puis touchez « Réessayer ». » avec un bouton « Réessayer ». Au démarrage, une coupure n'affiche plus « Accès réservé ».

## 15/12/2026 — Version 2, étape 3 : année scolaire, carnet de fiches, essai de 14 jours
- **Offres** : nouveau champ `type` (`duree`, `annee_scolaire`, `carnet`) et `fiches`. Nouvelles offres `annee` (Année scolaire, 2 500 F) et `carnet10` (10 fiches, 500 F). Les offres « 1 mois » et « 1 an » sont **désactivées, pas supprimées** (l'historique des paiements en dépend). Le type d'une offre ne change pas dans l'admin : on y règle le prix, le nom, l'ordre, et le nombre de fiches d'un carnet.
- **Année scolaire** : fin le 31 août qui suit, à minuit heure d'Abidjan (stockée comme le 1ᵉʳ septembre 0 h UTC). Achat (ou fin actuelle) du 1ᵉʳ juin au 31 août : 31 août de l'année suivante. Un abonné qui rachète part de sa date de fin actuelle. Calculée par le serveur (`src/carnet.js`, `finAnneeScolaire`), jamais par le téléphone ; l'écran des formules affiche la date que le serveur annonce.
- **Carnet** : `users.fiches_restantes` et `users.fiches_jusqua`. Un carnet acheté s'ajoute aux fiches restantes, et **toutes** les fiches restantes repartent pour 12 mois (plus simple et plus favorable à l'enseignant que de suivre la date de chaque carnet).
- **Fiche débloquée** (table `fiches_debloquees`, une ligne par fiche) : identifiant `classe:aser`, `classe:plan:id`, `classe:reflexion:id`, `classe:notes:1…4` ou `classe:notes:bilan` (la liste des admis et l'export Excel comptent avec la fiche correspondante). Réimpression, export et PDF gratuits pendant 7 jours, même sans connexion : la liste des fiches débloquées voyage avec l'accès, comme les dates d'essai.
- **Retrait d'une fiche** en une seule transaction D1 (deux écritures dans un `batch`) : la fiche n'est enregistrée que si le carnet n'est pas vide et qu'elle n'est pas déjà débloquée ; le carnet ne perd une fiche que si cette demande précise (jeton aléatoire) a écrit la ligne. Deux appuis rapides ne retirent qu'une fiche, et le carnet ne descend jamais sous zéro. Pendant l'essai ou l'année scolaire, rien n'est retiré.
- Au téléphone : le bouton devient « Imprimer (1 fiche de votre carnet, il en reste N) » ; une confirmation est demandée ; sans connexion, le déblocage est refusé avec un message clair (la réimpression d'une fiche déjà débloquée, elle, marche hors ligne).
- **Remboursement d'un carnet** : les fiches achetées qui restent dans le carnet sont retirées (au plus le nombre acheté, jamais sous zéro) ; celles déjà utilisées ne peuvent pas être reprises.
- **Admin** : « Ajouter des fiches » (1 à 100, motif obligatoire, noté au journal), fiches restantes et fiches débloquées sur la fiche de l'utilisateur.
- **Essai : 14 jours** (18 pour un collègue invité avec le bonus de 4 jours). **Passage à la version 2**, une seule fois (table `migrations`) : les inscrits non abonnés reçoivent un essai qui finit au plus tôt 14 jours après la mise en ligne ; les abonnés gardent leurs jours.
- **Parrainage** : 60 jours au parrain si le collègue prend l'année scolaire, 30 jours s'il achète un carnet (mêmes réglages de l'admin, renommés).
- Mise en ligne avec l'étape 4 (nouveau site), comme prévu par le cahier des charges : les nouveaux prix et l'essai de 14 jours apparaissent le même jour que le nouveau site.

## 15/12/2026 — Version 2, étape 4 : nouveau site et slogan
- Slogan « **Moins de paperasse, plus de temps pour vos élèves.** » : titre de l'accueil, écran de connexion de l'application, description de l'application installée, pied de page, image d'aperçu WhatsApp et Facebook (`charte/og/og.html` → `public/og.png`, sans prix).
- Accueil : « Deux modules, un seul outil » (Notes et moyennes en grande carte « Nouveau », puis plan de session, test ASER, fiche de réflexion), « Comment ça marche » (Saisissez, Fichéo calcule, Imprimez), « Nos 4 avantages » (sans connexion, calculs justes, fiches habituelles, rien ne se perd), nouveaux prix, FAQ courte avec les barèmes.
- Tarifs et FAQ : essai de 14 jours, année scolaire et carnet, ce qu'est une « fiche » du carnet, la date du 31 août. JSON-LD : offres Année scolaire et Carnet.
- L'offre mise en avant porte « **Recommandé** » et non « Le plus choisi » : tant qu'il n'y a pas de ventes, ce serait une affirmation inventée.
- Étapes 3 et 4 mises en ligne ensemble, comme prévu par le cahier des charges.
- Accueil : la photo de l'enseignante avec Fichéo sur son téléphone (`charte/captures/publicite/enseignante-ficheo.jpg`, demande du propriétaire) remplace le dessin. Versions allégées dans `public/img/` (WebP 480 et 900 px, 48 et 128 Ko, JPEG 480 px en secours), dimensions écrites pour éviter les sauts de page ; la carte « Moyennes et rangs calculés » est posée dessus, plus petite sur téléphone.

## 15/12/2026 — Version 3 : trois profils. Choix du propriétaire
- **Directeur qui tient une classe** : un seul compte, deux espaces (« Mes classes » et « Mon école »).
- **Ce que voit le directeur** : des chiffres seulement (effectifs, moyennes de classe, admis, ASER). Jamais les noms ni les notes des élèves, ni les fiches de l'enseignant.
- **Vérification** : par les enseignants. Une école est vérifiée quand 2 enseignants l'ont rejointe. L'admin peut vérifier ou bloquer à la main.
- **Prix** : formule école (prix réduit par classe, payée par le directeur), espace directeur seul 5 000 F l'année, conseiller gratuit. Le détail est fixé avant l'étape 4 de la version 3.
- Cahier des charges version 3 : `CAHIER_DES_CHARGES.md` ; la version 2 est gardée dans `CAHIER_DES_CHARGES_V2.md`.

## 15/12/2026 — Version 3, étape 1 : profils et écoles
- `users.profil` : `enseignant` (par défaut, et pour tous les comptes déjà inscrits), `directeur` ou `conseiller`. Il se choisit à l'inscription (grandes cartes) et se change dans Mon compte.
- **Tables** `ecoles` (une par directeur : nom, DRENA, IEPP, secteur, code unique, `verif_admin`) et `membres` (une ligne par enseignant, donc **une seule école à la fois** ; statut `en_attente` ou `accepte`). Une demande refusée, un enseignant retiré ou qui quitte : la ligne est supprimée.
- **Code d'école** `EC-` + 6 caractères tirés au hasard (`crypto.getRandomValues`), sans 0/O ni 1/I/L pour se dicter sans erreur (31⁶ ≈ 887 millions de codes). Il se tape en minuscules, avec ou sans tiret ou espace. Tentatives limitées à 20 par 10 minutes et par compte (aperçu et demande). Le directeur peut changer le code ; l'ancien ne marche plus, les membres restent.
- **Aperçu avant de rejoindre** : le nom de l'école, l'inspection et le nom du directeur seulement, et le rappel de ce que le directeur verra.
- **Le directeur** voit le nom des enseignants et les dates. Il ne reçoit jamais leur identifiant de compte, leur numéro ni leur email : chaque adhésion a son propre identifiant (`mb_…`).
- **Vérification** : comptée par le serveur à chaque lecture. Elle compte les enseignants acceptés et inscrits, avec des **numéros WhatsApp tous différents, et différents de celui du directeur** : deux comptes d'une même personne ne comptent que pour un. L'admin peut forcer « oui » ou « non », ou revenir à la règle. Le motif est obligatoire et noté au journal. Pour l'instant, la vérification n'ouvre rien de plus : à l'étape 2, le tableau de bord de l'école ne s'affichera qu'aux écoles vérifiées.
- **Garde-fous** :
  - un directeur ne change de profil que si son école n'a plus ni membre ni demande ; une école vide est fermée avec le changement ;
  - un membre d'une école doit la quitter avant de devenir directeur ou conseiller ;
  - seul un compte enseignant rejoint une école ;
  - une nouvelle demande remplace une demande en attente ailleurs, mais jamais une adhésion acceptée.
- La suppression du compte supprime son école (et toutes ses adhésions) et ses propres adhésions. L'export « Mes données » contient le profil, l'école dirigée et l'école rejointe.
- **Conseiller** : profil enregistré dès maintenant ; son espace arrive à l'étape 5 (carte « en préparation » sur l'accueil, toutes les fonctions enseignant restent disponibles).
- Les étapes 1 et 2 seront mises en ligne ensemble : sans tableau de bord, l'espace du directeur ne sert qu'à réunir ses enseignants.
- Tests locaux : la connexion de test accepte 5 comptes (`dev:1` à `dev:5`), seulement avec `DEV_LOGIN=1`.

## 15/12/2026 — Version 3, étape 2 : tableau de bord du directeur
- **Calculé par le serveur** (`src/synthese.js`, route `GET /api/ecole/tableau`), à partir des classes des enseignants acceptés et de celles du directeur. Les calculs (barèmes, moyennes, admis, absents, bilan annuel, niveaux ASER) sont **recopiés** de `notes.js` et `aser.js` : le serveur ne peut pas charger ces fichiers. Le test `10-tableau-ecole.js` compare les deux sur des classes tirées au hasard, du CP1 au CM2. **Un barème modifié doit l'être aux deux endroits.**
- **Seulement pour une école vérifiée** (2 enseignants, ou vérifiée par l'admin). Sinon : refus, sans aucun chiffre.
- **Seulement des nombres** : par classe (nom de la classe, maître, niveau), les effectifs G/F, et pour chaque évaluation saisie les présents, absents, classés, admis et la moyenne de la classe, par sexe. Puis le bilan annuel et l'ASER (nombre d'élèves à chaque niveau). Jamais un nom, un identifiant ou une note d'élève : le test le vérifie sur 271 élèves.
- **Classes prises en compte** :
  - celles de l'année scolaire choisie (par défaut l'année en cours, qui commence en août comme dans l'application) ; une classe sans année compte pour l'année en cours ;
  - pas les classes que l'enseignant a décochées dans *Mon compte → Mon école*, ce qui ajoute `partageEcole: false` dans la classe ; les classes sont partagées par défaut quand on rejoint l'école ;
  - quand un enseignant quitte l'école, ses classes disparaissent tout de suite.
- **Totaux** :
  - par niveau : les sommes, et la moyenne de tous les élèves classés du niveau, pas la moyenne des moyennes de classe ;
  - pour l'école : effectifs, admis et composés seulement, sans moyenne, car les notes sont sur 10 (CP1 à CE1) et sur 20 (CE2 à CM2).
- **Taux d'admis** = admis ÷ élèves composés (présents), comme dans le tableau STATISTIQUES des fiches de notes. « Notes incomplètes » est signalé quand des élèves présents n'ont pas encore toutes leurs notes.
- **Fiche « Résultats de l'école »** (A4 vertical, en-tête DRENA / IEPP / EPP comme les fiches de notes) : une ligne par classe, total par niveau, total de l'école, « Le Directeur ». Il n'y a pas de modèle officiel connu, c'est une proposition à faire valider par un directeur.
- **Impression de la fiche** : mêmes droits que les autres fiches (essai, année scolaire, ou 1 fiche du carnet, type `ecole`) en attendant la formule école (étape 4).
- Le dernier tableau reçu est gardé sur le téléphone : il reste lisible et imprimable hors connexion, avec la date des chiffres.

## 15/12/2026 — Version 3, étape 3 : bilan de fin d'année
- **Modèle** : photo du modèle vierge « BILAN DE FIN D'ANNEE » de l'IEPP Divo 3, envoyée le 15/12/2026. Elle n'est pas dans le dépôt (inutile) ; voici ce qu'elle contient. A4 paysage ; en haut à gauche « IEPP DIVO 3 », à droite « ECOLE : … » ; titre dans un cadre arrondi. Colonnes : COURS, puis EFFECTIFS (G F T), ABANDONS (G F T %), PRESENTS (G F T %), ADMIS (G F T %), REDOUBLANTS (G F T %), EXCLUS (G F T %). Lignes : CP1, CP2, CE1, CE2, CM1, CM2, TOTAL. En bas : « Fait à DIVO, le …/…/20… », « LE DIRECTEUR » souligné, « (Signature, Nom, Prénoms, Cachet du DR) », et « NB : Cette fiche est à déposer le lendemain des résultats du CEPE en deux exemplaires ».
- **Chez l'enseignant** : *Notes et moyennes → Fin d'année*. Une décision par élève : admis, redouble, abandon ou exclu. Elle est rangée dans la classe (`d.notes.finAnnee`), qui garde seulement les choix de l'enseignant. Elle est synchronisée et marche hors connexion.
  - Du CP1 au CM1, sans choix, la moyenne annuelle décide : admis à partir de la moyenne, sinon redouble. C'est noté « (moy.) ». Revenir à cette proposition efface le choix.
  - Au CM2, il n'y a pas de bilan annuel : rien n'est proposé. L'enseignant reporte les résultats du CEPE. Un bouton met « Admis » aux élèves restants.
  - Un élève sans moyenne annuelle et sans choix reste « sans décision ». C'est signalé à l'enseignant et au directeur.
- **Hypothèses (à faire confirmer par un directeur)** :
  - présents = effectif − abandons ;
  - % abandons et % présents sont calculés sur l'effectif ;
  - % admis, % redoublants et % exclus sont calculés sur les présents ;
  - un exclu compte dans les présents : il était inscrit jusqu'à la fin de l'année, et il n'est ni admis ni redoublant ;
  - au CM2, « admis » veut dire admis au CEPE ou en 6e, selon la consigne de l'IEPP.
  - Pas de date d'abandon ou d'exclusion : le modèle ne la demande pas. On l'ajoutera si un directeur en a besoin.
- **Calcul par le serveur** : `finAnnee` dans `src/synthese.js`, copie de `decisionsFin` et `comptesFin` (`public/app/notes.js`). Il donne les nombres par sexe pour chaque classe, chaque niveau et l'école, jamais une décision d'élève. Le test `11-fin-annee.js` compare les deux.
- **Chez le directeur** :
  - la vue « Fin d'année » du tableau de bord, avec l'école, les niveaux, les classes et les élèves sans décision ;
  - la fiche sur le modèle de l'IEPP (A4 paysage, type d'impression `ecole`, fiche `<école>:ecole:fin`).
  - « IEPP … » vient de l'IEPP de l'école. « Fait à … » reprend le nom de l'IEPP sans son numéro : « Divo 3 » donne « DIVO ». La date reste à écrire à la main, comme sur le modèle.

## 15/12/2026 — Version 3, étape 4 : formule école et espace directeur
- **Deux offres payées par le directeur**, réglables dans l'admin (onglet Offres) :
  - `ecole`, la formule école : le prix est **par classe**, 2 000 F au départ ;
  - `directeur`, l'espace directeur : 5 000 F.
  - Elles ne s'affichent pas sur la page Abonnement des enseignants. La route des enseignants les refuse aussi. Elles se paient dans *Mon école → Formule école* (`GET` et `POST /api/ecole/formule`), seulement par le directeur d'une **école vérifiée**.
- **Formule école** :
  - le directeur coche des enseignants acceptés de son école (identifiants d'adhésion `mb_…`, contrôlés par le serveur), et lui-même s'il a une classe ;
  - montant = prix par classe × nombre de classes, calculé par le serveur ;
  - **au moins 3 classes** : à 1 ou 2 classes, la formule coûterait moins que l'espace directeur seul, qu'elle inclut (choix validé par le propriétaire le 15/12/2026) ;
  - par défaut, l'écran ne coche pas les enseignants déjà couverts pour l'année. Le directeur voit seulement « déjà couvert jusqu'au 31 août », jamais la date d'abonnement d'un enseignant.
- **Paiement** : le même checkout SasPay que les enseignants. La commande garde l'école (`ecole_id`), les comptes couverts (`beneficiaires`, en JSON) et le nombre de classes. Un double appui réutilise la commande en attente seulement si les enseignants choisis sont les mêmes.
- **Droits, après `verify` SUCCESS et une seule fois** (contrainte `UNIQUE` sur `droits.commande_id`, ligne du directeur) :
  - l'espace directeur (`ecoles.espace_jusqua`) va jusqu'au 31 août qui suit, compté à partir de sa fin actuelle ;
  - chaque compte couvert reçoit l'année scolaire, **comme s'il l'avait achetée** : un enseignant déjà abonné garde ses jours, et l'année s'ajoute à sa date de fin ;
  - une ligne `droits` est écrite par compte couvert (origine `ecole`, `commande_liee` = la commande).
- **Remboursement (admin)** : l'espace directeur perd la durée achetée, et chaque compte couvert perd l'année reçue.
- **Impression des fiches de l'école** (résultats, bilan de fin d'année) : pendant l'essai, ou avec l'espace directeur. Plus avec le carnet ni avec l'année scolaire d'un enseignant (choix validé le 15/12/2026). Le serveur applique la règle (`/api/fiches/debloquer`, `/api/impressions`, statistique `espace`). Le téléphone l'applique aussi hors connexion, grâce à `acces.espaceJusqua`.
- **Fermer l'école ou changer de profil** supprime l'école, et donc l'espace directeur restant : l'écran de fermeture prévient le directeur si son espace est encore actif. Les enseignants couverts gardent leur année.
- **Pages publiques** : Tarifs (bloc « Pour les écoles »), FAQ et CGV (offres, durée) mentionnent les deux offres. Les visuels marketing ne poussent pas de prix.


## 15/12/2026 — Version 3, étape 5 (partie 2) : bulletins de visite et d'inspection du conseiller

- **Troisième modèle (ajouté le 15/12/2026, verso reçu)** : « Développement de compétences », bulletin recto-verso de l'IEPP Divo 3 (appréciations TS, S, PS, INS, INEX, NA ; bilan Organisation / Animation / Évaluation, appréciation générale, signatures). Nom et prénoms séparés comme sur le modèle ; en choisissant une classe, le premier mot du nom du maître va dans « Nom », le reste dans « Prénoms ». Le nom de l'inspecteur imprimé sur le modèle n'est pas repris.
- **Fiche d'inspection** : la colonne POINTS affiche les points obtenus sur le poids de la rubrique (« 8/10 »), comme sur le bulletin authentique rempli.
- **Deux modèles, au choix du conseiller** (choix du propriétaire) : « Inspection (noté sur 100) », sur le bulletin d'inspection pédagogique authentique de l'IEPP Divo 3, et « Visite de classe », sur le bulletin de visite du primaire (appréciations TB, B, AB, P, Insf.), gardé lui aussi. Les grilles sont retranscrites dans `MODELES_CONSEILLER.md`, sans rien ajouter. Le bulletin « développement de compétences » viendra quand son verso sera reçu.
- **Données personnelles** : la photo du bulletin d'inspection rempli porte les données d'un vrai enseignant ; aucune n'est reprise. Les tests et les vidéos utilisent des noms fictifs.
- **Notes** : chaque élément du bulletin d'inspection se note de 0 au maximum du modèle, par demi-point (le serveur refuse tout le reste). Le téléphone montre les totaux par rubrique et sur 100 ; la fiche A4 les imprime (colonnes POIDS et NOTATION du modèle).
- **Un bulletin appartient au conseiller qui l'a rempli** : lui seul le voit, le modifie, l'imprime et le supprime (`/api/secteur/visites`, table `visites`). Le directeur et l'enseignant ne le voient pas dans Fichéo : le conseiller le leur remet imprimé, comme aujourd'hui. Il est dans « Télécharger mes données » et supprimé avec le compte.
- **Ça marche sans secteur reconnu** (on remplit à la main). Avec un secteur reconnu, choisir l'école et la classe remplit l'école, le maître et l'effectif (F / G) depuis le tableau de bord ; jamais de nom d'élève.
- **Brouillon sur le téléphone** tant que le bulletin n'est pas enregistré (3G coupée pendant la visite). Le numéro proposé compte les bulletins du même type de l'année scolaire.
- **Impression gratuite** pour le conseiller (profil gratuit), notée « conseiller » dans le journal des impressions. Au plus 2 000 bulletins par compte et 120 enregistrements par heure.

## 15/12/2026 — Version 3, étape 5 (partie 1) : le conseiller pédagogique

- **Secteur** : le conseiller crée son secteur (nom, IEPP, DRENA) dans *Mon secteur* et reçoit un code `SC-XXXXXX` (même alphabet que les codes d'école, sans 0/O ni 1/I/L). Un secteur par conseiller, un secteur par école.
- **Rattachement** : le directeur tape le code dans *Mon école → Secteur pédagogique*, voit le nom du secteur et du conseiller, puis envoie la demande ; le conseiller accepte ou refuse. Le directeur peut quitter le secteur, le conseiller peut retirer une école ; dans les deux cas l'accès aux chiffres est coupé tout de suite. Fermer l'école, changer de profil ou supprimer un compte supprime aussi le rattachement.
- **Secteur reconnu** quand 2 écoles **vérifiées** l'ont rejoint (même principe que l'école vérifiée par 2 enseignants). Avant, le conseiller ne voit aucun chiffre. Après, il voit seulement les écoles vérifiées. Pas encore de reconnaissance à la main dans l'admin (noté dans TODO).
- **Ce que voit le conseiller** : pour chaque école vérifiée, exactement le tableau de bord du directeur (effectifs, moyennes de classe, admis, ASER, fin d'année, nom du maître de chaque classe), et une synthèse du secteur (écoles, classes, élèves, taux d'admis de la dernière évaluation). Jamais de nom ni de note d'élève, jamais l'identifiant interne d'une école ou d'un compte (un identifiant de rattachement `rs_…`, qui change si l'école quitte puis revient). Le texte montré aux enseignants qui rejoignent une école le dit : « Si l'école rejoint le secteur d'un conseiller pédagogique, il verra les mêmes chiffres. »
- **Choix fait sans vous demander** : le conseiller voit aussi le nom du maître de chaque classe, comme le directeur (le cahier des charges dit « mêmes chiffres que le directeur »). C'est utile pour préparer les visites de classe. À retirer facilement si vous préférez.
- **Impression** : un conseiller reconnu imprime gratuitement les fiches « Résultats de l'école » et « Bilan de fin d'année » des écoles de son secteur (profil gratuit). Le serveur le décide (`peutImprimerEcole` → « conseiller »).
- **Comptes de test** : la connexion de test (`/api/auth/dev`, seulement avec `DEV_LOGIN=1`) passe de 5 à 8 comptes pour avoir un conseiller et trois écoles.
- **Partie 2 (bulletins du conseiller)** : faite le 15/12/2026, voir plus bas.

## 15/12/2026 — Lien d'invitation (école et secteur)

- **Problème vu sur le téléphone du propriétaire** : le message WhatsApp du directeur contenait seulement l'adresse de l'application. Le lien ouvrait l'accueil, sans page pour valider le code. Le directeur qui touchait son propre lien retombait sur sa propre école.
- **Solution** : le lien porte le code, `…/app/?ecole=EC-XXXXXX` (pour les enseignants) ou `…/app/?secteur=SC-XXXXXX` (pour les directeurs, envoyé par le conseiller). Le téléphone garde le code 30 jours (`ficheo:invitation`) : il survit à la connexion Google et à l'inscription. Le code est retiré de l'adresse ; un lien de parrainage `?p=` dans la même adresse est gardé.
- La page **« Rejoindre une école »** (ou « Rejoindre un secteur ») s'ouvre seule une fois connecté et inscrit. Elle montre l'école et le directeur (ou le secteur et le conseiller), ce qu'ils verront, et le bouton « Demander à rejoindre ». Les cas particuliers ont chacun un message :
  - c'est le lien de mon école ou de mon secteur ;
  - mauvais profil ;
  - directeur sans école ;
  - déjà membre ou demande déjà envoyée ;
  - code changé ;
  - « Ce n'est pas mon école ».
- La page de connexion et l'inscription annoncent l'invitation ; l'inscription coche le bon profil (enseignant ou directeur).
- Rien ne change côté serveur : la demande passe par les mêmes routes (`/api/ecole/rejoindre`, `/api/ecole/secteur`), avec les mêmes contrôles et limites de tentatives. Le code reste aussi à taper à la main (Mon compte, Mon école).
- Les liens déjà envoyés avant ce changement ouvrent seulement l'accueil : il faut renvoyer le lien depuis Mon école.

## 15/12/2026 — Polices de la marque hébergées par Fichéo

- Constat : sur le téléphone d'un utilisateur, l'application s'affichait avec la police manuscrite du thème du téléphone. Les polices venaient de Google Fonts ; quand elles ne se chargeaient pas (réseau lent, blocage), le téléphone prenait sa propre police.
- Décision : Plus Jakarta Sans, Source Sans 3 et DM Mono sont servies par Fichéo (`public/polices/`, fichiers woff2 d'origine, licence OFL dans `LICENCE.txt`, déclarées dans `marque.css`). Les deux polices principales sont préchargées, et l'application les garde hors connexion (cache `ficheo-app-v38`).
- Conséquences : plus aucun appel à Google Fonts (CSP `font-src 'self'`), moins d'appels réseau tiers, même apparence sur tous les téléphones. Vérifié par `tests/15-polices.js`.

## 15/12/2026 — Avis des utilisateurs

- Demande : proposer de donner son avis après la première impression, et choisir dans l'admin les avis affichés sur la page d'accueil.
- **Quand** : c'est le serveur qui décide (`POST /api/impressions` renvoie `proposerAvis`), seulement après une impression **réussie** (essai, abonnement, carnet), si le compte n'a pas encore d'avis. « Plus tard » : reproposé à une impression au moins 7 jours plus tard ; « Ne plus me demander » : plus jamais (l'avis reste possible depuis « Mon compte »). La fenêtre s'ouvre au retour de la fenêtre d'impression (`afterprint`, ou 2,5 s au plus tard).
- **Contenu** : note de 1 à 5 (obligatoire), texte facultatif (500 caractères), case « J'accepte que mon avis soit publié » cochée par défaut mais modifiable, nom affiché proposé sous forme courte (« Marie K. ») et fonction / lieu modifiables. Pour être publié, l'avis doit avoir au moins une phrase (10 caractères) et un nom. Tout est vérifié par le serveur (`src/avis.js`), caractères de contrôle retirés, un seul avis par compte.
- **Publication** : double accord, celui de l'auteur ET celui de l'administrateur (onglet **Avis** : publier, mettre en avant, masquer, supprimer ; noté au journal). Toute modification par l'auteur remet l'avis « à relire » et le retire du site. La page d'accueil lit `GET /api/avis/publics` (sans connexion, 12 avis au plus, cache 5 minutes, limite par adresse IP) qui ne renvoie que note, texte, nom et lieu choisis par l'auteur. La section reste cachée tant qu'aucun avis n'est publié : **aucun avis inventé**.
- **Bande qui défile** (16/12/2026, demande du propriétaire : inciter les visiteurs à s'inscrire) : les avis publiés passent en bande continue juste sous le haut de la page d'accueil, suivie d'un bouton d'inscription. Animation CSS seule (aucune bibliothèque, page légère en 3G), cartes répétées une fois pour une boucle sans saut (copie `aria-hidden` pour les lecteurs d'écran), vitesse selon le nombre d'avis (9 s par avis, 20 s au moins). Arrêt au survol, au focus ou au toucher d'une carte (qui s'ouvre alors en entier : en bande, le texte est coupé à 6 lignes). Réglage « réduire les animations » respecté : bande immobile, à faire glisser au doigt.
- **Sécurité** : le texte est toujours inséré comme du texte (`textContent`, `esc`), jamais comme du HTML, dans l'application, l'admin et le site.
- **Données personnelles** : l'avis figure dans « Télécharger mes données », l'auteur peut le retirer, et il est effacé avec le compte.
- Pas de note globale « étoiles » dans les résultats Google (données structurées d'avis) : Google ne les accepte pas pour des avis publiés par l'entreprise elle-même sur son propre site.

## 15/12/2026 — Un compte par enseignant : 2 classes par année, un seul nom sur les fiches

- Constat : un enseignant pouvait créer autant de classes qu'il voulait, et donc faire les fiches de ses collègues avec un seul abonnement.
- Décision (validée par le propriétaire) : **2 classes au plus par année scolaire** et par compte, et **le nom de l'enseignant de la première classe repris dans toutes les autres, sans pouvoir le changer**.
- **Par année scolaire** (`anneePassee`, `classesDeLAnnee` dans `src/synthese.js`) : une classe d'une année passée ne compte plus. Elle reste dans le compte avec ses résultats, pour l'historique du tableau de bord (sélecteur « Année scolaire » du directeur et du conseiller). Sans cela, un enseignant aurait dû supprimer sa classe de l'an dernier pour créer celle de l'année. Une classe sans année valable compte pour l'année en cours. Remettre une classe passée à l'année en cours compte comme une nouvelle classe.
- **C'est le serveur qui décide** (`PUT /api/classes/:id`) : au-delà de la limite, réponse 409 `limite_classes` (message avec WhatsApp). Le téléphone retire une classe neuve refusée (créée hors connexion, par exemple) ; une classe déjà enregistrée reprend la version du serveur. Le bouton « Nouvelle classe » prévient avant (fenêtre « 2 classes par année au maximum », lien WhatsApp).
- **Le nom sur les fiches** (`users.nom_fiches`) : modifiable tant que le compte n'a qu'une classe et n'a rien imprimé (pour corriger une faute de frappe) ; fixé pour de bon à la première impression réussie ou à la création d'une 2e classe. Il est alors imposé par le serveur dans toutes les classes du compte, même si le téléphone envoie un autre nom. Changer le nom du compte (Mon compte) ne change pas le nom des fiches.
- **Admin** : fiche utilisateur → « Classes et nom sur les fiches » : nombre de classes par année (1 à 20) et nom sur les fiches, motif obligatoire, noté au journal (`utilisateur:classes`). Pour un vrai cas : double flux, cours multigrade, nom mal écrit.
- **Comptes existants** : ceux qui ont déjà plus de 2 classes de l'année les gardent, mais ne peuvent plus en créer. Leurs classes prennent toutes le nom de leur plus ancienne classe dès la prochaine synchronisation ou impression.

## 15/12/2026 — Groupes d'EPS

- Demande du propriétaire, après l'étude du concurrent (`ETUDE_CONCURRENT.md`, ligne « Groupes d'EPS ») : former des équipes équilibrées filles / garçons, les ajuster à la main et imprimer la fiche des groupes.
- **Répartition** (`epsRepartir` dans `public/app/eps.js`) : filles mélangées, puis garçons mélangés, puis élèves sans sexe indiqué ; chacun va dans le groupe qui a le moins d'élèves de son sexe, puis le moins d'élèves en tout. Résultat : filles, garçons et effectifs à un près d'un groupe à l'autre. Le mélange utilise `crypto.getRandomValues`.
- **Nouveaux élèves** : « Placer ces élèves dans les groupes » les répartit de la même façon sans déplacer les autres. « Refaire la répartition » demande confirmation, car elle efface les changements faits à la main.
- **Données** : `data.eps = { n, noms, aff }` dans le document de la classe (hors connexion, synchronisé). Aucun nouvel endpoint ; le serveur garde sa limite de taille de classe.
- **Fiche** : A4 vertical, même en-tête que les fiches de notes, deux groupes par ligne, lignes vides pour que les tableaux d'une même ligne aient la même hauteur. Type d'impression `eps` ajouté à `TYPES_FICHE` (essai, année scolaire ou fiche débloquée avec le carnet, comme les autres fiches).
- Aucun texte ni présentation repris du concurrent : seule l'idée du module vient de l'étude.

## 15/12/2026 — Scolarité des élèves : RED / NON RED, Sco-Clas, Sco-Total

- Définitions données par le propriétaire (15/12/2026) : **RED** = redoublant, l'élève reprend la classe ; **NON RED** = non redoublant. **Sco-Clas** = scolarité dans la classe (2 s'il la reprend, 3 s'il la reprend deux fois). **Sco-Total** = nombre d'années d'école depuis le CP1 (CP1 puis CP2 : 2 ; reprise du CP2 : 3 ; 2e reprise : 4).
- Le statut **se déduit** de Sco-Clas (RED dès 2) : on ne garde pas deux informations qui pourraient se contredire.
- Sco-Total ne peut pas être plus petit que « rang du niveau + Sco-Clas − 1 » (CP1 = 1 … CM2 = 6) : c'est la valeur proposée, et la liste commence à cette valeur. L'enseignant l'augmente pour un élève qui a redoublé une classe précédente. Fichéo n'enregistre `scoTotal` que s'il diffère de ce calcul, pour qu'il suive un changement de niveau de la classe ; `scoClas` n'est enregistré que pour un redoublant.
- Saisie dans les détails de l'élève (« ⋮ »), pas dans la ligne : à 360 px, la ligne n'a pas la place, et les redoublants sont peu nombreux. Par défaut, tout élève est NON RED.
- Pas encore de fiche : le tableau récapitulatif officiel attend la photo du modèle (rien n'est inventé).

## 15/12/2026 — Tableau récapitulatif

- Modèle : tableau récapitulatif d'une classe de CE2 envoyé par le propriétaire (PDF, 2 pages). Fichéo en reprend le contenu (tableaux, colonnes, intitulés) avec sa propre mise en page ; aucune donnée de ce document n'est reprise (noms d'élèves et nom du maître réels).
- **Âge** : le propriétaire a choisi « l'âge au jour de l'inscription de l'élève dans la classe ». Nouveau champ facultatif `inscription` (AAAA-MM-JJ) dans les détails de l'élève ; sans lui, le jour où l'élève a été ajouté dans Fichéo (`ajouteLe`). Un élève sans date de naissance n'est pas compté dans les âges, et l'écran le signale.
- **Colonnes** : celles du modèle pour le CE (âges 6 à 13 puis « 13+ », Sco-Total 3 à 6) ; pour le CP (4 à 10+, Sco-Total 1 à 4) et le CM (8 à 14+, Sco-Total 5 à 10), choix du propriétaire. Un âge au-dessus de la dernière colonne va dans « + » ; un âge plus petit, ou un Sco-Total hors colonnes, n'est pas placé et l'écran le signale (comme sur le modèle, où un élève trop jeune n'est pas compté dans le tableau des âges).
- **Matricule** : la colonne MAT du modèle (CE2) montre qu'un élève peut avoir un matricule avant le CM2 ; il devient facultatif dans les détails de l'élève à tous les niveaux. La saisie rapide dans la liste reste réservée au CM2.
- **Mise en page** : la hauteur des lignes s'adapte à l'effectif pour garder la page 1 entière (lignes vides comme sur le modèle quand il y a de la place) ; la page 2 commence toujours au tableau des âges. Au-delà d'environ 75 élèves, la page 1 continue sur une page de plus.
- Chants et récitations : texte libre (`data.recap`, 600 caractères chacun), imprimé tel quel.

## Admin : profil affiché pour chaque utilisateur (15/12/2026)
- La liste des utilisateurs montrait une étiquette seulement pour « Directeur » et « Conseiller », sous une colonne titrée « Enseignant » : le propriétaire ne savait pas qui était enseignant. La colonne s'appelle maintenant « Utilisateur » et chaque compte porte son étiquette (Enseignant, Directeur ou Conseiller, une couleur par profil).
- L'export CSV écrit le profil en clair (« Enseignant » et non « enseignant ») pour préparer des messages adaptés à chaque profil.

## Parrainage réservé aux parrains qui ont payé (15/12/2026)
- Crainte du propriétaire : des enseignants qui partagent leur lien pour cumuler des mois gratuits sans jamais payer eux-mêmes.
- Règle : la récompense (jours offerts) n'est donnée qu'à un parrain qui a déjà payé : une commande à lui confirmée, ou l'année reçue par la formule école payée par son directeur (`aPaye` dans `src/parrainage.js`).
- Sinon, elle n'est pas perdue : statut `attente`, avec ses jours. À chaque paiement confirmé, `libererRecompenses` donne les jours en attente à l'acheteur (et aux enseignants couverts par une formule école), dans la limite du plafond annuel. Cela pousse aussi le parrain à payer.
- Le collègue invité garde son essai plus long, que le parrain ait payé ou non. Un remboursement du collègue annule aussi une récompense en attente.
- « Mon compte » affiche « N jours vous attendent » ; l'admin, le statut « abonné, jours en attente ». CGU mises à jour (article 4).

## Habillage de Noël (15/12/2026)
- Du 15 décembre au 6 janvier, selon la date du téléphone : bonnet de Noël sur le logo (site, connexion, inscription, barre du haut de l'application), guirlande lumineuse sous l'en-tête du site et bandeau « Joyeuses fêtes de fin d'année ! ». Hors de ces dates, rien ne s'affiche : aucune action à faire pour l'enlever.
- Léger pour la 3G : une seule petite image SVG (`/img/bonnet-noel.svg`), le reste en CSS ; scintillement de la guirlande coupé si le téléphone demande moins d'animations.
- `?noel=1` ou `?noel=0` dans l'adresse force l'affichage (aperçu, tests).

## Promotion de Noël : l'année scolaire à 2 000 F jusqu'au 6 janvier (15/12/2026)
- Choix : réduire l'année scolaire (la formule qui rapporte), avec un argument simple (« le 1er trimestre est passé », l'année finit de toute façon le 31 août) ; 2 000 F au lieu de 2 500 F (montant rond, 80 % du prix gardé). Validé par le propriétaire.
- Programmée dans le code (`src/promo.js`) plutôt qu'à la main dans l'admin : le serveur applique le prix et revient seul au prix normal le 7 janvier à 0 h, sans rien à oublier. Si l'admin met un prix plus bas, c'est le sien qui compte. Les commandes déjà créées gardent leur montant.
- Affichage : prix barré dans l'application (formules) et sur le site (accueil, tarifs), texte « 2 000 F au lieu de 2 500 F jusqu'au 6 janvier » dans la FAQ et les messages de l'application, bandeau de Noël du site qui annonce l'offre. Les pages statiques gardent 2 500 F : c'est le navigateur qui remplace le prix quand le serveur annonce la promotion, donc rien à défaire après. CGV : phrase sur les promotions.
- Effet de bord connu : pendant la promotion, une classe de la formule école (2 000 F) coûte autant qu'une année seule ; « moins cher par classe qu'un abonnement seul » (vidéo des directeurs) n'est pas vrai jusqu'au 6 janvier.
- Ajout (15/12/2026, demandé par le propriétaire) : la formule école passe aussi à 1 500 F par classe pendant la promotion (`PROMO.prix.ecole`), pour qu'elle reste moins chère qu'une année seule ; « moins cher par classe qu'un abonnement seul » redevient vrai. L'espace directeur seul (5 000 F) ne change pas.

## Communauté WhatsApp des abonnés (15/12/2026)
- Demande du propriétaire : un bouton pour rejoindre une communauté WhatsApp, réservé à ceux qui paient, pour leur donner la primeur des informations.
- Le lien n'est pas écrit dans le code : il se colle dans l'admin (Réglages), car un lien d'invitation WhatsApp change quand on le réinitialise. Seuls les liens `https://chat.whatsapp.com/…` et `https://whatsapp.com/channel/…` sont acceptés (validation serveur). Champ vide = pas de bouton.
- « A payé » = même règle que le parrainage (`aPaye` : une commande payée, ou l'année reçue par la formule école payée). C'est le serveur qui décide (`GET /api/me/communaute`) : le lien n'est jamais envoyé à un compte en essai. Limite connue : un abonné peut transmettre le lien ; le propriétaire peut alors le réinitialiser dans WhatsApp.
- Le bouton est sur l'accueil (« Mes classes »), sous « Nouvelle classe ». Le lien est gardé sur le téléphone pour s'afficher aussi sans réseau, et effacé à la déconnexion.
- Changement (15/12/2026, demandé par le propriétaire) : deux boutons pour tous les inscrits. « Suivre la chaîne Fichéo » (chaîne WhatsApp ouverte à tous, `general.chaine`) et « Groupe des abonnés », mis en avant (couleur, plus grand, en premier). Pour un non-abonné, ce bouton porte un cadenas et « Réservé aux abonnés : abonnez-vous pour le rejoindre » et mène aux formules : il sert d'incitation à s'abonner. Le serveur dit seulement au non-abonné que le groupe existe, jamais son lien.
- Précision (15/12/2026, demandée par le propriétaire) : ordre et couleurs. 1) « Chaîne WhatsApp Fichéo », bouton vert, pour tous. 2) « Groupe VIP WhatsApp » : vert sans cadenas pendant l'abonnement, orange avec cadenas et « Réservé aux abonnés » sinon. Règle changée : « abonné » = abonnement **en cours** (`abonne_jusqua` dans le futur, ou espace directeur en cours, compte non suspendu), et non plus « a payé un jour ». À l'expiration, le serveur n'envoie plus le lien et le téléphone verrouille le bouton à la date de fin même sans réseau. WhatsApp ne retire pas les membres : le propriétaire le fait à la main s'il le souhaite.
- Correctif (16/12/2026) : WhatsApp ajoute maintenant « ?mode=… » à la fin des liens d'invitation, et l'admin refusait ces liens. Le serveur cherche désormais le lien WhatsApp dans le texte collé (même dans le message d'invitation entier) et n'en garde que la forme propre (`https://chat.whatsapp.com/CODE` ou `https://whatsapp.com/channel/CODE`) ; les faux domaines qui imitent WhatsApp restent refusés.

## Présences : registre d'appel par demi-journée (16/12/2026)
- Seul gros module du concurrent HDM qui manquait (voir ETUDE_CONCURRENT.md). Modèle : photo du registre de contrôle par demi-journée envoyée par le propriétaire (source DPFC ; le lien de partage n'a pas pu être ouvert depuis l'environnement de développement, la fiche suit donc la photo).
- Comptage par demi-journée, comme le registre : absence du matin = 1, de l'après-midi = 1, de la journée = 2. Présences possibles = élèves inscrits × demi-journées de classe du mois. Pourcentages arrondis au dixième.
- Jours de classe : du lundi au vendredi en journée entière par défaut, **à confirmer** (le mercredi, par exemple) ; l'enseignant règle ses jours habituels et change un jour précis (férié, congé, matin seulement, rattrapage un samedi). Un jour « matin seulement » compte une demi-journée ; une absence ce jour-là s'imprime « + ».
- Tous les élèves de la classe comptent comme inscrits pour le mois (pas de date d'arrivée ou de départ en cours de mois pour l'instant).
- Faire l'appel et voir les chiffres reste gratuit, même après l'essai ; seule l'impression de la fiche suit la règle habituelle (essai, abonnement, carnet). Fiche en A4 paysage : 31 jours, motif et totaux, bilan dans une colonne à droite comme sur le registre ; une page jusqu'à une trentaine d'élèves, l'en-tête du tableau se répète au-delà.

## Répartition mensuelle : progressions officielles DPFC (16/12/2026)
- Source : les programmes éducatifs et guides d'exécution DPFC du CP1 au CM2, envoyés par le propriétaire. Les tableaux de progression de chaque discipline ont été transcrits semaine par semaine dans `public/app/progressions.js` (textes du guide, sans rien ajouter). Quand le texte extrait des PDF était ambigu (cellules décalées), la leçon est placée sur les semaines indiquées par le tableau ; l'enseignant peut corriger la case.
- Mois et semaines : septembre S1–S2, octobre S3–S6, novembre S7–S10, décembre S11–S13, janvier S14–S17, février S18–S20, mars S21–S23, avril S24–S27, mai S28–S30, juin S31–S32 (tableaux de mathématiques du CP1, du CE1, du CE2 et du CM1, qui concordent). Le concurrent place les semaines 1 à 4 en décembre : erreur évitée. L'enseignant peut décaler les semaines d'un mois (6 au plus), car les écoles n'avancent pas toutes au même rythme.
- Du CE1 au CM2, EDHC et AEC alternent par quinzaine : les leçons d'EDHC sont aux semaines paires indiquées par le guide (S2, S4…), la séance k d'AEC est placée en semaine 2k−1 ; les autres semaines restent vides. Au CP, EDHC et AEC ont une leçon chaque semaine.
- Poésie : un poème s'étudie sur deux semaines (4 séances) ; la semaine suivante porte « (suite) ».
- Pas de ligne « Écriture » : le tableau lecture-écriture des PDF est trop décalé pour placer les lettres à la bonne semaine sans risque d'erreur, et la fiche du concurrent n'en a pas.
- Le guide du CE1 ne donne pas de progression d'EPS : la ligne reste vide, l'enseignant la remplit. L'EPS du CM1 est identique à celle du CM2 dans les guides.
- Données : seules les cases modifiées sont enregistrées (`d.repartition.cases`, une case vidée reste vide) ; une mise à jour des progressions profite donc aux cases non modifiées. Voir et corriger reste gratuit ; l'impression suit la règle habituelle (type `repartition`).
- Fiche en **A4 portrait, page entière** (retour d'un utilisateur, 16/12/2026) : imprimée depuis un téléphone, la fiche paysage sortait en portrait, rétrécie dans le haut de la page. Le portrait est le sens par défaut des téléphones ; le tableau s'étire maintenant sur toute la hauteur (lignes de même hauteur), en 10 pt. Une seule page même avec 6 semaines au CM2.
- Sous les intitulés « Le Maître » et « Le Directeur », 35 mm restent libres en bas de la feuille pour les signatures et les cachets (demande du propriétaire, 16/12/2026) ; le tableau garde le reste de la hauteur.

## Documents du directeur : effectifs prévisionnels et certificat de scolarité (16/12/2026)
- Documents reçus du propriétaire (PACC COGES, certificats de scolarité, effectifs prévisionnels, rapport de rentrée). Choix : d'abord les deux que Fichéo peut remplir avec ses propres données. Les noms d'institutions, adresses et numéros des modèles ne sont jamais repris : chaque fiche prend l'en-tête de l'école de l'utilisateur.
- **Effectifs prévisionnels** : fiche de l'école (type `ecole`, mêmes droits que les autres fiches du directeur). Chiffres = élèves des classes partagées de l'année, par niveau. **Majoration de 10 % arrondie à l'élève supérieur** (`Math.ceil(n × 11 ÷ 10)`, calcul en entiers pour éviter les erreurs d'arrondi des décimaux), niveau par niveau ; le total majoré est la **somme des niveaux majorés** pour que la ligne s'additionne sur le papier. La mention « Voir codification de poste de décembre » du modèle est gardée.
- **Certificat de scolarité imprimé par l'enseignant** (pas par le directeur) : c'est l'enseignant qui a les données de l'élève ; le directeur ne voit jamais les noms ni les notes des élèves. Le certificat porte le nom du directeur (saisi une fois par classe), il le signe et met le cachet.
  - Nouveau type d'impression `certificat` (compté par élève : `classe:certificat:idÉlève`).
  - Le tableau de scolarité ne contient que l'année en cours, remplie automatiquement (demande du propriétaire, 16/12/2026 : pas de lignes pour les années précédentes). Au CM2, pas de bilan annuel : la ligne reste à compléter à la main.
  - « Matricule DSPS » = le matricule de l'élève déjà saisi dans ses détails.
- Le rapport de rentrée attend la version du primaire (modèle reçu : préscolaire) ; le PACC COGES viendra plus tard.

## Exports Excel : liste de la classe et tableau récapitulatif (16/12/2026)
- Manques relevés face à HDM (export de la liste, export du récapitulatif). Même format que l'export des notes : CSV pour Excel en français, pas de vrai fichier .xlsx (aucune bibliothèque à charger sur un téléphone en 3G ; Excel et Google Sheets l'ouvrent directement).
- **Liste : gratuite**, même après l'essai : ce sont les données de l'enseignant (comme « Télécharger mes données »). Rien n'est compté comme impression.
- **Récapitulatif : payant comme son impression**. Avec le carnet, l'export utilise la même fiche que l'impression (`classe:recap`) : une fiche déjà débloquée s'exporte sans nouvelle fiche. Nouveau type `recap-export` pour les statistiques (onglet admin : ajouté aux « Exports »).
- Contenu du récapitulatif en tableaux simples, un sous l'autre, plus faciles à retravailler que la mise en page du modèle papier : par élève l'âge (au jour de l'inscription, comme la fiche), le statut, Sco-Clas et Sco-Total ; puis les tableaux des âges et des effectifs.

## Espace Inspection (IEPP) et formules des conseillers (16/12/2026)
- Demande du propriétaire : étendre Fichéo jusqu'à l'inspecteur, avec les services, l'intendance et les conseillers extrascolaires (organigramme d'une IEPP reçu, non reproduit). Fonctions proposées : celles de l'organigramme, sans aucun nom de personne.
- **Un seul payeur pour l'inspection : l'inspecteur.** Faire payer chaque chef de service compliquerait la vente et le suivi ; la formule IEPP couvre toute l'équipe et les conseillers des secteurs rattachés.
- **Durées de 12 mois** : l'inspection travaille toute l'année (pas d'arrêt au 31 août comme les classes). Formule mensuelle (30 jours) ou annuelle (365 jours), ajoutés à la fin de la formule en cours. Pas de renouvellement automatique : SasPay ne propose pas de prélèvement récurrent dans sa documentation.
- **Prix proposés au propriétaire et utilisés** (réglables dans l'admin) : IEPP 15 000 F/mois ou 150 000 F/an ; espace conseiller 1 000 F/mois ou 10 000 F/an. Le tableau de bord du conseiller reste gratuit ; seule l'impression est payante.
- **Réduction selon les classes couvertes** (choix du propriétaire) : part des classes de la circonscription (écoles vérifiées des secteurs reconnus) dont l'enseignant a une année scolaire ou une formule école en cours. ≥ 30 % : prix × 2/3 ; ≥ 60 % : prix × 1/3 ; arrondi à 100 F. Calculée par le serveur au moment de la commande. Plus l'inspecteur fait adopter Fichéo, moins il paie.
- **Conseillers déjà inscrits** (CGU acceptées avant le 17/12/2026) : impression gratuite jusqu'au 31/08/2027 (choix du propriétaire). Ordre des droits d'un conseiller : gratuité d'avant le lancement, espace conseiller payé, secteur dans une IEPP qui a la formule, essai.
- Ouverture de l'IEPP : formule en cours, ou essai de l'inspecteur (14 jours). Un membre de l'équipe n'a pas d'essai à lui pour l'IEPP.
- Le tableau de la circonscription refait le tableau de chaque école (plusieurs requêtes D1 par école). Suffisant pour une IEPP de quelques dizaines d'écoles ; à mettre en cache si les IEPP grandissent (limite de requêtes par appel du Worker).
- Tests : `tests/29-iepp.js`. Les tests 13 et 18 fixent la date d'inscription du conseiller avant le lancement (sinon ils changeraient de résultat après le 17/12/2026).

## Cadeau de Noël des conseillers (16/12/2026)
- Demande du propriétaire : l'espace conseiller gratuit jusqu'au 6 janvier, comme les autres formules en promotion, prix normal dès le 7 janvier 2027.
- SasPay ne permet pas une commande à 0 F : la gratuité est un **droit d'impression** (`noel`) donné par le serveur à tous les conseillers pendant la promotion (`promoActive`, `src/promo.js`, fin le 7 janvier à 0 h UTC = heure d'Abidjan). Il passe avant l'IEPP et l'essai ; un espace conseiller déjà payé garde son propre libellé.
- Pendant la promotion, aucun paiement d'espace conseiller n'est possible (409, message clair) : personne ne paie pour rien. La page montre les prix qui s'appliqueront après le 6 janvier, sans bouton.
- Rien à faire le 7 janvier : le droit disparaît tout seul. Le test 29 vérifie le comportement de la période en cours (avant le 7 janvier : « noel » ; après : essai, refus, IEPP).

## Impression du conseiller : ce qui est ouvert, ce qui ne l'est pas encore (16/12/2026)
- Question du propriétaire : l'espace conseiller est-il verrouillé tant que des écoles ne sont pas validées ? Réponse : en partie. Les bulletins de visite ne dépendent que du droit d'impression ; les chiffres et fiches des écoles demandent en plus un secteur reconnu (2 écoles vérifiées, chacune vérifiée par 2 enseignants ou par l'équipe).
- Pour éviter qu'un conseiller paie en croyant tout ouvrir : la page Impression affiche « Ce que vous pouvez imprimer » (bulletins / fiches des écoles avec « n sur 2 ») et un avertissement avant les boutons de paiement si le secteur n'est pas reconnu. Le serveur renvoie l'état du secteur avec la formule (`secteur: { reconnu, ecoles, seuil }`).
- La carte « Impression » est sur l'accueil du conseiller et sur la page « Créer mon secteur » : les bulletins s'impriment sans secteur.
- **17/12/2026 — Plan de session par groupes de niveau** (Lecture, Mathématiques) ajouté à côté du plan hebdomadaire, à la demande de la propriétaire, d'après la mise en page de fiches qu'elle a envoyées (A4 paysage, 4 jours, 3 lignes par jour). Seule la mise en page est reprise : aucun contenu d'activité n'est copié (les fiches modèles portent le nom et le copyright de leur auteur), l'enseignant écrit le sien. Noms des groupes modifiables (par défaut : Débutant-Lettre-Mot / Paragraphe-Histoire-Compréhension ; Débutant-1 chiffre-2 chiffres / Soustraction/Division). Un nouveau plan d'une autre discipline reprend la semaine du dernier plan ; du même modèle, la semaine suivante.
- **17/12/2026 — Directeur : case « Je tiens aussi une classe »** sous le profil Directeur (inscription et Mon compte), à la demande de la propriétaire. Cochée : « Mes classes » comme avant. Vide : l'accueil montre « Mon école » sans « Mes classes » (tant qu'il n'a aucune classe), avec un rappel vers Mon compte. Enregistrée par le serveur (`users.tient_classe`, booléen strict, sinon ignorée) ; inconnue pour les comptes d'avant = cochée, rien ne change pour eux.
- **17/12/2026 — Message « Aide au démarrage » (admin)** recentré : terminer l'inscription, renseigner tous les élèves de la classe, imprimer la liste de classe (« Exporter la liste (Excel) »), plutôt que le test ASER.


## Liste de classe imprimable (17/12/2026)
- Demande du propriétaire : après l'inscription, la première chose utile est de renseigner les élèves puis d'imprimer la liste de classe. Le message « Aide au démarrage » y renvoie.
- Fiche A4 portrait sur une page jusqu'à environ 40 élèves (lignes de 6,2 mm), ordre de saisie ou ordre alphabétique (choix gardé sur le téléphone). Type d'impression `liste` ajouté à `TYPES_FICHE` : mêmes droits que les autres fiches, compté dans l'admin.

## Bulletins de notes des élèves (18/12/2026)
- Demande du propriétaire : un bulletin pour chaque élève et chaque évaluation, selon le niveau de la classe, et un bulletin de fin d'année avec la synthèse et la décision du maître.
- Aucun modèle officiel unique de bulletin du primaire ivoirien trouvé en ligne : mise en page sur la forme courante (en-tête du ministère, DRENA, IEPP, école ; identité de l'élève ; tableau des matières ; moyenne, rang, moyennes de la classe ; observation du maître ; signatures du maître, du directeur et des parents).
- Rien n'est recalculé à part : barème, moyennes, rangs, moyenne annuelle et décision viennent de Notes et moyennes (`resultatsCompo`, `bilanAnnuel`, `decisionsFin`). Pas de bulletin de fin d'année au CM2 (demande du propriétaire, 18/12/2026) : le passage en 6e dépend du CEPE ; seuls les bulletins des évaluations et examens blancs s'impriment.
- Impression de type `bulletin`, identifiant `classe:bulletin:1…4|annuel` : une fiche du carnet débloque les bulletins de toute la classe pour cette évaluation (comme une fiche de résultats).

## Test ASER : 6 outils au lieu de 4 (18/12/2026)
- Demande du propriétaire : le test ASER compte désormais 6 outils. L'écran du test propose les numéros 1 à 6 (`ASER.outils` dans `public/app/aser.js`) ; le numéro proposé change toujours d'un élève à l'autre et d'un test à l'autre, en tournant sur les 6.
- Les résultats déjà saisis gardent leur numéro d'outil (1 à 4). La fiche imprimée recopie le numéro choisi : rien d'autre ne change.

## Service examens et concours, type d'école, préscolaire (18/12/2026)
- Demande du propriétaire : l'utilisateur précise s'il exerce dans une école primaire publique ou privée ; un espace pour le service examens et concours de l'IEPP (2 personnes) qui voit la synthèse des évaluations et du CEPE et les situations « Effectif par classe et par école » (modèle fourni : primaire public, primaire privé, préscolaire, récapitulatif), au fur et à mesure que directeurs et enseignants les renseignent.
- Choix du propriétaire (18/12/2026) : ajouter les niveaux PS, MS, GS ; le service peut saisir à la main une école absente de Fichéo ; évaluations et CEPE comme proposé (CEPE tiré des décisions de fin d'année du CM2) ; espace inclus dans la formule IEPP.
- Type d'école : demandé à l'enseignant et au directeur (inscription, et passage à ces profils), pas au conseiller ni à l'inspection. Le type d'une école est celui de son directeur ; une école dont le directeur n'a pas répondu est signalée « type non précisé » et n'entre pas dans les situations tant qu'il n'a pas répondu (rappel sur son accueil et dans Mon compte).
- Le service examens et concours est une fonction de l'équipe de l'inspection qui existait déjà (`sv-examens`). Limite de 2 vérifiée par le serveur au moment où l'inspecteur accepte ; une demande en plus reste en attente. Les autres fonctions de l'équipe gardent le tableau de la circonscription, sans l'espace examens.
- Écoles comptées : comme pour le tableau de la circonscription, les écoles vérifiées des secteurs reconnus. Une école pas encore vérifiée apparaît (ligne vide marquée *) pour que le service sache qu'elle manque.
- CEPE : inscrits = élèves des classes de CM2 ; présents = inscrits moins les abandons ; admis = décision « admis » du maître. Une école sans aucune décision n'a pas encore de CEPE. Il n'existe pas de saisie séparée des résultats officiels du CEPE : à revoir si le service a un modèle officiel à suivre.
- Numéro de la situation : tapé par le service au moment d'imprimer (gardé sur son téléphone), pas enregistré sur le serveur.
- Préscolaire : niveau choisi dans la liste seulement (jamais déduit du nom de la classe, pour ne pas confondre « GS » avec un autre nom). Les écrans de notes, d'ASER et les fiches PNAPAS sont masqués pour ces classes ; les fiches de résultats de l'école ne comptent pas leurs élèves.

## Colonnes ajoutées deux fois en même temps (18/12/2026)
- Constat : juste après la mise en ligne du 18/12, une requête (`/api/avis/publics`) a échoué avec « duplicate column name » : deux copies du serveur ajoutaient en même temps la nouvelle colonne `type_ecole`.
- Choix : chaque colonne manquante est ajoutée seule ; « duplicate column name » veut dire que l'autre copie l'a déjà ajoutée, l'erreur est ignorée. Toute autre erreur reste signalée.

## Nom du ministère et mercredi sans classe (18/12/2026)
- En-têtes des fiches (bulletins, certificats, cahier de notes, bulletins de visite, plans de session en groupes) : « MINISTERE DE L'EDUCATION NATIONALE, DE L'ALPHABETISATION ET DE L'ENSEIGNEMENT TECHNIQUE » (demande du propriétaire). Les mentions légales reprennent ce nom.
- Pas de classe le mercredi en Côte d'Ivoire : le plan de session hebdomadaire n'a plus que lundi, mardi, jeudi et vendredi (un mercredi déjà saisi dans un ancien plan reste dans les données, mais n'est plus affiché ni imprimé).
- Registre d'appel : le mercredi est « pas de classe » par défaut, donc grisé et hors des présences possibles. Les anciens réglages (enregistrés avant ce changement) sont lus sans le mercredi (`semaineV: 2` marque un réglage revu) ; l'enseignant peut toujours remettre le mercredi dans « Jours de classe habituels ».

## Barème officiel et « Mon barème » (19/12/2026)
- Demande d'un enseignant : dans son inspection, les compositions du CE au CM ont 4 matières (exploitation de texte, éveil au milieu, mathématiques sur 40 ou 50, dictée sur 20), total sur 140 (CE) ou 170 (CM), moyenne sur 20. Les IEPP n'ont pas toutes les mêmes consignes.
- Le barème actuel s'appelle désormais **Barème officiel**. Un second onglet, **Mon barème**, dans *Ma classe → Notes et moyennes → Barème des compositions*, laisse choisir les matières (parmi exploitation de texte, éveil au milieu, dictée, mathématiques, lecture, poésie-chant, EPS), le maximum de chacune (liste de 5 à 100) et la note de la moyenne (sur 10 ou sur 20). Seuil d'admission : la moitié.
- Rangé dans la classe : `d.notes.bareme = "perso"` et `d.notes.perso = { matieres, max, sur }`. Revenir au barème officiel garde « Mon barème » de côté. Les anciens maximums modifiés (`d.notes.max`) restent pris en compte avec le barème officiel, avec un bouton pour reprendre les maximums officiels.
- Mêmes matières pour les 4 compositions (au CM2, les examens blancs aussi : l'enseignant ajoute l'EPS s'il le faut). Pas de « Mon barème » au CP.
- Un maximum plus petit qu'une note déjà saisie est refusé avec un message clair. Une matière décochée garde ses notes, qui ne comptent plus.
- Le serveur (`src/synthese.js`) refait le même calcul et lit ces réglages avec prudence (matières inconnues ignorées, maximum invalide remplacé par 20). Dans un niveau où des classes sont sur 10 et d'autres sur 20, la moyenne du niveau est ramenée à la note la plus courante (à égalité, sur 20).

## Boutons Facebook et TikTok (19/12/2026)
- Demande du propriétaire : un endroit où l'utilisateur rejoint Fichéo sur ses réseaux. WhatsApp y était déjà (chaîne et groupe VIP) : la carte de l'accueil devient « Rejoignez Fichéo » et ajoute **Facebook** et **TikTok**, côte à côte, sous les boutons WhatsApp (tous les inscrits les voient, dans l'application, même sans abonnement).
- Les liens ne sont pas écrits dans le code : le propriétaire les colle dans l'admin (Réglages, `general.facebook` et `general.tiktok`), comme les liens WhatsApp. Champ vide : pas de bouton.
- Le serveur n'accepte que les domaines officiels (facebook.com et ses variantes www, m, web, fb.com, fb.me ; tiktok.com, vm.tiktok.com, vt.tiktok.com) et garde un lien propre en https (sans « ?… » de suivi ; un lien de vidéo TikTok devient le lien du profil). Un autre site, « javascript: » ou un faux domaine est refusé avec un message qui explique où copier le bon lien.

## Fiches de leçon : cases remplies automatiquement (20/12/2026)
- Demande du propriétaire, à partir d'une fiche de leçon d'enseignant (CP1, prélecture, « Le corps humain ») : quand l'enseignant indique la leçon, la séance et la documentation, Fichéo peut-il remplir le reste ? Première étape : les cases **sûres**, que Fichéo connaît déjà sans rien inventer. Le contenu pédagogique (habiletés, situation, déroulement) reste écrit par l'enseignant ; une aide par IA sera étudiée à part (coût, relecture, documentation officielle du fournisseur à lire avant).
- La fiche d'exemple venait d'un autre auteur : elle n'est pas dans le dépôt, seule sa structure a servi (cadre de titre, en-tête à deux colonnes, habiletés en rouge, déroulement en 4 colonnes « TC / TI »).
- Semaine d'après la date : rang de la semaine (du lundi au vendredi) dans le mois, parmi les semaines du mois de la Répartition mensuelle (septembre S1–S2 … juin S31–S32, ou le réglage de l'enseignant). La 1re semaine du mois est celle du 1er s'il tombe du lundi au mercredi, sinon celle du lundi suivant (le 1er janvier 2027, un vendredi : S14 la semaine du 4). Septembre : la rentrée est en fin de mois, ses deux semaines du guide sont les deux dernières du mois. Un samedi ou un dimanche compte pour la semaine qui suit (on prépare le lundi). Au-delà des semaines du mois : la dernière. Juillet et août : pas de semaine. L'enseignant peut toujours choisir la semaine à la main.
- Leçon : celle de la Répartition mensuelle (même source que la fiche du mois, cases corrigées comprises), donc les deux fiches concordent. Rien dans le guide pour cette semaine (EDHC ou AEC une semaine sur deux du CE1 au CM2) : la case reste vide avec un message.
- Durée : aucune source officielle reçue sur la durée des séances par discipline ; Fichéo reprend la durée de la dernière fiche de la même discipline, sinon la laisse vide. Si le propriétaire envoie l'emploi du temps officiel, la durée pourra être proposée dès la première fiche.
- Stockage : dans le document de la classe, comme les autres fiches, 120 fiches au plus par classe (le document est limité à 500 Ko par le serveur). Si les enseignants en font beaucoup plus, les ranger dans une table à part.
- Impression : règle habituelle (essai, abonnement, carnet), type `lecon`.
- **Fiches PNAPAS masquées au CM1 et au CM2** (demande du propriétaire, 20/12/2026) : plans de session, test ASER et fiches de réflexion n'apparaissent plus dans *Ma classe* de ces classes ; un lien direct affiche un message clair (pas d'écran vide ni d'erreur). Les fiches déjà créées restent dans le document de la classe (rien n'est supprimé) : elles réapparaissent si le niveau repasse au CP ou au CE.
- **CM1 et CM2 seulement** (précision du propriétaire, 20/12/2026) : ce modèle est la fiche de leçon de l'APC, utilisée au CM1 et au CM2, qui ne font pas le PNAPAS. Du CP1 au CE2 (PNAPAS), la carte est masquée dans Ma classe et un lien direct renvoie vers les plans de session ; aucune fiche ne peut y être créée.

## Aide par l'IA pour la fiche de leçon (20/12/2026)
- Demande du propriétaire : remplir automatiquement les cases pédagogiques (habiletés, situation, déroulement) à partir de l'en-tête. Choix du propriétaire : **Claude Haiku 5.5** (le moins cher : 0,10 $ / 0,50 $ par million de jetons, soit environ 0,001 à 0,003 $ par fiche), **abonnés seulement**, **5 propositions par jour** et par enseignant.
- Appel **côté serveur uniquement**, avec le kit officiel d'Anthropic (`@anthropic-ai/sdk`, version figée 1.23.0 dans `package.json`, première dépendance du projet). La clé est un secret de l'admin chiffré avec `MASTER_KEY`, comme les clés SasPay ; elle n'est jamais envoyée au navigateur, ni écrite dans un journal (les erreurs ne gardent qu'une raison courte : « cle 401 », « panne 500 »…).
- Réponse en JSON imposé (`output_config.format`, schéma fixe), réflexion adaptative, effort « medium ». Le serveur vérifie `stop_reason` (refus, réponse coupée) avant de lire le JSON, puis remet chaque champ aux limites de la fiche (`LC_LIM`) : rien de ce que renvoie l'IA n'est pris sans contrôle. `messages.parse()` n'est pas utilisé, car il lève une erreur sur un refus avant qu'on puisse le lire.
- Le kit envoie la clé en `Authorization: Bearer` et la version d'API 2026-10-21 (constaté en local). Les tests utilisent une imitation de l'API (`tests/mock-saspay.js`, `/anthropic/v1/messages`), seulement quand `DEV_LOGIN=1` (`ANTHROPIC_TEST_BASE`) : aucun appel réel, aucun coût.
- Les échecs (refus, panne, clé refusée) ne comptent pas dans les 5 du jour ; une limite de 10 essais par heure empêche de marteler l'API. Haiku 5.5 n'a pas de modèle de secours côté serveur en cas de refus : l'enseignant reçoit un message clair et remplit la fiche lui-même.
- Le texte d'instructions interdit d'inventer des références (manuel, page, document officiel) et de citer des personnes réelles ; la fiche affiche toujours « Proposition de l'IA : relisez-la et corrigez-la ». L'enseignant reste l'auteur.
- Déploiement : Cloudflare Workers Builds doit installer la dépendance à partir de `package.json` avant `wrangler deploy`. La documentation de Cloudflare n'est pas accessible depuis l'environnement de développement : à vérifier dans le journal du déploiement. Paquet du Worker : 287 Ko compressé (limite de l'offre gratuite : 3 Mo).

## Fiches de leçon + IA : formule à part au mois (20/12/2026)
- Demande du propriétaire : des revenus chaque mois. La fiche de leçon et l'aide par l'IA deviennent une formule à part **à partir du 7 janvier 2027 à 0 h** (heure d'Abidjan = UTC) ; les tarifs actuels (année scolaire, carnet) ne changent pas, mais ne couvrent plus les fiches de leçon ni l'IA. Choix du propriétaire : **1 000 F par mois**, ou **200 F la fiche de leçon** à l'unité.
- SasPay n'a pas de prélèvement automatique (aucun abonnement ni débit récurrent dans sa spécification OpenAPI) : « au mois » veut dire **30 jours payés une fois**, que l'enseignant renouvelle (un nouveau mois part de la fin du précédent). Offres `lecons_mois` (type `lecons`, colonne `users.lecons_jusqua`) et `lecon1` (type `lecon_unite`, réserve `users.lecons_credits`, valable 12 mois, à part du carnet), modifiables dans l'onglet Offres. Elles ne sont proposées et achetables qu'à partir du 7 janvier.
- **Premiers abonnés** (choix du propriétaire : « payé avant le 7 janvier ») : un accès à l'année accordé avant la bascule (année scolaire ou ancienne formule en jours, formule école payée par le directeur, jours offerts par l'admin ou le parrainage) garde les fiches de leçon et l'IA jusqu'à sa fin (31 août 2027). Calculé à chaque demande depuis la table `droits` (`cree_le` avant la bascule, `fin` à venir) : rien à migrer, un remboursement (fin = début) retire l'avantage.
- **Essai gratuit** : pas d'IA, et **une fiche de leçon par matière** (demande du propriétaire, 20/12/2026, appliquée tout de suite, pas seulement après le 7 janvier). La première fiche imprimée d'une matière devient la fiche d'essai de cette matière (table `essai_lecons`, une ligne par compte et par matière, posée par `POST /api/fiches/debloquer` après confirmation de l'enseignant) ; elle se réimprime pendant tout l'essai, même après des corrections. La matière est lue dans la classe enregistrée sur le serveur, jamais envoyée par le téléphone. Une autre fiche de la même matière se débloque avec le carnet (jusqu'au 6 janvier) ou une fiche de leçon à l'unité (ensuite), ou une formule. La limite vaut pour tout le compte (toutes classes confondues).
- Jusqu'au 6 janvier inclus, rien ne change ; la page Abonnement annonce l'avantage des premiers abonnés. Règles dans `src/lecons.js`, appliquées par le serveur (impression, déblocage, IA, offres) ; le téléphone reçoit les dates (`acces.lecons`) pour le mode hors ligne. Les tests avancent la date par un réglage réservé au développement (`dev.lecons.bascule`, lu seulement si `DEV_LOGIN=1`).
- Statistique d'impression : nouvelles valeurs de `pendant` : `lecons` (formule au mois), `fondateur` (premier abonné), `unite` (fiche de leçon achetée à l'unité).

## Aperçu des fiches non débloquées : 30 secondes (20/12/2026)
- Demande du propriétaire : empêcher les captures d'écran des fiches et limiter l'aperçu à 30 secondes, car des enseignants recopient les fiches à partir d'une capture. **Un site web ne peut pas bloquer une capture d'écran** (Android et iPhone ne le permettent qu'aux applications natives) : on la rend peu utile.
- Choix du propriétaire : seulement pour les aperçus **verrouillés** (fiche pas encore débloquée : essai fini, pas de formule). Pendant l'essai et avec une formule, la fiche s'affiche normalement.
- Aperçu verrouillé : filigrane au nom et au numéro WhatsApp de l'enseignant (une capture partagée le désigne), fiche floutée après 30 secondes, et aussitôt que l'application passe en arrière-plan (vignette des applications récentes). Sélection, copie et appui long étaient déjà bloqués. Recharger la page relance l'aperçu : c'est une gêne, pas une protection absolue ; la vraie protection reste que l'impression propre passe par le serveur.
- **Renforcé le 20/12/2026** (30 secondes suffisent pour une capture) : dans un aperçu verrouillé, **seuls le titre et l'en-tête de la fiche restent lisibles** ; tout le reste (déroulement, notes, moyennes, rangs…) est flouté dès l'ouverture. Une capture, à n'importe quel moment, ne montre rien à recopier. Le voile est placé dans le filigrane, il reste donc quand la fiche est redessinée.
- **Ajusté le 20/12/2026** (tout flouter cachait trop la fiche) : seule la **moitié gauche** sous l'en-tête est floutée ; la moitié droite n'est que **légèrement** floutée, pour que l'enseignant voie que c'est une vraie fiche sans pouvoir la recopier facilement. Le flou est placé **page par page** (un bulletin a une page par élève) : sur chaque page, l'en-tête, le titre et l'identité de l'élève restent lisibles, le flou commence au premier tableau (notes, déroulement…), ou juste après le titre quand il n'y a pas de tableau en haut (certificat).


## Fiche de leçon : séance et matériel remplis par Fichéo (20/12/2026)
- Demande du propriétaire : l'enseignant n'a plus à écrire la séance ni le matériel.
- Séance : la leçon suivie du numéro de la séance (1re, 2e… fiche de cette leçon dans la discipline, dans l'ordre des dates), par exemple « La reproduction des vertébrés (1) ».
- Matériel : un matériel courant par discipline (ex. sciences : planches illustrées, objets réels, ardoises, craie).
- Les deux restent modifiables ; une case modifiée garde le texte de l'enseignant, avec un bouton « Reprendre celui de Fichéo ». Les anciennes fiches gardent ce que l'enseignant avait écrit ; une case vide est remplie par Fichéo. L'aide par l'IA reçoit ces valeurs.

## Formule « Fiches de leçon + IA » au mois : fiches du mois seulement (20/12/2026)
- Demande du propriétaire : avec une impression illimitée pendant 30 jours, un enseignant pourrait imprimer en un mois toutes les fiches de l'année.
- Choix du propriétaire : avec la formule au mois, seules les fiches de leçon **datées pendant un mois payé, avec 7 jours de marge avant et après**, s'impriment. Le nombre de fiches n'est pas limité.
- Le serveur lit la date de la fiche dans la classe enregistrée (jamais envoyée par le navigateur) et la compare aux mois payés (droits des commandes « lecons », remboursements exclus, plus les 30 derniers jours de la formule en cours). Hors du mois, les autres droits s'appliquent (premiers abonnés, fiche à l'unité) ; sinon un message clair : changer la date ou prendre une fiche à l'unité. Le téléphone reçoit les périodes pour afficher le bon bouton.
- Limite connue : l'enseignant peut changer la date de la fiche ; la date imprimée sur la fiche est alors fausse pour un autre mois. L'aide par l'IA n'est pas concernée (5 propositions par jour).
- Pages publiques (tarifs, FAQ, CGV) et vidéo promo mises à jour. Le tutoriel `charte/video/formule-lecons/` dit encore « sans limite » dans la voix : à refaire avec une nouvelle voix.

## Assistant d'aide « Poser une question » (20/12/2026)
- Demande du propriétaire : un assistant IA qui répond aux questions des utilisateurs. Choix : tous les comptes, 20 questions par jour, Claude Haiku 5.5.
- Tout passe par le serveur (`/api/support`, `src/support.js`) avec la clé Anthropic déjà enregistrée (chiffrée) dans l'admin ; même interrupteur que l'aide IA.
- Connaissances : mode d'emploi de l'app + textes des pages FAQ, tarifs et installer (`src/support-pages.js`, généré par `site/build.py`), mis en cache côté Anthropic. Contexte du compte : profil, accès, dates ; jamais d'email, de numéro ni de clé.
- Le serveur ne garde pas les conversations (seulement le nombre de jetons, pour le coût) ; la conversation reste dans l'onglet (sessionStorage). Les échecs ne comptent pas dans les 20.
- L'assistant ne fait aucune action sur le compte et ne promet rien : paiement ou problème de compte → WhatsApp.

## Fiches de leçon APC + IA aussi au CP et au CE (20/12/2026)
- Correction du propriétaire : au CP et au CE, seuls le français et les mathématiques suivent le PNAPAS ; toutes les autres matières suivent l'APC.
- Fiches de leçon APC et aide par l'IA : CM1-CM2 toutes matières ; CP-CE toutes les matières sauf le français (poésie, lecture, expression orale et écrite, exploitation de texte) et les mathématiques. Au CP : EDHC, AEC, EPS (comme les progressions du guide). Les cartes PNAPAS restent au CP et au CE.
- Le serveur refuse l'IA pour le français et les maths au CP et au CE (`IA_PNAPAS`, `src/ia.js`).

## Messages WhatsApp automatiques (20/12/2026)
- Demande du propriétaire : un message WhatsApp automatique à l'inscription et un autre à l'abonnement.
- API officielle WhatsApp Cloud (Meta), documentation lue le 20/12/2026 : un message envoyé en premier par l'entreprise doit être un **modèle approuvé par Meta** ; les messages sont payants à l'unité ; l'accord (opt-in) de la personne est obligatoire.
- `src/whatsapp.js` : `POST https://graph.facebook.com/v23.0/{ID du numéro}/messages` avec un modèle ({{1}} = nom ; {{2}} = formule pour le paiement). Jeton chiffré (AES-GCM, `wa.jeton`), jamais renvoyé au navigateur.
- Accord : case **non cochée d'avance** à l'inscription (« J'accepte de recevoir des messages de Fichéo sur WhatsApp ») et dans Mon compte (`users.wa_optin`). Sans accord : aucun message.
- Un seul envoi par compte et par événement (`whatsapp_envois`, UNIQUE) ; un échec est noté dans les erreurs et ne bloque jamais l'inscription ni l'accès payé.

## 22/12/2026 — Photo de la liste d'élèves et carte « Prochaine étape »
- Constat (carte « Utilisation ») : 141 inscrits sur 208 créent une classe, mais seulement 77 ajoutent des élèves, et 28 impriment ; 10 des 28 qui impriment paient. Taper 40 à 60 noms sur un téléphone est le principal frein.
- Photo lue par Claude Haiku 5.5 (le moins cher, même clé que l'aide par l'IA), réponse en JSON imposé, noms nettoyés par le serveur. Rien n'est ajouté sans que l'enseignant vérifie et touche « Ajouter » : l'IA peut mal lire une écriture.
- Ouvert à tous, essai compris (c'est le moment où l'enseignant décide), 5 photos par jour et 10 par heure, quota séparé des fiches de leçon. La photo n'est pas gardée ; la page de confidentialité le dit.
- L'image est réduite dans le téléphone (1600 px, JPEG) pour la 3G. `createImageBitmap`, sinon lecture « data: » : les images « blob: » sont bloquées par la politique de sécurité de la page, qu'on ne relâche pas.
- Carte « Prochaine étape » calculée dans le téléphone, sauf « a déjà imprimé », donné par le serveur.

## 22/12/2026 — Relances WhatsApp de fin d'essai
- Constat du propriétaire : 208 inscrits, 11 abonnés, presque tous encore en essai (inscrits la dernière semaine). Les essais finissent fin décembre et début janvier, juste avant la rentrée.
- Deux modèles Meta (messages envoyés en premier = modèles approuvés, documentation lue le 20/12/2026) : `fin_essai` 2 jours avant, `essai_termine` dans les 3 jours après. Une fois par essai (`whatsapp_envois`, clé = date de fin de l'essai).
- Jamais à un compte qui a déjà payé (droit en cours ou paiement passé, carnet compris), ni sans la case WhatsApp, ni aux comptes sans vrai essai. Entre 8 h et 19 h (heure d'Abidjan), 40 au plus toutes les 10 minutes.
- Les numéros du Burkina (+226) reçoivent aussi les messages.

## 22/12/2026 — Burkina Faso : notes et moyennes d'abord
- Demande du propriétaire : commencer au Burkina par le calcul des notes et des moyennes, puis obtenir les autres fiches par les premiers inscrits.
- Aucun barème officiel burkinabè trouvé en ligne (recherche du 22/12/2026) : rien d'inventé, l'enseignant écrit ses matières et leurs maximums (choix du propriétaire : « barème réglable »). Dès qu'un bulletin réel est reçu, on pourra proposer un barème par défaut.
- Numéros burkinabè : 8 chiffres commençant par 5, 6 ou 7 (mobiles). Profils directeur, conseiller et services de l'IEPP : pas encore au Burkina (structures ivoiriennes).
- En-tête des bulletins : seulement « BURKINA FASO » et la devise (lue sur les documents du ministère burkinabè 2023-2025), la CEB et l'école ; pas de nom de ministère (il a changé plusieurs fois).
- Non vérifié : le paiement SasPay depuis un numéro burkinabè. À essayer avec un premier abonné avant d'en faire la publicité.

## 22/12/2026 — Journal de classe (CP1)
- Demande du propriétaire, avant l'ouverture au Burkina Faso. Modèle reçu en photo : journal de classe du CP1 de l'IEPP 2 de Tiassalé, année 2026-2027 (page de garde + double page par semaine « PREAPPRENTISSAGE »). Les photos (vrais noms d'école et de maître) ne sont pas gardées.
- Reproduit tel quel : 4 jours (pas de mercredi), rubriques imprimées dans chaque case (Discrimination Auditive / Visuelle, Expression Orale 1 à 10, Graphisme ; Prélecture, Enrichissement du Vocabulaire, Mathématiques, Comptine / Chant / AEC, EPS / EDHC / Graphisme et le drapeau du salut aux couleurs), « Visa du Directeur », pied de page « IEPP DE … ».
- Seulement au CP1 tant que les modèles des autres niveaux ne sont pas reçus (rien d'inventé). Le modèle est enregistré dans chaque semaine (`modele`), pour en ajouter d'autres sans toucher aux semaines déjà saisies.
- Saisie libre (titre de la leçon) : pas de remplissage automatique depuis les fiches de leçon, qui ne couvrent pas le français et les mathématiques au CP (PNAPAS). Données dans la classe (`data.journal`), synchronisées et lisibles sans connexion comme les autres fiches.

## 22/12/2026 — Réponse automatique sur WhatsApp
- Demande du propriétaire (vidéo « système client complet » : répondre à chaque prospect en quelques secondes, 24 h/24). Les publicités disent « écrivez FICHÉO sur WhatsApp ».
- Documentation officielle de Meta lue le 22/12/2026 : vérification GET (`hub.mode`, `hub.verify_token`, `hub.challenge`), signature `X-Hub-Signature-256` (HMAC-SHA256 du corps brut avec l'App Secret), notification `messages` (contacts, messages : from, from_user_id, id, timestamp, type, text.body ; statuses ignorés), message libre seulement dans les 24 h après un message de la personne, envoi `type: "text"` (4096 caractères au plus), « lu » avec `status: "read"`, notifications renvoyées jusqu'à 7 jours et parfois en double. Non lus : formats des messages bouton, interactif et image, page « typing indicators », `smb_message_echoes` (réponses tapées dans l'application WhatsApp Business) : non utilisés.
- `src/wa-bot.js`, route publique `/api/whatsapp/webhook` (avant le contrôle d'origine, comme le webhook SasPay) : signature vérifiée en temps constant, 401 sinon ; 200 rendu tout de suite, travail en tâche de fond ; un message traité une seule fois (`wa_messages_recus`, effacé après 30 jours) ; pas de réponse à un message de plus de 6 h (notification en retard) ni pour un autre numéro.
- Réponses : accueil (prénom WhatsApp, lien d'essai avec `utm_source=whatsapp`) au premier message ou à « FICHÉO » ; question → assistant de support (`repondreSupport`, mêmes règles et connaissances que dans l'application ; contexte du compte si le numéro est celui d'un inscrit), 10 réponses par contact et par jour, 300 par jour pour tout Fichéo (`wa_questions`) ; sans IA → message d'attente ; « HUMAIN » → pause du robot 24 h (aussi réglable dans l'admin) ; « STOP » → plus de réponse jusqu'à « FICHÉO » ; message non écrit → explication.
- Pas de détection des réponses tapées par l'équipe dans l'application WhatsApp Business (`smb_message_echoes` non vérifié) : la pause se fait par « HUMAIN » ou par le bouton « Je réponds moi-même » de l'admin.
- Vie privée : le texte des messages n'est jamais gardé ; `wa_contacts` garde numéro, nom WhatsApp, compte lié, dates et compteurs ; effacé après 12 mois sans message et à la suppression du compte lié.
- Secrets nouveaux, chiffrés (AES-GCM) et seulement masqués : `wa.app_secret`, `wa.webhook_verif`. Interrupteur `wa.bot.actif` (super-admin).

## 22/12/2026 — Photos des élèves sur les bulletins
- Demande du propriétaire : la photo de chaque élève en haut de son bulletin, prise par le maître avec son téléphone et gardée par Fichéo.
- Gardée sur le serveur (D1, table `photos_eleves`), pas dans les données de la classe : la synchronisation de la classe reste légère en 3G ; les photos ne sont chargées qu'à l'ouverture des bulletins.
- Taille fixée dans le téléphone : portrait 240 × 320 px, JPEG (10 à 20 Ko ; 60 000 caractères base64 au plus côté serveur). Assez pour un cadre de 24 × 30 mm imprimé.
- Le serveur vérifie que l'élève est bien dans une classe du compte (déjà synchronisée), que l'image est un JPEG, la taille, 150 photos par classe, 300 envois par heure.
- Données d'enfants : rappel « avec l'accord des parents » à l'écran, visibles par le seul enseignant, jamais envoyées à un prestataire, effacées avec l'élève, la classe ou le compte ; politique de confidentialité complétée.
- Placée à droite du tableau d'identité (en haut du bulletin, sous l'en-tête officiel) plutôt qu'entre les deux blocs de l'en-tête, pour garder l'en-tête officiel intact.

## 23/12/2026 — Fiche de leçon de français au CP et au CE
- Demande du propriétaire : les enseignants du CP et du CE doivent pouvoir imprimer une fiche de leçon de lecture / français.
- Le français (poésie, lecture, expression orale et écrite, exploitation de texte) est ajouté aux fiches de leçon du CP et du CE, avec l'aide par l'IA. Les mathématiques restent en plans de session (PNAPAS) : `LC_PNAPAS` (app) et `IA_PNAPAS` (serveur) ne contiennent plus que `maths`.
- Les plans de session, le test ASER et les fiches de réflexion restent au CP et au CE comme avant.

## 23/12/2026 — Fiches pratiques PNAPAS (français et maths, CP–CE) avec l'aide par l'IA
- Demande du propriétaire, avec les fiches pratiques PNAPAS de CE2 (lecture, expression orale, expression écrite, poésie, écriture, grammaire-conjugaison, maths acquisition et renforcement) et des fiches de maths de CP2.
- Au CP et au CE, la fiche de leçon d'une matière de français ou des maths devient une « fiche pratique PNAPAS » : même saisie, titre et rubriques PNAPAS à l'impression (« Contenus », « Support et mise en situation » en français, « Situation d'apprentissage » en maths, enseignant.e / apprenant.e.s).
- Les maths sont de nouveau proposées au CP et au CE (séance d'acquisition systématique ou de renforcement). L'écriture a sa discipline à part au CE1 et au CE2 (au CP, elle reste dans la lecture-écriture).
- L'IA a un second modèle (SYSTEME_PNAPAS) avec les séances types et les étapes de chaque discipline (Je fais / Nous faisons / Tu fais, Calculine, Recherche, Validation, Je suis capable…). Seule la forme des fiches est décrite : aucun texte des documents n'est recopié dans le code ni dans le dépôt. Les matières d'éveil gardent le modèle APC.

## 23/12/2026 — « Mon barème » aussi au CP
- Demande d'une enseignante de CP1 : chez elle, chaque matière est notée sur 15 (graphisme, AEC, EDHC, maths), pas sur 10.
- Au CP1 et au CP2, la carte Barème a maintenant les deux onglets. « Mon barème » y liste les matières du CP ; l'enseignant coche les siennes et choisit le maximum (5 à 100) et la moyenne sur 10 ou 20. Les notes déjà saisies gardent leur matière (mêmes identifiants que le barème officiel).
- Le calcul du serveur (`src/synthese.js`) suit la même règle (`monBareme`, liste `PERSO_CP`), pour que le tableau de l'école donne les mêmes moyennes.

## 23/12/2026 — Deux cartes : fiche de leçon APC et fiche pratique PNAPAS
- Demande du propriétaire, avec les annexes des documents de formation PNAPAS (français et maths CE2) : l'enseignant doit distinguer deux cartes et choisir. Le PNAPAS, c'est du CP1 au CE2, en français et en mathématiques ; tout le reste est en fiches APC, du CP1 au CM2.
- *Ma classe* : carte « Fiches de leçon APC » (du CP1 au CM2, toutes les disciplines, français et maths compris) et carte « Fiches pratiques PNAPAS » (du CP1 au CE2, français et maths seulement). Deux listes séparées.
- Chaque fiche enregistre son modèle (`modele`). Les fiches créées avant ce choix (français ou maths au CP et au CE, alors toujours en PNAPAS) restent des fiches pratiques PNAPAS.
- Fiche pratique PNAPAS : en-tête des documents de formation (Thème, Classe, Séquence, Semaine, Séance, Durée, Support, Date, Matériel, Fiche N°, Documents), contenus en liste, déroulement « enseignant.e / apprenant.e.s ». Durée proposée : 45 min en maths, 25 min en poésie et en écriture, 30 min ailleurs. Seule la structure des documents est reprise, aucun texte.
- L'IA choisit son modèle d'après le champ `modele` envoyé par l'application, vérifié par le serveur (`src/ia.js`, `lireDemande`) : PNAPAS refusé hors CP1–CE2 ou hors français et maths ; l'écriture n'existe qu'en fiche pratique PNAPAS au CE. Repères maths complétés (durées des étapes, calculine selon le jour, séances de renforcement et d'évaluation).
- Même formule « Fiches de leçon + IA » et même impression pour les deux sortes de fiches.

## 23/12/2026 — Message WhatsApp du lien de parrainage
- Demande du propriétaire : le message doit donner envie de cliquer et de s'inscrire, et citer tout ce que fait Fichéo, fiches de préparation en premier (la plus grande difficulté des enseignants) : fiches de leçon APC avec l'IA, fiches pratiques PNAPAS, plans de session, ASER, fiches de réflexion, notes et moyennes, présences, journal de classe, répartition mensuelle, tableau récapitulatif. Il commence par la difficulté, finit par l'essai gratuit et le lien. Sans prix. Au Burkina : notes et moyennes seulement (ce que Fichéo y propose).

## 23/12/2026 — Aperçu des liens : slogan « Fichéo : toute l’école dans un seul outil »
- Demande du propriétaire : l’aperçu WhatsApp du lien (image et texte) porte le slogan de Fichéo et un texte général (fiches APC et PNAPAS avec l’IA, moyennes, bulletins, présences, répartition), plus seulement le PNAPAS. Image `public/og.png` refaite (`charte/og/og.html`), titre et description de l’accueil changés. Adresse de l’image en `og.png?v=2` pour que WhatsApp et Facebook ne gardent pas l’ancienne en mémoire.

## 23/12/2026 — Fiche pratique PNAPAS : situation d’apprentissage au choix
- Les avis divergent (certains canevas PNAPAS ont une situation d’apprentissage, d’autres seulement une mise en situation, une accroche ou une consigne dans la Présentation) : demande du propriétaire, l’enseignant choisit « Avec situation » ou « Sans situation » sur sa fiche (`situationPn`, avec par défaut).
- « Sans » : la rubrique disparaît de la saisie et de l’impression ; l’IA n’écrit pas de situation (le serveur la vide aussi) et fait la Présentation par une accroche, un rappel ou une consigne. « Avec » : l’IA écrit la situation et la reprend en étape courte de la Présentation.
- Remplacé le même jour (document de formation transmis par le propriétaire) : en PNAPAS, la situation d’apprentissage devient la « mise en situation », en français comme en maths. Plus de choix avec ou sans : la rubrique s’appelle « Mise en situation » à la saisie et à l’impression ; l’IA l’écrit d’après la définition du document (étape d’entrée brève, concrète, motivante, liée à l’objectif : image, court récit, dialogue, question-problème, objet ou scène familière, avec quelques questions) et la reprend en étape « Présentation – Mise en situation ». Les fiches APC gardent la situation d’apprentissage.

## 23/12/2026 — Accès à vie offert par le super-administrateur
- Demande du propriétaire (offrir toutes les fonctionnalités, à vie, à un compte). Colonne `users.acces_vie` ; le serveur en déduit l’impression illimitée (`vueAcces`), les fiches de leçon APC et PNAPAS et l’aide par l’IA (`src/lecons.js`, `aVie`), sans date de fin (date envoyée : 1er janvier 2100, affichée « à vie »). Le nombre de classes ne change pas : 2, comme tout compte (correction du propriétaire, même jour).
- Réservé au super-administrateur, motif obligatoire, journal ; retirable. Pas de ligne dans `droits` (sinon le retrait laisserait l’avantage des premiers abonnés). Les 5 propositions de l’IA par jour restent (coût). L’espace directeur, conseiller ou IEPP n’est pas compris.
- Le lien de parrainage devient `/?p=CODE&v=2` : WhatsApp garde en mémoire l’aperçu de chaque adresse, et le lien d’un enseignant ne change jamais ; une adresse nouvelle force le nouvel aperçu. Changer `v` à chaque nouvelle image d’aperçu (`src/parrainage.js`).

## 23/12/2026 — Identité de l’enseignant sur chaque fiche de leçon APC et fiche pratique PNAPAS
- Demande du propriétaire, contre la fraude (un enseignant qui imprime des fiches pour d’autres) : en tête de chaque fiche, dans l’ordre hiérarchique, DRENA, IEPP, école, enseignant(e). Le nom est celui fixé pour les fiches du compte (`nomFichesActuel`, fixé par la première classe, le même que sur les autres fiches) ; DRENA, IEPP et école viennent de la classe (sinon du profil).

## 23/12/2026 — Exploitation de texte : choix de la partie de la séance
- Demande du propriétaire : en choisissant « Exploitation de texte 1 », une fenêtre demande Vocabulaire ou Orthographe ; pour « Exploitation de texte 2 », Grammaire ou Conjugaison (`f.volet`, bouton « Séance de » pour changer). La progression donne « partie 1 / partie 2 » : la fiche garde la partie choisie (`lcPartie`), le titre imprimé devient « EXPLOITATION DE TEXTE 1 – ORTHOGRAPHE ». La partie est envoyée à l’IA (validée côté serveur, `src/ia.js`).
- Fiches pratiques PNAPAS : la fenêtre dit « quelle séquence ? » et la case « Séquence de » (demande du propriétaire) ; les fiches APC gardent « séance ».
- Fiches pratiques PNAPAS : plus de ligne « Séance » (ni à l’écran ni à l’impression), la séquence suffit (demande du propriétaire). L’en-tête : Thème|Classe, Séquence|Semaine, Support|Durée, Matériel|Date, Documents|Fiche N°. L’IA ne reçoit plus de séance pour le PNAPAS. Les fiches APC gardent la séance.

## 23/12/2026 — Ancien abonné qui ne renouvelle pas
- Demande du propriétaire : après le premier abonnement, sans renouvellement, les fiches sont floutées. C’était déjà le cas (statut « expire » : aperçu flouté, filigrane au nom et au numéro, aperçu terminé après 30 s, impression bloquée, décidé à partir des dates envoyées par le serveur). Seul le message changeait : « Votre abonnement est terminé » au lieu de « Votre essai gratuit est terminé » quand le compte a eu un abonnement (`abonneJusqua` passé).

## 23/12/2026 — Page « Installez Fichéo » après l’inscription
- Demande du propriétaire : beaucoup d’enseignants ne retrouvaient plus Fichéo (pas d’icône, il fallait retrouver le lien). Juste après l’inscription, sur un téléphone où Fichéo n’est pas installé, une page plein écran « Dernière étape : installez Fichéo sur votre téléphone » (`#/installer-app`). Android : bouton « Installer Fichéo » quand Chrome le permet (beforeinstallprompt), sinon les 3 gestes ; iPhone : les 3 gestes dans Safari ; navigateur de Facebook, Instagram… : ouvrir dans Chrome ou Safari, bouton « Copier le lien ». « Continuer sans installer » reste possible.
- La page revient à la connexion (Google) sur un téléphone sans l’application, au plus une fois par jour. Pas de page sur ordinateur ni dans l’application installée. La connexion se fait avec Google (pas de lien par e-mail dans Fichéo) : la page suit donc l’inscription et la connexion.

## 24/12/2026 — Paiements « Échouée » (page expirée)
- Constat du propriétaire : des commandes Année scolaire « Échouée », raison « Page de paiement expirée sans paiement » : l’enseignant a ouvert la page SasPay sans valider (souvent solde à recharger). Aucun argent pris.
- Validité de la page de paiement portée de 1 h à 24 h (`DUREE_SESSION`, champ `expires_at` de SasPay) : l’enseignant peut recharger et revenir payer sur la même page ; un nouvel appui sur « Payer » réutilise la page encore valide.
- Admin, Commandes : bouton « Relancer sur WhatsApp » (message prêt, sans prix inventé : le montant de la commande) sur chaque commande échouée, et « A payé ensuite » quand l’enseignant a payé une commande plus récente.

## 24/12/2026 — Statistiques de l’admin
- Demande du propriétaire : nouvel onglet « Statistiques » (`/api/admin/statistiques`, admin seulement), mis à jour tout seul toutes les 30 s. Comptes inscrits par catégorie (enseignants, directeurs, conseillers, inspecteurs) : inscrits, abonnés, en essai, nouveaux en 7 j, venus en 24 h, Burkina. Écoles publiques / privées (écoles créées, enseignants, directeurs, d’après le type choisi dans le profil). Directeurs : inscrits, écoles créées, enseignants rattachés, enseignants par directeur (moyenne, médiane, maximum), demandes en attente, écoles rattachées à un secteur, répartition et 10 écoles les plus fournies. Conseillers, inspections, DRENA les plus représentées.
- Abonnés par DRENA : toutes les DRENA (et non plus les 10 premières), avec abonnés actifs, inscrits et part abonnée, triées par nombre d’abonnés.
- Abonnés par IEPP : même tableau que pour les DRENA (abonnés actifs, inscrits, part abonnée), chaque IEPP avec sa DRENA, triées par nombre d’abonnés.
- Abonnés par secteur pédagogique : même tableau, chaque secteur avec son IEPP (secteur écrit dans le profil).

## 24/12/2026 — Raison des paiements refusés
- L’admin montre, pour une commande non payée, la raison donnée par SasPay : `GET /transactions/{id}/`, champ `attempts[].error_message` (spécification OpenAPI SasPay). Lue quand la vérification trouve un paiement `FAILED`, gardée dans `commandes.motif_echec` (200 caractères), jamais montrée à l’enseignant.
- Constat : la page de paiement SasPay affiche le nom du compte marchand « MonPnapas » au lieu de « Fichéo » ; à changer par le propriétaire dans son tableau de bord SasPay (le nom ne vient pas de Fichéo).

## 24/12/2026 — Consigne Orange Money
- Constat : des enseignants tapaient leur code secret Orange Money sur la page SasPay et lisaient « code erroné ». Orange Money Côte d’Ivoire demande un code de paiement temporaire (doc SasPay, `GET /pricing/my-rates/`, `otp_instructions` : « composez #144*82# puis choisissez l’option 2 »). Consigne affichée sous le bouton « Payer » et sur l’écran « Vérification du paiement », pas au Burkina (la doc ne donne ce code que pour la Côte d’Ivoire).

## 25/12/2026 — Paiements « en attente »
- Constat du propriétaire : 7 paiements « en attente » inquiétants. La plupart sont des pages de paiement ouvertes sans paiement (la page reste valable 24 h, puis la commande passe « Échouée »). L’alerte de la Vue d’ensemble sépare maintenant les paiements tentés (une transaction SasPay existe : l’opérateur n’a pas encore confirmé, « Vérifier ») des pages ouvertes sans paiement (aucun argent pris, « Relancer sur WhatsApp », bouton aussi sur ces commandes après 1 h).
- Accueil de l’enseignant : le bandeau dit « Votre paiement n’est pas terminé. Touchez ici pour le reprendre ou voir où il en est. »

## 25/12/2026 — Espace Parents, phase 1 (le parent paie)
- Demande du propriétaire : une section pour que les parents voient les nouvelles de leur enfant ; « le parent paie ».
- Profil « Parent d’élève » à l’inscription : seulement le nom, le WhatsApp et les CGU (pas de DRENA, d’inspection ni de secteur). Pas encore au Burkina Faso.
- Un code par élève (`PA-` + 8 caractères sans 0/O/1/I/L), préparé par l’enseignant dans la classe (« Parents d’élèves »), imprimé sur des papiers à découper. Le parent tape le code ; l’enseignant **accepte** chaque demande. Avant l’accord, le parent ne voit ni le nom de l’enfant ni sa classe (un code deviné ne dévoile rien). 10 essais de code par heure, 6 enfants par parent, 3 parents par élève.
- Le parent voit seulement son enfant : absences du mois (registre d’appel) et motif, notes et moyenne des évaluations **publiées** par l’enseignant, moyenne de la classe, rang seulement si l’enseignant l’autorise. Jamais le nom ni les notes d’un autre élève. Calculs faits par le serveur (`src/parents.js`), réglages de publication dans des tables à part (`parents_publication`, `parents_reglages`) : le document de la classe n’est jamais modifié.
- Droit : l’essai gratuit du compte (14 jours), puis la formule « Suivi parent – 1 mois » (`parent_mois`, type `parent`, 30 jours, **200 F par défaut, modifiable dans Offres**), demande du propriétaire du 25/12/2026 : un abonnement mensuel plutôt qu’annuel. Pas de prélèvement automatique (mobile money) : le parent paie un mois quand il veut, les jours s’ajoutent (`users.parent_jusqua`). L’ancienne formule à l’année (`parent_an`) est désactivée une seule fois et peut être réactivée dans Offres. Un parent ne voit et n’achète que cette formule ; un enseignant ne la voit pas. Décidé par le serveur.
- L’enseignant peut retirer un parent, le parent peut retirer un enfant. Suppression du compte : liens et codes effacés.
- Pas encore : un vrai bulletin pour le parent (la page de l’enfant s’imprime), un interrupteur du directeur pour toute l’école, les messages WhatsApp aux parents. Une vérification auprès de l’ARTCI (données d’élèves mineurs) reste à faire par le propriétaire.

## 25/12/2026 — Réponse automatique : jamais aux contacts du propriétaire
- Constat : la réponse automatique répondait aussi aux amis du propriétaire (même numéro WhatsApp).
- Fichéo ne peut pas lire le répertoire du téléphone (Meta envoie seulement les messages reçus) : le propriétaire exporte ses contacts (.vcf) et les ajoute dans l'admin.
- Seule une empreinte SHA-256 de chaque numéro est gardée (`wa_exclus`), pas le numéro ni le nom. Un message d'un numéro exclu : aucune réponse, aucun « lu », aucune trace dans les contacts.

## 25/12/2026 — Page blanche sur un vieux téléphone
- Constat : sur le téléphone d'un client, « Essayer gratuitement » ouvrait une page blanche (seulement le logo). Le site marche sur un navigateur récent : le navigateur du téléphone ne comprend sans doute pas le JavaScript récent de l'application.
- `public/app/secours.js` (JavaScript ancien, ES5, chargé avant tout) : si rien ne s'affiche après 12 s, message « Fichéo ne s'ouvre pas sur ce téléphone » (mettre à jour Chrome, ou écrire sur WhatsApp), et signalement dans les Journaux (`app:page-blanche`, avec l'erreur et le navigateur ; route publique limitée à 5 par heure et par adresse).

## 25/12/2026 — Rappel WhatsApp aux parents
- Modèle `wa.modele.fin_parent` ({{1}} = nom) : 2 jours avant la fin du suivi (mois payé ou essai), tâche planifiée, 8 h–19 h, une fois par date de fin, parents ayant accepté les messages et suivant au moins un enfant.
- Les relances « essai » des enseignants et le message de bienvenue ne partent plus aux parents (textes faits pour les enseignants).

## 26/12/2026 — Compétence et Thème sur la fiche de leçon APC
- Demande du propriétaire : l'en-tête de la fiche APC n'avait ni « Compétence » ni « Thème ». Ajout des deux champs (saisis par l'enseignant : les progressions officielles de Fichéo ne donnent que la leçon de la semaine), repris de la fiche précédente de la même discipline.
- Fiche imprimée : Compétence, Thème, Leçon, Séance (avec Date, Niveau, Semaine, Durée), puis Matériel et Documentation sur toute la largeur.
- L'aide IA reçoit la compétence et le thème (APC) ; le support reste réservé aux fiches PNAPAS. Rien ne dépend de l'essai : seule l'aide IA est réservée aux abonnés.

## 26/12/2026 — Envoyer le code parent sur WhatsApp
- Sous chaque code de « Codes des parents » : bouton « Envoyer sur WhatsApp » (lien wa.me avec le message prêt : lien de l'app, profil « Parent d'élève », code). L'enseignant choisit le contact dans WhatsApp : Fichéo ne connaît pas le numéro du parent.

## 26/12/2026 — Le parent signale une absence ; l'enseignant la voit dans l'appel du jour
- Demande du propriétaire. Fiche de l'enfant (parent) : carte « Signaler une absence » (jour, moment : journée, matin ou après-midi, motif de 60 caractères au plus). Table `absences_parents` (une par enfant et par jour).
- Le serveur décide : lien accepté par l'enseignant, droit « parent » (essai ou Suivi parent), jour de classe de la classe (pas le mercredi par défaut, ni un jour marqué sans classe), entre il y a 7 jours et dans 30 jours, 20 envois par jour, 10 absences à venir au plus par enfant.
- Appel du jour (enseignant, en ligne) : encadré « Un parent a signalé une absence » (élève, moment, motif, parent) et bouton « Marquer absent », qui coche l'absence et écrit le motif s'il n'y en a pas. L'enseignant reste maître du registre : rien n'est coché sans lui.
- Une fois vue par l'enseignant, le parent ne peut plus annuler ni changer (il le prévient directement) ; avant, il peut annuler. Retirer le parent ou supprimer le compte efface ses signalements.

## 26/12/2026 — Page des formules : « Ce que Fichéo fait pour vous »
- Demande du propriétaire : mieux expliquer au client ce que fait Fichéo. En haut de la page des formules, une carte en phrases simples : liste de classe photographiée, appel du jour, notes, moyennes et rangs, fiches PNAPAS ; « Voir tout ce que fait Fichéo » ouvre le reste (fiches de leçon APC, répartition, récapitulatif, journal, EPS, export Excel, parents, sans connexion). Au Burkina : seulement liste, notes et moyennes, sans connexion.
- Quatre points visibles seulement, pour que les formules restent proches du haut de l'écran sur téléphone.

## 27/12/2026 — Listes de relance des directeurs (admin, Statistiques)
- Constat du propriétaire : 44 écoles sur 50 sans enseignant, 8 demandes en attente du directeur. Le tableau de bord de l'école ne s'ouvre qu'à 2 enseignants : il faut relancer les directeurs.
- Trois listes dans la carte « Directeurs » : demandes à accepter (de la plus chargée à la moins chargée), école sans enseignant ni demande (la plus récente d'abord), directeur sans école ; 200 lignes au plus chacune, comptes suspendus exclus.
- Même principe que les autres relances : un lien wa.me avec le message déjà écrit, envoyé par le propriétaire depuis son téléphone (pas d'envoi automatique : Meta exige un modèle approuvé pour un message envoyé en premier). « ✓ Envoyé » gardé dans le navigateur seulement.
- Placé dans la route des statistiques (`/api/admin/statistiques`, réservée à l'admin) pour ne pas toucher à l'écran Utilisateurs.

## 27/12/2026 — Carte « Relancer » pour tous les groupes (admin, Statistiques)
- Demande du propriétaire, après les relances des directeurs (« très efficace ») : la même chose pour les conseillers, les inspecteurs et les maîtres.
- Une seule carte « 📣 Relancer » en haut des statistiques : quatre groupes repliés (maîtres, directeurs, conseillers, inspecteurs), trois listes chacun. Elle remplace le bouton du haut et les listes du bas de la carte « Directeurs ».
- Maîtres : inscrit, rien payé en réel, pas d'accès en cours, pas suspendu (mêmes critères que les listes de l'écran Utilisateurs préparées par ailleurs). Message du Burkina adapté (notes et moyennes seulement) ; la mention du Cadeau de Noël disparaît seule après le 6 janvier et n'est pas proposée au Burkina.
- Conseiller et inspecteur : « vide » = aucune école (ou aucun secteur) acceptée et aucune demande. Pour l'inspection, les demandes comptent les secteurs et les membres de l'équipe.
- Nom `RELANCES_GROUPES` dans `public/admin/admin.js` : `RELANCES` est déjà pris par les listes de l'écran Utilisateurs.

## 27/12/2026 — Relances : au plus 10 par jour (compteur et pause)
- Le 27/12/2026, WhatsApp a limité le numéro du propriétaire pendant 24 h (« spam, message automatisé ou envoi groupé ») après de nombreuses relances envoyées en peu de temps depuis la carte « Relancer ».
- La carte compte les envois du jour (heure du téléphone, gardé dans le navigateur) ; à 10 : « Pause conseillée : reprenez demain » et une confirmation avant chaque nouvel envoi (refus = rien n'est ouvert). Pas de blocage dur : le propriétaire reste libre.
- Seuil choisi par prudence (demande du propriétaire) : WhatsApp ne publie pas de chiffre que nous ayons pu lire ; l'aide de WhatsApp n'est pas accessible depuis l'environnement de travail.

## 28/12/2026 — Saisie des notes : passage automatique à la matière suivante
- Demande du propriétaire : après la note du dernier élève, l'écran passe tout seul à la matière suivante (exploitation de texte → éveil au milieu → …), dans l'ordre du barème (officiel ou « mon barème », Burkina compris).
- Sur « Suivant » (ou Entrée) au dernier élève : la matière suivante s'ouvre sur la première note vide, le clavier reste ouvert, un message dit « Maintenant : <matière> ». Après la dernière matière : message et bouton « Voir les résultats » mis en vue.
- Le choix manuel des matières (puces en haut) reste possible.

## 28/12/2026 — Fiches de résultats : ordre alphabétique ou ordre de mérite
- Demande du propriétaire : après le calcul des moyennes, l'enseignant choisit l'ordre des élèves sur la fiche imprimée.
- Deux boutons au-dessus de la fiche : « Ordre alphabétique » (par défaut, comme les modèles reçus) et « Ordre de mérite » (rang 1 en haut ; ex aequo par ordre alphabétique ; absents et notes incomplètes à la fin). Le choix est gardé sur le téléphone.
- Vaut pour la fiche d'une évaluation, le modèle officiel du CM2, le bilan annuel et la liste des admis. L'export Excel reste par ordre alphabétique.

## 28/12/2026 — Fiches de leçon : histoire et géographie séparées
- Demande du propriétaire : chaque matière a sa fiche. La liste des disciplines propose « Histoire » et « Géographie » à la place de « Histoire-géographie » (du CE1 au CM2 ; rien au CP, comme avant).
- La répartition mensuelle garde une seule ligne « Histoire-géographie », car la progression officielle les mélange semaine par semaine : sa leçon de la semaine est proposée aux deux fiches (l'enseignant la change si besoin). Matériel propre à chacune.
- Les anciennes fiches « Histoire-géographie » restent lisibles, modifiables et imprimables. L'aide IA accepte les deux disciplines.

## 28/12/2026 — Admin : origine des abonnés actifs
- Question du propriétaire : « pourquoi 20 payeurs si 26 abonnés ? ». Sous « Abonnés actifs », une ligne « dont X payé eux-mêmes · Y par l'école · Z offerts par vous · W parrainage ».
- Calcul côté serveur : pour chaque abonné actif, le droit en cours qui finit le plus tard parmi ceux qui donnent des jours d'abonnement ; les achats sans abonnement (carnet, fiches de leçon, parent, espaces) sont écartés. « Autre » si aucun droit n'explique l'accès.

## 28/12/2026 — Préscolaire : fiches de préparation, évaluation et livret (proposition)
- Demande du propriétaire : « beaucoup d'utilisateurs réclament le préscolaire » ; ils réclament tout. Aucun modèle officiel reçu : le propriétaire a demandé une proposition simple, à faire vérifier par des enseignants du préscolaire.
- Fiches de préparation : domaine, activité, thème, objectif, matériel, durée, et un déroulement en étapes (3 proposées : mise en situation, activité principale, évaluation ; noms modifiables, 6 au plus) avec « ce que fait l'enseignant » et « ce que font les enfants ».
- Évaluation sans notes : par trimestre et par domaine, Acquis / En cours / Non acquis. Livret : une page A4 par enfant, cases cochées, appréciation de l'enseignant, signatures enseignant / directeur / parents.
- Domaines proposés (à confirmer) : langage oral, pré-lecture, graphisme et pré-écriture, pré-mathématiques, éveil et découverte du monde, motricité et éducation physique, comptines-chants-poésie, arts plastiques, vivre ensemble.
- Impression payante comme les autres fiches (types `prepa` et `livret`). Cahier journal du préscolaire : plus tard, avec un modèle.

## 28/12/2026 — Direction du préscolaire

- Demande du propriétaire : le préscolaire a sa direction séparée du primaire. Une école porte un **ordre** (`ecoles.ordre` : `primaire` par défaut, ou `prescolaire`), choisi par le directeur à la création et modifiable ; toute autre valeur devient `primaire` (serveur).
- Le tableau de bord additionne, par trimestre et par domaine, les évaluations A / EC / NA des classes PS, MS, GS partagées (`src/synthese.js`, `prescoClasse`). Seuls les élèves de la classe et les valeurs A, EC, NA comptent ; aucun nom d'enfant n'est renvoyé.
- Le profil reste « Directeur d'école » (pas de profil à part) : mêmes droits, même code d'école, même vérification.

## 28/12/2026 — Liste du personnel tapée par le directeur

- Demande du propriétaire : le directeur peut renseigner seul les noms de ses enseignants. Table `personnel` (nom, classe tenue, WhatsApp facultatif, 80 lignes au plus par école), routes `POST /api/ecole/personnel` et `PUT`/`DELETE /api/ecole/personnel/:id`, réservées au directeur de l'école ; tout est validé par le serveur (numéro au format +225 ou +226, pas deux fois le même numéro).
- La liste ne remplace pas l'adhésion : les chiffres d'une classe ne viennent toujours que de l'enseignant qui la tient dans Fichéo, et la vérification de l'école compte toujours 2 enseignants inscrits avec des numéros différents.
- Un enseignant inscrit avec un numéro de la liste voit l'invitation dans *Mon compte → Mon école* et la rejoint d'un geste (`POST /api/ecole/invitations/:id/accepter`) ; avec le code de l'école, il est accepté tout de suite. Son accord reste nécessaire (c'est lui qui touche « Rejoindre »). Le numéro WhatsApp n'étant pas vérifié par code, le directeur peut toujours retirer un membre.
- Le statut de chaque ligne (a rejoint l'école, inscrit, pas encore sur Fichéo) est calculé par le serveur. Fiche « Liste du personnel enseignant » imprimable (type `ecole`, comme les autres fiches de l'école).

## 28/12/2026 — Bénin : inscription ouverte, comme au Burkina Faso
- Demande du propriétaire : « Comme pour le Burkina, crée la possibilité aux enseignants du Bénin de s'inscrire. »
- Même formule que le Burkina (notes, moyennes, rangs, bulletins ; les autres fiches viendront des modèles envoyés par les premiers inscrits) : `PAYS_REDUITS = ["BF", "BJ"]` côté serveur, `estBf()` / `paysBf()` vrais pour les deux côté application, `infoPays()` donne le nom, l'en-tête et les mots propres à chaque pays.
- Numéros : le Bénin est passé à 10 chiffres (01 devant les anciens 8 chiffres) le 30/11/2024 ; le serveur accepte les deux formes et enregistre +22901XXXXXXXX. À confirmer avec les premiers enseignants béninois.
- Mots béninois : circonscription scolaire (CS) et département. Devise : « Fraternité – Justice – Travail ».
- L'admin affiche « Bénin » ; le bouton « Changer de pays » d'un compte béninois le repasse en Côte d'Ivoire (comme pour le Burkina).

## 28/12/2026 — Publier les vidéos sur la Page Facebook depuis l'admin
- Demande du propriétaire (« Fichéo est sur Facebook et TikTok, c'est sur ces deux qu'il faut travailler », puis « construis la page Publier sur Facebook »).
- Facebook : Reels Publishing API de Meta (Graph API v27.0), lue dans la doc officielle : `video_reels` start → envoi sur rupload (`Authorization: OAuth`, `offset`, `file_size`) → finish (`PUBLISHED` ou `SCHEDULED` + `scheduled_publish_time`), état par `?fields=status`. Code : `src/facebook.js`, écran `public/admin/facebook.js`, table `publications_fb`.
- Jeton de la Page chiffré (`fb.jeton`, AES-GCM), essayé auprès de Facebook avant d'être enregistré, jamais renvoyé ni écrit dans les journaux ; envoyé seulement dans les en-têtes, jamais dans l'adresse. Super-administrateur seulement. 30 vidéos par 24 h (limite de Meta) ; 60 Mo au plus (la vidéo passe par la mémoire du Worker).
- La doc Meta ne dit pas si l'application doit passer la vérification de Meta pour `pages_manage_posts` quand l'administrateur de la Page est aussi celui de l'application : à voir au premier essai réel.
- TikTok écarté : la Content Posting API interdit les outils de publication pour ses propres comptes et les logos ou marques dans les vidéos envoyées (règles officielles lues le 28/12/2026).

## 28/12/2026 — Bénin : en-tête officiel des fiches imprimées
- Demande d'une enseignante béninoise, relayée par le propriétaire : « Ministère des Enseignements Maternel et Primaire / Direction Départementale des Enseignements Maternel et Primaire d… / Circonscription Scolaire de… / École Primaire Publique ou Privée de… », à droite « République du Bénin, Fraternité – Justice – Travail ».
- `bjEntete` (bulletins.js) pour le bulletin, la liste de classe et la fiche des résultats (avec le cours, à droite) ; « publique » ou « privée » d'après le type d'école du compte. Les 12 départements reçoivent leur article (« de l'Atlantique », « du Borgou », « des Collines », « de la Donga »…) ; « CS », « EPP » ou « École » écrits par l'enseignant ne sont pas répétés.
- La liste de classe du Burkina et du Bénin portait encore l'en-tête ivoirien : elle prend maintenant celui de leurs bulletins.

## 28/12/2026 — Assistant et robot WhatsApp : connaissances mises à jour
- Un parent a reçu du robot WhatsApp « je ne connais pas d'espace Parent d'élève » : le mode d'emploi de l'assistant (`src/support.js`, utilisé aussi par le robot) ne parlait pas des parents.
- Ajouts : l'espace parents (profil, code de l'enfant, acceptation par l'enseignant, formule « Suivi parent »), le préscolaire et sa direction, la liste du personnel, le Burkina Faso et le Bénin. Un code de parent envoyé par l'enseignant est présenté comme une démarche normale.

## 28/12/2026 — Espace parents compris dans l'abonnement des professionnels
- Demande du propriétaire : les enseignants, directeurs, conseillers et inspecteurs abonnés ont l'espace parents (suivre leurs propres enfants) sans payer « Suivi parent ». Seuls les parents qui ne sont pas des professionnels inscrits paient.
- Serveur : `droitParent(u, now, inclus)` renvoie « inclus » si `abonnementPro` est vrai (année scolaire, accès à vie, formule fiches de leçon, espace directeur, formule conseiller, formule IEPP). Un professionnel sans abonnement a l'essai, puis doit s'abonner (pas de formule Suivi parent pour lui).
- Écran : « Mes enfants » dans le menu du compte (`#/mes-enfants`), pour tous les profils sauf parent. Test : `tests/52-parents-pros.js`.
- 29/12/2026 : si le maître de l'enfant n'est pas sur Fichéo, l'enseignant parent l'invite depuis « Mes enfants » (carte « Invitez le maître sur WhatsApp », message prêt avec son lien de parrainage : essai plus long pour le maître, jours gratuits pour le parrain selon les règles du parrainage).

## 29/12/2026 — Fiche de leçon APC d'EPS : étapes propres à l'EPS
- Un enseignant signale que les étapes des fiches ne sont pas respectées et envoie une fiche d'EPS de CE2 (document non versé dans Git).
- La fiche d'EPS a maintenant ses étapes : Présentation (prise en main, exploitation de la situation, mise en train), Développement (mise en place, pratique dirigée, objectivation), Retour au calme ; la situation s'appelle « Exemple de situation ». Les mêmes étapes sont données à l'IA (`src/ia.js`, `APC_DISC`). Test : `tests/53-eps.js`.
- À confirmer : la fiche reçue numérote « IV/ Retour au calme » sans montrer de III. Les fiches PNAPAS de lecture et de mathématiques au CE2, signalées aussi, attendent les modèles de l'enseignant.

## 29/12/2026 — Anciens navigateurs et connexions lentes
- Journaux : des pages blanches « Unexpected token '.' » (navigateurs qui ne comprennent pas « ?. ») et « page blanche sans erreur » (scripts encore en téléchargement après 12 s, en 3G lente).
- Mise en ligne : `wrangler.jsonc` lance `node outils/compat.mjs` (esbuild, dépendance figée en 0.28.2) qui copie `public/` dans `.compat/public/` (non versé) et réécrit le JavaScript de l'application et de l'admin pour Chrome 61 et plus. Les fichiers servis sont ceux de `.compat/public/` ; on continue d'écrire le code dans `public/`.
- `public/app/secours.js` (ES5) : ajoute Object.fromEntries, flat, flatMap et at s'ils manquent ; tant que les scripts se téléchargent, affiche « Chargement de Fichéo… » (jusqu'à 90 s) ; le message « navigateur trop ancien » seulement s'il y a une erreur ; sinon « connexion trop lente » avec « Réessayer ». Test : `tests/54-compat.js`.

## 29/12/2026 — Saisie des notes : passage automatique à la matière suivante
- Demande du propriétaire : le maître tape les notes de tous les élèves d'une matière ; à la note du dernier élève, l'écran glisse légèrement vers la matière suivante, sans toucher « Suivant ».
- Le passage se fait quand toutes les notes de la matière sont là (absents compris) et que la note du dernier élève ne bouge plus : 0,5 s si elle ne peut plus changer (2 chiffres après la virgule, ou le maximum), sinon 1,8 s (pour laisser taper 7 puis ,5). « Suivant » au dernier élève fait passer tout de suite. Test : `tests/07-notes.js`.
- Précision du propriétaire (29/12/2026) : c'est la dernière note qui manque qui déclenche le passage, pas le dernier nom de la liste (le maître peut noter dans le désordre) ; « Suivant » mène à la prochaine note vide. Une matière déjà complète à l'ouverture (pour corriger) ne bascule pas toute seule.

## 29/12/2026 — Gabon
- Demande du propriétaire : ouvrir Fichéo aux enseignants du Gabon, comme au Bénin (notes, moyennes, rangs, bulletins ; enseignant seulement).
- Numéros : 9 chiffres depuis le 6 avril 2024 (fin de la cohabitation avec les 8 chiffres, annoncée par l'ARCEP Gabon) ; mobiles 062, 065, 066 (Libertis, Moov) et 074, 077 (Airtel) ; de l'étranger, +241 et les 8 chiffres après le 0. Fichéo range « +241 » et 8 chiffres.
- En-tête : « RÉPUBLIQUE GABONAISE », devise « Union – Travail – Justice » (Constitution), province et circonscription (le primaire est organisé en circonscriptions dirigées par un inspecteur pédagogique, rapport UNESCO 2008). Aucun modèle officiel reçu : à faire vérifier par des enseignants gabonais.
- Liste du personnel : les numéros sont maintenant lus selon le pays du directeur (Bénin et Gabon compris ; avant, seulement Burkina ou Côte d'Ivoire).

## 29/12/2026 — Ambassadeurs par pays
- Demande du propriétaire : faire des premiers inscrits de chaque pays des ambassadeurs de la marque, payés sur les abonnements.
- Règle choisie par le propriétaire : **20 % des abonnements payés par SES filleuls** (inscrits avec son lien de parrainage), **pendant 24 mois** (730 jours) après l'inscription de chaque filleul.
- Comptent seulement : les paiements réels confirmés (`commandes.statut = 'payee'`, mode `live`), payés après la nomination et avant un éventuel retrait. Base : le prix payé (`montant_xof`), pas le net après frais SasPay. Une commande remboursée sort du calcul ; si elle était déjà versée, le reste à verser baisse.
- Calcul automatique (`src/ambassadeurs.js`), versement semi-automatique : le propriétaire envoie l'argent (Wave, Mobile Money) puis le note dans l'admin (jamais plus que le reste à verser). Raison : un retrait SasPay demande une IP de serveur autorisée (`403 ip_not_whitelisted`), que Cloudflare Workers n'a pas.
- Condition pour être nommé (ajout du propriétaire) : avoir payé l'abonnement annuel de Fichéo (« Année scolaire » ou ancienne offre « 1 an »), en paiement réel. Vérifiée par le serveur à la nomination.
- « À verser » s'affiche à partir de 5 000 FCFA. Seul le super-administrateur nomme, retire et note un versement ; chaque action est journalisée.
- L'ambassadeur voit sa page « Ambassadeur : ma part » (menu du compte) : sa part, ce mois-ci, ses filleuls abonnés (prénom et initiale seulement), les versements reçus, son lien d'invitation.

## 29/12/2026 — En-tête des fiches de leçon pré-rempli d'après le programme officiel
- Demande du propriétaire : remplir toutes les cases de l'en-tête d'après le programme de l'année, compétence comprise.
- Source : programmes éducatifs officiels CE1 à CM2 (PDF « Programme et guides », AUF, apprendre.auf.org) et CP1, CP2 (même collection, déjà utilisée pour les progressions). Le corps du programme donne COMPÉTENCE → THÈME → LEÇON.
- `public/app/programme.js` (généré par `outils/programme-ct.py`) donne, pour chaque niveau, discipline et semaine de la progression, la compétence et le thème : la leçon de la progression est rapprochée de la leçon du programme par les mots en commun ; poésie : compétence de l'oral et thème du poème donné par la progression. 1 190 semaines sur 1 380 sont reconnues ; les autres restent vides (sinon la fiche précédente de la discipline).
- Fiche APC : compétence et thème « remplis par Fichéo » (comme la séance et le matériel), modifiables, avec « Reprendre celui de Fichéo ». Les anciennes fiches gardent ce que l'enseignant a écrit.
- Fiche PNAPAS : Fiche N° = numéro suivant dans la discipline.
- Durée : le programme ne donne que le volume horaire de la semaine (ex. sciences CM1 : 1 h 45), pas la durée d'une séance ; elle reste reprise de la fiche précédente en attendant les durées officielles de l'emploi du temps.

## 29/12/2026 — Mali, Sénégal, Cameroun, Togo, Niger ; drapeaux à l'inscription
- Demande du propriétaire : un espace pour ces cinq pays, comme au Bénin et au Gabon (notes, moyennes, rangs, bulletins ; enseignant seulement), et le drapeau à côté du nom de chaque pays à l'inscription (émoji drapeau : affiché sur Android ; sur un vieil ordinateur Windows, deux lettres à la place).
- Numéros (plans de numérotation UIT et régulateurs ; préfixes mobiles pris larges pour ne refuser aucun vrai numéro) : Mali +223 (8 chiffres, 5 à 9), Niger +227 (8 chiffres, 7 à 9), Togo +228 (8 chiffres, 7 ou 9), Sénégal +221 (9 chiffres, 70 à 78), Cameroun +237 (9 chiffres, 6).
- En-têtes : nom officiel et devise de chaque République ; circonscription : CAP (Mali), IEF (Sénégal), inspection d'arrondissement IAEB (Cameroun), IEPP (Togo), inspection (Niger) ; niveau au-dessus facultatif (académie d'enseignement, inspection d'académie, région, direction régionale). Aucun modèle officiel reçu : à faire vérifier par des enseignants de chaque pays.
- Liens d'inscription : `…/app/?pays=ml`, `sn`, `cm`, `tg`, `ne`.
- Fiche de leçon : si le programme ne donne ni thème ni compétence (ex. l'EPS n'a pas de thème dans le programme officiel), un message le dit sous la case.

## 30/12/2026 — Préscolaire : fiche de préparation au modèle et au programme officiels
- Le propriétaire a envoyé le programme éducatif et le guide d'exécution de la petite, moyenne et grande section (Côte d'Ivoire). Les PDF restent hors du dépôt ; seules les données utiles sont transcrites dans `public/app/presco-prog.js`.
- Disciplines officielles (régime pédagogique) : AEC, AEM, EDHC, EPS, Français, Mathématiques. Par section et par discipline : thème (pour l'EPS, qui n'a pas de thème : « Compétence n »), leçon, nombre de séances, tableau des habiletés et des contenus, exemple de situation quand le programme en donne un (135 leçons sur 204).
- Extraction : cellules des tableaux lues dans les PDF (pdfplumber), puis contrôle automatique (leçons manquantes, verbes en double, nombres de séances) ; 13 leçons d'AEM sans tableau tracé et la leçon « Jeux d'écoute et de reproduction » de la MS (titre absent du texte) recopiées à la main.
- Modèle de fiche : celui des « exemples de fiches » des guides (discipline, thème, leçon, séance, matériel, documentation, niveau, semaine, date, durée, habiletés et contenus, situation, déroulement en 4 colonnes). Étapes proposées : présentation (rappel des prérequis, découverte de la situation), développement (exploitation de la situation), évaluation, avec la stratégie « travail collectif / de groupes / individuel » ; tout est modifiable. Durées pré-remplies avec celles des exemples du guide ; vides quand le guide n'en donne pas.
- Le choix d'une leçon remplace thème, habiletés et situation après confirmation si la fiche en contenait déjà. Les fiches créées avant (champ `domaine`) gardent l'ancien modèle, à l'écran et à l'impression.
- Le fichier du programme (≈ 100 Ko, ≈ 20 Ko compressé) n'est chargé qu'à l'ouverture d'une fiche du préscolaire, puis gardé par le service worker ; s'il ne se charge pas, un message simple le dit et la fiche reste remplissable à la main. Programme de Côte d'Ivoire : non proposé dans les espaces des autres pays.
- L'évaluation et le livret gardent pour l'instant les neuf domaines Fichéo (voir TODO).

## 30/12/2026 — Préscolaire : évaluation et livret selon le programme officiel
- Demande du propriétaire : « Fais aussi l'évaluation et le livret selon le programme officiel. » Le programme éducatif ne contient ni modèle de livret ni échelle d'évaluation : il fixe les disciplines et leurs compétences. L'évaluation se fait donc par compétence officielle ; l'échelle Acquis / En cours / Non acquis et la mise en page du livret restent des choix Fichéo, à ajuster si un modèle officiel de livret est reçu.
- Compétences (`PR_COMP`, mêmes clés dans `src/synthese.js` et `public/app/ecole.js`) : AEC 3, AEM 7 (repérage, temps, plantes, animaux, corps humain et aliments, états de la matière, objets techniques simples — ce dernier en MS et GS seulement), EDHC 5 (activités productives en MS et GS seulement), EPS 2, Français 4, Mathématiques 3. Petite section : 22, moyenne et grande section : 24. Libellés courts tirés de l'énoncé officiel, énoncé complet affiché à l'écran.
- Écran : trimestre, discipline, compétence (Français · communication orale par défaut), puis A / EC / NA pour chaque enfant. Livret : une page A4 par enfant (discipline en colonne fusionnée, compétences, trois colonnes, légende, appréciation, signatures enseignant / directeur / parents) ; un test vérifie qu'il tient sur une page.
- Les évaluations faites avant par domaine restent dans les données : le livret d'un enfant qui n'a que celles-là s'imprime avec l'ancien tableau ; le tableau de bord du directeur ne compte plus que les compétences officielles.
- Livret (demande du propriétaire, 30/12/2026) : en bas, trois grandes cases de 44 mm de haut pour les signatures et cachets (enseignant(e), directeur « signature et cachet », parents) ; tableau resserré (9 pt) pour que tout tienne sur une page A4.

## Aide par l'IA au préscolaire (30/12/2026)
- Demande du propriétaire : bouton « Remplir avec l'aide de l'IA » sur la fiche de préparation du préscolaire. Même route (`/api/ia/lecon`, `modele: "presco"`), même interrupteur, mêmes droits (abonnés) et mêmes 5 propositions par jour au total que les fiches du primaire.
- L'application envoie les habiletés, contenus et situation du programme officiel : l'IA les reprend et rédige surtout le déroulement en 4 colonnes (et le matériel s'il manque). Ce que l'enseignant a déjà rempli (habiletés, situation, matériel) est gardé ; seul le déroulement est remplacé, après confirmation.
- Consignes propres à l'âge (3 à 6 ans : jeu, manipulation, phrases très courtes, pas de paroles de comptine inventées) et repères EPS d'après les fiches de séance du guide.

## Aide par l'IA pendant l'essai gratuit (30/12/2026)
- Le propriétaire veut que les enseignants en essai goûtent l'IA avant de s'abonner, et m'a laissé choisir : **3 propositions pour tout l'essai de 14 jours** (`IA_ESSAI`, `src/ia.js`), fiches du primaire et du préscolaire confondues, comptées par le serveur sur toutes les propositions du compte (pas par jour). Assez pour voir le gain de temps, pas assez pour s'en passer ; une par jour en aurait donné jusqu'à 14.
- Le bouton affiche « Essai gratuit : il vous reste N essais de l'IA » ; une fois les 3 utilisés, il est grisé puis remplacé par « Abonnez-vous pour continuer » avec le lien vers les formules. Essai terminé : réservé aux abonnés, comme avant.
- Préscolaire, aide IA : si la documentation est vide, le bouton remet « Programme éducatif et guide d'exécution » (mention des fiches exemples des guides), 30/12/2026.
- Fiche de réflexion : IEPP et DRENAET prises du profil (inscription) quand la classe ne les a pas, comme les fiches de leçon (30/12/2026).

## Aide par l'IA sur le plan de session et la fiche de réflexion (30/12/2026)
- Demande du propriétaire : l'IA aussi sur le plan de session et la fiche de réflexion, avec les 3 essais de l'essai gratuit. Même route (`/api/ia/lecon`, modèles `plan`, `planG`, `reflexion`), même interrupteur, mêmes droits ; les **3 essais sont communs** à toutes les fiches (leçon, préscolaire, plan, réflexion), et les abonnés gardent 5 propositions par jour au total.
- Plan hebdomadaire : d'après le niveau, l'objectif du mois et l'objectif de la semaine (obligatoire), l'IA propose les 8 séances (objectif, activités, stratégie, matériel, durée) ; les commentaires du maître sont gardés.
- Plan par groupes de niveau : d'après les noms et objectifs des deux groupes, 3 lignes par jour (activité commune, puis chaque groupe à son niveau) ; les durées sont gardées.
- Fiche de réflexion : l'IA ne sait pas ce qui s'est passé en classe. Elle ne travaille que sur les rubriques où le maître a écrit quelque chose : elle met ses notes au propre sans rien ajouter, et propose des suggestions là où un aspect à améliorer est noté. Une colonne vide chez le maître reste vide (contrôlé par le serveur). Sans aucune note, la demande est refusée sans compter d'essai.
- Fiche de réflexion : IEPP et DRENAET reprises du profil quand la classe ne les a pas.

## Statistiques par pays et comptes démo (30/12/2026)
- Demande du propriétaire : l'admin ne montrait que le Burkina, alors que des enseignants du Sénégal sont inscrits. Onglet « Statistiques » : carte **« Par pays »** (les 9 pays de l'inscription, même sans inscrit : inscrits, abonnés, en essai, nouveaux 7 j, venus en 24 h). La colonne « Burkina » du tableau par catégorie est retirée.
- « Changer le pays » d'un compte propose les 9 pays (avant : Côte d'Ivoire ou Burkina seulement).
- **Comptes démo** (onglet du même nom, super-administrateur seulement) : un compte par pays autre que la Côte d'Ivoire (8), identifiant fixe `demo:<PAYS>` qu'aucune connexion Google ne peut prendre. Le serveur donne un lien à usage unique valable 10 minutes (seule l'empreinte du code est gardée) ; le lien ouvre une session sur le compte démo. Accès à vie offert, aucun numéro WhatsApp ni accord pour les messages (rien ne part vers un vrai numéro), simple utilisateur (pas d'admin). Exclus de toutes les statistiques de l'onglet « Statistiques » (et des relances, car ils ont l'accès à vie). Code : `src/demos.js`, `public/admin/demos.js`.
- Correction (30/12/2026, vue en tournant le tutoriel) : un compte démo arrivait sur l'écran d'inscription, car « inscription terminée » demandait un numéro WhatsApp. Pour les comptes `demo:<PAYS>` seulement, l'inscription est terminée sans numéro (`vueUser`, src/worker.js).
- Correction (30/12/2026, signalée par le propriétaire) : « Mon compte » et l'inscription demandaient encore un numéro WhatsApp au compte démo. Pour `demo:<PAYS>`, le serveur ne demande plus de numéro, n'en garde jamais (même tapé) et refuse l'accord pour les messages ; l'écran « Mes coordonnées » cache le champ WhatsApp et la case des messages.
- Choix : un lien plutôt qu'un bouton qui change de compte dans la même fenêtre, pour pouvoir l'ouvrir dans une fenêtre de navigation privée sans perdre la connexion à l'admin.

## Matières de Côte d'Ivoire par défaut hors Côte d'Ivoire (30/12/2026)
- Demande du propriétaire : dans les 8 autres pays, devoir écrire ses matières avant toute note décourageait ; aucun abonné de ces pays n'avait encore imprimé de fiche.
- Une classe sans matières reçoit d'office celles de Côte d'Ivoire pour son niveau (mêmes notes maximales, moyenne sur 10 du CP au CE, sur 20 au CM). Les compositions s'ouvrent tout de suite ; « Mes matières » permet de renommer, de retirer, d'ajouter une matière et de changer une note maximale.
- Pas de liste propre à chaque pays : aucune liste officielle et à jour des matières du primaire n'a été trouvée (Sénégal, Mali, Burkina…). À faire dès qu'un enseignant envoie la photo d'un bulletin ou d'une fiche de composition de son pays.
- Carte « Écrivez à Fichéo » (30/12/2026, demande du propriétaire) : hors Côte d'Ivoire, en bas de Notes et moyennes, un bouton WhatsApp invite à envoyer la photo d'une fiche, le nom de ses matières ou toute idée.

## Installation sur le téléphone et alertes de l'admin (30/12/2026)
- Demande du propriétaire : certains enseignants n'ont pas réussi à installer Fichéo et ne retrouvent plus comment faire. Avant, rien n'était mesuré.
- L'application (public/app/installation.js) signale une fois par jour et par appareil « installée » ou « navigateur » et le système (android, ios, ordinateur) : table `appareils`, route `POST /api/me/appareil`. Rien d'autre (ni modèle, ni adresse IP). « Installé » reste acquis une fois vu.
- Admin → « Installation » : chiffres (installés, pas installés sur téléphone, ordinateur seulement, pas encore vus), liste des enseignants qui ouvrent Fichéo dans le navigateur de leur téléphone, message tutoriel Android et iPhone prêt à copier, et bouton WhatsApp par enseignant (message avec son prénom et les gestes de son téléphone). Comptes démo et parents exclus.
- Bandeau d'alerte en haut de chaque page de l'admin (`GET /api/admin/alertes`) : aide par l'IA coupée, clé Anthropic absente, ou au moins 3 erreurs de l'IA en 24 heures. Demande du propriétaire après qu'une enseignante a été renvoyée vers WhatsApp par le bouton « Aide ».

## DRENA, IEPP et école obligatoires sur les fiches de préparation (30/12/2026)
- Demande du propriétaire (anti-fraude) : une fiche de leçon imprimée avec DRENA, IEPP et école vides pouvait être complétée à la main et servir à un autre enseignant.
- Fiches de leçon APC et PNAPAS, fiche de réflexion, fiches du préscolaire : la DRENA et l'IEPP imprimées sont celles du profil de l'enseignant (gardées par le serveur), sinon celles de la classe ; l'école est celle de la classe (`identiteFiche`, public/app/lecons.js).
- Si l'une manque, le bouton Imprimer est remplacé par un petit formulaire qui demande seulement ce qui manque ; DRENA et IEPP vont dans le profil (`POST /api/me/profil`), l'école dans la classe. Une seule fois.
- Les plans de session gardent leur modèle officiel (sans ces lignes).

## Plans de session : un seul modèle officiel en couleur ; l'IA remplit toutes les fiches (30/12/2026)
- Demande du propriétaire, déçu après un essai : le « Plan hebdomadaire » s'imprimait en noir et blanc, sans en-tête, alors que le plan par groupes de niveau suivait le modèle officiel en couleur. Les deux s'impriment désormais pareil : en-tête République / Ministère, année scolaire, titre encadré, cadre MOIS / SEMAINE / NIVEAU / DRENA / IEP / ÉCOLE, tableau des objectifs, lignes teintées, A4 paysage en 2 pages (lundi-mardi, jeudi-vendredi). La colonne « Commentaires / observations » est gardée.
- Plans : l'IA n'exige plus d'objectif écrit. Elle remplit tout (objectifs du mois et de la semaine s'ils sont vides, toutes les séances). Les objectifs écrits par l'enseignant sont gardés tels quels.
- Fiche de réflexion : l'IA remplit maintenant toutes les rubriques et les trois colonnes. Elle met au propre les notes du maître et, pour les cases vides, propose des observations générales et prudentes (sans nom, sans chiffre), d'après le niveau, la matière et le plan de session de la même semaine. Cela remplace la règle du 30/12 « une case vide reste vide ». L'enseignant relit et corrige avant d'imprimer (message affiché après chaque proposition).

## Toutes les fiches personnalisées : nom, école, IEPP, DRENA, secteur pédagogique (30/12/2026)
- Demande du propriétaire (anti-fraude), à la suite de la décision du même jour sur les fiches de préparation : toutes les fiches d'une classe, PNAPAS comprises, portent l'identité de l'enseignant.
- `public/app/identite.js` (chargé après app.js) enveloppe `porteImpression`, par où passe chaque écran « Fiche à imprimer » d'une classe. Il imprime en haut de chaque page (marge, hors du tableau officiel) : « Fiche de NOM · ÉCOLE · IEPP … · DRENA … · Secteur … ». Les fiches d'école (directeur, inspection, type « ecole ») ne sont pas concernées.
- DRENA, IEPP et secteur viennent du profil (gardé par le serveur), sinon de la classe ; l'école de la classe ; le nom est celui fixé pour les fiches du compte. Si l'un manque, le bouton Imprimer est remplacé par un formulaire qui le demande une seule fois. Hors Côte d'Ivoire : seulement l'inspection (CEB…) et l'école.
- En-têtes visibles des fiches PNAPAS : secteur ajouté sur la fiche de leçon et la fiche pratique, sur les deux plans de session ; école et secteur sur la fiche de réflexion.

## Avis : drapeau du pays à côté du nom (30/12/2026)
- Demande du propriétaire : sur la page d'accueil, chaque avis publié montre le drapeau du pays de son auteur à côté du nom affiché.
- Le pays vient du compte (`users.pays`, un des 9 pays ; inconnu = Côte d'Ivoire), lu par le serveur dans `/api/avis/publics` : le navigateur n'envoie rien. Aucune autre donnée du compte n'est rendue publique.

## Facebook : prolongement automatique du jeton (30/12/2026)
- Demande du propriétaire, après un long parcours sur téléphone (débogueur, copier-coller du jeton) : l'admin prolonge le jeton tout seul.
- Doc Meta lue le 30/12/2026 (« Get Long-Lived Tokens ») : `GET oauth/access_token` avec `grant_type=fb_exchange_token`, `client_id`, `client_secret`, `fb_exchange_token` → jeton utilisateur d'environ 60 jours. Appel fait **depuis le serveur seulement** (la clé secrète y figure). Un jeton de Page obtenu avec ce jeton prolongé n'a pas de date de fin.
- `src/facebook.js` : `debug_token` donne le type du jeton collé, l'app et la date de fin. Jeton utilisateur → échange (clé secrète de l'app déjà enregistrée pour WhatsApp, `wa.app_secret`, même app Meta) → `GET {page}?fields=access_token` → jeton de la Page, essayé puis chiffré. Jeton de Page collé directement : gardé tel quel. Sans clé secrète : jeton de Page court, et l'admin le dit.
- La date de fin (`fb.jeton_fin`, 0 = jamais) est affichée dans l'onglet Facebook. Rien de tout cela n'est écrit dans les journaux, et aucun jeton n'est renvoyé au navigateur.

## Facebook : reconnaître la bonne version de la vidéo (30/12/2026)
- Constat du propriétaire : dans la galerie du téléphone, les versions TikTok, Facebook Reels (9:16) et Facebook 4:5 se ressemblent.
- Onglet Facebook de l'admin : dès qu'une vidéo est choisie, le format et la durée sont lus dans l'en-tête mp4 (boîtes `mvhd` et `tkhd`, sans dépendre du lecteur du téléphone), avec un aperçu pour regarder la fin.
  - 9:16 : ✓ « Format Reels » ; 4:5 : ✗, l'envoi est bloqué (« choisissez le fichier -facebook-reels ») ; durée hors 3 à 90 s : bloqué.
  - Le nom du fichier contient « facebook » : ✓ version Facebook ; sinon ⚠ « écoutez la fin : la version TikTok dit « lien dans la bio » ».
- La version 4:5 (fil d'actualité) ne passe pas par l'API des Reels : elle part sur `POST https://graph-video.facebook.com/v27.0/{page-id}/videos` (doc Meta « Publish a Video » et référence « Page Videos », lues le 30/12/2026), en un seul formulaire (`source`, `description`, `title`), avec le jeton de la Page dans l'en-tête. L'admin choisit le format tout seul d'après l'en-tête mp4.
- Pas de programmation pour la vidéo 4:5 : la doc ne dit pas clairement comment associer `scheduled_publish_time` et `published`. Elle se publie tout de suite ; pour une heure choisie, prendre la version Reels.

## Concours ambassadeur : classement des parrains par pays (30/12/2026)
- Demande du propriétaire : dans l'onglet Parrainage de l'admin, classer les parrains par pays pour tirer vite le vainqueur du concours (jusqu'au 2 janvier 2027 à minuit).
- `GET /api/admin/ambassadeurs/concours` (`src/ambassadeurs.js`) : pour chaque pays (celui du compte du parrain), les 10 premiers. Rang = collègues **abonnés** par le lien (paiement réel confirmé : commande `payee`, mode `live`, avant la fin ; liens annulés exclus), puis le nombre d'inscrits par le lien, puis le premier arrivé à ce nombre. Seuls les collègues inscrits avant la fin comptent ; comptes suspendus retirés.
- Fin : 3 janvier 2027 à 0 h GMT (minuit à Abidjan et à Dakar ; 1 h du matin dans les pays à GMT+1). Après, le classement est figé.
- Chaque ligne dit si le parrain est abonné à l'année, la condition pour être nommé ambassadeur : sinon, prendre le suivant. La nomination reste un geste du super-administrateur (onglet Ambassadeurs).

## Tunnel de vente : page /essai et suite WhatsApp de l'essai (30/12/2026)
- Demande du propriétaire : un tunnel qui convertit, pour les 9 pays. Deux parties.
- **Page `/essai`** (`public/essai.html`, `essai.css`, `essai.js`) : une seule action (« Commencer mes 14 jours gratuits » → `/app/`), répétée 4 fois. Accroche, choix du pays (offre complète en Côte d'Ivoire ; notes, moyennes et bulletins ailleurs), problèmes, 3 étapes, vrais avis seulement (bande cachée s'il n'y en a pas), garanties, questions, WhatsApp. Aucun prix écrit (lien vers /tarifs). `?pays=SN` présélectionne le pays : un lien par pays pour les vidéos et les publicités.
- **Suite WhatsApp** (`relancesEssai`, `src/whatsapp.js`), en plus de la bienvenue, du « essai bientôt fini » (J-2) et du « essai terminé » : J+1 si la classe n'a aucun élève, J+3 s'il y a des élèves mais aucune fiche imprimée, J+7 si rien n'est payé. Une fois par compte, fenêtre de 2 jours (aucun envoi aux comptes anciens au lancement), enseignants seulement, accord WhatsApp obligatoire, entre 8 h et 19 h, 40 par passage. Chaque message est un modèle à faire approuver par Meta, nommé dans l'admin (Réglages → WhatsApp). Champ vide = pas d'envoi.
- Dans le circuit (31/12/2026, demande du propriétaire) : les boutons d'essai de la page d'accueil (« Essayer gratuitement », « Rejoindre ces enseignants », « Commencer » de la formule gratuite) et « Commencer » des tarifs mènent à `/essai` au lieu de `/app/`. « Se connecter » et les boutons des formules payantes restent sur `/app/`. Les sources (utm, fbclid) et le lien de parrainage suivent, car `/essai` charge aussi `site.js`.
- Le test 35-whatsapp avait déjà 3 échecs avant ce changement (« pas de deuxième bienvenue… », « sans accord : aucun message » et un troisième) : à regarder à part.

## Fiches de leçon APC et PNAPAS : modèle des enseignants et images d'illustration (30/12/2026)
- Le propriétaire a comparé une fiche Fichéo (AEC CM1) à une fiche d'histoire CE1 et à des fiches PNAPAS d'acquisition systématique (maths CE2, lecture CP2) : la fiche Fichéo avait la bonne forme, mais il lui manquait les paroles du maître, les consignes numérotées, les réponses attendues, la synthèse écrite, l'exercice corrigé, et la compétence et le thème étaient vides.
- **APC** (`SYSTEME`, `src/ia.js`) : déroulement imposé « Rappel des prérequis », « Situation d'apprentissage » (questions de compréhension, hypothèses), une étape « Installation des habiletés » par habileté (« Consigne 1 : « … » », TG/TI/TC), « Synthèse » (résumé complet), « Évaluation – Exercice » (réponse juste), « Évaluation – Correction ». La situation s'adresse aux élèves et finit par les habiletés. Les activités des élèves sont les réponses elles-mêmes.
- **PNAPAS** (`SYSTEME_PNAPAS`) : déjà sur le modèle de l'acquisition systématique ; en plus, la durée de chaque étape dans le nom de l'étape, les consignes numérotées, les réponses justes écrites, la synthèse en entier et l'exercice avec sa réponse.
- **Compétence et thème** : l'IA les propose (APC : compétence et thème ; PNAPAS : thème), mais l'application ne les reprend que si la case est vide (jamais à la place du programme officiel ou de l'enseignant).
- **Images d'illustration** (`public/app/illustrations.js`) : Fichéo les dessine lui-même (HTML et SVG), aucune image copiée d'un manuel. 10 types : bande numérique, tableau de numération, matériel base 10, petits carrés, opération posée, fraction, formation de syllabes, étiquettes (bande de lecture), frise, terrain d'EPS (couloirs, deux camps, cercle, relais, parcours). Une par étape au plus ; l'IA choisit le type et les données (liste fermée, données sur une ligne, vérifiées par le serveur), l'enseignant peut les changer dans l'étape avec un aperçu. Sur la fiche imprimée, l'image est dans la colonne des élèves, comme sur les fiches des enseignants.
- Préscolaire (31/12/2026, demande du propriétaire) : mêmes illustrations dans la fiche de préparation (étape, aperçu, fiche imprimée, proposition de l'IA), plus 2 types utiles en maternelle et au CP : « objets à compter » (« 5 triangles », 20 au plus) et « formes » (rond, carré, triangle, rectangle, étoile). Les anciennes fiches du préscolaire (sans discipline) n'ont pas d'illustration.
- Vocabulaire PNAPAS (31/12/2026, fiche pratique de vocabulaire CE2 envoyée par le propriétaire) : l'IA suit ces étapes : Rappel, Mise en situation, Lecture du corpus de phrases, Repérage et isolement du mot, Fixation du mot, Explication du mot (phrase de la vie des élèves, dictionnaire, définition), Utilisation du mot (phrase modèle, phrases des élèves), « NB : procéder de la même manière » pour les autres mots, Synthèse (« Retiens : » définition et exemple de chaque mot), puis Exercices (mot juste à choisir entre parenthèses, avec les réponses). Grammaire, conjugaison et orthographe gardent le modèle général de l'exploitation de texte tant qu'aucune fiche type n'a été fournie.
- Grammaire et conjugaison PNAPAS (31/12/2026, d'après les fiches pratiques de grammaire-conjugaison CE2 déjà fournies par le propriétaire) : mêmes étapes que dans ces fiches : Rappel, Mise en situation, Lecture du corpus de phrases, Repérage et isolement de la notion, Fixation de la notion, Synthèse (« Retiens : » la règle, avec des exemples en grammaire et deux verbes conjugués en entier en conjugaison), puis Exercices avec les réponses. Sans « Je fais / Nous faisons / Tu fais ». L'orthographe garde le modèle général tant qu'aucune fiche type n'a été fournie.
- Lecture PNAPAS : ligne « Séance n/4 » dans l'en-tête (31/12/2026, capture d'une fiche pratique de lecture CE2 envoyée par le propriétaire). L'enseignant choisit la séance 1 à 4 ; Fichéo propose le nom (Lecture-prononciation, Fluidité 1, Fluidité 2, Lecture-compréhension), modifiable. L'en-tête de lecture suit la capture : Séance | Durée, Support | Date, Matériel sur toute la largeur. La séance est envoyée à l'IA. Les autres disciplines PNAPAS gardent leur en-tête sans ligne Séance.
- Fiches PNAPAS du CP1 et du CP2, français et mathématiques (31/12/2026, d'après des fiches de lecture-écriture CP1 et de mathématiques CP1 et CP2 envoyées par le propriétaire ; seule la forme est reprise) : en-tête de ces fiches (compétence en maths, thème, leçon, « Séance n/5 », matériel/support, documentation | date, niveau, semaine, durée), tableau des habiletés et des contenus, « Situation d'apprentissage », déroulement avec les bandeaux Présentation, Développement, Évaluation. En lecture, chaque étape a son bandeau « Étape N » et ses lignes « Je fais / Nous faisons / Tu fais » (champ `mod` d'une ligne, choisi dans la saisie) ; 5 séances par lettre (découverte de la lettre, syllabes, mots, phrases/texte, écriture de la lettre et du mot-clé). En maths : Routine, Prérequis, Situation d'apprentissage, J'apprends (Recherche), Présentation des productions, Validation, Fixation, Je fais le point, Je suis capable. L'IA suit ces étapes (CP_DISC dans src/ia.js, champ « modelage » seulement pour ces fiches). Jusqu'à 24 lignes de déroulement. Les autres classes (CE1, CE2…) et les autres matières ne changent pas.
- Fiche PNAPAS du CP : la ligne « Situation d'apprentissage » n'est imprimée que si elle est remplie (les séances 2 à 5 de lecture n'en ont pas). La formation de syllabes dessine jusqu'à 6 syllabes (une consonne avec a, o, i, u, é, e).
- Lecture CP (IA) : les syllabes, mots et phrases n'utilisent que la lettre de la leçon et les lettres déjà étudiées.
- Fiches PNAPAS du CP1 et du CP2 : la compétence et le thème sont remplis par Fichéo d'après le programme officiel de la semaine (comme en APC, modifiables, « Reprendre celui de Fichéo »), dans toutes les disciplines de français et en maths. Le nom de la séance est proposé d'après son numéro : séances types de la lecture du CP (1 à 5), et en maths la leçon de la semaine du guide ; s'il est modifié par l'enseignant, il reste le sien (seanceNomAuto). La case « Fiche N° » n'est pas proposée au CP. Le reste (habiletés, situation, déroulement) est rempli par l'IA.
- Illustration « Objets à compter » : plusieurs collections séparées par « , » ou « ; » (au plus 4), une ligne chacune, pour comparer (« 4 étoiles, 5 étoiles »).
- Lecture PNAPAS au CP1 et au CP2 : le thème n'est plus rempli par Fichéo ni par l'IA (les fiches officielles de lecture du CP n'en ont pas, et le « thème » du programme y est une famille de sons, comme « Les groupes liquides 1 », qui déroutait). Le maître peut en écrire un. La compétence reste remplie ; le thème des maths aussi.
- Fiche demandée par écrit (31/12/2026, demande du propriétaire) : sur la liste des fiches APC ou PNAPAS, une zone « Demandez votre fiche ». Fichéo lit la demande dans le navigateur (mots de discipline, niveau, « séance 2 ») et cherche la leçon dans la progression officielle de la classe (le plus de mots en commun, puis la semaine la plus proche). Tous les mots trouvés : leçon et semaine de la progression (compétence et thème suivent) ; en partie : la semaine, avec la leçon écrite par l'enseignant ; rien : la leçon écrite, semaine du jour. Un autre niveau que la classe est refusé avec un message clair. La fiche est créée comme d'habitude puis l'IA est lancée sans autre clic si le serveur la permet (abonnement, essais, 5 par jour : rien ne change). La demande (300 caractères au plus) et la leçon précédente de la progression (pour le rappel) sont envoyées à l'IA, validées et bornées par le serveur ; la demande est présentée à l'IA comme une donnée, pas comme une consigne sur son rôle. Correction au passage : « Vocabulaire / Orthographe de « ni / n’y » » se coupe sur le « / » hors guillemets.
- Relecture d'une fiche remplie par l'IA (31/12/2026, demande du propriétaire) : les leçons, thèmes, intitulés et durées varient d'un maître à l'autre et ne suivent pas toujours le programme. Après l'IA, la fiche est marquée « à revoir » (aReviser) : un encadré en haut de la fiche liste les 4 parties à vérifier (en-tête, habiletés et contenus, situation, chaque étape), et « Fiche à imprimer » ouvre d'abord une fenêtre où le maître coche les 4 parties avant d'imprimer. La page d'impression rappelle aussi qu'une fiche remplie par l'IA n'a pas été relue. Une fois cochée, la fiche n'est plus marquée.
- Enlever une case de la fiche (31/12/2026, demande du propriétaire) : une case de l'en-tête que le maître vide n'est pas imprimée (APC, PNAPAS et CP) ; la leçon, la date et le niveau (ou la classe) restent toujours. Les habiletés et les étapes s'enlèvent avec leur corbeille (déjà là). Une case remplie par Fichéo que le maître vide reste vide (« Reprendre celui de Fichéo » la remet).
- Relecture avant impression : la durée est une case à cocher à part (5 cases), avec la durée écrite sur la fiche ; si elle est vide, la case ne peut pas être cochée et le maître doit d'abord l'écrire dans l'en-tête (demande du propriétaire, 31/12/2026).
- Fiche de leçon APC (CM1, CM2) d'exploitation de texte : l'IA reçoit les mêmes étapes que la fiche pratique PNAPAS de la partie choisie (lecture du corpus, repérage et isolement, fixation, synthèse, exercices), sans la durée de 30 min : la durée reste celle de l'en-tête. Remarque d'un enseignant de CM1 (31/12/2026) : le développement de grammaire n'avait pas ses phases.
- Changer de discipline sur une fiche (31/12/2026, plaintes d'enseignants transmises par le propriétaire : une fiche d'exploitation de texte montrait « Prise en main, Mise en train » de l'EPS) : une nouvelle fiche reprend la discipline de la précédente, et ses étapes vides restaient celles de l'ancienne discipline. Désormais, les étapes vides suivent toujours la discipline choisie (dans la saisie, à l'ouverture des fiches déjà enregistrées et à l'impression). Si des étapes sont déjà écrites, Fichéo demande « Remplacer les étapes du déroulement par celles de… ? » avant de les effacer. L'en-tête rempli par Fichéo (compétence, thème, leçon, séance) suivait déjà la discipline.
- Exploitation de texte, fiche vide (31/12/2026, demande du propriétaire) : dès que la partie est choisie, les étapes détaillées sont déjà sur la fiche, avant l'IA (APC au CM, PNAPAS au CE ; pas au CP). Vocabulaire : Rappel, Mise en situation, Lecture du corpus de phrases, Repérage et isolement du mot, Fixation, Explication, Utilisation du mot, Synthèse, Exercices. Grammaire, conjugaison et orthographe : Rappel, Mise en situation, Lecture du corpus, Repérage et isolement de la notion, Fixation de la notion, Synthèse, Exercices. Ce sont les étapes que reçoit l'IA. Changer de partie change aussi les étapes tant qu'elles sont vides.
- Banque de fiches toutes prêtes (31/12/2026, demande du propriétaire) : on commence par le CM1, semaines 11 à 20 (décembre à février), car des maîtres reprennent en janvier avec des leçons de décembre. Une fiche par séance. Nombre et durée des séances de chaque semaine : emploi du temps officiel du CM1 2026-2027 (DPFC, envoyé par le propriétaire le 31/12/2026) : poésie 2, lecture 4, expression orale 3, expression écrite 3, vocabulaire, orthographe, grammaire et conjugaison 1 chacune, mathématiques 3 (acquisition), sciences 2, histoire-géographie, EDHC, AEC et EPS 1 ; les séances de remédiation, renforcement, évaluation et récupération n'ont pas de fiche à part. Le propriétaire peut changer ces nombres dans l'admin. Soit 72 fiches en décembre, 92 en janvier et 68 en février. Les fiches sont produites une seule fois par l'IA, avec la clé du propriétaire (chaque fiche coûte, suivie dans `ia_generations` sous « banque-… », hors quota des maîtres), puis relues et publiées dans l'admin. Seules les fiches publiées sont listées aux maîtres, et seul le serveur donne leur contenu, aux comptes qui ont droit à l'aide par l'IA (même règle : formule « Fiches de leçon + IA », premiers abonnés, abonnés à l'année jusqu'au 6 janvier 2027), un mois au plus par demande. La situation est écrite avec [ÉCOLE] et [LOCALITÉ], remplacés dans l'application par l'école de la classe et le secteur du profil. L'en-tête officiel (DRENA, IEPP, école, nom) et la ligne d'identité restent sur chaque page imprimée.
- Fiches toutes prêtes, écran du maître (31/12/2026, choix du propriétaire) : un bouton « Télécharger » par mois (décembre, janvier, février), qui donne en une fois toutes les fiches du mois, de toutes les disciplines, avec l'en-tête du maître ; le PDF passe par « Enregistrer au format PDF » du téléphone. La liste fiche par fiche (pour changer une fiche avant de l'imprimer) n'est plus qu'un petit lien sous les boutons.
- Situation des fiches toutes prêtes (31/12/2026, demande du propriétaire) : [LOCALITÉ] prend le bon article : « à Les Palmiers » devient « aux Palmiers », « de Le Plateau » « du Plateau », « à La Riviera » « à la Riviera », « de Abobo » « d'Abobo » ; sans secteur dans le profil : « dans notre localité ».
- Emplois du temps officiels de toutes les classes (31/12/2026, PDF DPFC 2026-2027 envoyé par le propriétaire) : enregistrés dans `src/banque.js` (EMPLOI_DU_TEMPS) pour le CP1 (semaines 9 à 32), le CP2, le CE1, le CE2, le CM1 et le CM2 : nombre et durée des séances de chaque discipline, qui serviront à la banque de fiches de chaque classe. Le CP1 des semaines 1 à 8 (pré-lecture) n'est pas repris : ses activités n'ont pas de discipline dans Fichéo. Au CE, la plage « AEC/EDHC » donne une fiche de chaque (réglable dans l'admin). Le PDF lui-même n'est pas mis dans le dépôt.
- Banque de fiches ouverte au CE2 (31/12/2026, demande du propriétaire) : français et mathématiques en fiches pratiques PNAPAS (thème, séquence, support, fiche N° = numéro de la séance), sciences, histoire-géographie, EDHC, AEC et EPS en fiches de leçon APC ; séances et durées de l'emploi du temps officiel du CE2. Soit 68 fiches en décembre, 94 en janvier, 70 en février. L'écriture n'a pas de leçons dans la progression du CE2 de Fichéo : pas de fiche d'écriture tant qu'elle n'y est pas. La carte « Fiches toutes prêtes » est dans les fiches de leçon APC et dans les fiches pratiques PNAPAS. Dans l'admin, un bouton par classe (CM1, CE2).
- Situation des fiches toutes prêtes : [ÉCOLE] prend aussi son article (31/12/2026, demande du propriétaire) : « À EPP Exemple » devient « À l'EPP Exemple », « de EPP » « de l'EPP », « École Sainte-Marie » « l'école Sainte-Marie », « Groupe scolaire … » « au groupe scolaire … », « Les Flamboyants » « aux Flamboyants » ; en début de phrase, « L'EPP Exemple … ». Sans école : « dans notre école ».
- Banque de fiches ouverte au CM2 (31/12/2026, demande du propriétaire) : fiches de leçon APC dans toutes les disciplines, progression du CM2, emploi du temps officiel du CM2 (le même que celui du CM1) : 72 fiches en décembre, 92 en janvier, 68 en février.
- Classe sans niveau : Fichéo demande d'abord « Primaire ou Préscolaire ? » (deux gros boutons), puis la classe (CP1 à CM2) ou la section (petite, moyenne, grande) (31/12/2026, demande du propriétaire : le préscolaire, caché en bas de la liste « Niveau », n'était pas trouvé). La liste « Niveau » reste pour changer plus tard. Fichier à part : public/app/niveau-choix.js.
- Banque de fiches ouverte au CE1 (31/12/2026, demande du propriétaire) : fiches pratiques PNAPAS en français et maths, fiches de leçon APC ailleurs, emploi du temps officiel du CE1 : 65 fiches en décembre, 90 en janvier, 67 en février. Pas de fiche d'écriture ni d'EPS : la progression du CE1 n'en donne pas.
- Banque de fiches ouverte au CP2 (31/12/2026, demande du propriétaire) : emploi du temps officiel du CP2 (lecture et expression orale en 10 séances par semaine) : 90 fiches en décembre, 119 en janvier, 90 en février. Pas de sciences ni d'histoire-géographie : la progression du CP2 n'en donne pas.
- Banque de fiches ouverte au CP1 (31/12/2026, demande du propriétaire) : toutes les classes du primaire, du CP1 au CM2. Emploi du temps officiel du CP1 : 90 fiches en décembre, 120 en janvier, 90 en février.
- Fiches toutes prêtes : cases Date et Semaine laissées vides à l'impression et dans la fiche ajoutée (31/12/2026, demande du propriétaire) : beaucoup d'enseignants sont en retard sur la progression et les écrivent au stylo après impression. Compétence et thème viennent de la fiche de la banque.
- Banque de fiches : sa propre limite de tentatives, 600 actions par 10 minutes, au lieu de la limite générale de l'admin, 60 (31/12/2026 : « Trop de tentatives » arrêtait la production et la publication). En cas de limite atteinte, l'admin fait une pause d'une minute puis reprend.
- Fiches toutes prêtes du CP1 au CE2 : la carte de « Fiches de leçon APC » ne montre et ne télécharge que les fiches APC, celle de « Fiches pratiques PNAPAS » que les fiches de français et de maths (31/12/2026, signalé par le propriétaire : le téléchargement depuis la carte APC donnait surtout des fiches PNAPAS).
- Fiches pratiques PNAPAS du CE2 de la banque sur le modèle envoyé par le propriétaire (31/12/2026, choix « Forme seulement ») : plan des semaines 11 à 20 relevé dans les sommaires des « Fiches pratiques – Français CE2 » et des fiches de maths CE2 (`src/banque-ce2.js` : thème, séquence, séance n/N et son nom, durée, numéro de fiche de l'année), aucun texte des auteurs recopié, l'IA écrit chaque fiche. Lecture 4 séances (lecture-prononciation, fluidité 1 et 2, compréhension), expression orale 6 séances sur deux semaines, poésie 4 séances sur deux semaines, écriture 2 séances par lettre, grammaire et conjugaison en séance unique, dictée préparée (préparation puis administration du même texte, que l'IA reprend), maths en séance d'acquisition (45 min) et séance de renforcement (30 min). Plus d'orthographe, de vocabulaire ni d'expression écrite en PNAPAS au CE2 : le modèle n'en a pas ; les anciennes fiches hors plan ne sont plus données aux maîtres. Impression : en-tête du modèle (vert en français, bleu en maths), contenus en liste, texte de la dictée, déroulement en bandeaux Présentation / Développement / Évaluation, colonne « Je fais / Nous faisons / Tu fais » en lecture. Semaine et date vides. 170 fiches à produire.
- Fiches toutes prêtes pendant l'essai gratuit (31/12/2026, choix du propriétaire) : une fiche par matière, choisie dans la liste d'un mois et ajoutée à la classe ; le téléchargement d'un mois entier reste réservé à la formule « Fiches de leçon + IA » (et aux abonnés jusqu'à la bascule, puis aux premiers abonnés). Décidé par le serveur : la première fiche prise dans une discipline est gardée dans `banque_essai` (une ligne par compte et par discipline) ; une autre fiche de la même discipline est refusée, la même se reprend. À l'impression, la règle de l'essai des fiches de leçon s'applique comme pour toute fiche (une fiche imprimée par matière).
- Fiches APC de la banque comparées aux « fiches APC recadrées » du CM1 envoyées par le propriétaire (31/12/2026) : même contenu (compétence, thème, leçon, tableau des habiletés et contenus, situation d'apprentissage, déroulement Présentation / Développement / Évaluation, réponses attendues) ; l'IA l'écrit déjà ainsi, les fiches produites restent. Différences de forme corrigées à l'impression des fiches toutes prêtes APC (toutes les classes) : titre encadré « DISCIPLINE NIVEAU », colonne de droite Cours / Durée / Semaine / Date / N° fiche, lignes Séance n/N et Support, déroulement « ÉTAPES | ACTIVITÉS - MAÎTRE | S.P | ACTIVITÉS-ÉLÈVES » avec I- Présentation, II- Développement, III- Évaluation et étapes numérotées. Identité du maître gardée en haut (règle du 23/12/2026). Forme seulement : rien n'est recopié de ces documents, qui sont protégés par leurs auteurs. Le plan des leçons reste celui de la progression officielle 2026-2027 (les modèles suivent celle de 2022-2023).
- Fiches APC : l'IA écrit aussi le nom de la séance (ligne « Séance n/N ») et, en lecture, le titre du texte (ligne « Titre »), comme sur les fiches APC recadrées du CM1 (31/12/2026, demande du propriétaire). Les fiches de lecture APC déjà produites dans la banque sont à refaire pour avoir le titre et le nom de séance.
- Banque : bouton « Refaire toute la semaine » (31/12/2026, demande du propriétaire). Une fiche publiée qu'on refait reste en ligne pour les maîtres : la nouvelle version est gardée à part (colonne `banque_fiches.nouvelle`), montrée à la relecture (« Nouvelle version à relire »), et remplace l'ancienne seulement quand le propriétaire la publie.
- Page blanche (31/12/2026, journaux) : un fichier de l'application non téléchargé (3G coupée) affiche « Réessayer » et est noté « fichier non téléchargé : … », au lieu de « navigateur trop ancien » ; un « Script error » sans fichier (script ajouté par le navigateur de Facebook ou TikTok) est ignoré.
- Relancer : liste « Inscrit sans classe » dans le groupe Maîtres (31/12/2026, demande du propriétaire), avec un message prêt qui montre le bouton « Nouvelle classe ».
- Banque, CE1 (31/12/2026, demande du propriétaire) : les fiches PNAPAS de français et de maths du CE1 s'impriment sur le même canevas que les fiches pratiques du CE2, avec les mêmes couleurs (vert pour le français, bleu pour les maths). Faute de plan relevé pour le CE1, la séquence est la leçon de la progression, la séance « n/N », et le numéro de fiche reste vide.
- Banque, CP1 et CP2 (31/12/2026, demande du propriétaire) : même canevas et mêmes couleurs que le CE1 et le CE2 ; au CP, la compétence est ajoutée dans le tableau et la colonne « Modalité » (Je fais, Nous faisons, Vous faites) est gardée.
- Banque, CP1 et CP2 (31/12/2026) : les fiches de français et de maths suivent la forme des fiches PNAPAS du CP envoyées par le propriétaire (titre de la discipline, tableau Leçon/Séance/Matériels/Documents et Date/Niveau/Semaine/Durée, tableau des habiletés et contenus, situation d'apprentissage, déroulement par étapes Je fais / Nous faisons / Tu fais), aux couleurs du CE (vert français, bleu maths). Forme seulement : aucun texte des fiches, ni nom d'auteur, d'école ou d'IEPP repris. Les disciplines APC du CP (EDHC, AEC, EPS) gardent le modèle « Fiche APC recadrée », déjà le même que les fiches envoyées.

## 01/01/2027 — Limite quotidienne de lectures D1 dépassée

- Cloudflare a bloqué les lectures D1 (limite du plan gratuit dépassée). Cause probable dans le code : la table `droits` n'avait aucun index sur `user_id`. Elle est lue à chaque ouverture de l'application (droits, premiers abonnés) et, toutes les 10 minutes, pour chaque compte par les relances WhatsApp ; chaque lecture parcourait toute la table.
- Corrigé : index `droits_user (user_id, fin)`, et relances une fois par heure au lieu de toutes les 10 minutes (à chaque passage en local, pour les tests).

## 01/01/2027 — Carnet et fiches de leçon + IA retirés ; fiches toutes prêtes au trimestre

- Choix du propriétaire : le carnet de 10 fiches (500 F), « Fiches de leçon + IA – 1 mois » (1 000 F) et « 1 fiche de leçon » (200 F) ne sont plus vendus. Les offres sont désactivées une seule fois (`migration.sans_carnet`) et leurs types sont retirés de `OFFRES_ENSEIGNANT` : même réactivées dans l'admin, elles ne s'achètent plus. Ce qui a été acheté reste valable (fiches du carnet, fiches à l'unité, `lecons_jusqua`).
- L'année scolaire comprend l'impression des fiches de leçon écrites par l'enseignant, aussi après le 7 janvier (droit « annee » dans `droitLecon`, sans l'aide par l'IA : `droitIA` l'exclut). Sans cela, un abonné d'après le 7 janvier n'aurait rien pu acheter pour les imprimer.
- Nouvelle formule « Fiches toutes prêtes – trimestre » (type `fiches_pretes`, 2 500 F) : toute la banque (`users.pretes_jusqua`) jusqu'à la fin du trimestre scolaire en cours. Seulement pour les abonnés à l'année, vérifié par le serveur à la commande. Fins de trimestre données par le propriétaire dans `FINS_TRIMESTRE` (`src/carnet.js`) : 28/02/2027 pour le 2e trimestre, 31/05/2027 pour le 3e. Sans trimestre connu, l'offre n'est pas proposée. Un trimestre déjà payé : l'achat suivant va jusqu'à la fin du trimestre d'après.
- Premiers abonnés (année payée avant le 7 janvier 2027) : inchangé, fiches toutes prêtes, fiches de leçon et aide par l'IA jusqu'à la fin de leur année.
- Garde « au moins une offre active » : l'offre parent ne compte plus comme offre enseignant.

## 01/01/2027 — Bouton « Imprimer » sur chaque fiche toute prête

- Demande du propriétaire : dans la liste d'un mois, chaque fiche toute prête a un bouton « Imprimer » qui l'imprime seule (route `#/classe/<id>/banque/<mois>/imprimer/f/<fiche>`), sans passer par « Ajouter à mes fiches ».
- Essai : la règle ne change pas (une fiche toute prête par matière). Le bouton n'apparaît pas sur les autres fiches d'une matière déjà prise, et le serveur (`/api/banque/contenu`, table `banque_essai`) refuse toute autre fiche de cette matière. La fiche imprimée pendant l'essai porte la mention « Imprimé avec Fichéo – essai gratuit » et n'utilise pas la fiche de leçon d'essai de la matière.

## 01/01/2027 — Sénégal : fiche de lecture CI-CP pour un son, payée à part

- Demande du propriétaire, d'après le canevas de lecture envoyé par un enseignant du Sénégal. Fichéo reprend la forme seulement (en-tête, 4 séances, tableaux Étapes / Part du maître / Part des élèves), pas le texte ni le nom de la classe.
- Les 4 séances : phrase-clé et mot-clé, isolement du son, formation syllabique, association syllabique. S'y ajoute un petit texte facultatif pour la 5e séance.
- Fichéo forme seul les syllabes, dans le téléphone, à partir du son et des lettres déjà étudiées. L'enseignant écrit la phrase-clé et le mot-clé. L'IA peut proposer des mots, des phrases et des dictées (`POST /api/lecture-sn/ia`, Claude Haiku 5.5, 5 propositions par jour). L'enseignant les relit.
- La fiche est payée à part : 200 F la fiche (offre `lecture1`, de type `lecture_unite`), proposée seulement aux enseignants du Sénégal. Le paiement remplit une réserve à part (`users.lecture_credits`, valable 12 mois, `UNITES_LECTURE` dans `src/carnet.js`).
- Une fiche payée se réimprime gratuitement pendant 7 jours, comme une fiche du carnet. Ni l'année scolaire, ni l'essai, ni le carnet ne l'ouvrent : le serveur le décide dans `/api/fiches/debloquer` et `/api/impressions`, type `lecture`.
- L'aperçu de toute la fiche reste gratuit, avec le filigrane.
- Une fois la fiche payée, le téléphone bloque le son et le mot-clé, pour qu'on ne change pas une fiche payée en une autre. Le serveur ne peut pas le vérifier, car la fiche est gardée dans la classe (`d.lecturesSn`).
- La page de paiement s'ouvre sur le pays de l'enseignant du Sénégal (`country: "SN"`, qui présélectionne le pays d'après la doc SasPay). On n'a pas pu vérifier que le compte SasPay encaisse au Sénégal : le catalogue des pays (`GET /countries/`) n'est pas joignable d'ici.
- PLANETE, le logiciel du ministère sénégalais, fait déjà les notes et les bulletins (PLANETE 3, 2025-2026). Nos recherches n'y ont pas trouvé de fiches de préparation. La fiche de lecture est donc une offre propre à Fichéo au Sénégal.
- 01/01/2027, à la demande du propriétaire, d'après le retour sur le modèle :
  - Les moyens reprennent le modèle de l'enseignant : deux flèches, « Pédagogiques » et « Matériels », chacun modifiable. La ligne « OS : cf. guide » est ajoutée à l'en-tête.
  - Les couleurs sont celles des fiches PNAPAS du CE2 (vert `#1f7a3a`), et elles s'impriment.
  - Chaque fiche est propre à son maître. L'en-tête montre l'IEF, l'école, la classe, l'effectif (garçons et filles), l'année scolaire et le nom de l'enseignant. Une nouvelle fiche reprend les réglages de sa dernière fiche (moyens, documentation, CB, palier, OA, OS, durée), et le dernier son étudié s'ajoute aux lettres déjà étudiées.

## 01/01/2027 — Journal : la raison exacte d'un refus de l'IA
- Le journal montrait « panne 400 BadRequestError » pour l'assistant « Aide », sans dire pourquoi. Il note maintenant aussi le type et le message renvoyés par Anthropic (par exemple « credit balance is too low »), coupés à 160 caractères (`detailAPI` dans `src/ia.js`). Tout ce qui ressemble à une clé est masqué. L'enseignant voit toujours un message simple.

## 02/01/2027 — Messages de relance sans l'IA, avec les fiches toutes prêtes
- Demande du propriétaire : l'aide par l'IA n'est plus mise en avant. Les relances « Maîtres » de l'admin ne parlent plus de l'IA ni de la photo de la liste (qui passe aussi par l'IA) : ajout des élèves à la main ou en collant la liste, et fiches toutes prêtes (une gratuite par matière pendant l'essai). L'accueil automatique WhatsApp dit « fiches de leçon toutes prêtes » au lieu de « avec l'IA ».

## 02/01/2027 — Sénégal : fiche de leçon de l'élémentaire (toutes disciplines, CI au CM2)
- Demande du propriétaire, en attendant la progression officielle du Sénégal. Forme reprise des banques de fiches publiques du projet PAAME (ministère de l'Éducation nationale du Sénégal, 2015, sur apprendre.auf.org), la forme seulement : en-tête du maître (comme la fiche de lecture), discipline et activité, compétence de base, palier, objectif d'apprentissage, objet et objectif de la leçon, justification, prérequis, moyens (2 flèches), références, plan de la leçon (étape, activités du maître, activités des élèves, points d'apprentissage). Étapes proposées au départ, modifiables.
- Le maître remplit tout (pas d'IA). Une nouvelle fiche reprend ses réglages (discipline, moyens, références, CB, palier, OA, noms des étapes), pas le contenu. Fiches dans la classe (`d.leconsSn`), `public/app/lecon-sn.js`.
- Impression : mêmes droits que les autres fiches (type `leconsn` : essai, abonnement, ou fiche débloquée avec le carnet), décidés par le serveur.

## 02/01/2027 — Sénégal : le message de la classe met les fiches en avant
- Demande du propriétaire : au Sénégal, les notes et moyennes sont déjà calculées par l'outil officiel (Planète 3). Le message de la classe présente donc d'abord les fiches de leçon (CI au CM2) et les fiches de lecture CI-CP ; les autres pays gardent le message sur les notes. La vidéo TikTok du Sénégal ne montre que les fiches.

## 02/01/2027 — Sénégal : les fiches suivent le niveau de la classe
- Remarque du propriétaire : l'enseignant s'inscrit avec sa classe ; la fiche ne doit pas lui faire choisir un autre niveau. La fiche de leçon et la fiche de lecture prennent toujours le niveau de la classe (CP1 = CI, CP2 = CP), sans bouton de choix, et l'étape en découle. La carte « Fiches de lecture CI-CP » n'apparaît que dans une classe de CI ou de CP, la carte « Fiches de leçon » que du CI au CM2 (sauf si la classe a déjà des fiches).

## 02/01/2027 — Togo : notes par trimestre et bulletin du Togo
- Demande du propriétaire, après une recherche sur le système éducatif togolais : le calendrier 2026-2027 du ministère compte 3 trimestres (rentrée le 14/09/2026, 1er trimestre jusqu'au 23/12, 3e du 19/04 au 16/07/2027). Pour un enseignant du Togo, les notes ont donc 3 périodes (« 1er trimestre », « 2e trimestre », « 3e trimestre ») au lieu de 4 évaluations ; la 4e n'existe pas (adresse renvoyée aux notes).
- Moyenne annuelle = moyenne des trimestres faits (formule « moyenne », enregistrée dans la classe pour que le serveur calcule pareil). Aucun texte officiel togolais trouvé sur la formule : à faire vérifier par des enseignants togolais.
- Bulletin : en-tête « Ministère de l'Éducation nationale » (les arrêtés récents portent « …/MEN/… »), direction régionale de l'éducation, IEPP, école ; « République togolaise — Travail – Liberté – Patrie ». Bulletin de fin d'année : tableau des trimestres.
- Pas encore fait : la DRE à l'inscription (prochaine étape) ; côté serveur (espace parents, synthèses), les périodes gardent le nom « Évaluation ».

## 02/01/2027 — Togo : la DRE demandée à l'inscription
- La DRE (direction régionale de l'éducation) est obligatoire à l'inscription d'un enseignant du Togo, comme la DRENA en Côte d'Ivoire (serveur : « Indiquez votre DRE (ex. Golfe-Lomé). »), car elle est imprimée sur les bulletins. Libellé « DRE (direction régionale de l'éducation) » à l'inscription, dans Mon compte et dans les informations de la classe. Les comptes du Togo déjà inscrits ne sont pas bloqués : ils peuvent l'ajouter dans Mon compte ou dans la classe. Les autres pays gardent la région facultative.

## 02/01/2027 — Togo : examens blancs du CEPD au CM2
- Dans une classe de CM2 d'un enseignant du Togo, 2 examens blancs du CEPD s'ajoutent aux 3 trimestres (périodes 5 et 6 de `d.notes.compositions`) : saisie, résultats (moyenne, rang, admis) et fiche de résultats imprimable « EXAMEN BLANC N° 1 DU CEPD DU … », avec la DRE, l'IEPP et l'école. Mêmes matières que la classe. Ils ne comptent ni dans la moyenne annuelle ni dans les bulletins. Impression : mêmes droits que les autres fiches de notes (`notes-compo`).
- Les épreuves officielles du CEPD (arrêté n° 336/2025 du 4 novembre 2025) n'ont pas pu être lues : les matières restent celles de la classe, que l'enseignant peut renommer.
- Les fiches de résultats des trimestres portent « 1ER TRIMESTRE DU … » au lieu de « EVALUATION N° 1 ». En-têtes du Togo : « DRE » au lieu de « Direction régionale ».

## 02/01/2027 — Alerte de l'IA : seulement les échecs depuis la dernière réussite
- Le bandeau rouge de l'admin comptait les échecs de l'IA des dernières 24 heures : il restait affiché jusqu'à 24 heures après un rechargement du crédit Anthropic. Il ne compte plus que les échecs survenus après la dernière réponse réussie de l'IA (fiches, photo de liste, lecture du Sénégal, banque de fiches, assistant « Aide »), dans les 24 heures au plus, et il montre la raison du dernier échec (texte masqué comme dans les journaux).

## 02/01/2027 — Moins de lectures dans la base (alerte Cloudflare D1 à 80 % de la limite du jour)
- Son des ventes de l'admin (toutes les 20 s) : il relisait toutes les commandes payées pour trouver la dernière. Index `commandes_payee (statut, mode, payee_le)` : une seule ligne lue.
- Index sur les dates des tables nettoyées (`erreurs`, `rate`, `sessions`, `webhooks_recus`, `wa_messages_recus`) et sur `ia_generations` / `support_questions` (`cree_le`, alerte de l'IA de l'admin) : plus de relecture de toute la table.
- Nettoyages de la tâche planifiée (erreurs, messages WhatsApp reçus, prospects) : une fois par heure au lieu de toutes les 10 minutes.
- Application : sans changement à envoyer, la relecture des classes et des droits se fait toutes les 5 minutes (au lieu de chaque minute) et seulement quand l'application est à l'écran. Les changements de l'enseignant partent toujours dans les 30 secondes.
- Non mesuré en production (les compteurs D1 ne sont visibles que dans le tableau de bord Cloudflare) : vérifier la courbe des lectures le lendemain.
- L'assistant IA (application et WhatsApp) met 👉 juste avant chaque lien qu'il donne (02/01/2027, demande du propriétaire : lien plus visible).

## 02/01/2027 — Inscription : formulaire court
- Des comptes restaient « Nouveau » (connectés avec Google, inscription jamais envoyée) : le formulaire faisait environ 3 écrans de téléphone (pays, 5 profils, type d'école, nom, WhatsApp, DRENA, inspection, secteur, 2 cases).
- Désormais, un enseignant donne seulement son pays (Côte d'Ivoire par défaut, bouton « Changer de pays »), son nom, son numéro WhatsApp et coche les conditions. « Enseignant, école publique » est choisi d'office. Les autres profils et l'école privée sont derrière « Vous n'êtes pas enseignant ? ».
- Serveur : pour un enseignant, DRENA, inspection et secteur ne sont plus obligatoires à l'inscription (vérifiés comme avant s'ils sont donnés). Directeur, conseiller et inspection les donnent toujours. Cela remplace aussi la DRE obligatoire du Togo décidée plus tôt le même jour.
- Ensuite : une carte « L'en-tête de vos fiches » sur l'accueil, dès que l'enseignant a une classe et tant que son inspection est vide, mène à « Mon compte ». Les informations de la classe permettent aussi de les remplir.
- À faire : noter, pour les comptes « Nouveau », le dernier champ rempli (à afficher dans l'admin, fichier en cours de modification par une autre session).
