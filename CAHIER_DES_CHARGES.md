# CAHIER DES CHARGES — Fichéo, version 3 : trois profils (enseignant, directeur, conseiller)

Version 3 du 15/12/2026, écrite à partir des choix du propriétaire du 15/12/2026.
- La version 1 (fiches PNAPAS, essai, paiement, admin, parrainage) : `CAHIER_DES_CHARGES_V1.md`.
- La version 2 (notes et moyennes, année scolaire, carnet, essai de 14 jours, nouveau site) : `CAHIER_DES_CHARGES_V2.md`. Elle est en ligne.
- Ce document décrit **ce qui s'ajoute**. Ce qui n'est pas mentionné ici reste comme aujourd'hui.
- Idée de départ et questions : `ETUDE_CONCURRENT.md`, section 5.

---

## 1. Les choix du 15/12/2026

| Question | Choix |
|---|---|
| Un directeur qui tient aussi une classe | **Un seul compte, deux espaces** : il garde « Mes classes » et a en plus « Mon école ». |
| Ce que voit le directeur | **Des chiffres seulement** : effectifs par sexe, moyennes de classe, admis, taux de réussite, synthèse ASER. **Jamais** les noms ni les notes des élèves, ni les fiches de l'enseignant. |
| Vérification du directeur | **Par les enseignants** : un directeur est reconnu (« école vérifiée ») dès que **2 enseignants** ont rejoint son école. L'admin peut aussi vérifier ou retirer la vérification à la main. |
| Prix | **Formule école** payée par le directeur pour toute l'école, à prix réduit par classe (exemple : 2 000 F par classe). **Espace directeur seul : 5 000 F l'année.** **Conseiller pédagogique : gratuit**, compte reconnu de la même façon que le directeur. |

## 2. Les profils

- À l'inscription, chacun choisit : **enseignant tenant de classe**, **directeur d'école** ou **conseiller pédagogique**. Les comptes déjà inscrits sont « enseignant ».
- Le profil se change dans Mon compte. Un directeur ne peut pas quitter son profil tant que son école a des enseignants : il doit d'abord les retirer ou fermer l'école.
- Tous les profils gardent « Mes classes » et les modules de la version 2 (un directeur ou un conseiller peut tenir une classe).

## 3. Le lien entre les comptes

**Enseignant ↔ école**
1. Le directeur crée son école (nom, DRENA, inspection, secteur). Fichéo lui donne un **code d'école** (ex. `EC-7K3P9Q`), qu'il partage sur WhatsApp.
2. L'enseignant tape ce code dans Mon compte → « Mon école ». Avant d'envoyer, il voit le nom de l'école et du directeur, et ce que le directeur verra.
3. La demande reste **en attente** jusqu'à ce que le directeur l'accepte. Il peut aussi la refuser.
4. L'enseignant peut **quitter** l'école quand il veut ; le directeur peut le **retirer**. Dans les deux cas, le directeur ne voit plus rien de ses classes.
5. Un enseignant appartient à une seule école à la fois. Un directeur a une seule école.

**École ↔ secteur du conseiller** (même principe) : le conseiller a un code de secteur ; le directeur le tape dans « Mon école » ; le conseiller accepte. Le conseiller est reconnu quand **2 écoles vérifiées** ont rejoint son secteur.

**Sécurité** : codes difficiles à deviner, tentatives limitées, tout est vérifié par le serveur. Personne ne voit les données d'un autre sans ce lien accepté des deux côtés.

## 4. Les étapes de développement

### Étape 1 — Profils et écoles
- Choix du profil à l'inscription et dans Mon compte.
- Directeur : créer et modifier son école, voir son code, le partager sur WhatsApp, accepter ou refuser les demandes, retirer un enseignant, fermer l'école ; état de la vérification (« 1 enseignant sur 2 »).
- Enseignant : rejoindre une école avec le code, voir l'état de sa demande, quitter l'école.
- Admin : profil et école dans la fiche d'un utilisateur ; liste des écoles ; vérifier ou retirer la vérification (avec motif, inscrit au journal).

### Étape 2 — Tableau de bord du directeur
- Pour chaque classe des enseignants de l'école (et les siennes) : niveau, effectif (garçons, filles), pour chaque composition la moyenne de la classe, le nombre d'admis et le taux de réussite ; résultats ASER (début, mi-parcours, fin) par niveau.
- Totaux de l'école par niveau (CP1 à CM2).
- Les chiffres sont **calculés par le serveur** à partir des classes ; ils n'apparaissent que lorsque l'école est vérifiée.
- Fiche imprimable « Résultats de l'école ».

### Étape 3 — Bilan de fin d'année (modèle de l'IEPP)
- Dans la classe de l'enseignant : pour chaque élève, la décision de fin d'année : **admis**, **redoublant**, **abandon** ou **exclu**. Du CP1 au CM1, la moyenne annuelle propose admis ou redoublant. Pas de date : le modèle ne la demande pas.
- Pour le directeur : le « Bilan de fin d'année » par cours (CP1 à CM2) et par sexe : effectifs, abandons, présents, admis, redoublants, exclus, avec les pourcentages, sur le modèle papier de l'IEPP Divo 3 (photo reçue le 15/12/2026, décrite dans DECISIONS.md). **Fait le 15/12/2026.**

### Étape 4 — Formule école
- Prix par classe réglé dans l'admin (2 000 F au départ) ; le directeur choisit les enseignants couverts.
- Un seul paiement SasPay ; chaque enseignant couvert reçoit l'année scolaire (jusqu'au 31 août). Les enseignants déjà abonnés gardent leurs jours.
- Espace directeur seul : 5 000 F l'année (impression des fiches du directeur). Sans formule : il voit son tableau de bord mais n'imprime pas les fiches de l'école.
- Choix du 15/12/2026 : au moins 3 classes ; l'espace directeur est inclus dans la formule école ; les fiches de l'école s'impriment pendant l'essai ou avec l'espace directeur, plus avec le carnet ni l'année scolaire d'un enseignant. **Fait le 15/12/2026.**

### Étape 5 — Conseiller pédagogique
- Son secteur et son code ; les écoles le rejoignent ; tableau de bord par école (mêmes chiffres que le directeur, jamais de noms d'élèves).
- Bulletins de visite de classe et d'inspection pédagogique, sur les modèles officiels reçus (`MODELES_CONSEILLER.md`).
- Gratuit.
- Partie 1 (secteur, code, rattachement, tableau de bord par école, synthèse du secteur) : **faite le 15/12/2026**. Partie 2 (bulletins d'inspection noté sur 100 et de visite de classe) : **faite le 15/12/2026** ; bulletin « développement de compétences » (recto-verso) ajouté ensuite le même jour.

## 5. Règles métier
- Les droits (profil, école, vérification, ce qu'on voit) sont décidés par le serveur.
- Le directeur et le conseiller ne voient que des **nombres** ; jamais de nom d'élève, de note individuelle, de plan de session ou de fiche de réflexion.
- Quitter une école, retirer un enseignant ou fermer l'école coupe l'accès tout de suite.
- La suppression d'un compte supprime son école (si directeur) et ses adhésions.
- L'export « Mes données » contient le profil, l'école et les adhésions.

## 6. À fournir par le propriétaire
- ~~Photo du modèle « Bilan de fin d'année » de l'IEPP~~ : reçue le 15/12/2026.
- ~~Photos des fiches du conseiller pédagogique~~ : reçues le 15/12/2026. Verso du bulletin « développement de compétences » reçu aussi.
- Prix exacts de la formule école avant l'étape 4.

## 7. Validation
Chaque étape est testée (tests automatiques) puis mise en ligne quand elle est utile seule ; les étapes 1 et 2 seront mises en ligne ensemble.
