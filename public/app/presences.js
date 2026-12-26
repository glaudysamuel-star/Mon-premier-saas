// Fichéo — Présences (registre d’appel). Modèle fourni par le propriétaire (registre de contrôle par demi-journée, source DPFC).
// Modèle : registre d'appel par demi-journée (une page par mois). Absence du matin = trait horizontal « – »,
// de l'après-midi = trait vertical « | », de la journée = croix « + ». Colonnes « Motif des absences » et « Totaux »,
// et en bas : élèves inscrits, présences possibles, absences, pourcentages de présences et d'absences.
// Tout est rangé dans le document de la classe (d.presences), synchronisé et disponible hors ligne :
// d.presences = {
//   semaine: { 1: "j", …, 6: "" }   jours de classe habituels (1 = lundi … 6 = samedi) : "j" journée, "m" matin seul, "" pas de classe
//   semaineV: 2                      réglage revu depuis le 18/12/2026 (mercredi sans classe par défaut) ; sans lui, le mercredi
//                                    d'un ancien réglage est lu « pas de classe » (l'enseignant peut toujours le remettre)
//   mois: { "2026-11": { jours: { "11": "" },          exceptions du mois (jour férié, congé, matin seul)
//                         abs: { idElève: { "5": "m" } },  absences : "m" matin, "a" après-midi, "j" journée
//                         motifs: { idElève: "Maladie" } } }
// }
// Abidjan est à l'heure UTC : les dates sont calculées en UTC.

const PR_SEMAINE_DEFAUT = { 1: "j", 2: "j", 3: "", 4: "j", 5: "j", 6: "" }; // pas de classe le mercredi en Côte d'Ivoire
const PR_JOURS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
const PR_MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
const PR_TYPES = { j: "Journée", m: "Matin seulement", "": "Pas de classe" };
const PR_MOTIF_MAX = 60;

function presencesDe(d) {
  if (!d.presences || typeof d.presences !== "object") d.presences = {};
  const p = d.presences;
  if (!p.semaine || typeof p.semaine !== "object") p.semaine = { ...PR_SEMAINE_DEFAUT };
  if (p.semaineV !== 2) { p.semaine[3] = ""; p.semaineV = 2; }
  if (!p.mois || typeof p.mois !== "object") p.mois = {};
  return p;
}
function prMois(p, ym) {
  const m = p.mois[ym] && typeof p.mois[ym] === "object" ? p.mois[ym] : (p.mois[ym] = {});
  if (!m.jours || typeof m.jours !== "object") m.jours = {};
  if (!m.abs || typeof m.abs !== "object") m.abs = {};
  if (!m.motifs || typeof m.motifs !== "object") m.motifs = {};
  return m;
}
// Lecture seule (n'ajoute rien au document)
const prMoisLu = (d, ym) => (d.presences && d.presences.mois && d.presences.mois[ym]) || { jours: {}, abs: {}, motifs: {} };
function prSemaine(d) {
  const s = d.presences && d.presences.semaine;
  if (!s || typeof s !== "object") return PR_SEMAINE_DEFAUT;
  return d.presences.semaineV === 2 ? s : { ...s, 3: "" };
}

const prYm = (y, m) => `${y}-${String(m + 1).padStart(2, "0")}`;
const prJoursDansMois = (ym) => { const [y, m] = ym.split("-").map(Number); return new Date(Date.UTC(y, m, 0)).getUTCDate(); };
const prJourSemaine = (ym, j) => { const [y, m] = ym.split("-").map(Number); return new Date(Date.UTC(y, m - 1, j)).getUTCDay(); };
const prNomMois = (ym) => { const [y, m] = ym.split("-").map(Number); return `${PR_MOIS[m - 1]} ${y}`; };
const prDate = (ym, j) => `${ym}-${String(j).padStart(2, "0")}`;
function prAujourdhui() { const t = new Date(heureFiable().now); return prDate(prYm(t.getUTCFullYear(), t.getUTCMonth()), t.getUTCDate()); }
function prDecaler(date, k) {
  const [y, m, j] = date.split("-").map(Number), t = new Date(Date.UTC(y, m - 1, j + k));
  return prDate(prYm(t.getUTCFullYear(), t.getUTCMonth()), t.getUTCDate());
}

// Type d'un jour : exception du mois, sinon le jour habituel de la semaine
function prTypeJour(d, ym, j) {
  const ex = prMoisLu(d, ym).jours || {};
  if (Object.prototype.hasOwnProperty.call(ex, String(j)) && ex[j] in PR_TYPES) return ex[j];
  const t = prSemaine(d)[prJourSemaine(ym, j)];
  return t in PR_TYPES ? t : "";
}
const prDemi = (type) => (type === "j" ? 2 : type === "m" ? 1 : 0);
// Demi-journées d'absence d'une marque, selon le type du jour (un jour « matin seul » ne compte qu'une demi-journée)
function prDemiAbs(marque, type) {
  if (!prDemi(type) || !marque) return 0;
  if (type === "m") return marque === "a" ? 0 : 1;
  return marque === "j" ? 2 : 1;
}
const prEleves = (d) => parNom((d.eleves || []).filter((x) => String(x.nom || "").trim()));

// Calculs du mois : présences possibles, absences, pourcentages (classe, filles, garçons) et total par élève
function prCalcul(d, ym) {
  const n = prJoursDansMois(ym), mo = prMoisLu(d, ym), eleves = prEleves(d);
  const types = [...Array(n)].map((_, i) => prTypeJour(d, ym, i + 1));
  const demiMois = types.reduce((s, t) => s + prDemi(t), 0);
  const totaux = {};
  for (const el of eleves) {
    const a = (mo.abs && mo.abs[el.id]) || {};
    totaux[el.id] = types.reduce((s, t, i) => s + prDemiAbs(a[i + 1], t), 0);
  }
  const groupe = (t) => {
    const possibles = t.length * demiMois, absences = t.reduce((s, el) => s + totaux[el.id], 0);
    return { inscrits: t.length, possibles, absences, presences: possibles - absences,
      pctPresences: possibles ? Math.round(((possibles - absences) / possibles) * 1000) / 10 : null,
      pctAbsences: possibles ? Math.round((absences / possibles) * 1000) / 10 : null };
  };
  return { n, types, demiMois, eleves, totaux, T: groupe(eleves), F: groupe(eleves.filter((x) => x.sexe === "F")), G: groupe(eleves.filter((x) => x.sexe === "G")) };
}
const prPct = (x) => (x == null ? "—" : String(x).replace(".", ",") + " %");

// ---------- Écran : faire l'appel ----------
// Absences signalées par les parents pour ce jour (espace Parents) : l'enseignant les reporte d'un geste dans l'appel
const PR_MOMENTS = { j: "toute la journée", m: "le matin", a: "l’après-midi" };
async function prSignalements(id, date, type) {
  if (!navigator.onLine) return;
  let r; try { r = await api(`/api/parents/classe/${id}/absences?date=${date}`); } catch { return; }
  const zone = $("#prParents"), c = state.store.classes[id];
  if (!zone || !c || !r.absences || !r.absences.length) return;
  const el = (k) => prEleves(c.data).find((x) => x.id === k);
  const liste = r.absences.filter((a) => el(a.eleveId));
  if (!liste.length) return;
  const dejaNote = (a) => { const v = ((prMoisLu(c.data, date.slice(0, 7)).abs || {})[a.eleveId] || {})[Number(date.slice(8))] || "";
    return a.moment === "j" ? v === "j" || (type === "m" && v === "m") : v === "j" || v === a.moment; };
  zone.innerHTML = `<div class="alert alert-info" style="margin:0 0 10px"><b>${liste.length === 1 ? "Un parent a signalé une absence" : `${liste.length} parents ont signalé une absence`}</b>
    <ul style="list-style:none;margin:8px 0 0;padding:0">${liste.map((a) => `<li style="display:flex;gap:8px;align-items:center;padding:6px 0">
      <span class="grow"><b>${esc(el(a.eleveId).nom)}</b>, ${PR_MOMENTS[a.moment] || ""} : ${esc(a.motif)}<br><span class="muted small">Signalé par ${esc(a.parent)}${a.lien === "mere" ? " (mère)" : a.lien === "pere" ? " (père)" : a.lien === "tuteur" ? " (tuteur)" : ""}</span></span>
      ${dejaNote(a) ? `<span class="small">✓ Noté</span>` : `<button class="btn btn-primary btn-sm" data-sig="${esc(a.id)}">Marquer absent</button>`}</li>`).join("")}</ul></div>`;
  zone.querySelectorAll("[data-sig]").forEach((b) => (b.onclick = () => {
    const a = liste.find((x) => x.id === b.dataset.sig); if (!a) return;
    const ym = date.slice(0, 7), j = Number(date.slice(8));
    update(id, (dd) => {
      const m = prMois(presencesDe(dd), ym), ab = m.abs[a.eleveId] || (m.abs[a.eleveId] = {});
      ab[j] = type === "m" ? "m" : a.moment === "j" ? "j" : (ab[j] && ab[j] !== a.moment) ? "j" : a.moment;
      if (!m.motifs[a.eleveId]) m.motifs[a.eleveId] = String(a.motif).slice(0, PR_MOTIF_MAX);
    });
    api(`/api/parents/classe/${id}/absences`, { method: "POST", body: JSON.stringify({ id: a.id }) }).catch(() => {});
    renderPresences(id, date);
  }));
}

function renderPresences(id, date) {
  const c = state.store.classes[id];
  if (!c || c.deleted) { location.hash = "#/"; return; }
  const d = c.data, eleves = prEleves(d);
  const head = `<a href="#/classe/${id}" class="btn btn-text back">${ic("back")} Ma classe</a>
    <div class="page-head"><div><h1>Présences</h1><p class="muted">Le registre d’appel de la classe, par demi-journée.</p></div></div>`;
  if (!eleves.length) {
    setView(head + `<div class="alert alert-info">Ajoutez d’abord vos élèves dans <a href="#/classe/${id}">Ma classe</a> : vous ferez ensuite l’appel ici.</div>`);
    return;
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || "") || Number(date.slice(8)) > prJoursDansMois(date.slice(0, 7))) date = prAujourdhui();
  const ym = date.slice(0, 7), j = Number(date.slice(8)), type = prTypeJour(d, ym, j), ws = prJourSemaine(ym, j);
  const mo = prMoisLu(d, ym), r = prCalcul(d, ym);
  const absJour = (el) => ((mo.abs && mo.abs[el.id]) || {})[j] || "";
  const nAbs = (moment) => eleves.filter((el) => { const a = absJour(el); return a === "j" || a === moment; }).length;
  const titreJour = `${PR_JOURS[ws][0].toUpperCase() + PR_JOURS[ws].slice(1)} ${j} ${PR_MOIS[Number(ym.slice(5)) - 1]}`;
  const estAujourdhui = date === prAujourdhui();
  const bouton = (el, moment, libelle) => {
    const a = absJour(el), absent = a === "j" || a === moment;
    return `<button type="button" class="pr-b${absent ? " abs" : ""}" data-el="${esc(el.id)}" data-m="${moment}" aria-pressed="${absent}" aria-label="${esc(el.nom)} : ${libelle}, ${absent ? "absent" : "présent"}">${libelle}<span>${absent ? "Absent" : "Présent"}</span></button>`;
  };
  const ligne = (el, k) => `<li class="pr-l${absJour(el) ? " pr-abs" : ""}"><span class="pr-n num">${k + 1}</span><span class="pr-nom">${esc(el.nom)}</span>
    <span class="pr-bs">${bouton(el, "m", "Matin")}${type === "j" ? bouton(el, "a", "Après-midi") : ""}</span></li>`;
  const avecAbs = r.eleves.filter((el) => r.totaux[el.id] > 0);
  const sem = prSemaine(d);

  setView(`${head}
    <section class="card">
      <div class="pr-nav">
        <a class="btn btn-ghost btn-sm" href="#/classe/${id}/presences/${prDecaler(date, -1)}" aria-label="Jour précédent">‹</a>
        <div class="pr-jour"><b>${titreJour}</b><span class="muted small">${estAujourdhui ? "Aujourd’hui" : `<a href="#/classe/${id}/presences">Revenir à aujourd’hui</a>`}</span></div>
        <a class="btn btn-ghost btn-sm" href="#/classe/${id}/presences/${prDecaler(date, 1)}" aria-label="Jour suivant">›</a>
      </div>
      <label class="field pr-type"><span>Ce jour</span>
        <select class="input" id="prType">${Object.entries(PR_TYPES).map(([k, v]) => `<option value="${k}"${k === type ? " selected" : ""}>${v}</option>`).join("")}</select></label>
      ${!prDemi(type) ? `<div class="alert alert-info" style="margin:0">Pas de classe ce jour. Changez ci-dessus s’il y a eu classe (rattrapage).</div>`
        : `<p class="muted small" style="margin:0 0 8px">Tous les élèves sont présents au départ. Touchez <b>Matin</b> ou <b>Après-midi</b> pour marquer un absent.</p>
          <div id="prParents"></div>
          <div class="pr-resume"><span>Absents le matin : <b class="num">${nAbs("m")}</b></span>${type === "j" ? `<span>l’après-midi : <b class="num">${nAbs("a")}</b></span>` : ""}</div>
          <ol class="pr-liste">${eleves.map(ligne).join("")}</ol>`}
    </section>

    <section class="card">
      <div class="card-head"><span class="badge orange">${ic("chart")}</span><h2>Mois de ${prNomMois(ym)}</h2></div>
      <div class="stats"><div class="stat"><b class="num">${r.T.inscrits}</b><span>élèves inscrits</span></div><div class="stat"><b class="num">${r.T.possibles}</b><span>présences possibles</span></div><div class="stat"><b class="num">${r.T.absences}</b><span>absences</span></div></div>
      <div class="kv"><span class="muted">Présences de la classe</span><b class="num">${prPct(r.T.pctPresences)}</b></div>
      <div class="kv"><span class="muted">Présences des filles</span><b class="num">${prPct(r.F.pctPresences)}</b></div>
      <div class="kv"><span class="muted">Présences des garçons</span><b class="num">${prPct(r.G.pctPresences)}</b></div>
      <p class="muted small" style="margin:8px 0 12px">Comptées par demi-journée : ${r.demiMois} demi-journée${r.demiMois > 1 ? "s" : ""} de classe ce mois.</p>
      <a class="btn btn-accent btn-block" href="#/classe/${id}/presences/fiche/${ym}">${ic("print")} Fiche du mois à imprimer</a>
    </section>

    ${avecAbs.length ? `<section class="card"><b class="card-t">Motif des absences</b>
      <p class="muted small" style="margin:4px 0 10px">Il s’imprime sur la fiche du mois, à côté de l’élève.</p>
      ${avecAbs.map((el) => `<label class="field pr-motif"><span>${esc(el.nom)} <span class="muted small">· ${r.totaux[el.id]} demi-journée${r.totaux[el.id] > 1 ? "s" : ""}</span></span>
        <input class="input" data-motif="${esc(el.id)}" maxlength="${PR_MOTIF_MAX}" placeholder="Ex. Maladie" value="${esc((mo.motifs || {})[el.id] || "")}"></label>`).join("")}</section>` : ""}

    <details class="card pr-semaine"><summary><b class="card-t">Jours de classe habituels</b></summary>
      <p class="muted small" style="margin:6px 0 10px">Pour un jour férié ou un congé, changez seulement ce jour-là avec « Ce jour », en haut.</p>
      ${[1, 2, 3, 4, 5, 6].map((w) => `<label class="field pr-sem"><span>${PR_JOURS[w][0].toUpperCase() + PR_JOURS[w].slice(1)}</span>
        <select class="input" data-w="${w}">${Object.entries(PR_TYPES).map(([k, v]) => `<option value="${k}"${(sem[w] || "") === k ? " selected" : ""}>${v}</option>`).join("")}</select></label>`).join("")}
    </details>`);

  if (prDemi(type)) prSignalements(id, date, type);
  $("#prType").onchange = (ev) => {
    const v = ev.target.value;
    update(id, (dd) => { const m = prMois(presencesDe(dd), ym); const habituel = (dd.presences.semaine[ws] in PR_TYPES) ? dd.presences.semaine[ws] : "";
      if (v === habituel) delete m.jours[j]; else m.jours[j] = v; });
    renderPresences(id, date);
  };
  view.querySelectorAll(".pr-b").forEach((b) => (b.onclick = () => {
    const elId = b.dataset.el, moment = b.dataset.m;
    update(id, (dd) => {
      const m = prMois(presencesDe(dd), ym), a = m.abs[elId] || (m.abs[elId] = {});
      const cur = a[j] || "", mat = cur === "j" || cur === "m", apr = cur === "j" || cur === "a";
      const nm = moment === "m" ? !mat : mat, na = moment === "a" ? !apr : apr;
      const v = nm && na ? "j" : nm ? "m" : na ? "a" : "";
      if (v) a[j] = v; else delete a[j];
      if (!Object.keys(a).length) delete m.abs[elId];
    });
    renderPresences(id, date);
  }));
  view.querySelectorAll("[data-motif]").forEach((inp) => inp.addEventListener("input", () => update(id, (dd) => {
    const m = prMois(presencesDe(dd), ym), v = inp.value.trim().slice(0, PR_MOTIF_MAX);
    if (v) m.motifs[inp.dataset.motif] = v; else delete m.motifs[inp.dataset.motif];
  })));
  view.querySelectorAll("[data-w]").forEach((s) => (s.onchange = () => {
    update(id, (dd) => { presencesDe(dd).semaine[s.dataset.w] = s.value; });
    renderPresences(id, date);
    const det = $(".pr-semaine"); if (det) det.open = true;
  }));
}

// ---------- Fiche du mois (A4 paysage) ----------
const PR_SIGNE = { m: "–", a: "|", j: "+" };
function prSigne(marque, type) {
  if (!prDemi(type) || !marque) return "";
  if (type === "m") return marque === "a" ? "" : PR_SIGNE.j; // jour « matin seul » : absent toute la séance
  return PR_SIGNE[marque] || "";
}
function fichePresences(d, ym) {
  const r = prCalcul(d, ym), mo = prMoisLu(d, ym), jours = [...Array(r.n)].map((_, i) => i + 1);
  const min = 25, lignes = Math.max(min, r.eleves.length);
  const corps = [...Array(lignes)].map((_, k) => {
    const el = r.eleves[k], a = el ? (mo.abs && mo.abs[el.id]) || {} : {};
    return `<tr><td>${el ? k + 1 : ""}</td><td class="nom">${el ? esc(el.nom) : ""}</td>
      ${jours.map((j, i) => `<td class="pr-c${prDemi(r.types[i]) ? "" : " ferme"}">${el ? prSigne(a[j], r.types[i]) : ""}</td>`).join("")}
      <td class="nom pr-mot">${el ? esc((mo.motifs || {})[el.id] || "") : ""}</td><td>${el && r.totaux[el.id] ? r.totaux[el.id] : ""}</td></tr>`;
  }).join("");
  const T = r.T;
  return `${enTeteDivo(d, `REGISTRE D’APPEL · MOIS DE ${prNomMois(ym).toUpperCase()}`)}
    <div class="pr-corps"><div class="pr-gauche">
    <table class="dv pr-t"><colgroup><col class="c-n"><col class="c-nom">${jours.map(() => `<col class="c-j">`).join("")}<col class="c-mot"><col class="c-tot"></colgroup>
      <thead><tr><th>N°</th><th>NOM ET PRENOMS</th>${jours.map((j, i) => `<th class="${prDemi(r.types[i]) ? "" : "ferme"}">${j}</th>`).join("")}<th>MOTIF DES ABSENCES</th><th>TOTAUX</th></tr></thead>
      <tbody>${corps}</tbody></table>
    <p class="pr-legende">Absences du matin : trait horizontal « – » · de l’après-midi : trait vertical « | » · de la journée : croix « + ». Colonnes grisées : pas de classe. Totaux en demi-journées.</p>
    </div><div class="pr-droite">
      ${[["Nombre d’élèves inscrits pour le mois", T.inscrits], ["Nombre de présences possibles dans le mois", T.possibles], ["Nombre d’absences", T.absences],
        ["Pourcentage des présences", prPct(T.pctPresences)], ["Pourcentage des absences", prPct(T.pctAbsences)]]
        .map(([l, v]) => `<div class="pr-case"><p>${l} :</p><b>${v}</b></div>`).join("")}
    </div></div>`;
}

function renderPresencesFiche(id, ym) {
  const c = state.store.classes[id];
  if (!c || c.deleted) { location.hash = "#/"; return; }
  const d = c.data;
  if (!prEleves(d).length) { location.hash = `#/classe/${id}/presences`; return; }
  document.body.classList.add("print-mode");
  document.head.insertAdjacentHTML("beforeend", `<style id="page-paysage">@page { size: A4 landscape; }</style>`);
  const [y, m] = ym.split("-").map(Number), prec = m === 1 ? prYm(y - 1, 11) : prYm(y, m - 2), suiv = m === 12 ? prYm(y + 1, 0) : prYm(y, m);
  setView(`<div class="no-print">
      <a href="#/classe/${id}/presences" class="btn btn-text back">${ic("back")} Présences</a>
      <div class="page-head"><div><h1>Fiche à imprimer</h1><p class="muted">A4 paysage, sur le modèle du registre d’appel, remplie avec vos appels.</p></div></div>
      <div class="pr-nav" style="margin-bottom:12px">
        <a class="btn btn-ghost btn-sm" href="#/classe/${id}/presences/fiche/${prec}" aria-label="Mois précédent">‹</a>
        <div class="pr-jour"><b>${prNomMois(ym)[0].toUpperCase() + prNomMois(ym).slice(1)}</b></div>
        <a class="btn btn-ghost btn-sm" href="#/classe/${id}/presences/fiche/${suiv}" aria-label="Mois suivant">›</a>
      </div>
      <div class="row-actions" style="margin-bottom:16px"><button class="btn btn-accent" id="print">${ic("print")} Imprimer ou enregistrer en PDF</button></div>
    </div>
    <div class="fiche-wrap"><div class="fiche nf-fiche nf-paysage pr-fiche" id="fiche">${fichePresences(d, ym)}</div></div>`);
  porteImpression("presences", `${id}:presences:${ym}`);
  const fit = () => { const w = $(".fiche-wrap"), f = $("#fiche"); if (!w || !f) return; const s = Math.min(1, w.clientWidth / f.offsetWidth); f.style.transform = `scale(${s})`; w.style.height = f.offsetHeight * s + "px"; };
  fit(); window.onresize = fit;
}

function routePresences(hash) {
  let m = hash.match(/^#\/classe\/([A-Za-z0-9]+)\/presences\/fiche\/(\d{4}-(?:0[1-9]|1[0-2]))$/);
  if (m) { renderPresencesFiche(m[1], m[2]); return true; }
  m = hash.match(/^#\/classe\/([A-Za-z0-9]+)\/presences(?:\/(\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])))?$/);
  if (m) { renderPresences(m[1], m[2]); return true; }
  return false;
}
