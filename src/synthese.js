// Fichéo — version 3, étape 2 : chiffres d'une classe et tableau de bord de l'école, calculés par le serveur.
// Les calculs reprennent exactement ceux de l'application (public/app/notes.js et aser.js) : barèmes, moyennes,
// admis, absents, bilan annuel, niveaux ASER. Le test 10-tableau-ecole.js compare les deux sur des classes réelles.
// Règle : on ne renvoie que des NOMBRES. Jamais un nom d'élève, une note individuelle ou un identifiant d'élève.

export const NIVEAUX = ["CP1", "CP2", "CE1", "CE2", "CM1", "CM2"];
const niveauDuTexte = (t) => (String(t || "").toUpperCase().replace(/\s+/g, "").match(/CP1|CP2|CE1|CE2|CM1|CM2/) || [""])[0];
// Préscolaire (petite, moyenne, grande section) : choisi dans la liste seulement ; pas de notes, seulement les effectifs
export const PRESCO = ["PS", "MS", "GS"];
export const niveauClasse = (d) => (NIVEAUX.includes(d.niveau) || PRESCO.includes(d.niveau) ? d.niveau : niveauDuTexte(d.classe));

// ---------- Barèmes (copie de BAREMES dans public/app/notes.js : à modifier aux deux endroits) ----------
const CP_DEBUT = ["graphisme", "dessin", "edhc", "maths", "poes_chant"];
const CP_SUITE = ["dictee", "ecriture", "copie", "exp_ecrite", "dessin", "edhc", "maths", "lecture", "poes_chant"];
const QUATRE = ["exp_texte", "eveil_milieu", "dictee", "maths"];
const CE = [...QUATRE, "lecture", "poes_chant"]; // CE1 et CE2 : les quatre matières + lecture et poésie-chant
export const BAREMES = {
  CP1: { sur: 10, matieres: (c) => (c === 1 ? CP_DEBUT : CP_SUITE), max: {}, reglable: false, monBareme: true },
  CP2: { sur: 10, matieres: () => CP_SUITE, max: {}, reglable: false, monBareme: true },
  CE1: { sur: 10, matieres: () => CE, max: { exp_texte: 30, eveil_milieu: 30, dictee: 10, maths: 30, lecture: 10, poes_chant: 10 }, reglable: true },
  CE2: { sur: 10, matieres: () => CE, max: { exp_texte: 30, eveil_milieu: 30, dictee: 10, maths: 30, lecture: 10, poes_chant: 10 }, reglable: true },
  CM1: { sur: 20, matieres: () => QUATRE, max: { exp_texte: 50, dictee: 20, eveil_milieu: 50, maths: 50 }, reglable: true },
  CM2: { sur: 20, matieres: (c) => (c >= 3 ? [...QUATRE, "eps"] : QUATRE), max: { exp_texte: 50, dictee: 20, eveil_milieu: 50, maths: 50, eps: 10 }, reglable: true, sansBilan: true },
};
export const COMPOS = [1, 2, 3, 4];
export const libelleCompo = (niv, c) => (niv === "CM2" && c >= 3 ? `Examen blanc ${c - 2}` : `Évaluation ${c}`);
const arrondi = (x) => Math.round((x + 1e-9) * 100) / 100;
const objet = (o) => (o && typeof o === "object" && !Array.isArray(o) ? o : {});

// Mon barème (d.notes.bareme = "perso") : copie de persoDe dans public/app/notes.js. Données lues avec prudence (document de l'enseignant).
const PERSO_MATIERES = [...CE, "eps"];
const PERSO_CP = ["graphisme", ...CP_SUITE];
// Matières libres (Burkina Faso) : d.notes.perso.libres = [{ id: "l1", nom, max }, …]
const LIBRE_ID = /^l\d{1,2}$/;
function persoDe(d) {
  const n = objet(d.notes), p = n.perso;
  if (n.bareme !== "perso" || !p || typeof p !== "object") return null;
  if (Array.isArray(p.libres)) {
    const vus = new Set();
    const l = p.libres.filter((x) => x && typeof x === "object" && LIBRE_ID.test(x.id) && !vus.has(x.id) && vus.add(x.id)
      && typeof x.nom === "string" && x.nom.trim() && Number.isInteger(x.max) && x.max >= 1 && x.max <= 200).slice(0, 15);
    if (!l.length) return null;
    return { matieres: l.map((x) => x.id), max: Object.fromEntries(l.map((x) => [x.id, x.max])), sur: p.sur === 10 ? 10 : 20, libre: true };
  }
  if (!Array.isArray(p.matieres)) return null;
  const matieres = (/^CP/.test(niveauClasse(d)) ? PERSO_CP : PERSO_MATIERES).filter((id) => p.matieres.includes(id)), max = objet(p.max);
  if (!matieres.length) return null;
  return { matieres, max: Object.fromEntries(matieres.map((id) => [id, Number.isInteger(max[id]) && max[id] >= 1 && max[id] <= 200 ? max[id] : 20])), sur: p.sur === 10 ? 10 : 20 };
}
export function bareme(d, c) {
  const b = BAREMES[niveauClasse(d)];
  if (!b) return null;
  const p0 = persoDe(d), perso = p0 && (b.reglable || b.monBareme || p0.libre) ? p0 : null, libre = !!(perso && perso.libre);
  const reglage = objet(objet(d.notes).max), sur = perso ? perso.sur : b.sur;
  const matieres = (perso ? perso.matieres : b.matieres(c)).map((id) => ({ id, max: perso ? perso.max[id] : b.reglable && Number(reglage[id]) > 0 ? Number(reglage[id]) : b.max[id] || b.sur }));
  const totalMax = matieres.reduce((s, m) => s + m.max, 0);
  return { sur, seuil: sur / 2, matieres, diviseur: totalMax / sur, libre, sansBilan: !!b.sansBilan && !libre };
}
const eleves = (d) => (Array.isArray(d.eleves) ? d.eleves.filter((e) => e && typeof e === "object") : []);

// Une ligne par élève (gardée sur le serveur, jamais renvoyée) : absent, moyenne, admis
function lignesCompo(d, c) {
  const b = bareme(d, c);
  const compo = objet(objet(objet(d.notes).compositions)[c]);
  const absents = new Set(Array.isArray(compo.absents) ? compo.absents : []);
  const m = objet(compo.m);
  return {
    b, date: typeof compo.date === "string" ? compo.date.slice(0, 10) : "",
    lignes: eleves(d).map((e) => {
      const notes = b.matieres.map((x) => { const v = objet(m[x.id])[e.id]; return typeof v === "number" && isFinite(v) ? v : null; });
      const saisies = notes.filter((v) => v != null).length, absent = absents.has(e.id);
      const complet = !absent && saisies === b.matieres.length;
      const total = saisies ? arrondi(notes.reduce((s, v) => s + (v || 0), 0)) : null;
      const moyenne = complet ? arrondi(total / b.diviseur) : null;
      return { sexe: e.sexe, absent, saisies, moyenne, admis: moyenne != null && moyenne >= b.seuil };
    }),
  };
}
// Mêmes comptes que le tableau STATISTIQUES des fiches : effectif, présents, absents, classés (avec une moyenne), admis, moyenne
function comptes(lignes, cle) {
  const par = (s) => {
    const l = s ? lignes.filter((x) => x.sexe === s) : lignes;
    const presents = l.filter((x) => !x.absent).length, notes = l.filter((x) => x[cle] != null);
    return { effectif: l.length, presents, absents: l.length - presents, classes: notes.length, admis: notes.filter((x) => x.admis).length,
      somme: arrondi(notes.reduce((t, x) => t + x[cle], 0)), moyenne: notes.length ? arrondi(notes.reduce((t, x) => t + x[cle], 0) / notes.length) : null };
  };
  return { G: par("G"), F: par("F"), T: par(null) };
}
function bilanAnnuel(d) {
  const parCompo = COMPOS.map((c) => lignesCompo(d, c));
  const b = parCompo[3].b, f = objet(d.notes).formule;
  const formule = ["officielle", "iepp", "moyenne"].includes(f) ? f : b.libre ? "moyenne" : "officielle";
  const lignes = eleves(d).map((e, i) => {
    const moys = parCompo.map((r) => r.lignes[i].moyenne);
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
    return { id: e.id, sexe: e.sexe, absent: false, annuelle, admis: annuelle != null && annuelle >= b.seuil };
  });
  return { formule, lignes, c: comptes(lignes, "annuelle") };
}

// ---------- Fin d'année (copie de decisionsFin et comptesFin dans public/app/notes.js) ----------
// Décision par élève : choix de l'enseignant (d.notes.finAnnee), sinon la moyenne annuelle (CP1 à CM1), sinon aucune.
const DECISIONS = ["admis", "redouble", "abandon", "exclu"];
function finAnnee(d) {
  const b = BAREMES[niveauClasse(d)], choix = objet(objet(d.notes).finAnnee), auto = new Map();
  if (b && !bareme(d, 4).sansBilan) bilanAnnuel(d).lignes.forEach((l) => { if (l.annuelle != null) auto.set(l.id, l.admis ? "admis" : "redouble"); });
  const lignes = eleves(d).map((e) => {
    const c = Object.prototype.hasOwnProperty.call(choix, e.id) && DECISIONS.includes(choix[e.id]) ? choix[e.id] : "";
    return { sexe: e.sexe, decision: c || auto.get(e.id) || "" };
  });
  const par = (s) => {
    const l = s ? lignes.filter((x) => x.sexe === s) : lignes, n = (k) => l.filter((x) => x.decision === k).length;
    return { effectif: l.length, abandons: n("abandon"), presents: l.length - n("abandon"), admis: n("admis"), redoublants: n("redouble"), exclus: n("exclu"), nonDecides: n("") };
  };
  return { G: par("G"), F: par("F"), T: par(null) };
}
const CLES_FIN = ["effectif", "abandons", "presents", "admis", "redoublants", "exclus", "nonDecides"];
function additionnerFin(liste) {
  const t = {};
  for (const s of ["G", "F", "T"]) { t[s] = {}; for (const k of CLES_FIN) t[s][k] = liste.reduce((a, x) => a + (x[s][k] || 0), 0); }
  return t;
}

// ---------- ASER (copie de statsPeriode dans public/app/aser.js) ----------
export const ASER_PERIODES = ["debut", "mi", "fin"];
// Préscolaire (public/app/presco.js) : par trimestre et par compétence du programme officiel (PR_COMP, depuis le 30/12/2026),
// nombre d'enfants Acquis / En cours / Non acquis. Aucun nom d'enfant. Les anciennes clés « domaine » ne sont plus comptées.
export const PS_DOMAINES = ["aec1", "aec2", "aec3", "aem1", "aem2", "aem3", "aem4", "aem5", "aem6", "aem7", "edhc1", "edhc2", "edhc3", "edhc4", "edhc5",
  "eps1", "eps2", "fr1", "fr2", "fr3", "fr4", "math1", "math2", "math3"];
const PS_VALEURS = ["A", "EC", "NA"];
function prescoClasse(d) {
  const ids = new Set(eleves(d).map((e) => e.id)), ev = objet(objet(d.presco).eval), out = {};
  for (const t of ["1", "2", "3"]) {
    const x = objet(ev[t]), dom = {}; let vu = false;
    for (const k of PS_DOMAINES) {
      const c = { A: 0, EC: 0, NA: 0 };
      for (const [eid, v] of Object.entries(x)) if (ids.has(eid) && PS_VALEURS.includes(objet(v)[k])) { c[objet(v)[k]]++; vu = true; }
      dom[k] = c;
    }
    if (vu) out[t] = dom;
  }
  return out;
}
function additionnerPresco(liste) {
  const out = {};
  for (const p of liste) for (const [t, dom] of Object.entries(p)) {
    out[t] = out[t] || Object.fromEntries(PS_DOMAINES.map((k) => [k, { A: 0, EC: 0, NA: 0 }]));
    for (const k of PS_DOMAINES) for (const v of PS_VALEURS) out[t][k][v] += dom[k][v];
  }
  return out;
}
const ASER_NIVEAUX = { fr: 6, ma: 5 }; // Débutant → Compréhension ; Débutant → Division
const MAX_ELEVES = 54;
function aserPeriode(d, p) {
  const res = objet(objet(objet(objet(d.tests).aser)[p]).res);
  const s = { testes: 0, fr: Array.from({ length: ASER_NIVEAUX.fr }, () => ({ t: 0, g: 0, f: 0 })), ma: Array.from({ length: ASER_NIVEAUX.ma }, () => ({ t: 0, g: 0, f: 0 })) };
  for (const e of eleves(d).slice(0, MAX_ELEVES)) {
    const r = res[e.id];
    if (!r || typeof r !== "object" || (objet(r.fr).niveau == null && objet(r.ma).niveau == null)) continue;
    s.testes++;
    for (const m of ["fr", "ma"]) {
      const n = objet(r[m]).niveau;
      if (!Number.isInteger(n) || !s[m][n]) continue;
      s[m][n].t++;
      if (e.sexe === "G") s[m][n].g++;
      if (e.sexe === "F") s[m][n].f++;
    }
  }
  return s;
}

// ---------- Chiffres d'une classe ----------
export function syntheseClasse(d) {
  d = objet(d);
  const niveau = niveauClasse(d), el = eleves(d);
  const out = {
    classe: String(d.classe || niveau || "Classe").slice(0, 60), niveau, annee: String(d.annee || "").slice(0, 20),
    effectif: { G: el.filter((e) => e.sexe === "G").length, F: el.filter((e) => e.sexe === "F").length, T: el.length },
    evaluations: [], bilan: null, aser: {}, fin: null, presco: PRESCO.includes(niveau) ? prescoClasse(d) : {},
  };
  if (BAREMES[niveau]) {
    for (const k of COMPOS) {
      const r = lignesCompo(d, k);
      if (!r.lignes.some((l) => l.saisies > 0 || l.absent)) continue; // évaluation pas commencée
      out.evaluations.push({ k, libelle: libelleCompo(niveau, k), date: r.date, sur: r.b.sur, ...comptes(r.lignes, "moyenne") });
    }
    if (!bareme(d, 4).sansBilan && out.evaluations.length) {
      const bl = bilanAnnuel(d);
      if (bl.c.T.classes) out.bilan = { sur: bareme(d, 4).sur, formule: bl.formule, ...bl.c };
    }
  }
  for (const p of ASER_PERIODES) { const s = aserPeriode(d, p); if (s.testes) out.aser[p] = s; }
  if (BAREMES[niveau]) out.fin = finAnnee(d); // décisions de fin d'année (admis, redoublants, abandons, exclus)
  return out;
}

// Somme de comptes (par niveau ou pour l'école). La moyenne n'a de sens qu'entre classes notées sur la même note.
function additionner(liste) {
  const z = () => ({ effectif: 0, presents: 0, absents: 0, classes: 0, admis: 0, somme: 0 });
  const t = { G: z(), F: z(), T: z() };
  for (const x of liste) for (const s of ["G", "F", "T"]) for (const k of Object.keys(t[s])) t[s][k] += x[s][k] || 0;
  for (const s of ["G", "F", "T"]) { t[s].somme = arrondi(t[s].somme); t[s].moyenne = t[s].classes ? arrondi(t[s].somme / t[s].classes) : null; }
  return t;
}
// Classes d'un même niveau notées sur 10 et sur 20 (« mon barème ») : les moyennes sont ramenées à la note la plus courante
function surCommun(liste) {
  const n = new Map(); liste.forEach((x) => n.set(x.sur, (n.get(x.sur) || 0) + 1));
  const sur = [...n.entries()].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0][0];
  return { sur, liste: liste.map((x) => (x.sur === sur ? x : { ...x, ...Object.fromEntries(["G", "F", "T"].map((s) => [s, { ...x[s], somme: (x[s].somme || 0) * sur / x.sur }])) })) };
}
function additionnerAser(liste) {
  const s = { testes: 0, fr: Array.from({ length: ASER_NIVEAUX.fr }, () => ({ t: 0, g: 0, f: 0 })), ma: Array.from({ length: ASER_NIVEAUX.ma }, () => ({ t: 0, g: 0, f: 0 })) };
  for (const a of liste) { s.testes += a.testes; for (const m of ["fr", "ma"]) a[m].forEach((n, i) => { for (const k of ["t", "g", "f"]) s[m][i][k] += n[k]; }); }
  return s;
}

// Année scolaire en cours (« 2026-2027 » à partir d'août, comme dans l'application)
export function anneeEnCours(now = Date.now()) {
  const d = new Date(now), y = d.getUTCMonth() >= 7 ? d.getUTCFullYear() : d.getUTCFullYear() - 1;
  return `${y}-${y + 1}`;
}
export const MOTIF_ANNEE = /^\d{4}-\d{4}$/;
// Limite de classes par compte : elle compte par année scolaire. Une classe d'une année passée ne compte plus
// (elle reste dans le compte avec ses résultats, pour l'historique du tableau de bord). Sans année valable : année en cours.
export function anneePassee(annee, now = Date.now()) {
  const a = String(annee ?? "").trim();
  return MOTIF_ANNEE.test(a) && +a.slice(0, 4) < +anneeEnCours(now).slice(0, 4);
}
export async function classesDeLAnnee(db, userId, idExclu = "") {
  const { results } = await db.prepare(`SELECT id, json_extract(data, '$.annee') AS annee FROM classes WHERE user_id = ? AND deleted = 0`).bind(userId).all();
  return results.filter((r) => r.id !== idExclu && !anneePassee(r.annee)).length;
}

// Tableau de bord : classes partagées des enseignants acceptés et du directeur, pour une année scolaire
export async function tableauEcole(env, ecole, annee) {
  const { results } = await env.DB.prepare(`SELECT c.user_id, c.data, COALESCE(u.nom, u.name) AS enseignant, u.abonne_jusqua FROM classes c JOIN users u ON u.id = c.user_id
    WHERE c.deleted = 0 AND c.user_id IN (SELECT user_id FROM membres WHERE ecole_id = ?1 AND statut = 'accepte' UNION SELECT ?2)`)
    .bind(ecole.id, ecole.directeur_id).all();
  const annees = new Set([anneeEnCours()]), classes = [], parCompte = new Map(), now = Date.now();
  let couvertes = 0; // classes dont l'enseignant a une formule en cours (année scolaire ou formule école) : sert au prix de la formule IEPP
  for (const r of results) {
    let d; try { d = JSON.parse(r.data); } catch { continue; }
    if (!d || typeof d !== "object" || d.partageEcole === false) continue; // l'enseignant n'a pas partagé cette classe
    const a = MOTIF_ANNEE.test(String(d.annee || "").trim()) ? String(d.annee).trim() : null;
    if (a) annees.add(a);
    if ((a || anneeEnCours()) !== annee) continue;
    classes.push({ enseignant: r.enseignant || "Enseignant", directeur: r.user_id === ecole.directeur_id, ...syntheseClasse(d) });
    if ((r.abonne_jusqua || 0) > now) couvertes++;
    parCompte.set(r.user_id, (parCompte.get(r.user_id) || 0) + 1);
  }
  // Enseignants membres et nombre de classes partagées pour cette année (pour repérer ceux qui n'ont rien partagé)
  const membres = (await env.DB.prepare(`SELECT m.user_id, COALESCE(u.nom, u.name) AS nom FROM membres m JOIN users u ON u.id = m.user_id
    WHERE m.ecole_id = ? AND m.statut = 'accepte' ORDER BY nom COLLATE NOCASE`).bind(ecole.id).all()).results;
  const enseignants = membres.map((m) => ({ nom: m.nom || "Enseignant", classes: parCompte.get(m.user_id) || 0 }));
  const ordre = (c) => (PRESCO.indexOf(c.niveau) + 1 || NIVEAUX.indexOf(c.niveau) + 4 || 99);
  classes.sort((a, b) => ordre(a) - ordre(b) || a.classe.localeCompare(b.classe, "fr", { numeric: true }) || a.enseignant.localeCompare(b.enseignant, "fr"));
  // Par niveau : effectifs, chaque évaluation (même numéro), bilan annuel, ASER
  const niveaux = [];
  for (const niv of [...PRESCO, ...NIVEAUX, ""]) {
    const cl = classes.filter((c) => c.niveau === niv);
    if (!cl.length) continue;
    const eff = { G: 0, F: 0, T: 0 };
    cl.forEach((c) => { for (const s of ["G", "F", "T"]) eff[s] += c.effectif[s]; });
    niveaux.push({
      niveau: niv || "Autre", classes: cl.length, effectif: eff,
      evaluations: COMPOS.map((k) => { const ev = cl.map((c) => c.evaluations.find((e) => e.k === k)).filter(Boolean);
        if (!ev.length) return null; const m = surCommun(ev); return { k, libelle: libelleCompo(niv, k), classesNotees: ev.length, sur: m.sur, ...additionner(m.liste) }; }).filter(Boolean),
      bilan: (() => { const bl = cl.map((c) => c.bilan).filter(Boolean); if (!bl.length) return null; const m = surCommun(bl); return { classesNotees: bl.length, sur: m.sur, ...additionner(m.liste) }; })(),
      fin: (() => { const l = cl.map((c) => c.fin).filter(Boolean); return l.length ? { classes: l.length, ...additionnerFin(l) } : null; })(),
      aser: Object.fromEntries(ASER_PERIODES.map((p) => [p, cl.map((c) => c.aser[p]).filter(Boolean)]).filter(([, l]) => l.length).map(([p, l]) => [p, additionnerAser(l)])),
    });
  }
  // École : effectifs et, pour chaque évaluation, admis sur composés (pas de moyenne : notes sur 10 et sur 20 mélangées)
  const total = { G: 0, F: 0, T: 0 };
  classes.forEach((c) => { for (const s of ["G", "F", "T"]) total[s] += c.effectif[s]; });
  const evalEcole = COMPOS.map((k) => { const ev = classes.map((c) => c.evaluations.find((e) => e.k === k)).filter(Boolean);
    if (!ev.length) return null; const t = additionner(ev); for (const s of ["G", "F", "T"]) { delete t[s].moyenne; delete t[s].somme; } return { k, classesNotees: ev.length, ...t }; }).filter(Boolean);
  // Les sommes servaient au calcul ; on ne garde que les moyennes
  const nettoyer = (x) => { if (x) for (const s of ["G", "F", "T"]) delete x[s].somme; };
  classes.forEach((c) => { c.evaluations.forEach(nettoyer); nettoyer(c.bilan); });
  niveaux.forEach((n) => { n.evaluations.forEach(nettoyer); nettoyer(n.bilan); });
  return { annee, annees: [...annees].sort().reverse(), enseignants, classes, niveaux, ecole: { classes: classes.length, couvertes, effectif: total, evaluations: evalEcole,
    fin: (() => { const l = classes.map((c) => c.fin).filter(Boolean); return l.length ? { classes: l.length, ...additionnerFin(l) } : null; })(),
    presco: additionnerPresco(classes.map((c) => c.presco || {})) } };
}
