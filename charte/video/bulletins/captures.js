// Captures pour la vidéo « Bulletins de notes » (données fictives, base LOCALE seulement).
// Il faut les serveurs locaux (voir tests/lancer.sh) : node captures.js
const path = require("path");
const { chromium } = require("playwright");
const { B, J, sql, session, appel, sansLimite } = require("../../../tests/outils");
const ICI = __dirname;
const annee = (() => { const d = new Date(), y = d.getUTCMonth() >= 7 ? d.getUTCFullYear() : d.getUTCFullYear() - 1; return `${y}-${y + 1}`; })();
const NOMS = ["KOUADIO", "KONAN", "TRAORÉ", "YAO", "BAMBA", "DIARRA"], PRENOMS_F = ["Awa", "Marie", "Fanta", "Aïcha", "Grâce"], PRENOMS_G = ["Paul", "Koffi", "Issa", "Jean", "Moussa"];
const MAX = { exp_texte: 30, eveil_milieu: 30, dictee: 10, maths: 30, lecture: 10, poes_chant: 10 };

(async () => {
  sql("DELETE FROM rate");
  sql(`DELETE FROM sessions WHERE user_id = 'dev:7'`); sql(`DELETE FROM classes WHERE user_id = 'dev:7'`); sql(`DELETE FROM users WHERE id = 'dev:7'`);
  const T = await session(7);
  sansLimite(["dev:7"]);
  await appel(T, "/api/me/inscription", "POST", { nom: "KOUADIO Marie", whatsapp: "0707070707", drena: "Divo", iepp: "Divo 3", secteur: "Les Palmiers", cgu: true, profil: "enseignant" });
  sql(`UPDATE users SET essai_fin = ${Date.now() + 14 * J} WHERE id = 'dev:7'`);
  const eleves = Array.from({ length: 30 }, (_, i) => { const f = i % 2 === 1; return { id: `e${i}`, nom: `${NOMS[i % 6]} ${(f ? PRENOMS_F : PRENOMS_G)[Math.floor(i / 6) % 5]}`, sexe: f ? "F" : "G" }; });
  eleves[0].matricule = "25104318K"; eleves[0].dateNaissance = "2018-03-14";
  // Notes fictives : un « niveau » par élève, un peu de variation d'une évaluation à l'autre (au demi-point)
  const compositions = {};
  for (let c = 1; c <= 4; c++) {
    const m = {};
    for (const [mat, max] of Object.entries(MAX)) {
      m[mat] = {};
      eleves.forEach((e, i) => {
        const niveau = i === 0 ? 0.8 : 0.35 + ((i * 37) % 55) / 100, vari = (((i * 13 + c * 7 + max) % 11) - 5) / 100;
        m[mat][e.id] = Math.round(Math.max(0, Math.min(1, niveau + vari + c * 0.01)) * max * 2) / 2;
      });
    }
    compositions[c] = { date: `${annee.slice(0, 4)}-1${c - 1 > 2 ? 2 : c - 1}-10`, m };
  }
  const r = await appel(T, "/api/classes/vidbulletins01", "PUT", { data: { creeLe: Date.now(), niveau: "CE1", classe: "CE1 A", annee, enseignant: "KOUADIO Marie",
    ecole: "EPP Les Flamboyants", iepp: "Divo 3", drena: "Divo", secteur: "Les Palmiers", eleves, tests: {}, notes: { compositions } }, updatedAt: Date.now() });
  if (r.s >= 300) throw new Error("classe : " + r.t);

  const nav = await chromium.launch();
  const boites = {};
  const contexte = async (largeur = 360, haut = 740) => {
    const ctx = await nav.newContext({ viewport: { width: largeur, height: haut }, deviceScaleFactor: 2, locale: "fr-FR" });
    await ctx.addCookies([{ name: T.split("=")[0], value: T.split("=").slice(1).join("="), url: B }]);
    return ctx.newPage();
  };
  const boite = async (p, sel, nom) => { const b = await p.locator(sel).first().boundingBox(); boites[nom] = b && Object.fromEntries(Object.entries(b).map(([k, v]) => [k, Math.round(v)])); };
  const cap = (p, nom) => p.screenshot({ path: path.join(ICI, nom + ".png") });
  const haut = async (p, sel, y) => { await p.evaluate(([s, y]) => { const e = document.querySelector(s); window.scrollTo(0, e.getBoundingClientRect().top + scrollY - y); }, [sel, y]); await p.waitForTimeout(500); };
  const C = "vidbulletins01";

  let p = await contexte();
  await p.goto(B + "/app/?noel=0#/"); await p.waitForSelector(`a[href="#/classe/${C}"]`);
  // 1. Notes et moyennes : la carte « Bulletins de notes »
  await p.goto(B + `/app/?noel=0#/classe/${C}/notes`); await p.waitForSelector("#bulletins"); await p.waitForTimeout(1200);
  await haut(p, "#bulletins", 330); await boite(p, "#bulletins", "carte-bulletins");
  await cap(p, "cap-notes");
  // 2. Choix de l'évaluation
  await p.evaluate((c) => sessionStorage.removeItem("ficheo:bulletin:" + c), C);
  await p.click("#bulletins"); await p.waitForSelector(`a[href="#/classe/${C}/bulletins/1"]`); await p.waitForTimeout(800);
  await boite(p, `a[href="#/classe/${C}/bulletins/1"]`, "evaluation-1"); await boite(p, `a[href="#/classe/${C}/bulletins/annuel"]`, "fin-annee");
  await cap(p, "cap-bul-home");
  // 3. Bulletins de l'évaluation 1 : toute la classe, bouton Imprimer
  await p.click(`a[href="#/classe/${C}/bulletins/1"]`); await p.waitForSelector("#fiche .bn-page"); await p.waitForTimeout(1200);
  await boite(p, "#bnEleve", "eleve"); await boite(p, "#print", "imprimer");
  await cap(p, "cap-bul-tel");
  // 4. Un seul élève : l'observation du maître
  await p.selectOption("#bnEleve", "e0"); await p.waitForTimeout(400);
  await p.fill("#bnObs", "Très bon travail, Paul. Continue ainsi !"); await p.waitForTimeout(600);
  await boite(p, "#bnObs", "observation");
  await cap(p, "cap-obs");
  // 5. Fin d'année : les décisions
  await p.goto(B + `/app/?noel=0#/classe/${C}/notes/fin`); await p.waitForTimeout(1500);
  await cap(p, "cap-fin");
  await p.context().close();

  // Bulletins A4 en grand (un élève)
  p = await contexte(1000, 1400);
  await p.goto(B + "/app/?noel=0#/"); await p.waitForSelector(`a[href="#/classe/${C}"]`);
  await p.evaluate((c) => sessionStorage.setItem("ficheo:bulletin:" + c, "e0"), C);
  for (const [k, nom] of [["1", "cap-a4-compo"], ["annuel", "cap-a4-annuel"]]) {
    await p.goto(B + `/app/?noel=0#/classe/${C}/bulletins/${k}`); await p.waitForSelector("#fiche .bn-page"); await p.waitForTimeout(1200);
    await p.locator("#fiche .bn-page").first().screenshot({ path: path.join(ICI, nom + ".png") });
  }
  await p.context().close();
  await nav.close();
  console.log("ok", JSON.stringify(boites));
})().catch((e) => { console.error(e); process.exit(1); });
