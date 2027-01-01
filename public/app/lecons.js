// Fichéo — deux sortes de fiches de préparation d'une séance (A4 portrait), chacune avec sa carte dans Ma classe :
//   - fiche de leçon APC : du CP1 au CM2, toutes les disciplines (#/classe/:id/lecons) ;
//   - fiche pratique PNAPAS : du CP1 au CE2, français et mathématiques seulement (#/classe/:id/pnapas).
// Au CP et au CE, l'enseignant choisit : le français et les maths peuvent se préparer en APC ou en PNAPAS (champ « modele » de la fiche).
// Cases remplies par Fichéo, sans rien inventer :
//   - Niveau : celui de la classe ;
//   - Date : le jour où la fiche est créée (modifiable) ;
//   - Semaine : déduite de la date avec les semaines du mois de la Répartition mensuelle (réglage de l'enseignant compris) ;
//   - Leçon : celle de la Répartition mensuelle pour la discipline et la semaine (progressions officielles DPFC, ou la case
//     corrigée par l'enseignant) ;
//   - Compétence et thème (APC) : ceux du programme éducatif officiel pour la leçon de la semaine (programme.js),
//     sinon ceux de la dernière fiche de la même discipline (demande du propriétaire, 29/12/2026) ;
//   - Documentation et durée : celles de la dernière fiche de la même discipline (« Guide pédagogique » la première fois) ;
//   - Fiche N° (PNAPAS) : le numéro suivant dans la discipline.
// Tant que l'enseignant ne touche pas à la semaine ou à la leçon, elles suivent la date et la discipline (semaineAuto, leconAuto).
// Le reste (séance, matériel, habiletés et contenus, situation d'apprentissage, déroulement) est écrit par l'enseignant.
// Utilise app.js ($, ic, esc, update, state…), plans.js (dateFr, dateCourte) et repartition.js (rpMatieres, rpSemaines, rpTexte).
"use strict";

const LC_NIVEAUX = ["CP1", "CP2", "CE1", "CE2", "CM1", "CM2"]; // modèle APC : tout le primaire (au CP et au CE, hors maths)
// Fiche pratique PNAPAS (structure des documents de formation PNAPAS du propriétaire, 23/12/2026) : en-tête Thème, Classe,
// Séquence, Semaine, Séance, Durée, Support, Date, Matériel, Fiche N°, Documents ; puis Contenus et Déroulement.
// L'écriture a sa propre fiche pratique au CE (au CP, elle fait partie de la lecture-écriture).
// Lecture PNAPAS : séance 1 à 4 de la séquence, affichée « Séance 1/4 » dans l'en-tête (demande du propriétaire, 31/12/2026) ;
// noms proposés d'après les séances types d'un texte (modifiables)
const LC_SEA_LEC = ["Lecture-prononciation", "Fluidité 1", "Fluidité 2", "Lecture-compréhension"];
// CP1 et CP2, français et maths en PNAPAS (demande du propriétaire, 31/12/2026, d'après des fiches de CP de lecture-écriture et de
// mathématiques) : en-tête de ces fiches (compétence en maths, thème, leçon, « Séance n/5 », matériel/support, documentation |
// date, niveau, semaine, durée), tableau des habiletés et des contenus, situation d'apprentissage, et déroulement par grandes
// parties (Présentation, Développement, Évaluation) avec, en lecture, les lignes « Je fais / Nous faisons / Tu fais » de chaque étape.
// Les autres classes et les autres fiches ne changent pas.
const lcCp = (niv) => /^CP[12]$/.test(niv || "");
const LC_SEA_CP = ["Découverte, lecture et écriture de la lettre", "Formation, lecture et écriture de syllabes", "Formation, lecture et écriture de mots", "Lecture de phrases / texte", "Écriture de la lettre et du mot-clé"];
const LC_MOD = ["Je fais", "Nous faisons", "Tu fais"];
const lcSeaMax = (niv, f) => (lcCp(niv) ? 5 : f.discipline === "lecture" ? 4 : 0);
// Nom de la séance proposé par Fichéo d'après son numéro (demande du propriétaire, 31/12/2026) : séances types de la lecture
// (guide du CP, ou texte au CE) ; en maths au CP, la leçon de la semaine du guide. Modifiable (seanceNomAuto = false).
const lcSeaNomAuto = (d, f) => {
  const n = Number(f.seanceNo); if (!n) return "";
  if (lcCp(niveauClasse(d))) return f.discipline === "lecture" ? LC_SEA_CP[n - 1] || "" : f.discipline === "maths" ? lcLecon(d, f) : "";
  return f.discipline === "lecture" ? LC_SEA_LEC[n - 1] || "" : "";
};
const lcSeaNom = (d, f) => (f.seanceNomAuto === false ? f.seanceNom || "" : lcSeaNomAuto(d, f) || f.seanceNom || "");
const lcSeaLec = (d, f) => { const niv = niveauClasse(d), nom = lcSeaNom(d, f); return lcSeaMax(niv, f) && f.seanceNo ? `Séance ${f.seanceNo}/${lcSeaMax(niv, f)}${nom ? " : " + nom : ""}` : ""; };
const LC_PNAPAS = ["poesie", "lecture", "eo", "ee", "et1", "et2", "ecriture", "maths"];
const lcCpCe = (niv) => /^C[PE][12]$/.test(niv || "");
const lcPnapas = (niv, k) => lcCpCe(niv) && LC_PNAPAS.includes(k);
// Modèle d'une fiche. Les fiches d'avant le choix (sans « modele ») : PNAPAS si français ou maths au CP et au CE (seul modèle possible alors)
const lcModeleDe = (niv, f) => (f.modele === "pnapas" || f.modele === "apc" ? f.modele : lcPnapas(niv, f.discipline) ? "pnapas" : "apc");
const lcEstPn = (d, f) => lcModeleDe(niveauClasse(d), f) === "pnapas";
const lcListe = (m) => (m === "pnapas" ? "pnapas" : "lecons");
const LC_DUREE_PN = { maths: "45 min", poesie: "25 min", ecriture: "25 min" }; // sinon 30 min
// Histoire et géographie : une fiche chacune (demande du propriétaire, 28/12/2026). La répartition mensuelle garde une seule ligne
// « Histoire-géographie » (progression officielle commune) : sa leçon de la semaine est proposée aux deux. Les anciennes fiches « hg » restent lisibles.
const LC_HG = ["histoire", "geo"];
const lcHg = (m) => m.flatMap((x) => (x[0] === "hg" ? [["histoire", "HISTOIRE"], ["geo", "GÉOGRAPHIE"]] : [x]));
const lcRp = (k) => (LC_HG.includes(k) ? "hg" : k);
const lcMatieres = (niv) => {
  const m = lcHg(rpMatieres(niv));
  if (!/^CE[12]$/.test(niv || "")) return m;
  const i = m.findIndex(([k]) => k === "ee") + 1;
  return [...m.slice(0, i), ["ecriture", "ÉCRITURE"], ...m.slice(i)];
};
// Disciplines proposées : APC = toutes celles du niveau ; PNAPAS = français et maths, du CP1 au CE2
const lcMatieresDe = (niv, m) => (m === "pnapas" ? (lcCpCe(niv) ? lcMatieres(niv).filter(([k]) => LC_PNAPAS.includes(k)) : []) : lcHg(rpMatieres(niv)));
const LC_MAX = 120; // fiches par classe (le document de la classe reste léger)
const LC_HAB_MAX = 8, LC_DER_MAX = 24; // 24 : les fiches de lecture du CP ont 3 lignes (Je fais, Nous faisons, Tu fais) par étape
const LC_LIM = { competence: 300, theme: 120, seanceNom: 120, support: 200, ficheNo: 10, lecon: 200, seance: 200, materiel: 300, documentation: 200, duree: 30, h: 40, c: 400, situation: 1500, phase: 120, ens: 1500, strat: 20, elev: 1500 };
const LC_DOC_DEF = "Guide pédagogique";
const LC_PHASES = ["Présentation", "Développement", "Évaluation"];
// EPS (APC) : étapes de la fiche d'EPS envoyée par un enseignant (CE2, 29/12/2026) : Présentation (prise en main, exploitation
// de la situation, mise en train), Développement (mise en place, pratique dirigée, objectivation), Retour au calme.
const LC_PHASES_EPS = ["Présentation – Prise en main", "Présentation – Exploitation de la situation", "Présentation – Mise en train",
  "Développement – Mise en place", "Développement – Pratique dirigée", "Développement – Objectivation", "Retour au calme"];
// Exploitation de texte (CE en PNAPAS, CM en APC) : étapes détaillées de la partie choisie, déjà sur la fiche vide (demande du propriétaire,
// 31/12/2026) ; ce sont les étapes que l'IA reçoit (src/ia.js, PNAPAS_DISC). L'orthographe garde les étapes de la grammaire (aucune fiche type reçue).
const LC_ET_NOTION = ["Présentation – Rappel", "Présentation – Mise en situation", "Développement – Lecture du corpus de phrases",
  "Développement – Repérage et isolement de la notion à l'étude", "Développement – Fixation de la notion à l'étude", "Développement – Synthèse", "Évaluation – Exercices"];
const LC_PHASES_ET = { grammaire: LC_ET_NOTION, conjugaison: LC_ET_NOTION, orthographe: LC_ET_NOTION,
  vocabulaire: ["Présentation – Rappel", "Présentation – Mise en situation", "Développement – Lecture du corpus de phrases", "Développement – Repérage et isolement du mot à l'étude",
    "Développement – Fixation du mot à l'étude", "Développement – Explication du mot à l'étude", "Développement – Utilisation du mot à l'étude", "Développement – Synthèse", "Évaluation – Exercices"] };
const lcPhases = (disc, pn, volet = "") => (!pn && disc === "eps" ? LC_PHASES_EPS : /^et[12]$/.test(disc) && LC_PHASES_ET[volet] ? LC_PHASES_ET[volet] : LC_PHASES);
// Étapes encore vides (aucune activité écrite) : elles suivent la discipline. Une fiche créée après une fiche d'EPS gardait
// « Prise en main, Mise en train… » quand le maître choisissait une autre discipline (remarque d'enseignants, 31/12/2026).
const lcDerVide = (der) => !(der || []).some((x) => (x.ens || "").trim() || (x.elev || "").trim() || (x.strat || "").trim() || x.ill);
const lcDerModele = (der) => { const p = (der || []).map((x) => x.phase || "").join("|"); return [LC_PHASES_EPS, LC_PHASES, ...Object.values(LC_PHASES_ET)].some((m) => p === m.join("|")); };
const lcDerSuit = (f, pn) => { if (lcDerVide(f.deroulement) && lcDerModele(f.deroulement)) f.deroulement = lcPhases(f.discipline, pn, lcVolet(f)).map((phase) => ({ phase, ens: "", strat: "", elev: "" })); };
const LC_STRAT = ["TC", "TI", "TG", "TPE"];

const leconsDe = (d) => (d.lecons = d.lecons || []);
const lcTri = (l) => l.slice().sort((a, b) => (b.date || "").localeCompare(a.date || "") || b.creeLe - a.creeLe);
const lcNomDisc = (niv, k) => { const m = lcMatieres(niv).find(([x]) => x === k) || RP_MATIERES.find(([x]) => x === k); return m ? m[1] : ""; };
// Exploitation de texte : l'enseignant choisit la partie de la séance (demande du propriétaire, 23/12/2026).
// La progression écrit « vocabulaire / orthographe » (ET1) et « grammaire / conjugaison » (ET2) : Fichéo garde la partie choisie.
const LC_VOLETS = { et1: [["vocabulaire", "Vocabulaire"], ["orthographe", "Orthographe"]], et2: [["grammaire", "Grammaire"], ["conjugaison", "Conjugaison"]] };
const lcVolet = (f) => { const v = LC_VOLETS[f.discipline]; return v && v.some(([k]) => k === f.volet) ? f.volet : ""; };
const lcNomVolet = (f) => { const v = lcVolet(f); return v ? LC_VOLETS[f.discipline].find(([k]) => k === v)[1] : ""; };
// « Vocabulaire / Orthographe » : coupe sur le « / » qui n'est pas entre guillemets (« ni / n’y » reste entier)
const lcDeux = (texte) => String(texte || "").split(/ \/ (?![^«]*»)/).map((x) => x.trim()).filter(Boolean);
const lcPartie = (texte, f) => {
  const v = lcVolet(f); if (!v || !texte) return texte;
  const p = lcDeux(texte);
  return p.length === 2 ? p[LC_VOLETS[f.discipline].findIndex(([k]) => k === v)] : texte;
};
// Fenêtre de choix : Vocabulaire ou Orthographe (ET1), Grammaire ou Conjugaison (ET2)
function lcChoisirVolet(disc, actuel, pn) {
  return new Promise((ok) => {
    const v = LC_VOLETS[disc]; if (!v) return ok("");
    const bg = document.createElement("div"); bg.className = "sheet-bg";
    bg.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="lcVT">
      <h2 id="lcVT">${disc === "et1" ? "Exploitation de texte 1" : "Exploitation de texte 2"} : quelle ${pn ? "séquence" : "séance"} ?</h2>
      <p>Choisissez la partie que vous enseignez dans cette fiche.</p>
      <div class="lc-volets">${v.map(([k, l]) => `<button type="button" class="btn ${k === actuel ? "btn-accent" : "btn-primary"} btn-block" data-volet="${k}">${l}</button>`).join("")}</div></div>`;
    document.body.appendChild(bg);
    const fin = (r) => { bg.remove(); ok(r); };
    bg.querySelectorAll("[data-volet]").forEach((b) => (b.onclick = () => fin(b.dataset.volet)));
    bg.addEventListener("click", (e) => { if (e.target === bg) fin(actuel || v[0][0]); });
  });
}
const lcMinus = (t) => (t ? t[0] + t.slice(1).toLowerCase() : "");
const lcAujourdhui = () => new Date(heureFiable().now).toISOString().slice(0, 10);

// Semaine du guide pour une date : rang de la semaine (du lundi) dans le mois, parmi les semaines de ce mois
// (septembre S1–S2 … juin S31–S32, ou le réglage de l'enseignant). Juillet et août : aucune.
function lcSemaineDe(d, iso) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso || "")) return null;
  const m = Number(iso.slice(5, 7));
  if (!RP_SEM_MOIS[m]) return null;
  const sems = rpSemaines(d, iso.slice(0, 7));
  // Lundi de la semaine ; un samedi ou un dimanche compte pour la semaine qui suit (on prépare lundi)
  const lundi = (x) => { const t = new Date(x + "T12:00:00Z"), j = t.getUTCDay(); t.setUTCDate(t.getUTCDate() + (j === 6 ? 2 : j === 0 ? 1 : 1 - j)); return t; };
  // Septembre : la rentrée est en fin de mois, ses semaines du guide (S1–S2) sont les dernières du mois
  if (m === 9) {
    const fin = new Date(iso.slice(0, 4) + "-09-30T12:00:00Z"), jf = fin.getUTCDay();
    if (jf === 6 || jf === 0) fin.setUTCDate(30 - (jf === 6 ? 1 : 2)); // dernier vendredi
    const k = Math.round((lundi(fin.toISOString().slice(0, 10)) - lundi(iso)) / (7 * 86400_000));
    return sems[Math.max(0, Math.min(sems.length - 1, sems.length - 1 - k))];
  }
  // 1re semaine du mois : celle du 1er s'il tombe du lundi au mercredi, sinon celle du lundi qui suit (1er janvier un vendredi : semaine du 4)
  const premier = new Date(iso.slice(0, 7) + "-01T12:00:00Z"), j = premier.getUTCDay();
  if (j >= 4 || j === 0) premier.setUTCDate(1 + ((8 - j) % 7));
  const i = Math.round((lundi(iso) - lundi(premier.toISOString().slice(0, 10))) / (7 * 86400_000));
  return sems[Math.max(0, Math.min(sems.length - 1, i))];
}
const lcSemaine = (d, f) => (f.semaineAuto ? lcSemaineDe(d, f.date) : Number(f.semaine) || null);
const lcGuide = (d, f) => { const s = lcSemaine(d, f), niv = niveauClasse(d); return s && niv && rpMatieres(niv).some(([k]) => k === lcRp(f.discipline)) ? lcPartie(rpTexte(d, niv, lcRp(f.discipline), s), f) : ""; };
const lcLecon = (d, f) => (f.leconAuto ? lcGuide(d, f) : f.lecon || "");
// Leçon de la semaine d'avant dans la progression (pour le rappel), en sautant les semaines d'évaluation
const lcPrecedente = (d, f) => { for (let s = (lcSemaine(d, f) || 0) - 1; s >= 1; s--) { const t = lcGuide(d, { ...f, semaine: s, semaineAuto: false }); if (t && !/^([ée]valuation|s[ée]ances? de r[ée]gulation|r[ée]vision|r[ée]m[ée]diation)/i.test(t)) return t; } return ""; };
// Séance et matériel remplis par Fichéo (demande du propriétaire, 20/12/2026) tant que l'enseignant ne les change pas.
// Anciennes fiches (sans drapeau) : remplies par Fichéo seulement si la case est vide.
const lcAuto = (f, k) => f[k + "Auto"] === true || (f[k + "Auto"] === undefined && !f[k]);
const LC_MATERIEL = {
  poesie: "Texte du poème au tableau, cahiers de poésie", lecture: "Livres de lecture, texte au tableau, ardoises",
  eo: "Images ou planche illustrée, tableau, craie", ecriture: "Tableau réglé, ardoises, craie, cahiers d’exercices", ee: "Cahiers d’expression écrite, tableau, craie",
  et1: "Texte au tableau, ardoises, cahiers d’exercices", et2: "Texte au tableau, ardoises, cahiers d’exercices",
  sciences: "Planches illustrées, objets réels, ardoises, craie", hg: "Carte murale, planches illustrées, ardoises",
  histoire: "Frise chronologique, images et documents d’histoire, ardoises", geo: "Carte murale de la Côte d’Ivoire, planches illustrées, ardoises",
  edhc: "Images illustrées, tableau, ardoises", aec: "Matériel de dessin et de bricolage, modèle à reproduire",
  maths: "Matériel de manipulation, ardoises, tableau, craie", eps: "Sifflet, plots, ballons, terrain",
};
// Séance : la leçon suivie du numéro de la séance (1re, 2e… fiche de cette leçon dans la discipline, par date)
function lcSeanceAuto(d, f) {
  const l = lcLecon(d, f); if (!l) return "";
  const memes = leconsDe(d).filter((x) => x.discipline === f.discipline && lcVolet(x) === lcVolet(f) && lcLecon(d, x) === l)
    .sort((a, b) => (a.date || "").localeCompare(b.date || "") || (a.creeLe || 0) - (b.creeLe || 0));
  return `${l} (${Math.max(1, memes.findIndex((x) => x.id === f.id) + 1)})`.slice(0, LC_LIM.seance);
}
const lcSeance = (d, f) => (lcAuto(f, "seance") ? lcSeanceAuto(d, f) : f.seance || "");
// Compétence et thème (APC) : du programme officiel (semaine et discipline de la fiche), sinon de la fiche précédente
const lcProgCT = (d, f) => (typeof progCompetenceTheme === "function" ? progCompetenceTheme(niveauClasse(d), lcRp(f.discipline), lcSemaine(d, f)) : { competence: "", theme: "" });
const lcCtAuto = (d, f, k) => lcProgCT(d, f)[k] || lcPrec(d, f.discipline, f.id, "apc")?.[k] || "";
const lcCompetence = (d, f) => (lcAuto(f, "competence") ? lcCtAuto(d, f, "competence") : f.competence || "");
// Thème rempli par Fichéo : en APC et en maths PNAPAS au CP ; pas en lecture PNAPAS au CP (les fiches officielles n'en ont pas,
// et le « thème » du programme y est une famille de sons, comme « Les groupes liquides 1 » : demande du propriétaire, 31/12/2026).
const lcThemeProg = (d, f) => !lcEstPn(d, f) || (lcCp(niveauClasse(d)) && f.discipline === "maths");
const lcTheme = (d, f) => (!lcThemeProg(d, f) ? f.theme || "" : lcAuto(f, "theme") ? lcCtAuto(d, f, "theme") : f.theme || "");
const lcMateriel = (f) => (lcAuto(f, "materiel") ? LC_MATERIEL[f.discipline] || "" : f.materiel || "");
// Dernière fiche de la même discipline (pour la documentation et la durée)
const lcPrec = (d, k, sauf, m) => lcTri(leconsDe(d)).find((x) => x.id !== sauf && x.discipline === k && (!m || lcModeleDe(niveauClasse(d), x) === m));

function nouvelleLecon(id, modele, opts = {}) {
  const d = state.store.classes[id].data, niv = niveauClasse(d), mats = lcMatieresDe(niv, modele);
  if (!LC_NIVEAUX.includes(niv) || !mats.length) return null;
  if (leconsDe(d).length >= LC_MAX) { toast(`${LC_MAX} fiches au plus par classe : supprimez les plus anciennes.`); return null; }
  const dern = lcTri(leconsDe(d)).find((x) => lcModeleDe(niv, x) === modele);
  const discipline = opts.discipline && mats.some(([k]) => k === opts.discipline) ? opts.discipline
    : dern && mats.some(([k]) => k === dern.discipline) ? dern.discipline : mats.some(([k]) => k === "lecture") ? "lecture" : mats[0][0];
  const prec = lcPrec(d, discipline, "", modele), pn = modele === "pnapas";
  const f = {
    id: uid(), creeLe: Date.now(), modele, discipline, date: lcAujourdhui(), semaine: null, semaineAuto: true, lecon: "", leconAuto: true,
    seance: "", seanceAuto: true, materiel: "", materielAuto: true, documentation: prec?.documentation || LC_DOC_DEF,
    duree: prec?.duree || (pn ? LC_DUREE_PN[discipline] || "30 min" : ""),
    // APC : compétence et thème repris de la fiche précédente de la même discipline (demande du propriétaire, 26/12/2026)
    // CP en PNAPAS : compétence et thème du programme officiel, comme en APC (demande du propriétaire, 31/12/2026)
    ...(pn && lcCp(niv) ? { competence: "", competenceAuto: true, themeAuto: true } : {}),
    ...(pn ? { theme: lcCp(niv) ? "" : prec?.theme || "", support: "", ficheNo: String(leconsDe(d).filter((x) => x.discipline === discipline && lcModeleDe(niv, x) === "pnapas").length + 1) }
      : { competence: "", competenceAuto: true, theme: "", themeAuto: true }),
    habiletes: [0, 1, 2].map(() => ({ h: "", c: "" })), situation: "",
    deroulement: lcPhases(discipline, pn).map((phase) => ({ phase, ens: "", strat: "", elev: "" })),
  };
  for (const k of ["volet", "semaine", "semaineAuto", "lecon", "leconAuto", "seanceNo", "demande"]) if (opts[k] !== undefined) f[k] = opts[k];
  if (!(pn && lcCp(niv))) lcDerSuit(f, pn);
  update(id, (dd) => leconsDe(dd).push(f));
  location.hash = `#/classe/${id}/lecon/${f.id}`;
  return f;
}

// ---------- Relecture d'une fiche remplie par l'IA ----------
// Les leçons, les thèmes, l'intitulé exact et la durée varient d'un maître à l'autre et ne suivent pas toujours le programme :
// le maître relit chaque partie et la corrige avant d'imprimer (demande du propriétaire, 31/12/2026).
const LC_A_REVOIR = [
  ["L’en-tête", "compétence, thème, intitulé exact de la leçon, séance, semaine, matériel et documentation : sont-ils ceux de votre classe ?"],
  ["La durée", "est-ce celle de votre emploi du temps ?"],
  ["Les habiletés et les contenus", "correspondent-ils à ce que vous voulez faire acquérir ?"],
  ["La situation", "parle-t-elle à vos élèves ?"],
  ["Chaque étape du déroulement", "activités, stratégies, réponses attendues et illustrations : changez ce qui ne convient pas."],
];
let lcRevoirMaj = () => {};
const lcRevoirHtml = () => `<div class="alert alert-warning lc-revoir" role="status"><b>${ic("edit")} L’IA a rempli votre fiche : relisez-la avant d’imprimer.</b>
  <p>Fichéo et l’IA suivent le programme national, mais votre leçon peut être différente. Vérifiez et corrigez chaque partie :</p>
  <ol>${LC_A_REVOIR.map(([t, d]) => `<li><b>${t}</b> : ${d}</li>`).join("")}</ol>
  <p>Pour enlever une case de l’en-tête, videz-la : elle n’apparaîtra pas sur la fiche imprimée (la leçon, la date et le niveau restent). Pour enlever une habileté ou une étape, touchez sa corbeille.</p>
  <p>Vous restez l’auteur de votre fiche.</p></div>`;
function lcVerifier(f) {
  const duree = (f.duree || "").trim();
  return new Promise((ok) => {
    const bg = document.createElement("div"); bg.className = "sheet-bg";
    bg.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="lcVerT">
      <h2 id="lcVerT">Avant d’imprimer, avez-vous tout relu ?</h2>
      <p>Cochez chaque partie quand vous l’avez vérifiée et corrigée.</p>
      ${LC_A_REVOIR.map(([t, d], i) => `<label class="lc-coche"><input type="checkbox" data-coche="${i}"${t === "La durée" && !duree ? " disabled" : ""}> <span><b>${t}</b>${t === "La durée" ? (duree ? ` (${esc(duree)})` : " : pas encore écrite. Écrivez-la dans l’en-tête de la fiche (ex. 30 min), puis revenez imprimer.") : ""}${t === "La durée" && !duree ? "" : ` : ${d}`}</span></label>`).join("")}
      <button type="button" class="btn btn-accent btn-block" id="lcVerOk" disabled>${ic("print")} J’ai tout vérifié : imprimer</button>
      <button type="button" class="btn btn-text btn-block" id="lcVerNon">Revoir ma fiche</button></div>`;
    document.body.appendChild(bg);
    const fin = (r) => { bg.remove(); ok(r); };
    const cases = [...bg.querySelectorAll("[data-coche]")];
    cases.forEach((c) => (c.onchange = () => { bg.querySelector("#lcVerOk").disabled = !cases.every((x) => x.checked); }));
    bg.querySelector("#lcVerOk").onclick = () => fin(true);
    bg.querySelector("#lcVerNon").onclick = () => { fin(false); window.scrollTo({ top: 0, behavior: "smooth" }); };
    bg.addEventListener("click", (e) => { if (e.target === bg) fin(false); });
  });
}

// ---------- Fiche demandée par écrit (demande du propriétaire, 31/12/2026) ----------
// L'enseignant écrit sa demande (« Leçon d'orthographe ni / n'y ») : Fichéo trouve la discipline et la semaine dans la progression
// officielle de la classe, crée la fiche (en-tête rempli comme d'habitude), puis lance l'aide par l'IA si elle est permise
// (le serveur décide : abonnement, essais, 5 par jour). Tout se fait dans le navigateur, sauf l'IA ; la demande est envoyée à l'IA.
const LC_CMD_MAX = 300;
const lcNorm = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[’`]/g, "'");
const LC_CMD_DISC = [
  [/orthograph/, "et1", "orthographe"], [/vocabulaire/, "et1", "vocabulaire"], [/grammaire/, "et2", "grammaire"], [/conjugaison/, "et2", "conjugaison"],
  [/expression ecrite|redaction|production d'ecrit/, "ee"], [/expression orale|langage/, "eo"], [/poesie|recitation|poeme/, "poesie"],
  [/lecture/, "lecture"], [/ecriture|graphisme/, "ecriture"], [/math|calcul|numeration|geometrie|mesure/, "maths"], [/science/, "sciences"],
  [/histoire/, "histoire"], [/geographie/, "geo"], [/edhc|civique|morale/, "edhc"], [/\baec\b|dessin|musique|chant|arts? plastique/, "aec"],
  [/\beps\b|sport|education physique/, "eps"],
];
const LC_CMD_VIDES = new Set(("de du des la le les l d un une et a au aux en sur pour par avec dans fiche fiches lecon lecons seance seances complete "
  + "faire fais fait prepare preparer donne moi je veux voudrais svp stp merci cp1 cp2 ce1 ce2 cm1 cm2 classe niveau sequence apc pnapas "
  + "orthographe vocabulaire grammaire conjugaison lecture ecriture expression ecrite orale math maths mathematiques poesie sciences histoire geographie edhc aec eps").split(" "));
const lcMots = (t) => lcNorm(t).replace(/\b(l|d|j|m|s|t|c|qu)'(?=[a-z])/g, " ").replace(/[«»"“”()\/.,;:!?-]/g, " ").split(/\s+/).map((m) => m.replace(/^'+|'+$/g, ""))
  .filter((m) => m && !LC_CMD_VIDES.has(m) && (m.length > 1 || /\d/.test(m))).map((m) => (m.length > 3 ? m.replace(/[sx]$/, "") : m));
function lcLireCommande(d, modele, texte) {
  const niv = niveauClasse(d), n = lcNorm(texte), mats = lcMatieresDe(niv, modele).map(([k]) => k);
  const nivDit = (n.match(/\b(cp1|cp2|ce1|ce2|cm1|cm2)\b/) || [])[1];
  if (nivDit && nivDit.toUpperCase() !== niv) return { erreur: `Votre demande parle du ${nivDit.toUpperCase()}, mais cette classe est en ${niv}. Ouvrez votre classe de ${nivDit.toUpperCase()} pour créer cette fiche.` };
  const dit = LC_CMD_DISC.find(([re, k]) => re.test(n) && mats.includes(k));
  const mots = [...new Set(lcMots(texte))], sem0 = lcSemaineDe(d, lcAujourdhui()) || 1;
  // Recherche de la leçon dans la progression : le plus de mots en commun, puis la semaine la plus proche d'aujourd'hui
  let best = null;
  if (mots.length) for (const k of dit ? [dit[1]] : mats) for (let s = 1; s <= 32; s++) {
    const brut = rpTexte(d, niv, lcRp(k), s); if (!brut || /^[ée]valuation/i.test(brut)) continue;
    const parts = LC_VOLETS[k] && lcDeux(brut).length === 2 ? lcDeux(brut) : [brut];
    parts.forEach((t, i) => {
      const m = new Set(lcMots(t)), score = mots.filter((x) => m.has(x)).length;
      if (!score) return;
      const volet = parts.length === 2 ? LC_VOLETS[k][i][0] : "";
      if (dit && dit[2] && volet && volet !== dit[2]) return;
      const r = { k, s, volet, score, ecart: Math.abs(s - sem0) };
      if (!best || r.score > best.score || (r.score === best.score && r.ecart < best.ecart)) best = r;
    });
  }
  const sea = (n.match(/seance\s*(?:n\s*°?\s*)?(\d)/) || [])[1];
  const opts = { demande: String(texte).trim().slice(0, LC_CMD_MAX) };
  // Tous les mots trouvés : leçon de la progression ; en partie seulement : la semaine (compétence, thème), avec la leçon écrite par l'enseignant
  if (best && best.score >= mots.length) Object.assign(opts, { discipline: best.k, volet: best.volet || (dit && dit[2]) || "", semaine: best.s, semaineAuto: false, lecon: "", leconAuto: true });
  else if (!mots.length && dit) Object.assign(opts, { discipline: dit[1], volet: dit[2] || "" }); // « Conjugaison » seul : la leçon de cette semaine
  else {
    if (!dit && !best) return { erreur: "Fichéo n'a pas reconnu la discipline. Écrivez-la dans votre demande, par exemple : « Orthographe : ni / n'y » ou « Maths : les nombres 4 et 5 »." };
    // Leçon écrite par l'enseignant : sa demande sans les mots de commande, de niveau et de discipline (modifiable)
    const k = dit ? dit[1] : best.k, re = (LC_CMD_DISC.find((x) => x[1] === k) || [/$^/])[0];
    let lecon = String(texte);
    for (const r of [/^\s*(je veux|je voudrais|fais(-moi)?|faire|pr[ée]pare[rz]?(-moi)?|donne(-moi)?)\s+/i, /^(une |la )?fiche( compl[èe]te)?( de| d['’]une| d['’]un| pour| sur)?\s*/i,
      /^(une |la )?le[çc]ons?( compl[èe]te)?( de| d['’]| sur| pour)?\s*/i]) lecon = lecon.replace(r, "");
    lecon = lecon.replace(/\b(du |au |en )?(CP1|CP2|CE1|CE2|CM1|CM2)\b/gi, " ").replace(/s[ée]ance\s*(n\s*°?\s*)?\d/i, " ");
    // le mot de la discipline (comparé sans accents, retiré du texte d'origine)
    const brut = lcNorm(lecon), m = brut.match(new RegExp("(?:" + re.source.replace(/\\b/g, "") + ")[a-z]*"));
    if (m) lecon = lecon.slice(0, m.index) + " " + lecon.slice(m.index + m[0].length);
    lecon = lecon.replace(/^[\s:,.–-]*(de |du |des |d['’]|sur |en |pour )?/i, "").replace(/[\s:,.–-]+$/g, "").replace(/\s+/g, " ").trim();
    lecon = lecon.charAt(0).toUpperCase() + lecon.slice(1);
    Object.assign(opts, { discipline: k, volet: (dit && dit[2]) || (best && best.volet) || "", lecon: lecon.slice(0, LC_LIM.lecon), leconAuto: false },
      best ? { semaine: best.s, semaineAuto: false } : {});
  }
  if (sea && modele === "pnapas" && Number(sea) <= lcSeaMax(niv, { discipline: opts.discipline })) opts.seanceNo = sea;
  return { opts };
}
function lcCommander(id, modele) {
  const t = $("#lcCmd").value.trim(), msg = $("#lcCmdMsg");
  if (t.length < 3) { msg.innerHTML = `<div class="alert alert-error">Écrivez d’abord la leçon voulue.</div>`; $("#lcCmd").focus(); return; }
  const r = lcLireCommande(state.store.classes[id].data, modele, t);
  if (r.erreur) { msg.innerHTML = `<div class="alert alert-error">${esc(r.erreur)}</div>`; return; }
  try { sessionStorage.setItem("lcIAauto", "1"); } catch { /* navigation privée : l'enseignant cliquera lui-même */ }
  const f = nouvelleLecon(id, modele, r.opts);
  if (!f) { try { sessionStorage.removeItem("lcIAauto"); } catch { /* rien */ } return; }
  try { sessionStorage.setItem("lcIAauto", f.id); } catch { /* rien */ }
}

const lcSansNiveau = (id) => `<div class="alert alert-info">Indiquez d’abord le niveau de la classe (du CP1 au CM2) dans <a href="#/classe/${id}">Ma classe</a> : Fichéo pourra alors retrouver la leçon de la semaine.</div>`;
const lcAutreNiveau = (id, niv) => `<div class="alert alert-info">Les fiches de leçon APC sont pour les classes du CP1 au CM2. Votre classe est en ${esc(niv)}.</div>`;
const lcHorsPn = (id, niv) => `<div class="alert alert-info">Les fiches pratiques PNAPAS sont pour le français et les mathématiques, du CP1 au CE2. Votre classe est en ${esc(niv)} : préparez vos leçons avec les <a href="#/classe/${id}/lecons">fiches de leçon APC</a>.</div>`;
// Message à afficher si la classe n'a pas droit au modèle (sans niveau, hors CP1–CM2, ou PNAPAS hors CP1–CE2), sinon ""
const lcRefus = (id, niv, m) => (!niv ? lcSansNiveau(id) : !LC_NIVEAUX.includes(niv) ? lcAutreNiveau(id, niv) : m === "pnapas" && !lcCpCe(niv) ? lcHorsPn(id, niv) : "");

// ---------- Écran : liste ----------
function renderLecons(id, modele = "apc") {
  const c = state.store.classes[id];
  if (!c || c.deleted) { location.hash = "#/"; return; }
  const d = c.data, niv = niveauClasse(d), pn = modele === "pnapas", liste = lcTri(leconsDe(d)).filter((f) => lcModeleDe(niv, f) === modele);
  const head = `<a href="#/classe/${id}" class="btn btn-text back">${ic("back")} ${esc(d.classe || "Ma classe")}</a>
    <div class="page-head"><div><h1>${pn ? "Fiches pratiques PNAPAS" : "Fiches de leçon APC"}</h1><p class="muted">${pn ? "Français et mathématiques, du CP1 au CE2." : "Modèle APC, toutes les disciplines, du CP1 au CM2."} Choisissez la discipline : Fichéo remplit la date, le niveau, la semaine et la leçon du guide.</p></div></div>`;
  if (lcRefus(id, niv, modele)) { setView(head + lcRefus(id, niv, modele)); return; }
  setView(`${head}
    ${liste.map((f) => {
      const l = lcLecon(d, f), s = lcSemaine(d, f);
      return `<a class="card class-card" href="#/classe/${id}/lecon/${f.id}">
        <span class="badge orange">${ic("edit")}</span>
        <span class="grow"><h2>${l ? esc(l) : "Leçon à préciser"}</h2><span class="muted">${esc(lcMinus(lcNomDisc(niv, f.discipline)))}${lcVolet(f) ? " – " + esc(lcMinus(lcNomVolet(f))) : ""}${f.date ? " · " + dateCourte(f.date) : ""}${s ? ` · semaine <span class="num">${s}</span>` : ""}</span></span>
        ${ic("chev", "ic chev")}</a>`;
    }).join("") || `<div class="card empty"><span class="badge orange" style="margin:0 auto 12px">${ic("edit")}</span><h2>Aucune fiche pour l’instant</h2><p style="margin-top:6px">Créez une fiche : l’en-tête se remplit tout seul d’après les progressions officielles.</p></div>`}
    <section class="card lc-cmd"><h2>${ic("bulb")} Demandez votre fiche</h2>
      <p class="muted small">Écrivez la leçon voulue. Fichéo trouve la discipline et la semaine dans la progression, puis l’IA prépare la fiche.</p>
      <label class="field"><span class="sr-only">Votre demande</span><textarea class="input" id="lcCmd" rows="2" maxlength="${LC_CMD_MAX}" placeholder="${pn ? (lcCp(niv) ? "Ex. : Lecture, la lettre n, séance 2" : "Ex. : Grammaire, le nom et ses déterminants") : lcCp(niv) ? "Ex. : EDHC, l’hygiène corporelle" : "Ex. : Leçon d’orthographe ni / n’y"}"></textarea></label>
      <button id="lcCmdBtn" class="btn btn-primary btn-block">${ic("bulb")} Créer la fiche</button><div id="lcCmdMsg" style="margin-top:8px"></div></section>
    <button id="newLecon" class="btn btn-accent">${ic("plus")} ${pn ? "Nouvelle fiche pratique PNAPAS" : "Nouvelle fiche de leçon APC"}</button>
    ${lcCpCe(niv) ? `<p class="muted small" style="margin-top:12px">${pn ? `Pour une leçon sur le modèle APC : <a href="#/classe/${id}/lecons">fiches de leçon APC</a>.` : `Pour le français et les maths sur le modèle PNAPAS : <a href="#/classe/${id}/pnapas">fiches pratiques PNAPAS</a>.`}</p>` : ""}
    ${liste.length >= LC_MAX ? `<p class="muted small" style="margin-top:8px">${LC_MAX} fiches au plus par classe : supprimez les plus anciennes pour en créer d’autres.</p>` : ""}`);
  $("#newLecon").onclick = () => nouvelleLecon(id, modele);
  if ($("#lcCmdBtn")) $("#lcCmdBtn").onclick = () => lcCommander(id, modele);
}

// ---------- Écran : saisie ----------
function renderLecon(id, lid) {
  const c = state.store.classes[id];
  const f0 = c && !c.deleted && leconsDe(c.data).find((x) => x.id === lid);
  if (!f0) { location.hash = c ? `#/classe/${id}/lecons` : "#/"; return; }
  const d = c.data, niv = niveauClasse(d), modele = lcModeleDe(niv, f0), pn = modele === "pnapas", cp = pn && lcCp(niv), liste = `#/classe/${id}/${lcListe(modele)}`;
  if (lcRefus(id, niv, modele)) { setView(`<a href="#/classe/${id}" class="btn btn-text back">${ic("back")} Ma classe</a>` + lcRefus(id, niv, modele)); return; }
  let mats = lcMatieresDe(niv, modele);
  if (!mats.some(([k]) => k === f0.discipline)) mats = [...mats, [f0.discipline, lcNomDisc(niv, f0.discipline) || f0.discipline]];
  const fiche = () => leconsDe(c.data).find((x) => x.id === lid);
  const save = (fn) => update(id, (dd) => fn(leconsDe(dd).find((x) => x.id === lid)));
  if (lcDerVide(f0.deroulement) && lcDerModele(f0.deroulement) && f0.deroulement.map((x) => x.phase).join("|") !== lcPhases(f0.discipline, pn, cp ? "" : lcVolet(f0)).join("|")) save((x) => lcDerSuit(x, pn));
  const f = fiche();
  const champ = (k, label, ph = "") => `<label class="field"><span>${label}</span><input class="input" data-k="${k}" maxlength="${LC_LIM[k]}" placeholder="${ph}" value="${esc(f[k] || "")}"></label>`;
  const optSem = () => { const a = lcSemaineDe(d, fiche().date); return `<option value="auto"${fiche().semaineAuto ? " selected" : ""}>${a ? `Semaine ${a} (d’après la date)` : "D’après la date (hors année scolaire)"}</option>${[...Array(32)].map((_, i) => `<option value="${i + 1}"${!fiche().semaineAuto && Number(fiche().semaine) === i + 1 ? " selected" : ""}>Semaine ${i + 1}</option>`).join("")}`; };
  const ligneHab = (x, i) => `<div class="lc-ligne" data-i="${i}"><div class="p2-line"><input class="input" data-hab="h" data-i="${i}" maxlength="${LC_LIM.h}" list="lc-hab" placeholder="${pn ? "Verbe (ex. Lire)" : "Habileté (ex. Identifier)"}" value="${esc(x.h)}"><button class="btn btn-text danger" data-delhab="${i}" aria-label="Supprimer cette ligne">${ic("trash")}</button></div>
      <textarea class="input short" rows="2" data-hab="c" data-i="${i}" maxlength="${LC_LIM.c}" placeholder="Contenus">${esc(x.c)}</textarea></div>`;
  const ligneDer = (x, i) => `<details class="card day lc-der"${i === 0 ? " open" : ""}><summary><span class="grow"><h2>${esc(x.phase) || `Étape ${i + 1}`}</h2></span>${ic("chev", "ic chev day-chev")}</summary><div class="seance">
      <div class="p2-line"><input class="input" data-der="phase" data-i="${i}" maxlength="${LC_LIM.phase}" placeholder="Phase ou étape (ex. Présentation)" value="${esc(x.phase)}"><button class="btn btn-text danger" data-delder="${i}" aria-label="Supprimer cette étape">${ic("trash")}</button></div>
      ${cp ? `<label class="field"><span>Je fais / Nous faisons / Tu fais</span><select class="input" data-der="mod" data-i="${i}"><option value="">—</option>${LC_MOD.map((m) => `<option${x.mod === m ? " selected" : ""}>${m}</option>`).join("")}</select></label>` : ""}
      <label class="field"><span>Activités de l’enseignant</span><textarea class="input" rows="3" data-der="ens" data-i="${i}" maxlength="${LC_LIM.ens}">${esc(x.ens)}</textarea></label>
      <label class="field"><span>Stratégie pédagogique</span><input class="input" data-der="strat" data-i="${i}" maxlength="${LC_LIM.strat}" list="lc-strat" placeholder="TC, TI, TG…" value="${esc(x.strat)}"></label>
      <label class="field"><span>Activités des élèves</span><textarea class="input" rows="3" data-der="elev" data-i="${i}" maxlength="${LC_LIM.elev}">${esc(x.elev)}</textarea></label>
      <label class="field"><span>Image d’illustration (dessinée par Fichéo)</span><select class="input" data-ill="t" data-i="${i}">${ILL_TYPES.map(([k, n]) => `<option value="${k}"${(x.ill?.t || "") === k ? " selected" : ""}>${n}</option>`).join("")}</select></label>
      <div data-illz="${i}"${x.ill?.t ? "" : " hidden"}><label class="field"><span>Ce qu’il faut dessiner</span><input class="input" data-ill="d" data-i="${i}" maxlength="160" value="${esc(x.ill?.d || "")}" placeholder="${esc(illAide(x.ill?.t))}"><small class="muted" data-illaide="${i}">${esc(illAide(x.ill?.t))}</small></label>
      <div class="lc-ill-ap" data-illap="${i}">${lcIllus(x.ill) || '<span class="small muted">Rien à dessiner pour l’instant : vérifiez l’exemple ci-dessus.</span>'}</div></div></div></details>`;

  setView(`<div id="lcv"><a href="${liste}" class="btn btn-text back">${ic("back")} ${pn ? "Fiches pratiques PNAPAS" : "Fiches de leçon APC"}</a>
    <div class="page-head"><div><h1 id="lcTitre"></h1><p class="muted" id="lcSous"></p></div></div>
    <div id="lcRevoir"></div>
    <section class="card">
      <div class="card-head"><span class="badge">${ic("school")}</span><h2>${pn ? "En-tête de la fiche pratique PNAPAS" : "En-tête de la fiche de leçon APC"}</h2></div>
      ${pn && !cp ? champ("theme", "Thème", "Ex. Les lieux de vie et la vie culturelle") : `<label class="field"><span>Compétence</span><textarea class="input" rows="2" id="lcComp" maxlength="${LC_LIM.competence}" placeholder="Ex. Compétence 1 : Traiter une situation…"></textarea><small id="lcCompAide" class="muted"></small></label>
      <label class="field"><span>Thème</span><input class="input" id="lcTheme" maxlength="${LC_LIM.theme}" placeholder="Ex. Le corps humain"><small id="lcThemeAide" class="muted"></small></label>`}
      <div class="grid2">
        <label class="field"><span>Discipline</span><select class="input" id="lcDisc">${mats.map(([k, l]) => `<option value="${k}"${f.discipline === k ? " selected" : ""}>${lcMinus(l)}</option>`).join("")}</select></label>
        <div class="field" id="lcVoletC"><span>${pn ? "Séquence de" : "Séance de"}</span><button type="button" class="input lc-volet-b" id="lcVoletB"></button></div>
        <label class="field"><span>Date</span><input class="input" type="date" id="lcDate" value="${esc(f.date)}"></label>
        <label class="field"><span>Semaine</span><select class="input" id="lcSem">${optSem()}</select></label>
        <div class="field"><span>Niveau</span><div class="lc-fixe" id="lcNiv">${esc(niv)}</div></div>
      </div>
      <label class="field"><span>${pn && !cp ? "Séquence" : "Leçon"}</span><textarea class="input short" rows="2" id="lcLecon" maxlength="${LC_LIM.lecon}"></textarea></label>
      <p class="small lc-aide" id="lcAide"></p>
      ${pn ? `<div class="grid2" id="lcSeaLec"><label class="field"><span>Séance</span><select class="input" id="lcSeaNo"><option value="">Choisir</option>${[...Array(cp ? 5 : 4)].map((_, k) => k + 1).map((n) => `<option value="${n}"${String(f.seanceNo) === String(n) ? " selected" : ""}>${n}/${cp ? 5 : 4}</option>`).join("")}</select></label><label class="field"><span>Nom de la séance</span><input class="input" id="lcSeaNom" maxlength="${LC_LIM.seanceNom}" placeholder="Ex. Lecture-prononciation"></label></div>` : ""}
      <label class="field"${pn ? " hidden" : ""}><span>Séance</span><input class="input" id="lcSeance" maxlength="${LC_LIM.seance}" placeholder="Ex. Identification des parties du corps humain (1)"></label>
      <p class="small lc-aide" id="lcSeanceAide"${pn ? " hidden" : ""}></p>
      ${pn ? champ("support", "Support", "Ex. Texte du livre de français, bande dessinée") : ""}
      <label class="field"><span>Matériel</span><input class="input" id="lcMat" maxlength="${LC_LIM.materiel}" placeholder="Ex. Planche, ardoises, craie"></label>
      <p class="small lc-aide" id="lcMatAide"></p>
      <div class="grid2">${champ("documentation", pn ? "Documents" : "Documentation", LC_DOC_DEF)}${champ("duree", "Durée", "Ex. 30 min")}${pn && !cp ? champ("ficheNo", "Fiche N°", "Ex. 12") : ""}</div>
    </section>
    <section class="card lc-ia" id="lcIA" hidden></section>
    <h2 class="part">${pn ? "Contenus" : "Habiletés et contenus"}</h2>
    <section class="card"><div id="lcHab"></div><button class="btn btn-text" id="addHab">${ic("plus")} Ligne</button></section>
    <datalist id="lc-hab">${["Identifier", "Nommer", "Connaître", "Lire", "Écrire", "Dire", "Produire", "Utiliser", "Appliquer", "Expliquer"].map((x) => `<option value="${x}">`).join("")}</datalist>
    <datalist id="lc-strat">${LC_STRAT.map((x) => `<option value="${x}">`).join("")}</datalist>
    <h2 class="part" id="lcSitT">${lcSitLabel(pn, f.discipline, niv)}</h2>
    ${pn ? `<p class="small muted" style="margin:-4px 0 8px">Courte et concrète, liée à l’objectif de la séquence : une image à observer, un court récit, un dialogue, une question-problème, un objet à manipuler ou une scène familière, avec quelques questions.</p>` : ""}
    <section class="card" id="lcSitCarte"><textarea class="input" rows="4" id="lcSit" maxlength="${LC_LIM.situation}" placeholder="${pn ? "Ex. L’enseignant.e présente l’image de la cour de l’école. « Que voyez-vous sur cette image ? Que font-ils ? »" : "Ex. Les élèves du CP1 sont en leçon de…"}">${esc(f.situation)}</textarea></section>
    <h2 class="part">Déroulement</h2>
    <div id="lcDer"></div><button class="btn btn-text" id="addDer">${ic("plus")} Étape</button>
    <div class="pass-nav"><a class="btn btn-accent" id="lcImprimer" href="#/classe/${id}/lecon/${lid}/fiche">${ic("print")} Fiche à imprimer</a></div>
    <button id="delLecon" class="btn btn-text danger">${ic("trash")} Supprimer cette fiche</button></div>`);

  // Cases remplies par Fichéo : leçon, aide, titre (recalculés quand la date, la semaine ou la discipline changent)
  const maj = (aussiLecon = true) => {
    const x = fiche(), s = lcSemaine(d, x), g = lcGuide(d, x), l = lcLecon(d, x);
    if (aussiLecon) $("#lcLecon").value = l;
    $("#lcLecon").placeholder = g ? "" : "Écrivez la leçon";
    $("#lcTitre").textContent = l || "Nouvelle fiche";
    $("#lcSitT").textContent = lcSitLabel(pn, x.discipline, niv);
    $("#lcVoletC").hidden = !LC_VOLETS[x.discipline];
    if ($("#lcSeaLec")) { $("#lcSeaLec").hidden = !cp && x.discipline !== "lecture"; if (document.activeElement !== $("#lcSeaNom")) $("#lcSeaNom").value = lcSeaNom(c.data, x); }
    $("#lcVoletB").textContent = lcNomVolet(x) || "Choisir";
    $("#lcSous").textContent = [lcMinus(lcNomDisc(niv, x.discipline)) + (lcVolet(x) ? " – " + lcMinus(lcNomVolet(x)) : ""), x.date ? dateCourte(x.date) : "", s ? `semaine ${s}` : ""].filter(Boolean).join(" · ");
    const aide = $("#lcAide");
    if (!s) aide.innerHTML = "Choisissez la semaine : Fichéo retrouvera la leçon du guide.";
    else if (x.leconAuto && g) aide.innerHTML = `${ic("check")} Leçon de la semaine ${s}, d’après la <a href="#/classe/${id}/repartition">Répartition mensuelle</a>.`;
    else if (x.leconAuto) aide.innerHTML = `Rien dans le guide pour la semaine ${s} dans cette discipline : écrivez la leçon.`;
    else aide.innerHTML = g && g !== l ? `Leçon écrite par vous. <button type="button" class="btn btn-text btn-sm" id="lcGuide">Reprendre celle du guide</button>` : "";
    const b = $("#lcGuide"); if (b) b.onclick = () => { save((y) => { y.leconAuto = true; y.lecon = ""; }); maj(); };
    majAuto();
  };
  // Séance et matériel : remplis par Fichéo, modifiables ; bouton pour revenir à la proposition de Fichéo
  const AUTO = [["seance", "#lcSeance", "#lcSeanceAide", (x) => lcSeanceAuto(c.data, x)], ["materiel", "#lcMat", "#lcMatAide", (x) => LC_MATERIEL[x.discipline] || ""],
    ...(pn && !cp ? [] : [["competence", "#lcComp", "#lcCompAide", (x) => lcCtAuto(c.data, x, "competence")], ["theme", "#lcTheme", "#lcThemeAide", (x) => (lcThemeProg(c.data, x) ? lcCtAuto(c.data, x, "theme") : "")]])];
  const majAuto = (sauf = "") => {
    const x = fiche();
    for (const [k, champ, aide, auto] of AUTO) {
      const a = auto(x), est = lcAuto(x, k);
      if (k !== sauf) $(champ).value = est ? a : x[k] || "";
      $(aide).innerHTML = est ? (a ? `${ic("check")} Rempli par Fichéo. Vous pouvez le modifier.`
          : k === "theme" && !lcThemeProg(c.data, x) ? "Facultatif : les fiches de lecture du CP n'ont pas de thème."
          : k === "theme" || k === "competence" ? `Le programme officiel ne donne pas ${k === "theme" ? "de thème" : "de compétence"} pour cette semaine : écrivez-${k === "theme" ? "le" : "la"} vous-même si besoin.` : "")
        : a && a !== x[k] ? `Écrit par vous. <button type="button" class="btn btn-text btn-sm" data-auto="${k}">Reprendre celui de Fichéo</button>` : "";
    }
    view.querySelectorAll("[data-auto]").forEach((b) => (b.onclick = () => { const k = b.dataset.auto; save((y) => { y[k + "Auto"] = true; y[k] = ""; }); majAuto(); }));
  };
  maj();

  const drawHab = () => { const h = fiche().habiletes; $("#lcHab").innerHTML = h.map(ligneHab).join(""); $("#addHab").hidden = h.length >= LC_HAB_MAX; };
  const drawDer = () => { const r = fiche().deroulement; $("#lcDer").innerHTML = r.map(ligneDer).join(""); $("#addDer").hidden = r.length >= LC_DER_MAX; };
  drawHab(); drawDer();

  const choixVolet = async () => {
    const x = fiche(); if (!LC_VOLETS[x.discipline]) return;
    const v = await lcChoisirVolet(x.discipline, lcVolet(x), pn);
    if (v) { save((y) => { y.volet = v; if (!cp) lcDerSuit(y, pn); }); drawDer(); maj(); }
  };
  $("#lcVoletB").onclick = choixVolet;
  $("#lcDisc").onchange = (e) => {
    // Étapes déjà écrites : on demande avant de les remplacer par celles de la nouvelle discipline (rien n'est effacé sans accord)
    const nom = (e.target.selectedOptions[0] || {}).textContent || "";
    const remplacer = !lcDerVide(fiche().deroulement) && confirm(`Remplacer les étapes du déroulement par celles de « ${nom} » ? Ce qui est écrit dans les étapes sera effacé.`);
    save((x) => { x.discipline = e.target.value; x.volet = ""; if (remplacer || !x.deroulement.length) x.deroulement = lcPhases(x.discipline, pn).map((phase) => ({ phase, ens: "", strat: "", elev: "" })); else lcDerSuit(x, pn); const p = lcPrec(c.data, x.discipline, lid, modele); if (!x.duree && p?.duree) x.duree = p.duree;
    });
    for (const k of ["duree"]) { const el = view.querySelector(`[data-k="${k}"]`); if (el) el.value = fiche()[k] || ""; }
    drawDer(); maj(); choixVolet();
  };
  $("#lcDate").onchange = (e) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(e.target.value)) return;
    save((x) => { x.date = e.target.value; }); $("#lcSem").innerHTML = optSem(); maj();
  };
  $("#lcSem").onchange = (e) => {
    const v = e.target.value;
    save((x) => { x.semaineAuto = v === "auto"; x.semaine = v === "auto" ? null : Number(v); }); maj();
  };
  $("#lcLecon").addEventListener("input", (e) => {
    const v = e.target.value.replace(/\s+/g, " ").trim().slice(0, LC_LIM.lecon);
    save((y) => { if (v === lcGuide(c.data, y)) { y.leconAuto = true; y.lecon = ""; } else { y.leconAuto = false; y.lecon = v; } });
    maj(false);
  });
  for (const [k, champ, , auto] of AUTO) $(champ).addEventListener("input", (e) => {
    const v = e.target.value.slice(0, LC_LIM[k]);
    save((y) => { if (v.trim() === auto(y)) { y[k + "Auto"] = true; y[k] = ""; } else { y[k + "Auto"] = false; y[k] = v; } });
    majAuto(k);
  });
  const seaNo = $("#lcSeaNo");
  if (seaNo) {
    seaNo.onchange = () => { save((x) => { x.seanceNo = seaNo.value; }); $("#lcSeaNom").value = lcSeaNom(c.data, fiche()); };
    $("#lcSeaNom").addEventListener("input", (e) => {
      const v = e.target.value.slice(0, LC_LIM.seanceNom);
      save((y) => { if (v.trim() === lcSeaNomAuto(c.data, y)) { y.seanceNomAuto = true; y.seanceNom = ""; } else { y.seanceNomAuto = false; y.seanceNom = v; } });
    });
  }
  view.querySelectorAll("[data-k]").forEach((el) => el.addEventListener("input", () => save((x) => { x[el.dataset.k] = el.value.slice(0, LC_LIM[el.dataset.k]); })));
  $("#lcSit").addEventListener("input", (e) => save((x) => { x.situation = e.target.value.slice(0, LC_LIM.situation); }));
  $("#lcHab").addEventListener("input", (e) => { const el = e.target; if (el.dataset.hab) save((x) => { x.habiletes[+el.dataset.i][el.dataset.hab] = el.value.slice(0, LC_LIM[el.dataset.hab]); }); });
  $("#lcDer").addEventListener("input", (e) => {
    const el = e.target; if (!el.dataset.der) return;
    save((x) => { x.deroulement[+el.dataset.i][el.dataset.der] = el.value.slice(0, LC_LIM[el.dataset.der]); });
    if (el.dataset.der === "phase") el.closest("details").querySelector("summary h2").textContent = el.value || `Étape ${+el.dataset.i + 1}`;
  });
  // Illustration d'une étape : type et données, aperçu tout de suite
  const majIll = (el) => {
    const i = +el.dataset.i, t = view.querySelector(`[data-ill="t"][data-i="${i}"]`).value, dEl = view.querySelector(`[data-ill="d"][data-i="${i}"]`);
    save((x) => { const r = x.deroulement[i]; if (t) r.ill = { t, d: dEl.value.slice(0, 160) }; else delete r.ill; });
    const ill = fiche().deroulement[i].ill;
    view.querySelector(`[data-illz="${i}"]`).hidden = !t;
    dEl.placeholder = illAide(t); view.querySelector(`[data-illaide="${i}"]`).textContent = illAide(t);
    view.querySelector(`[data-illap="${i}"]`).innerHTML = lcIllus(ill) || '<span class="small muted">Rien à dessiner pour l’instant : vérifiez l’exemple ci-dessus.</span>';
  };
  $("#lcDer").addEventListener("input", (e) => { if (e.target.dataset.ill) majIll(e.target); });
  $("#lcHab").addEventListener("click", (e) => {
    const b = e.target.closest("[data-delhab]"); if (!b) return;
    const i = +b.dataset.delhab, x = fiche().habiletes[i];
    if ((x.h || x.c) && !confirm("Supprimer cette ligne et ce que vous y avez écrit ?")) return;
    save((y) => y.habiletes.splice(i, 1)); drawHab();
  });
  $("#lcDer").addEventListener("click", (e) => {
    const b = e.target.closest("[data-delder]"); if (!b) return;
    e.preventDefault();
    const i = +b.dataset.delder, x = fiche().deroulement[i];
    if ((x.ens || x.elev || x.strat) && !confirm(`Supprimer l’étape « ${x.phase || i + 1} » et ce que vous y avez écrit ?`)) return;
    save((y) => y.deroulement.splice(i, 1)); drawDer();
  });
  $("#addHab").onclick = () => { if (fiche().habiletes.length < LC_HAB_MAX) { save((y) => y.habiletes.push({ h: "", c: "" })); drawHab(); } };
  $("#addDer").onclick = () => { if (fiche().deroulement.length < LC_DER_MAX) { save((y) => y.deroulement.push({ phase: "", ens: "", strat: "", elev: "" })); drawDer(); const t = view.querySelectorAll("#lcDer details"); t[t.length - 1].open = true; } };
  lcIA(id, lid, niv, modele, fiche, save, () => { drawHab(); drawDer(); $("#lcSit").value = fiche().situation; });
  // Fiche remplie par l'IA : relecture demandée avant d'imprimer (demande du propriétaire, 31/12/2026)
  const revoir = () => { $("#lcRevoir").innerHTML = fiche().aReviser ? lcRevoirHtml() : ""; };
  revoir();
  $("#lcImprimer").onclick = (e) => {
    if (!fiche().aReviser) return;
    e.preventDefault();
    lcVerifier(fiche()).then((ok) => { if (!ok) return; save((y) => { y.aReviser = false; }); location.hash = `#/classe/${id}/lecon/${lid}/fiche`; });
  };
  lcRevoirMaj = revoir;
  $("#delLecon").onclick = () => {
    if (!confirm("Supprimer cette fiche ? Cette action est définitive.")) return;
    update(id, (dd) => { dd.lecons = leconsDe(dd).filter((x) => x.id !== lid); });
    toast("Fiche supprimée."); location.hash = liste;
  };
}

// ---------- Aide par l'IA (abonnés ; à partir du 7 janvier 2027, premiers abonnés et formule « Fiches de leçon + IA » déjà achetée ; plus vendue depuis le 01/01/2027) : propose habiletés, situation et déroulement d'après l'en-tête ----------
// Le serveur décide de tout (en service, abonné, 5 par jour) ; sans réseau ou hors service, la carte reste cachée.
async function lcIA(id, lid, niv, modele, fiche, save, redessiner) {
  const cp = modele === "pnapas" && lcCp(niv);
  const zone = $("#lcIA"); if (!zone || !navigator.onLine) return; // non connecté : le serveur répond 401, la carte reste cachée
  let etat;
  try { etat = await api("/api/ia/lecon"); } catch { return; }
  if (!etat.actif || !document.body.contains(zone)) return;
  zone.hidden = false;
  const essai = !etat.abonne && etat.essai;
  if (!etat.abonne && !(essai && etat.essaiRestantes > 0)) {
    if (essai) { zone.innerHTML = `<p class="small"><b>${ic("bulb")} Aide par l’IA</b> : vous avez utilisé vos ${etat.essaiTotal} essais gratuits. Abonnez-vous pour continuer à remplir vos fiches avec l’IA. <a href="#/abonnement${etat.formuleLecons ? "/lecons" : ""}">Voir les formules</a></p>`; return; }
    zone.innerHTML = `<p class="small"><b>${ic("bulb")} Aide par l’IA</b> : Fichéo peut proposer les habiletés, la situation et le déroulement de cette fiche. ${etat.formuleLecons ? `Réservé aux premiers abonnés (abonnement à l’année pris avant le 7 janvier 2027).` : `Réservé aux abonnés. <a href="#/abonnement">Voir les formules</a>`}</p>`;
    return;
  }
  const dessiner = (reste, msg = "", ok = false) => {
    zone.innerHTML = `<button type="button" class="btn btn-primary btn-block" id="lcIABtn"${reste > 0 ? "" : " disabled"}>${ic("bulb")} Remplir avec l’aide de l’IA</button>
      <p class="small muted" style="margin-top:8px" id="lcIAInfo">${reste > 0 ? `${modele === "pnapas" ? "D’après la séquence et la durée." : "D’après la leçon, la séance et la durée."} ${essai ? `Essai gratuit : il vous reste ${reste} essai${reste > 1 ? "s" : ""} de l’IA.` : `Encore ${reste} proposition${reste > 1 ? "s" : ""} aujourd’hui.`}` : essai ? "Vous avez utilisé vos essais gratuits de l’IA. Abonnez-vous pour continuer." : "Vous avez utilisé vos propositions d’aujourd’hui. Revenez demain."}</p>
      ${msg ? `<div class="alert ${ok ? "alert-info" : "alert-error"}" id="lcIAMsg" style="margin-top:8px">${msg}</div>` : ""}`;
    const b = $("#lcIABtn"); if (b) b.onclick = () => lancer(reste);
  };
  let auto = false;
  try { auto = sessionStorage.getItem("lcIAauto") === lid; if (auto) sessionStorage.removeItem("lcIAauto"); } catch { /* rien */ }
  const lancer = async (reste) => {
    const x = fiche(), lecon = lcLecon(c0().data, x);
    if (!lecon || lecon.length < 3) { toast(modele === "pnapas" ? "Écrivez d’abord la séquence." : "Écrivez d’abord la leçon."); $("#lcLecon").focus(); return; }
    if (!navigator.onLine) { toast("Pas de connexion internet. Réessayez quand vous êtes connecté."); return; }
    const rempli = x.situation.trim() || x.habiletes.some((h) => h.h || h.c) || x.deroulement.some((r) => r.ens || r.elev);
    if (rempli && !confirm("L’IA va remplacer les habiletés, la situation et le déroulement déjà écrits. Continuer ?")) return;
    const b = $("#lcIABtn"); b.disabled = true; b.innerHTML = `${ic("bulb")} L’IA prépare votre fiche…`;
    $("#lcIAInfo").textContent = "Cela peut prendre jusqu’à une minute. Restez sur cette page.";
    try {
      const r = await api("/api/ia/lecon", { method: "POST", body: JSON.stringify({ niveau: niv, modele, discipline: x.discipline, volet: lcVolet(x), competence: lcCompetence(c0().data, x), theme: lcTheme(c0().data, x) || "", support: x.support || "", lecon, seance: modele === "pnapas" ? lcSeaLec(c0().data, x) : lcSeance(c0().data, x), materiel: lcMateriel(x),
        documentation: x.documentation || LC_DOC_DEF, duree: x.duree, semaine: lcSemaine(c0().data, x),
        consigne: x.demande || "", precedente: lcPrecedente(c0().data, x) }) });
      if (!document.body.contains(zone)) return;
      const dc = c0().data, vide = { competence: (cp || modele !== "pnapas") && !lcCompetence(dc, x), theme: !lcTheme(dc, x) && lcThemeProg(dc, x) };
      save((y) => {
        y.habiletes = r.fiche.habiletes; y.situation = r.fiche.situation; y.deroulement = r.fiche.deroulement; y.aReviser = true;
        // Compétence et thème : proposés par l'IA seulement si la case était vide (jamais à la place du programme ou de l'enseignant)
        for (const k of ["competence", "theme"]) if (vide[k] && r.fiche[k]) { y[k] = r.fiche[k].slice(0, LC_LIM[k]); y[k + "Auto"] = false; }
      });
      redessiner(); lcRevoirMaj();
      dessiner(r.restantes, "Proposition de l’IA : relisez-la et corrigez-la avant d’imprimer (voir la liste en haut de la fiche). Vous restez l’auteur de votre fiche.", true);
      const haut = $("#lcRevoir"); if (haut) haut.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (e) {
      if (!document.body.contains(zone)) return;
      const d = e.data || {};
      dessiner(typeof d.restantes === "number" ? d.restantes : reste, esc(e.status ? e.message : "Pas de connexion internet. Réessayez quand vous êtes connecté.")
        + (e.status >= 500 ? ` <a href="${waLien("Bonjour Fichéo, l’aide par l’IA ne marche pas sur ma fiche de leçon.")}" target="_blank" rel="noopener">Écrire sur WhatsApp</a>` : ""));
    }
  };
  const c0 = () => state.store.classes[id];
  dessiner(etat.restantes);
  if (auto && etat.restantes > 0) lancer(etat.restantes);
}

// En français PNAPAS, la rubrique porte sur le support et la mise en situation ; en maths, c'est la situation d'apprentissage
// PNAPAS : la situation d'apprentissage est devenue la « mise en situation » (document de formation du propriétaire, 23/12/2026)
const lcSitLabel = (pn, disc, niv) => (pn && !lcCp(niv) ? "Mise en situation" : disc === "eps" ? "Exemple de situation" : "Situation d’apprentissage");

// ---------- Fiche à imprimer (A4 portrait) ----------
// En-tête imprimé : seules les cases remplies apparaissent (le maître vide une case pour l'enlever de sa fiche : demande du propriétaire,
// 31/12/2026) ; la leçon, la date et le niveau sont toujours imprimés. Deux colonnes de cases, une colonne grise entre elles si besoin,
// puis des lignes pleine largeur (matériel, documentation).
const lcPlein = (x) => String(x || "").replace(/<[^>]*>|&nbsp;/g, "").trim() !== "";
function lcTete(l, { gauche, droite, plein = [], cols, gris = false }) {
  const g = gauche.filter((x) => x[2] || lcPlein(x[1])), dr = droite.filter((x) => x[2] || lcPlein(x[1])), pl = plein.filter((x) => lcPlein(x[1]));
  const n = Math.max(g.length, dr.length), vide = "<th></th><td></td>", larg = cols.length - 1;
  const lignes = Array.from({ length: n }, (_, k) => `<tr>${g[k] ? l(g[k][0], g[k][1]) : vide}${gris && k === 0 ? `<td class="lc-gris" rowspan="${n}"></td>` : ""}${dr[k] ? l(dr[k][0], dr[k][1]) : vide}</tr>`).join("");
  return `<table class="lc-head"><colgroup>${cols.map((w) => `<col style="width:${w}%">`).join("")}</colgroup>${lignes}${pl.map(([a, b]) => `<tr><th>${a}</th><td colspan="${larg}">${b}</td></tr>`).join("")}</table>`;
}

function ficheLecon(d, f) {
  // Fiche pratique du CE2 venue de la banque : modèle des fiches pratiques du CE2 (public/app/banque.js)
  if (f.ce2 && f.ce2.titre && typeof bqFicheCe2 === "function") return bqFicheCe2(d, f);
  // Fiche APC venue de la banque : modèle « Fiche APC recadrée » (public/app/banque.js)
  if (f.apcBq && f.modele !== "pnapas" && typeof bqFicheApc === "function") return bqFicheApc(d, f);
  const niv = niveauClasse(d), s = lcSemaine(d, f);
  const t = (x) => esc(x || "").replace(/\n/g, "<br>");
  const hab = f.habiletes.filter((x) => (x.h || "").trim() || (x.c || "").trim());
  const habs = (hab.length ? hab : [{}, {}, {}]).map((x) => `<tr><td class="lc-hab">${t(x.h)}</td><td>${t(x.c)}</td></tr>`).join("");
  const der = lcDerVide(f.deroulement) && lcDerModele(f.deroulement) ? [] : f.deroulement.filter((x) => (x.phase || "").trim() || (x.ens || "").trim() || (x.elev || "").trim());
  const ders = (der.length ? der : lcPhases(f.discipline, lcEstPn(d, f), lcVolet(f)).map((phase) => ({ phase }))).map((x) => `<tr><td class="lc-phase">${t(x.phase)}</td><td>${t(x.ens)}</td><td class="lc-st">${t(x.strat)}</td><td>${t(x.elev)}${lcIllus(x.ill)}</td></tr>`).join("");
  const l = (a, b) => `<th>${a}</th><td>${b}</td>`, pn = lcEstPn(d, f);
  // Identité imprimée sur chaque fiche, dans l'ordre hiérarchique (DRENA, IEPP, école, enseignant), pour qu'une fiche
  // ne serve pas à un autre enseignant (demande du propriétaire, 23/12/2026). Le nom est celui fixé pour les fiches du compte.
  const u = state.user || {}, nomEns = (typeof nomFichesActuel === "function" && nomFichesActuel()) || d.enseignant || u.name || "", idt = identiteFiche(d);
  const ident = `<table class="lc-head lc-ident"><colgroup><col style="width:13%"><col style="width:37%"><col style="width:16%"><col style="width:34%"></colgroup>
      <tr><th>DRENA</th><td>${esc(idt.drena)}</td><th>IEPP</th><td>${esc(idt.iepp)}</td></tr>
      <tr><th>École</th><td>${esc(idt.ecole)}</td><th>Enseignant(e)</th><td>${esc(nomEns)}</td></tr>
      <tr><th>Secteur</th><td>${esc(idt.secteur)}</td><th>Classe</th><td>${esc(d.classe || niv || "")}</td></tr></table>`;
  const titre = ident + `<div class="lc-cadre"><div class="lc-t1">${pn ? "FICHE PRATIQUE PNAPAS" : "FICHE DE LEÇON"}</div><div class="lc-t2">${esc(lcNomDisc(niv, f.discipline))}${lcVolet(f) ? " – " + esc(lcNomVolet(f).toUpperCase()) : ""}</div></div>`;
  const sem = s ? String(s).padStart(2, "0") : "";
  if (pn && lcCp(niv)) return titre + lcFicheCp(d, f, { t, l, habs, der, sem, niv });
  // PNAPAS : en-tête des fiches pratiques (Thème, Séquence, Support, Matériel, Documents | Classe, Semaine, Durée, Date, Fiche N°) et contenus en liste.
  // Pas de ligne « Séance » (demande du propriétaire, 23/12/2026 : la séquence suffit)
  const tete = pn ? lcTete(l, { cols: [17, 51, 14, 18],
      gauche: [["Thème", t(f.theme)], ["Séquence", t(lcLecon(d, f)), true],
        ...(f.discipline === "lecture" ? [[f.seanceNo ? `Séance ${esc(f.seanceNo)}/4` : "Séance", t(lcSeaNom(d, f)), !!f.seanceNo]] : []),
        ["Support", t(f.support)], ["Matériel", t(lcMateriel(f))], ["Documents", t(f.documentation)]],
      droite: [["Classe", esc(niv), true], ["Semaine", sem], ["Durée", t(f.duree)], ["Date", dateFr(f.date), true], ["Fiche N°", t(f.ficheNo)]] }) + `
    <h2 class="lc-h">CONTENUS</h2>
    <ul class="lc-cont">${(hab.length ? hab.map((x) => `<li>${t([x.h, x.c].filter((y) => (y || "").trim()).join(" "))} ;</li>`) : ["<li>&nbsp;</li>", "<li>&nbsp;</li>"]).join("")}</ul>` : "";
  return pn ? `${titre}${tete}
    <p class="lc-sit"><b>${lcSitLabel(pn)} :</b> ${t(f.situation)}</p>
    <h2 class="lc-h">DÉROULEMENT</h2>
    <table class="lc-t lc-der-t"><colgroup><col style="width:17%"><col style="width:36%"><col style="width:9%"><col style="width:38%"></colgroup>
      <thead><tr><th>PHASES DIDACTIQUES / ÉTAPES</th><th>ACTIVITÉS DE L’ENSEIGNANT.E</th><th>STRAT. PÉD.</th><th>ACTIVITÉS DES APPRENANT.E.S</th></tr></thead><tbody>${ders}</tbody></table>`
    : `${titre}
    ${lcTete(l, { cols: [24, 44, 3, 13, 16], gris: true,
      gauche: [["Compétence", t(lcCompetence(d, f))], ["Thème", t(lcTheme(d, f))], ["Leçon", t(lcLecon(d, f)), true], ["Séance", t(lcSeance(d, f))]],
      droite: [["Date", dateFr(f.date), true], ["Niveau", esc(niv), true], ["Semaine", sem], ["Durée", t(f.duree)]],
      plein: [["Matériel", t(lcMateriel(f))], ["Documentation", t(f.documentation)]] })}
    <h2 class="lc-h">Tableau des habiletés et des contenus</h2>
    <table class="lc-t"><colgroup><col style="width:18%"><col></colgroup><thead><tr><th>Habiletés</th><th>Contenus</th></tr></thead><tbody>${habs}</tbody></table>
    <p class="lc-sit"><b>${lcSitLabel(false, f.discipline)} :</b> ${t(f.situation)}</p>
    <h2 class="lc-h">DÉROULEMENT</h2>
    <table class="lc-t lc-der-t"><colgroup><col style="width:17%"><col style="width:36%"><col style="width:8%"><col style="width:39%"></colgroup>
      <thead><tr><th>PHASES DIDACTIQUES / ÉTAPES</th><th>ACTIVITÉS DE L’ENSEIGNANT</th><th>ST. PÉD.</th><th>ACTIVITÉS DES ÉLÈVES</th></tr></thead><tbody>${ders}</tbody></table>`;
}

// Fiche PNAPAS du CP1 et du CP2 (français et maths) : forme des fiches de CP (voir lcCp)
function lcFicheCp(d, f, { t, l, habs, der, sem, niv }) {
  const maths = f.discipline === "maths", n = lcSeaMax(niv, f);
  const sea = f.seanceNo ? `Séance ${esc(f.seanceNo)}/${n}` : "Séance";
  const mat = [lcMateriel(f), f.support].filter((x) => (x || "").trim()).join(" ; ");
  const competence = lcCompetence(d, f), themeT = lcTheme(d, f);
  const comp = competence.trim();
  const lignes = der.length ? der : LC_PHASES.map((phase) => ({ phase }));
  const avecMod = lignes.some((x) => x.mod);
  // Grandes parties (Présentation, Développement, Évaluation) en bandeau ; l'étape est la suite du nom de la phase
  const partie = (p) => { const m = (p || "").split(/\s+[–-]\s+/); return m.length > 1 ? [m[0], m.slice(1).join(" – ")] : LC_PHASES.some((q) => q.toLowerCase() === (p || "").trim().toLowerCase()) ? [p.trim(), ""] : ["", p || ""]; };
  const nc = avecMod ? 5 : 4;
  // En lecture, les fiches de CP n'ont pas de thème : la ligne n'est imprimée que si elle est remplie (toujours en maths)
  // (sans thème, la documentation monte à côté de la durée, comme sur ces fiches)
  const theme = themeT.trim();
  const gauche = [["Thème", t(themeT)], ["Leçon", t(lcLecon(d, f)), true], [sea, t(lcSeaNom(d, f)), !!f.seanceNo], ["Matériel / support", t(mat)], ...(theme ? [] : [["Documentation", t(f.documentation)]])];
  const droite = [["Date", dateFr(f.date), true], ["Niveau", esc(niv), true], ["Semaine", sem], ["Durée", t(f.duree)]];
  let html = "", cour = null, etape = null, num = 0;
  for (const x of lignes) {
    const [pa, et] = partie(x.phase);
    if (pa && pa.toLowerCase() !== (cour || "").toLowerCase()) { cour = pa; html += `<tr class="lc-band"><td colspan="${nc}">${esc(pa.toUpperCase())}</td></tr>`; etape = null; }
    const cellules = `<td>${t(x.ens)}</td><td class="lc-st">${t(x.strat)}</td><td>${t(x.elev)}${lcIllus(x.ill)}</td>`;
    if (avecMod) {
      if (et && et !== etape) { etape = et; num++; html += `<tr class="lc-etape"><td>Étape ${num}</td><td colspan="4">${esc(et)}</td></tr>`; }
      html += `<tr><td></td><td class="lc-mod">${esc(x.mod || "")}</td>${cellules}</tr>`;
    } else html += `<tr><td class="lc-phase">${et && et !== etape ? t(et) : ""}</td>${cellules}</tr>`, etape = et;
  }
  return `${comp ? `<table class="lc-head lc-comp"><colgroup><col style="width:22%"><col></colgroup><tr><th>Compétence</th><td>${t(competence)}</td></tr></table>` : ""}
    ${lcTete(l, { cols: [22, 46, 3, 13, 16], gris: true, gauche, droite, plein: theme ? [["Documentation", t(f.documentation)]] : [] })}
    <h2 class="lc-h">TABLEAU DES HABILETÉS ET DES CONTENUS</h2>
    <table class="lc-t"><colgroup><col style="width:22%"><col></colgroup><thead><tr><th>Habiletés</th><th>Contenus</th></tr></thead><tbody>${habs}</tbody></table>
    ${(f.situation || "").trim() ? `<p class="lc-sit"><b>Situation d’apprentissage :</b> ${t(f.situation)}</p>` : ""}
    <h2 class="lc-h">DÉROULEMENT</h2>
    <table class="lc-t lc-der-t lc-cp">${avecMod ? `<colgroup><col style="width:12%"><col style="width:11%"><col style="width:34%"><col style="width:9%"><col style="width:34%"></colgroup>
      <thead><tr><th colspan="2">PHASES DIDACTIQUES / ÉTAPES</th><th>ACTIVITÉS DE L’ENSEIGNANT(E)</th><th>STRAT. PÉD.</th><th>ACTIVITÉS DES APPRENANT(E)S</th></tr></thead>`
      : `<colgroup><col style="width:17%"><col style="width:36%"><col style="width:9%"><col style="width:38%"></colgroup>
      <thead><tr><th>PHASES DIDACTIQUES / ÉTAPES</th><th>ACTIVITÉS DE L’ENSEIGNANT(E)</th><th>STRAT. PÉD.</th><th>ACTIVITÉS DES ÉLÈVES</th></tr></thead>`}<tbody>${html}</tbody></table>`;
}

function renderLeconFiche(id, lid) {
  const c = state.store.classes[id];
  const f = c && !c.deleted && leconsDe(c.data).find((x) => x.id === lid);
  if (!f) { location.hash = c ? `#/classe/${id}/lecons` : "#/"; return; }
  if (lcRefus(id, niveauClasse(c.data), lcModeleDe(niveauClasse(c.data), f))) { location.hash = `#/classe/${id}/lecon/${lid}`; return; }
  document.body.classList.add("print-mode");
  setView(`<div class="no-print">
      <a href="#/classe/${id}/lecon/${lid}" class="btn btn-text back">${ic("back")} ${lcEstPn(c.data, f) ? "Fiche pratique PNAPAS" : "Fiche de leçon APC"}</a>
      <div class="page-head"><div><h1>Fiche à imprimer</h1><p class="muted">${lcEstPn(c.data, f) ? "Fiche pratique PNAPAS" : "Fiche de leçon APC"}, A4 portrait.</p></div></div>
      ${f.aReviser ? `<div class="alert alert-warning" style="margin-bottom:12px"><b>Fiche remplie par l’IA, pas encore relue.</b> Vérifiez l’en-tête, les habiletés, la situation et chaque étape avant d’imprimer. <a href="#/classe/${id}/lecon/${lid}">Revoir ma fiche</a></div>` : ""}
      <div class="row-actions" style="margin-bottom:16px"><button class="btn btn-accent" id="print">${ic("print")} Imprimer ou enregistrer en PDF</button></div>
      <p class="muted small" style="margin-bottom:16px">Sur téléphone : touchez « Imprimer », puis choisissez <b>« Enregistrer au format PDF »</b>. Format A4, orientation portrait.</p>
    </div>
    <div class="fiche-wrap"><div class="fiche lc-fiche" id="fiche">${ficheLecon(c.data, f)}</div></div>`);
  porteImpression("lecon", `${id}:lecon:${lid}`);
  const fit = () => { const w = $(".fiche-wrap"), fi = $("#fiche"); if (!w || !fi) return; const s = Math.min(1, w.clientWidth / fi.offsetWidth); fi.style.transform = `scale(${s})`; w.style.height = fi.offsetHeight * s + "px"; };
  fit(); window.onresize = fit;
}

function routeLecons(hash) {
  let m = hash.match(/^#\/classe\/([A-Za-z0-9]+)\/(lecons|pnapas)$/);
  if (m) { renderLecons(m[1], m[2] === "pnapas" ? "pnapas" : "apc"); return true; }
  m = hash.match(/^#\/classe\/([A-Za-z0-9]+)\/lecon\/([A-Za-z0-9]+)\/fiche$/);
  if (m) { renderLeconFiche(m[1], m[2]); return true; }
  m = hash.match(/^#\/classe\/([A-Za-z0-9]+)\/lecon\/([A-Za-z0-9]+)$/);
  if (m) { renderLecon(m[1], m[2]); return true; }
  return false;
}
