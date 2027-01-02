// Captures de l'espace enseignant du Togo (02/01/2027, demande du propriétaire). Données fictives, base LOCALE seulement.
// Il faut les serveurs locaux (voir AGENTS.md), puis, depuis la copie où tourne le serveur : node charte/captures-tg/captures.js
// Compte : dev:7 (enseignante fictive du Togo), classe fictive « CM2 A ». Aucun prix à l'écran. Compte et classe retirés à la fin.
const path = require("path");
const { chromium } = require("playwright");
const { B, sql, session, appel, sansLimite } = require("../../tests/outils");
const ICI = __dirname, CM = "captgcm2a001";

(async () => {
  const menage = () => { sql(`DELETE FROM sessions WHERE user_id = 'dev:7'`); sql(`DELETE FROM classes WHERE user_id = 'dev:7' OR id = '${CM}'`); sql(`DELETE FROM users WHERE id = 'dev:7'`); };
  menage();
  const T = await session(7);
  sansLimite();
  const nav = await chromium.launch({ args: ["--lang=fr-FR"], env: { ...process.env, LANG: "fr_FR.UTF-8", LANGUAGE: "fr_FR" } });
  try {
    const r0 = await appel(T, "/api/me/inscription", "POST", { pays: "TG", nom: "AGBEKO Afi", whatsapp: "90123456", iepp: "Exemple", drena: "Exemple", cgu: true, profil: "enseignant", typeEcole: "public" });
    if (r0.s >= 300) throw new Error("inscription : " + r0.t);
    const prenoms = ["Kossi", "Afi", "Yao", "Akossiwa", "Komi", "Ama", "Kodjo", "Abla", "Essowè", "Dzifa", "Elom", "Enyonam"];
    const noms = ["AGBEKO", "AMEGAN", "KOFFI", "MENSAH", "ADJOVI", "KPATCHA", "TCHALLA", "AKAKPO", "GBADOE", "LAWSON", "ESSO", "AZIAKOU"];
    const FILLES = new Set(["Afi", "Akossiwa", "Ama", "Abla", "Dzifa", "Enyonam"]);
    const eleves = Array.from({ length: 36 }, (_, i) => { const pr = prenoms[(i + Math.floor(i / 12) * 5) % 12]; return { id: "e" + i, nom: `${noms[i % 12]} ${pr}`, sexe: FILLES.has(pr) ? "F" : "G", ajouteLe: Date.now() }; });
    const data = { creeLe: Date.now(), annee: "2026-2027", enseignant: "AGBEKO Afi", ecole: "EPP Exemple fictive", iepp: "Exemple", drena: "Exemple", tests: {}, lecons: [], eleves, niveau: "CM2", classe: "CM2 A" };
    const r = await appel(T, `/api/classes/${CM}`, "PUT", { data, updatedAt: Date.now() });
    if (r.s >= 300) throw new Error("classe : " + r.t);

    const ctx = await nav.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, locale: "fr-FR" });
    await ctx.addCookies([{ name: T.split("=")[0], value: T.split("=").slice(1).join("="), url: B }]);
    const p = await ctx.newPage(); p.on("pageerror", (e) => console.error("JS :", e.message));
    await p.addInitScript(() => { window.print = () => {}; }); p.on("dialog", (d) => d.accept());
    const propre = () => p.evaluate(() => { document.querySelectorAll("#modeTest, .testbar, .sheet-bg, .toast").forEach((x) => x.remove()); const b = document.querySelector("#btnAide"); if (b) b.style.visibility = "hidden"; });
    const cap = async (nom) => { await p.waitForTimeout(1000); await propre(); await p.screenshot({ path: path.join(ICI, nom + ".png") }); };
    const aller = async (h, sel) => { await p.goto(B + "/app/?noel=0#" + h); await p.waitForSelector(sel); await p.waitForTimeout(1200); };
    const a4 = async (sel, nom, haut = 1.0) => {
      await p.setViewportSize({ width: 860, height: 1300 }); await p.waitForTimeout(1200); await propre();
      const bx = await (await p.$(sel)).boundingBox();
      await p.screenshot({ path: path.join(ICI, nom + ".png"), clip: { x: bx.x, y: bx.y, width: bx.width, height: Math.min(bx.height, Math.round(bx.width * haut)) }, fullPage: true });
      await p.setViewportSize({ width: 360, height: 740 });
    };

    await aller("/", `a[href="#/classe/${CM}"]`);
    // Matières du Togo préparées par l'application à la première ouverture des notes, puis notes fictives des 3 trimestres et de l'examen blanc 1
    await aller(`/classe/${CM}/notes`, ".compo-carte");
    await p.evaluate((id) => {
      const d = state.store.classes[id].data, comp = {};
      for (const k of [1, 2, 3, 5]) {
        const b = bareme(d, k), m = {};
        b.matieres.forEach((mat, j) => { const max = mat.max || 10; m[mat.id] = {}; d.eleves.forEach((e, i) => { m[mat.id][e.id] = Math.min(max, Math.round(max * (0.22 + ((i * 37 + j * 17 + k * 11 + i * i) % 29) / 28 * 0.7) * 2) / 2); }); });
        comp[k] = { m, date: { 1: "2026-12-15", 2: "2027-03-23", 3: "2027-06-29", 5: "2027-04-28" }[k] };
      }
      update(id, (dd) => { dd.notes.compositions = comp; });
      saveStore();
    }, CM);
    for (let i = 0; i < 20 && !JSON.stringify(sql(`SELECT data FROM classes WHERE id = '${CM}'`)).includes('\\"compositions\\"'); i++) await p.waitForTimeout(1000);

    await aller(`/classe/${CM}/notes/1/resultats`, ".tabs");
    await aller(`/classe/${CM}/notes`, ".compo-carte"); await p.waitForTimeout(1500); await cap("01-notes");
    await p.evaluate(() => { const e = document.querySelector("h2.part"); if (e) window.scrollTo(0, e.getBoundingClientRect().top + scrollY - 260); }); await p.waitForTimeout(500); await cap("02-examens-blancs");
    await aller(`/classe/${CM}/notes/1`, ".tabs"); await cap("03-saisie");
    await aller(`/classe/${CM}/notes/1/resultats`, ".tabs"); await cap("04-resultats");
    await aller(`/classe/${CM}/bulletins/1`, ".bn-page"); await cap("05-bulletins");
    await a4(".bn-page", "06-bulletin-a4", 1.0);
    await aller(`/classe/${CM}/bulletins/annuel`, ".bn-page"); await a4(".bn-page", "07-bulletin-annuel-a4", 1.0);
    await aller(`/classe/${CM}/notes/5/fiche`, "#fiche"); await a4("#fiche", "08-examen-blanc-a4", 1.0);
    await ctx.close();
    console.log("ok");
  } finally {
    menage(); await nav.close();
  }
})().catch((e) => { console.error(e); process.exit(1); });
