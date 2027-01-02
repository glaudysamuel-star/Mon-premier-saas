// Fichéo — Sénégal : fiche de leçon de l'élémentaire, toutes disciplines, CI au CM2 (demande du propriétaire, 02/01/2027).
// Forme reprise des fiches publiques du Sénégal (banques de fiches PAAME, ministère de l'Éducation nationale, 2015 ; la forme
// seulement) : en-tête, compétence de base, palier, objectif d'apprentissage, objet et objectif de la leçon, justification,
// prérequis, moyens (pédagogiques et matériels, avec les 2 flèches de la fiche de lecture), références, puis le plan de la leçon
// (étape, activités du maître, activités des élèves, points d'apprentissage). Le maître remplit tout lui-même (pas d'IA).
// Fiches gardées dans la classe (d.leconsSn). Impression : mêmes droits que les autres fiches (serveur, type « leconsn »).

const lnFiches = (d) => (Array.isArray(d.leconsSn) ? d.leconsSn : []);
const lnCle = (id, f) => `${id}:leconsn:${f.id}`;
const LN_NIVEAUX = ["CI", "CP", "CE1", "CE2", "CM1", "CM2"];
const lnEtape = (n) => ({ CI: "1", CP: "1", CE1: "2", CE2: "2", CM1: "3", CM2: "3" })[n] || "";
const lnNiveauClasse = (d) => { const n = niveauClasse(d); return n === "CP1" ? "CI" : n === "CP2" ? "CP" : LN_NIVEAUX.includes(n) ? n : "CI"; };
// Étapes proposées au départ : le maître les renomme, en ajoute ou en retire
const LN_ETAPES = ["Révision / prérequis", "Mise en situation", "Recherche / manipulation", "Synthèse", "Évaluation"];

// Carte dans « Ma classe » (Sénégal seulement)
function carteLeconSn(id) {
  if (typeof lsPays !== "function" || !lsPays()) return "";
  const n = lnFiches(state.store.classes[id]?.data || {}).length;
  return `<a class="card class-card" href="#/classe/${id}/leconsn" id="carteLeconSn">
      <span class="badge">${ic("clip")}</span>
      <span class="grow"><h2>Fiches de leçon</h2><span class="muted">${n ? `${n} fiche${n > 1 ? "s" : ""} · ` : ""}Toutes les disciplines, du CI au CM2 : compétence de base, palier, objectif, plan de la leçon.</span></span>
      ${ic("chev", "ic chev")}</a>`;
}

function renderLeconsSn(id) {
  const c = state.store.classes[id];
  if (!c || c.deleted) { location.hash = "#/"; return; }
  const d = c.data, fiches = lnFiches(d).slice().sort((a, b) => (b.maj || 0) - (a.maj || 0));
  setView(`<a href="#/classe/${id}" class="btn btn-text back">${ic("back")} ${esc(d.classe || "Ma classe")}</a>
    <div class="page-head"><div><h1>Fiches de leçon</h1><p class="muted">Une fiche par leçon, avec votre en-tête : votre école, votre IEF, votre classe et votre effectif.</p></div></div>
    <button class="btn btn-accent btn-block" id="lnNouvelle">${ic("plus")} Nouvelle fiche de leçon</button>
    <div style="margin-top:14px">${fiches.map((f) => `<a class="card class-card" href="#/classe/${id}/leconsn/${f.id}">
        <span class="badge">${ic("clip")}</span>
        <span class="grow"><h2>${esc(f.objet || "Leçon sans titre")}</h2><span class="muted">${esc([f.niveau, f.domaine, f.date].filter(Boolean).join(" · "))}</span></span>
        ${ic("chev", "ic chev")}</a>`).join("") || `<div class="card empty"><h2>Aucune fiche pour l’instant</h2><p class="muted" style="margin-top:6px">Touchez « Nouvelle fiche de leçon ». La fiche suivante reprendra vos réglages : discipline, moyens, références, étapes.</p></div>`}</div>`);
  $("#lnNouvelle").onclick = () => {
    const f = lnNouvelleFiche(d);
    update(id, (dd) => { dd.leconsSn = [...lnFiches(dd), f]; });
    location.hash = `#/classe/${id}/leconsn/${f.id}`;
  };
}

// Chaque maître retrouve ses réglages : la nouvelle fiche reprend ceux de sa dernière fiche (sans le contenu de la leçon)
function lnNouvelleFiche(d) {
  const der = lnFiches(d).slice().sort((a, b) => (b.maj || 0) - (a.maj || 0))[0];
  const f = { id: uid(), niveau: der?.niveau || lnNiveauClasse(d), maj: Date.now(), plan: LN_ETAPES.map((e) => ({ etape: e, maitre: "", eleves: "", points: "" })) };
  if (der) {
    for (const k of ["domaine", "activite", "duree", "cb", "palier", "oa", "pedagogiques", "materiels", "references"]) if (der[k]) f[k] = der[k];
    if (Array.isArray(der.plan) && der.plan.length) f.plan = der.plan.map((l) => ({ etape: l.etape || "", maitre: "", eleves: "", points: "" }));
  }
  return f;
}

const LN_ENTETE = [["domaine", "Discipline", "Ex. Mathématiques", 60], ["activite", "Activité", "Ex. Activités géométriques", 60],
  ["date", "Date", "", 30], ["duree", "Durée", "Ex. 45 min", 20], ["numero", "N°", "", 10]];
const LN_CEB = [["cb", "Compétence de base (CB)", "cf. guide pédagogique", 400], ["palier", "Palier", "cf. guide pédagogique", 400],
  ["oa", "Objectif d’apprentissage (OA)", "cf. guide pédagogique", 300]];
const LN_LECON = [["objet", "Objet de la leçon", "Ex. Le cube", 120], ["objectif", "Objectif de la leçon", "Au terme de la leçon, les élèves devront être capables de…", 400],
  ["justification", "Justification", "Pourquoi cette leçon est utile aux élèves", 500], ["prerequis", "Prérequis", "Ex. le carré", 200]];
const LN_MOYENS = [["pedagogiques", "Moyens pédagogiques", "observation, manipulation, questionnement, explication", 200],
  ["materiels", "Moyens matériels", "boîtes, feuilles, règles, ciseaux, colle", 200], ["references", "Références", "guide pédagogique de l’étape, manuel, page", 200]];
const LN_COLS = [["maitre", "Activités du maître"], ["eleves", "Activités des élèves"], ["points", "Points d’apprentissage"]];

function renderLeconSnFiche(id, fid) {
  const c = state.store.classes[id];
  if (!c || c.deleted) { location.hash = "#/"; return; }
  const f = lnFiches(c.data).find((x) => x.id === fid);
  if (!f) { location.hash = `#/classe/${id}/leconsn`; return; }
  const champ = ([k, l, ph, max], long) => long
    ? `<label class="field"><span>${l}</span><textarea class="input" data-k="${k}" rows="2" maxlength="${max}" placeholder="${esc(ph)}">${esc(f[k] || "")}</textarea></label>`
    : `<label class="field"><span>${l}</span><input class="input" data-k="${k}" maxlength="${max}" placeholder="${esc(ph)}" value="${esc(f[k] || "")}"></label>`;
  const plan = Array.isArray(f.plan) ? f.plan : [];
  setView(`<a href="#/classe/${id}/leconsn" class="btn btn-text back">${ic("back")} Fiches de leçon</a>
    <div class="page-head"><div><h1>${esc(f.objet || "Nouvelle leçon")}</h1><p class="muted">Remplissez ce que vous voulez : les cases vides s’impriment en pointillés.</p></div></div>
    <section class="card">
      <div class="seg" role="group" aria-label="Niveau" style="margin-bottom:12px">${LN_NIVEAUX.map((n) => `<button type="button" data-niv="${n}" class="${f.niveau === n ? "on" : ""}" aria-pressed="${f.niveau === n}">${n}</button>`).join("")}</div>
      ${LN_ENTETE.map((x) => champ(x)).join("")}
      ${LN_LECON.map((x, i) => champ(x, i > 0)).join("")}
      <details style="margin-top:6px"${f.cb || f.palier || f.oa ? " open" : ""}><summary>Compétence de base, palier, objectif d’apprentissage</summary>${LN_CEB.map((x) => champ(x, true)).join("")}</details>
      <details style="margin-top:6px"><summary>Moyens et références</summary>${LN_MOYENS.map((x) => champ(x)).join("")}</details>
    </section>
    <h2 class="part">Plan de la leçon</h2>
    <div id="lnPlan">${plan.map((l, i) => `<details class="card day" ${i === 0 ? "open" : ""}><summary><span class="grow"><h2>${esc(l.etape || `Étape ${i + 1}`)}</h2></span>${ic("chev", "ic chev day-chev")}</summary>
      <label class="field"><span>Nom de l’étape</span><input class="input" data-p="${i}" data-c="etape" maxlength="60" value="${esc(l.etape || "")}"></label>
      ${LN_COLS.map(([k, t]) => `<label class="field"><span>${t}</span><textarea class="input short" rows="3" data-p="${i}" data-c="${k}" maxlength="900">${esc(l[k] || "")}</textarea></label>`).join("")}
      <button type="button" class="btn btn-text danger" data-suppr="${i}">${ic("trash")} Retirer cette étape</button></details>`).join("")}</div>
    <button type="button" class="btn btn-text" id="lnAjout">${ic("plus")} Ajouter une étape</button>
    <a class="btn btn-accent btn-block" href="#/classe/${id}/leconsn/${f.id}/imprimer" style="margin-top:12px">${ic("print")} Voir et imprimer la fiche</a>
    <button type="button" class="btn btn-text btn-block" id="lnSuppr" style="margin-top:8px">Supprimer cette fiche</button>`);
  const maj = (fn) => update(id, (dd) => { const x = lnFiches(dd).find((y) => y.id === fid); if (x) { fn(x); x.maj = Date.now(); } });
  view.querySelectorAll("[data-k]").forEach((el) => el.addEventListener("input", () => maj((x) => { x[el.dataset.k] = el.value; })));
  view.querySelectorAll("[data-p]").forEach((el) => el.addEventListener("input", () => maj((x) => { const l = x.plan && x.plan[+el.dataset.p]; if (l) l[el.dataset.c] = el.value; })));
  view.querySelectorAll("[data-niv]").forEach((b) => (b.onclick = () => { maj((x) => { x.niveau = b.dataset.niv; }); renderLeconSnFiche(id, fid); }));
  view.querySelectorAll("[data-suppr]").forEach((b) => (b.onclick = () => {
    if (!confirm("Retirer cette étape du plan ?")) return;
    maj((x) => { x.plan.splice(+b.dataset.suppr, 1); }); renderLeconSnFiche(id, fid);
  }));
  $("#lnAjout").onclick = () => {
    if (plan.length >= 12) { toast("12 étapes au plus."); return; }
    maj((x) => { x.plan = [...(x.plan || []), { etape: "", maitre: "", eleves: "", points: "" }]; }); renderLeconSnFiche(id, fid);
  };
  $("#lnSuppr").onclick = () => {
    if (!confirm("Supprimer cette fiche de leçon ?")) return;
    update(id, (dd) => { dd.leconsSn = lnFiches(dd).filter((y) => y.id !== fid); });
    location.hash = `#/classe/${id}/leconsn`;
  };
}

// ---------- La fiche imprimée (A4 portrait), mêmes couleurs que la fiche de lecture ----------
const lnTexte = (v, n = 12) => (String(v || "").trim() ? esc(v).replace(/\n/g, "<br>") : "…".repeat(n));
function ficheLeconSn(d, f) {
  const plan = (Array.isArray(f.plan) ? f.plan : []).filter((l) => l && (l.etape || l.maitre || l.eleves || l.points));
  const lignes = plan.length ? plan : LN_ETAPES.map((e) => ({ etape: e }));
  return `<div class="ls-fiche ln-fiche">
    ${lsIdentite(d)}
    <table class="ls-h"><tr><td>Étape : <b>${esc(lnEtape(f.niveau))}</b><br>Niveau : <b>${esc(f.niveau || "")}</b></td><td class="ls-h-t">${lnTexte(f.domaine, 6).toUpperCase()}${f.activite ? `<br><span class="ln-act">${esc(f.activite)}</span>` : ""}</td><td>Date : ${lnTexte(f.date, 6)}<br>Durée : ${lnTexte(f.duree, 4)}<br>N° : ${lnTexte(f.numero, 3)}</td></tr></table>
    <p><b><u>Compétence de base</u> :</b> ${esc(f.cb || "cf. guide")}</p>
    <p><b><u>Palier</u> :</b> ${esc(f.palier || "cf. guide")}</p>
    <p><b><u>Objectif d’apprentissage</u> :</b> ${esc(f.oa || "cf. guide")}</p>
    <p><b><u>Objet de la leçon</u> :</b> ${lnTexte(f.objet, 16)}</p>
    <p><b><u>Objectif de la leçon</u> :</b> ${lnTexte(f.objectif, 24)}</p>
    <p><b><u>Justification</u> :</b> ${lnTexte(f.justification, 24)}</p>
    <p><b><u>Prérequis</u> :</b> ${lnTexte(f.prerequis, 12)}</p>
    <div class="ls-moy"><b><u>Moyens</u> :</b><svg class="ls-moy-f" viewBox="0 0 40 60" aria-hidden="true"><path d="M2 30 L36 6 M2 30 L36 54" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M30 5 L37 5.5 L33 11 M30 55 L37 54.5 L33 49" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>
      <span class="ls-moy-l"><span><b>Pédagogiques</b> : ${lnTexte(f.pedagogiques, 12)}</span><span><b>Matériels</b> : ${lnTexte(f.materiels, 12)}</span></span></div>
    <p><b><u>Références</u> :</b> ${lnTexte(f.references, 12)}</p>
    <h4 class="ls-d">PLAN DE LA LEÇON</h4>
    <table class="ls-t ln-t"><thead><tr><th>ÉTAPES</th><th>ACTIVITÉS DU MAÎTRE</th><th>ACTIVITÉS DES ÉLÈVES</th><th>POINTS D’APPRENTISSAGE</th></tr></thead><tbody>
      ${lignes.map((l) => `<tr><td>${lnTexte(l.etape, 4)}</td><td>${lnTexte(l.maitre, 10)}</td><td>${lnTexte(l.eleves, 8)}</td><td>${lnTexte(l.points, 6)}</td></tr>`).join("")}</tbody></table>
  </div>`;
}

function renderLeconSnImpression(id, fid) {
  const c = state.store.classes[id];
  if (!c || c.deleted) { location.hash = "#/"; return; }
  const d = c.data, f = lnFiches(d).find((x) => x.id === fid);
  if (!f) { location.hash = `#/classe/${id}/leconsn`; return; }
  document.body.classList.add("print-mode");
  setView(`<div class="no-print"><a href="#/classe/${id}/leconsn/${f.id}" class="btn btn-text back">${ic("back")} Modifier la fiche</a>
      <div class="page-head"><div><h1>Fiche de leçon</h1><p class="muted">${esc([f.niveau, f.domaine, f.objet].filter(Boolean).join(" · "))} · A4 portrait</p></div></div>
      <div class="row-actions" style="margin-bottom:16px"><button class="btn btn-accent" id="print">${ic("print")} Imprimer ou enregistrer en PDF</button></div>
      <p class="muted small" style="margin-bottom:16px">Sur téléphone : touchez « Imprimer », puis choisissez <b>« Enregistrer au format PDF »</b>.</p>
    </div>
    <div class="fiche-wrap"><div class="fiche" id="fiche">${ficheLeconSn(d, f)}</div></div>`);
  porteImpression("leconsn", lnCle(id, f));
  const fit = () => { const w = $(".fiche-wrap"), fi = $("#fiche"); if (!w || !fi) return; const s = Math.min(1, w.clientWidth / fi.offsetWidth); fi.style.transform = `scale(${s})`; w.style.height = fi.offsetHeight * s + "px"; };
  fit(); window.onresize = fit;
}

const lnRouteLecons0 = routeLecons;
routeLecons = function (hash) {
  let m = hash.match(/^#\/classe\/([A-Za-z0-9]+)\/leconsn$/);
  if (m) { renderLeconsSn(m[1]); return true; }
  m = hash.match(/^#\/classe\/([A-Za-z0-9]+)\/leconsn\/([A-Za-z0-9]{1,64})$/);
  if (m) { renderLeconSnFiche(m[1], m[2]); return true; }
  m = hash.match(/^#\/classe\/([A-Za-z0-9]+)\/leconsn\/([A-Za-z0-9]{1,64})\/imprimer$/);
  if (m) { renderLeconSnImpression(m[1], m[2]); return true; }
  return lnRouteLecons0(hash);
};
