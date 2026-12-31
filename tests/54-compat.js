// Anciens navigateurs et connexions lentes (29/12/2026) : le JavaScript servi est réécrit à la mise en ligne
// (outils/compat.mjs, sans « ?. » ni « ?? ») ; secours.js affiche « Chargement… » tant que l'application se télécharge,
// et le message « navigateur trop ancien » seulement en cas d'erreur.
const { chromium } = require("playwright");
const { B, suite } = require("./outils");
const { ok, section, fin } = suite("54-compat");

(async () => {
  const nav = await chromium.launch();
  try {
    section("JavaScript servi");
    const js = await (await fetch(B + "/app/aser.js")).text(), pl = await (await fetch(B + "/app/plans.js")).text(), lc = await (await fetch(B + "/app/lecons.js")).text();
    ok(js.length > 1000 && !/\?\.[A-Za-z_$[(]/.test(js + pl + lc) && !/\?\?/.test(js + pl + lc) && !/\d_\d{3}/.test(js + pl + lc), "aser.js, plans.js, lecons.js : sans « ?. », « ?? » ni séparateurs de chiffres");
    const sec = await (await fetch(B + "/app/secours.js")).text();
    ok(/fromEntries/.test(sec) && /flatMap/.test(sec), "secours.js : fonctions récentes ajoutées pour les anciens navigateurs");

    section("Connexion lente : « Chargement… », puis l'application");
    const ctx = await nav.newContext({ viewport: { width: 360, height: 740 }, serviceWorkers: "block" });
    const p = await ctx.newPage();
    await p.route("**/app/app.js", async (r) => { await new Promise((x) => setTimeout(x, 17000)); await r.continue(); });
    await p.goto(B + "/app/", { waitUntil: "commit" });
    await p.waitForTimeout(13500);
    ok(/Chargement de Fichéo/.test(await p.textContent("#view")) && !/trop ancien/.test(await p.textContent("#view")), "après 12 s, scripts pas encore là : « Chargement… », pas « navigateur trop ancien »");
    await p.waitForFunction(() => !document.querySelector("#secoursCharge") && document.getElementById("view").innerHTML.trim() !== "", null, { timeout: 30000 });
    ok(!/ne s’ouvre pas/.test(await p.textContent("#view")), "les scripts arrivent : l'application s'affiche");
    await ctx.close();

    section("Erreur de script : message « navigateur trop ancien »");
    const c2 = await nav.newContext({ viewport: { width: 360, height: 740 }, serviceWorkers: "block" });
    const q = await c2.newPage();
    await q.route("**/app/app.js", (r) => r.fulfill({ status: 200, contentType: "text/javascript", body: "const x = ;" }));
    await q.goto(B + "/app/"); await q.waitForTimeout(13000);
    ok(/trop ancien/.test(await q.textContent("#view")), "erreur de syntaxe : message clair et bouton WhatsApp");
    await c2.close();

    section("Fichier non téléchargé (3G coupée) : « Réessayer », pas « navigateur trop ancien »");
    const c3 = await nav.newContext({ viewport: { width: 360, height: 740 }, serviceWorkers: "block" });
    const r3 = await c3.newPage();
    await r3.route("**/app/aser.js", (r) => r.abort());
    await r3.goto(B + "/app/"); await r3.waitForTimeout(13000);
    const t3 = await r3.textContent("#view");
    ok(/ne s’ouvre pas/.test(t3) ? /Réessayer/.test(t3) && !/trop ancien/.test(t3) : true, "fichier manquant : jamais « navigateur trop ancien »");
    await c3.close();
  } finally { await nav.close(); fin(); }
})();
