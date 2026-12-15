// Cartons du tutoriel « fiche de résultats » : bandeau de sous-titre (1080 × 320) pour chaque phrase, et carton de titre (1080 × 1920).
// Utilisation (avec `wrangler dev` lancé, pour les polices de la marque servies par /polices/) :
//   node tutoriel-cartons.js DOSSIER   → DOSSIER/titre.png et DOSSIER/sous-titre-NN.png, à partir de DOSSIER/marques.json
const { chromium } = require("playwright");
const fs = require("fs"); const path = require("path");
const DIR = path.resolve(process.argv[2] || "."); const B = "http://127.0.0.1:8787";
const LOGO = fs.readFileSync(path.join(__dirname, "../logo/ficheo-logo-blanc.svg"), "utf8");
// Les mots à trait d'union (« enregistrez-la ») ne sont jamais coupés en fin de ligne
const echap = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/\S+-\S+/g, (m) => `<span style="white-space:nowrap">${m}</span>`);

const STYLE = `<link rel="stylesheet" href="/polices/marque.css"><style>
  *{margin:0;box-sizing:border-box} body{background:#243B7A;color:#fff;font-family:'Plus Jakarta Sans',sans-serif}
  .bandeau{width:1080px;height:320px;padding:46px 64px 0;display:flex;flex-direction:column;gap:22px}
  .etiquette{font:700 30px 'Plus Jakarta Sans';letter-spacing:.12em;color:#F4A621;text-transform:uppercase;display:flex;align-items:center;gap:18px}
  .etiquette .n{background:#F4A621;color:#243B7A;border-radius:999px;padding:4px 18px;letter-spacing:0;font-family:'DM Mono';font-weight:500}
  .texte{font:800 54px/1.22 'Plus Jakarta Sans';letter-spacing:-.01em;text-wrap:balance}
  .titre{width:1080px;height:1920px;padding:170px 90px;display:flex;flex-direction:column;justify-content:space-between;background:radial-gradient(circle at 80% 18%,#33509E 0,#243B7A 55%)}
  .titre svg{width:330px;height:auto}
  .titre .k{font:700 34px 'Plus Jakarta Sans';letter-spacing:.14em;color:#F4A621;text-transform:uppercase;margin-bottom:34px}
  .titre h1{font:800 108px/1.06 'Plus Jakarta Sans';letter-spacing:-.02em}
  .titre h1 em{font-style:normal;color:#F4A621}
  .etapes{list-style:none;padding:0;margin-top:70px;display:flex;flex-direction:column;gap:30px}
  .etapes li{font:600 46px/1.2 'Source Sans 3';display:flex;align-items:center;gap:26px;color:#E6EBFA}
  .etapes b{flex:none;width:72px;height:72px;border-radius:50%;background:#8FA8F0;color:#243B7A;display:grid;place-items:center;font:500 36px 'DM Mono'}
  .pied{font:600 40px 'Source Sans 3';color:#C9D4F5}
</style>`;

(async () => {
  const m = JSON.parse(fs.readFileSync(path.join(DIR, "marques.json"), "utf8"));
  const textes = m.marques.filter((x) => x.k === "texte");
  const nav = await chromium.launch();
  const p = await nav.newPage({ viewport: { width: 1080, height: 320 } });
  await p.goto(B + "/polices/marque.css");
  const rendu = async (html, fichier, w, h) => {
    await p.setViewportSize({ width: w, height: h });
    await p.setContent(`<!doctype html><html lang="fr"><head><meta charset="utf-8">${STYLE}</head><body>${html}</body></html>`);
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: path.join(DIR, fichier) });
  };
  // Une étiquette d'étape par grande partie du tutoriel
  const etape = (t) => /Ouvrez|Notes et moyennes|évaluation\.|date/.test(t) ? [1, "Ouvrir l'évaluation"]
    : /Résultats|classés/.test(t) ? [3, "Résultats"] : /fiche|modèle|Imprimez/i.test(t) && !/^Vos notes/.test(t) ? [4, "La fiche"]
    : /^Vos notes/.test(t) ? [0, "Tutoriel Fichéo"] : [2, "Saisir les notes"];
  for (let i = 0; i < textes.length; i++) {
    const [n, nom] = etape(textes[i].texte);
    await rendu(`<div class="bandeau"><div class="etiquette">${n ? `<span class="n">${n}/4</span>` : ""}${echap(nom)}</div><div class="texte">${echap(textes[i].texte)}</div></div>`,
      `sous-titre-${String(i).padStart(2, "0")}.png`, 1080, 320);
  }
  await rendu(`<div class="titre"><div>${LOGO}</div><div><div class="k">Tutoriel</div><h1>Votre fiche de <em>résultats</em> en 4 étapes</h1>
    <ol class="etapes"><li><b>1</b>Ouvrir l'évaluation</li><li><b>2</b>Saisir les notes</li><li><b>3</b>Moyennes et rangs calculés</li><li><b>4</b>Imprimer la fiche</li></ol></div>
    <div class="pied">Classe de démonstration, noms fictifs.</div></div>`, "titre.png", 1080, 1920);
  // Image de fin : le visuel publicite/statut.html, avec le slogan actuel « Moins de paperasse, plus de temps pour vos élèves. »
  const f = await nav.newPage({ viewport: { width: 1080, height: 1920 } });
  await f.goto("file://" + path.join(__dirname, "publicite/statut.html"));
  await f.evaluate(() => {
    document.querySelector("h1").innerHTML = "Moins de paperasse,<br><b>plus de temps<br>pour vos élèves</b>";
    document.querySelector(".modules").innerHTML = "Notes et moyennes<span>•</span>Fiches de résultats<span>•</span>Fiches PNAPAS";
    return document.fonts.ready;
  });
  await f.waitForTimeout(300);
  await f.screenshot({ path: path.join(DIR, "fin.jpg"), type: "jpeg", quality: 92 });
  await nav.close();
  console.log(textes.length, "sous-titres");
})();
