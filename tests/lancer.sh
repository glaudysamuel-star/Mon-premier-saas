#!/usr/bin/env bash
# Lance la suite de tests de Fichéo en local.
#   bash tests/lancer.sh            → tous les tests
#   bash tests/lancer.sh 02 04      → seulement les fichiers qui commencent par 02 et 04
# Prérequis : Node 20+, Playwright avec Chromium, et un fichier .dev.vars (jamais dans Git) contenant :
#   DEV_LOGIN=1
#   MASTER_KEY=<43 caractères base64url>
#   SUPERADMIN_EMAIL=test@exemple.ci
#   SASPAY_TEST_BASE=http://127.0.0.1:8790/api/v1
# Tout se passe sur la base LOCALE (.wrangler/) et l'imitation de SasPay : aucun appel au vrai SasPay, aucun vrai paiement.
set -u
cd "$(dirname "$0")/.."

for v in DEV_LOGIN=1 MASTER_KEY= SUPERADMIN_EMAIL=test@exemple.ci SASPAY_TEST_BASE=http://127.0.0.1:8790; do
  grep -q "^$v" .dev.vars 2>/dev/null || { echo "Il manque « $v… » dans .dev.vars (voir l'en-tête de ce fichier)."; exit 2; }
done

demarres=()
if ! curl -s -o /dev/null http://127.0.0.1:8790/__journal; then
  setsid node tests/mock-saspay.js > tests/resultats-mock.log 2>&1 & demarres+=($!)
fi
if ! curl -s -o /dev/null http://127.0.0.1:8787/api/config; then
  setsid npx wrangler@4 dev --port 8787 --ip 127.0.0.1 --test-scheduled > tests/resultats-wrangler.log 2>&1 & demarres+=($!)
fi
for i in $(seq 60); do curl -s -o /dev/null http://127.0.0.1:8787/api/config && curl -s -o /dev/null http://127.0.0.1:8790/__journal && break; sleep 2; done

rm -rf tests/resultats && mkdir -p tests/resultats
fichiers=()
if [ $# -eq 0 ]; then fichiers=(tests/[0-9][0-9]-*.js); else for p in "$@"; do fichiers+=(tests/"$p"*.js); done; fi
code=0
for f in "${fichiers[@]}"; do
  echo; echo "=================== $f"
  node "$f" || code=1
done

# Chaque programme démarré a son propre groupe (setsid) : on arrête le groupe entier (npx, wrangler et workerd)
for pid in "${demarres[@]}"; do kill -- -"$pid" 2>/dev/null || kill "$pid" 2>/dev/null; done

echo; echo "=================== BILAN"
node -e '
const fs=require("fs");let ok=0,ko=0;
for (const f of fs.readdirSync("tests/resultats").sort()) { const r=JSON.parse(fs.readFileSync("tests/resultats/"+f));
  ok+=r.ok; ko+=r.ko; console.log(`${r.ko?"✘":"✔"} ${r.nom} : ${r.ok} réussi(s), ${r.ko} échec(s)`); r.echecs.forEach(e=>console.log("    - "+e)); }
console.log(`\nTOTAL : ${ok} réussi(s), ${ko} échec(s)`);'
exit $code
