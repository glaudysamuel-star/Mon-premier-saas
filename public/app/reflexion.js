// Fichéo — module Fiche de réflexion hebdomadaire.
// Une seule fiche pour tous les niveaux (CP1 à CE2) et toutes les matières :
// le maître choisit lui-même le niveau et la matière (facultatifs).
// Utilise app.js ($, ic, esc, update, state…) et plans.js (dates, plansDe).
"use strict";

const REFLEXION = {
  colonnes: [
    { k: "pos", label: "Aspects positifs" },
    { k: "ame", label: "Aspects à améliorer" },
    { k: "sug", label: "Suggestions" },
  ],
  modeles: {
    // clé historique conservée pour les fiches déjà créées
    "ce-maths": {
      titre: "FICHE DE REFLEXION HEBDOMADAIRE",
      partie1: [
        { k: "routine", label: "Routine" },
        { k: "prerequis", label: "Prérequis" },
        { k: "situation", label: "Situation d’apprentissage" },
        { k: "japprends", label: "J’apprends", details: ["Recherche", "Présentation des productions", "Validation", "Fixation"] },
        { k: "point", label: "Je fais le point" },
        { k: "capable", label: "Je suis capable" },
        { k: "renforcement", label: "Activités de renforcement" },
        { k: "recuperation", label: "Activités de récupération" },
        { k: "revision", label: "Activités de révision" },
        { k: "remediation", label: "Remédiation" },
      ],
      titre2: "2. RÉFLEXION HEBDOMADAIRES SUR MES PRATIQUES ENSEIGNANTES",
      partie2: [
        { domaine: "LECTURE", rubriques: [
          { k: "lecture-voix", label: "La lecture individuelle à voix haute dans son livre" },
          { k: "lecture-correction", label: "La correction individuelle" },
          { k: "lecture-mots", label: "L’explication de mots nouveaux et la compréhension" },
        ] },
        { domaine: "MATHEMATIQUES", rubriques: [
          { k: "maths-manipulation", label: "La manipulation" },
          { k: "maths-schematisation", label: "La schématisation" },
          { k: "maths-questionnement", label: "Le questionnement (comment et pourquoi)" },
        ] },
      ],
    },
  },
  niveaux: ["CP1", "CP2", "CE1", "CE2"],
  matieres: ["Mathématiques", "Français", "Lecture", "Écriture", "Expression orale", "Sciences et technologie", "Histoire et géographie", "EDHC", "Éducation artistique", "EPS"],
};
// Titre : « FICHE DE REFLEXION HEBDOMADAIRE » + niveau et matière seulement s'ils sont renseignés
const titreReflexion = (m, r) => [m.titre, r.niveau, (r.matiere || "").toUpperCase()].filter(Boolean).join(" ");
const sousTitreReflexion = (r) => [r.niveau, r.matiere].filter(Boolean).join(" · ") || "Niveau et matière à choisir";

// En-tête : informations de la classe (renseignées une fois dans « Ma classe »)
const enteteReflexion = (d, r) => [
  ["Nom du maître", d.enseignant],
  ["Classe tenue", d.classe],
  ["Matière", r.matiere],
  ["Semaine", r.semaine ? `n° ${r.semaine}${r.du ? ` du ${dateFr(r.du)} au ${dateFr(r.au)}` : ""}` : ""],
  ["Inspection (IEPP)", d.iepp],
  ["DRENAET", d.drena],
];
const reflexionsDe = (d) => (d.reflexions = d.reflexions || []);
const lignesModele = (m) => [...m.partie1, ...m.partie2.flatMap((g) => g.rubriques)];
const ligneRemplie = (r) => r && (r.pos || r.ame || r.sug);

function nouvelleReflexion(id, modele) {
  const d = state.store.classes[id].data;
  const tri = (l) => l.slice().sort((a, b) => (b.du || "").localeCompare(a.du || "") || b.creeLe - a.creeLe);
  const prec = tri(reflexionsDe(d))[0], plan = tri(plansDe(d))[0];
  // Semaine proposée : celle du dernier plan de session s'il n'a pas encore de fiche, sinon la suivante
  let semaine = "", du = lundiProchain();
  if (plan && !reflexionsDe(d).some((r) => r.du === plan.du)) { semaine = plan.semaine; du = plan.du; }
  else if (prec?.du) { du = ajouterJours(prec.du, 7); semaine = /^\d+$/.test(prec.semaine || "") ? String(+prec.semaine + 1) : ""; }
  const r = { id: uid(), creeLe: Date.now(), modele, niveau: niveauPlan(d.classe), matiere: prec?.matiere || "", semaine, du, au: ajouterJours(du, 4), rep: {} };
  update(id, (d) => reflexionsDe(d).push(r));
  location.hash = `#/classe/${id}/reflexion/${r.id}`;
}

// ---------- Écran : liste ----------
function renderReflexions(id) {
  const c = state.store.classes[id];
  if (!c || c.deleted) { location.hash = "#/"; return; }
  const d = c.data, liste = reflexionsDe(d).slice().sort((a, b) => (b.du || "").localeCompare(a.du || "") || b.creeLe - a.creeLe);
  const modeles = Object.entries(REFLEXION.modeles);
  setView(`<a href="#/classe/${id}" class="btn btn-text back">${ic("back")} ${esc(d.classe || "Ma classe")}</a>
    <div class="page-head"><div><h1>Fiches de réflexion</h1><p class="muted">Faites le point sur votre semaine, en quelques lignes.</p></div></div>
    ${liste.map((r) => {
      const m = REFLEXION.modeles[r.modele], n = lignesModele(m).filter((l) => ligneRemplie(r.rep[l.k])).length, tot = lignesModele(m).length;
      return `<a class="card class-card" href="#/classe/${id}/reflexion/${r.id}">
        <span class="badge mango">${ic("bulb")}</span>
        <span class="grow"><h2>Semaine ${esc(r.semaine || "?")}</h2><span class="muted">${esc(sousTitreReflexion(r))} · ${r.du ? `du ${dateCourte(r.du)} au ${dateCourte(r.au)}` : "Dates à préciser"} · <span class="num">${n}</span>/${tot} rubriques</span></span>
        ${ic("chev", "ic chev")}</a>`;
    }).join("") || `<div class="card empty"><span class="badge mango" style="margin:0 auto 12px">${ic("bulb")}</span><h2>Aucune fiche pour l’instant</h2><p style="margin-top:6px">À la fin de la semaine, notez ce qui a marché, ce qui est à améliorer et vos idées.</p></div>`}
    <button id="newRef" class="btn btn-accent">${ic("plus")} Nouvelle fiche de réflexion</button>`);
  $("#newRef").onclick = () => nouvelleReflexion(id, modeles[0][0]);
}

// ---------- Écran : saisie ----------
function renderReflexion(id, rid) {
  const c = state.store.classes[id];
  const r = c && !c.deleted && reflexionsDe(c.data).find((x) => x.id === rid);
  if (!r) { location.hash = c ? `#/classe/${id}/reflexions` : "#/"; return; }
  const m = REFLEXION.modeles[r.modele];
  const ouvert = renderReflexion.ouvert?.[rid] ?? m.partie1[0].k;

  const bloc = (l, sur) => {
    const v = r.rep[l.k] || {};
    return `<details class="card day" data-l="${l.k}" ${ouvert === l.k ? "open" : ""}>
      <summary><span class="dot ${ligneRemplie(v) ? "on" : ""}" aria-hidden="true"></span><span class="grow">${sur ? `<span class="muted small">${sur}</span>` : ""}<h2>${l.label}</h2>${l.details ? `<span class="muted small">${l.details.join(" · ")}</span>` : ""}</span>${ic("chev", "ic chev day-chev")}</summary>
      <div class="seance">${REFLEXION.colonnes.map((col) => `<label class="field"><span>${col.label}</span><textarea class="input short" rows="2" data-l="${l.k}" data-c="${col.k}">${esc(v[col.k])}</textarea></label>`).join("")}</div>
    </details>`;
  };

  setView(`<a href="#/classe/${id}/reflexions" class="btn btn-text back">${ic("back")} Fiches de réflexion</a>
    <div class="page-head"><div><h1 id="rtitle">Semaine ${esc(r.semaine || "?")}</h1><p class="muted" id="rsub">${esc(sousTitreReflexion(r))}</p></div></div>
    <section class="card">
      <div class="card-head"><span class="badge">${ic("school")}</span><h2>En-tête de la fiche</h2></div>
      <dl class="rf-info">${enteteReflexion(c.data, r).map(([k, v]) => `<div><dt>${k}</dt><dd>${v ? esc(v) : '<span class="manque">À renseigner</span>'}</dd></div>`).join("")}</dl>
      ${enteteReflexion(c.data, r).some(([, v]) => !v) ? `<p class="muted small" style="margin:8px 0 12px">Ces informations viennent de <a href="#/classe/${id}">Ma classe</a>. Complétez-les une fois : elles s’afficheront sur toutes vos fiches.</p>` : ""}
      <div class="grid2">
        <label class="field"><span>Niveau</span><select class="input" data-h="niveau"><option value="">Choisir le niveau…</option>${REFLEXION.niveaux.map((n) => `<option ${r.niveau === n ? "selected" : ""}>${n}</option>`).join("")}</select></label>
        <label class="field"><span>Matière</span><input class="input" data-h="matiere" list="rf-matieres" placeholder="Ex. Mathématiques, Français…" value="${esc(r.matiere)}"><datalist id="rf-matieres">${REFLEXION.matieres.map((x) => `<option value="${x}">`).join("")}</datalist></label>
        <label class="field"><span>Semaine n°</span><input class="input num" data-h="semaine" inputmode="numeric" value="${esc(r.semaine)}"></label>
        <label class="field"><span>Du (lundi)</span><input class="input" type="date" data-h="du" value="${esc(r.du)}"></label>
      </div>
      <p class="muted small">Pour chaque rubrique : ce qui a bien marché, ce qui est à améliorer, et vos idées pour la suite.</p>
    </section>
    <h2 class="part">1. Déroulement de la leçon</h2>
    ${m.partie1.map((l) => bloc(l)).join("")}
    <h2 class="part">2. Mes pratiques enseignantes</h2>
    ${m.partie2.map((g) => g.rubriques.map((l) => bloc(l, g.domaine === "LECTURE" ? "Lecture" : "Mathématiques")).join("")).join("")}
    <div class="pass-nav"><a class="btn btn-accent" href="#/classe/${id}/reflexion/${rid}/fiche">${ic("print")} Fiche à imprimer</a></div>
    <button id="delRef" class="btn btn-text danger">${ic("trash")} Supprimer cette fiche</button>`);

  const save = (fn) => update(id, (d) => fn(reflexionsDe(d).find((x) => x.id === rid)));
  view.querySelectorAll("[data-h]").forEach((el) => el.addEventListener("input", () => {
    save((x) => { x[el.dataset.h] = el.value; if (el.dataset.h === "du" && el.value) x.au = ajouterJours(el.value, 4); });
    if (el.dataset.h === "semaine") $("#rtitle").textContent = `Semaine ${el.value || "?"}`;
    if (el.dataset.h === "niveau" || el.dataset.h === "matiere") {
      const x = reflexionsDe(c.data).find((y) => y.id === rid);
      $("#rsub").textContent = sousTitreReflexion(x);
      const dd = view.querySelectorAll(".rf-info dd")[2]; if (dd) dd.innerHTML = x.matiere ? esc(x.matiere) : '<span class="manque">À renseigner</span>';
    }
  }));
  view.querySelectorAll("textarea[data-c]").forEach((el) => el.addEventListener("input", () => {
    save((x) => { x.rep[el.dataset.l] = x.rep[el.dataset.l] || {}; x.rep[el.dataset.l][el.dataset.c] = el.value; });
    const det = el.closest("details"); $(".dot", det).classList.toggle("on", [...det.querySelectorAll("textarea")].some((t) => t.value.trim()));
  }));
  view.querySelectorAll("details.day").forEach((det) => det.addEventListener("toggle", () => {
    if (det.open) { renderReflexion.ouvert = { ...(renderReflexion.ouvert || {}), [rid]: det.dataset.l }; view.querySelectorAll("details.day").forEach((o) => { if (o !== det) o.open = false; }); }
  }));
  $("#delRef").onclick = () => {
    if (!confirm(`Supprimer la fiche de réflexion de la semaine ${r.semaine || ""} ? Cette action est définitive.`)) return;
    update(id, (d) => { d.reflexions = reflexionsDe(d).filter((x) => x.id !== rid); });
    toast("Fiche supprimée."); location.hash = `#/classe/${id}/reflexions`;
  };
}

// ---------- Fiche officielle (A4 vertical) ----------
function renderReflexionFiche(id, rid) {
  const c = state.store.classes[id];
  const r = c && !c.deleted && reflexionsDe(c.data).find((x) => x.id === rid);
  if (!r) { location.hash = "#/"; return; }
  const m = REFLEXION.modeles[r.modele];
  document.body.classList.add("print-mode");
  const cell = (t) => esc(t || "").replace(/\n/g, "<br>");
  const cols = (k) => REFLEXION.colonnes.map((col) => `<td>${cell(r.rep[k]?.[col.k])}</td>`).join("");
  const p1 = m.partie1.map((l) => `<tr class="rf-row"><td class="rf-rub"><b>${l.label}</b>${l.details ? `<div class="rf-det">${l.details.map((x) => `- ${x}`).join("<br>")}</div>` : ""}</td>${cols(l.k)}</tr>`).join("");
  const p2 = m.partie2.map((g) => g.rubriques.map((l, i) => `<tr class="rf-row">${i === 0 ? `<td class="rf-dom" rowspan="${g.rubriques.length}">${g.domaine}</td>` : ""}<td class="rf-rub2"><b>${l.label}</b></td>${cols(l.k)}</tr>`).join("")).join("");
  setView(`<div class="no-print">
      <a href="#/classe/${id}/reflexion/${rid}" class="btn btn-text back">${ic("back")} Semaine ${esc(r.semaine || "?")}</a>
      <div class="page-head"><div><h1>Fiche à imprimer</h1><p class="muted">Fiche de réflexion hebdomadaire, A4 vertical.</p></div></div>
      <div class="row-actions" style="margin-bottom:16px"><button class="btn btn-accent" id="print">${ic("print")} Imprimer ou enregistrer en PDF</button></div>
      <p class="muted small" style="margin-bottom:16px">Sur téléphone : touchez « Imprimer », puis choisissez <b>« Enregistrer au format PDF »</b>. Format A4, orientation portrait.</p>
    </div>
    <div class="fiche-wrap"><div class="fiche rf-fiche" id="fiche">
      <h1 class="rf-title">${esc(titreReflexion(m, r))}</h1>
      <table class="rf-head">${(() => { const e = enteteReflexion(c.data, r); return [0, 2, 4].map((i) => `<tr><td><b>${e[i][0]} :</b> ${esc(e[i][1] || "")}</td><td><b>${e[i + 1][0]} :</b> ${esc(e[i + 1][1] || "")}</td></tr>`).join(""); })()}</table>
      <table class="rf"><colgroup><col style="width:16%"><col style="width:28%"><col style="width:28%"><col style="width:28%"></colgroup>
        <thead><tr><th>RUBRIQUES</th>${REFLEXION.colonnes.map((col) => `<th>${col.label.toUpperCase()}</th>`).join("")}</tr></thead>
        <tbody>${p1}</tbody></table>
      <h2 class="rf-title2">${esc(m.titre2)}</h2>
      <table class="rf"><colgroup><col style="width:16%"><col style="width:15%"><col style="width:23%"><col style="width:23%"><col style="width:23%"></colgroup>
        <thead><tr><th></th><th>RUBRIQUES</th>${REFLEXION.colonnes.map((col) => `<th>${col.label.toUpperCase()}</th>`).join("")}</tr></thead>
        <tbody>${p2}</tbody></table>
    </div></div>`);
  $("#print").onclick = () => window.print();
  const fit = () => { const w = $(".fiche-wrap"), f = $("#fiche"); if (!w || !f) return; const s = Math.min(1, w.clientWidth / f.offsetWidth); f.style.transform = `scale(${s})`; w.style.height = f.offsetHeight * s + "px"; };
  fit(); window.onresize = fit;
}

function routeReflexion(hash) {
  let m = hash.match(/^#\/classe\/([A-Za-z0-9]+)\/reflexions$/);
  if (m) { renderReflexions(m[1]); return true; }
  m = hash.match(/^#\/classe\/([A-Za-z0-9]+)\/reflexion\/([A-Za-z0-9]+)\/fiche$/);
  if (m) { renderReflexionFiche(m[1], m[2]); return true; }
  m = hash.match(/^#\/classe\/([A-Za-z0-9]+)\/reflexion\/([A-Za-z0-9]+)$/);
  if (m) { renderReflexion(m[1], m[2]); return true; }
  return false;
}
