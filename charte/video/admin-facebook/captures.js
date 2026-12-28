// Captures pour le tutoriel PRIVÉ « Publier sur Facebook depuis l'admin » (données fictives, base LOCALE et imitation de l'API Graph).
// Il faut les serveurs locaux (voir tests/lancer.sh, avec tests/mock-saspay.js) : node captures.js
// Compte dev:1 (super-administrateur en local). Aucun vrai jeton, aucun appel à Facebook.
const path = require("path");
const { chromium } = require("playwright");
const { B, sql, session, appel, sansLimite } = require("../../../tests/outils");
const ICI = __dirname;
const JETON = "EAAimitation" + "x".repeat(40);
const mp4 = (n) => Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from("ftypmp42"), Buffer.alloc(n, 7)]);
async function envoyer(cookie, champs) {
  const fd = new FormData();
  for (const [k, v] of Object.entries(champs)) if (k === "video") fd.append(k, new Blob([mp4(3000)], { type: "video/mp4" }), "video.mp4"); else fd.append(k, v);
  const r = await fetch(B + "/api/admin/facebook/reels", { method: "POST", headers: { cookie, origin: B }, body: fd });
  return r.json();
}

(async () => {
  sql("DELETE FROM rate"); sql("DELETE FROM reglages WHERE cle LIKE 'fb.%'"); sql("DELETE FROM publications_fb");
  const A = await session(1);
  sansLimite();
  const nav = await chromium.launch({ args: ["--lang=fr-FR"], env: { ...process.env, LANG: "fr_FR.UTF-8", LANGUAGE: "fr" } });
  try {
    const contexte = async () => {
      const ctx = await nav.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, locale: "fr-FR", serviceWorkers: "block" });
      await ctx.addCookies([{ name: A.split("=")[0], value: A.split("=").slice(1).join("="), url: B }]);
      const p = await ctx.newPage(); p.on("pageerror", (e) => console.error("JS :", e.message));
      return p;
    };
    const cap = async (p, nom) => { await p.addStyleTag({ content: ".toast,#toast{display:none!important}" }); await p.waitForTimeout(400); await p.screenshot({ path: path.join(ICI, nom + ".png") }); };
    const haut = async (p, sel, y) => { await p.evaluate(([s, y]) => { const e = document.querySelector(s); window.scrollTo(0, e.getBoundingClientRect().top + scrollY - y); }, [sel, y]); await p.waitForTimeout(400); };

    // 1. L'onglet « Facebook », Page pas encore reliée : identifiant et jeton à coller
    let p = await contexte();
    await p.goto(B + "/admin/#/facebook"); await p.waitForSelector("#fbPage");
    await p.evaluate(() => { const a = document.querySelector('[data-tab="facebook"]'); a.scrollIntoView({ inline: "center" }); });
    await cap(p, "cap-onglet");
    await p.fill("[name=pageId]", "104598372615840"); await p.fill("[name=jeton]", JETON);
    await haut(p, "#fbPage", 20); await cap(p, "cap-relier");
    await p.click("#fbPage button"); await p.waitForSelector("#fbReel");
    await p.context().close();
    sql("UPDATE reglages SET valeur = 'Fichéo' WHERE cle = 'fb.page_nom'");

    // 2. Deux vidéos déjà envoyées (une publiée, une programmée)
    const a = await envoyer(A, { video: 1, titre: "Inscription au Bénin", description: "Enseignants du Bénin, Fichéo arrive chez vous ! #Bénin #enseignant" });
    await appel(A, `/api/admin/facebook/reels/${a.id}/statut`);
    await envoyer(A, { video: 1, titre: "Le livret de l'enfant", description: "Le livret du préscolaire, prêt à imprimer #préscolaire", quand: String(Math.floor(Date.now() / 1000) + 26 * 3600) });

    // 3. Nouvelle vidéo : fichier, titre, description, moment
    p = await contexte();
    await p.goto(B + "/admin/#/facebook"); await p.waitForSelector("#fbReel");
    await p.setInputFiles("[name=video]", { name: "ficheo-liste-personnel.mp4", mimeType: "video/mp4", buffer: mp4(500) });
    await p.fill("[name=titre]", "La liste du personnel");
    await p.fill("[name=description]", "Directeurs, tapez vous-même la liste de vos enseignants et invitez-les sur WhatsApp. #directeur #école #Fichéo");
    await haut(p, "#fbReel", 20); await cap(p, "cap-video");
    await p.check('[name=moment][value="plus_tard"]');
    const demain = new Date(Date.now() + 86400_000); demain.setHours(18, 30, 0, 0);
    const v = `${demain.getFullYear()}-${String(demain.getMonth() + 1).padStart(2, "0")}-${String(demain.getDate()).padStart(2, "0")}T18:30`;
    await p.fill("[name=quand]", v); await p.evaluate(() => document.activeElement.blur());
    await haut(p, "#fbQuand", 300); await cap(p, "cap-quand");
    await p.check('[name=moment][value="maintenant"]');
    await haut(p, "#fbEnvoyer", 420); await cap(p, "cap-envoyer");
    await p.click("#fbEnvoyer"); await p.waitForFunction(() => document.querySelectorAll("table.liste tbody tr").length === 3, null, { timeout: 15000 });
    await haut(p, "table.liste", 140); await cap(p, "cap-liste");
    await p.context().close();
    console.log("ok");
  } finally {
    sql("DELETE FROM reglages WHERE cle LIKE 'fb.%'"); sql("DELETE FROM publications_fb");
    await nav.close();
  }
})().catch((e) => { console.error(e); process.exit(1); });
