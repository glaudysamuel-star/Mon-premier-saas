// Fichéo — Notes et moyennes (CP1 à CM2).
// Deux barèmes au choix, du CE1 au CM2 (onglets « Barème officiel » et « Mon barème » de la carte Barème) :
//  - le barème officiel : BAREMES ci-dessous (repris de l'étude du concurrent, ETUDE_CONCURRENT.md, section 1) ;
//    les anciens réglages de maximums (d.notes.max) restent pris en compte ;
//  - mon barème (d.notes.bareme = "perso", d.notes.perso = { matieres, max, sur }) : l'enseignant choisit ses matières,
//    le maximum de chacune et la note de la moyenne (sur 10 ou sur 20), pour toutes les compositions.
// Le diviseur suit : total des maximums ÷ note de référence. Au CP, seulement le barème officiel.
// Copie du calcul dans src/synthese.js (bareme, persoDe) : à modifier aux deux endroits.
// Les notes sont rangées dans le document de la classe (d.notes), synchronisées et disponibles hors ligne.

const MATIERES = { // [nom à l'écran, colonne des fiches, colonne du modèle officiel CM2]
  graphisme: ["Graphisme", "Graphisme"], discr_visuelle: ["Discrimination visuelle", "Discrim. visuelle"], maths: ["Mathématiques", "Math", "MATH"],
  edhc: ["EDHC", "EDHC"], dessin: ["AEC", "AEC"], poes_chant: ["Poésie-chant", "Poésie Chant"], ecriture: ["Écriture", "Ecriture"],
  copie: ["Copie", "Copie"], exp_ecrite: ["Expression écrite", "Exp Ecrite"], dictee: ["Dictée", "Dictée", "ORTH"], lecture: ["Lecture", "Lect"],
  exp_texte: ["Exploitation de texte", "Exploit. de texte", "E.T"], eveil_milieu: ["Éveil au milieu", "Eveil au milieu", "AEM"], eps: ["EPS", "EPS", "EPS"],
};
const CP_DEBUT = ["graphisme", "dessin", "edhc", "maths", "poes_chant"]; // CP1, évaluation 1 (sans discrimination visuelle)
const CP_SUITE = ["dictee", "ecriture", "copie", "exp_ecrite", "dessin", "edhc", "maths", "lecture", "poes_chant"]; // ordre des fiches CP
const QUATRE = ["exp_texte", "eveil_milieu", "dictee", "maths"];
const CE = [...QUATRE, "lecture", "poes_chant"]; // CE1 et CE2 : les quatre matières + lecture et poésie-chant // ordre des fiches CE, CM1 et du modèle officiel CM2
// sur : note de référence de la moyenne ; matieres(c) : matières de la composition c ; max : maximum par défaut de chaque matière
const BAREMES = {
  CP1: { sur: 10, matieres: (c) => (c === 1 ? CP_DEBUT : CP_SUITE), max: {}, reglable: false, monBareme: true },
  CP2: { sur: 10, matieres: () => CP_SUITE, max: {}, reglable: false, monBareme: true },
  CE1: { sur: 10, matieres: () => CE, max: { exp_texte: 30, eveil_milieu: 30, dictee: 10, maths: 30, lecture: 10, poes_chant: 10 }, reglable: true },
  CE2: { sur: 10, matieres: () => CE, max: { exp_texte: 30, eveil_milieu: 30, dictee: 10, maths: 30, lecture: 10, poes_chant: 10 }, reglable: true },
  CM1: { sur: 20, matieres: () => QUATRE, max: { exp_texte: 50, dictee: 20, eveil_milieu: 50, maths: 50 }, reglable: true },
  CM2: { sur: 20, matieres: (c) => (c >= 3 ? [...QUATRE, "eps"] : QUATRE), max: { exp_texte: 50, dictee: 20, eveil_milieu: 50, maths: 50, eps: 10 }, reglable: true, sansBilan: true },
};
const COMPOS = [1, 2, 3, 4];
// Togo (demande du propriétaire, 02/01/2027) : l'année compte 3 trimestres (calendrier 2026-2027 du ministère) ; moyenne annuelle = moyenne des trimestres faits
const paysTg = () => typeof state !== "undefined" && state.user?.pays === "TG";
const compos = () => (paysTg() ? [1, 2, 3] : COMPOS);
// Togo, CM2 : 2 examens blancs du CEPD en plus des trimestres (périodes 5 et 6 ; hors moyenne annuelle et bulletins)
const EB_TG = [5, 6];
const ebTg = (d) => paysTg() && niveauClasse(d) === "CM2";
const motEval = (pl = false) => (paysTg() ? (pl ? "trimestres" : "trimestre") : (pl ? "évaluations" : "évaluation"));
// Mon barème : matières au choix (dans l'ordre des fiches), maximums proposés, moyenne sur 10 ou sur 20
const PERSO_MATIERES = [...CE, "eps"];
const PERSO_CP = ["graphisme", ...CP_SUITE]; // « Mon barème » au CP : matières du CP (demande d'enseignants : chaque matière sur 15, par exemple)
const persoListe = (niv) => (/^CP/.test(niv) ? PERSO_CP : PERSO_MATIERES);
const PERSO_MAX = [5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 60, 70, 80, 90, 100];
// Matières libres (Burkina Faso) : d.notes.perso.libres = [{ id: "l1", nom: "Calcul", max: 20 }, …] ; nom et maximum écrits par l'enseignant
const LIBRE_ID = /^l\d{1,2}$/, LIBRES_MAX = 15;
function libresDe(p) {
  const vus = new Set();
  return p.libres.filter((x) => x && typeof x === "object" && LIBRE_ID.test(x.id) && !vus.has(x.id) && vus.add(x.id)
    && typeof x.nom === "string" && x.nom.trim() && Number.isInteger(x.max) && x.max >= 1 && x.max <= 200).slice(0, LIBRES_MAX);
}
function persoDe(d) {
  const n = d.notes && typeof d.notes === "object" ? d.notes : {}, p = n.perso;
  if (n.bareme !== "perso" || !p || typeof p !== "object") return null;
  if (Array.isArray(p.libres)) {
    const l = libresDe(p);
    if (!l.length) return null;
    return { matieres: l.map((x) => x.id), max: Object.fromEntries(l.map((x) => [x.id, x.max])), sur: p.sur === 10 ? 10 : 20,
      noms: Object.fromEntries(l.map((x) => [x.id, x.nom.replace(/\s+/g, " ").trim().slice(0, 30)])) };
  }
  if (!Array.isArray(p.matieres)) return null;
  const matieres = persoListe(niveauClasse(d)).filter((id) => p.matieres.includes(id)), max = p.max && typeof p.max === "object" ? p.max : {};
  if (!matieres.length) return null;
  return { matieres, max: Object.fromEntries(matieres.map((id) => [id, Number.isInteger(max[id]) && max[id] >= 1 && max[id] <= 200 ? max[id] : 20])), sur: p.sur === 10 ? 10 : 20 };
}
const paysBf = () => typeof state !== "undefined" && !!PAYS_INFO[state.user?.pays]; // hors Côte d'Ivoire : notes et moyennes d'abord
// Ce qui change d'un pays à l'autre (Bénin ajouté le 28/12/2026) : nom, en-tête des fiches, circonscription, région
const PAYS_INFO = {
  BF: { nom: "Burkina Faso", au: "Au Burkina Faso", ent: "BURKINA FASO", devise: "La Patrie ou la Mort, nous Vaincrons", circ: "CEB", circLong: "CEB (circonscription d’éducation de base)", region: "Région", tel: "70 12 34 56", circMot: "CEB", circPh: "Nom de votre CEB", votreCirc: "Votre CEB" },
  BJ: { nom: "Bénin", au: "Au Bénin", ent: "RÉPUBLIQUE DU BÉNIN", devise: "Fraternité – Justice – Travail", circ: "CS", circLong: "Circonscription scolaire (CS)", region: "Département", tel: "01 97 12 34 56", circMot: "Circonscription scolaire", circPh: "Nom de votre circonscription scolaire", votreCirc: "Votre circonscription scolaire (CS)" },
  // Gabon (29/12/2026) : devise de la République ; le primaire est organisé en circonscriptions (inspection pédagogique) dans les provinces.
  // En-tête à faire vérifier par des enseignants gabonais (aucun modèle reçu).
  // Mali, Sénégal, Cameroun, Togo, Niger (29/12/2026) : nom officiel et devise de chaque République ; circonscription du primaire
  // (Mali : CAP ; Sénégal : IEF ; Cameroun : inspection d'arrondissement ; Togo : IEPP ; Niger : inspection). À faire vérifier par des enseignants de chaque pays.
  ML: { nom: "Mali", au: "Au Mali", ent: "RÉPUBLIQUE DU MALI", devise: "Un Peuple – Un But – Une Foi", circ: "CAP", circLong: "CAP (centre d’animation pédagogique)", region: "Académie d’enseignement", tel: "76 12 34 56", circMot: "CAP", circPh: "Nom de votre CAP", votreCirc: "Votre CAP (centre d’animation pédagogique)" },
  SN: { nom: "Sénégal", au: "Au Sénégal", ent: "RÉPUBLIQUE DU SÉNÉGAL", devise: "Un Peuple – Un But – Une Foi", circ: "IEF", circLong: "IEF (inspection de l’éducation et de la formation)", region: "Inspection d’académie", tel: "77 123 45 67", circMot: "IEF", circPh: "Nom de votre IEF", votreCirc: "Votre IEF (inspection de l’éducation et de la formation)" },
  CM: { nom: "Cameroun", au: "Au Cameroun", ent: "RÉPUBLIQUE DU CAMEROUN", devise: "Paix – Travail – Patrie", circ: "IAEB", circLong: "Inspection d’arrondissement de l’éducation de base", region: "Région", tel: "6 77 12 34 56", circMot: "Inspection d’arrondissement", circPh: "Nom de votre arrondissement", votreCirc: "Votre inspection d’arrondissement" },
  TG: { nom: "Togo", au: "Au Togo", ent: "RÉPUBLIQUE TOGOLAISE", devise: "Travail – Liberté – Patrie", circ: "IEPP", circLong: "Inspection (IEPP)", region: "DRE", tel: "90 12 34 56", circMot: "Inspection", circPh: "Nom de votre inspection", votreCirc: "Votre inspection (IEPP)" },
  NE: { nom: "Niger", au: "Au Niger", ent: "RÉPUBLIQUE DU NIGER", devise: "Fraternité – Travail – Progrès", circ: "INSPECTION", circLong: "Inspection pédagogique", region: "Région", tel: "96 12 34 56", circMot: "Inspection", circPh: "Nom de votre inspection", votreCirc: "Votre inspection" },
  GA: { nom: "Gabon", au: "Au Gabon", ent: "RÉPUBLIQUE GABONAISE", devise: "Union – Travail – Justice", circ: "CIRCONSCRIPTION", circLong: "Circonscription (inspection pédagogique)", region: "Province", tel: "077 12 34 56", circMot: "Circonscription", circPh: "Nom de votre circonscription", votreCirc: "Votre circonscription" },
};
// Choix du pays à l'inscription, avec le drapeau (demande du propriétaire, 29/12/2026)
const PAYS_CHOIX = [["CI", "Côte d’Ivoire", "🇨🇮"], ["BF", "Burkina Faso", "🇧🇫"], ["BJ", "Bénin", "🇧🇯"], ["GA", "Gabon", "🇬🇦"], ["ML", "Mali", "🇲🇱"],
  ["SN", "Sénégal", "🇸🇳"], ["CM", "Cameroun", "🇨🇲"], ["TG", "Togo", "🇹🇬"], ["NE", "Niger", "🇳🇪"]];
const infoPays = (p = typeof state !== "undefined" ? state.user?.pays : null) => PAYS_INFO[p] || PAYS_INFO.BF;
const libelleCompo = (niv, c, court = false) => paysTg() && c >= 5 ? (court ? `Ex. blanc ${c - 4}` : `Examen blanc ${c - 4} du CEPD`) : paysTg() ? (court ? `Trim. ${c}` : `${c === 1 ? "1er" : c + "e"} trimestre`) : niv === "CM2" && c >= 3 && !paysBf()
  ? (court ? `Ex. blanc ${c - 2}` : `Examen blanc ${c - 2}`) : (court ? `Éval. ${c}` : `Évaluation ${c}`);
const arrondi = (x) => Math.round((x + 1e-9) * 100) / 100;
const nombreFr = (x, dec = 2) => (x == null ? "—" : x.toFixed(dec).replace(".", ","));
const noteFr = (x) => (x == null ? "" : String(arrondi(x)).replace(".", ",")); // 30,5 et non 30,50 ; 12 et non 12,00

function notesDe(d) {
  if (!d.notes || typeof d.notes !== "object") d.notes = {};
  d.notes.compositions = d.notes.compositions || {};
  return d.notes;
}
// Barème effectif d'une composition : matières (avec maximum), note de référence, diviseur, seuil d'admission
function bareme(d, c) {
  const niv = niveauClasse(d), b = BAREMES[niv];
  if (!b) return null;
  const p0 = persoDe(d), perso = p0 && (b.reglable || b.monBareme || p0.noms) ? p0 : null, libre = !!(perso && perso.noms);
  const reglage = (d.notes && d.notes.max) || {};
  const ids = perso ? perso.matieres : b.matieres(c), sur = perso ? perso.sur : b.sur;
  const matieres = ids.map((id) => ({ id, nom: libre ? perso.noms[id] : MATIERES[id][0], fiche: libre ? perso.noms[id] : MATIERES[id][1], officiel: libre ? perso.noms[id] : MATIERES[id][2] || MATIERES[id][1],
    max: perso ? perso.max[id] : b.reglable && Number(reglage[id]) > 0 ? Number(reglage[id]) : b.max[id] || b.sur }));
  const totalMax = matieres.reduce((s, m) => s + m.max, 0);
  return { niveau: niv, sur, seuil: sur / 2, matieres, totalMax, diviseur: totalMax / sur, reglable: b.reglable, perso: !!perso, libre, sansBilan: !!b.sansBilan && !libre };
}
// Appréciation selon la note de référence (10 ou 20)
function appreciation(moy, sur) {
  if (moy == null) return "";
  const t = sur === 10 ? [5, 6.5, 7.5, 9] : [10, 12, 15, 17.5];
  return moy < t[0] ? "Insuffisant" : moy < t[1] ? "Passable" : moy < t[2] ? "Assez bien" : moy < t[3] ? "Bien" : "Excellent";
}
// Lit une note tapée (« 7,5 » ou « 7.5 ») : nombre valide, "" (vide) ou null (invalide)
function lireNote(txt, max) {
  const t = String(txt ?? "").trim().replace(",", ".");
  if (t === "") return "";
  if (!/^\d{1,3}(\.\d{1,2})?$/.test(t)) return null;
  const n = Number(t);
  return n >= 0 && n <= max ? n : null;
}
// Rangs avec ex aequo : deux élèves à 7,50 sont 3e tous les deux, le suivant est 5e
function classer(lignes, cle) {
  const classes = lignes.filter((l) => l[cle] != null).sort((a, b) => b[cle] - a[cle]);
  classes.forEach((l, i) => {
    l.rang = i > 0 && classes[i - 1][cle] === l[cle] ? classes[i - 1].rang : i + 1;
  });
  classes.forEach((l) => { l.exaequo = classes.filter((x) => x.rang === l.rang).length > 1; });
}
const rangTexte = (l) => (l.rang == null ? "" : (l.rang === 1 ? (l.e.sexe === "F" ? "1re" : "1er") : l.rang + "e") + (l.exaequo ? " ex" : ""));

// Résultats d'une composition : une ligne par élève + statistiques
function resultatsCompo(d, c) {
  const b = bareme(d, c);
  const compo = notesDe(d).compositions[c] || {};
  const absents = new Set(compo.absents || []);
  const lignes = (d.eleves || []).map((e, i) => {
    const notes = b.matieres.map((m) => { const v = compo.m && compo.m[m.id] ? compo.m[m.id][e.id] : undefined; return typeof v === "number" ? v : null; });
    const saisies = notes.filter((v) => v != null).length, absent = absents.has(e.id);
    const complet = !absent && saisies === b.matieres.length;
    const total = saisies ? arrondi(notes.reduce((s, v) => s + (v || 0), 0)) : null;
    const moyenne = complet ? arrondi(total / b.diviseur) : null;
    return { e, n: i + 1, notes, saisies, absent, complet, total, moyenne, appreciation: appreciation(moyenne, b.sur), admis: moyenne != null && moyenne >= b.seuil };
  });
  classer(lignes, "moyenne");
  return { b, lignes, stats: statistiques(lignes, "moyenne", b.seuil) };
}
function statistiques(lignes, cle, seuil) {
  const cl = lignes.filter((l) => l[cle] != null), moys = cl.map((l) => l[cle]);
  const admis = cl.filter((l) => l[cle] >= seuil), compte = (l, s) => l.filter((x) => x.e.sexe === s).length;
  return {
    effectif: lignes.length, effG: compte(lignes, "G"), effF: compte(lignes, "F"), classes: cl.length, absents: lignes.filter((l) => l.absent).length,
    moyenne: moys.length ? arrondi(moys.reduce((s, x) => s + x, 0) / moys.length) : null,
    forte: moys.length ? Math.max(...moys) : null, faible: moys.length ? Math.min(...moys) : null,
    admis: admis.length, admisG: compte(admis, "G"), admisF: compte(admis, "F"),
    taux: cl.length ? arrondi((admis.length / cl.length) * 100) : null,
  };
}
// Bilan annuel. « officielle » : (moyenne des compositions 1 à 3 + composition 4 × 2) ÷ 3 ; « iepp » : (C1 + C2 + C3 + C4 × 2) ÷ 5 (sur les compositions faites) ;
// « moyenne » : moyenne simple des compositions faites (par défaut avec les matières libres du Burkina Faso)
const FORMULES = ["officielle", "iepp", "moyenne"];
function bilanAnnuel(d) {
  const parCompo = compos().map((c) => resultatsCompo(d, c));
  const b = parCompo[parCompo.length - 1].b;
  const formule = paysTg() ? "moyenne" : FORMULES.includes(notesDe(d).formule) ? notesDe(d).formule : b.libre ? "moyenne" : "officielle";
  const lignes = (d.eleves || []).map((e, i) => {
    const moys = parCompo.map((r) => r.lignes[i].moyenne), abs = parCompo.map((r) => r.lignes[i].absent);
    let annuelle = null;
    if (formule === "officielle") {
      const avant = moys.slice(0, 3).filter((x) => x != null);
      if (moys[3] != null && avant.length) annuelle = arrondi((avant.reduce((s, x) => s + x, 0) / avant.length + moys[3] * 2) / 3);
    } else if (formule === "moyenne") {
      const faites = moys.filter((x) => x != null);
      if (faites.length) annuelle = arrondi(faites.reduce((s, x) => s + x, 0) / faites.length);
    } else {
      const poids = moys.map((x, k) => (x == null ? 0 : k === 3 ? 2 : 1)), p = poids.reduce((s, x) => s + x, 0);
      if (p) annuelle = arrondi(moys.reduce((s, x, k) => s + (x || 0) * poids[k], 0) / p);
    }
    return { e, n: i + 1, moys, abs, annuelle, admis: annuelle != null && annuelle >= b.seuil, decision: annuelle == null ? "" : annuelle >= b.seuil ? "Admis" : "Refusé" };
  });
  classer(lignes, "annuelle");
  return { b, formule, lignes, stats: statistiques(lignes, "annuelle", b.seuil) };
}

// ---------- Fin d'année (version 3, étape 3) : la décision de chaque élève ----------
// d.notes.finAnnee = { idÉlève: "admis" | "redouble" | "abandon" | "exclu" } : seulement les choix de l'enseignant.
// Sans choix : du CP1 au CM1, la moyenne annuelle décide (admis ou redouble) ; au CM2, rien (l'enseignant reporte le CEPE).
// Copie dans src/synthese.js (decisionsFin, comptesFin) : à modifier aux deux endroits.
const DECISIONS = { admis: "Admis", redouble: "Redouble", abandon: "Abandon", exclu: "Exclu" };
function decisionsFin(d) {
  const b = BAREMES[niveauClasse(d)];
  const fa = d.notes && d.notes.finAnnee, choix = fa && typeof fa === "object" ? fa : {};
  const auto = new Map();
  if (b && !bareme(d, 4).sansBilan) bilanAnnuel(d).lignes.forEach((l) => { if (l.annuelle != null) auto.set(l.e.id, l.admis ? "admis" : "redouble"); });
  return (d.eleves || []).map((e) => {
    const a = auto.get(e.id) || "", c = Object.prototype.hasOwnProperty.call(DECISIONS, choix[e.id]) ? choix[e.id] : "";
    return { e, auto: a, choisi: !!c, decision: c || a };
  });
}
// Comptes du bilan de fin d'année : présents = effectif − abandons ; admis, redoublants et exclus parmi les présents
function comptesFin(lignes) {
  const par = (s) => {
    const l = s ? lignes.filter((x) => x.e.sexe === s) : lignes, n = (k) => l.filter((x) => x.decision === k).length;
    return { effectif: l.length, abandons: n("abandon"), presents: l.length - n("abandon"), admis: n("admis"), redoublants: n("redouble"), exclus: n("exclu"), nonDecides: n("") };
  };
  return { G: par("G"), F: par("F"), T: par(null) };
}

// ---------- Écrans ----------
const parNom = (eleves) => [...(eleves || [])].sort((a, b) => String(a.nom || "").localeCompare(String(b.nom || ""), "fr", { sensitivity: "base" }));
function enTeteNotes(id, titre, retour, sous = "") {
  return `<a href="${retour}" class="btn btn-text back">${ic("back")} ${retour.endsWith("/notes") ? "Notes et moyennes" : "Ma classe"}</a>
    <div class="page-head"><div><h1>${titre}</h1>${sous ? `<p class="muted">${sous}</p>` : ""}</div></div>`;
}
function renderNotesHome(id) {
  const c = state.store.classes[id];
  if (!c || c.deleted) { location.hash = "#/"; return; }
  const d = c.data, niv = niveauClasse(d);
  if (!BAREMES[niv]) {
    setView(`${enTeteNotes(id, "Notes et moyennes", `#/classe/${id}`)}
      <section class="card"><h2>Quel est le niveau de la classe ?</h2><p class="muted" style="margin:6px 0 14px">Il fixe les matières et le barème.</p>
      <div class="levels">${NIVEAUX.map((n) => `<button class="level" data-niv="${n}" aria-pressed="false">${n}</button>`).join("")}</div></section>`);
    view.querySelectorAll("[data-niv]").forEach((bt) => (bt.onclick = () => { update(id, (dd) => { dd.niveau = bt.dataset.niv; }); renderNotesHome(id); }));
    return;
  }
  if (matieresParDefaut(id)) return renderNotesHome(id);
  const b1 = bareme(d, 1), parDefaut = paysBf() && b1.libre && d.notes.perso.defaut === true;
  const carteK = (k) => {
    const r = resultatsCompo(d, k), total = r.lignes.length * r.b.matieres.length, saisies = r.lignes.reduce((s, l) => s + (l.absent ? r.b.matieres.length : l.saisies), 0);
    const fini = total && saisies === total;
    return `<a class="card class-card compo-carte" href="#/classe/${id}/notes/${k}">
      <span class="badge ${fini ? "" : "mango"}">${fini ? ic("check") : `<b class="num">${k >= 5 ? k - 4 : k}</b>`}</span>
      <span class="grow"><h2>${libelleCompo(niv, k)}</h2>
        <span class="muted">${saisies ? `${r.stats.classes} élève${r.stats.classes > 1 ? "s" : ""} classé${r.stats.classes > 1 ? "s" : ""}${r.stats.moyenne != null ? ` · moyenne de la classe ${nombreFr(r.stats.moyenne)}` : ""}` : "Pas encore de notes"}</span>
        ${total ? `<span class="meter"><span style="--w:${Math.round((saisies / total) * 100)}%"></span></span>` : ""}</span>
      ${ic("chev", "ic chev")}</a>`;
  };
  const cartes = compos().map(carteK).join("");
  const examensBlancs = ebTg(d) ? `<h2 class="part">Examens blancs du CEPD</h2>${EB_TG.map(carteK).join("")}<p class="muted small" style="margin:-4px 4px 16px">Ils préparent le CEPD : ils ne comptent pas dans la moyenne annuelle.</p>` : "";
  setView(`${enTeteNotes(id, "Notes et moyennes", `#/classe/${id}`, `${esc(d.classe || niv)} · notes sur ${b1.sur} · admis à partir de ${b1.seuil}${b1.perso ? " · mon barème" : ""}`)}
    ${(d.eleves || []).length ? "" : `<div class="alert alert-info">Ajoutez d’abord vos élèves dans <a href="#/classe/${id}">Ma classe</a>.</div>`}
    ${parDefaut ? `<div class="alert alert-info" id="matDefaut">Vos matières sont déjà prêtes : vous pouvez saisir vos notes tout de suite. Pour renommer une matière, changer une note maximale ou en ajouter une, touchez la carte « Mes matières », en bas de la page.</div>` : ""}
    ${cartes}
    ${examensBlancs}
    ${paysBf() ? `<section class="card" id="ecrireFicheo"><div class="card-head"><span class="badge mango">${ic("phone")}</span><h2>Écrivez à Fichéo</h2></div>
      <p class="muted small" style="margin:-6px 0 12px">Fichéo se construit avec les enseignants ${infoPays().au.replace(/^Au/, "du")}. Envoyez-nous la photo d’une fiche que vous utilisez, le nom de vos matières ou toute autre idée : nous l’ajouterons.</p>
      <a class="btn btn-accent btn-block" target="_blank" rel="noopener" href="${waLien(`Bonjour Fichéo, je suis enseignant ${infoPays().au.replace(/^Au/, "au")}. Voici ce que je voudrais :`)}">Écrire sur WhatsApp</a></section>` : ""}
    ${b1.sansBilan ? `<p class="muted small" style="margin:4px 4px 16px">Au CM2, pas de bilan annuel : les examens blancs préparent le CEPE.</p>`
      : `<a class="card class-card" href="#/classe/${id}/notes/bilan"><span class="badge orange">${ic("chart")}</span>
        <span class="grow"><h2>Bilan annuel</h2><span class="muted">Moyenne annuelle, rang et décision : admis ou refusé.</span></span>${ic("chev", "ic chev")}</a>`}
    <a class="card class-card" href="#/classe/${id}/bulletins" id="bulletins"><span class="badge">${ic("print")}</span>
        <span class="grow"><h2>Bulletins de notes</h2><span class="muted">Un bulletin par élève pour chaque ${motEval()}, et le bulletin de fin d’année.</span></span>${ic("chev", "ic chev")}</a>
    ${(() => { const f = comptesFin(decisionsFin(d)).T; return `<a class="card class-card" href="#/classe/${id}/notes/fin"><span class="badge mango">${ic("check")}</span>
        <span class="grow"><h2>Fin d’année</h2><span class="muted">${f.effectif && !f.nonDecides ? `${f.admis} admis · ${f.redoublants} redoublant${f.redoublants > 1 ? "s" : ""} · ${f.abandons} abandon${f.abandons > 1 ? "s" : ""}` : "Admis, redoublants, abandons et exclus : pour le bilan de l’école."}</span></span>${ic("chev", "ic chev")}</a>`; })()}
    <section class="card" id="carteBareme"></section>
    ${niv === "CM2" && !b1.libre ? `<section class="card"><div class="card-head"><span class="badge mango">${ic("phone")}</span><h2>Fiche officielle du CM2</h2></div>
      <p class="muted small" style="margin:-6px 0 10px">Ces informations de votre IEPP s’impriment dans l’en-tête et dans le bandeau bleu. Facultatif.</p>
      <label class="field"><span>Secteur pédagogique</span><input class="input" data-cel="secteur" placeholder="Ex. Boudoukou" value="${esc(d.secteur)}"></label>
      <label class="field"><span>Contact de la cellule des évaluations</span><input class="input" data-cel="celluleContact" maxlength="60" placeholder="Ex. M. KOUAMÉ Jean" value="${esc(d.celluleContact)}"></label>
      <label class="field"><span>Téléphone de la cellule</span><input class="input num" data-cel="celluleTel" inputmode="tel" maxlength="20" placeholder="Ex. 07 00 00 00 00" value="${esc(d.celluleTel)}"></label>
      <label class="field"><span>E-mail de la cellule</span><input class="input" data-cel="celluleEmail" type="email" maxlength="80" value="${esc(d.celluleEmail)}"></label></section>` : ""}`);
  view.querySelectorAll("[data-cel]").forEach((i) => i.addEventListener("input", () => update(id, (dd) => { dd[i.dataset.cel] = i.value.trim(); })));
  carteBareme(id);
}

// Carte « Barème » : deux onglets, « Barème officiel » et « Mon barème » (CP1 à CM2 ; au CP, avec les matières du CP).
const ONGLET_BAREME = "ficheo:bareme:onglet:";
function carteBareme(id) {
  const zone = $("#carteBareme");
  if (!zone) return;
  const d = state.store.classes[id].data, niv = niveauClasse(d), b = BAREMES[niv], actif = bareme(d, 1);
  if (paysBf()) return carteBaremeLibre(id, zone, d, actif);
  const officiel = bareme({ ...d, notes: { ...(d.notes || {}), bareme: "" } }, 1);
  const div = (x) => nombreFr(arrondi(x), x % 1 ? 2 : 0);
  const legacy = b.reglable && d.notes && d.notes.max && Object.entries(d.notes.max).some(([k, v]) => Number(v) > 0 && Number(v) !== b.max[k]);
  const listeOfficiel = `<p class="muted small" style="margin:0 0 8px">Moyenne sur ${officiel.sur} = total ÷ ${div(officiel.diviseur)}${niv === "CP1" ? " (évaluation 1 : 5 matières, puis 9)" : niv === "CM2" ? " (examens blancs : EPS en plus)" : ""}</p>
    ${officiel.matieres.map((m) => `<div class="kv"><span>${m.nom}</span><b class="num">/ ${m.max}</b></div>`).join("")}
    <div class="kv"><span><b>Total</b></span><b class="num">/ ${officiel.totalMax}</b></div>`;
  if (!b.reglable && !b.monBareme) {
    zone.innerHTML = `<div class="card-head"><span class="badge">${ic("edit")}</span><h2>Barème officiel</h2></div>${listeOfficiel}
      <p class="muted small" style="margin-top:8px">Au CP, le barème officiel s’applique.</p>`;
    return;
  }
  let onglet = sessionStorage.getItem(ONGLET_BAREME + id) || (actif.perso ? "perso" : "officiel");
  const rendre = () => {
    const tabs = `<div class="seg" role="tablist"><button type="button" role="tab" data-ong="officiel" class="${onglet === "officiel" ? "on" : ""}" aria-selected="${onglet === "officiel"}">Barème officiel</button>
      <button type="button" role="tab" data-ong="perso" class="${onglet === "perso" ? "on" : ""}" aria-selected="${onglet === "perso"}">Mon barème</button></div>`;
    const etat = `<p class="small" style="margin:0 0 10px">${actif.perso ? `<b class="txt-accent">Utilisé : mon barème</b> (total sur ${actif.totalMax}, moyenne sur ${actif.sur})` : `<b class="txt-accent">Utilisé : barème officiel</b>`}</p>`;
    let corps;
    if (onglet === "officiel") {
      corps = listeOfficiel + (legacy && !actif.perso ? `<p class="muted small" style="margin-top:8px">Vos anciens maximums modifiés sont encore utilisés.</p><button class="btn btn-ghost btn-sm" id="barRaz" style="margin-top:6px">Reprendre les maximums officiels</button>` : "")
        + (actif.perso ? `<button class="btn btn-accent btn-block" id="barOfficiel" style="margin-top:12px">Utiliser le barème officiel</button>` : "");
    } else corps = formPerso();
    zone.innerHTML = `<div class="card-head"><span class="badge">${ic("edit")}</span><h2>Barème des compositions</h2></div>${tabs}${etat}${corps}`;
    zone.querySelectorAll("[data-ong]").forEach((bt) => (bt.onclick = () => { onglet = bt.dataset.ong; sessionStorage.setItem(ONGLET_BAREME + id, onglet); rendre(); }));
    const raz = $("#barRaz", zone);
    if (raz) raz.onclick = () => { update(id, (dd) => { delete notesDe(dd).max; }); toast("Barème officiel repris."); renderNotesHome(id); };
    const bo = $("#barOfficiel", zone);
    if (bo) bo.onclick = () => { update(id, (dd) => { notesDe(dd).bareme = "officiel"; }); toast("Le barème officiel est utilisé."); renderNotesHome(id); };
    if (onglet === "perso") brancherPerso();
  };
  // Point de départ du formulaire : mon barème enregistré, sinon le barème officiel
  const cp = /^CP/.test(niv), liste = persoListe(niv);
  const enreg = d.notes && d.notes.perso && typeof d.notes.perso === "object" ? persoDe({ niveau: niv, notes: { bareme: "perso", perso: d.notes.perso } }) : null;
  const depart = enreg || { matieres: officiel.matieres.map((m) => m.id).filter((x) => liste.includes(x)), max: Object.fromEntries(officiel.matieres.map((m) => [m.id, m.max])), sur: officiel.sur };
  function formPerso() {
    const opts = (v) => [...new Set([...PERSO_MAX, v])].sort((x, y) => x - y).map((n) => `<option value="${n}" ${n === v ? "selected" : ""}>/ ${n}</option>`).join("");
    return `<p class="muted small" style="margin:0 0 10px">Cochez les matières de vos compositions et choisissez le maximum de chacune. Il s’applique aux 4 compositions, au bilan annuel et aux bulletins.</p>
      ${cp ? "" : `<button type="button" class="btn btn-ghost btn-sm" id="barModele" style="margin-bottom:10px">Remplir : 4 matières (${niv.startsWith("CM") ? "50, 50, 50, 20" : "40, 40, 40, 20"})</button>`}
      ${liste.map((m) => { const on = depart.matieres.includes(m), v = depart.max[m] || (cp ? 10 : m === "dictee" ? 20 : m === "lecture" || m === "poes_chant" || m === "eps" ? 10 : 40);
        return `<div class="kv perso-mat"><label class="check" style="margin:0"><input type="checkbox" data-pm="${m}" ${on ? "checked" : ""}><span>${MATIERES[m][0]}</span></label>
          <select class="input num" data-px="${m}" aria-label="Maximum en ${MATIERES[m][0]}" style="width:auto;min-width:92px" ${on ? "" : "disabled"}>${opts(v)}</select></div>`; }).join("")}
      <div class="field" style="margin-top:12px"><span>Moyenne sur</span><div class="seg" style="margin:6px 0 0"><button type="button" data-sur="10" class="${depart.sur === 10 ? "on" : ""}">10</button><button type="button" data-sur="20" class="${depart.sur === 20 ? "on" : ""}">20</button></div></div>
      <p class="small" id="barResume" style="margin:10px 0"></p><p class="muted small" id="barGarde"></p>
      <button class="btn btn-accent btn-block" id="barPerso">${actif.perso ? "Enregistrer mon barème" : "Utiliser mon barème"}</button>`;
  }
  function brancherPerso() {
    let sur = depart.sur;
    const lire = () => {
      const matieres = liste.filter((m) => $(`[data-pm="${m}"]`, zone).checked);
      return { matieres, max: Object.fromEntries(matieres.map((m) => [m, Number($(`[data-px="${m}"]`, zone).value)])), sur };
    };
    const maj = () => {
      const v = lire(), t = v.matieres.reduce((x, m) => x + v.max[m], 0);
      liste.forEach((m) => { $(`[data-px="${m}"]`, zone).disabled = !v.matieres.includes(m); });
      $("#barResume", zone).innerHTML = v.matieres.length ? `<b>Total sur ${t}</b> · moyenne sur ${sur} (total ÷ ${div(t / sur)}) · admis à partir de ${sur / 2}` : `<span class="txt-accent">Cochez au moins une matière.</span>`;
      const gardees = Object.keys((d.notes && d.notes.compositions && Object.values(d.notes.compositions).reduce((o, cp) => ({ ...o, ...((cp && cp.m) || {}) }), {})) || {})
        .filter((m) => liste.includes(m) && !v.matieres.includes(m) && Object.values(d.notes.compositions).some((cp) => cp && cp.m && cp.m[m] && Object.keys(cp.m[m]).length));
      $("#barGarde", zone).textContent = gardees.length ? `Les notes déjà saisies en ${gardees.map((m) => MATIERES[m][0]).join(", ")} sont gardées, mais ne comptent plus tant que la matière n’est pas cochée.` : "";
    };
    zone.querySelectorAll("[data-pm], [data-px]").forEach((i) => i.addEventListener("change", maj));
    zone.querySelectorAll("[data-sur]").forEach((bt) => (bt.onclick = () => { sur = Number(bt.dataset.sur); zone.querySelectorAll("[data-sur]").forEach((x) => x.classList.toggle("on", x === bt)); maj(); }));
    if (!cp) $("#barModele", zone).onclick = () => {
      const cm = niv.startsWith("CM"), mod = { exp_texte: cm ? 50 : 40, eveil_milieu: cm ? 50 : 40, maths: cm ? 50 : 40, dictee: 20 };
      liste.forEach((m) => { $(`[data-pm="${m}"]`, zone).checked = m in mod; if (m in mod) $(`[data-px="${m}"]`, zone).value = String(mod[m]); });
      sur = 20; zone.querySelectorAll("[data-sur]").forEach((x) => x.classList.toggle("on", x.dataset.sur === "20")); maj();
    };
    maj();
    $("#barPerso", zone).onclick = () => {
      const v = lire();
      if (!v.matieres.length) return toast("Cochez au moins une matière.");
      if (v.matieres.some((m) => !Number.isInteger(v.max[m]) || v.max[m] < 1 || v.max[m] > 200)) return toast("Choisissez le maximum de chaque matière cochée.");
      // Une note déjà saisie ne peut pas dépasser le nouveau maximum
      const trop = v.matieres.filter((m) => Object.values(notesDe(d).compositions).some((cp) => cp && cp.m && cp.m[m] && Object.values(cp.m[m]).some((x) => typeof x === "number" && x > v.max[m])));
      if (trop.length) return toast(`Des notes déjà saisies dépassent le nouveau maximum en ${trop.map((m) => MATIERES[m][0]).join(", ")}. Choisissez un maximum plus grand ou corrigez ces notes d’abord.`);
      update(id, (dd) => { const n = notesDe(dd); n.bareme = "perso"; n.perso = v; });
      toast("Mon barème est enregistré. Les moyennes sont recalculées."); renderNotesHome(id);
    };
  }
  rendre();
}

// Burkina Faso : l'enseignant écrit ses matières (nom et note maximale) et choisit la moyenne sur 10 ou sur 20
function carteBaremeLibre(id, zone, d, actif) {
  const p = d.notes && d.notes.perso && typeof d.notes.perso === "object" && Array.isArray(d.notes.perso.libres) ? d.notes.perso : null;
  let lignes = p ? libresDe(p).map((x) => ({ ...x })) : [], sur = p && p.sur === 10 ? 10 : 20;
  if (!lignes.length) lignes = [{ id: "", nom: "", max: 20 }, { id: "", nom: "", max: 20 }, { id: "", nom: "", max: 20 }];
  const opts = (v) => [...new Set([...PERSO_MAX, v])].sort((x, y) => x - y).map((n) => `<option value="${n}" ${n === v ? "selected" : ""}>/ ${n}</option>`).join("");
  const lire = () => lignes.forEach((l, i) => { l.nom = $(`[data-ln="${i}"]`, zone).value; l.max = Number($(`[data-lx="${i}"]`, zone).value); });
  const rendre = () => {
    zone.innerHTML = `<div class="card-head"><span class="badge">${ic("edit")}</span><h2>Mes matières</h2></div>
      ${actif.libre ? `<p class="small" style="margin:0 0 10px"><b class="txt-accent">Total sur ${actif.totalMax}, moyenne sur ${actif.sur}</b></p>` : ""}
      <p class="muted small" style="margin:0 0 10px">Écrivez chaque matière de vos compositions et sa note maximale. Elles servent aux 4 compositions, au bilan annuel et aux bulletins.</p>
      ${lignes.map((l, i) => `<div class="kv perso-mat"><input class="input" data-ln="${i}" maxlength="30" placeholder="Matière ${i + 1}" aria-label="Nom de la matière ${i + 1}" value="${esc(l.nom)}" style="flex:1;min-width:0">
        <select class="input num" data-lx="${i}" aria-label="Note maximale de la matière ${i + 1}" style="width:auto;min-width:88px">${opts(l.max)}</select>
        <button type="button" class="btn btn-text danger" data-lsup="${i}" aria-label="Retirer la matière ${i + 1}">${ic("trash")}</button></div>`).join("")}
      ${lignes.length < LIBRES_MAX ? `<button type="button" class="btn btn-ghost btn-sm" id="libAjout" style="margin-top:6px">${ic("plus")} Ajouter une matière</button>` : ""}
      <div class="field" style="margin-top:12px"><span>Moyenne sur</span><div class="seg" style="margin:6px 0 0"><button type="button" data-sur="10" class="${sur === 10 ? "on" : ""}">10</button><button type="button" data-sur="20" class="${sur === 20 ? "on" : ""}">20</button></div></div>
      <p class="small" id="libResume" style="margin:10px 0"></p>
      <button class="btn btn-accent btn-block" id="libEnreg">Enregistrer mes matières</button>`;
    const resume = () => { lire(); const ok = lignes.filter((l) => l.nom.trim()), t = ok.reduce((x, l) => x + l.max, 0);
      $("#libResume", zone).innerHTML = ok.length ? `<b>Total sur ${t}</b> · moyenne sur ${sur} · admis à partir de ${sur / 2}` : ""; };
    zone.querySelectorAll("[data-ln], [data-lx]").forEach((i) => i.addEventListener("input", resume));
    zone.querySelectorAll("[data-lsup]").forEach((bt) => (bt.onclick = () => { lire(); lignes.splice(Number(bt.dataset.lsup), 1); if (!lignes.length) lignes.push({ id: "", nom: "", max: 20 }); rendre(); }));
    const aj = $("#libAjout", zone);
    if (aj) aj.onclick = () => { lire(); lignes.push({ id: "", nom: "", max: 20 }); rendre(); $(`[data-ln="${lignes.length - 1}"]`, zone).focus(); };
    zone.querySelectorAll("[data-sur]").forEach((bt) => (bt.onclick = () => { lire(); sur = Number(bt.dataset.sur); rendre(); }));
    resume();
    $("#libEnreg", zone).onclick = () => {
      lire();
      const ok = lignes.map((l) => ({ ...l, nom: l.nom.replace(/\s+/g, " ").trim() })).filter((l) => l.nom);
      if (!ok.length) return toast("Écrivez au moins une matière.");
      if (ok.some((l) => /[<>{}]/.test(l.nom))) return toast("Le nom d’une matière ne peut pas contenir < > { }.");
      const noms = ok.map((l) => l.nom.toLowerCase());
      if (new Set(noms).size !== noms.length) return toast("Deux matières ont le même nom.");
      // Identifiant stable : une matière gardée garde ses notes ; une nouvelle reçoit un numéro jamais utilisé dans cette classe
      const compos = notesDe(d).compositions, utilises = new Set([...(p ? p.libres.map((x) => x && x.id) : []), ...Object.values(compos).flatMap((cp) => Object.keys((cp && cp.m) || {}))]);
      let n = 1;
      ok.forEach((l) => { if (!LIBRE_ID.test(l.id)) { while (utilises.has("l" + n)) n++; l.id = "l" + n; utilises.add(l.id); } });
      if (ok.length > 99) return;
      const trop = ok.filter((l) => Object.values(compos).some((cp) => cp && cp.m && cp.m[l.id] && Object.values(cp.m[l.id]).some((x) => typeof x === "number" && x > l.max)));
      if (trop.length) return toast(`Des notes déjà saisies dépassent la nouvelle note maximale en ${trop.map((l) => l.nom).join(", ")}. Choisissez un maximum plus grand ou corrigez ces notes d’abord.`);
      update(id, (dd) => { const nn = notesDe(dd); nn.bareme = "perso"; nn.perso = { libres: ok.map(({ id: i, nom, max }) => ({ id: i, nom, max })), sur }; });
      toast("Vos matières sont enregistrées."); renderNotesHome(id);
    };
  };
  rendre();
}

// Minuteur du passage automatique à la matière suivante (annulé à chaque nouvel écran)
let minuteurMatiere = 0;
function renderNotesCompo(id, k, mode) {
  clearTimeout(minuteurMatiere);
  const c = state.store.classes[id];
  if (!c || c.deleted) { location.hash = "#/"; return; }
  const d = c.data, niv = niveauClasse(d);
  if (!BAREMES[niv]) { location.hash = `#/classe/${id}/notes`; return; }
  const b = bareme(d, k), compo = notesDe(d).compositions[k] || {};
  const cleMat = `ficheo:notes:mat:${id}:${k}`;
  let mat = sessionStorage.getItem(cleMat);
  if (!b.matieres.some((m) => m.id === mat)) mat = b.matieres[0].id;
  if (k >= 5 && !ebTg(d)) { location.hash = `#/classe/${id}/notes`; return; }
  const periodes = k >= 5 ? EB_TG : compos();
  const onglets = `<nav class="tabs tabs4"${periodes.length !== 4 ? ` style="grid-template-columns:repeat(${periodes.length},1fr)"` : ""}>${periodes.map((x) => `<a class="tab" href="#/classe/${id}/notes/${x}${mode === "resultats" ? "/resultats" : ""}" aria-current="${x === k}">${libelleCompo(niv, x, true)}</a>`).join("")}</nav>`;
  const modes = `<div class="seg"><a href="#/classe/${id}/notes/${k}" aria-current="${mode !== "resultats"}">Saisir les notes</a><a href="#/classe/${id}/notes/${k}/resultats" aria-current="${mode === "resultats"}">Résultats</a></div>`;
  const head = `${enTeteNotes(id, libelleCompo(niv, k), `#/classe/${id}/notes`)}${onglets}
    <label class="field" style="max-width:240px"><span>Date ${paysTg() ? "de la composition" : "de l’évaluation"}</span><input class="input num" type="date" id="dateCompo" value="${esc(compo.date || "")}"></label>${modes}`;
  if (!(d.eleves || []).length) { setView(head + `<div class="alert alert-info">Ajoutez d’abord vos élèves dans <a href="#/classe/${id}">Ma classe</a>.</div>`); brancherDate(); return; }

  if (mode === "resultats") {
    const r = resultatsCompo(d, k), s = r.stats;
    const ordre = [...r.lignes].sort((a, b2) => (a.rang ?? 1e9) - (b2.rang ?? 1e9) || a.n - b2.n);
    const manque = manquants(d, k);
    setView(head + (manque.length ? alerteManquants(id, k, manque) : "") + `<section class="card"><div class="stats">
        <div class="stat"><b>${nombreFr(s.moyenne)}</b><span>moyenne de la classe</span></div>
        <div class="stat"><b>${s.admis}/${s.classes}</b><span>admis</span></div>
        <div class="stat"><b>${s.taux == null ? "—" : nombreFr(s.taux, s.taux % 1 ? 1 : 0) + "\u00a0%"}</b><span>de réussite</span></div></div>
        <ol class="resultats">${ordre.map((l) => `<li class="${l.moyenne == null ? "attente" : l.admis ? "ok" : "ko"}"><span class="rg num">${rangTexte(l) || "—"}</span>
          <span class="grow"><b>${esc(l.e.nom || "Sans nom")}</b><span class="muted small">${l.absent ? "Absent" : l.complet ? `Total ${noteFr(l.total)} / ${r.b.totalMax}` : `${l.saisies}/${r.b.matieres.length} notes`}</span></span>
          <span class="moy"><b class="num">${nombreFr(l.moyenne)}</b><span class="small">${l.appreciation}</span></span></li>`).join("")}</ol></section>
      <div class="row-actions"><a class="btn btn-accent" href="#/classe/${id}/notes/${k}/fiche">${ic("print")} Fiche de résultats</a>
        <button class="btn btn-ghost" id="exporter">Exporter (Excel)</button></div>`);
    brancherDate();
    $("#exporter").onclick = () => exporterNotes(id, k);
    return;
  }

  const m = b.matieres.find((x) => x.id === mat), absents = new Set(compo.absents || []);
  const valeur = (e) => { const v = compo.m && compo.m[mat] ? compo.m[mat][e.id] : undefined; return typeof v === "number" ? String(v).replace(".", ",") : ""; };
  const compte = (mid) => { const cp = notesDe(d).compositions[k] || {}; return (d.eleves || []).filter((e) => absents.has(e.id) || (cp.m && cp.m[mid] && typeof cp.m[mid][e.id] === "number")).length; };
  setView(head + `<div class="mat-choix" role="tablist">${b.matieres.map((x) => `<button class="chip" role="tab" data-mat="${x.id}" aria-selected="${x.id === mat}">${x.nom}<span class="num">${compte(x.id)}/${d.eleves.length}</span></button>`).join("")}</div>
    <section class="card"><div class="card-head"><h2>${m.nom} <span class="muted num">/ ${m.max}</span></h2></div>
      <p class="muted small" style="margin:-8px 0 10px">Tapez la note puis « Suivant » sur le clavier pour l’élève suivant. Après la note du dernier élève, Fichéo passe tout seul à la matière suivante. Virgule acceptée (7,5).</p>
      <ol class="saisie">${parNom(d.eleves).map((e, i) => `<li data-e="${esc(e.id)}" class="${absents.has(e.id) ? "absent" : ""}"><span class="n">${i + 1}</span><span class="grow nom">${esc(e.nom || "Sans nom")}</span>
        <input class="input num note" inputmode="decimal" enterkeyhint="next" autocomplete="off" aria-label="Note de ${esc(e.nom || "l’élève " + (i + 1))} en ${m.nom}, sur ${m.max}" value="${valeur(e)}" ${absents.has(e.id) ? "disabled" : ""}>
        <button type="button" class="abs" aria-pressed="${absents.has(e.id)}" title="Absent à cette ${motEval()}">Abs</button></li>`).join("")}</ol></section>
    <a class="btn btn-accent btn-block" href="#/classe/${id}/notes/${k}/resultats">Voir les résultats</a>`);
  brancherDate();
  view.querySelectorAll(".chip").forEach((bt) => (bt.onclick = () => { sessionStorage.setItem(cleMat, bt.dataset.mat); renderNotesCompo(id, k, "saisie"); }));
  const champs = [...view.querySelectorAll(".saisie .note")];
  // Passage à la matière suivante (exploitation de texte → éveil au milieu → …), sur la première note vide, avec un léger
  // glissement de l'écran (demandes du propriétaire, 28 et 29/12/2026). Le focus est donné tout de suite pour garder le clavier ouvert.
  const passer = (inp) => {
    clearTimeout(minuteurMatiere);
    const pos = b.matieres.findIndex((x) => x.id === mat), apres = b.matieres[pos + 1];
    if (!apres) { inp.blur(); toast(`${m.nom} : toutes les notes sont saisies. Touchez « Voir les résultats ».`); view.querySelector('a[href$="/resultats"].btn')?.scrollIntoView({ behavior: "smooth", block: "center" }); return; }
    sessionStorage.setItem(cleMat, apres.id);
    renderNotesCompo(id, k, "saisie");
    const notes = [...view.querySelectorAll(".saisie .note")].filter((x) => !x.disabled);
    const cible = notes.find((x) => !x.value) || notes[0];
    view.querySelector(`.chip[data-mat="${apres.id}"]`)?.scrollIntoView({ block: "nearest", inline: "center" });
    if (cible) { cible.focus(); cible.scrollIntoView({ block: "center" }); }
    const carte = view.querySelector(".saisie")?.closest(".card");
    if (carte && carte.animate && !matchMedia("(prefers-reduced-motion: reduce)").matches)
      carte.animate([{ transform: "translateX(48px)", opacity: 0.35 }, { transform: "none", opacity: 1 }], { duration: 320, easing: "ease-out" });
    toast(`${m.nom} : c’est fait. Maintenant : ${apres.nom}.`);
  };
  const actifs = champs.filter((x) => !x.disabled);
  // Toutes les notes de la matière sont là (ou l'élève est absent) : rien ne manque avant de passer.
  // C'est la DERNIÈRE NOTE TAPÉE qui compte, pas le dernier nom de la liste : le maître peut noter dans le désordre
  // (demande du propriétaire, 29/12/2026). Une matière déjà complète à l'ouverture (pour corriger une note) ne bascule pas toute seule.
  const complet = () => actifs.every((x) => x.value.trim() !== "" && lireNote(x.value, m.max) !== null);
  const dejaComplet = actifs.length > 0 && complet();
  champs.forEach((inp, i) => {
    const eid = inp.closest("li").dataset.e;
    inp.addEventListener("input", () => {
      const v = lireNote(inp.value, m.max);
      inp.classList.toggle("bad", v === null);
      if (v === null) return;
      update(id, (dd) => {
        const cp = notesDe(dd).compositions[k] = notesDe(dd).compositions[k] || {};
        cp.m = cp.m || {}; cp.m[mat] = cp.m[mat] || {};
        if (v === "") delete cp.m[mat][eid]; else cp.m[mat][eid] = v;
      });
      const puce = view.querySelector(`.chip[data-mat="${mat}"] .num`);
      if (puce) puce.textContent = `${compte(mat)}/${d.eleves.length}`;
      // Note du dernier élève : passage automatique, sans toucher « Suivant ». On attend un court instant pour laisser
      // finir la note (7 → 7,5) : tout de suite si elle ne peut plus changer (2 chiffres après la virgule, ou le maximum).
      clearTimeout(minuteurMatiere);
      if (dejaComplet || v === "" || /[.,]$/.test(inp.value.trim()) || !complet()) return;
      const fini = /[.,]\d{2}$/.test(inp.value.trim()) || v === m.max;
      const avant = inp.value;
      minuteurMatiere = setTimeout(() => { if (document.activeElement === inp && inp.value === avant && complet()) passer(inp); }, fini ? 500 : 1800);
    });
    inp.addEventListener("blur", () => { if (lireNote(inp.value, m.max) === null) toast(`Note entre 0 et ${m.max}, avec 2 chiffres après la virgule au plus.`); });
    inp.addEventListener("keydown", (ev) => {
      if (ev.key !== "Enter") return;
      ev.preventDefault();
      if (!dejaComplet && complet()) { passer(inp); return; } // c'était la dernière note qui manquait
      const suivant = champs.slice(i + 1).find((x) => !x.disabled && !x.value.trim()) || champs.find((x) => !x.disabled && !x.value.trim()) || champs.slice(i + 1).find((x) => !x.disabled);
      if (suivant) { suivant.focus(); return; }
      passer(inp); // dernier élève : « Suivant » fait aussi passer à la matière suivante, sans attendre
    });
  });
  view.querySelectorAll(".saisie .abs").forEach((bt) => (bt.onclick = () => {
    const eid = bt.closest("li").dataset.e;
    update(id, (dd) => {
      const cp = notesDe(dd).compositions[k] = notesDe(dd).compositions[k] || {};
      const s = new Set(cp.absents || []);
      if (s.has(eid)) s.delete(eid); else s.add(eid);
      cp.absents = [...s];
    });
    renderNotesCompo(id, k, "saisie");
  }));
  function brancherDate() {
    $("#dateCompo").onchange = (ev) => update(id, (dd) => { const cp = notesDe(dd).compositions[k] = notesDe(dd).compositions[k] || {}; cp.date = ev.target.value; });
  }
}

function renderNotesBilan(id) {
  const c = state.store.classes[id];
  if (!c || c.deleted) { location.hash = "#/"; return; }
  const d = c.data;
  if (!BAREMES[niveauClasse(d)] || bareme(d, 4).sansBilan) { location.hash = `#/classe/${id}/notes`; return; }
  const r = bilanAnnuel(d), s = r.stats;
  const ordre = [...r.lignes].sort((a, b) => (a.rang ?? 1e9) - (b.rang ?? 1e9) || a.n - b.n);
  setView(`${enTeteNotes(id, "Bilan annuel", `#/classe/${id}/notes`)}
    ${paysTg() ? `<section class="card"><h2>Moyenne annuelle</h2><p class="muted small" style="margin-top:6px">Moyenne des trimestres faits. Votre inspection demande une autre formule ? Écrivez-nous sur WhatsApp.</p></section>` : `<section class="card"><h2>Formule de la moyenne annuelle</h2>
      <label class="check" style="margin-top:10px"><input type="radio" name="formule" value="officielle" ${r.formule === "officielle" ? "checked" : ""}><span>(Moyenne des évaluations 1 à 3 + évaluation 4 × 2) ÷ 3</span></label>
      <label class="check"><input type="radio" name="formule" value="iepp" ${r.formule === "iepp" ? "checked" : ""}><span>(E1 + E2 + E3 + E4 × 2) ÷ 5</span></label>
      ${r.b.libre || r.formule === "moyenne" ? `<label class="check"><input type="radio" name="formule" value="moyenne" ${r.formule === "moyenne" ? "checked" : ""}><span>Moyenne simple des évaluations faites</span></label>` : ""}
      <p class="muted small" style="margin-top:6px">${paysBf() ? `Suivez la consigne de votre ${/^[A-Z]+$/.test(infoPays().circMot) ? infoPays().circMot : infoPays().circMot.toLowerCase()}.` : "Suivez la consigne de votre IEPP. L’évaluation 4 est celle du passage."}</p></section>`}
    <section class="card"><div class="stats">
        <div class="stat"><b>${nombreFr(s.moyenne)}</b><span>moyenne annuelle de la classe</span></div>
        <div class="stat"><b>${s.admis}/${s.classes}</b><span>admis</span></div>
        <div class="stat"><b>${s.taux == null ? "—" : nombreFr(s.taux, s.taux % 1 ? 1 : 0) + "\u00a0%"}</b><span>de réussite</span></div></div>
      <ol class="resultats">${ordre.map((l) => `<li class="${l.annuelle == null ? "attente" : l.admis ? "ok" : "ko"}"><span class="rg num">${rangTexte(l) || "—"}</span>
        <span class="grow"><b>${esc(l.e.nom || "Sans nom")}</b><span class="muted small num">${l.moys.map((x) => nombreFr(x)).join(" · ")}</span></span>
        <span class="moy"><b class="num">${nombreFr(l.annuelle)}</b><span class="small">${l.decision}</span></span></li>`).join("")}</ol></section>
    <div class="row-actions"><a class="btn btn-accent" href="#/classe/${id}/notes/bilan/fiche">${ic("print")} Fiche du bilan</a>
      <a class="btn btn-ghost" href="#/classe/${id}/notes/admis/fiche">Liste des admis</a>
      <button class="btn btn-ghost" id="exporter">Exporter (Excel)</button></div>`);
  view.querySelectorAll("[name=formule]").forEach((i) => (i.onchange = () => { update(id, (dd) => { notesDe(dd).formule = i.value; }); renderNotesBilan(id); }));
  $("#exporter").onclick = () => exporterNotes(id, "bilan");
}

// Écran « Fin d'année » : une décision par élève (proposée par la moyenne annuelle, modifiable)
function renderFinAnnee(id) {
  const c = state.store.classes[id];
  if (!c || c.deleted) { location.hash = "#/"; return; }
  const d = c.data, niv = niveauClasse(d);
  if (!BAREMES[niv]) { location.hash = `#/classe/${id}/notes`; return; }
  const lignes = decisionsFin(d), f = comptesFin(lignes).T, cm2 = BAREMES[niv].sansBilan;
  const annuelles = new Map(cm2 ? [] : bilanAnnuel(d).lignes.map((l) => [l.e.id, l.annuelle]));
  const stat = (v, t) => `<div class="stat"><b class="num">${v}</b><span>${t}</span></div>`;
  const options = (l) => `${l.auto ? "" : `<option value="" ${l.decision ? "" : "selected"}>À choisir</option>`}
    ${Object.entries(DECISIONS).map(([k, nom]) => `<option value="${k}" ${l.decision === k ? "selected" : ""}>${nom}${k === l.auto ? " (moy.)" : ""}</option>`).join("")}`;
  setView(`${enTeteNotes(id, "Fin d’année", `#/classe/${id}/notes`, esc(d.classe || niv))}
    <p class="muted small" style="margin:-6px 4px 14px">${cm2
      ? "Pour chaque élève : admis (CEPE et entrée en 6e), redouble, abandon ou exclu."
      : "Fichéo propose « Admis » ou « Redouble » selon la moyenne annuelle (moy.). Changez si besoin, et indiquez les abandons et les exclus."}
      Ces chiffres remplissent le bilan de fin d’année de l’école. Aucun nom d’élève n’est montré au directeur.</p>
    ${lignes.length ? `<section class="card"><div class="stats stats-fin">${stat(f.admis, "admis")}${stat(f.redoublants, "redoublants")}${stat(f.abandons, "abandons")}${stat(f.exclus, "exclus")}</div>
      ${f.nonDecides ? `<div class="alert alert-warning" style="margin:12px 0 0"><b>${f.nonDecides} élève${f.nonDecides > 1 ? "s" : ""} sans décision.</b> ${cm2 ? "Choisissez pour chacun." : "Il manque la moyenne annuelle : choisissez pour chacun, ou complétez les notes."}</div>` : ""}
      ${cm2 && f.nonDecides ? `<button class="btn btn-ghost btn-sm" id="tousAdmis" style="margin-top:10px">Mettre « Admis » aux ${f.nonDecides} élève${f.nonDecides > 1 ? "s" : ""} sans décision</button>` : ""}</section>
    <section class="card"><ul class="fin-liste">${alpha(lignes.map((l, i) => ({ ...l, n: i }))).map((l) => `<li>
        <span class="grow"><b>${esc(l.e.nom || "Sans nom")}</b><span class="muted small">${l.e.sexe === "F" ? "Fille" : l.e.sexe === "G" ? "Garçon" : ""}${annuelles.get(l.e.id) != null ? ` · moy. ${nombreFr(annuelles.get(l.e.id))}` : ""}</span></span>
        <select class="input fin-choix ${l.decision ? "" : "vide"}" data-eleve="${esc(l.e.id)}" aria-label="Décision pour ${esc(l.e.nom || "cet élève")}">${options(l)}</select></li>`).join("")}</ul></section>`
      : `<div class="alert alert-info">Ajoutez d’abord vos élèves dans <a href="#/classe/${id}">Ma classe</a>.</div>`}`);
  view.querySelectorAll("[data-eleve]").forEach((s) => s.onchange = () => {
    const l = lignes.find((x) => x.e.id === s.dataset.eleve);
    update(id, (dd) => { const fa = notesDe(dd).finAnnee = notesDe(dd).finAnnee || {};
      if (!s.value || s.value === l.auto) delete fa[l.e.id]; else fa[l.e.id] = s.value; });
    renderFinAnnee(id);
  });
  const tous = $("#tousAdmis");
  if (tous) tous.onclick = () => { update(id, (dd) => { const fa = notesDe(dd).finAnnee = notesDe(dd).finAnnee || {};
    lignes.filter((l) => !l.decision).forEach((l) => { fa[l.e.id] = "admis"; }); }); renderFinAnnee(id); toast("Élèves marqués admis."); };
}

// ---------- Fiches à imprimer ----------
// Modèles fournis par les enseignants (IEPP Divo 3) : CP1 à CM1 en portrait « DRENA / IEPP / EPP — Évaluation N° … du … »,
// CM2 sur le modèle officiel de la cellule des évaluations (paysage). Élèves par ordre alphabétique, rang à côté.
const alpha = (lignes) => [...lignes].sort((a, b) => String(a.e.nom || "").localeCompare(String(b.e.nom || ""), "fr", { sensitivity: "base" }) || a.n - b.n);
// Ordre des élèves sur les fiches imprimées (demande du propriétaire, 28/12/2026) : alphabétique (par défaut) ou par ordre de mérite
// (rang 1 en haut ; élèves sans rang, absents ou notes incomplètes, à la fin par ordre alphabétique). Choix gardé sur le téléphone.
const CLE_ORDRE_FICHE = "ficheo:notes:ordre";
const ordreFiche = () => { try { return localStorage.getItem(CLE_ORDRE_FICHE) === "merite" ? "merite" : "alpha"; } catch { return "alpha"; } };
const ordonner = (lignes) => (ordreFiche() === "merite" ? alpha(lignes).sort((a, b) => (a.rang ?? 1e9) - (b.rang ?? 1e9)) : alpha(lignes));
const pts = (n) => "." .repeat(n);
const sansEpp = (t) => String(t || "").replace(/^\s*E\.?P\.?P\.?\s*/i, "");
const pct = (a, b) => (b ? nombreFr(arrondi((a / b) * 100)) : "0,00");
// Comptes par sexe pour les tableaux de statistiques
function comptes(lignes, cle) {
  const par = (s) => {
    const l = s ? lignes.filter((x) => x.e.sexe === s) : lignes;
    const presents = l.filter((x) => !x.absent), notes = l.filter((x) => x[cle] != null);
    const moyenne = notes.length ? arrondi(notes.reduce((t, x) => t + x[cle], 0) / notes.length) : null;
    return { effectif: l.length, presents: presents.length, absents: l.length - presents.length, admis: notes.filter((x) => x.admis).length, moyenne };
  };
  return { G: par("G"), F: par("F"), T: par(null) };
}
// DRENA et inspection : celles de la classe, sinon celles données à l'inscription
const lieux = (d) => { const u = (typeof state !== "undefined" && state.user) || {}; return { ...d, drena: d.drena || u.drena || "", iepp: d.iepp || u.iepp || "", secteur: d.secteur || u.secteur || "" }; };
function enTeteDivo(d, titre) {
  d = lieux(d);
  // Bénin : l'en-tête officiel complet, comme sur le bulletin et la liste de classe (bjEntete, bulletins.js)
  if (state.user?.pays === "BJ" && typeof bjEntete === "function")
    return `${bjEntete(d, `<p>Cours : <b>${esc(d.classe || niveauClasse(d))}</b></p>`)}<div class="dv-titre" style="margin-top:6mm">${titre}</div>`;
  return `<div class="dv-head">
      <div class="dv-gauche">${paysBf() ? `${d.drena ? `<p><u>${infoPays().region.toUpperCase()}</u> : ${esc(d.drena)}</p>` : ""}<p><u class="dv-esp">${infoPays().circ}</u> : ${esc(String(d.iepp || "").replace(/^\s*(CS|CEB|CAP|IEF|IAEB|IEPP|INSPECTION|CIRCONSCRIPTION)\b\.?\s*/i, "")) || pts(30)}</p><p><u>ÉCOLE</u> : ${esc(d.ecole) || pts(36)}</p>`
        : `<p><u class="dv-esp">DRENA</u> : ${esc(d.drena) || pts(30)}</p><p><u class="dv-esp">IEPP</u> : ${esc(d.iepp) || pts(30)}</p><p><u>EPP</u> : ${esc(sansEpp(d.ecole)) || pts(36)}</p>`}</div>
      <div class="dv-droite"><p><u>ANNEE SCOLAIRE</u> : ${esc(d.annee) || pts(20)}</p><p class="dv-cours"><u>COURS</u> : ${esc(d.classe || niveauClasse(d))}</p></div>
    </div><div class="dv-titre">${titre}</div>`;
}
function statsDivo(lignes, cle, sur) {
  const c = comptes(lignes, cle);
  const obs = (x) => (x.moyenne == null ? "" : `${appreciation(x.moyenne, sur)} (moy. ${nombreFr(x.moyenne)})`);
  const ligne = (nom, x) => `<tr><th>${nom}</th><td>${x.effectif}</td><td>${x.presents}</td><td>${x.absents}</td><td>${x.admis}</td><td>${x.presents ? pct(x.admis, x.presents) + " %" : ""}</td><td class="obs">${obs(x)}</td></tr>`;
  return `<div class="dv-bas"><h2 class="dv-stat-titre">STATISTIQUES</h2>
    <table class="dv-stat"><thead><tr><td class="vide"></td><th>EFFECTIF</th><th>PRESENTS</th><th>ABSENTS</th><th>ONT OBTENU LA MOYENNE</th><th>POURCENTAGE</th><th>Observation</th></tr></thead>
    <tbody>${ligne("Garçons", c.G)}${ligne("Filles", c.F)}${ligne("Total", c.T)}</tbody></table>
    <p class="dv-fait">Fait à${pts(40)}, le${pts(30)}</p>
    <div class="dv-sign"><span>Le Maître du cours</span><span>Le Directeur</span><span>L’Inspecteur</span></div></div>`;
}
function ficheCompo(d, k) {
  const r = resultatsCompo(d, k), b = r.b, compo = notesDe(d).compositions[k] || {};
  if (b.niveau === "CM2" && !b.libre) return ficheCm2(d, k, r, compo);
  const nb = b.matieres.length;
  return `${enTeteDivo(d, `${paysTg() ? (k >= 5 ? `EXAMEN BLANC N° ${k - 4} DU CEPD` : libelleCompo(b.niveau, k).toUpperCase()) : `EVALUATION N° ${k}`} DU ${dateFr(compo.date) || pts(34)}`)}
    <table class="dv"><colgroup><col class="c-rang"><col class="c-nom">${b.matieres.map(() => "<col>").join("")}<col class="c-tot"><col class="c-tot"></colgroup>
    <thead><tr><th>Rang</th><th>NOM ET PRENOMS</th>${b.matieres.map((m) => `<th>${m.fiche}</th>`).join("")}<th>Total</th><th>Moy.</th></tr></thead>
    <tbody>${ordonner(r.lignes).map((l) => `<tr><td>${rangTexte(l)}</td><td class="nom">${esc(l.e.nom)}</td>
      ${l.absent ? `<td colspan="${nb + 2}" class="abs">Absent</td>` : `${l.notes.map((v) => `<td>${noteFr(v)}</td>`).join("")}<td>${l.complet ? noteFr(l.total) : ""}</td><td class="moy">${l.moyenne == null ? "" : nombreFr(l.moyenne)}</td>`}</tr>`).join("")}</tbody></table>
    ${statsDivo(r.lignes, "moyenne", b.sur)}`;
}
// Modèle officiel CM2 (cellule des évaluations), A4 paysage
function enTeteOfficiel(d, titre) {
  d = lieux(d);
  const drena = String(d.drena || "").trim().toUpperCase(), de = /^[AEIOUYÉH]/.test(drena) ? "D’" : "DE ";
  return `<div class="cm-head">
      <div class="cm-min"><p>MINISTERE DE L’EDUCATION NATIONALE,<br>DE L’ALPHABETISATION ET DE L’ENSEIGNEMENT TECHNIQUE</p><p class="tiret">-----------------------------------</p>
        <p class="g">DIRECTION REGIONALE ${drena ? de + esc(drena) : "DE " + pts(20)}</p><p class="tiret">-----------------------------------</p>
        <p>INSPECTION DE L’ENSEIGNEMENT<br>PRESCOLAIRE ET PRIMAIRE</p><p class="g">${esc(String(d.iepp || "").toUpperCase()) || pts(20)}</p>
        <p>CELLULE DES EVALUATIONS</p><p class="g">CEL : ${esc(d.celluleTel) || pts(20)}</p><p class="g">E-mail : ${esc(d.celluleEmail)}</p></div>
      <div class="cm-rep"><p class="g">REPUBLIQUE DE COTE D’IVOIRE</p><p class="i">Union – Discipline – Travail</p><p class="tiret">---------------------------</p>
        <p class="g i">Année Scolaire ${esc(d.annee) || pts(14)}</p></div>
    </div>
    <div class="cm-titre">${titre}</div>
    <p class="cm-info">SECTEUR PEDAGOGIQUE: <b>${esc(String(d.secteur || "").toUpperCase()) || pts(30)}</b></p>
    <p class="cm-info">ECOLE: <b class="ecole">${esc(d.ecole) || pts(30)}</b></p>`;
}
function ficheCm2(d, k, r, compo) {
  const b = r.b, nb = b.matieres.length;
  const nomCompo = k >= 3 ? `EXAMEN BLANC N°${k - 2}` : `EVALUATION N°${k}`;
  const cols = `<colgroup><col class="c-n"><col class="c-mat"><col class="c-nom"><col class="c-s">${b.matieres.map(() => "<col>").join("")}<col><col><col class="c-dec"><col class="c-r"></colgroup>`;
  const c = comptes(r.lignes, "moyenne");
  const st = (nom, f) => `<tr><th>${nom}</th><td>${f(c.G)}</td><td>${f(c.F)}</td><td>${f(c.T)}</td></tr>`;
  return `${enTeteOfficiel(d, `${nomCompo}.CM2`)}
    ${compo.date ? `<p class="cm-info">DATE : <b>${dateFr(compo.date)}</b></p>` : ""}
    <table class="cm cm-bandeaux">${cols}<tbody>
      <tr><td colspan="${nb + 9}" class="cm-nb">NB: REMPLIR LES CHAMPS EN BLANC&nbsp; Sexe: "F"pour fille et&nbsp; "M"pour garçon obligatoires -<br>(Saisir le nom des abandons en mettant dans la case du sexe "FAB"pour fille ---"MAB"pour garçon )<br>Pour les absents les notes sont à rattraper</td><td class="vide"></td></tr>
      <tr><td colspan="2" class="vide"></td><td colspan="${nb + 3}" class="cm-contact">POUR TOUTES INFORMATIONS CONTACTER ${d.celluleContact ? esc(d.celluleContact) : "LA CELLULE DES EVALUATIONS"}${d.celluleTel ? " au " + esc(d.celluleTel) : ""}</td><td colspan="4" class="vide"></td></tr></tbody></table>
    <table class="cm">${cols}
    <thead><tr><th>N°</th><th>MATRICULE</th><th>NOM &amp; PRENOMS</th><th>SEXE</th>${b.matieres.map((m) => `<th>${m.officiel}<br>/${m.max}</th>`).join("")}
      <th>TOT<br>/${b.totalMax}</th><th>MOY/${b.sur}</th><th>DECISION</th><th>RANG</th></tr></thead>
    <tbody>${ordonner(r.lignes).map((l, i) => `<tr><td>${i + 1}</td><td>${esc(l.e.matricule || "")}</td><td class="nom${l.e.sexe === "F" ? " fille" : ""}">${esc(String(l.e.nom || "").toUpperCase())}</td><td>${l.e.sexe === "G" ? "M" : esc(l.e.sexe || "")}</td>
      ${l.absent ? `<td colspan="${nb + 2}"></td><td class="dec">Absent</td><td></td>` : `${l.notes.map((v) => `<td>${noteFr(v)}</td>`).join("")}<td>${l.complet ? noteFr(l.total) : ""}</td>
      <td class="moy">${l.moyenne == null ? "" : nombreFr(l.moyenne)}</td><td class="dec">${l.moyenne == null ? "" : l.admis ? "Admis" : "Refusé"}</td><td>${l.rang ?? ""}</td>`}</tr>`).join("")}</tbody></table>
    <div class="cm-bas"><table class="cm-stat"><thead><tr><td class="vide"></td><th>GARÇONS</th><th>FILLES</th><th>TOTAL</th></tr></thead><tbody>
      ${st("INSCRITS", (x) => x.effectif)}${st("COMPOSES", (x) => x.presents)}${st("ADMIS", (x) => x.admis)}${st("%", (x) => pct(x.admis, x.presents))}
      ${st("ABSENTS", (x) => x.absents)}${st("%", (x) => pct(x.absents, x.effectif))}</tbody></table>
      <p class="cm-fait">FAIT A ${pts(30)}, LE ${pts(24)}</p>
      <div class="cm-sign"><span>LE MAITRE DU COURS</span><span>LE DIRECTEUR</span><span>L’INSPECTEUR</span></div></div>`;
}
function ficheBilan(d, admisSeuls) {
  const r = bilanAnnuel(d), niv = r.b.niveau;
  const formule = paysTg() ? "moyenne des trimestres faits" : r.formule === "moyenne" ? "moyenne simple des évaluations faites" : r.formule === "iepp" ? "(E1 + E2 + E3 + E4 × 2) ÷ 5" : "(moyenne des évaluations 1 à 3 + évaluation 4 × 2) ÷ 3";
  const note = `<p class="dv-note">Moyennes sur ${r.b.sur}. Moyenne annuelle = ${formule}. Admis à partir de ${r.b.seuil}.</p>`;
  if (admisSeuls) {
    const admis = ordonner(r.lignes.filter((l) => l.admis));
    return `${enTeteDivo(d, "LISTE DES ELEVES ADMIS EN CLASSE SUPERIEURE")}
      <table class="dv"><colgroup><col class="c-rang"><col class="c-nom"><col class="c-tot"><col class="c-tot"></colgroup>
      <thead><tr><th>N°</th><th>NOM ET PRENOMS</th><th>Moy. annuelle</th><th>Rang</th></tr></thead>
      <tbody>${admis.map((l, i) => `<tr><td>${i + 1}</td><td class="nom">${esc(l.e.nom)}</td><td class="moy">${nombreFr(l.annuelle)}</td><td>${rangTexte(l)}</td></tr>`).join("")
        || `<tr><td colspan="4" class="abs">Aucun élève admis pour l’instant.</td></tr>`}</tbody></table>${note}${statsDivo(r.lignes, "annuelle", r.b.sur)}`;
  }
  return `${enTeteDivo(d, "BILAN ANNUEL DES RESULTATS")}
    <table class="dv"><colgroup><col class="c-rang"><col class="c-nom">${compos().map(() => "<col>").join("")}<col class="c-tot"><col class="c-dec"></colgroup>
    <thead><tr><th>Rang</th><th>NOM ET PRENOMS</th>${compos().map((k) => `<th>${libelleCompo(niv, k, true)}</th>`).join("")}<th>Moy. annuelle</th><th>Décision</th></tr></thead>
    <tbody>${ordonner(r.lignes).map((l) => `<tr><td>${rangTexte(l)}</td><td class="nom">${esc(l.e.nom)}</td>${l.moys.map((x, j) => `<td>${x == null ? (l.abs[j] ? "Abs" : "") : nombreFr(x)}</td>`).join("")}
      <td class="moy">${l.annuelle == null ? "" : nombreFr(l.annuelle)}</td><td>${l.decision}</td></tr>`).join("")}</tbody></table>${note}${statsDivo(r.lignes, "annuelle", r.b.sur)}`;
}
// Élèves présents à qui il manque des notes : ils n'ont ni total, ni moyenne, ni rang tant que tout n'est pas saisi
function manquants(d, k) {
  const r = resultatsCompo(d, k);
  return r.lignes.filter((l) => !l.absent && !l.complet).map((l) => ({ nom: l.e.nom || "Sans nom", matieres: r.b.matieres.filter((m, i) => l.notes[i] == null).map((m) => m.nom) }));
}
function alerteManquants(id, k, manque) {
  return `<div class="alert alert-warning"><b>${manque.length} élève${manque.length > 1 ? "s n’ont" : " n’a"} pas toutes ses notes</b> : sans elles, Fichéo ne peut pas calculer le total, la moyenne et le rang.
    <ul class="manque">${manque.slice(0, 8).map((x) => `<li>${esc(x.nom)} : ${x.matieres.join(", ")}</li>`).join("")}${manque.length > 8 ? `<li>… et ${manque.length - 8} autre${manque.length - 8 > 1 ? "s" : ""}</li>` : ""}</ul>
    <a href="#/classe/${id}/notes/${k}">Compléter les notes</a> ou marquez l’élève absent.</div>`;
}
function renderNotesFiche(id, quoi) {
  const c = state.store.classes[id];
  if (!c || c.deleted) { location.hash = "#/"; return; }
  const d = c.data;
  if (!BAREMES[niveauClasse(d)]) { location.hash = `#/classe/${id}/notes`; return; }
  const k = Number(quoi);
  if (k >= 5 && !ebTg(d)) { location.hash = `#/classe/${id}/notes`; return; }
  const compo = COMPOS.includes(k) || (ebTg(d) && EB_TG.includes(k)), paysage = compo && niveauClasse(d) === "CM2" && !bareme(d, k).libre;
  const retour = compo ? `#/classe/${id}/notes/${k}/resultats` : `#/classe/${id}/notes/bilan`;
  const manque = compo ? manquants(d, k) : [];
  const sansMat = paysage ? (d.eleves || []).filter((e) => !e.matricule).length : 0;
  document.body.classList.add("print-mode");
  if (paysage) document.head.insertAdjacentHTML("beforeend", `<style id="page-paysage">@page { size: A4 landscape; }</style>`);
  setView(`<div class="no-print">
      <a href="${retour}" class="btn btn-text back">${ic("back")} ${compo ? "Résultats" : "Bilan annuel"}</a>
      <div class="page-head"><div><h1>Fiche à imprimer</h1><p class="muted">${paysage ? "A4 paysage, modèle officiel du CM2" : "A4 vertical"}, remplie automatiquement.</p></div></div>
      ${manque.length ? alerteManquants(id, k, manque) : ""}
      ${sansMat ? `<div class="alert alert-info">${sansMat} élève${sansMat > 1 ? "s n’ont" : " n’a"} pas de matricule. <a href="#/classe/${id}">Ajoutez-les dans Ma classe</a> (sous le nom de chaque élève).</div>` : ""}
      <div class="seg" role="radiogroup" aria-label="Ordre des élèves" style="margin-bottom:12px">${[["alpha", "Ordre alphabétique"], ["merite", "Ordre de mérite"]].map(([o, nom]) =>
        `<button type="button" role="radio" data-ordre="${o}" class="${ordreFiche() === o ? "on" : ""}" aria-checked="${ordreFiche() === o}">${nom}</button>`).join("")}</div>
      <div class="row-actions" style="margin-bottom:16px"><button class="btn btn-accent" id="print">${ic("print")} Imprimer ou enregistrer en PDF</button></div>
    </div>
    <div class="fiche-wrap"><div class="fiche nf-fiche${paysage ? " nf-paysage" : ""}" id="fiche">${compo ? ficheCompo(d, k) : ficheBilan(d, quoi === "admis")}</div></div>`);
  porteImpression(compo ? "notes-compo" : "notes-bilan", `${id}:notes:${compo ? k : "bilan"}`);
  const fit = () => { const w = $(".fiche-wrap"), f = $("#fiche"); if (!w || !f) return; const s = Math.min(1, w.clientWidth / f.offsetWidth); f.style.transform = `scale(${s})`; w.style.height = f.offsetHeight * s + "px"; };
  fit(); window.onresize = fit;
  view.querySelectorAll("[data-ordre]").forEach((bt) => bt.onclick = () => {
    try { localStorage.setItem(CLE_ORDRE_FICHE, bt.dataset.ordre); } catch {}
    view.querySelectorAll("[data-ordre]").forEach((x) => { x.setAttribute("aria-checked", String(x === bt)); x.classList.toggle("on", x === bt); });
    $("#fiche").innerHTML = compo ? ficheCompo(d, k) : ficheBilan(d, quoi === "admis"); fit();
  });
}

// Export Excel (CSV lisible par Excel en français : « ; », BOM). Payant comme l'impression.
// Avec le carnet, l'export compte comme la fiche correspondante (déjà débloquée = export gratuit pendant 7 jours).
async function exporterNotes(id, quoi) {
  const pendant = await autoriserFiche(quoi === "bilan" ? "notes-bilan" : "notes-compo", `${id}:notes:${quoi === "bilan" ? "bilan" : quoi}`);
  if (!pendant) return;
  const d = state.store.classes[id].data, niv = niveauClasse(d);
  let lignes, nom;
  if (quoi === "bilan") {
    const r = bilanAnnuel(d);
    lignes = [["N°", "Nom et prénoms", "Sexe", ...compos().map((k) => libelleCompo(niv, k)), "Moyenne annuelle", "Rang", "Décision"],
      ...alpha(r.lignes).map((l, i) => [i + 1, l.e.nom, l.e.sexe, ...l.moys.map((x) => nombreFr(x === null ? null : x).replace("—", "")), l.annuelle == null ? "" : nombreFr(l.annuelle), rangTexte(l), l.decision])];
    nom = "bilan-annuel";
  } else {
    const r = resultatsCompo(d, quoi);
    lignes = [["N°", "Nom et prénoms", "Sexe", ...r.b.matieres.map((m) => `${m.nom} /${m.max}`), `Total /${r.b.totalMax}`, `Moyenne /${r.b.sur}`, "Rang", "Appréciation"],
      ...alpha(r.lignes).map((l, i) => [i + 1, l.e.nom, l.e.sexe, ...(l.absent ? r.b.matieres.map(() => "abs") : l.notes.map((v) => (v == null ? "" : String(v).replace(".", ",")))),
        l.complet ? noteFr(l.total) : "", l.moyenne == null ? "" : nombreFr(l.moyenne), rangTexte(l), l.absent ? "Absent" : l.appreciation])];
    nom = libelleCompo(niv, quoi).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, "-");
  }
  telechargerCsv(lignes, `${d.classe || niv}-${nom}`);
  journalImpression("notes-export", pendant, `${id}:notes:${quoi === "bilan" ? "bilan" : quoi}`);
}

// Hors Côte d'Ivoire (demande du propriétaire, 30/12/2026) : une classe sans matières reçoit d'office les matières de Côte d'Ivoire
// de son niveau, avec leur note maximale et la moyenne sur 10 ou sur 20. L'enseignant saisit ses notes tout de suite ;
// « Mes matières » permet ensuite de les renommer, d'en retirer ou d'en ajouter. Marquées « defaut » tant qu'il ne les a pas enregistrées.
function matieresParDefaut(id) {
  const c = state.store.classes[id];
  if (!paysBf() || !c || c.deleted) return false;
  const niv = niveauClasse(c.data), b = BAREMES[niv];
  if (!b || bareme(c.data, 1).libre) return false;
  const libres = b.matieres(4).map((m, i) => ({ id: "l" + (i + 1), nom: MATIERES[m][0], max: b.max[m] || b.sur }));
  update(id, (dd) => { const nn = notesDe(dd); nn.bareme = "perso"; nn.perso = { libres, sur: b.sur, defaut: true }; });
  return true;
}
function bfSansMatieres(id) {
  matieresParDefaut(id);
  // Togo : moyenne annuelle des trimestres, enregistrée dans la classe pour que le serveur (synthèses, parents) calcule pareil
  const c = state.store.classes[id];
  if (paysTg() && c && !c.deleted && notesDe(c.data).formule !== "moyenne") update(id, (dd) => { notesDe(dd).formule = "moyenne"; });
  return false;
}
function routeNotes(hash) {
  const bf = hash.match(/^#\/classe\/([A-Za-z0-9]+)\/(?:notes(?:\/.+)?|bulletins.*)$/);
  if (bf && bfSansMatieres(bf[1])) return true;
  // Togo : pas de 4e période (3 trimestres)
  const t4 = paysTg() && hash.match(/^#\/classe\/([A-Za-z0-9]+)\/(notes|bulletins)\/4(\/.*)?$/);
  if (t4) { location.hash = `#/classe/${t4[1]}/${t4[2]}`; return true; }
  let m = hash.match(/^#\/classe\/([A-Za-z0-9]+)\/notes\/([1-6]|bilan|admis)\/fiche$/);
  if (m) { renderNotesFiche(m[1], m[2]); return true; }
  m = hash.match(/^#\/classe\/([A-Za-z0-9]+)\/notes\/fin$/);
  if (m) { renderFinAnnee(m[1]); return true; }
  m = hash.match(/^#\/classe\/([A-Za-z0-9]+)\/notes\/bilan$/);
  if (m) { renderNotesBilan(m[1]); return true; }
  m = hash.match(/^#\/classe\/([A-Za-z0-9]+)\/notes\/([1-6])(\/resultats)?$/);
  if (m) { renderNotesCompo(m[1], Number(m[2]), m[3] ? "resultats" : "saisie"); return true; }
  m = hash.match(/^#\/classe\/([A-Za-z0-9]+)\/notes$/);
  if (m) { renderNotesHome(m[1]); return true; }
  return false;
}
