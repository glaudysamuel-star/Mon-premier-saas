// Polices de la marque (Plus Jakarta Sans, Source Sans 3, DM Mono) servies par Fichéo lui-même :
// affichées même si Google Fonts est injoignable, et encore là sans connexion une fois l'application ouverte.
// Avant, un téléphone qui n'obtenait pas les polices de Google affichait sa propre police (par exemple manuscrite).
const { chromium } = require("playwright");
const { B, suite, session } = require("./outils");
const { ok, section, fin } = suite("15-polices");

const POLICES = ['700 20px "Plus Jakarta Sans"', '400 16px "Source Sans 3"', '600 16px "Source Sans 3"', '500 16px "DM Mono"'];
const chargees = (p) => p.evaluate(async (liste) => { await document.fonts.ready;
  await Promise.all(liste.map((f) => document.fonts.load(f, "Fichéo É’"))); return liste.map((f) => document.fonts.check(f, "Fichéo É’")); }, POLICES);

(async () => {
  const nav = await chromium.launch();
  try {
    const cookie = await session(1);
    const ctx = await nav.newContext({ viewport: { width: 360, height: 740 } });
    await ctx.addCookies([{ name: cookie.split("=")[0], value: cookie.split("=")[1], url: B }]);
    // Google Fonts bloqué : rien ne doit en dépendre
    const appelsGoogle = [];
    await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => { appelsGoogle.push(r.request().url()); r.abort(); });
    const p = await ctx.newPage();

    section("Site public et application, Google Fonts bloqué");
    for (const [nom, chemin] of [["accueil du site", "/"], ["tarifs", "/tarifs"], ["application", "/app/"], ["admin", "/admin/"]]) {
      await p.goto(B + chemin); await p.waitForLoadState("networkidle");
      const r = await chargees(p);
      ok(r.every(Boolean), `${nom} : les 3 polices de la marque sont chargées (${r.map((x) => (x ? "oui" : "non")).join(", ")})`);
    }
    ok(appelsGoogle.length === 0, "aucun appel à Google Fonts");
    const police = await p.evaluate(() => getComputedStyle(document.body).fontFamily);
    ok(/^"?Source Sans 3"?/.test(police), "le texte demande d'abord Source Sans 3 : " + police);
    const r = await p.request.get(B + "/polices/LICENCE.txt");
    ok(r.status() === 200 && /SIL OPEN FONT LICENSE/i.test(await r.text()), "licence des polices publiée avec elles");
    const css = await p.request.get(B + "/polices/marque.css");
    ok(css.status() === 200 && !/googleapis|gstatic/.test(await css.text()), "feuille des polices servie par Fichéo");

    section("Sans connexion, application déjà ouverte une fois");
    await p.goto(B + "/app/"); await p.waitForLoadState("networkidle");
    await p.evaluate(async () => { const reg = await navigator.serviceWorker.ready; return !!reg.active; });
    await p.waitForTimeout(1500); // le service worker range l'application et les polices
    await ctx.setOffline(true);
    await p.reload(); await p.waitForSelector("#view");
    const h = await chargees(p);
    ok(h.every(Boolean), `hors connexion : polices toujours là (${h.map((x) => (x ? "oui" : "non")).join(", ")})`);
    await ctx.setOffline(false);
  } catch (e) {
    ok(false, "erreur inattendue : " + (e.stack || e.message));
  } finally {
    await nav.close();
    fin();
  }
})();
