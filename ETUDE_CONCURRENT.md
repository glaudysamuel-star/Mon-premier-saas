# Étude du concurrent HDM et proposition pour la nouvelle version de Fichéo

Document de travail du 14/12/2026, **à valider ensemble avant tout développement**.
Source : le site public https://hdm-calcul-ci.netlify.app (page d'accueil, conditions d'utilisation, confidentialité, et l'application `app.html` telle que le site la sert à tout visiteur). Rien n'a été copié : on décrit ce que fait HDM pour décider de ce que Fichéo doit faire.

---

## 1. Ce que fait HDM

**Éditeur** : DESMO IA (Côte d'Ivoire). **Slogan** : « Tous vos outils de classe, dans une seule application. »
**Idée forte** : « Une saisie, cinq outils » : la liste des élèves est saisie une fois et reprise partout.

| Module | Ce qu'il fait |
|---|---|
| **Liste de classe** | Nom, prénom, date de naissance (âge calculé), sexe, matricule, statut (RED / NON RED), Sco-Clas, Sco-Total ; import et export de la liste ; alerte si Sco-Clas et statut se contredisent |
| **Présence** | Taux de fréquentation filles, garçons et classe entière ; historique par période ; rapport imprimable |
| **Calcul des moyennes** | CP1 à CM2, 4 compositions et bilan annuel ; rangs ; appréciations automatiques ; fiches de composition ; bilan des admis |
| **Tableau récapitulatif** | « Modèle officiel » : âges, Sco-Clas, Sco-Total, effectifs ; tableau alphabétique ; impression A4 et export Excel |
| **Groupes d'EPS** | Équipes équilibrées filles/garçons automatiquement, ou à la main ; fiche des groupes à imprimer |
| **Répartition mensuelle** | Leçons du mois, de la PS au CM2 (nombre d'impressions limité : 1 par mois en essai, 3 avec licence) |

**Barèmes utilisés par HDM** (à vérifier sur un document officiel avant de les reprendre) :
- CP1, CP2, CE1 : notes sur 10, admission à 5. CE2, CM1, CM2 : notes sur 20, admission à 10.
- Moyenne = total des matières ÷ un diviseur propre à chaque classe (ex. CE2 à CM1 : Exp. Texte, Dictée, Éveil au milieu, Maths, ÷ 8,5 ; CE1 : 4 matières notées sur 30, 20, 30, 30, ÷ 11).
- CP1 : matières différentes selon la composition (6 au début, 9 ensuite). CM2 : Composition 1 et 2, puis Examens blancs 1 et 2 (avec EPS).
- Appréciations : Insuffisant, Passable, Assez bien, Bien, Excellent ; Admis ou Refusé.
- Moyenne annuelle : « formule officielle » = (moyenne des compositions mensuelles + composition de passage × 2) ÷ 3, ou « formule de l'IEPP » au choix.

**Modèle économique** (ce que montre l'application, contrairement à la vitrine qui dit « gratuit ») :
- **Licence de 3 000 FCFA, valable jusqu'au 31 août** (une année scolaire), après **30 jours d'essai**.
- Paiement **à la main** par Wave ou Orange Money, puis code d'activation donné par l'administrateur. Chaque compte est validé à la main par l'administrateur.
- Rubrique « Soutenir » pour les dons.

**Points faibles de HDM** (nos avantages possibles)
1. **Données seulement sur le téléphone** : téléphone perdu, changé ou nettoyé = tout est perdu, sauf si l'enseignant a pensé à faire une sauvegarde. Fichéo garde déjà tout sur le serveur **et** sur le téléphone.
2. **Paiement et validation à la main** : l'enseignant attend l'administrateur. Fichéo encaisse déjà par Mobile Money automatiquement (SasPay) et ouvre l'accès tout seul.
3. **Pas de fiches PNAPAS** (ASER, plan de session, fiche de réflexion) : Fichéo les a déjà.
4. Vitrine qui annonce « gratuit » alors que l'application demande une licence : source de méfiance.

---

## 2. Proposition : Fichéo devient l'application complète de l'enseignant du primaire

Les fiches PNAPAS restent, mais deviennent **un module parmi d'autres**. Même principe que HDM : **une seule liste d'élèves**, reprise partout (c'est déjà le cas dans Fichéo).

| # | Module | État | Effort |
|---|---|---|---|
| 1 | **Ma classe** (liste des élèves) : ajouter date de naissance et âge, matricule, statut RED/NON RED, Sco-Clas, Sco-Total ; import Excel | existe en partie | faible |
| 2 | **Notes et moyennes** : compositions, moyennes, rangs, appréciations, bilan annuel, admis/refusés, fiches à imprimer | nouveau | **important** (le plus attendu) |
| 3 | **Présences** : appel rapide, taux de fréquentation filles/garçons/total, rapport mensuel | nouveau | moyen |
| 4 | **Tableau récapitulatif** (modèle officiel) : effectifs par âge, Sco-Clas, Sco-Total, impression A4 et Excel | nouveau | moyen |
| 5 | **Groupes d'EPS** : équipes équilibrées filles/garçons, fiche à imprimer | nouveau | faible |
| 6 | **Fiches PNAPAS** : ASER, plan de session, fiche de réflexion | existe | — |
| 7 | **Répartition mensuelle** (leçons du mois) : fait le 16/12/2026 avec les progressions officielles DPFC | fait | moyen |

**Ordre conseillé** : 1 → 2 → 5 → 3 → 4, puis 7 si vous avez les documents. Le module 2 est celui qui fera venir les enseignants.

**Ce qu'il me faut pour faire juste** (comme pour les fiches PNAPAS, on reproduit les modèles officiels, on n'invente pas) :
- une photo de la **fiche de composition / bulletin** et du **bilan annuel** utilisés dans une école (idéalement CP1, CE1 et CM1) ;
- une photo du **tableau récapitulatif officiel** et, si possible, du **registre d'appel / état de présence** ;
- la confirmation des **barèmes et diviseurs** par classe (une note de l'IEPP ou de la DRENA, ou votre expérience) ;
- pour la répartition mensuelle : les **progressions officielles** par classe.

---

## 3. Abonnement : propositions

Aujourd'hui : 1 000 F par mois ou 10 000 F par an, 3 jours d'essai. HDM : **3 000 F pour l'année scolaire**, 30 jours d'essai. À côté, nos prix paraîtront chers, même avec plus de fonctions.

| Option | Principe | Pour | Contre |
|---|---|---|---|
| **A. Année scolaire** (conseillée) | Un seul prix, valable **jusqu'au 31 août**, ex. **5 000 F** (ou 3 000 F pour s'aligner) ; plus une formule **mensuelle 500 F** pour essayer | Simple, correspond à la façon dont les enseignants pensent (l'année scolaire) ; 5 000 F se justifie par les fiches PNAPAS, la sauvegarde en ligne et le paiement automatique | Recettes concentrées en début d'année |
| **B. Par trimestre** | ex. 1 500 F le trimestre, 4 000 F l'année scolaire | Petit montant à la fois | Plus de paiements à gérer, plus de relances |
| **C. Gratuit + payant** | Gratuit : liste de classe, saisie des notes, présences. Payant : **impression et export** (fiches, bulletins, récapitulatif, PNAPAS) | Fait venir beaucoup d'enseignants (attirant face à HDM) ; on paie au moment où l'on en a besoin | Moins de payants au début |

**Ma recommandation** : **A + C ensemble** : tout le monde peut saisir gratuitement ; l'impression et les exports demandent l'abonnement « Année scolaire » (jusqu'au 31 août), avec une formule au mois pour qui veut juste essayer. **Essai allongé à 14 jours** (au lieu de 3). Le prix exact est votre décision.

- Le **parrainage est gardé** : il s'adapte tout seul (jours offerts au parrain). On pourra le régler sur « 1 mois offert par collègue abonné ».
- Le paiement reste automatique par SasPay (Wave, Orange Money, MTN, Moov, carte) : c'est un vrai avantage face à HDM.
- Les enseignants déjà abonnés gardent leurs jours.

---

## 4. Slogan (la charte graphique ne change pas : couleurs, logo, polices)

Le slogan actuel, « Vos fiches PNAPAS, prêtes en quelques minutes », est trop étroit pour la nouvelle version. Propositions :

1. **« Toute votre classe, dans votre téléphone. »**
2. **« Moins de paperasse, plus de temps pour vos élèves. »**
3. **« Notes, fiches, présences : votre classe, prête en quelques minutes. »** (garde l'esprit de l'ancien slogan)
4. **« L'assistant de l'enseignant ivoirien. »**

---

## 5. Étape suivante (après les modules de classe) : trois profils

Demande du 14/12/2026 : à l'inscription, chacun choisit son profil, et chaque profil a **son espace, son tableau de bord et ses fiches à imprimer**. Ce sera intégré au nouveau cahier des charges.

| Profil | Son espace (première idée, à compléter avec vous) |
|---|---|
| **Enseignant tenant de classe** | Ce qui existe et les modules ci-dessus : sa classe, notes et moyennes, présences, récapitulatif, groupes d'EPS, fiches PNAPAS |
| **Directeur d'école** | Son école : liste des classes et des enseignants, effectifs par classe et par sexe, taux de présence, résultats des compositions par classe, tableau récapitulatif de l'école, synthèse ASER de l'école ; documents à transmettre à l'IEPP, dont le **« Bilan de fin d'année »** de l'IEPP (par cours CP1 à CM2 et par sexe : effectifs, abandons, présents, admis, redoublants, exclus, avec pourcentages ; modèle papier fourni le 14/12/2026) |
| **Conseiller pédagogique** | Ses écoles ou son secteur : fiches de visite de classe et d'observation, suivi des enseignants visités, synthèses (ASER, résultats) par école ; documents de son rapport à l'IEPP |

**Points à régler à ce moment-là** :
- **Le lien entre les comptes** : un enseignant rejoint son école avec un code donné par le directeur ; une école rejoint le secteur d'un conseiller de la même façon. Personne ne voit les données d'un autre sans ce lien accepté, et le directeur ou le conseiller ne voit que des **résultats et des synthèses**, pas les fiches personnelles de l'enseignant, sauf si l'enseignant les partage.
- **La vérification du profil** : n'importe qui peut se dire directeur ; il faudra une validation (par exemple par l'admin de Fichéo, ou parce que les enseignants de l'école l'ont rejoint).
- **Les fiches officielles** de chaque profil (rapport de rentrée, statistiques d'école, fiche de visite de classe…) : il me faudra des photos des vrais modèles, comme pour les fiches PNAPAS.
- **Le prix par profil** : par exemple une formule « école » payée par le directeur pour tous ses enseignants, et une formule pour le conseiller.
- Un même compte peut-il avoir deux profils (un directeur qui tient aussi une classe, ce qui est fréquent) ?

**Proposition de prix par profil** (14/12/2026, à décider avec la version 3) :
- **Enseignant tenant de classe** : année scolaire 2 500 F ou carnet de 10 fiches à 500 F.
- **Directeur d'école** : formule « école » payée une fois pour lui et tous les enseignants de l'école, à prix réduit par classe (exemple : 2 000 F par classe, soit 12 000 F pour 6 classes au lieu de 15 000 F) ; espace directeur inclus. Sans formule école : son espace seul, par exemple 5 000 F l'année.
- **Conseiller pédagogique** : gratuit ou presque, compte vérifié par l'admin. Il recommande l'outil dans des dizaines d'écoles : c'est un prescripteur.

## Décisions prises (14/12/2026)

| Étape | Décision |
|---|---|
| 1. Modules | **Notes et moyennes** en premier. Présences, tableau récapitulatif, groupes d'EPS : non retenus pour l'instant. Répartition mensuelle : **plus tard** (quand les progressions officielles seront disponibles). |
| 2. Abonnement | **Saisie gratuite** pour tous ; imprimer et exporter demandent un abonnement. **Année scolaire : 2 500 F**, valable jusqu'au 31 août. ~~Au mois : 500 F~~ remplacé (proposition de paiement à la fiche étudiée) par un **carnet de 10 fiches à 500 F**. **Essai gratuit : 14 jours**. Le parrainage est gardé. |
| 3. Slogan | **« Moins de paperasse, plus de temps pour vos élèves. »** Charte graphique inchangée. |
| 4. Moyennes | **CP1 à CM2** dès la première version. On part des **barèmes vus chez HDM** (section 1) ; un enseignant vérifie chaque classe avant la mise en ligne. |
| 5. Passage | Les inscrits dont l'essai est fini ou en cours reçoivent **un nouvel essai de 14 jours** ; les abonnés gardent tous leurs jours. Parrainage : **1 mois** (collègue au mois) / **2 mois** (collègue à l'année scolaire). Payant : **imprimer et exporter** (fiches de notes, bilans, fiches PNAPAS) ; saisie, calculs et aperçu gratuits. |

## 6. Les décisions à prendre ensemble

1. Les modules : tous ceux du tableau, ou seulement certains ? Faut-il la répartition mensuelle ?
2. Les documents officiels (photos) pour les moyennes, le récapitulatif et les présences.
3. La formule d'abonnement (A, B, C, ou A + C) et le prix.
4. Le slogan (1, 2, 3, 4 ou un autre).
5. Fait : `CAHIER_DES_CHARGES_V2.md` (version 2) ; les trois profils sont dans `CAHIER_DES_CHARGES.md` (version 3, 15/12/2026).

## 7. Point au 21/12/2026 : Fichéo face à HDM

Site public de HDM relu le 21/12/2026 : mêmes 5 modules (présence, moyennes, liste de classe, tableau récapitulatif, groupes d'EPS) et la répartition mensuelle ; compte toujours validé à la main par l'administrateur, données seulement sur le téléphone (fichier de sauvegarde à faire soi-même).

- **Fichéo a aussi tous les modules de HDM** : liste de classe (export Excel), moyennes et rangs, présences (registre d'appel), tableau récapitulatif (15/12), groupes d'EPS (15/12), répartition mensuelle (16/12).
- **Ce que Fichéo a en plus** (axes de la publicité) : fiches PNAPAS ; fiche de leçon APC remplie par l'IA ; bulletins de notes ; données gardées en ligne (téléphone perdu = rien de perdu) ; accès immédiat (Google, paiement Mobile Money automatique) ; espaces directeur, conseiller, inspection, examens et concours ; parrainage ; assistant d'aide.
- Publicité : ne jamais nommer HDM ; « Le seul outil qui… ».
