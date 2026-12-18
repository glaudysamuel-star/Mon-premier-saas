// Captures pour la vidéo AIDA « Une seule saisie pour toutes les compositions » (données fictives, base LOCALE seulement).
// Il faut les serveurs locaux (voir tests/lancer.sh) : node captures.js
// Compte : dev:8 (TRAORÉ Awa, CE1 A de 32 élèves, 4 évaluations notées). À la fin : classe supprimée, compte rendu au profil enseignant.
const path = require("path");
const { chromium } = require("playwright");
const { B, J, sql, session, appel, sansLimite } = require("../../../tests/outils");
const ICI = __dirname;
const annee = (() => { const d = new Date(), y = d.getUTCMonth() >= 7 ? d.getUTCFullYear() : d.getUTCFullYear() - 1; return `${y}-${y + 1}`; })();
const NOMS = ["KOUADIO", "KONAN", "TRAORÉ", "YAO", "BAMBA", "DIARRA", "KONE"], PF = ["Awa", "Marie", "Fanta", "Aïcha", "Grâce"], PG = ["Paul", "Koffi", "Issa", "Jean", "Ali"];
const MAX = { exp_texte: 30, eveil_milieu: 30, dictee: 10, maths: 30, lecture: 10, poes_chant: 10 };
const ID = "vidaidacompos01";

(async () => {
  sql("DELETE FROM rate");
  sql(`DELETE FROM sessions WHERE user_id = 'dev:8'`); sql(`DELETE FROM classes WHERE user_id = 'dev:8'`); sql(`DELETE FROM users WHERE id = 'dev:8'`);
  const T = await session(8);
  sansLimite();
  const nav = await chromium.launch();
  try {
    await appel(T, "/api/me/inscription", "POST", { nom: "TRAORÉ Awa", whatsapp: "0708080808", drena: "Divo", iepp: "Divo 3", secteur: "Les Palmiers", cgu: true, profil: "enseignant", typeEcole: "public" });
    sql(`UPDATE users SET essai_fin = ${Date.now() + 14 * J}, abonne_jusqua = NULL WHERE id = 'dev:8'`);
    const eleves = Array.from({ length: 32 }, (_, i) => { const f = i % 2 === 1; return { id: `e${i}`, nom: `${NOMS[i % 7]} ${(f ? PF : PG)[Math.floor(i / 7) % 5]}`, sexe: f ? "F" : "G", ajouteLe: Date.now() }; });
    const compositions = {};
    const mois = ["11", "12", "02", "04"], an = (c) => (c <= 2 ? annee.slice(0, 4) : annee.slice(5));
    for (let c = 1; c <= 4; c++) {
      const m = {};
      for (const [mat, max] of Object.entries(MAX)) {
        m[mat] = {};
        eleves.forEach((e, i) => { const niveau = 0.38 + ((i * 37) % 55) / 100, vari = (((i * 13 + c * 7 + max) % 11) - 5) / 100;
          m[mat][e.id] = Math.round(Math.max(0, Math.min(1, niveau + vari + c * 0.02)) * max * 2) / 2; });
      }
      compositions[c] = { date: `${an(c)}-${mois[c - 1]}-10`, m };
    }
    const r = await appel(T, `/api/classes/${ID}`, "PUT", { data: { creeLe: Date.now(), niveau: "CE1", classe: "CE1 A", annee, enseignant: "TRAORÉ Awa", ecole: "EPP Les Flamboyants",
      iepp: "Divo 3", drena: "Divo", secteur: "Les Palmiers", eleves, tests: {}, notes: { compositions } }, updatedAt: Date.now() });
    if (r.s >= 300) throw new Error("classe : " + r.t);

    const contexte = async (l = 360, h = 740) => {
      const ctx = await nav.newContext({ viewport: { width: l, height: h }, deviceScaleFactor: 2, locale: "fr-FR" });
      await ctx.addCookies([{ name: T.split("=")[0], value: T.split("=").slice(1).join("="), url: B }]);
      const p = await ctx.newPage(); p.on("pageerror", (e) => console.error("JS :", e.message));
      await p.addInitScript(() => { window.print = () => {}; });
      return p;
    };
    const nettoie = (p) => p.evaluate(() => document.querySelectorAll(".sheet-bg").forEach((x) => x.remove()));
    const cap = async (p, nom) => { await nettoie(p); await p.screenshot({ path: path.join(ICI, nom + ".png") }); };
    const haut = async (p, sel, y) => { await p.evaluate(([s, y]) => { const e = document.querySelector(s); window.scrollTo(0, e.getBoundingClientRect().top + scrollY - y); }, [sel, y]); await p.waitForTimeout(500); };
    const aller = async (p, h, sel) => { await p.goto(B + "/app/?noel=0#" + h); await p.waitForSelector(sel); await p.waitForTimeout(1200); };

    let p = await contexte();
    await aller(p, "/", `a[href="#/classe/${ID}"]`);
    await aller(p, `/classe/${ID}`, "#printList");
    await haut(p, "#pupils", 150); await cap(p, "cap-eleves");
    await aller(p, `/classe/${ID}/notes`, "#bulletins"); await cap(p, "cap-notes");
    await aller(p, `/classe/${ID}/notes/2`, ".tabs"); await cap(p, "cap-saisie");
    await aller(p, `/classe/${ID}/notes/2/resultats`, ".tabs"); await cap(p, "cap-resultats");
    await aller(p, `/classe/${ID}/notes/bilan`, "#view"); await cap(p, "cap-bilan");
    await p.context().close();
    p = await contexte(1000, 1400);
    await aller(p, "/", `a[href="#/classe/${ID}"]`);
    for (const k of ["1", "2", "3", "4", "bilan"]) {
      await aller(p, `/classe/${ID}/notes/${k}/fiche`, "#fiche"); await nettoie(p);
      await p.locator("#fiche").screenshot({ path: path.join(ICI, `cap-fiche-${k}.png`) });
    }
    await p.context().close();
    console.log("ok");
  } finally {
    sql(`DELETE FROM classes WHERE id = '${ID}'`);
    sql(`UPDATE users SET profil = 'enseignant', type_ecole = 'public' WHERE id = 'dev:8'`);
    await nav.close();
  }
})().catch((e) => { console.error(e); process.exit(1); });
