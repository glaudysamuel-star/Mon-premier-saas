// Fichéo — Groupes d'EPS.
// Fichéo répartit les élèves de la classe en groupes équilibrés (autant de filles et de garçons dans chaque groupe,
// à un près), puis l'enseignant ajuste élève par élève, renomme les groupes et imprime la fiche des groupes.
// Les groupes sont rangés dans le document de la classe (d.eps), synchronisés et disponibles hors ligne :
// d.eps = { n: nombre de groupes, noms: ["Les Lions", …] (vide = « Groupe 1 »…), aff: { idElève: numéro du groupe } }

const EPS_MIN = 2, EPS_MAX = 8, EPS_NOM_MAX = 30;
const epsNomDefaut = (i) => `Groupe ${i + 1}`;

function epsDe(d) {
  if (!d.eps || typeof d.eps !== "object") d.eps = {};
  const e = d.eps;
  e.n = Math.min(EPS_MAX, Math.max(EPS_MIN, Math.round(Number(e.n)) || 4));
  if (!Array.isArray(e.noms)) e.noms = [];
  if (!e.aff || typeof e.aff !== "object") e.aff = {};
  return e;
}
const epsNom = (e, i) => String(e.noms[i] || "").trim() || epsNomDefaut(i);
// Groupe d'un élève, ou -1 s'il n'est dans aucun groupe (nouvel élève, groupe retiré)
const epsGroupe = (e, el) => { const g = e.aff[el.id]; return Number.isInteger(g) && g >= 0 && g < e.n ? g : -1; };

function epsMelanger(t) {
  const a = t.slice(), r = new Uint32Array(a.length || 1);
  crypto.getRandomValues(r);
  for (let i = a.length - 1; i > 0; i--) { const j = r[i] % (i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
// Répartit les élèves donnés dans les groupes : filles d'abord, puis garçons, puis élèves sans sexe indiqué,
// chacun dans le groupe qui en a le moins (de ce sexe, puis en tout). Les autres affectations ne bougent pas.
function epsRepartir(d, eleves) {
  const e = epsDe(d), groupes = [...Array(e.n)].map((_, i) => ({ i, F: 0, G: 0, T: 0 }));
  (d.eleves || []).forEach((el) => { const g = epsGroupe(e, el); if (g >= 0 && !eleves.includes(el)) { groupes[g].T++; if (el.sexe === "F" || el.sexe === "G") groupes[g][el.sexe]++; } });
  const ordre = [...epsMelanger(eleves.filter((x) => x.sexe === "F")), ...epsMelanger(eleves.filter((x) => x.sexe === "G")), ...epsMelanger(eleves.filter((x) => x.sexe !== "F" && x.sexe !== "G"))];
  for (const el of ordre) {
    const s = el.sexe === "F" || el.sexe === "G" ? el.sexe : null;
    const min = epsMelanger(groupes).sort((a, b) => (s ? a[s] - b[s] : 0) || a.T - b.T)[0];
    e.aff[el.id] = min.i; min.T++; if (s) min[s]++;
  }
}

function enTeteEps(id, titre, retour, libelle) {
  return `<a href="${retour}" class="btn btn-text back">${ic("back")} ${libelle}</a>
    <div class="page-head"><div><h1>${titre}</h1></div></div>`;
}

function renderEps(id) {
  const c = state.store.classes[id];
  if (!c || c.deleted) { location.hash = "#/"; return; }
  const d = c.data, eleves = (d.eleves || []).filter((x) => String(x.nom || "").trim());
  const head = enTeteEps(id, "Groupes d’EPS", `#/classe/${id}`, "Ma classe");
  if (!eleves.length) {
    setView(head + `<div class="alert alert-info">Ajoutez d’abord vos élèves dans <a href="#/classe/${id}">Ma classe</a> : Fichéo les répartira en groupes.</div>`);
    return;
  }
  const e = epsDe(d);
  const dans = (g) => parNom(eleves.filter((el) => epsGroupe(e, el) === g));
  const sans = dans(-1), places = eleves.length - sans.length, sansSexe = eleves.filter((x) => x.sexe !== "F" && x.sexe !== "G").length;
  const compte = (t) => { const f = t.filter((x) => x.sexe === "F").length, g = t.filter((x) => x.sexe === "G").length;
    return `${t.length} élève${t.length > 1 ? "s" : ""}${t.length ? ` · ${g} G · ${f} F` : ""}`; };
  const choix = (el, g) => `<select class="input eps-dep" data-el="${esc(el.id)}" aria-label="Groupe de ${esc(el.nom)}">
      ${[...Array(e.n)].map((_, i) => `<option value="${i}"${i === g ? " selected" : ""}>${esc(epsNom(e, i))}</option>`).join("")}
      <option value="-1"${g === -1 ? " selected" : ""}>Sans groupe</option></select>`;
  const liste = (t, g) => `<ol class="eps-liste">${t.map((el) => `<li><span class="eps-nom">${esc(el.nom)}</span><span class="eps-sexe ${el.sexe === "F" ? "f" : el.sexe === "G" ? "g" : ""}">${el.sexe === "F" || el.sexe === "G" ? el.sexe : "?"}</span>${choix(el, g)}</li>`).join("")}</ol>`;

  setView(`${head}
    <section class="card">
      <div class="card-head"><span class="badge mango">${ic("users")}</span><h2>Nombre de groupes</h2></div>
      <div class="eps-n" role="group" aria-label="Nombre de groupes">
        <button type="button" class="btn btn-ghost" id="epsMoins" aria-label="Un groupe de moins"${e.n <= EPS_MIN ? " disabled" : ""}>−</button>
        <b class="num" id="epsN">${e.n}</b>
        <button type="button" class="btn btn-ghost" id="epsPlus" aria-label="Un groupe de plus"${e.n >= EPS_MAX ? " disabled" : ""}>+</button>
        <span class="muted small">environ ${Math.ceil(eleves.length / e.n)} élèves par groupe</span>
      </div>
      ${places ? `<a class="btn btn-accent btn-block" href="#/classe/${id}/eps/fiche">${ic("print")} Fiche des groupes</a>` : ""}
      <button class="btn ${places ? "btn-ghost" : "btn-accent"} btn-block" id="epsFaire"${places ? ' style="margin-top:10px"' : ""}>${places ? "Refaire la répartition" : "Faire les groupes"}</button>
      <p class="muted small" style="margin-top:8px">Fichéo mélange les élèves et met autant de filles et de garçons dans chaque groupe.</p>
      ${sansSexe ? `<div class="alert alert-info" style="margin-top:12px">${sansSexe} élève${sansSexe > 1 ? "s n’ont" : " n’a"} pas de sexe indiqué (G ou F) : <a href="#/classe/${id}">complétez dans Ma classe</a> pour des groupes bien équilibrés.</div>` : ""}
    </section>
    ${places ? `<p class="muted small eps-aide">Changez un élève de groupe avec la liste à côté de son nom. Touchez le nom d’un groupe pour le renommer.</p>` : ""}
    ${sans.length && places ? `<section class="card eps-sans"><div class="eps-tete"><h2>Sans groupe</h2><span class="muted small">${compte(sans)}</span></div>
      <button class="btn btn-ghost btn-block" id="epsPlacer">Placer ${sans.length > 1 ? "ces élèves" : "cet élève"} dans les groupes</button>${liste(sans, -1)}</section>` : ""}
    ${places ? `<div class="eps-groupes">${[...Array(e.n)].map((_, i) => { const t = dans(i);
      return `<section class="card eps-groupe eps-c${i % 4}">
        <div class="eps-tete"><input class="input eps-titre" data-g="${i}" maxlength="${EPS_NOM_MAX}" value="${esc(epsNom(e, i))}" aria-label="Nom du groupe ${i + 1}"><span class="muted small">${compte(t)}</span></div>
        ${t.length ? liste(t, i) : `<p class="muted small">Aucun élève.</p>`}</section>`; }).join("")}</div>
      <div class="row-actions"><a class="btn btn-ghost" href="#/classe/${id}/eps/fiche">${ic("print")} Fiche des groupes</a>
        <button class="btn btn-text danger" id="epsVider">${ic("trash")} Retirer tous les élèves des groupes</button></div>` : ""}`);

  const refaire = () => { update(id, (dd) => { const ee = epsDe(dd); ee.aff = {}; epsRepartir(dd, (dd.eleves || []).filter((x) => String(x.nom || "").trim())); }); renderEps(id); };
  const changerN = (k) => { update(id, (dd) => { epsDe(dd).n = Math.min(EPS_MAX, Math.max(EPS_MIN, epsDe(dd).n + k)); }); renderEps(id); };
  $("#epsMoins").onclick = () => changerN(-1);
  $("#epsPlus").onclick = () => changerN(1);
  $("#epsFaire").onclick = () => {
    if (places && !confirm("Refaire la répartition ? Les groupes actuels, avec vos changements, seront remplacés.")) return;
    refaire(); toast(`${eleves.length} élèves répartis en ${epsDe(d).n} groupes.`);
  };
  $("#epsPlacer") && ($("#epsPlacer").onclick = () => {
    update(id, (dd) => { const ee = epsDe(dd); epsRepartir(dd, (dd.eleves || []).filter((x) => String(x.nom || "").trim() && epsGroupe(ee, x) === -1)); });
    renderEps(id);
  });
  $("#epsVider") && ($("#epsVider").onclick = () => {
    if (!confirm("Retirer tous les élèves des groupes ?")) return;
    update(id, (dd) => { epsDe(dd).aff = {}; }); renderEps(id);
  });
  view.querySelectorAll(".eps-dep").forEach((s) => (s.onchange = () => {
    const g = Number(s.value);
    update(id, (dd) => { const ee = epsDe(dd); if (g >= 0 && g < ee.n) ee.aff[s.dataset.el] = g; else delete ee.aff[s.dataset.el]; });
    renderEps(id);
  }));
  view.querySelectorAll(".eps-titre").forEach((inp) => {
    inp.addEventListener("input", () => update(id, (dd) => { const ee = epsDe(dd), i = Number(inp.dataset.g);
      ee.noms[i] = inp.value.trim().slice(0, EPS_NOM_MAX); for (let k = 0; k < ee.n; k++) if (ee.noms[k] == null) ee.noms[k] = ""; }));
    // Les listes « changer de groupe » reprennent le nouveau nom quand on quitte le champ
    inp.addEventListener("change", () => renderEps(id));
  });
}

function ficheEps(d) {
  const e = epsDe(d), eleves = (d.eleves || []).filter((x) => String(x.nom || "").trim());
  const groupes = [...Array(e.n)].map((_, i) => ({ nom: epsNom(e, i), t: parNom(eleves.filter((el) => epsGroupe(e, el) === i)) }));
  const max = Math.max(1, ...groupes.map((g) => g.t.length));
  const bloc = (g) => { const f = g.t.filter((x) => x.sexe === "F").length, gg = g.t.filter((x) => x.sexe === "G").length;
    return `<table class="dv eps-t"><colgroup><col class="c-n"><col><col class="c-s"></colgroup>
      <thead><tr><th colspan="3" class="eps-gnom">${esc(g.nom).toUpperCase()}</th></tr><tr><th>N°</th><th>NOM ET PRENOMS</th><th>SEXE</th></tr></thead>
      <tbody>${[...Array(max)].map((_, k) => { const el = g.t[k];
        return `<tr><td>${el ? k + 1 : ""}</td><td class="nom">${el ? esc(el.nom) : ""}</td><td>${el && (el.sexe === "F" || el.sexe === "G") ? el.sexe : ""}</td></tr>`; }).join("")}</tbody>
      <tfoot><tr><td colspan="3">Effectif : ${g.t.length} &nbsp;·&nbsp; G : ${gg} &nbsp;·&nbsp; F : ${f}</td></tr></tfoot></table>`; };
  return `${enTeteDivo(d, "GROUPES D’EPS")}<div class="eps-grille">${groupes.map(bloc).join("")}</div>`;
}

function renderEpsFiche(id) {
  const c = state.store.classes[id];
  if (!c || c.deleted) { location.hash = "#/"; return; }
  const d = c.data, e = epsDe(d), eleves = (d.eleves || []).filter((x) => String(x.nom || "").trim());
  const sans = eleves.filter((el) => epsGroupe(e, el) === -1).length;
  if (!eleves.length || sans === eleves.length) { location.hash = `#/classe/${id}/eps`; return; }
  document.body.classList.add("print-mode");
  setView(`<div class="no-print">
      <a href="#/classe/${id}/eps" class="btn btn-text back">${ic("back")} Groupes d’EPS</a>
      <div class="page-head"><div><h1>Fiche à imprimer</h1><p class="muted">A4 vertical, remplie automatiquement.</p></div></div>
      ${sans ? `<div class="alert alert-info">${sans} élève${sans > 1 ? "s ne sont" : " n’est"} dans aucun groupe et ne ${sans > 1 ? "figurent" : "figure"} pas sur la fiche. <a href="#/classe/${id}/eps">Placez-les dans un groupe</a>.</div>` : ""}
      <div class="row-actions" style="margin-bottom:16px"><button class="btn btn-accent" id="print">${ic("print")} Imprimer ou enregistrer en PDF</button></div>
    </div>
    <div class="fiche-wrap"><div class="fiche nf-fiche" id="fiche">${ficheEps(d)}</div></div>`);
  porteImpression("eps", `${id}:eps`);
  const fit = () => { const w = $(".fiche-wrap"), f = $("#fiche"); if (!w || !f) return; const s = Math.min(1, w.clientWidth / f.offsetWidth); f.style.transform = `scale(${s})`; w.style.height = f.offsetHeight * s + "px"; };
  fit(); window.onresize = fit;
}

function routeEps(hash) {
  let m = hash.match(/^#\/classe\/([A-Za-z0-9]+)\/eps\/fiche$/);
  if (m) { renderEpsFiche(m[1]); return true; }
  m = hash.match(/^#\/classe\/([A-Za-z0-9]+)\/eps$/);
  if (m) { renderEps(m[1]); return true; }
  return false;
}
