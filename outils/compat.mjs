// Fichéo — construction avant chaque mise en ligne (et avant « wrangler dev ») : copie public/ dans .compat/public/
// et réécrit le JavaScript de l'application et de l'admin dans une forme que les anciens navigateurs comprennent
// (Chrome 61 et plus : sans « ?. », « ?? », séparateurs de chiffres, « catch » sans variable…). Le code écrit dans
// public/ ne change pas. Les fonctions récentes (Object.fromEntries, flatMap, at) sont ajoutées par public/app/secours.js.
// Demande du propriétaire (29/12/2026) : des enseignants avaient une page blanche (« Unexpected token '.' »).
import { cpSync, rmSync, readdirSync, readFileSync, writeFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { transformSync } from "esbuild";

const SOURCE = "public", CIBLE = ".compat/public", DOSSIERS = ["app", "admin"], SANS = ["secours.js"];
rmSync(".compat", { recursive: true, force: true });
cpSync(SOURCE, CIBLE, { recursive: true });
let n = 0;
const parcourir = (dir) => {
  for (const nom of readdirSync(dir)) {
    const p = join(dir, nom);
    if (statSync(p).isDirectory()) { parcourir(p); continue; }
    if (!nom.endsWith(".js") || SANS.includes(nom)) continue;
    const { code } = transformSync(readFileSync(p, "utf8"), { loader: "js", target: "chrome61", charset: "utf8", legalComments: "inline" });
    writeFileSync(p, code); n++;
  }
};
for (const d of DOSSIERS) parcourir(join(CIBLE, d));
console.log(`compat : ${n} fichiers JavaScript réécrits pour les anciens navigateurs (${CIBLE})`);
