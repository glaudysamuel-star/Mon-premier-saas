// Captures pour la vidéo « Photos des élèves » (données fictives, base LOCALE seulement). Il faut les serveurs locaux : node captures.js
// Compte dev:8, classe CM1 de 12 élèves aux noms inventés. Les « photos » sont des portraits DESSINÉS ici (dessins originaux),
// jamais des photos d'enfants réels. À la fin : classe et photos supprimées.
const path = require("path");
const { chromium } = require("playwright");
const { B, J, sql, session, appel, sansLimite } = require("../../../tests/outils");
const ICI = __dirname;
const annee = (() => { const d = new Date(), y = d.getUTCMonth() >= 7 ? d.getUTCFullYear() : d.getUTCFullYear() - 1; return `${y}-${y + 1}`; })();
const ID = "vidphotos01";
const NOMS = [["KOUADIO Marie", "F"], ["KONAN Paul", "G"], ["YAO Aya", "F"], ["KOUASSI Jean", "G"], ["N'GUESSAN Awa", "F"], ["BAMBA Issa", "G"],
  ["TRAORÉ Fatou", "F"], ["COULIBALY Ali", "G"], ["DIABATÉ Mariam", "F"], ["KOFFI Serge", "G"], ["ASSI Grâce", "F"], ["OUATTARA Moussa", "G"]];

// Portrait dessiné d'un élève (240 × 320) : fond clair, tenue scolaire kaki, teint et coiffure variés
function portrait(i, fille) {
  const peau = ["#6B4430", "#5A3624", "#7A4E36", "#4A2C1E", "#835A3F", "#603B28"][i % 6];
  const fond = ["#DDE6FA", "#E8EEF9", "#F1EBDD", "#E3F0E6"][i % 4];
  const cheveux = fille
    ? (i % 3 === 0 ? `<path d="M64 118 Q62 58 120 54 Q178 58 176 118 Q160 86 120 86 Q80 86 64 118Z" fill="#161B33"/><circle cx="74" cy="70" r="22" fill="#161B33"/><circle cx="166" cy="70" r="22" fill="#161B33"/>`
      : i % 3 === 1 ? `<path d="M62 120 Q60 56 120 52 Q180 56 178 120 Q158 84 120 84 Q82 84 62 120Z" fill="#161B33"/>${[80, 100, 120, 140, 160].map((x) => `<path d="M${x} 58 L${x} 30" stroke="#161B33" stroke-width="9" stroke-linecap="round"/>`).join("")}`
      : `<path d="M60 124 Q58 52 120 50 Q182 52 180 124 Q166 82 120 82 Q74 82 60 124Z" fill="#161B33"/><path d="M120 50 Q150 30 160 56" stroke="#161B33" stroke-width="14" fill="none" stroke-linecap="round"/>`)
    : `<path d="M70 110 Q70 62 120 60 Q170 62 170 110 Q160 80 120 80 Q80 80 70 110Z" fill="#161B33"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="320" viewBox="0 0 240 320">
    <rect width="240" height="320" fill="${fond}"/>
    <path d="M30 320 Q34 238 120 230 Q206 238 210 320Z" fill="#C8A86B"/>
    <path d="M96 232 L120 270 L144 232Z" fill="#B48F52"/><rect x="104" y="196" width="32" height="40" fill="${peau}"/>
    <ellipse cx="120" cy="130" rx="54" ry="64" fill="${peau}"/>
    <ellipse cx="66" cy="134" rx="9" ry="14" fill="${peau}"/><ellipse cx="174" cy="134" rx="9" ry="14" fill="${peau}"/>
    ${cheveux}
    <ellipse cx="100" cy="134" rx="7" ry="8" fill="#161B33"/><ellipse cx="140" cy="134" rx="7" ry="8" fill="#161B33"/>
    <circle cx="102" cy="131" r="2.2" fill="#fff"/><circle cx="142" cy="131" r="2.2" fill="#fff"/>
    <path d="M104 168 Q120 ${i % 2 ? 182 : 178} 136 168" stroke="#161B33" stroke-width="5" fill="none" stroke-linecap="round"/>
    ${fille ? `<circle cx="66" cy="152" r="4" fill="#F4A621"/><circle cx="174" cy="152" r="4" fill="#F4A621"/>` : ""}
  </svg>`;
}

(async () => {
  sql("DELETE FROM rate");
  sql(`DELETE FROM sessions WHERE user_id = 'dev:8'`); sql(`DELETE FROM classes WHERE user_id = 'dev:8'`); sql(`DELETE FROM photos_eleves WHERE user_id = 'dev:8'`);
  sql(`DELETE FROM impressions WHERE user_id = 'dev:8'`); sql(`DELETE FROM users WHERE id = 'dev:8'`);
  const T = await session(8);
  sansLimite();
  const nav = await chromium.launch();
  try {
    const ins = await appel(T, "/api/me/inscription", "POST", { nom: "KOUAMÉ Christelle", whatsapp: "0708080808", drena: "Divo", iepp: "Divo 3", secteur: "Les Palmiers", cgu: true, profil: "enseignant", typeEcole: "public" });
    if (ins.s >= 300) throw new Error("inscription : " + ins.t);
    sql(`UPDATE users SET essai_fin = ${Date.now() + 14 * J}, abonne_jusqua = NULL WHERE id = 'dev:8'`);
    const eleves = NOMS.map(([nom, sexe], i) => ({ id: `e${i}`, nom, sexe, ajouteLe: Date.now() }));
    const notes = [[42, 16, 40, 45], [35, 14, 38, 30], [46, 18, 44, 48], [28, 10, 30, 25], [40, 15, 36, 42], [33, 12, 35, 38],
      [44, 17, 41, 40], [25, 9, 28, 22], [38, 14, 40, 44], [30, 11, 33, 35], [41, 16, 39, 37], [36, 13, 37, 41]];
    const m = { exp_texte: {}, dictee: {}, eveil_milieu: {}, maths: {} };
    notes.forEach((n, i) => { m.exp_texte[`e${i}`] = n[0]; m.dictee[`e${i}`] = n[1]; m.eveil_milieu[`e${i}`] = n[2]; m.maths[`e${i}`] = n[3]; });
    const r = await appel(T, `/api/classes/${ID}`, "PUT", { data: { creeLe: Date.now(), niveau: "CM1", classe: "CM1 A", annee, enseignant: "KOUAMÉ Christelle",
      ecole: "EPP Les Palmiers", drena: "Divo", iepp: "Divo 3", eleves, tests: {}, notes: { compositions: { 1: { date: "2026-12-10", m } } } }, updatedAt: Date.now() });
    if (r.s >= 300) throw new Error("classe : " + r.t);

    let ctx, p;
    const ouvrir = async (w = 360, h = 740) => {
      if (ctx) await ctx.close();
      ctx = await nav.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, locale: "fr-FR" });
      await ctx.addCookies([{ name: T.split("=")[0], value: T.split("=").slice(1).join("="), url: B }]);
      p = await ctx.newPage(); p.on("pageerror", (e) => console.error("JS :", e.message));
      await p.goto(B + "/app/?noel=0#/"); await p.waitForSelector(`a[href="#/classe/${ID}"]`);
    };
    const cap = (nom) => p.screenshot({ path: path.join(ICI, nom + ".png") });
    const aller = async (h, sel) => { await p.goto(B + "/app/?noel=0#" + h); await p.waitForSelector(sel); await p.waitForTimeout(1500); };

    // Avant les photos
    await ouvrir();
    await aller(`/classe/${ID}/bulletins`, "#bnPhCompte"); await cap("cap-bulletins");
    await aller(`/classe/${ID}/bulletins/photos`, ".ph-tuile"); await cap("cap-vide");

    // Portraits dessinés → JPEG 240 × 320, envoyés comme le ferait le téléphone
    for (let i = 0; i < NOMS.length; i++) {
      const svg = portrait(i, NOMS[i][1] === "F");
      const jpg = await p.evaluate(async (s) => {
        const img = new Image(); img.src = "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(s))); await img.decode();
        const c = document.createElement("canvas"); c.width = 240; c.height = 320; c.getContext("2d").drawImage(img, 0, 0);
        return c.toDataURL("image/jpeg", 0.85).split(",")[1];
      }, svg);
      if (i === 0) require("fs").writeFileSync(path.join(ICI, "eleve-dessin.jpg"), Buffer.from(jpg, "base64"));
      const e = await appel(T, `/api/classes/${ID}/photos/e${i}`, "PUT", { image: jpg });
      if (e.s >= 300) throw new Error("photo : " + e.t);
    }
    await ouvrir();
    await aller(`/classe/${ID}/bulletins/photos`, ".ph-tuile img"); await cap("cap-pleine");
    await aller(`/classe/${ID}/bulletins`, "#bnPhCompte"); await p.waitForFunction(() => /12 \/ 12/.test(document.querySelector("#bnPhCompte").textContent)); await cap("cap-bulletins-12");
    // Bulletin d'un élève, au téléphone
    await p.evaluate((i) => sessionStorage.setItem("ficheo:bulletin:" + i, "e0"), ID);
    await aller(`/classe/${ID}/bulletins/1`, "#fiche .bn-photo img");
    await p.evaluate(() => window.scrollTo(0, document.querySelector(".fiche-wrap").getBoundingClientRect().top + scrollY - 70)); await p.waitForTimeout(500);
    await cap("cap-bulletin-tel");
    // Bulletin en A4, grand et net
    await ouvrir(1000, 1400);
    await aller(`/classe/${ID}/bulletins/1`, "#fiche .bn-photo img");
    await p.locator("#fiche .bn-page").first().screenshot({ path: path.join(ICI, "cap-bulletin-a4.png") });
    await ctx.close();
    console.log("ok");
  } finally {
    sql(`DELETE FROM classes WHERE id = '${ID}'`); sql(`DELETE FROM photos_eleves WHERE user_id = 'dev:8'`);
    await nav.close();
  }
})().catch((e) => { console.error(e); process.exit(1); });
