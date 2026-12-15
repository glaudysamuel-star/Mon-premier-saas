// Fichéo — module Plan de session hebdomadaire : saisie, copie de la semaine précédente, fiche A4.
// Utilise les fonctions communes définies dans app.js ($, ic, esc, update, state…).
"use strict";

const PLAN = {
  jours: [
    { k: "lundi", label: "Lundi" },
    { k: "mardi", label: "Mardi" },
    { k: "mercredi", label: "Mercredi" },
    { k: "jeudi", label: "Jeudi" },
    { k: "vendredi", label: "Vendredi" },
  ],
  champs: [
    { k: "obj", label: "Objectifs" },
    { k: "act", label: "Activités" },
    { k: "strat", label: "Stratégie pédagogique" },
    { k: "mat", label: "Matériel" },
    { k: "duree", label: "Durée", court: true },
    { k: "com", label: "Commentaires / observations" },
  ],
  seances: 2,
  niveaux: ["CP1", "CP2", "CE1", "CE2"],
};
// Retrouve le niveau (CP1 à CE2) dans un texte comme « CE2 B »
const niveauPlan = (t) => (String(t || "").toUpperCase().replace(/\s+/g, "").match(/CP1|CP2|CE1|CE2/) || [""])[0];

const seanceVide = () => ({ obj: "", act: "", strat: "", mat: "", duree: "", com: "" });
const joursVides = () => Object.fromEntries(PLAN.jours.map((j) => [j.k, Array.from({ length: PLAN.seances }, seanceVide)]));
const plansDe = (d) => (d.plans = d.plans || []);

// Dates : « du » est un lundi au format AAAA-MM-JJ
const ajouterJours = (iso, n) => { const t = new Date(iso + "T12:00:00"); t.setDate(t.getDate() + n); return t.toISOString().slice(0, 10); };
const dateFr = (iso) => (iso ? iso.split("-").reverse().join("/") : "");
const dateCourte = (iso) => (iso ? new Date(iso + "T12:00:00").toLocaleDateString("fr-FR", { day: "numeric", month: "long" }) : "");
function lundiProchain() {
  const t = new Date(); const j = t.getDay(); // 0 = dimanche
  t.setDate(t.getDate() + (j === 1 ? 0 : j === 0 ? 1 : 8 - j));
  return t.toISOString().slice(0, 10);
}

function nouveauPlan(id, copier) {
  const d = state.store.classes[id].data, plans = plansDe(d);
  const prec = plans.slice().sort((a, b) => (b.du || "").localeCompare(a.du || "") || b.creeLe - a.creeLe)[0];
  const du = prec?.du ? ajouterJours(prec.du, 7) : lundiProchain();
  const p = {
    id: uid(), creeLe: Date.now(),
    semaine: prec?.semaine && /^\d+$/.test(prec.semaine) ? String(+prec.semaine + 1) : "",
    du, au: ajouterJours(du, 4),
    niveau: niveauPlan(niveauClasse(d)),
    objMensuel: prec?.objMensuel || "",
    objSemaine: copier && prec ? prec.objSemaine : "",
    jours: copier && prec ? JSON.parse(JSON.stringify(prec.jours)) : joursVides(),
  };
  if (copier && prec) for (const j of PLAN.jours) for (const s of p.jours[j.k]) s.com = ""; // les observations ne se recopient pas
  update(id, (d) => plansDe(d).push(p));
  location.hash = `#/classe/${id}/plan/${p.id}`;
}

// ---------- Écran : liste des plans ----------
function renderPlans(id) {
  const c = state.store.classes[id];
  if (!c || c.deleted) { location.hash = "#/"; return; }
  const d = c.data, plans = plansDe(d).slice().sort((a, b) => (b.du || "").localeCompare(a.du || "") || b.creeLe - a.creeLe);
  const remplis = (p) => PLAN.jours.reduce((n, j) => n + p.jours[j.k].filter((s) => s.obj || s.act).length, 0);
  setView(`<a href="#/classe/${id}" class="btn btn-text back">${ic("back")} ${esc(d.classe || "Ma classe")}</a>
    <div class="page-head"><div><h1>Plans de session</h1><p class="muted">Un plan par semaine, prêt à imprimer.</p></div></div>
    ${plans.map((p) => `<a class="card class-card" href="#/classe/${id}/plan/${p.id}">
        <span class="badge">${ic("cal")}</span>
        <span class="grow"><h2>Semaine ${esc(p.semaine || "?")}</h2><span class="muted">${p.du ? `du ${dateCourte(p.du)} au ${dateCourte(p.au)}` : "Dates à préciser"} · <span class="num">${remplis(p)}</span>/10 séances</span></span>
        ${ic("chev", "ic chev")}</a>`).join("") || `<div class="card empty"><span class="badge mango" style="margin:0 auto 12px">${ic("cal")}</span><h2>Aucun plan pour l’instant</h2><p style="margin-top:6px">Créez le plan de votre semaine. La semaine suivante, vous pourrez repartir de celui-ci.</p></div>`}
    <div class="row-actions">
      <button id="newPlan" class="btn btn-accent">${ic("plus")} Nouveau plan</button>
      ${plans.length ? `<button id="copyPlan" class="btn btn-ghost">${ic("copy")} Repartir de la semaine précédente</button>` : ""}
    </div>`);
  $("#newPlan").onclick = () => nouveauPlan(id, false);
  if ($("#copyPlan")) $("#copyPlan").onclick = () => nouveauPlan(id, true);
}

// ---------- Écran : saisie d'un plan ----------
function renderPlan(id, pid) {
  const c = state.store.classes[id];
  const p = c && !c.deleted && plansDe(c.data).find((x) => x.id === pid);
  if (!p) { location.hash = c ? `#/classe/${id}/plans` : "#/"; return; }
  const ouvert = renderPlan.ouvert?.[pid] ?? "lundi";

  const jour = (j) => {
    const ss = p.jours[j.k];
    const nb = ss.filter((s) => s.obj || s.act).length;
    return `<details class="card day" data-j="${j.k}" ${ouvert === j.k ? "open" : ""}>
      <summary><span class="badge ${nb === PLAN.seances ? "" : "mango"}">${j.label.slice(0, 2)}</span><span class="grow"><h2>${j.label}</h2><span class="muted small">${p.du ? dateCourte(ajouterJours(p.du, PLAN.jours.indexOf(j))) + " · " : ""}<span class="num">${nb}</span>/${PLAN.seances} séances</span></span>${ic("chev", "ic chev day-chev")}</summary>
      ${ss.map((s, si) => `<div class="seance"><h3>Séance ${si + 1}</h3>
        ${PLAN.champs.map((f) => `<label class="field"><span>${f.label}</span>${f.court
          ? `<input class="input" data-j="${j.k}" data-s="${si}" data-f="${f.k}" placeholder="Ex. 30 min" value="${esc(s[f.k])}">`
          : `<textarea class="input short" rows="2" data-j="${j.k}" data-s="${si}" data-f="${f.k}">${esc(s[f.k])}</textarea>`}</label>`).join("")}
      </div>`).join("")}
    </details>`;
  };

  setView(`<a href="#/classe/${id}/plans" class="btn btn-text back">${ic("back")} Plans de session</a>
    <div class="page-head"><h1 id="ptitle">Semaine ${esc(p.semaine || "?")}</h1></div>
    <section class="card">
      <div class="card-head"><span class="badge">${ic("cal")}</span><h2>En-tête</h2></div>
      <div class="grid2">
        <label class="field"><span>Semaine n°</span><input class="input num" data-h="semaine" inputmode="numeric" value="${esc(p.semaine)}"></label>
        <label class="field"><span>Niveau</span><select class="input" data-h="niveau"><option value="">Choisir le niveau…</option>${PLAN.niveaux.map((n) => `<option value="${n}" ${niveauPlan(p.niveau) === n ? "selected" : ""}>${n}</option>`).join("")}</select></label>
        <label class="field"><span>Du (lundi)</span><input class="input" type="date" data-h="du" value="${esc(p.du)}"></label>
        <label class="field"><span>Au</span><input class="input" type="date" data-h="au" value="${esc(p.au)}"></label>
      </div>
      <label class="field"><span>Objectif mensuel</span><textarea class="input short" rows="2" data-h="objMensuel">${esc(p.objMensuel)}</textarea></label>
      <label class="field"><span>Objectif de la semaine</span><textarea class="input short" rows="2" data-h="objSemaine">${esc(p.objSemaine)}</textarea></label>
    </section>
    ${PLAN.jours.map(jour).join("")}
    <div class="pass-nav">
      <a class="btn btn-accent" href="#/classe/${id}/plan/${pid}/fiche">${ic("print")} Fiche à imprimer</a>
    </div>
    <button id="delPlan" class="btn btn-text danger">${ic("trash")} Supprimer ce plan</button>`);

  const save = (fn) => update(id, (d) => fn(plansDe(d).find((x) => x.id === pid)));
  view.querySelectorAll("[data-h]").forEach((el) => el.addEventListener("input", () => {
    const k = el.dataset.h;
    save((x) => {
      x[k] = el.value;
      if (k === "du" && el.value) { x.au = ajouterJours(el.value, 4); $('[data-h="au"]').value = x.au; }
    });
    if (k === "semaine") $("#ptitle").textContent = `Semaine ${el.value || "?"}`;
  }));
  view.querySelectorAll("[data-f]").forEach((el) => el.addEventListener("input", () => {
    save((x) => { x.jours[el.dataset.j][+el.dataset.s][el.dataset.f] = el.value; });
  }));
  view.querySelectorAll("details.day").forEach((det) => det.addEventListener("toggle", () => {
    if (det.open) { renderPlan.ouvert = { ...(renderPlan.ouvert || {}), [pid]: det.dataset.j }; view.querySelectorAll("details.day").forEach((o) => { if (o !== det) o.open = false; }); }
  }));
  $("#delPlan").onclick = () => {
    if (!confirm(`Supprimer le plan de la semaine ${p.semaine || ""} ? Cette action est définitive.`)) return;
    update(id, (d) => { d.plans = plansDe(d).filter((x) => x.id !== pid); });
    toast("Plan supprimé."); location.hash = `#/classe/${id}/plans`;
  };
}

// ---------- Fiche officielle (A4 vertical, une page) ----------
function renderPlanFiche(id, pid) {
  const c = state.store.classes[id];
  const p = c && !c.deleted && plansDe(c.data).find((x) => x.id === pid);
  if (!p) { location.hash = "#/"; return; }
  document.body.classList.add("print-mode");
  const cell = (t) => esc(t).replace(/\n/g, "<br>");
  const lignes = PLAN.jours.map((j) => p.jours[j.k].map((s, si) => `<tr class="ps-row">${si === 0 ? `<td class="pj" rowspan="${PLAN.seances}">${j.label}</td>` : ""}${PLAN.champs.map((f) => `<td>${cell(s[f.k])}</td>`).join("")}</tr>`).join("")).join("");
  setView(`<div class="no-print">
      <a href="#/classe/${id}/plan/${pid}" class="btn btn-text back">${ic("back")} Semaine ${esc(p.semaine || "?")}</a>
      <div class="page-head"><div><h1>Fiche à imprimer</h1><p class="muted">Plan de session hebdomadaire, A4 vertical.</p></div></div>
      <div class="row-actions" style="margin-bottom:16px"><button class="btn btn-accent" id="print">${ic("print")} Imprimer ou enregistrer en PDF</button></div>
      <p class="muted small" style="margin-bottom:16px">Sur téléphone : touchez « Imprimer », puis choisissez <b>« Enregistrer au format PDF »</b>. Format A4, orientation portrait.</p>
    </div>
    <div class="fiche-wrap"><div class="fiche plan-fiche" id="fiche">
      <h1 class="ps-title">PLAN DE SESSION HEBDOMADAIRE</h1>
      <table class="ps">
        <colgroup><col style="width:13%"><col style="width:13%"><col style="width:12%"><col style="width:17%"><col style="width:12%"><col style="width:8%"><col style="width:25%"></colgroup>
        <tr><td colspan="7" class="ps-head">
          <div class="ps-sec">En-tête</div>
          <p><b>Semaine :</b> n° ${esc(p.semaine)} du ${dateFr(p.du)} <span class="ps-au">au ${dateFr(p.au)}</span></p>
          <p><b>Niveau :</b> ${esc(niveauPlan(p.niveau) || p.niveau)}</p>
          <p><b>Objectif mensuel :</b> ${cell(p.objMensuel)}</p>
          <p><b>Objectif de la semaine :</b> ${cell(p.objSemaine)}</p>
        </td></tr>
        <tr><td colspan="7" class="ps-sec">Déroulement</td></tr>
        <tr class="ps-cols"><th>Date</th>${PLAN.champs.map((f) => `<th>${f.label}</th>`).join("")}</tr>
        ${lignes}
      </table>
    </div></div>`);
  porteImpression("plan", `${id}:plan:${pid}`);
  const fit = () => { const w = $(".fiche-wrap"), f = $("#fiche"); if (!w || !f) return; const s = Math.min(1, w.clientWidth / f.offsetWidth); f.style.transform = `scale(${s})`; w.style.height = f.offsetHeight * s + "px"; };
  fit(); window.onresize = fit;
}

function routePlans(hash) {
  let m = hash.match(/^#\/classe\/([A-Za-z0-9]+)\/plans$/);
  if (m) { renderPlans(m[1]); return true; }
  m = hash.match(/^#\/classe\/([A-Za-z0-9]+)\/plan\/([A-Za-z0-9]+)\/fiche$/);
  if (m) { renderPlanFiche(m[1], m[2]); return true; }
  m = hash.match(/^#\/classe\/([A-Za-z0-9]+)\/plan\/([A-Za-z0-9]+)$/);
  if (m) { renderPlan(m[1], m[2]); return true; }
  return false;
}
