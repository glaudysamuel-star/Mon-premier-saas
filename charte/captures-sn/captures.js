// Captures de l'espace enseignant du Sénégal (02/01/2027, demande du propriétaire). Données fictives, base LOCALE seulement.
// Il faut les serveurs locaux (voir AGENTS.md), puis, depuis la racine du dépôt : node charte/captures-sn/captures.js
// Compte : dev:7 (enseignante fictive du Sénégal), classes fictives « CM2 A » et « CI A ». Aucun prix à l'écran.
// Comptes et classes retirés à la fin.
const path = require("path");
const { chromium } = require("playwright");
const { B, sql, session, appel, sansLimite } = require("../../tests/outils");
const ICI = __dirname, CM = "capsncm2a1", CI = "capsncia001", J = 864e5;

(async () => {
  const menage = () => { sql(`DELETE FROM sessions WHERE user_id = 'dev:7'`); sql(`DELETE FROM classes WHERE user_id = 'dev:7' OR id IN ('${CM}', '${CI}')`); sql(`DELETE FROM users WHERE id = 'dev:7'`); };
  menage();
  const T = await session(7);
  sansLimite();
  const nav = await chromium.launch();
  try {
    const r0 = await appel(T, "/api/me/inscription", "POST", { pays: "SN", nom: "SARR Aminata", whatsapp: "771112233", iepp: "Exemple", cgu: true, profil: "enseignant", typeEcole: "public" });
    if (r0.s >= 300) throw new Error("inscription : " + r0.t);
    const prenoms = ["Awa", "Moussa", "Fatou", "Ibrahima", "Mariama", "Cheikh", "Khady", "Ousmane", "Aïssatou", "Mamadou", "Ndèye", "Abdou"];
    const noms = ["DIOP", "NDIAYE", "FALL", "SOW", "BA", "GUEYE", "FAYE", "DIALLO", "SECK", "CISSÉ", "MBAYE", "SARR"];
    const FILLES = new Set(["Awa", "Fatou", "Mariama", "Khady", "Aïssatou", "Ndèye"]);
    const eleves = (n) => Array.from({ length: n }, (_, i) => { const pr = prenoms[(i + Math.floor(i / 12) * 5) % 12]; return { id: "e" + i, nom: `${noms[i % 12]} ${pr}`, sexe: FILLES.has(pr) ? "F" : "G", ajouteLe: Date.now() }; });
    const base = { creeLe: Date.now(), annee: "2026-2027", enseignant: "SARR Aminata", ecole: "École Exemple fictive", iepp: "Exemple", tests: {}, lecons: [] };
    const lecon = { id: "lnsn1", niveau: "CM2", maj: Date.now(), domaine: "Mathématiques", activite: "Activités géométriques", date: "05/01/2027", duree: "45 min", numero: "12",
      cb: "Intégrer les propriétés des figures planes et des solides dans des situations de résolution de problèmes", palier: "Palier 6 (cf. guide)", oa: "Reproduire des solides",
      objet: "Le cube", objectif: "Au terme de la leçon, les élèves devront être capables de construire un cube.", justification: "Dans notre environnement, beaucoup d’objets ont la forme d’un cube : boîtes, dés, cartons.",
      prerequis: "Le carré", pedagogiques: "observation, manipulation, questionnement", materiels: "boîtes, feuilles, règles, ciseaux, colle", references: "Guide pédagogique de l’étape 3, manuel de mathématiques",
      plan: [
        { etape: "Révision / prérequis", maitre: "Fait tracer un carré de 4 cm de côté et rappeler ses propriétés.", eleves: "Tracent le carré, donnent ses propriétés.", points: "Le carré" },
        { etape: "Mise en situation", maitre: "Montre des boîtes en forme de cube et demande ce qu’elles ont en commun.", eleves: "Observent, émettent des hypothèses.", points: "Le cube" },
        { etape: "Recherche / manipulation", maitre: "Fait compter les faces, les arêtes et les sommets.", eleves: "Manipulent, comptent : 6 faces, 12 arêtes, 8 sommets.", points: "Faces, arêtes, sommets" },
        { etape: "Synthèse", maitre: "Fait dire ce qu’est un cube ; écrit la trace écrite.", eleves: "Formulent la définition, la recopient.", points: "Définition du cube" },
        { etape: "Évaluation", maitre: "Fait tracer le patron d’un cube puis le construire.", eleves: "Tracent, découpent, collent.", points: "Patron du cube" },
      ] };
    const lecture = { id: "lssn1", niveau: "CI", son: "t", graphies: "t T", lettres: "a e i o u é", phraseCle: "Tata prépare la tomate.", motCle: "tomate", motDecoupe: "to-ma-te",
      question: "Que fait Tata avec la tomate ?", mots: ["to-ma-te", "ta-ta", "pa-té", "ti-ti", "té-lé"], phrases: ["Tata a une tomate.", "Titi a du pâté."], dicteeSyllabes: ["ta", "to", "ti"], dicteeMots: ["tomate", "tata"], maj: Date.now() };
    const dataCM = { ...base, eleves: eleves(36), niveau: "CM2", classe: "CM2 A", leconsSn: [lecon] };
    for (const [id, data] of [[CM, dataCM], [CI, { ...base, eleves: eleves(40), niveau: "CP1", classe: "CI A", lecturesSn: [lecture] }]]) {
      const r = await appel(T, `/api/classes/${id}`, "PUT", { data, updatedAt: Date.now() });
      if (r.s >= 300) throw new Error("classe : " + r.t);
    }

    await appel(T, "/api/me"); // (le serveur ajoute les colonnes des fiches de lecture au besoin)
    sql(`UPDATE users SET lecture_credits = 1, lecture_credits_jusqua = ${Date.now() + 30 * J} WHERE id = 'dev:7'`);
    const ctx = await nav.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, locale: "fr-FR" });
    await ctx.addCookies([{ name: T.split("=")[0], value: T.split("=").slice(1).join("="), url: B }]);
    const p = await ctx.newPage(); p.on("pageerror", (e) => console.error("JS :", e.message));
    await p.addInitScript(() => { window.print = () => {}; }); p.on("dialog", (d) => d.accept());
    const propre = () => p.evaluate(() => { document.querySelectorAll("#modeTest, .testbar, .sheet-bg, .toast").forEach((x) => x.remove()); const b = document.querySelector("#btnAide"); if (b) b.style.visibility = "hidden"; });
    const cap = async (nom) => { await p.waitForTimeout(1000); await propre(); await p.screenshot({ path: path.join(ICI, nom + ".png") }); };
    const haut = async (sel, y) => { await p.evaluate(([s, y]) => { const e = document.querySelector(s); window.scrollTo(0, e.getBoundingClientRect().top + scrollY - y); }, [sel, y]); await p.waitForTimeout(500); };
    const aller = async (h, sel) => { await p.goto(B + "/app/?noel=0#" + h); await p.waitForSelector(sel); await p.waitForTimeout(1200); };
    const a4 = async (sel, nom, haut = 1.35) => {
      await p.setViewportSize({ width: 860, height: 1300 }); await p.waitForTimeout(1200); await propre();
      const bx = await (await p.$(sel)).boundingBox();
      await p.screenshot({ path: path.join(ICI, nom + ".png"), clip: { x: bx.x, y: bx.y, width: bx.width, height: Math.min(bx.height, Math.round(bx.width * haut)) }, fullPage: true });
      await p.setViewportSize({ width: 360, height: 740 });
    };

    // 1. Accueil : les classes
    await aller("/", `a[href="#/classe/${CM}"]`); await cap("01-accueil");
    // Notes fictives de la 1re composition (matières du barème de la classe), enregistrées par l'application elle-même
    await aller(`/classe/${CM}/notes`, ".compo-carte");
    const k = await p.evaluate((id) => {
      const d = state.store.classes[id].data, b = bareme(d, 1), k = COMPOS[0], m = {};
      b.matieres.forEach((mat, j) => { const max = mat.max || 10; m[mat.id] = {}; d.eleves.forEach((e, i) => { m[mat.id][e.id] = Math.min(max, Math.round(max * (0.28 + ((i * 37 + j * 17 + i * i) % 29) / 28 * 0.68) * 2) / 2); }); });
      update(id, (dd) => { dd.notes = dd.notes || {}; dd.notes.compositions = { ...(dd.notes.compositions || {}), [k]: { ...((dd.notes.compositions || {})[k] || {}), m } }; });
      saveStore();
      return k;
    }, CM);
    for (let i = 0; i < 20 && !JSON.stringify(sql(`SELECT data FROM classes WHERE id = '${CM}'`)).includes('\\"compositions\\"'); i++) await p.waitForTimeout(1000);
    // 2. La classe : les cartes de l'espace
    await aller(`/classe/${CM}`, "#carteLeconSn"); await haut(`a[href="#/classe/${CM}/notes"]`, 240); await cap("02-classe");
    await haut("#carteLectureSn", 200); await cap("03-classe-fiches");
    // 3. Notes et moyennes
    await aller(`/classe/${CM}/notes`, ".compo-carte"); await cap("04-notes");
    await aller(`/classe/${CM}/notes/${k}`, ".tabs"); await cap("05-notes-saisie");
    await aller(`/classe/${CM}/notes/${k}/resultats`, ".tabs"); await cap("06-resultats");
    // 4. Fiche de leçon
    await aller(`/classe/${CM}/leconsn`, "#lnNouvelle"); await cap("07-lecons");
    await aller(`/classe/${CM}/leconsn/lnsn1`, "[data-k=objet]"); await cap("08-lecon-saisie");
    await haut("h2.part", 80); await cap("09-lecon-plan");
    await aller(`/classe/${CM}/leconsn/lnsn1/imprimer`, ".ln-fiche"); await cap("10-lecon-imprimer");
    await a4(".ln-fiche", "11-lecon-a4");
    // 5. Fiche de lecture CI-CP
    await aller(`/classe/${CI}/lecture`, "#lsNouvelle"); await cap("12-lectures");
    await aller(`/classe/${CI}/lecture/lssn1`, "[data-k=son]"); await cap("13-lecture-saisie");
    await aller(`/classe/${CI}/lecture/lssn1/imprimer`, ".ls-fiche");
    await p.click("#print"); await p.waitForFunction(() => !document.body.classList.contains("print-locked"), null, { timeout: 15000 }); await p.waitForTimeout(800);
    await a4(".ls-fiche", "14-lecture-a4");
    await ctx.close();
    console.log("ok");
  } finally {
    menage(); await nav.close();
  }
})().catch((e) => { console.error(e); process.exit(1); });
