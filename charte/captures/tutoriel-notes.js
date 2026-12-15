// Tutoriel « fiche de résultats » : prépare le compte de démonstration puis filme l'application (téléphone 360 × 533, échelle 3).
// Données FICTIVES : KOUADIO Marie, CE1 B, EPP Les Flamboyants, 45 élèves (tutoriel-classe.js).
// Utilisation, avec `wrangler dev` lancé sur le port 8787 et DEV_LOGIN=1 (base locale uniquement) :
//   LANG=fr_FR.UTF-8 node tutoriel-notes.js DOSSIER   → DOSSIER/frames/*.jpg (images du navigateur) et DOSSIER/marques.json
// Puis : node tutoriel-cartons.js DOSSIER && python3 tutoriel.py DOSSIER
const { chromium } = require("playwright");
const fs = require("fs"); const path = require("path");
const { sql, session, appel, J } = require("../../tests/outils.js");
const { NOMS, NOTES, ABSENTS } = require("./tutoriel-classe.js");
const D = path.resolve(process.argv[2] || "."); const B = "http://127.0.0.1:8787";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ID = "demoCE1B";
const LENT = 10;   // nombre de notes tapées à vitesse réelle au début ; la suite est accélérée (et le sous-titre le dit)

async function preparer() {
  sql("DELETE FROM rate");
  const E = await session(7);
  const now = Date.now();
  sql(`UPDATE users SET nom='KOUADIO Marie', whatsapp='+2250700000007', cgu_at=${now}, essai_fin=${now - J}, abonne_jusqua=${now + 200 * J}, drena='Abidjan 3', iepp='Yopougon 2', secteur='Niangon', profil='enseignant', role='user', suspendu=0 WHERE id='dev:7'`);
  sql("DELETE FROM classes WHERE user_id = 'dev:7'");
  const classe = { classe: "CE1 B", niveau: "CE1", ecole: "EPP Les Flamboyants", iepp: "Yopougon 2", drena: "Abidjan 3", enseignant: "KOUADIO Marie", annee: "2026-2027",
    eleves: NOMS.map(([nom, sexe], i) => ({ id: "el" + i, nom, sexe, ajouteLe: now })) };
  await appel(E, `/api/classes/${ID}`, "PUT", { data: classe, updatedAt: now });
  return E;
}

(async () => {
  const cookie = await preparer();
  fs.rmSync(D + "/frames", { recursive: true, force: true }); fs.mkdirSync(D + "/frames", { recursive: true });
  const nav = await chromium.launch();
  const ctx = await nav.newContext({ viewport: { width: 360, height: 533 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, locale: "fr-FR", serviceWorkers: "block" });
  const [k, v] = cookie.split(";")[0].split("=");
  await ctx.addCookies([{ name: k, value: v, url: B }]);
  const p = await ctx.newPage();
  // Rond bleu à chaque toucher, dessiné dans la page
  await p.addInitScript(() => {
    window.__rond = (x, y) => {
      const d = document.createElement("div");
      d.style.cssText = `position:fixed;left:${x - 22}px;top:${y - 22}px;width:44px;height:44px;border-radius:50%;background:rgba(143,168,240,.55);border:2px solid #243B7A;z-index:99999;pointer-events:none;transform:scale(.6);opacity:1;transition:transform .35s ease-out,opacity .45s ease-in .25s`;
      document.body.appendChild(d);
      requestAnimationFrame(() => requestAnimationFrame(() => { d.style.transform = "scale(1.15)"; d.style.opacity = "0"; }));
      setTimeout(() => d.remove(), 900);
    };
  });
  await p.goto(B + "/app/"); await p.waitForSelector(`a[href="#/classe/${ID}"]`); await sleep(1600);

  // Images du navigateur (CDP screencast) avec leur heure
  const cdp = await ctx.newCDPSession(p);
  const frames = []; let n = 0;
  cdp.on("Page.screencastFrame", async (f) => {
    const nom = `frames/f${String(n++).padStart(5, "0")}.jpg`;
    fs.writeFileSync(`${D}/${nom}`, Buffer.from(f.data, "base64"));
    frames.push({ f: nom, t: f.metadata.timestamp });
    cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => {});
  });
  await cdp.send("Page.startScreencast", { format: "jpeg", quality: 88, maxWidth: 1080, maxHeight: 1600, everyNthFrame: 1 });
  const T0 = Date.now() / 1000; const marques = [];
  const marque = (k, extra = {}) => marques.push({ k, t: Date.now() / 1000 - T0, ...extra });
  const dit = (texte) => marque("texte", { texte });
  // Garde l'image vivante (le screencast n'envoie rien quand l'écran ne bouge pas)
  const vivant = setInterval(() => p.evaluate(() => { document.body.dataset.v = Date.now(); }).catch(() => {}), 200);

  async function touche(sel, { avant = 500, apres = 700 } = {}) {
    const el = await p.waitForSelector(sel, { state: "visible" });
    await el.scrollIntoViewIfNeeded(); await sleep(avant);
    const b = await el.boundingBox();
    await p.evaluate(([x, y]) => window.__rond(x, y), [b.x + b.width / 2, b.y + b.height / 2]);
    marque("tap"); await sleep(160);
    await el.click(); await sleep(apres);
  }
  async function defile(y, ms = 900) {
    await p.evaluate(([y, ms]) => new Promise((r) => {
      const y0 = scrollY, t0 = performance.now();
      const pas = (t) => { const k = Math.min(1, (t - t0) / ms), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; scrollTo(0, y0 + (y - y0) * e); k < 1 ? requestAnimationFrame(pas) : r(); };
      requestAnimationFrame(pas);
    }), [y, ms]);
  }
  const versElement = async (sel, marge = 90) => p.$eval(sel, (e, m) => e.getBoundingClientRect().top + scrollY - m, marge);
  const centre = (sel) => p.$eval(sel, (e) => scrollTo(0, e.getBoundingClientRect().top + scrollY - innerHeight / 2 + 30));

  await sleep(300);
  marque("debut");
  dit("Vos notes d'évaluation deviennent une fiche de résultats prête à imprimer.");
  await sleep(2600);
  dit("Ouvrez votre classe.");
  await touche(`a[href="#/classe/${ID}"]`, { avant: 900 });
  await p.waitForSelector("#niveau"); await sleep(500);
  dit("Touchez « Notes et moyennes ».");
  await defile(await versElement(`a[href="#/classe/${ID}/notes"]`, 200), 1400); await sleep(400);
  await touche(`a[href="#/classe/${ID}/notes"]`);
  await p.waitForSelector(".compo-carte"); await sleep(600);
  dit("Choisissez l'évaluation.");
  await sleep(900);
  await touche(`a[href="#/classe/${ID}/notes/1"]`);
  await p.waitForSelector(".saisie .note"); await sleep(400);
  dit("Mettez la date de l'évaluation.");
  await touche("#dateCompo", { apres: 300 });
  await p.fill("#dateCompo", "2026-12-11"); await p.dispatchEvent("#dateCompo", "change"); await sleep(1200);

  const mats = Object.keys(NOTES);
  const NB = NOMS.length;
  dit(`Tapez les notes, élève après élève : la liste des ${NB} élèves est déjà là.`);
  await defile(await versElement(".mat-choix", 70), 1000);
  for (let m = 0; m < mats.length; m++) {
    if (m > 0) {
      dit(m === 1 ? "Puis matière par matière. (vidéo accélérée)" : m === 3 ? "Le compteur montre ce qui reste à saisir. (vidéo accélérée)" : "Puis matière par matière. (vidéo accélérée)");
      await defile(await versElement(".mat-choix", 70), 700);
      await touche(`.mat-choix .chip:nth-child(${m + 1})`, { avant: 300, apres: 400 });
      await p.focus(".saisie li:nth-child(1) .note");
    } else {
      await touche(".saisie li:nth-child(1) .note", { avant: 200, apres: 200 });
    }
    for (let i = 0; i < NB; i++) {
      const sel = `.saisie li:nth-child(${i + 1}) .note`;
      const lent = m === 0 && i < LENT;
      if (ABSENTS.includes(i)) {
        if (m === 0 && i === ABSENTS[0]) {
          dit("Un élève absent ? Touchez « Abs ».");
          await centre(sel); await touche(`.saisie li:nth-child(${i + 1}) .abs`, { avant: 250, apres: 1500 });
          dit(`Tapez les notes, élève après élève : la liste des ${NB} élèves est déjà là.`);
          await p.focus(`.saisie li:nth-child(${i + 2}) .note`);
        } else if (m === 0) {
          await centre(sel); await touche(`.saisie li:nth-child(${i + 1}) .abs`, { avant: 100, apres: 300 });
        }
        continue;
      }
      if (m === 0 && i === LENT) dit(`${NB} élèves, les notes défilent vite (vidéo accélérée).`);
      if (lent) {
        await p.$eval(sel, (e) => e.scrollIntoView({ block: "center", behavior: "smooth" }));
        await p.focus(sel); await p.keyboard.type(NOTES[mats[m]][i], { delay: 110 }); marque("cle"); await sleep(140);
        await p.keyboard.press("Enter"); await sleep(170);
      } else {
        // Saisie accélérée : la note apparaît d'un coup, la liste défile
        await centre(sel); await p.focus(sel); await p.keyboard.insertText(NOTES[mats[m]][i]); await p.dispatchEvent(sel, "input");
        if (i % 3 === 0) marque("cle");
        await sleep(45);
      }
    }
    await sleep(700);
  }
  await p.waitForFunction(() => /Enregistré/.test(document.querySelector("#sync")?.textContent || ""), null, { timeout: 15000 }).catch(() => {});
  dit("Tout est enregistré, même sans connexion.");
  await defile(0, 1200); await sleep(1600);

  dit("Touchez « Résultats » : total, moyenne, rang et appréciation sont calculés pour vous.");
  await touche(`a[href="#/classe/${ID}/notes/1/resultats"]`, { apres: 900 });
  await p.waitForSelector(".resultats");
  await defile(await versElement(".resultats", 60), 1400); await sleep(1800);
  dit("Les élèves sont classés, avec les ex aequo et le taux de réussite.");
  await defile(await versElement(".resultats li:nth-child(30)", 60), 3500); await sleep(800);
  await defile(await versElement(".stats", 120), 1600); await sleep(2000);

  dit("La fiche de résultats est prête.");
  await touche(`a[href="#/classe/${ID}/notes/1/fiche"]`, { apres: 600 });
  await p.waitForSelector("#fiche"); await sleep(1200);
  dit("Au modèle de l'inspection : en-tête, notes, moyennes, rangs et statistiques.");
  await defile(await versElement("#fiche", 66), 1200); await sleep(1200);
  // Zoom dans la fiche : on agrandit son conteneur (la fiche a déjà sa propre mise à l'échelle)
  await p.evaluate(() => { const z = document.querySelector("#fiche").parentElement; z.style.transformOrigin = "0 0"; z.style.transition = "transform 1.3s ease-in-out"; z.style.position = "relative"; z.style.zIndex = "5"; });
  // Rectangles des parties de la fiche (dans la fiche, sans zoom)
  const R = await p.evaluate(() => {
    const f = document.querySelector("#fiche"), F = f.getBoundingClientRect();
    const r = (s, n = 0) => { const e = f.querySelectorAll(s)[n]; if (!e) return null; const b = e.getBoundingClientRect(); return { x: b.left - F.left, y: b.top - F.top, w: b.width, h: b.height }; };
    const lignes = f.querySelectorAll(".dv tbody tr");
    return { titre: r(".dv-titre"), table: r(".dv"), milieu: r(".dv tbody tr", Math.floor(lignes.length / 2)), stat: r(".dv-stat-titre"), largeur: F.width };
  });
  const zoom = (x, y, w, haut = 70) => p.evaluate(([x, y, w, haut]) => {
    const f = document.querySelector("#fiche"), z = f.parentElement, t = z.style.transform;
    z.style.transition = "none"; z.style.transform = "none"; const Z0 = z.getBoundingClientRect(), F0 = f.getBoundingClientRect(); z.style.transform = t; z.offsetWidth; z.style.transition = "transform 1.3s ease-in-out";
    const s = 360 / w, rx = F0.left - Z0.left + x, ry = F0.top - Z0.top + y;
    z.style.transform = `translate(${-Z0.left - rx * s}px, ${haut - Z0.top - ry * s}px) scale(${s})`;
  }, [x, y, w, haut]);
  const L = R.largeur, T = R.table;
  await zoom(0, 0, L * 0.74); await sleep(2600);                                  // en-tête et titre de l'évaluation
  await zoom(T.x - 3, T.y - 3, T.w * 0.53); await sleep(2800);                   // rangs, noms, premières matières
  await zoom(T.x + T.w * 0.47, T.y - 3, T.w * 0.53); await sleep(2400);          // autres matières, total, moyenne
  await zoom(T.x + T.w * 0.47, R.milieu.y - 40, T.w * 0.53); await sleep(2200);   // on descend dans la liste
  await zoom(T.x - 3, R.stat.y - 6, T.w * 1.02); await sleep(2800);              // statistiques
  await p.evaluate(() => { document.querySelector("#fiche").parentElement.style.transform = "none"; }); await sleep(1500);
  dit("Imprimez-la, ou enregistrez-la en PDF pour l'envoyer.");
  await defile(await versElement("#print", 160), 1200); await sleep(500);
  // Le vrai bouton ouvre la fenêtre d'impression du téléphone : on montre seulement le toucher
  const b = await (await p.$("#print")).boundingBox();
  await p.evaluate(([x, y]) => window.__rond(x, y), [b.x + b.width / 2, b.y + b.height / 2]); marque("tap");
  await sleep(2200);
  marque("fin");

  clearInterval(vivant);
  await cdp.send("Page.stopScreencast");
  await sleep(300);
  fs.writeFileSync(D + "/marques.json", JSON.stringify({ T0, marques, frames, duree: Date.now() / 1000 - T0 }, null, 1));
  console.log(frames.length, "images", (Date.now() / 1000 - T0).toFixed(1), "s");
  await nav.close();
})();
