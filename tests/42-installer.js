// Page « Installez Fichéo » : juste après l'inscription sur un téléphone, et à la connexion si Fichéo n'est pas installé
// (au plus une fois par jour). Android (Chrome) : un toucher ; iPhone : les 3 gestes ; navigateur de Facebook : ouvrir dans Chrome.
// Ordinateur ou application déjà installée : pas de page. Compte dev:2. Ne dépend d'aucun autre test.
const { chromium } = require("playwright");
const { B, sql, sleep, suite, session, remiseAZero } = require("./outils");
const { ok, section, fin } = suite("42-installer");
const ANDROID = "Mozilla/5.0 (Linux; Android 13; SM-A145F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36";
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.2 Mobile/15E148 Safari/604.1";
const FACEBOOK = ANDROID.replace("Mobile Safari/537.36", "Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/440.0.0.0;]");

async function tel(nav, ua, cookie, installe = false) {
  const ctx = await nav.newContext({ viewport: { width: 360, height: 740 }, userAgent: ua, serviceWorkers: "block" });
  if (cookie) await ctx.addCookies([{ name: cookie.split("=")[0], value: cookie.split("=")[1], url: B }]);
  const p = await ctx.newPage(); p.erreurs = [];
  p.on("pageerror", (e) => { if (!/gis is not defined|google is not defined/.test(e.message)) p.erreurs.push(e.message); });
  if (installe) await p.addInitScript(() => { const m = window.matchMedia; window.matchMedia = (q) => (/standalone/.test(q) ? { matches: true, addEventListener() {}, removeEventListener() {} } : m.call(window, q)); });
  return p;
}
async function inscrire(p) {
  await p.goto(B + "/app/"); await p.waitForSelector("#bienvenue");
  await p.fill("[name=nom]", "YAO Koffi"); await p.fill("[name=whatsapp]", "07 12 34 56 78"); await p.check("[name=cgu]");
  await p.fill("[name=drena]", "Divo"); await p.fill("[name=iepp]", "Divo 3"); await p.fill("[name=secteur]", "Boudoukou");
  await p.click('[data-type-ecole="public"]'); await p.click("#bienvenue button[type=submit]");
}
const neuf = () => { remiseAZero(); sql("DELETE FROM classes WHERE user_id = 'dev:2'");
  sql("UPDATE users SET nom = NULL, whatsapp = NULL, cgu_at = NULL, essai_fin = NULL, drena = NULL, iepp = NULL, secteur = NULL, type_ecole = NULL WHERE id = 'dev:2'"); };

(async () => {
  const nav = await chromium.launch();
  try {
    section("Android : juste après l'inscription");
    neuf(); let C = await session(2);
    let p = await tel(nav, ANDROID, C);
    await inscrire(p);
    await p.waitForSelector("#instPage");
    ok(p.url().endsWith("#/installer-app") && /Dernière étape : installez Fichéo/.test(await p.textContent("#instPage")), "la page « Installez Fichéo » s'ouvre après l'inscription");
    ok(/vous restez connecté/i.test(await p.textContent(".inst-pourquoi")) && /Chrome/.test(await p.textContent("#instPage")) && (await p.$$("#instEtapes li")).length === 3,
      "explication simple et les 3 gestes dans Chrome");
    // Chrome propose l'installation : un seul bouton
    await p.evaluate(() => { const e = new Event("beforeinstallprompt"); e.prompt = () => Promise.resolve(); e.userChoice = Promise.resolve({ outcome: "accepted" }); window.dispatchEvent(e); });
    await p.waitForSelector("#instBtn");
    ok(/Installer Fichéo/.test(await p.textContent("#instBtn")), "Chrome le permet : bouton « Installer Fichéo »");
    await p.click("#instBtn"); await p.waitForSelector(".inst-fait");
    ok(/Fichéo est installé/.test(await p.textContent(".inst-fait")), "installé : message et icône sur l'écran d'accueil");
    await p.click("#instSuite"); await sleep(600);
    ok(/#\/$/.test(p.url()) && (await p.$(".trial")), "« Continuer » : l'accueil avec l'essai gratuit");
    ok(p.erreurs.length === 0, "aucune erreur JavaScript " + p.erreurs.join(" | "));
    await p.context().close();

    section("Continuer sans installer, puis connexion le lendemain");
    neuf(); C = await session(2);
    p = await tel(nav, ANDROID, C);
    await inscrire(p); await p.waitForSelector("#instNon");
    await p.click("#instNon"); await sleep(600);
    ok(/#\/$/.test(p.url()), "« Continuer sans installer » : l'accueil");
    await p.evaluate(() => fetch("/api/auth/dev", { method: "POST", credentials: "same-origin" }).then((r) => r.json()).then((r) => onLogin(r)));
    await sleep(600);
    ok(!/installer-app/.test(p.url()), "nouvelle connexion le même jour : pas de nouvelle page");
    await p.evaluate(() => localStorage.setItem("ficheo:installer:vu", String(Date.now() - 2 * 86400_000)));
    await p.evaluate(() => fetch("/api/auth/dev", { method: "POST", credentials: "same-origin" }).then((r) => r.json()).then((r) => onLogin(r)));
    await p.waitForSelector("#instPage");
    ok(true, "connexion un autre jour, sans l'application : la page revient");
    await p.context().close();

    section("iPhone, Facebook, ordinateur, application installée");
    neuf(); C = await session(2);
    p = await tel(nav, IPHONE, C); await inscrire(p); await p.waitForSelector("#instPage");
    ok(/Safari/.test(await p.textContent("#instPage")) && /Sur l’écran d’accueil/.test(await p.textContent("#instEtapes")), "iPhone : les 3 gestes dans Safari");
    await p.context().close();
    neuf(); C = await session(2);
    p = await tel(nav, FACEBOOK, C); await inscrire(p); await p.waitForSelector("#instPage");
    ok(/Vous êtes dans Facebook/.test(await p.textContent("#instPage")) && await p.$("#instCopier"), "navigateur de Facebook : ouvrir dans Chrome, bouton « Copier le lien »");
    await p.context().close();
    neuf(); C = await session(2);
    p = await tel(nav, ANDROID, C, true); await inscrire(p); await p.waitForSelector(".trial");
    ok(!/installer-app/.test(p.url()), "Fichéo déjà installé : pas de page, l'accueil directement");
    await p.context().close();
    neuf(); C = await session(2);
    const ctx = await nav.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: "block" });
    await ctx.addCookies([{ name: C.split("=")[0], value: C.split("=")[1], url: B }]);
    p = await ctx.newPage(); await inscrire(p); await p.waitForSelector(".trial");
    ok(!/installer-app/.test(p.url()), "ordinateur : pas de page");
    await ctx.close();
  } catch (e) { ok(false, "le test s'est arrêté : " + e.message); }
  remiseAZero();
  await nav.close();
  fin();
})();
