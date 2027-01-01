# Guide de l'administration — Fichéo

L'administration se trouve à l'adresse **https://ficheo.glaudysamuel.workers.dev/admin/**.

## Qui peut entrer
- Seuls les comptes **admin** et le **super-admin** (l'adresse Gmail indiquée dans `SUPERADMIN_EMAIL`, dans Cloudflare).
- Un **admin simple** peut :
  - voir les utilisateurs et les paiements ;
  - ajouter des jours, suspendre un compte, marquer un paiement remboursé.
- Seul le **super-admin** peut :
  - modifier les offres et les prix, les réglages et SasPay ;
  - télécharger la sauvegarde.
- Toute action est écrite dans **Journaux → Actions admin** : qui, quand, quoi, pourquoi.

---

## La routine
### Chaque jour (2 minutes)
1. **Vue d'ensemble**. Si un cadre jaune « **À regarder** » apparaît, touchez la ligne concernée :
   - « paiement(s) réel(s) en attente depuis plus d'une heure » : voir la section *Un enseignant a payé mais n'a pas l'accès* ;
   - « webhook(s) refusé(s) » : voir *Webhooks refusés* ;
   - « erreur(s) du serveur » : ouvrez **Journaux → Erreurs** et envoyez une capture au développeur.
2. Regardez les chiffres du jour : ventes, montant reçu, nouveaux inscrits.
3. **Avis → À relire** : publiez les avis utiles (pas de numéro de téléphone, pas de propos blessants, pas de publicité), masquez les autres.

### Chaque mois (5 minutes)
1. **Réglages → Télécharger la sauvegarde**. Rangez le fichier dans un endroit privé (Google Drive personnel, clé USB), **jamais sur WhatsApp ni par email**.
2. **Paiements → Exporter (CSV)** pour votre comptabilité (s'ouvre dans Excel).
3. Comparez le total « reçu » de Fichéo avec le solde de votre compte SasPay.

---

## Les écrans
| Écran | À quoi il sert |
|---|---|
| **Vue d'ensemble** | Ventes (aujourd'hui, 7 jours, 30 jours, depuis le début), inscrits, abonnés actifs, conversion, ventes des 30 derniers jours, revenus par formule, derniers paiements. **Seulement les paiements réels**, les tests ne comptent pas. « Brut » = ce que l'enseignant a payé ; « reçu » = ce qui arrive chez vous après les frais SasPay. |
| **Utilisateurs** | Chercher par nom, email ou numéro WhatsApp, filtrer par statut (essai, abonné, expiré, nouveau, suspendu), filtrer par profil (enseignant, directeur, conseiller : affiché à côté de chaque nom), exporter (la colonne « Profil » du CSV permet d'envoyer un message adapté à chaque profil). Touchez une personne pour voir sa fiche. |
| **Fiche d'un utilisateur** | Statut, dates, paiements, périodes d'accès, nombre de classes et de fiches imprimées. Fiches restantes dans son carnet et fiches débloquées. Boutons **Ajouter des jours**, **Ajouter des fiches** et **Suspendre le compte**. Encadré **Contacter** : choisir un modèle de message selon le statut (« Terminer l'inscription » pour un Nouveau, « Bienvenue + chaîne WhatsApp », « Aide au démarrage » ou « Fin de l'essai » pour un Essai, « Message libre » pour tous), le relire ou le modifier, puis **Ouvrir WhatsApp** ou **Ouvrir l'email** : le message est déjà écrit, il ne reste qu'à envoyer. |
| **Accès à vie** (super-administrateur seulement) | Sur la fiche d'un utilisateur, bouton **Offrir l'accès à vie** : toutes les fonctionnalités de Fichéo sans date de fin (impression illimitée, fiches de leçon APC et PNAPAS, aide par l'IA avec ses 5 propositions par jour). Le compte garde 2 classes : pour plus, utilisez le réglage des classes. Motif obligatoire, noté dans le journal. Bouton **Retirer l'accès à vie** pour revenir aux accès payés. L'enseignant voit « À vie, toutes les fonctionnalités » dans Mon compte. L'espace directeur, conseiller ou IEPP n'est pas compris. |
| **Écoles** | Les écoles créées par les directeurs : code, directeur, nombre d'enseignants et de demandes, vérification. Une école est vérifiée toute seule quand 2 enseignants (numéros WhatsApp différents) l'ont rejointe. Menu **Changer…** : **Vérifier à la main** (directeur appelé, école connue), **Bloquer la vérification** (doute, abus) ou revenir à la **Règle des 2 enseignants**. Motif obligatoire, noté au journal. La fiche d'un utilisateur montre son profil et son école ; pour un conseiller, son secteur (code, nombre d'écoles, reconnu ou non). La liste des écoles montre le secteur de chaque école. |
| **Avis** | Les avis donnés par les utilisateurs (note sur 5 et texte). La fenêtre d'avis s'ouvre une fois, après la **première impression réussie** ; l'utilisateur peut aussi donner, modifier ou retirer son avis dans *Mon compte → Mon avis sur Fichéo*. Onglets **À relire**, **Publiés**, **Masqués**, **Tous** ; chiffres : nombre d'avis, note moyenne, répartition des étoiles. Boutons **Publier**, **Publier et mettre en avant** (affiché en premier), **Masquer**, **Supprimer**. Un avis n'apparaît sur la page d'accueil (section « Ils utilisent Fichéo », 12 au plus) que si **son auteur l'a accepté** et que **vous l'avez publié**. Un avis modifié par son auteur quitte la page d'accueil et revient « À relire ». Le nom affiché est celui choisi par l'auteur (proposé : « Marie K. »). Chaque décision est notée au journal. |
| **Paiements** | Toutes les commandes, filtrables (payée, en attente, échouée, remboursée ; réel ou test). Boutons **Vérifier** et **Marquer remboursé**. |
| **Offres** | Noms, prix, nombre de fiches du carnet, offre mise en avant, offre active ou non (super-admin). L'année scolaire finit toujours le 31 août : pas de durée à régler. **Formule école** : le prix est PAR CLASSE (2 000 F au départ, au moins 3 classes) ; **Espace directeur** : 5 000 F. Ces deux offres ne s'affichent qu'aux directeurs, dans Mon école. L'onglet **Écoles** montre la fin de l'espace directeur. Rembourser une formule école retire l'année à chaque enseignant couvert et à l'espace directeur. |
| **Parrainage** | Chiffres (collègues invités, devenus abonnés, jours offerts), règles (super-admin), meilleurs parrains, derniers collègues invités. La fiche d'un utilisateur montre aussi « Invité par » et « Collègues invités ». |
| **SasPay** | Clés, secrets des webhooks, mode test ou réel, « Tester la connexion » (super-admin). |
| **Réglages** | Numéro WhatsApp du support, email de contact, sauvegarde (super-admin). |
| **Journaux** | Les 100 dernières actions des admins, les webhooks reçus et les erreurs du serveur. Aucun secret n'y est écrit. |

---

## Les situations courantes

### Relancer un inscrit (Nouveau ou Essai)
1. **Utilisateurs** : filtrez par statut **Nouveau** ou **Essai**, puis ouvrez la fiche de la personne.
2. Encadré **Contacter** : choisissez le modèle, relisez le message (le nom est déjà mis).
3. Touchez **Ouvrir WhatsApp** (Essai) ou **Ouvrir l'email** (Nouveau : pas encore de numéro WhatsApp), puis envoyez.
   - **Nouvel inscrit (Essai)** : envoyez d'abord le modèle **« Bienvenue + chaîne WhatsApp »**. Il souhaite la bienvenue, donne le lien de la chaîne WhatsApp Fichéo et les premiers pas selon le profil (enseignant, directeur, conseiller, inspection). Le lien vient de **Réglages › Lien de la chaîne WhatsApp** : s'il est vide, le modèle le signale.
4. Une seule relance par personne. Le numéro WhatsApp a été donné pour l'aide : jamais de publicité.

### Un enseignant a payé mais n'a pas l'accès
1. **Utilisateurs** : cherchez son numéro WhatsApp et ouvrez sa fiche. Regardez ses paiements.
2. Si la commande est « **en attente** » : allez dans **Paiements** et touchez **Vérifier** sur cette ligne. Fichéo redemande à SasPay. Si SasPay répond « réussi », l'accès est donné tout de suite. Fichéo le fait aussi tout seul toutes les 10 minutes, pendant 72 heures.
3. Si la commande reste « en attente » ou passe en « échouée » : demandez à l'enseignant la capture de son reçu Mobile Money, puis cherchez la transaction dans votre tableau de bord SasPay.
   - Si SasPay montre bien l'argent reçu : pour un carnet, utilisez **Ajouter des fiches** (10) ; pour l'année scolaire, **Ajouter des jours** (le nombre de jours jusqu'au 31 août), avec un motif comme « Paiement Wave du 20/12 vérifié dans SasPay », puis prévenez le développeur.
   - Si SasPay ne montre rien : le paiement n'a pas eu lieu. Proposez-lui de réessayer depuis l'application.
4. Rappel : Fichéo ne donne jamais l'accès sans la confirmation « réussi » de SasPay. C'est voulu.

### Offrir des jours (geste commercial, paiement hors application, erreur)
Fiche de l'utilisateur → **Ajouter des jours** → nombre de jours et motif (obligatoire). Les jours s'ajoutent à la fin de son accès en cours, ou à partir d'aujourd'hui s'il n'en a plus.

### Offrir des fiches (carnet)
Fiche de l'utilisateur → **Ajouter des fiches** → nombre de fiches (1 à 100) et motif (obligatoire). Elles s'ajoutent à son carnet, et toutes ses fiches restantes sont valables 12 mois. Si vous marquez remboursé le paiement d'un carnet, les fiches qu'il n'a pas encore utilisées sont retirées.

### Le parrainage
Chaque enseignant inscrit trouve son lien dans **Mon compte → Inviter des collègues** (ou dans le menu de son avatar). Il le partage sur WhatsApp en un toucher.
- Le collègue qui s'inscrit avec ce lien a **18 jours d'essai** au lieu de 14 (réglages de départ).
- Quand ce collègue **paie pour la première fois** et que SasPay confirme le paiement, le parrain reçoit **1 mois gratuit** (2 mois si le collègue prend l'année). C'est automatique, rien à faire de votre côté. Une simple inscription ne rapporte rien.
- **Seulement si le parrain a lui-même payé** (une formule, ou la formule école de son directeur). Sinon les jours sont « en attente » (statut orange dans l'onglet Parrainage) et s'ajoutent tout seuls à son accès dès son premier paiement.
- Une seule récompense par collègue, **plafond de 365 jours par parrain sur 12 mois**. Même numéro WhatsApp que le parrain : refusé.
- Si vous marquez le paiement du collègue **remboursé**, les jours offerts au parrain sont retirés automatiquement.
- Tout se règle dans l'onglet **Parrainage** (super-admin) : activer ou arrêter, nombre de jours offerts, jours d'essai en plus, plafond. Les jours déjà gagnés restent acquis.
- Un parrain qui triche (faux comptes) : **Suspendre le compte**. Ses futurs filleuls ne lui rapportent plus rien.

### Un enseignant a besoin d'une classe de plus, ou son nom est mal écrit sur les fiches
Chaque compte a droit à 2 classes par année scolaire (les classes des années passées ne comptent pas), et le nom de la première classe est imprimé sur toutes les fiches, sans que l'enseignant puisse le changer. Ouvrez sa fiche (Utilisateurs), bouton **Classes et nom sur les fiches** : réglez le nombre de classes (double flux, cours multigrade, vérifié avec lui ou son directeur) ou corrigez le nom, et écrivez le motif. Une demande pour « la classe d'un collègue » se refuse : chaque collègue crée son propre compte (l'essai est gratuit).

### Rembourser
1. Faites d'abord le remboursement **dans SasPay** : c'est là que l'argent repart.
2. Ensuite, dans Fichéo : **Paiements** → la commande → **Marquer remboursé**, avec un motif. La durée achetée est retirée de l'accès de l'enseignant. On ne peut le faire qu'une fois par paiement.

### Suspendre un compte (fraude, abus)
Fiche de l'utilisateur → **Suspendre le compte** → motif obligatoire. La personne peut encore se connecter et récupérer ses données, mais elle ne peut plus imprimer ni payer. Pour annuler : **Réactiver le compte**. Le super-admin ne peut pas être suspendu, et personne ne peut suspendre son propre compte.

### Type d'école et service examens et concours
Onglet **Utilisateurs** : à côté du profil, « public » ou « privé » pour les enseignants et directeurs qui l'ont indiqué. Un directeur qui ne l'a pas indiqué voit un rappel ; tant qu'il n'a pas répondu, son école n'entre pas dans les situations du service examens et concours de son inspection. L'espace examens est compris dans la formule IEPP : rien à régler.

### Espace conseiller et formule IEPP
Onglet **Offres** : « Espace conseiller » (1 000 F le mois, 10 000 F l'année) et « Formule IEPP » (15 000 F le mois, 150 000 F l'année). La durée (30 ou 365 jours) ne se change pas. Le prix de la formule IEPP affiché à l'inspecteur est réduit automatiquement d'un tiers ou de deux tiers selon la part des classes de sa circonscription qui ont une formule. Les conseillers inscrits avant le 17/12/2026 impriment gratuitement jusqu'au 31/08/2027 : rien à faire. **Cadeau de Noël** : jusqu'au 6 janvier 2027 inclus, tous les conseillers impriment gratuitement (le paiement de l'espace conseiller est fermé) ; le 7 janvier, tout revient seul.

### Changer un prix
**Promotion de Noël** : jusqu'au 6 janvier 2027 inclus, l'année scolaire est vendue 2 000 F et la formule école 1 500 F par classe, quel que soit le prix de l'onglet Offres (s'il est plus haut). Le 7 janvier, les prix de l'onglet Offres reviennent tout seuls : rien à faire.

**Offres** (super-admin) → modifier le prix → **Enregistrer**. Le nouveau prix vaut tout de suite pour les nouveaux paiements ; les abonnements déjà payés ne changent pas.
**Prévenez aussi le développeur** : les pages publiques (accueil, tarifs) affichent le prix écrit dans le site. Pensez enfin aux CGV.

### La communauté (WhatsApp, Facebook, TikTok)
Tous les inscrits voient sur leur accueil une carte « Fichéo sur WhatsApp » avec deux boutons :
- **Chaîne WhatsApp Fichéo** (vert) : ouverte à tous (annonces, promotions, conseils ; vous seul y écrivez).
- **Groupe VIP WhatsApp** : **vert** pendant l'abonnement (année scolaire en cours, ou espace directeur en cours pour un directeur) : il ouvre le groupe. **Orange avec un cadenas** et « Réservé aux abonnés » sinon (essai, abonnement expiré, compte suspendu) : il mène à la page des formules. Le lien du groupe n'est envoyé qu'aux abonnés en cours ; le jour où l'abonnement expire, le bouton se verrouille tout seul.

Le bouton se verrouille, mais WhatsApp ne retire personne du groupe : si vous voulez y garder seulement les abonnés en cours, retirez à la main ceux dont l'accès a expiré (onglet Utilisateurs, filtre « Expiré »).

Pour les régler :
1. Dans WhatsApp, créez la chaîne et le groupe, puis copiez leurs liens (`https://whatsapp.com/channel/…` pour la chaîne, `https://chat.whatsapp.com/…` pour le groupe).
2. Dans l'admin : **Réglages** → collez les deux liens → **Enregistrer**. Le lien peut être collé tel que WhatsApp le donne (même avec « ?mode=… » à la fin, ou le message d'invitation entier) : Fichéo garde seulement le lien propre.

Un champ vide = pas de bouton. Si le lien du groupe a circulé hors des abonnés, réinitialisez-le dans WhatsApp et collez le nouveau ici : l'ancien ne marche plus.
- **Facebook** (bleu) et **TikTok** (noir), côte à côte sous les boutons WhatsApp, ouverts à tous les inscrits. Dans **Réglages**, collez le lien de la page Facebook de Fichéo (sur la page : « … » puis « Copier le lien ») et celui du compte TikTok (sur le profil : flèche « Partager » puis « Copier le lien »). Le lien est nettoyé tout seul ; un lien d'un autre site est refusé. Champ vide : pas de bouton.

### Formules des enseignants (depuis le 1er janvier 2027)
Le carnet de 10 fiches, « Fiches de leçon + IA – 1 mois » et « 1 fiche de leçon » sont désactivés (une seule fois, à la mise en ligne) et ne peuvent plus être achetés, même réactivés dans **Offres** : ceux qui les ont achetés gardent ce qu'ils ont payé. L'année scolaire comprend l'impression des fiches de leçon écrites par l'enseignant. Nouvelle offre **« Fiches toutes prêtes – trimestre »** (2 500 F, prix modifiable dans Offres) : toutes les fiches toutes prêtes jusqu'à la fin du trimestre scolaire ; elle n'est proposée qu'aux abonnés à l'année. Fins de trimestre : 28 février 2027 (2e trimestre) et 31 mai 2027 (3e trimestre). Pour 2027-2028, donnez les dates : après le 31 mai, la formule n'est plus proposée. Rembourser une commande « Fiches toutes prêtes » retire la durée payée de cette formule (pas de l'année scolaire). À partir du 7 janvier, les **premiers abonnés** (année payée avant le 7 janvier, jours offerts compris) gardent les fiches toutes prêtes et l'aide par l'IA jusqu'au 31 août 2027 ; les autres abonnés n'ont plus l'aide par l'IA. Pendant l'essai gratuit (dès maintenant), chaque enseignant peut imprimer une fiche de leçon par matière, sans l'IA. La fiche d'un utilisateur montre la fin de sa formule, l'avantage « premier abonné » et ses fiches de leçon à l'unité. Rembourser un mois retire 30 jours à la formule (pas à l'année scolaire) ; rembourser une fiche à l'unité la retire si elle n'a pas servi.

### Sénégal : fiche de lecture CI-CP (200 F la fiche)
L'offre « 1 fiche de lecture CI-CP » (`lecture1`, dans **Offres**) n'est proposée qu'aux enseignants du Sénégal. Chaque achat donne une fiche de lecture, valable 12 mois, qui sert à imprimer une fiche (un son, 4 séances). La fiche se réimprime ensuite gratuitement pendant 7 jours. L'abonnement à l'année ne l'ouvre pas.
Si vous remboursez une de ces commandes, la fiche de lecture restante n'est pas encore retirée automatiquement : écrivez à l'enseignant ou suspendez le compte s'il y a abus.
Avant la première vente, vérifiez dans le tableau de bord SasPay que votre compte encaisse au Sénégal.

### Aide par l'IA (fiches de leçon du CM1 et du CM2)
Les abonnés ont un bouton « Remplir avec l'aide de l'IA » sur leurs fiches de leçon (5 propositions par jour). Pour la mettre en service :
1. Sur **console.anthropic.com**, créez un compte, ajoutez un peu de crédit (Billing), puis **API Keys → Create Key**. Copiez la clé (elle commence par `sk-ant-`) : elle ne s'affiche qu'une fois.
2. Dans l'admin : **Réglages → Aide par l'IA** → collez la clé → cochez **Aide par l'IA en service** → **Enregistrer**. La clé est chiffrée ; l'admin n'affiche ensuite que « sk-ant-••••1234 ».
3. Ne collez jamais cette clé ailleurs (WhatsApp, email, capture d'écran). Si elle a circulé : supprimez-la dans la console Anthropic, créez-en une autre et collez-la ici.

La même carte montre l'utilisation et le coût approximatif des 30 derniers jours (environ 0,002 $ par fiche). Pour couper l'aide (crédit épuisé, souci), décochez la case : le bouton disparaît pour tout le monde. Si les enseignants signalent « L'aide par l'IA n'a pas répondu », regardez **Journaux → Erreurs** (lieu `ia.lecon`) : « cle 401 » ou « cle 403 » : la clé est refusée (supprimée ou mal copiée) ; « panne 400 BadRequestError » : souvent le crédit Anthropic épuisé (rechargez-le dans la console).

### Banque de fiches toutes prêtes (CP1 au CM2)
Admin → **Banque de fiches**, puis le bouton de la classe (du CP1 au CM2). 1) Réglez **Séances par semaine** pour chaque discipline (combien de fiches pour une leçon de la semaine ; 0 = aucune). 2) Touchez **Produire les fiches manquantes** et laissez la page ouverte (environ une minute par fiche ; chaque fiche est payée avec votre clé de l'IA ; « Arrêter » à tout moment). 3) Ouvrez chaque semaine, **Relire** chaque fiche, corrigez si besoin, puis **Enregistrer et publier** (ou « Publier les fiches relues de la semaine »). Les maîtres ne voient que les fiches publiées. Dans la situation, laissez [ÉCOLE] et [LOCALITÉ] : Fichéo les remplace par l'école et le secteur du maître.

**Refaire une semaine** : le bouton **Refaire toute la semaine** fait réécrire par l'IA toutes les fiches déjà produites de la semaine. Les maîtres gardent les fiches publiées ; les nouvelles versions sont marquées « Nouvelle version à relire ». Relisez-les, puis **Publier les fiches relues de la semaine** : elles remplacent les anciennes.

**Pendant l'essai gratuit**, un enseignant peut prendre une fiche toute prête par matière (il l'ajoute à sa classe) ; tout le mois d'un coup reste réservé à la formule « Fiches de leçon + IA ».

**CE2, français et maths** : ces fiches suivent le plan des fiches pratiques du CE2 (séquences, séances 1/4 à 4/4, dictée préparée, acquisition et renforcement en maths) ; leur nombre ne se règle pas. Les fiches PNAPAS du CE2 produites avant ce plan ne sont plus données aux maîtres : cliquez sur **Produire les fiches manquantes**, relisez, puis publiez chaque semaine. Pour la dictée, produisez la séance 1 (préparation) avant la séance 2 (administration), qui reprend le même texte.

### Changer le numéro WhatsApp du support
**Réglages** → numéro → **Enregistrer**. Tous les boutons « WhatsApp » de l'application changent aussitôt. Les pages publiques gardent l'ancien numéro jusqu'à leur mise à jour : prévenez le développeur.

### Webhooks refusés
Un « webhook » est le message que SasPay envoie à Fichéo après un paiement.
- **Quelques refus isolés** : souvent des essais de robots sans signature. Ce n'est pas grave : Fichéo vérifie de toute façon chaque paiement toutes les 10 minutes.
- **Tous les webhooks réels refusés depuis un changement** : le secret du webhook ne correspond plus. Dans **SasPay** (l'onglet de Fichéo) : **Générer un secret**, **Enregistrer** d'abord, puis copier ce secret dans le webhook du tableau de bord SasPay.

### Passer SasPay du mode test au mode réel (ou l'inverse)
Onglet **SasPay** (super-admin).
- Le mode réel demande la clé `sk_live_…` et le secret du webhook réel, puis une confirmation.
- En mode test, **seuls les admins** voient le bouton Payer. Les enseignants voient « Paiement bientôt disponible ».
- Après chaque changement, touchez **Tester la connexion**.

### Le site ne s'ouvre plus
1. Ouvrez https://www.cloudflarestatus.com : une panne de Cloudflare se répare toute seule.
2. Si un message « Error 1027 » s'affiche, la limite gratuite de 100 000 visites par jour est dépassée. Elle revient à minuit (heure d'Abidjan). Passez à l'offre payante (voir GUIDE_MISE_EN_LIGNE.md).
3. Sinon, prévenez le développeur avec une capture d'écran. Les données des enseignants ne sont pas perdues : elles sont gardées dans la base et sur leur téléphone.

### Une grosse erreur dans les données (suppression par erreur…)
Ne touchez à rien et prévenez le développeur **vite**, en donnant l'heure approximative de l'erreur. Cloudflare peut remettre la base comme elle était à une minute précise des 7 derniers jours (voir GUIDE_MISE_EN_LIGNE.md, « Sauvegardes »).

---

### Mettre en service les messages WhatsApp automatiques
1. Dans Meta (business.facebook.com et developers.facebook.com) : créer une application avec le cas d'usage WhatsApp, ajouter le numéro d'envoi, créer un utilisateur système et son jeton permanent.
2. Dans WhatsApp Manager, créer deux modèles de catégorie « Utilité », en français, et attendre l'approbation :
   - `ficheo_bienvenue` : « Bonjour {{1}}, bienvenue sur Fichéo ! Votre essai gratuit a commencé. Une question ? Touchez « Aide » dans l'application ou répondez à ce message. »
   - `ficheo_paiement` : « Bonjour {{1}}, votre paiement pour {{2}} est bien reçu. Merci de votre confiance ! Vos fiches sont débloquées dans Fichéo. »
3. Admin → Réglages → « Messages WhatsApp automatiques » : identifiant du numéro, jeton, noms des modèles, langue `fr`, puis « Envoyer un message de test » vers votre numéro.
4. Cocher « Messages automatiques en service ». Seuls les enseignants qui ont coché la case WhatsApp reçoivent les messages.
   - **Code 10 au test** (« permission »), vu le 22/12/2026 : l'utilisateur système n'avait accès qu'au « Test Messaging Account » de Meta. Paramètres de l'entreprise → Comptes de messagerie → **Fichéo** → Affecter des personnes → l'utilisateur système, accès total ; puis générer un nouveau jeton (permissions `whatsapp_business_messaging` et `whatsapp_business_management`) et le coller dans l'admin. Le test affiche aussi le message exact de Meta.
5. **Relances de fin d'essai** (facultatif) : créer deux autres modèles, catégorie « Marketing » (Meta range les rappels qui poussent à payer dans « Marketing »), en français, puis écrire leurs noms dans l'admin :
   - `ficheo_fin_essai` : « Bonjour {{1}}, votre essai gratuit de Fichéo se termine dans 2 jours. Vos classes et vos notes restent enregistrées. Pour continuer à imprimer vos fiches sans interruption, ouvrez Fichéo et touchez « Formules ». Une question ? Répondez à ce message. »
   - `ficheo_essai_termine` : « Bonjour {{1}}, votre essai gratuit de Fichéo est terminé. Rien n'est perdu : vos classes, vos élèves et vos notes vous attendent. Pour imprimer de nouveau, ouvrez Fichéo et touchez « Formules ». Une question ? Répondez à ce message. »
   Envoi automatique (toutes les 10 minutes, entre 8 h et 19 h, 40 au plus à chaque fois) : 2 jours avant la fin de l'essai, puis dans les 3 jours après, une seule fois chacun. Jamais à un enseignant qui a déjà payé, ni sans son accord WhatsApp. Laisser un nom vide = pas d'envoi.

### Mettre en service la réponse automatique sur WhatsApp
Quand quelqu'un écrit au numéro WhatsApp de Fichéo, le serveur répond tout de suite : un message d'accueil avec le lien d'essai gratuit (suivi « whatsapp » dans les statistiques), puis l'assistant IA répond aux questions (10 par personne et par jour ; sans IA, un message d'attente). La personne écrit **HUMAIN** pour parler à l'équipe : le robot se tait 24 h et vous répondez depuis votre application WhatsApp Business. **STOP** arrête les réponses automatiques (**FICHÉO** les relance).
1. Admin → Réglages → carte « Réponse automatique sur WhatsApp » : touchez **Copier l'adresse** (adresse de rappel).
2. Inventez un **jeton de vérification** (au moins 16 caractères, lettres et chiffres) et collez-le dans le champ de l'admin.
3. Dans Meta (developers.facebook.com → votre app → **Paramètres de l'app → Général**) : touchez « Afficher » à côté de **Clé secrète** et collez-la dans le champ « Clé secrète de l'app » de l'admin. Touchez **Enregistrer**.
4. Dans Meta → **WhatsApp → Configuration → Webhook** : collez l'adresse de rappel et le même jeton de vérification, touchez **Vérifier et enregistrer**. Puis, dans la liste des champs, abonnez **messages**.
5. L'app Meta doit être en mode **Live** (en développement, Meta n'envoie pas tous les messages).
6. **Le test de Meta arrive dans les Journaux, mais pas les vrais messages ?** (vu le 25/12/2026) Le compte WhatsApp Business n'est peut-être pas relié à l'application. Dans la carte « Relier le compte WhatsApp à l'application », collez l'**identifiant du compte WhatsApp Business** (Meta → étape 2 → « ID du compte de messagerie », ou WhatsApp Manager → Aperçu) et touchez **Relier et vérifier**. Fichéo appelle `POST /{compte}/subscribed_apps` (doc Meta) avec le jeton enregistré, puis affiche les applications reliées. Le test de Meta (bouton « Tester » du champ messages) envoie un faux numéro : la ligne « numéro d'identifiant 123456123 » dans les Journaux est normale.
7. Dans l'admin, cochez **Réponse automatique en service** et enregistrez. Écrivez « FICHÉO » au numéro depuis un autre téléphone : la réponse arrive en quelques secondes.
- **Voir les contacts** : les personnes qui ont écrit ces 30 derniers jours (prospect, inscrit, attend l'équipe, a écrit STOP), avec un lien pour leur répondre sur WhatsApp. **Je réponds moi-même** fait taire le robot 24 h pour cette personne ; **Relancer le robot** le remet en marche.
- Le texte des messages n'est pas gardé par Fichéo : seulement le numéro, le nom WhatsApp, les dates et des compteurs (contacts effacés après 12 mois sans message).
- Ne collez jamais la clé secrète de l'app ailleurs que dans l'admin. Si elle a circulé : Meta → Paramètres de l'app → Général → **Réinitialiser**, puis collez la nouvelle ici.

### Lire la carte « Utilisation » (Vue d'ensemble)
Parmi les inscrits : combien ont créé une classe, ajouté des élèves, imprimé, payé. Un grand écart entre « Inscrits » et « Ont créé une classe » veut dire que les nouveaux inscrits ne savent pas par où commencer (vidéo tutoriel, message d'accueil) ; un écart entre « Ont imprimé » et « Ont payé », que le prix ou la fin d'essai pose question (relances de fin d'essai). « Essais qui finissent dans les 7 jours » : les personnes à qui écrire en priorité.

### Voir l'espace du Burkina Faso (compte de démonstration)
Connectez-vous à Fichéo avec un autre compte Google (fenêtre privée) et inscrivez-vous. Puis, dans l'admin : **Utilisateurs** → ce compte → **Pays** → « Changer de pays », motif « Compte de démonstration ». Au Burkina, l'application montre seulement les notes, moyennes, rangs et bulletins. Le même bouton remet le compte en Côte d'Ivoire.

## Sécurité : les règles d'or
- **Validation en 2 étapes** sur votre compte Google : c'est la clé de l'admin. Activez-la aussi sur Cloudflare, GitHub et SasPay.
- Ne donnez jamais votre accès. Pour une aide, demandez au développeur de donner le rôle « admin » au compte Google de cette personne.
- Ne collez **jamais** une clé SasPay ou un secret ailleurs que dans l'onglet **SasPay** de l'admin : ni sur WhatsApp, ni par email, ni dans une discussion avec un assistant. Une fois enregistrées, les clés sont chiffrées et ne s'affichent plus qu'en partie (`sk_live_••••abcd`).
- Si vous pensez qu'une clé a fuité : créez-en une nouvelle dans SasPay, collez-la dans l'onglet SasPay de Fichéo, puis supprimez l'ancienne dans SasPay.
- Les fichiers exportés (CSV, sauvegarde) contiennent des données personnelles : rangez-les en privé et supprimez ceux dont vous n'avez plus besoin.

## Statistiques
Onglet « Statistiques » : nombre d’utilisateurs par catégorie (enseignants, directeurs, conseillers, inspecteurs), écoles publiques et privées, et tout sur les directeurs (enseignants par directeur, demandes en attente, écoles les plus fournies). L’écran se met à jour tout seul toutes les 30 secondes.

### Relancer : maîtres, directeurs, conseillers, inspecteurs (depuis le 27/12/2026)
Onglet « Statistiques », tout en haut : la carte **« 📣 Relancer »**. Touchez un groupe, puis une liste :
- **Maîtres** : classe sans élèves · élèves sans fiche imprimée · essai qui finit dans 7 jours (seulement ceux qui n’ont rien payé). Le message d’un maître du Burkina parle des notes, pas des fiches PNAPAS.
- **Directeurs** : demandes à accepter · école sans enseignant · école pas encore créée.
- **Conseillers pédagogiques** : demandes d’écoles à accepter · secteur sans école · secteur pas encore créé.
- **Inspecteurs (IEPP)** : demandes à accepter (secteurs et membres de l’équipe) · inspection sans secteur · compte Inspection sans inspection.
Commencez toujours par les **demandes à accepter** : c’est ce qui débloque le plus vite. Touchez **« WhatsApp »** : le message est déjà écrit avec le nom de la personne (et de son école, secteur ou inspection). Le bouton devient « ✓ Envoyé » (gardé sur cet appareil seulement). Les comptes suspendus n’apparaissent pas ; 200 personnes au plus par liste.
**Pas plus de 10 relances par jour**, étalées dans la journée : le 27/12/2026, WhatsApp a limité votre numéro pendant 24 h (plus de nouvelles discussions possibles) après trop de relances d’un coup. La carte compte vos envois du jour (« Envois aujourd’hui : 3 / 10 ») ; à 10, elle affiche « Pause conseillée : reprenez demain » et demande une confirmation avant chaque nouvel envoi. Le compte se fait sur cet appareil seulement. Pour un message à tout le monde, préférez vos groupes et votre chaîne WhatsApp.

### Son des ventes (depuis le 25/12/2026)
Dans le menu de l’admin, touchez **« Son des ventes »** pour l’activer (choix gardé sur cet appareil). Tant qu’une page de l’admin reste ouverte, chaque vente réelle joue un son de caisse (fabriqué par Fichéo, aucun fichier extérieur), fait vibrer le téléphone et affiche « Nouvelle vente : montant, formule, nom ». Si l’onglet est en arrière-plan et que vous avez accepté les notifications, une notification s’affiche aussi. Vérification toutes les 20 secondes. Page fermée = pas de son.

### Espace Parents (depuis le 25/12/2026)
- La formule « Suivi parent – 1 mois » coûte **200 F par défaut** (30 jours, sans prélèvement automatique : le parent repaie chaque mois). Changez le prix dans **Offres** si besoin. Seuls les comptes « Parent d’élève » la voient.
- Un parent qui écrit « je n’ai pas de code » : il doit le demander à l’enseignant de son enfant (Classe → Parents d’élèves → Préparer et imprimer les codes).
- Un parent qui attend : c’est l’enseignant qui accepte la demande, pas Fichéo.

### Ne pas répondre automatiquement à vos amis (depuis le 25/12/2026)
1. Sur le téléphone : application **Contacts** de Google → onglet **Organiser** (ou Corriger et gérer) → **Exporter dans un fichier** → un fichier `.vcf` dans Téléchargements.
2. Admin → WhatsApp → carte **« Ne jamais répondre à mes contacts »** → choisissez ce fichier → **Ajouter ces numéros**.
3. Un ami reçoit encore le robot ? **Voir les contacts** → **Ne plus jamais répondre** sur sa ligne (numéro exact de WhatsApp). Les anciens numéros à 8 chiffres sont reconnus.
4. Un nouvel ami ? Collez son numéro dans la même carte. « Tout effacer » vide la liste.
Fichéo garde seulement une empreinte chiffrée de chaque numéro, jamais le numéro ni le nom. Les messages de ces numéros ne reçoivent aucune réponse et restent « non lus ».

### Rappel WhatsApp aux parents (depuis le 25/12/2026)
- Créez dans Meta (WhatsApp Manager → Modèles de message) un modèle **« Utilité »**, langue français, par exemple nommé `ficheo_fin_parent`, avec `{{1}}` = nom du parent.
- Collez son nom exact dans Admin → Réglages → Messages WhatsApp → **« Modèle « suivi parent bientôt fini » »**, puis Enregistrez.
- Fichéo l'envoie 2 jours avant la fin du mois payé (ou de l'essai gratuit), entre 8 h et 19 h, une seule fois par mois, seulement aux parents qui ont accepté les messages WhatsApp et qui suivent au moins un enfant.
- Les parents ne reçoivent jamais les messages « bienvenue » et « essai » des enseignants.

## Abonnés actifs et payeurs : pourquoi les chiffres diffèrent
- **Payeurs** (tuile Conversion) : personnes qui ont payé elles-mêmes en ligne au moins une fois, quel que soit l'achat.
- **Abonnés actifs** : personnes dont l'abonnement court aujourd'hui. La ligne « dont… » dit d'où il vient : *payé eux-mêmes* (année scolaire), *par l'école* (formule école payée par le directeur), *offerts par vous* (jours ajoutés dans la fiche de l'utilisateur), *parrainage*.
- Un payeur qui n'a acheté qu'un carnet, les fiches de leçon, le suivi parent ou un espace conseiller n'est pas un abonné.

## Publier sur Facebook (onglet « Facebook »)
Publier une vidéo verticale (Reel) sur la Page Facebook de Fichéo, tout de suite ou à une heure choisie (15 minutes à 29 jours plus tard). Réservé au super-administrateur.

**Relier la Page (une seule fois)** — depuis le 30/12/2026, Fichéo prolonge le jeton tout seul
1. Vérifiez que la « Clé secrète de l'app » Meta est enregistrée dans **Réglages**, partie « Réponse automatique sur WhatsApp » (c'est la même app Meta que la Page). Sans elle, le jeton s'arrête au bout d'une heure environ.
2. Identifiant de la Page : dans l'Explorateur, la requête `me/accounts` le donne (ligne `"id"` sous `"name": "Fichéo"`).
3. Jeton : sur https://developers.facebook.com/tools/explorer/ , application Fichéo, autorisations `pages_show_list`, `pages_read_engagement` et `pages_manage_posts`, « Generate Access Token », puis l'icône 📋 à côté de « Token d'accès ». Ce jeton suffit : pas besoin du débogueur.
4. Coller l'identifiant et le jeton dans l'onglet « Facebook », puis « Enregistrer ». Fichéo le prolonge auprès de Facebook (depuis le serveur), en tire le jeton permanent de la Page, le chiffre et ne le réaffiche jamais. L'onglet indique « jeton permanent ✓ », ou la date où il s'arrête.

**Ne jamais** envoyer ce jeton par WhatsApp, par e-mail, dans la discussion avec Claude, ni en capture d'écran. S'il a été montré, le révoquer (changer le mot de passe Facebook ou retirer l'application dans les paramètres de la Page) et en créer un nouveau.

**Envoyer une vidéo** : prenez le fichier qui finit par `-facebook-reels.mp4` (mp4 vertical 9:16, 3 à 90 secondes, 60 Mo au plus). Dès le choix, l’admin affiche le format, la durée et un aperçu : ✓ version Facebook, version 4:5 publiée dans le fil d'actualité de la Page (tout de suite seulement), ⚠ version TikTok possible (écoutez la fin : « lien dans la bio ») ; titre facultatif ; description avec les #hashtags ; « Tout de suite » ou « À une heure choisie ». Facebook accepte 30 vidéos par jour au plus. Le bouton « Actualiser » de la liste demande à Facebook où en est la vidéo.

TikTok n'est pas relié : ses règles interdisent les outils qui publient sur ses propres comptes et les logos dans les vidéos envoyées par l'API. Les vidéos TikTok se publient toujours à la main.

## Ambassadeurs
Pour le concours (jusqu’au 2 janvier 2027 à minuit) : onglet **Parrainage** → « Concours ambassadeur : classement par pays ». 🏆 = en tête de son pays ; vérifiez « ✓ abonné à l’année », sinon prenez le suivant, puis nommez-le ici.
1. L'ambassadeur doit d'abord être inscrit sur Fichéo et avoir payé l'abonnement annuel (sinon la nomination est refusée).
2. Admin → **Ambassadeurs** → tapez l'adresse e-mail de son compte → **Nommer** (20 % par défaut).
3. Il voit alors « 🌍 Ambassadeur : ma part » dans le menu de son compte, avec son lien d'invitation à partager.
4. Chaque mois, regardez la carte de chaque ambassadeur : « À verser » apparaît à partir de 5 000 FCFA.
5. Envoyez l'argent par Wave ou Mobile Money, puis notez le montant, le moyen et la référence → **Noter le versement**.
6. Seuls les paiements réels, faits après la nomination, comptent. Un remboursement est déduit tout seul.

## Comptes démo (depuis le 30/12/2026)
Onglet **« Comptes démo »** (super-administrateur seulement) : un compte d'essai pour chacun des 8 pays autres que la Côte d'Ivoire (Burkina Faso, Bénin, Gabon, Mali, Sénégal, Cameroun, Togo, Niger), pour voir Fichéo comme un enseignant de ce pays.
1. Touchez **Ouvrir** à côté du pays.
2. Touchez **Copier le lien**, puis collez-le dans une **fenêtre de navigation privée** (ou sur un autre téléphone). Le lien sert une seule fois, pendant 10 minutes : pour revenir plus tard, redemandez un lien.
3. Dans la même fenêtre que l'admin, « Ouvrir ici » remplace votre connexion : il faudra vous reconnecter avec Google pour revenir à l'admin.

Les comptes démo ont l'accès complet, aucun numéro WhatsApp (aucun message ne part) et ne comptent pas dans les statistiques. Ce que vous y créez (classes, élèves) reste pour la prochaine fois.

Statistiques : la carte **« Par pays »** donne, pour les 9 pays, les inscrits, abonnés, comptes en essai, nouveaux de la semaine et venus en 24 h.

## Installation (onglet « Installation »)
Depuis le 30/12/2026, Fichéo note chaque jour si l'enseignant l'ouvre comme application installée ou dans le navigateur de son téléphone.
L'onglet montre combien ont installé Fichéo, et la liste de ceux qui ne l'ont pas encore fait, avec un bouton **WhatsApp** qui ouvre un message tutoriel (Android ou iPhone) à son prénom. Les messages sont aussi prêts à copier en haut de la page.

## Bandeau d'alerte
Un bandeau rouge s'affiche en haut de l'admin quand l'aide par l'IA est coupée, quand la clé Anthropic manque, ou quand l'IA a échoué au moins 3 fois en 24 heures. Le lien **Corriger** mène au bon réglage.

## Tunnel de vente (page /essai et messages de l'essai)
- Mettez le lien de la page **/essai** dans la bio TikTok et dans les publicités. Pour un pays : **/essai?pays=SN** (ou ML, BF, BJ, TG, NE, CM, GA, CI).
- Messages WhatsApp pendant l'essai : créez les 3 modèles dans Meta (WhatsApp Manager → Modèles de message), attendez l'approbation, puis écrivez leur nom exact dans **Réglages → WhatsApp** (« Essai, jour 1 », « jour 3 », « jour 7 »). Champ vide = pas d'envoi.
