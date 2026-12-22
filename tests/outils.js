// Outils communs aux tests de Fichéo (base locale D1, sessions de test, résultats).
// Les tests tournent contre `wrangler dev` (port 8787) et l'imitation SasPay (port 8790) : voir tests/lancer.sh.
const { execFileSync } = require("child_process");
const path = require("path");
const fs = require("fs");

const RACINE = path.resolve(__dirname, "..");
const B = "http://127.0.0.1:8787";
const M = "http://127.0.0.1:8790";
const SECRET = "whsec_essai_local_123456"; // secret de webhook de TEST, uniquement pour l'imitation locale
const J = 86400_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Requête SQL sur la base LOCALE (jamais la base en ligne : option --local)
function sql(q) {
  const out = execFileSync("npx", ["wrangler@4", "d1", "execute", "ficheo-db", "--local", "--json", "--command", q],
    { cwd: RACINE, stdio: ["ignore", "pipe", "ignore"] }).toString();
  return JSON.parse(out)[0].results;
}

// Résultats : chaque contrôle est « réussi » ou « échec », avec son intitulé
function suite(nom) {
  const res = { nom, ok: 0, ko: 0, echecs: [] };
  const ok = (cond, message) => {
    if (cond) res.ok++; else { res.ko++; res.echecs.push(message); }
    console.log((cond ? "✔ " : "✘ ÉCHEC ") + message);
    return !!cond;
  };
  const section = (t) => console.log(`\n— ${t}`);
  const fin = () => {
    console.log(`\n${nom} : ${res.ok} réussi(s), ${res.ko} échec(s)`);
    fs.mkdirSync(path.join(__dirname, "resultats"), { recursive: true });
    fs.writeFileSync(path.join(__dirname, "resultats", nom + ".json"), JSON.stringify(res, null, 2));
    process.exitCode = res.ko ? 1 : 0;
  };
  return { ok, section, fin };
}

// Session de test : n=1 → test@exemple.ci (super-admin si SUPERADMIN_EMAIL=test@exemple.ci), n=2 à 8 → test2@exemple.ci… test8@exemple.ci
async function session(n = 1) {
  // Comme pour appel() : une connexion gardée ouverte peut avoir été fermée par le serveur pendant une pause, on réessaie une fois
  const essai = () => fetch(B + "/api/auth/dev" + (n > 1 ? "?n=" + n : ""), { method: "POST", headers: { origin: B } });
  const r = await essai().catch((e) => { if (e.cause && e.cause.code === "UND_ERR_SOCKET") return essai(); throw e; });
  if (r.status !== 200) throw new Error("Connexion de test impossible (DEV_LOGIN=1 dans .dev.vars ?) : " + r.status);
  return r.headers.get("set-cookie").split(";")[0];
}
async function appel(cookie, chemin, methode = "GET", corps, entetes = {}, essai = 0) {
  // Une connexion locale gardée ouverte peut être fermée par le serveur pendant une pause : on réessaie une fois
  const r = await fetch(B + chemin, { method: methode, headers: { ...(cookie ? { cookie } : {}), origin: B, "content-type": "application/json", ...entetes },
    body: corps === undefined ? undefined : typeof corps === "string" ? corps : JSON.stringify(corps) })
    .catch((e) => { if (essai === 0 && e.cause && e.cause.code === "UND_ERR_SOCKET") return null; throw e; });
  if (!r) return appel(cookie, chemin, methode, corps, entetes, 1);
  const texte = await r.text();
  let json = null; try { json = JSON.parse(texte); } catch {}
  return { s: r.status, j: json, t: texte, h: r.headers };
}

// Remet les deux comptes de test dans un état connu (sans toucher aux réglages de paiement)
function remiseAZero({ inscrits = true } = {}) {
  sql("DELETE FROM rate");
  const now = Date.now();
  for (const [id, nom, wa] of [["dev:1", "KOUAMÉ Awa", "+2250712345678"], ["dev:2", "YAO Koffi", "+2250500000002"]]) {
    sql(`UPDATE users SET role = CASE WHEN id = 'dev:1' THEN role ELSE 'user' END, suspendu = 0, abonne_jusqua = NULL,
      nom = ${inscrits ? `'${nom}'` : "NULL"}, whatsapp = ${inscrits ? `'${wa}'` : "NULL"}, cgu_at = ${inscrits ? now : "NULL"},
      essai_fin = ${inscrits ? now + 3 * J : "NULL"}, classes_max = 20, nom_fiches = NULL, drena = ${inscrits ? "'Divo'" : "NULL"}, iepp = ${inscrits ? "'Divo 3'" : "NULL"}, secteur = ${inscrits ? "'Boudoukou'" : "NULL"}, pays = NULL WHERE id = '${id}'`);
  }
}

// Navigateur : contexte téléphone (360 × 740) ou ordinateur (1280 × 900), erreurs JavaScript relevées
const APPAREILS = { telephone: { viewport: { width: 360, height: 740 } }, ordinateur: { viewport: { width: 1280, height: 900 } } };
async function page(navigateur, appareil = "telephone", cookie) {
  const ctx = await navigateur.newContext({ ...APPAREILS[appareil], serviceWorkers: "block", acceptDownloads: true });
  if (cookie) await ctx.addCookies([{ name: cookie.split("=")[0], value: cookie.split("=")[1], url: B }]);
  const p = await ctx.newPage();
  p.erreurs = [];
  // « gis is not defined » : le script Google n'est pas chargé en local (pas d'accès à accounts.google.com), sans effet sur les tests
  p.on("pageerror", (e) => { if (!/gis is not defined|google is not defined/.test(e.message)) p.erreurs.push(e.message); });
  return p;
}
// Texte de la page telle qu'elle sort de l'imprimante (PDF A4, marges comprises), via pdftotext
async function texteImprime(p) {
  const os = require("os"), f = path.join(os.tmpdir(), `ficheo-impr-${process.pid}-${Date.now()}.pdf`);
  await p.emulateMedia({ media: "print" });
  await p.pdf({ path: f, format: "A4", printBackground: true, preferCSSPageSize: true });
  await p.emulateMedia({ media: "screen" });
  const texte = execFileSync("pdftotext", [f, "-"]).toString().replace(/\s+/g, " ");
  fs.unlinkSync(f);
  return texte;
}

// Polices réellement intégrées au PDF imprimé et nombre de pages (pour vérifier la police des fiches)
async function policesImprimees(p) {
  const os = require("os"), f = path.join(os.tmpdir(), `ficheo-pol-${process.pid}-${Date.now()}.pdf`);
  await p.evaluate(() => document.fonts.ready);
  await p.emulateMedia({ media: "print" });
  await p.pdf({ path: f, format: "A4", printBackground: true, preferCSSPageSize: true });
  await p.emulateMedia({ media: "screen" });
  const polices = [...new Set(execFileSync("pdffonts", [f]).toString().split("\n").slice(2)
    .map((l) => (l.split(/\s+/)[0] || "").replace(/^[A-Z]{6}\+/, "")).filter(Boolean))];
  const pages = Number((execFileSync("pdfinfo", [f]).toString().match(/Pages:\s+(\d+)/) || [])[1]);
  fs.unlinkSync(f);
  return { polices, pages };
}
const largeur = (p) => p.evaluate(() => document.documentElement.scrollWidth);

// Comptes de test qui ont volontairement plusieurs classes la même année : limite levée (dev:7 garde la limite normale, voir 17-classes)
function sansLimite(ids = ["dev:1", "dev:2", "dev:3", "dev:4", "dev:5", "dev:6", "dev:8"]) {
  sql(`UPDATE users SET classes_max = 20 WHERE id IN (${ids.map((i) => `'${i}'`).join(", ")})`);
}
module.exports = { RACINE, B, M, SECRET, J, sleep, sql, suite, session, appel, remiseAZero, sansLimite, page, largeur, texteImprime, policesImprimees, APPAREILS };
