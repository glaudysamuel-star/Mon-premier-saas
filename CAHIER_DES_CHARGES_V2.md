# CAHIER DES CHARGES — Fichéo, version 2 : l'application complète de l'enseignant

Version 2 du 14/12/2026, **validée le 14/12/2026**.
- La version 1 (fiches PNAPAS, essai, paiement SasPay, admin, parrainage) est réalisée et en ligne : `CAHIER_DES_CHARGES_V1.md`.
- Ce document décrit **ce qui change**. Ce qui n'est pas mentionné ici reste comme aujourd'hui.
- Les raisons de ces choix sont dans `ETUDE_CONCURRENT.md` (étude du concurrent HDM et décisions du 14/12/2026).

---

## 1. Positionnement

- **Avant** : « Vos fiches PNAPAS, prêtes en quelques minutes ».
- **Maintenant** : Fichéo devient l'application de travail de l'enseignant du primaire. Une seule liste d'élèves sert à tous les modules.
- **Nouveau slogan** : **« Moins de paperasse, plus de temps pour vos élèves. »**
- **Charte graphique inchangée** : couleurs, logo, polices.

**Nos avantages face au concurrent** (à mettre en avant sur le site) :
1. **Rien ne se perd.** Tout est enregistré sur le téléphone et sur le serveur : un téléphone perdu ou changé ne fait rien perdre.
2. **Paiement automatique** par Mobile Money : l'accès s'ouvre tout seul, sans attendre un administrateur.
3. **Les fiches PNAPAS** (ASER, plan de session, fiche de réflexion) sont incluses.
4. **Le parrainage** : des jours offerts quand on invite des collègues.

---

## 2. Les fonctionnalités

### 2.1 Ce qui existe et reste
Tout reste en place :
- connexion Google, mode hors ligne, synchronisation ;
- Ma classe ;
- les fiches PNAPAS ;
- Mon compte, le parrainage, l'installation sur l'écran d'accueil ;
- l'admin et le paiement SasPay.

### 2.2 À construire : étape 1

**A. Ma classe, enrichie**
- **Niveau de la classe** choisi dans une liste (CP1, CP2, CE1, CE2, CM1, CM2). C'est lui qui fixe les matières et le barème des moyennes.
- Pour chaque élève, deux champs facultatifs : **matricule** et **date de naissance**. L'âge est alors calculé tout seul.
- Rien d'autre n'est obligatoire : on garde la saisie rapide d'aujourd'hui (coller une liste, dictée).

**B. Notes et moyennes (nouveau module)**

1. **Les compositions**
   - 4 compositions dans l'année.
   - Au CM2, elles s'appellent Composition 1, Composition 2, Examen blanc 1 et Examen blanc 2.

2. **La saisie des notes, pensée pour le téléphone**
   - On choisit la composition, puis la matière, puis on tape les notes élève par élève, avec le clavier numérique. On passe à l'élève suivant tout seul.
   - Une vue « par élève » permet de corriger.
   - Une note au-dessus du maximum de la matière, ou négative, est refusée avec un message clair.
   - Un élève absent peut être marqué « absent » : il n'est pas classé pour cette composition.

3. **Les calculs automatiques**
   - Total de l'élève.
   - Moyenne = total ÷ diviseur de la classe, arrondie à 2 décimales.
   - **Rang**, avec les ex aequo : deux élèves à 7,50 sont tous les deux 3ᵉ, le suivant est 5ᵉ.
   - **Appréciation** : Insuffisant, Passable, Assez bien, Bien ou Excellent.
   - **Admis ou refusé**.
   - **Statistiques de la classe** : moyenne de la classe, plus forte et plus faible moyenne, nombre d'admis filles, garçons et total, taux de réussite.

4. **Le bilan annuel**
   - La moyenne annuelle de chaque élève, son rang annuel, et la décision admis ou refusé.
   - Deux formules au choix, à confirmer avec un enseignant :
     - « officielle » = (moyenne des compositions + composition de passage × 2) ÷ 3 ;
     - « de l'IEPP » = moyenne pondérée des compositions.

5. **Les fiches à imprimer (A4)**
   - **Fiche de résultats d'une composition** : élèves × matières, total, moyenne, rang, appréciation, statistiques en bas.
   - **Bilan annuel** : moyennes des compositions, moyenne annuelle, rang, décision.
   - **Liste des admis**.

6. **L'export Excel** des notes et des moyennes.

7. **Les barèmes par classe** : on part de ceux du concurrent (`ETUDE_CONCURRENT.md`, section 1). Un enseignant **vérifie chaque classe** avant la mise en ligne.

| Classe | Notes sur | Admis à partir de | Matières | Diviseur |
|---|---|---|---|---|
| CP1 | 10 | 5 | Composition 1 : Graphisme, Discrimination visuelle, Maths, EDHC, Dessin, Poésie-chant. Compositions 2 à 4 : Écriture, Copie, Expression écrite, Dictée, EDHC, Maths, Dessin, Poésie-chant, Lecture | 6, puis 9 |
| CP2 | 10 | 5 | Écriture, Copie, Expression écrite, Dictée, EDHC, Maths, Dessin, Poésie-chant, Lecture | 9 |
| CE1, CE2 | 10 | 5 | Exploitation de texte (/30), Éveil au milieu (/30), Dictée (/10), Maths (/30), Lecture (/10), Poésie-chant (/10) — corrigé le 17/12/2026 | 12 |
| CM1 | 20 | 10 | Exploitation de texte, Dictée, Éveil au milieu, Maths | 8,5 |
| CM2 | 20 | 10 | Mêmes matières ; EPS en plus aux examens blancs | 8,5, puis 9 |

Les barèmes sont écrits **dans un seul fichier**, avec un test automatique par classe. Les corriger ne demande qu'une petite modification.

**C. Le nouvel abonnement**

| Formule | Prix | Ce qu'on obtient |
|---|---|---|
| **Année scolaire** (mise en avant) | **2 500 F** | Impressions illimitées jusqu'au **31 août** qui suit, aussi sans connexion |
| **Carnet de 10 fiches** | **500 F** (50 F la fiche) | 10 fiches à débloquer quand on veut, valables 12 mois. Pas d'abonnement |

- Pas de formule au mois : le carnet la remplace pour ceux qui ne veulent pas s'engager (décision du 14/12/2026, après étude du paiement « à la fiche »).
- **Une fiche débloquée** avec le carnet (un plan de session, une fiche de réflexion, la fiche ASER d'une classe, les résultats d'une composition, un bilan) peut être **réimprimée ou réenregistrée en PDF gratuitement pendant 7 jours**, même après des corrections. Le déblocage demande une connexion (le serveur retire la fiche du carnet) ; la réimpression, non.
- Pourquoi pas un paiement Mobile Money à chaque fiche : trop d'étapes à chaque impression en 3G, plus d'impression sans réseau, et des frais SasPay qui pèsent davantage sur les petits montants.

- **Essai gratuit : 14 jours** dès l'inscription (au lieu de 3).
- **Gratuit, toujours** : saisir, calculer, voir les aperçus, exporter ses données personnelles.
- **Avec l'essai ou l'abonnement seulement** : **imprimer et exporter** les fiches de notes, les bilans, l'export Excel et les fiches PNAPAS.
- **Parrainage gardé** : 2 mois offerts au parrain si le collègue prend l'année scolaire, 1 mois s'il achète un carnet (réglages de l'admin, modifiables).
- **Le jour du passage** :
  - les inscrits dont l'essai est fini ou en cours reçoivent **un nouvel essai de 14 jours**, une seule fois ;
  - les abonnés gardent tous leurs jours ;
  - les offres actuelles (1 000 F par mois, 10 000 F par an) ne sont plus proposées, mais les paiements passés ne changent pas.

**D. Site public**
- Nouvel accueil : nouveau slogan, présentation des modules (notes et moyennes, fiches PNAPAS), nos 4 avantages, nouveaux prix, essai de 14 jours.
- Pages Tarifs, FAQ, CGU et CGV mises à jour : prix, durée de l'année scolaire, essai, ce qui est payant.
- Image d'aperçu pour WhatsApp et Facebook refaite avec le slogan.

**E. Admin**
- Offres : prise en charge de l'offre « Année scolaire » (date de fin au 31 août) et du carnet (nombre de fiches).
- Fiche d'un utilisateur : fiches restantes dans son carnet, fiches débloquées, bouton « Ajouter des fiches » (avec motif), comme « Ajouter des jours ».
- Statistiques d'usage : nombre de compositions saisies, de fiches de notes imprimées.

### 2.3 Étape suivante : trois profils
Ces trois profils seront détaillés dans une version 3 de ce document, avant d'être développés :
- à l'inscription, on choisit **enseignant tenant de classe**, **directeur d'école** ou **conseiller pédagogique** ;
- chacun a son espace, son tableau de bord et ses fiches à imprimer.

Les questions à régler sont listées dans `ETUDE_CONCURRENT.md`, section 5 :
- le lien entre les comptes par un code d'école ;
- la vérification du profil ;
- les documents officiels de chaque profil ;
- le prix par profil ;
- les doubles profils.

### 2.4 Plus tard
- Présences et taux de fréquentation.
- Répartition mensuelle des leçons, quand les progressions officielles seront disponibles.
- Bulletin individuel de l'élève, sur modèle officiel.
- Emails automatiques (après le nom de domaine), pixels publicitaires, codes promo.

---

## 3. Les parcours qui changent

### a) Inscription
- Même parcours qu'aujourd'hui.
- L'essai dure **14 jours**, ou 18 jours pour un collègue invité, avec le bonus de parrainage réglable dans l'admin.
- Après l'inscription, l'accueil propose : « Créez votre classe », puis « Saisissez vos premières notes » ou « Préparez une fiche PNAPAS ».

### b) Saisir une composition
1. Ma classe → **Notes et moyennes** → Composition 1.
2. Choisir une matière, puis taper les notes à la suite.
3. Les moyennes, les rangs et les appréciations apparaissent tout de suite.
4. Toucher **« Fiche de résultats »** pour voir l'aperçu, puis imprimer (avec l'essai ou l'abonnement).
5. Tout fonctionne **sans connexion**. La synchronisation se fait au retour du réseau.

### c) Fin de l'essai
- Comme aujourd'hui : tout reste visible et modifiable.
- L'impression et l'export demandent l'année scolaire ou un carnet : « Toute l'année scolaire : 2 500 F » ou « 10 fiches : 500 F ».
- Avec un carnet : le bouton devient « Imprimer (1 fiche de votre carnet, il en reste 9) ». Après confirmation, la fiche est débloquée pour 7 jours.

### d) Paiement de l'année scolaire
- **Date de fin** : le 31 août qui suit.
- **Achat entre le 1ᵉʳ juin et le 31 août** : la fin est le 31 août de l'année suivante, pour couvrir la nouvelle année scolaire.
- **Abonné qui rachète** : la nouvelle fin est calculée à partir de sa date de fin actuelle.

---

## 4. Données

- **Aucune nouvelle table pour les notes.** Elles sont rangées dans le document de la classe (`classes.data`), comme les fiches PNAPAS, donc synchronisées et disponibles hors ligne.
  - Forme prévue : `data.niveau` ;
  - `data.notes = { formuleAnnuelle, compositions: { 1: { date, matieres: { idMatiere: { idEleve: note | "abs" } } }, … } }`.
- **Élèves** : ajout de `matricule` et `dateNaissance`, tous deux facultatifs.
- **Offres** :
  - nouveau champ `type` : `duree` (nombre de jours), `annee_scolaire` (fin au 31 août) ou `carnet` (nombre de fiches) ;
  - nouvelles offres `annee` (2 500 F, année scolaire) et `carnet10` (500 F, 10 fiches) ; nouveau champ `fiches` (nombre de fiches données par un carnet) ;
  - les anciennes offres sont désactivées, pas supprimées, car l'historique des paiements en dépend.
- **Impressions** : nouveaux types `notes-compo` et `notes-bilan` pour les statistiques.
- **Carnets** : `users.fiches_restantes` (nombre) ; nouvelle table `fiches_debloquees` (utilisateur, identifiant de la fiche, débloquée le, jusqu'au, commande ou origine). Le retrait d'une fiche du carnet se fait en une seule opération sur le serveur, pour qu'une fiche ne soit jamais retirée deux fois ni débloquée sans fiche restante. Un carnet acheté s'ajoute aux fiches restantes ; les fiches achetées expirent 12 mois après l'achat.

---

## 5. Règles métier qui changent

| Règle | Détail |
|---|---|
| **Essai** | 14 jours après la fin de l'inscription, une seule fois par compte Google. Plus le bonus de parrainage. |
| **Nouvel essai au passage** | Une seule fois, pour les comptes inscrits avant la mise en ligne de la version 2 et non abonnés : essai remis à 14 jours à partir du jour du passage. |
| **Payant** | Imprimer et exporter : permis pendant l'essai, avec l'année scolaire, ou pour une fiche débloquée avec le carnet (7 jours). L'export de ses données personnelles (Mon compte) reste gratuit. |
| **Carnet** | 10 fiches pour 500 F, valables 12 mois. Décidé par le serveur : une fiche n'est débloquée que si le carnet en contient encore. Remboursement d'un carnet : les fiches non utilisées sont retirées. |
| **Moyennes** | Calculées sur le téléphone, avec le barème du niveau de la classe. Arrondi à 2 décimales. Un élève absent à une composition n'est pas classé pour cette composition. |
| **Notes valides** | Entre 0 et le maximum de la matière, avec 2 décimales au plus. Une virgule ou un point sont acceptés (« 7,5 » ou « 7.5 »). |
| **Année scolaire** | Fin au 31 août qui suit. Achat du 1ᵉʳ juin au 31 août : 31 août de l'année suivante. Calculée par le serveur. |
| **Parrainage** | Inchangé : récompense au premier paiement confirmé. 60 jours si le collègue prend l'année scolaire, 30 jours s'il achète un carnet. |

---

## 6. Validation

- **Tests automatiques**, pour chaque classe :
  - calcul des moyennes sur des exemples ;
  - rangs avec ex aequo ;
  - appréciations ;
  - admis ou refusé ;
  - date de fin de l'année scolaire ;
  - carnet : retrait d'une fiche, refus quand le carnet est vide, réimpression gratuite pendant 7 jours, deux appuis rapides qui ne retirent qu'une fiche.
- **Un enseignant testeur** vérifie les barèmes de chaque classe et les fiches imprimées avant l'annonce publique.
- **Mise en ligne en deux temps** :
  1. le module « Notes et moyennes » pour tous, avec la mention « nouveau » ;
  2. les nouveaux prix et l'essai de 14 jours, le même jour que le nouveau site.
