# Fichéo — règles pour les assistants de code

Fichéo aide les enseignants du primaire de Côte d'Ivoire à préparer leurs fiches PNAPAS (ASER, plan de session, fiche de réflexion).
Lire d'abord `README.md`, `ARCHITECTURE.md` et `DECISIONS.md`.

## Règles du projet

- Public visé : enseignants sur téléphone Android, souvent en 3G lente, peu habitués au numérique. Mobile d'abord, pages légères, textes simples en français.
- Jamais de message technique montré à un enseignant : un message clair et une action possible (réessayer, écrire sur WhatsApp).
- Sécurité par défaut : aucun secret dans le code, le navigateur, les journaux ou Git ; toutes les entrées validées côté serveur ; limites de tentatives sur les routes sensibles.
- Les droits (essai, abonnement, rôle admin) sont décidés par le serveur (`src/worker.js`), jamais par le navigateur.
- Les secrets enregistrés dans l'admin sont chiffrés (AES-GCM) avec `MASTER_KEY` et ne sont jamais renvoyés au navigateur (seulement masqués).
- Tenir à jour `README.md`, `DECISIONS.md` et `TODO.md` à chaque étape.
- Ne rien inventer : lire la documentation officielle d'un service avant de l'utiliser. Si elle est inaccessible, le dire.

## Intégration de l'API SasPay

Règles officielles (source : https://docs.saspay.me/ai/agents-md) :

- Utilisez la documentation officielle : /llms.txt de la documentation SasPay.
- Utilisez la spécification OpenAPI : /api-reference/openapi.json.
- Utilisez l'URL de base `https://api.saspay.me/api/v1`.
- Effectuez toutes les requêtes SasPay depuis le backend.
- Stockez la clé API dans un gestionnaire de secrets ou une variable d'environnement.
- Ne placez jamais la clé API dans le frontend, les logs ou le dépôt Git.
- Envoyez la clé avec `Authorization: Bearer sk_test_...` en développement, `sk_live_...` en production.
- Montants : chaînes décimales (`"2500.00"`), jamais de flottants.
- Envoyez un `Idempotency-Key` sur `POST /payments/softpay/`, `POST /payouts/initialize/`, `POST /wallet-transfers/` et `POST /payments/{payment_id}/retry/`.
- Ne livrez un produit ou n'activez un accès que lorsque `GET /payments/{payment_id}/verify/` renvoie `SUCCESS`.
- Si `checkout_url` est non vide après un softpay, redirigez le client vers cette URL.
- Vérifiez la signature des webhooks (`X-Webhook-Signature`, `X-Webhook-Timestamp`) sur le corps brut, et rejetez un horodatage de plus de 300 secondes.
- Pour un retrait, whitelistez l'IP du serveur ; sinon l'appel renvoie `403 ip_not_whitelisted`.
- Gérez les réponses `401`, `403`, `404`, `409`, `422` et `429` selon l'endpoint ; en cas de `429`, espacez les appels.
- N'inventez aucun endpoint, champ, statut ou événement absent de la spécification OpenAPI.

Précisions propres à Fichéo (vérifiées dans la documentation SasPay le 13/12/2026) :

- **Le mode test ou réel dépend de l'URL de base**, pas du préfixe de la clé : sandbox = `https://sandbox-api.saspay.me/api/v1` (clé `sk_test_`), réel = `https://api.saspay.me/api/v1` (clé `sk_live_`). L'interrupteur de l'admin change toujours les deux ensemble (`src/saspay.js`, `BASES`).
- Flux utilisé : checkout hébergé (`POST /checkout-sessions/`, sans `Idempotency-Key` car non pris en charge : on réutilise la commande en attente au lieu d'en recréer une), puis `GET /checkout-sessions/{id}/status/` et `GET /payments/{transaction_id}/verify/`. Accès accordé seulement sur `SUCCESS`, une seule fois (contrainte `UNIQUE` sur `droits.commande_id`).
- Le webhook ne contient pas `metadata` : la commande se retrouve par l'identifiant de transaction (`data.id`), sinon par la description de la transaction (`GET /transactions/{id}/`, qui contient « (commande cmd_…) »), sinon en interrogeant les sessions en attente. Une tentative échouée laisse la session `PENDING` : l'enseignant peut réessayer sur la même page. Le webhook ne fait que déclencher une vérification : il n'accorde jamais l'accès à lui seul.
- `return_url` n'est suivie qu'après un paiement réussi : l'app vérifie la commande au retour de l'enseignant et toutes les 10 minutes (tâche planifiée).
- Le guide complet est dans `.claude/skills/saspay-integration/SKILL.md`.
