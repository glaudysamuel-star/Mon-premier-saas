// Fichéo — préscolaire (petite, moyenne et grande section) : fiches de préparation, évaluation par domaine et livret de l'enfant.
// Demande du propriétaire (28/12/2026) : « les enseignants du préscolaire réclament tout ». Aucun modèle officiel reçu :
// PROPOSITION SIMPLE, à faire vérifier par des enseignants du préscolaire (domaines et étapes modifiables, voir DECISIONS).
//   - Fiche de préparation d'une activité (#/classe/:id/prepas, /prepa/:fid, /prepa/:fid/fiche) : A4, impression type « prepa ».
//   - Évaluation (#/classe/:id/presco-eval/:t, t = trimestre 1 à 3) : par domaine, chaque enfant Acquis / En cours / Non acquis.
//   - Livret de l'enfant (#/classe/:id/livret/:t) : une page A4 par enfant, appréciation de l'enseignant, signatures ; impression « livret ».
// Données dans le document de la classe : d.presco = { prepas: [...], eval: { t: { eleveId: { domaine: "A"|"EC"|"NA" } } }, appr: { t: { eleveId: texte } } }.
// Utilise app.js ($, ic, esc, update, state, setView, toast, uid, PRESCO, estPresco, porteImpression…) et plans.js (dateFr, dateCourte).
"use strict";

const PR_DOMAINES = [
  ["langage", "Langage oral"], ["prelecture", "Pré-lecture"], ["graphisme", "Graphisme et pré-écriture"],
  ["premath", "Pré-mathématiques"], ["eveil", "Éveil et découverte du monde"], ["motricite", "Motricité et éducation physique"],
  ["comptine", "Comptines, chants et poésie"], ["arts", "Arts plastiques"], ["vivre", "Vivre ensemble (éducation civique et morale)"],
];
const PR_NIVEAUX = [["A", "Acquis"], ["EC", "En cours"], ["NA", "Non acquis"]];
const PR_ETAPES = ["Mise en situation", "Activité principale", "Évaluation"];
const PR_MAX = 150, PR_ETAPES_MAX = 6;
const PR_LIM = { activite: 150, theme: 120, objectif: 400, materiel: 300, duree: 30, etape: 80, maitre: 1200, enfants: 1200, appr: 400 };
const TRIMESTRES = [1, 2, 3];

const prDe = (d) => (d.presco = d.presco || {});
const prepasDe = (d) => (prDe(d).prepas = prDe(d).prepas || []);
const prNomDom = (k) => (PR_DOMAINES.find(([x]) => x === k) || [k, k])[1];
const prSection = (d) => PRESCO[d.niveau] || "";
const psAujourdhui = () => new Date().toISOString().slice(0, 10);
const prClasse = (id) => { const c = state.store.classes[id]; return c && !c.deleted && estPresco(c.data) ? c : null; };
const prEnfants = (d) => (d.eleves || []).filter((e) => String(e.nom || "").trim())
  .sort((a, b) => String(a.nom).localeCompare(String(b.nom), "fr", { sensitivity: "base" }));
const prRetour = (id, d) => `<a href="#/classe/${id}" class="btn btn-text back">${ic("back")} ${esc(d.classe || "Ma classe")}</a>`;

// Styles des fiches du préscolaire (injectés une fois : app.css n'est pas touché)
function prStyles() {
  if ($("#presco-css")) return;
  document.head.insertAdjacentHTML("beforeend", `<style id="presco-css">
.pr-fiche { font-family: 'Fiche Sans', Arial, sans-serif; font-size: 11pt; color: #000; }
.pr-fiche .fiche-page { padding: 6mm; }
.pr-head { display: flex; justify-content: space-between; gap: 6mm; font-size: 10pt; line-height: 1.5; }
.pr-head p { margin: 0; }
.pr-titre { text-align: center; font-weight: 700; font-size: 14pt; border: 1.5px solid #000; padding: 2mm 6mm; width: max-content; margin: 5mm auto 4mm; }
.pr-info { width: 100%; border-collapse: collapse; margin-bottom: 4mm; }
.pr-info th, .pr-info td, .pr-tab th, .pr-tab td { border: 1px solid #000; padding: 1.5mm 2mm; vertical-align: top; text-align: left; }
.pr-info th { width: 30%; background: #F2F2F2; font-weight: 700; }
.pr-tab { width: 100%; border-collapse: collapse; }
.pr-tab thead th { background: #F2F2F2; text-align: center; }
.pr-tab td.c { text-align: center; width: 18mm; font-weight: 700; }
.pr-tab td { white-space: pre-line; }
.pr-sign { display: flex; justify-content: space-between; margin-top: 10mm; font-size: 10pt; text-decoration: underline; }
.pr-appr { border: 1px solid #000; min-height: 22mm; padding: 2mm; margin-top: 4mm; white-space: pre-line; }
.pr-legende { font-size: 9pt; margin-top: 2mm; }
@media print { body.print-mode .pr-fiche .fiche-page { padding: 0; break-after: page; } body.print-mode .pr-fiche .fiche-page:last-child { break-after: auto; } }
.pr-choix { display: flex; gap: 6px; flex: none; }
.pr-choix button { border: 2px solid var(--color-border); background: var(--color-surface); border-radius: 10px; padding: 8px 10px; font: 700 14px var(--font-title); min-width: 46px; color: var(--color-text-muted); }
.pr-choix button.on[data-v="A"] { background: #1F9D55; border-color: #1F9D55; color: #fff; }
.pr-choix button.on[data-v="EC"] { background: #F4A621; border-color: #F4A621; color: #243B7A; }
.pr-choix button.on[data-v="NA"] { background: #B3261E; border-color: #B3261E; color: #fff; }
.pr-liste li { display: flex; align-items: center; gap: 10px; padding: 10px 0; border-bottom: 1px solid var(--color-border); }
.pr-liste { list-style: none; margin: 0; padding: 0; }
.pr-etape { border: 1px solid var(--color-border); border-radius: 14px; padding: 12px; margin-bottom: 12px; }
</style>`);
}

// En-tête des fiches : DRENA, IEPP, école à gauche ; année, section, enseignant à droite
function prEntete(d) {
  const L = typeof lieux === "function" ? lieux(d) : d, u = state.user || {};
  return `<div class="pr-head"><div><p><u>DRENA</u> : ${esc(L.drena || "")}</p><p><u>IEPP</u> : ${esc(L.iepp || "")}</p><p><u>ÉCOLE</u> : ${esc(d.ecole || "")}</p></div>
    <div><p><u>ANNÉE SCOLAIRE</u> : ${esc(d.annee || "")}</p><p><u>SECTION</u> : ${esc(prSection(d))}${d.classe ? ` (${esc(d.classe)})` : ""}</p><p><u>ENSEIGNANT(E)</u> : ${esc(d.enseignant || u.nom || "")}</p></div></div>`;
}

// Page « fiche à imprimer » commune (comme les fiches de leçon)
function prPageFiche(retour, libRetour, sous, html, type, ficheId) {
  prStyles();
  document.body.classList.add("print-mode");
  setView(`<div class="no-print">
      <a href="${retour}" class="btn btn-text back">${ic("back")} ${esc(libRetour)}</a>
      <div class="page-head"><div><h1>Fiche à imprimer</h1><p class="muted">${sous}</p></div></div>
      <div class="row-actions" style="margin-bottom:16px"><button class="btn btn-accent" id="print">${ic("print")} Imprimer ou enregistrer en PDF</button></div>
    </div>
    <div class="fiche-wrap"><div class="fiche pr-fiche" id="fiche">${html}</div></div>`);
  porteImpression(type, ficheId);
  const fit = () => { const w = $(".fiche-wrap"), f = $("#fiche"); if (!w || !f) return; const s = Math.min(1, w.clientWidth / f.offsetWidth); f.style.transform = `scale(${s})`; w.style.height = f.offsetHeight * s + "px"; };
  fit(); window.onresize = fit;
}

// ---------- Cartes de la classe (Ma classe) ----------
function cartesPresco(id) {
  return `<a class="card class-card" href="#/classe/${id}/prepas" id="cartePrepas">
      <span class="badge mango">${ic("edit")}</span>
      <span class="grow"><h2>Fiches de préparation</h2><span class="muted">Préparez chaque activité (langage, graphisme, pré-mathématiques…) et imprimez la fiche.</span></span>
      ${ic("chev", "ic chev")}</a>
    <a class="card class-card" href="#/classe/${id}/presco-eval/1" id="cartePrEval">
      <span class="badge">${ic("check")}</span>
      <span class="grow"><h2>Évaluation et livrets</h2><span class="muted">Pour chaque enfant : acquis, en cours ou non acquis, par domaine. Fichéo remplit le livret à remettre aux parents.</span></span>
      ${ic("chev", "ic chev")}</a>`;
}

// ---------- Fiches de préparation ----------
function renderPrepas(id) {
  const c = prClasse(id); if (!c) { location.hash = "#/"; return; }
  document.body.classList.remove("print-mode");
  const d = c.data, l = prepasDe(d).slice().sort((a, b) => (b.date || "").localeCompare(a.date || "") || b.creeLe - a.creeLe);
  setView(`${prRetour(id, d)}
    <div class="page-head"><div><h1>Fiches de préparation</h1><p class="muted">${esc(prSection(d))} : une fiche par activité, prête à imprimer.</p></div></div>
    <button class="btn btn-accent btn-block" id="newPrepa">${ic("plus")} Nouvelle fiche</button>
    <div style="margin-top:16px">${l.map((f) => `<a class="card class-card" href="#/classe/${id}/prepa/${f.id}">
        <span class="grow"><h2>${esc(f.activite || "Activité à préciser")}</h2><span class="muted">${esc(prNomDom(f.domaine))}${f.date ? " · " + esc(dateCourte(f.date)) : ""}</span></span>${ic("chev", "ic chev")}</a>`).join("")
      || `<div class="card empty"><h2>Aucune fiche pour l’instant</h2><p style="margin-top:6px">Créez une fiche : l’en-tête (école, section, année) se remplit tout seul.</p></div>`}</div>`);
  $("#newPrepa").onclick = () => {
    if (prepasDe(d).length >= PR_MAX) { toast(`${PR_MAX} fiches au plus par classe. Supprimez une ancienne fiche.`); return; }
    const prec = l[0], f = { id: uid(), creeLe: Date.now(), date: psAujourdhui(), domaine: prec?.domaine || "langage", activite: "", theme: prec?.theme || "",
      objectif: "", materiel: "", duree: prec?.duree || "", etapes: PR_ETAPES.map((etape) => ({ etape, maitre: "", enfants: "" })) };
    update(id, (dd) => prepasDe(dd).push(f));
    location.hash = `#/classe/${id}/prepa/${f.id}`;
  };
}

function renderPrepa(id, fid) {
  const c = prClasse(id), f0 = c && prepasDe(c.data).find((x) => x.id === fid);
  if (!f0) { location.hash = c ? `#/classe/${id}/prepas` : "#/"; return; }
  prStyles(); document.body.classList.remove("print-mode");
  const d = c.data, fiche = () => prepasDe(d).find((x) => x.id === fid);
  const champ = (k, lib, ph, long) => `<label class="field"><span>${lib}</span>${long
    ? `<textarea class="input" data-k="${k}" rows="3" maxlength="${PR_LIM[k]}" placeholder="${ph}">${esc(f0[k] || "")}</textarea>`
    : `<input class="input" data-k="${k}" maxlength="${PR_LIM[k]}" placeholder="${ph}" value="${esc(f0[k] || "")}">`}</label>`;
  const etapes = () => (fiche().etapes || []).map((e, i) => `<div class="pr-etape" data-i="${i}">
      <label class="field"><span>Étape ${i + 1}</span><input class="input" data-e="etape" maxlength="${PR_LIM.etape}" value="${esc(e.etape || "")}"></label>
      <label class="field"><span>Ce que fait l’enseignant(e)</span><textarea class="input" data-e="maitre" rows="3" maxlength="${PR_LIM.maitre}">${esc(e.maitre || "")}</textarea></label>
      <label class="field"><span>Ce que font les enfants</span><textarea class="input" data-e="enfants" rows="3" maxlength="${PR_LIM.enfants}">${esc(e.enfants || "")}</textarea></label>
      ${fiche().etapes.length > 1 ? `<button class="btn btn-text btn-sm" data-suppr="${i}" type="button">Retirer cette étape</button>` : ""}</div>`).join("");
  setView(`<a href="#/classe/${id}/prepas" class="btn btn-text back">${ic("back")} Fiches de préparation</a>
    <div class="page-head"><div><h1>Fiche de préparation</h1><p class="muted">${esc(prSection(d))}</p></div></div>
    <section class="card">
      <label class="field"><span>Domaine</span><select class="input" id="prDom">${PR_DOMAINES.map(([k, n]) => `<option value="${k}"${f0.domaine === k ? " selected" : ""}>${n}</option>`).join("")}</select></label>
      <label class="field"><span>Date</span><input class="input" type="date" data-k="date" value="${esc(f0.date || "")}"></label>
      ${champ("activite", "Activité", "Ex. Le cercle", false)}${champ("theme", "Thème", "Ex. La famille", false)}
      ${champ("objectif", "Objectif", "À la fin de l’activité, l’enfant doit être capable de…", true)}
      ${champ("materiel", "Matériel", "Ex. Images, cerceaux, craies de couleur", true)}${champ("duree", "Durée", "Ex. 20 min", false)}
    </section>
    <h2 class="part">Déroulement</h2>
    <div id="prEtapes">${etapes()}</div>
    <button class="btn btn-ghost btn-block" id="prAjout" type="button">${ic("plus")} Ajouter une étape</button>
    <div class="row-actions" style="margin-top:16px"><a class="btn btn-accent" href="#/classe/${id}/prepa/${fid}/fiche">${ic("print")} Fiche à imprimer</a>
      <button class="btn btn-text" id="prSuppr" type="button">Supprimer la fiche</button></div>`);
  const save = (fn) => update(id, (dd) => { const x = prepasDe(dd).find((y) => y.id === fid); if (x) fn(x); });
  view.querySelectorAll("[data-k]").forEach((el) => el.oninput = () => save((x) => { x[el.dataset.k] = el.value.slice(0, PR_LIM[el.dataset.k] || 20); }));
  $("#prDom").onchange = (e) => save((x) => { x.domaine = e.target.value; });
  const lier = () => {
    view.querySelectorAll("[data-e]").forEach((el) => el.oninput = () => { const i = +el.closest("[data-i]").dataset.i; save((x) => { x.etapes[i][el.dataset.e] = el.value.slice(0, PR_LIM[el.dataset.e]); }); });
    view.querySelectorAll("[data-suppr]").forEach((b) => b.onclick = () => { save((x) => x.etapes.splice(+b.dataset.suppr, 1)); $("#prEtapes").innerHTML = etapes(); lier(); });
  };
  lier();
  $("#prAjout").onclick = () => {
    if (fiche().etapes.length >= PR_ETAPES_MAX) { toast(`${PR_ETAPES_MAX} étapes au plus.`); return; }
    save((x) => x.etapes.push({ etape: "", maitre: "", enfants: "" })); $("#prEtapes").innerHTML = etapes(); lier();
  };
  $("#prSuppr").onclick = () => { if (!confirm("Supprimer cette fiche de préparation ?")) return;
    update(id, (dd) => { dd.presco.prepas = prepasDe(dd).filter((x) => x.id !== fid); }); location.hash = `#/classe/${id}/prepas`; };
}

function fichePrepa(d, f) {
  const t = (v) => esc(v || "");
  return `<div class="fiche-page">${prEntete(d)}<div class="pr-titre">FICHE DE PRÉPARATION</div>
    <table class="pr-info"><tbody>
      <tr><th>Domaine</th><td>${t(prNomDom(f.domaine))}</td></tr><tr><th>Activité</th><td>${t(f.activite)}</td></tr>
      <tr><th>Thème</th><td>${t(f.theme)}</td></tr><tr><th>Date</th><td>${f.date ? t(dateFr(f.date)) : ""}</td></tr>
      <tr><th>Durée</th><td>${t(f.duree)}</td></tr><tr><th>Objectif</th><td>${t(f.objectif)}</td></tr><tr><th>Matériel</th><td>${t(f.materiel)}</td></tr>
    </tbody></table>
    <table class="pr-tab"><thead><tr><th style="width:22%">Étapes</th><th>Activités de l’enseignant(e)</th><th>Activités des enfants</th></tr></thead>
      <tbody>${(f.etapes || []).map((e) => `<tr><td><b>${t(e.etape)}</b></td><td>${t(e.maitre)}</td><td>${t(e.enfants)}</td></tr>`).join("")}</tbody></table>
    <div class="pr-sign"><span>L’enseignant(e)</span><span>Le Directeur</span></div></div>`;
}

function renderPrepaFiche(id, fid) {
  const c = prClasse(id), f = c && prepasDe(c.data).find((x) => x.id === fid);
  if (!f) { location.hash = c ? `#/classe/${id}/prepas` : "#/"; return; }
  prPageFiche(`#/classe/${id}/prepa/${fid}`, "Fiche de préparation", "A4 vertical, remplie automatiquement.", fichePrepa(c.data, f), "prepa", `${id}:prepa:${fid}`);
}

// ---------- Évaluation ----------
const prEval = (d, t) => { const p = prDe(d); p.eval = p.eval || {}; return (p.eval[t] = p.eval[t] || {}); };
const prAppr = (d, t) => { const p = prDe(d); p.appr = p.appr || {}; return (p.appr[t] = p.appr[t] || {}); };
const CLE_DOM = "ficheo:presco:domaine";

function renderPrEval(id, t) {
  const c = prClasse(id); if (!c) { location.hash = "#/"; return; }
  prStyles(); document.body.classList.remove("print-mode");
  const d = c.data, enfants = prEnfants(d);
  let dom = sessionStorage.getItem(CLE_DOM); if (!PR_DOMAINES.some(([k]) => k === dom)) dom = PR_DOMAINES[0][0];
  const evDe = () => (d.presco && d.presco.eval && d.presco.eval[t]) || {}, ev = evDe();
  const fait = (k) => { const x = evDe(); return enfants.filter((e) => x[e.id] && x[e.id][k]).length; };
  setView(`${prRetour(id, d)}
    <div class="page-head"><div><h1>Évaluation</h1><p class="muted">${esc(prSection(d))} · choisissez le trimestre et le domaine, puis touchez A, EC ou NA pour chaque enfant.</p></div></div>
    <div class="seg" style="grid-template-columns:repeat(3,1fr)">${TRIMESTRES.map((x) => `<a href="#/classe/${id}/presco-eval/${x}" aria-current="${x === t}">${x}${x === 1 ? "er" : "e"} trimestre</a>`).join("")}</div>
    ${enfants.length ? `<div class="mat-choix">${PR_DOMAINES.map(([k, n]) => `<button class="chip" role="tab" aria-selected="${k === dom}" data-dom="${k}" type="button">${n} <span class="small">${fait(k)}/${enfants.length}</span></button>`).join("")}</div>
    <section class="card"><h2>${esc(prNomDom(dom))}</h2><p class="muted small">A = acquis · EC = en cours · NA = non acquis. Touchez encore pour effacer.</p>
      <ul class="pr-liste">${enfants.map((e) => `<li data-e="${esc(e.id)}"><span class="grow"><b>${esc(e.nom)}</b></span><span class="pr-choix">${PR_NIVEAUX.map(([v, n]) =>
        `<button type="button" data-v="${v}" class="${ev[e.id] && ev[e.id][dom] === v ? "on" : ""}" aria-label="${n}">${v}</button>`).join("")}</span></li>`).join("")}</ul></section>
    <div class="row-actions" style="margin-top:16px"><a class="btn btn-accent" href="#/classe/${id}/livret/${t}" id="allerLivret">${ic("print")} Livrets du ${t}${t === 1 ? "er" : "e"} trimestre</a></div>`
      : `<div class="alert alert-info">Ajoutez d’abord les enfants dans <a href="#/classe/${id}">Ma classe</a>.</div>`}`);
  view.querySelectorAll("[data-dom]").forEach((b) => b.onclick = () => { sessionStorage.setItem(CLE_DOM, b.dataset.dom); renderPrEval(id, t); });
  view.querySelectorAll(".pr-liste li").forEach((li) => li.querySelectorAll("[data-v]").forEach((b) => b.onclick = () => {
    const e = li.dataset.e, v = b.classList.contains("on") ? "" : b.dataset.v;
    update(id, (dd) => { const x = prEval(dd, t); x[e] = x[e] || {}; if (v) x[e][dom] = v; else delete x[e][dom]; });
    li.querySelectorAll("[data-v]").forEach((y) => y.classList.toggle("on", y.dataset.v === v));
    const chip = view.querySelector(`[data-dom="${dom}"] .small`); if (chip) chip.textContent = `${fait(dom)}/${enfants.length}`;
  }));
}

// ---------- Livret de l'enfant ----------
function renderLivret(id, t) {
  const c = prClasse(id); if (!c) { location.hash = "#/"; return; }
  prStyles(); document.body.classList.remove("print-mode");
  const d = c.data, enfants = prEnfants(d), ap = (d.presco && d.presco.appr && d.presco.appr[t]) || {};
  setView(`<a href="#/classe/${id}/presco-eval/${t}" class="btn btn-text back">${ic("back")} Évaluation</a>
    <div class="page-head"><div><h1>Livrets du ${t}${t === 1 ? "er" : "e"} trimestre</h1><p class="muted">Écrivez si vous voulez une appréciation pour chaque enfant, puis imprimez : une page par enfant.</p></div></div>
    ${enfants.length ? `<section class="card"><ul class="pr-liste">${enfants.map((e) => `<li style="display:block"><b>${esc(e.nom)}</b>
      <textarea class="input" data-appr="${esc(e.id)}" rows="2" maxlength="${PR_LIM.appr}" placeholder="Ex. Enfant attentif, participe bien en langage." style="margin-top:6px">${esc(ap[e.id] || "")}</textarea></li>`).join("")}</ul></section>
    <a class="btn btn-accent btn-block" href="#/classe/${id}/livret/${t}/fiche" id="livretFiche">${ic("print")} Imprimer les livrets</a>`
      : `<div class="alert alert-info">Ajoutez d’abord les enfants dans <a href="#/classe/${id}">Ma classe</a>.</div>`}`);
  view.querySelectorAll("[data-appr]").forEach((el) => el.oninput = () => update(id, (dd) => { const x = prAppr(dd, t); if (el.value.trim()) x[el.dataset.appr] = el.value.slice(0, PR_LIM.appr); else delete x[el.dataset.appr]; }));
}

function ficheLivret(d, t) {
  const ev = (d.presco && d.presco.eval && d.presco.eval[t]) || {}, ap = (d.presco && d.presco.appr && d.presco.appr[t]) || {};
  return prEnfants(d).map((e) => `<div class="fiche-page">${prEntete(d)}<div class="pr-titre">LIVRET DE L’ENFANT · ${t}${t === 1 ? "ER" : "E"} TRIMESTRE</div>
    <table class="pr-info"><tbody><tr><th>Nom et prénoms</th><td><b>${esc(e.nom)}</b></td></tr><tr><th>Sexe</th><td>${e.sexe === "F" ? "Fille" : e.sexe === "G" ? "Garçon" : ""}</td></tr></tbody></table>
    <table class="pr-tab"><thead><tr><th>Domaines</th>${PR_NIVEAUX.map(([, n]) => `<th>${n}</th>`).join("")}</tr></thead>
      <tbody>${PR_DOMAINES.map(([k, n]) => `<tr><td>${esc(n)}</td>${PR_NIVEAUX.map(([v]) => `<td class="c">${ev[e.id] && ev[e.id][k] === v ? "✓" : ""}</td>`).join("")}</tr>`).join("")}</tbody></table>
    <p class="pr-legende">Acquis : l’enfant sait faire seul. En cours : il y arrive avec de l’aide. Non acquis : pas encore.</p>
    <div><b>Appréciation de l’enseignant(e)</b><div class="pr-appr">${esc(ap[e.id] || "")}</div></div>
    <div class="pr-sign"><span>L’enseignant(e)</span><span>Le Directeur</span><span>Les parents</span></div></div>`).join("");
}

function renderLivretFiche(id, t) {
  const c = prClasse(id); if (!c) { location.hash = "#/"; return; }
  if (!prEnfants(c.data).length) { location.hash = `#/classe/${id}/livret/${t}`; return; }
  prPageFiche(`#/classe/${id}/livret/${t}`, "Livrets", "A4 vertical, une page par enfant.", ficheLivret(c.data, t), "livret", `${id}:livret:${t}`);
}

function routePresco(hash) {
  let m = hash.match(/^#\/classe\/([A-Za-z0-9]+)\/prepas$/);
  if (m) { renderPrepas(m[1]); return true; }
  m = hash.match(/^#\/classe\/([A-Za-z0-9]+)\/prepa\/([A-Za-z0-9]+)(\/fiche)?$/);
  if (m) { (m[3] ? renderPrepaFiche : renderPrepa)(m[1], m[2]); return true; }
  m = hash.match(/^#\/classe\/([A-Za-z0-9]+)\/presco-eval\/([1-3])$/);
  if (m) { renderPrEval(m[1], Number(m[2])); return true; }
  m = hash.match(/^#\/classe\/([A-Za-z0-9]+)\/livret\/([1-3])(\/fiche)?$/);
  if (m) { (m[3] ? renderLivretFiche : renderLivret)(m[1], Number(m[2])); return true; }
  return false;
}
