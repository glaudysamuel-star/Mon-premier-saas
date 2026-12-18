// Captures pour la vidéo « Rejoindre le groupe VIP WhatsApp » + « d'abord les élèves, puis la liste de classe »
// (données fictives, base LOCALE seulement). Il faut les serveurs locaux (voir tests/lancer.sh) : node captures.js
// Comptes : dev:8 (TRAORÉ Awa, abonnée, CE1 A de 32 élèves) ; dev:7 (KONAN Paul, en essai : bouton verrouillé).
// Liens WhatsApp fictifs, posés le temps des captures puis retirés (le lien n'apparaît jamais à l'écran).
const path = require("path");
const { chromium } = require("playwright");
const { B, J, sql, session, appel, sansLimite } = require("../../../tests/outils");
const ICI = __dirname;
const annee = (() => { const d = new Date(), y = d.getUTCMonth() >= 7 ? d.getUTCFullYear() : d.getUTCFullYear() - 1; return `${y}-${y + 1}`; })();
const NOMS = ["KOUADIO", "KONAN", "TRAORÉ", "YAO", "BAMBA", "DIARRA", "KONE"], PF = ["Awa", "Marie", "Fanta", "Aïcha", "Grâce"], PG = ["Paul", "Koffi", "Issa", "Jean", "Ali"];

(async () => {
  sql("DELETE FROM rate");
  const ids = "'dev:7', 'dev:8'";
  sql(`DELETE FROM sessions WHERE user_id IN (${ids})`); sql(`DELETE FROM classes WHERE user_id IN (${ids})`); sql(`DELETE FROM users WHERE id IN (${ids})`);
  const now = Date.now();
  sql(`INSERT INTO reglages (cle, valeur, maj_le, maj_par) VALUES ('general.communaute', 'https://chat.whatsapp.com/ExempleFictif', ${now}, 'video'), ('general.chaine', 'https://whatsapp.com/channel/ExempleFictif', ${now}, 'video')`);
  const T = await session(8), E = await session(7);
  sansLimite();
  const nav = await chromium.launch();
  try {
    const insc = (qui, nom, wa) => appel(qui, "/api/me/inscription", "POST", { nom, whatsapp: wa, drena: "Divo", iepp: "Divo 3", secteur: "Les Palmiers", cgu: true, profil: "enseignant", typeEcole: "public" });
    await insc(T, "TRAORÉ Awa", "0708080808"); await insc(E, "KONAN Paul", "0707070707");
    sql(`UPDATE users SET abonne_jusqua = ${now + 200 * J} WHERE id = 'dev:8'`);
    sql(`UPDATE users SET essai_fin = ${now + 10 * J}, abonne_jusqua = NULL WHERE id = 'dev:7'`);
    const eleves = Array.from({ length: 32 }, (_, i) => { const f = i % 2 === 1; return { id: `e${i}`, nom: `${NOMS[i % 7]} ${(f ? PF : PG)[Math.floor(i / 7) % 5]}`, sexe: f ? "F" : "G", ajouteLe: now }; });
    for (const [q, id, cl] of [[T, "vidgroupevip01", { classe: "CE1 A", niveau: "CE1", eleves }], [E, "vidgroupevip02", { classe: "CE2 B", niveau: "CE2", eleves: [] }]]) {
      const r = await appel(q, `/api/classes/${id}`, "PUT", { data: { creeLe: now, annee, ecole: "EPP Les Flamboyants", iepp: "Divo 3", drena: "Divo", secteur: "Les Palmiers", tests: {}, notes: {}, ...cl }, updatedAt: now });
      if (r.s >= 300) throw new Error("classe : " + r.t);
    }
    const contexte = async (qui, l = 360, h = 740) => {
      const ctx = await nav.newContext({ viewport: { width: l, height: h }, deviceScaleFactor: 2, locale: "fr-FR" });
      await ctx.addCookies([{ name: qui.split("=")[0], value: qui.split("=").slice(1).join("="), url: B }]);
      const p = await ctx.newPage(); p.on("pageerror", (e) => console.error("JS :", e.message)); return p;
    };
    const cap = async (p, nom) => { await p.evaluate(() => document.querySelectorAll(".sheet-bg").forEach((x) => x.remove())); await p.screenshot({ path: path.join(ICI, nom + ".png") }); };
    const haut = async (p, sel, y) => { await p.evaluate(([s, y]) => { const e = document.querySelector(s); window.scrollTo(0, e.getBoundingClientRect().top + scrollY - y); }, [sel, y]); await p.waitForTimeout(500); };
    const boites = {};
    const boite = async (p, sel, nom) => { const b = await p.locator(sel).first().boundingBox(); boites[nom] = b && Object.fromEntries(Object.entries(b).map(([k, v]) => [k, Math.round(v)])); };

    // 1. Accueil de l'abonné : la carte « Fichéo sur WhatsApp » et le bouton vert « Groupe VIP WhatsApp »
    let p = await contexte(T);
    await p.goto(B + "/app/?noel=0#/"); await p.waitForSelector(".groupe-abonnes:not(.verrou)"); await p.waitForTimeout(1200);
    await cap(p, "cap-accueil-haut");
    await haut(p, "#carteCommunaute", 330);
    await boite(p, ".groupe-abonnes", "vip"); await boite(p, "#carteCommunaute", "carte");
    await cap(p, "cap-accueil");
    await p.locator("#carteCommunaute").screenshot({ path: path.join(ICI, "cap-carte.png") });
    // 2. Ma classe : les élèves
    await p.goto(B + "/app/?noel=0#/classe/vidgroupevip01"); await p.waitForSelector("#printList"); await p.waitForTimeout(1200);
    await haut(p, "#pupils", 150);
    await cap(p, "cap-eleves");
    await haut(p, "#addPupil", 520);
    await boite(p, "#addPupil", "ajouter"); await boite(p, "#pasteList", "coller"); await boite(p, "#printList", "imprimer");
    await cap(p, "cap-boutons");
    // 3. Coller une liste
    await p.click("#pasteList"); await p.waitForTimeout(800);
    const ta = p.locator(".sheet textarea, textarea").first();
    if (await ta.count()) await ta.fill("KOUADIO Marie\nKONAN Paul\nTRAORÉ Awa\nYAO Koffi\nBAMBA Issa\nDIARRA Fanta\nKONE Ali");
    await p.waitForTimeout(500);
    await p.screenshot({ path: path.join(ICI, "cap-coller.png") });
    await p.context().close();
    // 4. La liste de classe imprimable
    p = await contexte(T, 1000, 1400);
    await p.addInitScript(() => { window.print = () => {}; });
    await p.goto(B + "/app/?noel=0#/"); await p.waitForSelector('a[href="#/classe/vidgroupevip01"]');
    await p.goto(B + "/app/?noel=0#/classe/vidgroupevip01/liste"); await p.waitForSelector("#fiche .lc-t"); await p.waitForTimeout(1500);
    await p.evaluate(() => document.querySelectorAll(".sheet-bg").forEach((x) => x.remove()));
    await p.locator("#fiche").screenshot({ path: path.join(ICI, "cap-liste.png") });
    await p.context().close();
    // 5. Pas encore abonné : bouton verrouillé « Réservé aux abonnés »
    p = await contexte(E);
    await p.goto(B + "/app/?noel=0#/"); await p.waitForSelector(".groupe-abonnes.verrou"); await p.waitForTimeout(1000);
    await p.locator("#carteCommunaute").screenshot({ path: path.join(ICI, "cap-verrou.png") });
    await p.context().close();
    console.log("ok", JSON.stringify(boites));
  } finally {
    sql(`DELETE FROM reglages WHERE cle IN ('general.communaute', 'general.chaine')`);
    sql(`DELETE FROM classes WHERE id IN ('vidgroupevip01', 'vidgroupevip02')`);
    sql(`UPDATE users SET profil = 'enseignant', type_ecole = 'public', abonne_jusqua = NULL WHERE id IN (${ids})`);
    await nav.close();
  }
})().catch((e) => { console.error(e); process.exit(1); });
