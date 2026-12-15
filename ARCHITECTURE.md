# ARCHITECTURE — Fichéo (Phase 3)

Version 1 du 13/12/2026, en attente de validation.

## 1. La stack choisie (et pourquoi, en 5 lignes)

**Cloudflare Workers + base D1 + JavaScript simple, sans framework.**
1. C'est déjà en place, gratuit, et c'est l'hébergeur que vous avez choisi.
2. Le site est servi depuis des serveurs proches de l'Afrique de l'Ouest : rapide en 3G.
3. Sans framework, les pages sont très légères (aucune bibliothèque lourde à télécharger sur un petit Android).
4. Une seule plateforme pour le site, l'API, la base, les tâches planifiées et les secrets : un seul compte à gérer pour vous.
5. Bien documenté, avec une offre gratuite suffisante pour démarrer (chiffres plus bas).

## 2. Le schéma

```
 Téléphone du maître (Android, Chrome)
 ├─ Site public (/)            pages HTML statiques, légères
 ├─ Application (/app/)        JS simple, données gardées sur le téléphone (hors ligne)
 │    └─ service worker        garde l'application pour l'ouvrir sans réseau
 └─ Admin (/admin/)            réservé aux administrateurs
          │
          ▼  HTTPS (cookie de session sécurisé)
 ┌──────────────────── Cloudflare Worker « ficheo » ────────────────────┐
 │  /api/auth/*        connexion Google, fin d'inscription (WhatsApp)    │
 │  /api/me            compte + droits d'impression + heure du serveur   │
 │  /api/classes/*     synchronisation des classes (existe)              │
 │  /api/abonnement/*  offres, création de commande, statut              │
 │  /api/webhooks/saspay   notifications SasPay (signature vérifiée)     │
 │  /api/me/parrainage lien d'invitation (table parrainages)             │
 │  /api/ecole/*       profils et écoles (tables ecoles, membres)        │
 │  /api/admin/*       admin (rôle vérifié à chaque appel)               │
 │  scheduled()        tâches planifiées (cron)                          │
 │                                                                       │
 │  paiement/          un module par fournisseur, une interface commune  │
 │    saspay.js        creerSession · statut · verifier · webhook · test │
 └───────┬──────────────────────────────┬────────────────────────────────┘
         ▼                              ▼
   Base D1 « ficheo-db »          SasPay (API sandbox ou live)
   (tables du cahier des charges)   Wave · Orange · MTN · Moov · carte
```

### Les pièces
| Rôle | Solution | Détail |
|---|---|---|
| Front (site + application) | Fichiers statiques dans `public/` | HTML, CSS et JS sans framework, déjà en place |
| Back (API) | Worker `src/worker.js`, découpé en modules (`auth`, `classes`, `abonnement`, `admin`, `paiement/saspay`, `reglages`, `crypto`) | Toutes les vérifications se font ici |
| Base de données | Cloudflare D1 (SQLite) | Tables créées automatiquement au démarrage |
| Stockage de fichiers | **Aucun** | Les fiches sont mises en page sur le téléphone ; les reçus sont des pages imprimables générées à la demande ; la facture vient de SasPay |
| Emails | **V2** (Resend ou Brevo, dès qu'il y a un nom de domaine) | Prévu dans l'onglet Réglages, grisé en attendant |
| Tâches planifiées | Cron Triggers Cloudflare | Toutes les 10 min : revérifier les commandes en attente. Chaque jour : passer en « expirée » les commandes de plus de 24 h, effacer les sessions périmées |
| Webhooks | `POST /api/webhooks/saspay` | Signature HMAC vérifiée sur le corps brut, horodatage de moins de 300 s, comparaison en temps constant, réponse 200 rapide, traitement idempotent, journalisé |
| Sauvegardes | D1 « Time Travel » : retour en arrière possible jusqu'à **7 jours** (offre gratuite) | En plus : un bouton admin « Exporter la base » (fichier à garder chez vous, 1 fois par mois). Les données des classes sont aussi sur les téléphones |

### Le paiement, en bref
Flux imposé par le Prompt 3 :
1. Le serveur crée une **commande** en attente.
2. Il appelle `POST /checkout-sessions/` avec le montant en chaîne décimale (`"1000.00"`), `return_url` et `metadata` (`order_id`, `user_id`).
3. Il redirige le client vers la page de paiement de SasPay.
4. Au retour, à la réception du webhook, et toutes les 10 minutes : le serveur vérifie avec `GET /checkout-sessions/{id}/status/`, puis `GET /payments/{transaction_id}/verify/`.
5. Il débloque seulement si `SUCCESS`, une seule fois.

Mode test ou réel : c'est **l'URL de base** qui décide (sandbox ou api), et l'interrupteur de l'admin change l'URL et la clé ensemble.

> ✅ Documentation officielle SasPay lue en entier le 13/12/2026 (llms-full.txt, openapi.json, skill, agents-md). Les règles sont dans `AGENTS.md`. Différence avec le Prompt 3 : le webhook ne contient pas `metadata`, la commande est donc retrouvée par l'identifiant de transaction (voir DECISIONS.md, phase 5.6).

### L'impression bloquée (protection)
- Le serveur donne `essai_fin`, `abonne_jusqua` et l'heure du serveur.
- L'application affiche soit « Imprimer », soit « Débloquer l'impression ».
- Si l'impression n'est pas permise :
  - l'aperçu porte un filigrane ;
  - le style d'impression remplace la fiche par « Abonnez-vous pour imprimer cette fiche ».

Limite honnête : quelqu'un de très habile pourrait contourner ce blocage dans son navigateur. C'est le choix 5A (gratuit, rapide, compatible hors ligne).

## 3. Les réglages : presque tout dans l'admin

**Les seuls réglages hors de l'admin** (dans Cloudflare) :
| Nom | Type | Rôle |
|---|---|---|
| `DB` | lien vers la base D1 | Adresse de la base (déjà fait) |
| `MASTER_KEY` | **Secret** | Clé principale qui chiffre les clés SasPay et autres secrets enregistrés dans l'admin |
| `APP_URL` | Variable | `https://ficheo.glaudysamuel.workers.dev` (servira aux URL de retour et de webhook) |
| `SUPERADMIN_EMAIL` | Variable | Votre adresse Gmail : le compte qui devient super-admin à sa première connexion |

**Tout le reste se règle dans l'admin, onglet Réglages**, sans toucher au code :
- clés SasPay sandbox et live, secrets webhook, mode, frais ;
- identifiant Google ;
- prix et offres ;
- textes légaux ;
- SEO ;
- WhatsApp de contact.

L'identifiant Google, aujourd'hui écrit dans `wrangler.jsonc`, passera dans l'admin. On garde l'actuel comme valeur de départ.

**Les secrets** sont chiffrés en AES-GCM avec `MASTER_KEY` avant d'aller dans la base. Ils ne sont jamais renvoyés au navigateur (affichage `sk_test_••••AbCd`) et ne sont jamais écrits dans les journaux.

## 4. Limites de l'offre gratuite Cloudflare (et ce que ça veut dire pour vous)

| Limite (offre gratuite) | Valeur | Pour Fichéo |
|---|---|---|
| Requêtes vers le Worker | 100 000 par jour | Largement assez pour plusieurs milliers de maîtres actifs par jour. Les pages statiques ne comptent pas |
| Temps de calcul | 10 ms par requête | Suffisant : l'attente réseau (SasPay, Google, base) ne compte pas. À surveiller pour l'export de la base |
| Tâches planifiées | 5 par compte | On en utilise 2 |
| Retour en arrière de la base | 7 jours | D'où l'export mensuel conseillé |

Quand Fichéo grandira, l'offre « Workers Paid » coûte environ 5 $ par mois et lève ces limites. Rien à réécrire.

## 5. Les comptes : ce que vous avez et ce qu'il faudra faire

| Compte | Statut | À faire de votre côté | Quand |
|---|---|---|---|
| Cloudflare | ✅ existe | Ajouter `MASTER_KEY`, `APP_URL` et `SUPERADMIN_EMAIL` (étapes ci-dessous) | Début de la Phase 5 |
| Google Cloud (connexion Google) | ✅ existe | Rien pour l'instant | — |
| GitHub | ✅ existe | Rien | — |
| SasPay | ✅ compte marchand vérifié | Récupérer la **clé API sandbox** (`sk_test_…`) et le **secret webhook sandbox**, puis les coller **dans l'admin Fichéo** (jamais dans le chat). Je vous donnerai les clics exacts après avoir lu la doc SasPay | Phase 5.6 |
| Claude (application) | ⚠️ | Mettre à jour l'application Claude, ou ouvrir cette session sur claude.ai depuis un ordinateur, pour que j'autorise docs.saspay.me et sandbox-api.saspay.me | Avant la Phase 5.6 |
| Nom de domaine (ficheo.com) | V2 | — | Avant les emails |
| Resend ou Brevo (emails) | V2 | — | Avec le domaine |
| Meta Business, TikTok, GA4, Search Console | V2 | — | Avant les publicités |

### Étapes Cloudflare (à faire au début de la Phase 5, je vous le rappellerai)

Pour `MASTER_KEY`, je créerai dans l'admin une page « Première installation ». Elle **fabrique une clé au hasard directement sur votre téléphone**, avec un bouton « Copier ». La clé ne passe ni par le chat ni par GitHub.
1. Ouvrez https://dash.cloudflare.com et connectez-vous.
2. Menu de gauche : **Compute (Workers)** → **Workers & Pages** → cliquez sur **ficheo**.
3. Onglet **Settings** → section **Variables and Secrets** → **+ Add**.
4. Type **Secret**, nom `MASTER_KEY`, valeur : collez la clé copiée → **Deploy**.
5. Refaites **+ Add** avec le type **Text** : `APP_URL` = `https://ficheo.glaudysamuel.workers.dev` → **Deploy**.
6. Refaites **+ Add** avec le type **Text** : `SUPERADMIN_EMAIL` = votre adresse Gmail → **Deploy**.

Important : gardez une copie de `MASTER_KEY` dans un endroit sûr (gestionnaire de mots de passe). Si elle est perdue, il faudra ressaisir les clés SasPay dans l'admin, mais aucune donnée de maître n'est perdue.

## 6. Sécurité, en résumé
- HTTPS partout, cookie de session `HttpOnly`, `Secure` et `SameSite=Lax`, vérification de l'origine sur toute écriture.
- En-têtes de sécurité : CSP, X-Frame-Options, Referrer-Policy, etc.
- Toutes les entrées sont validées côté serveur. Les requêtes à la base sont paramétrées (pas d'injection).
- Chaque ressource est vérifiée : un maître ne lit jamais la classe ou la commande d'un autre ; chaque route admin vérifie le rôle.
- Limitation des tentatives sur la connexion, la création de commande et le webhook.
- Le compte admin est protégé par la sécurité de votre compte Google. **Activez la validation en deux étapes de Google** (je vous donnerai les clics).

## Sources (limites Cloudflare)
- [Limites des Workers](https://developers.cloudflare.com/workers/platform/limits)
- [Limites D1](https://developers.cloudflare.com/d1/platform/limits)
- [D1 Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/)
