# Guide de mise en ligne — Fichéo

État au 14/12/2026 : Fichéo est **déjà en ligne** sur https://ficheo.glaudysamuel.workers.dev, avec HTTPS, la base de données de production et le paiement SasPay en mode réel. Ce guide explique comment tout tient debout, ce qu'il reste à faire avant le lancement officiel, et comment passer plus tard à un vrai nom de domaine.

Sources lues le 14/12/2026 : documentation officielle Cloudflare (Workers : domaines personnalisés, limites, tarifs ; D1 : Time Travel, export, tarifs ; Registrar).

---

## 1. Hébergement (déjà fait)
- **Où** : Cloudflare Workers, compte Cloudflare du propriétaire, application `ficheo`.
- **Comment le site se met à jour** : chaque envoi sur la branche `main` de GitHub est publié automatiquement en 1 à 2 minutes (Workers Builds). Rien à faire à la main.
- **Réglages** : Cloudflare → Workers & Pages → `ficheo` → Settings → Variables and Secrets (liste dans le README).
  - `MASTER_KEY` (Secret), `SUPERADMIN_EMAIL`, `APP_URL` : déjà en place.
  - `DEV_LOGIN` ne doit **jamais** exister en production. Vérifié le 14/12/2026 : la connexion de test est fermée en ligne.

### Limites de l'offre gratuite
| Limite | Offre gratuite | Ce que ça veut dire pour Fichéo |
|---|---|---|
| Requêtes | 100 000 par jour | Largement assez au lancement (environ 1 000 à 2 000 enseignants actifs par jour). Au-delà, Cloudflare affiche l'erreur 1027 jusqu'à minuit (heure d'Abidjan). |
| Temps de calcul | 10 ms par requête | Suffit pour l'usage normal. Les gros exports de l'admin (sauvegarde, CSV) pourront dépasser cette limite quand la base grossira. |
| Base D1 | 5 millions de lignes lues et 100 000 écrites par jour, 5 Go | Largement assez au début. |
| Historique de la base | 7 jours | 30 jours avec l'offre payante. |

**Recommandation** : passer à l'offre **Workers Paid (5 $ par mois)** dès les premiers revenus réguliers. Cela donne 30 jours d'historique de la base, aucune limite de requêtes par jour et plus de temps de calcul. Pour cela : Cloudflare → Workers & Pages → Plans.

---

## 2. Base de données de production (déjà fait)
- Base **D1** `ficheo-db`, reliée à l'application dans `wrangler.jsonc`.
- Les tables se créent et se mettent à jour toutes seules au démarrage (`ensureSchema` dans `src/worker.js`) : il n'y a aucune commande à lancer.
- Les données des classes sont aussi gardées sur le téléphone de chaque enseignant, ce qui fait une copie de plus.

## 3. Sauvegardes
Deux protections, à garder toutes les deux :
1. **Automatique : Time Travel (Cloudflare)**. Toujours actif et gratuit. Il permet de remettre la base dans l'état d'une minute précise des **7 derniers jours** (30 jours avec l'offre payante).
2. **Mensuelle : le bouton de l'admin**. `/admin/` → Réglages → **Télécharger la sauvegarde** (réservé au super-admin).
   - Le fichier `ficheo-sauvegarde-AAAA-MM-JJ.sql` contient toute la base : comptes, classes, paiements, journaux.
   - Il ne contient ni les sessions, ni les clés SasPay.
   - Gardez-le dans un endroit privé (Google Drive personnel, clé USB). **Jamais sur WhatsApp ni par email** : il contient des données personnelles.
   - Testé : ce fichier, rechargé dans une base vide, redonne exactement les mêmes données.

### Restaurer (en cas de grosse erreur)
Restaurer **remplace** la base actuelle. Ne le faites pas seul : écrivez au développeur ou à l'assistant, en donnant l'heure approximative du problème. Pour mémoire, les commandes officielles, lancées depuis un ordinateur :
- **Revenir à un moment précis** (moins de 7 jours). L'heure s'écrit en secondes Unix : 1797753600 correspond au 20/12/2026 à 8 h, heure d'Abidjan.
  `npx wrangler d1 time-travel restore ficheo-db --timestamp=1797753600`
- **Recharger une sauvegarde mensuelle** :
  `npx wrangler d1 execute ficheo-db --remote --file=ficheo-sauvegarde-AAAA-MM-JJ.sql`
- **Faire une sauvegarde depuis l'ordinateur**, si le bouton de l'admin échoue parce que la base est devenue trop grosse :
  `npx wrangler d1 export ficheo-db --remote --output=ficheo.sql`

---

## 4. HTTPS
- Le HTTPS est **déjà actif** sur l'adresse `workers.dev`, et l'application oblige les navigateurs à toujours utiliser HTTPS (en-tête `Strict-Transport-Security`).
- Avec un nom de domaine personnalisé, Cloudflare crée **automatiquement** le certificat HTTPS : il n'y a rien à acheter ni à renouveler.

## 5. Nom de domaine (plus tard, par exemple `ficheo.com`)
Le plus simple est d'acheter le domaine **chez Cloudflare** (Cloudflare Registrar, au prix coûtant) : il est alors directement relié au bon compte.

**Vos étapes :**
1. Cloudflare → **Domain Registration → Register domains**, cherchez le nom, puis **Purchase**.
   - Choisissez 1 an et gardez le renouvellement automatique.
   - Indiquez des coordonnées exactes : sinon le domaine peut être suspendu.
   - Les noms avec accents (`fichéo`) ne sont pas acceptés : prenez `ficheo`.
2. Cloudflare → Workers & Pages → `ficheo` → **Settings → Domains & Routes → Add → Custom Domain**, puis tapez `ficheo.com`. Cloudflare crée l'adresse et le certificat HTTPS.
3. Écrivez-moi (ou au développeur) : « le domaine est actif ». La partie technique se fait alors en une fois (étape suivante).

> Si vous achetez le domaine ailleurs (un fournisseur ivoirien pour un `.ci`, par exemple), il faut ajouter le domaine dans Cloudflare puis remplacer ses « serveurs de noms » chez le vendeur par ceux que Cloudflare indique. Le changement peut prendre jusqu'à 24 heures.

**Partie technique, le jour du changement** (pour ne rien casser) :
- **Cloudflare** : `APP_URL` = `https://ficheo.com`. Les adresses de retour après paiement en dépendent.
- **Google Cloud Console** → identifiant OAuth de Fichéo → « Origines JavaScript autorisées » : ajouter `https://ficheo.com`, sans retirer l'ancienne adresse. Sinon, la connexion Google ne marche pas sur la nouvelle adresse.
- **SasPay** (réel et test) : faire pointer les webhooks vers `https://ficheo.com/api/saspay/webhook/live` (et `/sandbox`).
  - Si SasPay ne permet pas de modifier l'adresse : dans Fichéo, enregistrer d'abord un nouveau secret, puis créer le nouveau webhook, puis supprimer l'ancien (même ordre qu'au premier réglage).
- **Pages publiques** : changer `SITE_URL` dans `site/build.py`, puis refabriquer. Cela met à jour les liens canoniques, le `sitemap.xml` et les aperçus de partage.
- **L'ancienne adresse `workers.dev` reste ouverte** pour les enseignants qui ont déjà installé l'application : leurs fiches non encore envoyées au serveur sont gardées par leur navigateur à cette adresse. On renverra seulement les pages publiques vers le nouveau domaine.
- **Emails sur le domaine** : par exemple `contact@ficheo.com` redirigé vers votre Gmail (service de redirection d'emails de Cloudflare). Sa documentation sera relue au moment de le mettre en place. Ensuite, mettre cette adresse dans `/admin/` → Réglages.

---

## 6. Liste de contrôle avant le lancement officiel
Cochez chaque ligne. ✅ = déjà vérifié.

**Paiement**
- [x] ✅ Mode **réel** actif, avec la clé `sk_live_` et le webhook réel enregistrés dans `/admin/` → SasPay. « Tester la connexion » est OK.
- [x] ✅ Frais SasPay « Déduits » : l'enseignant paie exactement 1 000 F ou 10 000 F. Vérifié par le paiement réel du 14/12/2026.
- [x] ✅ Un premier paiement réel (Wave) a été validé, et l'accès a été donné.
- [ ] Un paiement réel par **Orange Money** ou **MTN**, puis contrôle : commande « payée » dans `/admin/` → Paiements.
- [ ] Vérifier que les prix affichés dans `/admin/` → Offres sont ceux des pages publiques : 1 000 F par mois, 10 000 F par an.

**Pages légales**
- [ ] Compléter les passages surlignés : nom ou raison sociale, adresse, RCCM s'il existe. Ils sont dans les mentions légales, les CGV et la politique de confidentialité.
- [ ] Faire relire CGU, CGV et confidentialité par un juriste.
- [ ] Déclaration auprès de l'**ARTCI** : données personnelles des enseignants, et noms d'élèves.

**Comptes et sécurité**
- [x] ✅ **Validation en 2 étapes** sur le compte Google super-admin et sur le compte Google « Ficheo », avec codes de secours sur papier (14/12/2026).
- [ ] Validation en 2 étapes aussi sur **Cloudflare**, **GitHub** et **SasPay**.
- [ ] Ne jamais partager l'accès super-admin. Pour une aide, donner un rôle « admin » simple, qui ne peut modifier ni les prix, ni les réglages, ni SasPay.
- [x] ✅ Connexion de test fermée en production, admin inaccessible sans droits, aucune clé visible dans le navigateur (vérifié en ligne le 14/12/2026).
- [ ] Garder une copie de `MASTER_KEY` en lieu sûr, par exemple un gestionnaire de mots de passe. Si elle est perdue, il faudra ressaisir les clés SasPay dans l'admin.

**Mesure d'audience et publicité (pixels)**
- [x] ✅ Aucun pixel (Meta, TikTok, Google) n'est installé aujourd'hui. Il n'y a donc pas de bandeau cookies à afficher.
- [ ] Avant toute campagne publicitaire : ajouter le pixel **avec un bandeau d'accord**, comme promis sur la page Cookies. C'est une étape de développement à demander.

**Contact et support**
- [ ] Email de contact : de préférence une adresse dédiée, plutôt que votre Gmail personnel qui est visible publiquement. Elle se règle dans `/admin/` → Réglages.
- [x] ✅ Numéro WhatsApp du support : `/admin/` → Réglages. S'il change, prévenir pour mettre aussi à jour les pages publiques.

**Avant d'annoncer**
- [ ] Faire les 6 vérifications à la main de `TESTS.md`, sur votre téléphone.
- [x] ✅ Première sauvegarde téléchargée et rangée dans Google Drive (14/12/2026). Ensuite : une fois par mois.
- [ ] Penser à l'offre Workers Paid (5 $ par mois) dès les premiers revenus.
