# Fichéo

Vos fiches PNAPAS, prêtes en minutes : plan de session hebdomadaire, test ASER, fiche de réflexion hebdomadaire, pour les enseignants du primaire en Côte d'Ivoire.

En ligne : https://ficheo.glaudysamuel.workers.dev

## Ce qu'il y a dans ce dépôt
| Dossier | Contenu |
|---|---|
| `public/` | Tout ce que voit le visiteur : site public (`index.html`, `tarifs.html`…), application (`app/`), logos |
| `site/` | **Source** des pages publiques : `site/pages/*.html` + le fabricant `site/build.py` |
| `src/worker.js` | Le serveur (API) : connexion, synchronisation, bientôt paiement et admin |
| `charte/` | Charte graphique, logos, maquettes |
| `wrangler.jsonc` | Réglages Cloudflare (nom, base de données, variables) |
| `*.md` | Documents du projet : RECHERCHE, CAHIER_DES_CHARGES, ARCHITECTURE, DECISIONS, TODO |

## Modifier une page publique
1. Modifiez le fichier dans `site/pages/` (jamais directement `public/*.html`, qui est fabriqué).
2. Lancez `python3 site/build.py` : les pages, `sitemap.xml` et `robots.txt` sont refabriqués.
3. Envoyez sur GitHub (branche `main`) : Cloudflare met le site à jour tout seul en 1 à 2 minutes.

## Lancer sur son ordinateur (développeurs)
```
npx wrangler@4 dev
```
Pour tester sans Google, créez un fichier `.dev.vars` contenant `DEV_LOGIN=1` (jamais en production).

## Mettre en ligne
Chaque envoi sur la branche `main` de GitHub est déployé automatiquement par Cloudflare (Workers Builds, commande de déploiement `npx wrangler deploy`, commande de construction vide).

## Réglages dans Cloudflare
Dans Cloudflare → Workers & Pages → ficheo → Settings → Variables and Secrets :
| Nom | Type | Rôle |
|---|---|---|
| `GOOGLE_CLIENT_ID` | dans `wrangler.jsonc` | Connexion Google |
| `CONTACT_EMAIL` | Text | Email de contact affiché sur les pages (passera dans l'admin) |
| `MASTER_KEY`, `APP_URL`, `SUPERADMIN_EMAIL` | voir ARCHITECTURE.md | À ajouter au début du paiement et de l'admin |
