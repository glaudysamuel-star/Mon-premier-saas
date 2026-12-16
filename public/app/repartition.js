// Fichéo — Répartition mensuelle : les leçons du mois, semaine par semaine, pour chaque discipline.
// Source : progressions officielles DPFC (progressions.js). Le mois regroupe les semaines du guide :
// septembre S1–S2, octobre S3–S6, novembre S7–S10, décembre S11–S13, janvier S14–S17, février S18–S20,
// mars S21–S23, avril S24–S27, mai S28–S30, juin S31–S32 (tableaux de progression de mathématiques).
// L'enseignant peut décaler les semaines d'un mois et modifier chaque case ; tout est rangé dans d.repartition :
// d.repartition = { mois: { "2026-12": { de: 11, a: 13 } },  cases: { "maths:12": "texte" } }
// (une case absente = texte officiel ; une case "" = laissée vide par l'enseignant)

const RP_SEM_MOIS = { 9: [1, 2], 10: [3, 6], 11: [7, 10], 12: [11, 13], 1: [14, 17], 2: [18, 20], 3: [21, 23], 4: [24, 27], 5: [28, 30], 6: [31, 32] };
const RP_ORDRE = [9, 10, 11, 12, 1, 2, 3, 4, 5, 6];
const RP_MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
const RP_MAX_SEM = 6, RP_TEXTE_MAX = 200;
const RP_MATIERES = [
  ["poesie", "POÉSIE"], ["lecture", "LECTURE"], ["eo", "EXPRESSION ORALE"], ["ee", "EXPRESSION ÉCRITE"],
  ["et1", "EXPLOITATION DE TEXTE 1"], ["et2", "EXPLOITATION DE TEXTE 2"], ["sciences", "SCIENCES"],
  ["hg", "HISTOIRE-GÉOGRAPHIE"], ["edhc", "EDHC"], ["aec", "AEC"], ["maths", "MATHÉMATIQUES"], ["eps", "EPS"],
];
// Au CP : lecture-écriture, pas d'exploitation de texte, de sciences ni d'histoire-géographie
function rpMatieres(niv) {
  if (niv === "CP1" || niv === "CP2") return RP_MATIERES.filter(([k]) => !["et1", "et2", "sciences", "hg"].includes(k)).map(([k, l]) => [k, k === "lecture" ? "LECTURE-ÉCRITURE" : l]);
  return RP_MATIERES;
}

// Progression officielle d'un niveau : { matière: [ "", texte S1, …, texte S32 ] }
const rpCache = {};
function rpOfficiel(niv) {
  if (rpCache[niv]) return rpCache[niv];
  const src = (typeof PROGRESSIONS !== "undefined" && PROGRESSIONS[niv]) || {}, out = {};
  for (const [k] of RP_MATIERES) {
    let t = src[k] || "";
    if (t.trim() === "@CM2") t = (PROGRESSIONS.CM2 && PROGRESSIONS.CM2[k]) || "";
    const sem = Array(33).fill("");
    for (const ligne of t.split("\n")) {
      const m = ligne.match(/^(\d{1,2})(?:-(\d{1,2}))?: (.+)$/);
      if (!m) continue;
      for (let s = Number(m[1]); s <= Number(m[2] || m[1]) && s <= 32; s++) sem[s] = m[3].trim();
    }
    out[k] = sem;
  }
  return (rpCache[niv] = out);
}

function repartitionDe(d) {
  if (!d.repartition || typeof d.repartition !== "object") d.repartition = {};
  const r = d.repartition;
  if (!r.mois || typeof r.mois !== "object") r.mois = {};
  if (!r.cases || typeof r.cases !== "object") r.cases = {};
  return r;
}
const rpLu = (d) => d.repartition || { mois: {}, cases: {} };

// Année scolaire de la classe (« 2026-2027 » → 2026), sinon celle du jour
function rpAnnee(d) {
  const m = String(d.annee || "").match(/(20\d\d)/);
  if (m) return Number(m[1]);
  const t = new Date(heureFiable().now);
  return t.getUTCMonth() >= 7 ? t.getUTCFullYear() : t.getUTCFullYear() - 1;
}
const rpYm = (y0, mois) => `${mois >= 9 ? y0 : y0 + 1}-${String(mois).padStart(2, "0")}`;
const rpNomMois = (ym) => { const [y, m] = ym.split("-").map(Number); return `${RP_MOIS[m - 1]} ${y}`; };
// Mois affiché par défaut : le mois en cours s'il a des leçons, sinon septembre (ou juin en juillet-août)
function rpMoisDefaut(d) {
  const t = new Date(heureFiable().now), m = t.getUTCMonth() + 1, y0 = rpAnnee(d);
  if (RP_SEM_MOIS[m]) return rpYm(y0, m);
  return rpYm(y0, m === 7 || m === 8 ? 6 : 9);
}
// Semaines du mois : réglage de l'enseignant, sinon celles du guide
function rpSemaines(d, ym) {
  const m = Number(ym.slice(5)), def = RP_SEM_MOIS[m] || [1, 1], r = (rpLu(d).mois || {})[ym];
  let de = def[0], a = def[1];
  if (r && Number.isInteger(r.de) && Number.isInteger(r.a) && r.de >= 1 && r.a <= 32 && r.de <= r.a && r.a - r.de < RP_MAX_SEM) { de = r.de; a = r.a; }
  return [...Array(a - de + 1)].map((_, i) => de + i);
}
function rpTexte(d, niv, k, s) {
  const c = rpLu(d).cases || {}, cle = `${k}:${s}`;
  if (Object.prototype.hasOwnProperty.call(c, cle) && typeof c[cle] === "string") return c[cle];
  return rpOfficiel(niv)[k][s] || "";
}
function rpVoisins(d, ym) {
  const y0 = rpAnnee(d), i = RP_ORDRE.indexOf(Number(ym.slice(5)));
  return { prec: i > 0 ? rpYm(y0, RP_ORDRE[i - 1]) : null, suiv: i < RP_ORDRE.length - 1 ? rpYm(y0, RP_ORDRE[i + 1]) : null };
}
const rpMoisValide = (d, ym) => RP_SEM_MOIS[Number(ym.slice(5))] && rpYm(rpAnnee(d), Number(ym.slice(5))) === ym;

function rpNav(id, ym, base) {
  const c = state.store.classes[id], v = rpVoisins(c.data, ym), nom = rpNomMois(ym);
  const lien = (x, sens, txt) => (x ? `<a class="btn btn-ghost btn-sm" href="#/classe/${id}/${base}${x}" aria-label="${txt}">${sens}</a>` : `<span class="btn btn-ghost btn-sm" aria-hidden="true" style="visibility:hidden">${sens}</span>`);
  return `<div class="pr-nav">${lien(v.prec, "‹", "Mois précédent")}<div class="pr-jour"><b>${nom[0].toUpperCase() + nom.slice(1)}</b></div>${lien(v.suiv, "›", "Mois suivant")}</div>`;
}

// ---------- Écran : le mois, semaine par semaine ----------
function renderRepartition(id, ym) {
  const c = state.store.classes[id];
  if (!c || c.deleted) { location.hash = "#/"; return; }
  const d = c.data, niv = niveauClasse(d);
  const head = `<a href="#/classe/${id}" class="btn btn-text back">${ic("back")} Ma classe</a>
    <div class="page-head"><div><h1>Répartition mensuelle</h1><p class="muted">Les leçons du mois pour chaque discipline, d’après les progressions officielles.</p></div></div>`;
  if (!niv) {
    setView(head + `<div class="alert alert-info">Indiquez d’abord le niveau de la classe (CP1 à CM2) dans <a href="#/classe/${id}">Ma classe</a> : Fichéo affichera ensuite les leçons du mois.</div>`);
    return;
  }
  if (!ym || !rpMoisValide(d, ym)) ym = rpMoisDefaut(d);
  const sems = rpSemaines(d, ym), mats = rpMatieres(niv), off = rpOfficiel(niv);
  const choix = (nom, val) => `<select class="input" id="${nom}" aria-label="${nom === "rpDe" ? "Première semaine" : "Dernière semaine"}">${[...Array(32)].map((_, i) => `<option value="${i + 1}"${i + 1 === val ? " selected" : ""}>Semaine ${i + 1}</option>`).join("")}</select>`;
  const modif = sems.some((s) => mats.some(([k]) => Object.prototype.hasOwnProperty.call(rpLu(d).cases || {}, `${k}:${s}`)));
  const carte = (s, i) => `<details class="card rp-sem"${i === 0 ? " open" : ""}><summary><b class="card-t">Semaine ${s}</b></summary>
      ${mats.map(([k, l]) => `<label class="field rp-case"><span>${l[0] + l.slice(1).toLowerCase()}</span>
        <textarea class="input" rows="2" maxlength="${RP_TEXTE_MAX}" data-k="${k}" data-s="${s}" placeholder="${off[k][s] ? "" : "Rien dans le guide pour cette semaine"}">${esc(rpTexte(d, niv, k, s))}</textarea></label>`).join("")}
    </details>`;

  setView(`${head}
    <section class="card">
      ${rpNav(id, ym, "repartition/")}
      <p class="muted small" style="margin:0 0 8px">Progressions ${esc(niv)} du guide d’exécution. Corrigez une case si votre école avance autrement : le texte est gardé pour la fiche.</p>
      <div class="rp-sems"><label class="field"><span>De</span>${choix("rpDe", sems[0])}</label><label class="field"><span>à</span>${choix("rpA", sems[sems.length - 1])}</label></div>
      <a class="btn btn-accent btn-block" href="#/classe/${id}/repartition/fiche/${ym}">${ic("print")} Fiche du mois à imprimer</a>
      ${modif ? `<button type="button" class="btn btn-text btn-block" id="rpReset">Remettre les textes du guide pour ce mois</button>` : ""}
    </section>
    ${sems.map(carte).join("")}`);

  const regler = () => {
    let de = Number($("#rpDe").value), a = Number($("#rpA").value);
    if (a < de) a = de;
    if (a - de >= RP_MAX_SEM) a = de + RP_MAX_SEM - 1;
    const def = RP_SEM_MOIS[Number(ym.slice(5))];
    update(id, (dd) => { const r = repartitionDe(dd); if (de === def[0] && a === def[1]) delete r.mois[ym]; else r.mois[ym] = { de, a }; });
    renderRepartition(id, ym);
  };
  $("#rpDe").onchange = regler; $("#rpA").onchange = regler;
  view.querySelectorAll("textarea[data-k]").forEach((t) => t.addEventListener("input", () => update(id, (dd) => {
    const r = repartitionDe(dd), k = t.dataset.k, s = Number(t.dataset.s), v = t.value.replace(/\s+/g, " ").trim().slice(0, RP_TEXTE_MAX);
    if (v === (rpOfficiel(niv)[k][s] || "")) delete r.cases[`${k}:${s}`]; else r.cases[`${k}:${s}`] = v;
  })));
  const reset = $("#rpReset");
  if (reset) reset.onclick = () => {
    if (!confirm("Remettre les textes du guide pour toutes les semaines de ce mois ?")) return;
    update(id, (dd) => { const r = repartitionDe(dd); for (const s of sems) for (const [k] of mats) delete r.cases[`${k}:${s}`]; });
    renderRepartition(id, ym);
  };
}

// ---------- Fiche du mois (A4 paysage) ----------
function ficheRepartition(d, ym) {
  const niv = niveauClasse(d), sems = rpSemaines(d, ym), mats = rpMatieres(niv);
  const tirets = "…………………";
  return `${enTeteDivo(d, `RÉPARTITION MENSUELLE · MOIS DE ${rpNomMois(ym).toUpperCase()}`)}
    <table class="dv rp-t"><colgroup><col class="c-mat">${sems.map(() => "<col>").join("")}</colgroup>
      <thead><tr><th>DISCIPLINES</th>${sems.map((s) => `<th>SEMAINE ${s}<span class="rp-du">Du ${tirets} au ${tirets}</span></th>`).join("")}</tr></thead>
      <tbody>${mats.map(([k, l]) => `<tr><th class="rp-mat">${l}</th>${sems.map((s) => `<td>${esc(rpTexte(d, niv, k, s))}</td>`).join("")}</tr>`).join("")}</tbody></table>
    <div class="dv-sign rp-sign"><span>Le Maître (la Maîtresse)</span><span>Le Directeur (la Directrice)</span></div>`;
}

function renderRepartitionFiche(id, ym) {
  const c = state.store.classes[id];
  if (!c || c.deleted) { location.hash = "#/"; return; }
  const d = c.data;
  if (!niveauClasse(d) || !rpMoisValide(d, ym)) { location.hash = `#/classe/${id}/repartition`; return; }
  document.body.classList.add("print-mode");
  document.head.insertAdjacentHTML("beforeend", `<style id="page-paysage">@page { size: A4 landscape; }</style>`);
  setView(`<div class="no-print">
      <a href="#/classe/${id}/repartition/${ym}" class="btn btn-text back">${ic("back")} Répartition mensuelle</a>
      <div class="page-head"><div><h1>Fiche à imprimer</h1><p class="muted">A4 paysage : les leçons du mois, semaine par semaine.</p></div></div>
      ${rpNav(id, ym, "repartition/fiche/")}
      <div class="row-actions" style="margin-bottom:16px"><button class="btn btn-accent" id="print">${ic("print")} Imprimer ou enregistrer en PDF</button></div>
    </div>
    <div class="fiche-wrap"><div class="fiche nf-fiche nf-paysage rp-fiche" id="fiche">${ficheRepartition(d, ym)}</div></div>`);
  porteImpression("repartition", `${id}:repartition:${ym}`);
  const fit = () => { const w = $(".fiche-wrap"), f = $("#fiche"); if (!w || !f) return; const s = Math.min(1, w.clientWidth / f.offsetWidth); f.style.transform = `scale(${s})`; w.style.height = f.offsetHeight * s + "px"; };
  fit(); window.onresize = fit;
}

function routeRepartition(hash) {
  let m = hash.match(/^#\/classe\/([A-Za-z0-9]+)\/repartition\/fiche\/(\d{4}-(?:0[1-9]|1[0-2]))$/);
  if (m) { renderRepartitionFiche(m[1], m[2]); return true; }
  m = hash.match(/^#\/classe\/([A-Za-z0-9]+)\/repartition(?:\/(\d{4}-(?:0[1-9]|1[0-2])))?$/);
  if (m) { renderRepartition(m[1], m[2]); return true; }
  return false;
}
