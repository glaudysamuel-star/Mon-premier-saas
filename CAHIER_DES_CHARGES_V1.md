# CAHIER DES CHARGES — Fichéo, version 1 (archivée)

Version 1 du 13/12/2026, validée puis entièrement réalisée. **Remplacée par `CAHIER_DES_CHARGES.md` (version 2).** Gardée pour l'historique.
Les choix de la Phase 0 sont dans DECISIONS.md, la recherche dans RECHERCHE.md.

---

## 1. Les fonctionnalités

### MVP : indispensable pour lancer
**Déjà en ligne**
- Connexion Google, mode hors ligne, synchronisation.
- « Ma classe » : maître, classe, école, IEPP, DRENAET, liste des élèves.
- Test ASER (3 périodes, groupes, progression), fiche officielle.
- Plan de session hebdomadaire (CP1 à CE2), copie de la semaine précédente, fiche officielle.
- Fiche de réflexion hebdomadaire, tous niveaux et toutes matières, partie 2 modifiable.

**À construire**
1. **Fin de l'inscription** : numéro WhatsApp obligatoire (et nom, si Google ne le donne pas), acceptation des CGU.
2. **Essai gratuit de 3 jours** dès l'inscription, avec un compteur visible (« Essai gratuit : il reste 2 jours »).
3. **Verrou d'impression** après l'essai : aperçu avec filigrane, bouton « Débloquer l'impression ».
4. **Page Abonnement** : 2 offres (1 mois 1 000 F, 1 an 10 000 F), paiement SasPay (Wave, Orange, MTN, Moov, carte).
5. **Page « Paiement en cours »** : suivi automatique, succès ou échec, bouton « Réessayer », lien WhatsApp.
6. **Webhook SasPay**, revérification du statut, déblocage une seule fois par paiement.
7. **Vérification automatique** des commandes en attente (toutes les 10 minutes).
8. **Espace client** :
   - statut (essai, abonné jusqu'au…, expiré) ;
   - historique des paiements, reçu Fichéo, facture SasPay ;
   - profil (WhatsApp) ;
   - export de mes données ;
   - suppression du compte ;
   - bouton WhatsApp.
9. **Rappels dans l'application** : 3 jours avant la fin, puis le jour de la fin.
10. **Site public** : accueil, Tarifs, FAQ, Contact (WhatsApp), Mentions légales, CGU, CGV (avec remboursement), Confidentialité, Cookies, page 404.
11. **SEO de base** : titres, descriptions, aperçu de partage WhatsApp et Facebook, sitemap, robots.txt.
12. **Admin (version réduite)** :
    - vue d'ensemble (chiffre d'affaires, ventes, inscrits, conversions) ;
    - utilisateurs (fiche, ajouter des jours avec un motif, suspendre) ;
    - paiements (liste, détail, « Revérifier », marquer remboursé, export CSV) ;
    - offres et prix ;
    - réglages : Général, Paiement SasPay avec « Tester la connexion », Connexion et sécurité, SEO, Légal ;
    - journaux (admin, webhooks, erreurs).

### V2 : après les premiers clients
- **Emails automatiques** : bienvenue, confirmation de paiement, rappels. Dès qu'un nom de domaine est acheté.
- **Pixels** Meta, TikTok et GA4, plus le bandeau cookies, avant les premières publicités.
- **Codes promo** (pourcentage ou montant, date limite, nombre d'utilisations).
- **Parrainage** : « Invitez un collègue : 7 jours offerts à chacun quand il paie ».
- **Nouvelles fiches** : fiche de progression, fiche de présence.
- **Parties 2 officielles** de la fiche de réflexion proposées selon le niveau et la matière (à partir de vos photos).
- **Rôles Admin et Support** dans l'admin (au lancement, il n'y a que vous, super-admin).

### Plus tard
- Notifications WhatsApp automatiques (API WhatsApp Business, payante).
- Suggestions de rédaction par IA.
- CM1 et CM2, autres pays francophones.
- Compte « école » : un directeur paie pour plusieurs maîtres.

---

## 2. Les parcours

### a) Visiteur → inscription
1. Il arrive sur l'accueil (souvent depuis un lien WhatsApp). On mémorise la source de la visite (`utm_*`, `fbclid`…) pour savoir plus tard quelle publicité a amené quelle vente.
2. Il clique sur « Essayer gratuitement 3 jours », puis « Continuer avec Google ».
3. **Écran « Bienvenue »** : nom (prérempli par Google), numéro WhatsApp (obligatoire, format ivoirien à 10 chiffres), case « J'accepte les CGU ».
4. **L'essai démarre** : bandeau « Essai gratuit : 3 jours pour imprimer toutes vos fiches ».
5. Il remplit sa classe, puis sa première fiche. Confettis : « Bravo, votre première fiche est prête ! »

### b) Essai gratuit (72 heures après l'inscription)
- Il peut tout faire : saisir, voir les aperçus, imprimer en illimité.
- Chaque fiche imprimée porte en bas, en petit : « Imprimé avec Fichéo – essai gratuit ».
- Compteur visible sur l'accueil de l'application.

### c) Fin de l'essai, sans abonnement
- Il peut toujours **saisir, modifier et voir** ses fiches. Rien n'est perdu.
- L'aperçu porte un **filigrane** « APERÇU – FICHÉO ».
- Le bouton « Imprimer » devient « **Débloquer l'impression – dès 1 000 F** ».
- Même si on force l'impression du navigateur (menu ⋮ → Imprimer), la page imprimée affiche seulement : « Abonnez-vous pour imprimer cette fiche ».

### d) Paiement
1. Il choisit une offre : « 1 mois – 1 000 F » ou « 1 an – 10 000 F (2 mois offerts) ».
2. Il clique sur « Payer 1 000 F ». Le serveur :
   - crée une **commande en attente** ;
   - crée la session de paiement SasPay (avec le numéro de commande et l'identifiant du client) ;
   - redirige le client vers la page SasPay.
3. Sur SasPay, il paie avec Wave, Orange Money, MTN, Moov ou une carte bancaire.
4. Retour sur Fichéo, page « **Paiement en cours** » : le statut se met à jour tout seul.
   - **Réussi** : « Merci ! Vous pouvez imprimer jusqu'au 12/01/2027. » avec le bouton « Imprimer mes fiches ».
   - **Échoué** : « Le paiement n'a pas abouti. Aucun montant n'a été débité. » avec « Réessayer » et « Besoin d'aide ? WhatsApp ».
   - **Toujours en attente après 2 minutes** : « Votre paiement est en cours de vérification. Vous pouvez fermer cette page : l'impression se débloquera dès la confirmation. »
5. **S'il ne revient jamais sur le site**, le webhook et la vérification automatique débloquent quand même son abonnement. Il le voit à sa prochaine visite.

### e) Abonné
- Impression illimitée, sans mention « essai ».
- Sans connexion, il peut imprimer jusqu'à la date de fin enregistrée sur son téléphone.
- Rappel 3 jours avant la fin : « Votre abonnement se termine le 12/01. Renouvelez pour continuer à imprimer. »

### f) Renouvellement (nouvel achat)
- Même parcours que le paiement.
- **Les jours s'ajoutent** : s'il reste 5 jours et qu'il paie 1 mois, la nouvelle fin = ancienne fin + 30 jours.

---

## 3. Arborescence

### Site public
| Adresse | Page |
|---|---|
| `/` | Accueil : promesse, démonstration, 3 étapes, exemples, témoignages (emplacements), prix, FAQ |
| `/tarifs.html` | Tarifs |
| `/faq.html` | FAQ |
| `/contact.html` | Contact, bouton WhatsApp |
| `/mentions-legales.html` | Mentions légales |
| `/cgu.html` | Conditions générales d'utilisation |
| `/cgv.html` | Conditions générales de vente, remboursement |
| `/confidentialite.html` | Confidentialité (existe, à mettre à jour) |
| `/cookies.html` | Politique cookies |
| `/404.html` | Page introuvable |
| `/sitemap.xml`, `/robots.txt` | SEO |

### Espace client (`/app/`)
| Adresse | Écran |
|---|---|
| `#/` | Connexion, puis Mes classes |
| `#/bienvenue` | Fin d'inscription (WhatsApp, CGU) |
| `#/classe/…` | Classe, ASER, plans, réflexions, fiches à imprimer (existent) |
| `#/abonnement` | Offres et bouton Payer |
| `#/paiement/:commande` | Paiement en cours, succès ou échec |
| `#/compte` | Mon compte : statut, paiements et reçus, WhatsApp, export, suppression, aide |
| `#/recu/:commande` | Reçu Fichéo imprimable |

### Administration (`/admin/`, réservée aux administrateurs)
| Écran | Contenu |
|---|---|
| Vue d'ensemble | CA du jour, de la semaine et du mois ; ventes ; inscrits ; conversion inscrit → payant ; revenus par offre ; graphique sur 30 jours ; derniers paiements ; alertes |
| Utilisateurs | Liste, recherche, fiche détaillée, ajouter des jours (avec motif), suspendre ou réactiver, export CSV |
| Paiements | Liste filtrable, détail, « Revérifier auprès de SasPay », « Marquer remboursé », export CSV |
| Offres | Nom, prix, durée, active ou non, mise en avant, ordre |
| Réglages | Onglets Général, Paiement, Connexion et sécurité, SEO, Légal (Emails et Pixels grisés : V2) |
| Journaux | Actions admin, webhooks reçus, erreurs |

---

## 4. Modèle de données (base D1)

**Tables existantes, conservées :**
- `users` (complétée, voir plus bas) ;
- `sessions` ;
- `classes` : un document JSON par classe (élèves, ASER, plans, réflexions).

| Table | Champs principaux | Rôle |
|---|---|---|
| **users** | id, google_sub (unique), email, nom, photo, **whatsapp**, **cgu_acceptees_le**, **role** (`user` / `support` / `admin` / `superadmin`), **essai_fin**, **abonne_jusqua**, **suspendu**, **source** (utm et identifiants de clic, JSON), cree_le, vu_le | Le compte du maître |
| **offres** | id, code (`mois`, `an`), nom, prix_xof (entier), duree_jours, active, mise_en_avant, ordre | Les offres modifiables depuis l'admin |
| **commandes** | id (aléatoire, non devinable), user_id, offre_id, montant_xof (entier, figé au moment de l'achat), statut (`en_attente` / `payee` / `echouee` / `expiree` / `remboursee`), mode (`sandbox` / `live`), saspay_session_id, saspay_transaction_id, moyen (Wave, Orange…), cree_le, payee_le, verifiee_le, tentatives_verif | Une commande = un achat |
| **droits** | id, user_id, **commande_id (UNIQUE)**, debut, fin, origine (`paiement` / `manuel` / `parrainage`), motif, admin_id, cree_le | Chaque période d'accès accordée. L'unicité de `commande_id` garantit qu'**un paiement ne débloque qu'une seule fois** |
| **reglages** | cle, valeur, secret (oui/non), modifie_le, modifie_par | Tous les réglages de l'admin. Les secrets sont chiffrés |
| **journal_admin** | id, admin_id, action, cible, details (sans aucun secret), cree_le | Qui a fait quoi, et quand |
| **webhooks** | id, fournisseur, evenement, signature_ok, horodatage, corps (sans données sensibles), commande_id, resultat, cree_le | Les notifications SasPay reçues |
| **erreurs** | id, lieu, message, user_id, cree_le | Les erreurs de l'application |
| **impressions** | id, user_id, type (`aser` / `plan` / `reflexion`), pendant (`essai` / `abonnement`), cree_le | Statistiques : est-ce que les maîtres impriment vraiment ? |
| **evenements** (V2) | id, user_id, nom, event_id, envoye_a, cree_le | Suivi des pixels |
| **codes_promo** (V2) | code, type, valeur, fin, max_utilisations, utilisations | Codes promo |

**Relations :**
- un **user** a plusieurs classes, commandes et droits ;
- une **commande** donne **au plus un** droit.

Le champ `users.abonne_jusqua` est recalculé à partir des `droits` à chaque nouveau droit : c'est la date de fin la plus lointaine.

---

## 5. Règles métier

| Règle | Détail |
|---|---|
| **Gratuit, toujours** | Créer un compte, saisir sa classe et ses élèves, remplir et modifier toutes les fiches, voir les aperçus, exporter ses données |
| **Essai** | `essai_fin` = date d'inscription + 72 heures. Une seule fois par compte Google (pas de nouvel essai après suppression et nouvelle inscription : le compte Google est reconnu) |
| **Imprimer est permis si** | maintenant < `essai_fin` **ou** maintenant < `abonne_jusqua`, et compte non suspendu |
| **Qui décide** | **Le serveur** : il donne au téléphone `essai_fin`, `abonne_jusqua` et l'heure du serveur. Le téléphone les garde pour le mode hors ligne |
| **Hors ligne** | Impression permise jusqu'à la date enregistrée. Si l'horloge du téléphone est **avant** la dernière heure serveur vue (horloge reculée), l'impression est bloquée jusqu'à la prochaine connexion |
| **Mention d'essai** | Pendant l'essai, chaque fiche imprimée porte « Imprimé avec Fichéo – essai gratuit » en bas |
| **Paiement** | Montant pris dans l'offre **côté serveur**, jamais envoyé par le navigateur. Format SasPay : chaîne décimale (`"1000.00"`) construite à partir d'un entier |
| **Déblocage** | Uniquement si SasPay répond `SUCCESS` à notre revérification (jamais sur la seule parole du navigateur ou du webhook). Une seule fois par commande (contrainte d'unicité) |
| **Durée** | 1 mois = 30 jours, 1 an = 365 jours, ajoutés à `max(maintenant, abonne_jusqua)` |
| **Commande abandonnée** | Toujours en attente après 24 h : statut `expiree`. Si SasPay la confirme plus tard, elle est quand même débloquée |
| **Échec** | Rien n'est débloqué. Message clair, bouton « Réessayer » (nouvelle commande) |
| **Suspension** | Un compte suspendu peut se connecter et exporter ses données, mais pas imprimer |
| **Ajout manuel (admin)** | L'admin ajoute X jours avec un motif obligatoire, enregistré dans le journal |
| **Remboursement (proposé)** | Remboursé : **double paiement**, ou **paiement débité mais abonnement impossible à activer**. Pas de remboursement une fois l'impression débloquée (service numérique utilisé immédiatement). Demande par WhatsApp sous 7 jours. L'admin rembourse sur SasPay puis « Marque remboursé » : l'accès lié à ce paiement est retiré |
| **Suppression du compte** | Efface le compte, les classes et les élèves. Les commandes sont gardées **sans nom ni numéro** pendant la durée légale comptable (anonymisées) |
| **Données** | Minimum collecté : nom, email, photo Google, numéro WhatsApp, données de classe. Les noms des élèves restent dans le compte du maître |

### Messages (exemples, ton Fichéo)
- « Essai gratuit : il vous reste **2 jours** pour imprimer toutes vos fiches. »
- « Votre essai est terminé. Vos fiches sont toujours là : abonnez-vous pour les imprimer, dès 1 000 F. »
- « Merci ! Vous pouvez imprimer jusqu'au **12/01/2027**. »
- « Le paiement n'a pas abouti. Aucun montant n'a été débité. Réessayez ou écrivez-nous sur WhatsApp. »

---

## 6. Ce qui reste hors de la première version (rappel)
- Emails : attendent un nom de domaine.
- Pixels et bandeau cookies : avant les premières publicités. Aujourd'hui, Fichéo n'utilise qu'un cookie de connexion indispensable, qui ne demande pas de bandeau.
- Codes promo, parrainage, rôles Admin et Support.
