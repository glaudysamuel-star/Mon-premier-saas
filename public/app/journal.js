// Fichéo — module Journal de classe (cahier journal), une double page par semaine + page de garde.
// Modèle reçu le 22/12/2026 : journal du CP1 de l'IEPP 2 de Tiassalé (« PREAPPRENTISSAGE »), une page par côté :
// à gauche le français oral (discriminations, expression orale, graphisme), à droite l'écrit, les mathématiques,
// l'EDHC / AEC et l'EPS. Quatre jours de classe : lundi, mardi, jeudi, vendredi (pas de mercredi).
// Chaque case porte une ou plusieurs rubriques imprimées ; le maître écrit le titre de la leçon dessous.
// Utilise app.js ($, ic, esc, update, state…) et plans.js (ajouterJours, dateFr, dateCourte, lundiProchain).
"use strict";

const JC_JOURS = [["LUNDI", 0], ["MARDI", 1], ["JEUDI", 3], ["VENDREDI", 4]];
const DA = "Discrimination Auditive", DV = "Discrimination Visuelle", EV = "Enrichissement du Vocabulaire";
const JC_MODELES = {
  "cp1-preapp": {
    nom: "CP1 – Préapprentissage",
    titre: "PREAPPRENTISSAGE",
    niveaux: ["CP1"],
    gauche: {
      matiere: "FRANÇAIS",
      groupes: [["Discrimination Auditive et Visuelle", 2], ["Expression Orale", 2], ["Graphisme", 1]],
      jours: [
        [[DA], [DV], ["Expression Orale 1"], ["Expression Orale 2"], ["Expression Orale 3"]],
        [[DA], [DV], ["Graphisme"], ["Expression Orale 4"], ["Expression Orale 5"]],
        [[DA], [DV], ["Graphisme"], ["Expression Orale 6"], ["Expression Orale 7"]],
        [[DA], [DV], ["Expression Orale 8"], ["Expression Orale 9"], ["Expression Orale 10"]],
      ],
    },
    droite: {
      groupes: [["Expression Ecrite - Prélecture - Ecriture", 2], ["MATHEMATIQUES", 1], ["EDHC/AEC|Comptine-Chant", 1], ["EPS/ACTIVITES|Entrepreneuriales|Salut aux Couleurs", 1]],
      jours: [
        [["Prélecture"], [EV], ["Mathématiques"], ["Comptine"], ["Graphisme"]],
        [["Prélecture"], [EV], ["Mathématiques"], ["Chant"], ["EPS"]],
        [["Prélecture"], [EV], ["Mathématiques"], ["Chant", "Comptine"], ["EDHC"]],
        [["Prélecture"], [EV], ["Mathématiques"], ["AEC"], ["Graphisme", "drapeau"]],
      ],
    },
  },
};
const JC_NIVEAUX = [...new Set(Object.values(JC_MODELES).flatMap((m) => m.niveaux))];
const modeleJournal = (d) => Object.keys(JC_MODELES).find((k) => JC_MODELES[k].niveaux.includes(niveauClasse(d))) || null;
const journalDe = (d) => (d.journal = d.journal || { directeur: "", semaines: [] });
const semainesJc = (d) => journalDe(d).semaines.slice().sort((a, b) => (b.du || "").localeCompare(a.du || "") || b.creeLe - a.creeLe);
// Cases d'un côté : [côté, jour, colonne, rubrique] → clé « g0-2-0 »
const cleJc = (cote, j, c, r) => `${cote}${j}-${c}-${r}`;
function rubriquesJc(m) {
  const l = [];
  for (const cote of ["g", "d"]) m[cote === "g" ? "gauche" : "droite"].jours.forEach((jour, j) => jour.forEach((cas, c) => cas.forEach((lab, r) => { if (lab !== "drapeau") l.push({ cote, j, c, r, lab, k: cleJc(cote, j, c, r) }); })));
  return l;
}

function nouvelleSemaineJc(id) {
  const d = state.store.classes[id].data, prec = semainesJc(d)[0];
  const du = prec?.du ? ajouterJours(prec.du, 7) : lundiProchain();
  const numero = prec && /^\d+$/.test(prec.numero || "") ? String(+prec.numero + 1) : "";
  const s = { id: uid(), creeLe: Date.now(), modele: modeleJournal(d), numero, du, cases: {} };
  update(id, (d) => journalDe(d).semaines.push(s));
  location.hash = `#/classe/${id}/journal/${s.id}`;
}

// ---------- Écran : liste des semaines ----------
function renderJournal(id) {
  const c = state.store.classes[id];
  if (!c || c.deleted) { location.hash = "#/"; return; }
  const d = c.data, mod = modeleJournal(d);
  if (!mod) { location.hash = `#/classe/${id}`; return; }
  const J = journalDe(d), liste = semainesJc(d), tot = rubriquesJc(JC_MODELES[mod]).length;
  setView(`<a href="#/classe/${id}" class="btn btn-text back">${ic("back")} ${esc(d.classe || "Ma classe")}</a>
    <div class="page-head"><div><h1>Journal de classe</h1><p class="muted">Une double page par semaine, sur le modèle ${esc(JC_MODELES[mod].nom)}.</p></div></div>
    <section class="card">
      <div class="card-head"><span class="badge">${ic("school")}</span><h2>Page de garde</h2></div>
      <p class="muted small" style="margin-bottom:10px">École, cours, maître, inspection et direction régionale viennent de <a href="#/classe/${id}">Ma classe</a>.</p>
      <label class="field"><span>École dirigée par</span><input class="input" id="jcDir" placeholder="Nom du directeur ou de la directrice" value="${esc(J.directeur)}" maxlength="80"></label>
      <a class="btn btn-ghost" href="#/classe/${id}/journal-garde">${ic("print")} Page de garde à imprimer</a>
    </section>
    ${liste.map((s) => {
      const n = Object.values(s.cases || {}).filter((v) => (v || "").trim()).length;
      return `<a class="card class-card" href="#/classe/${id}/journal/${s.id}">
        <span class="badge mango">${ic("cal")}</span>
        <span class="grow"><h2>Semaine ${esc(s.numero || "?")}</h2><span class="muted">${s.du ? `du ${dateCourte(s.du)} au ${dateCourte(ajouterJours(s.du, 4))}` : "Dates à préciser"} · <span class="num">${n}</span>/${tot} cases</span></span>
        ${ic("chev", "ic chev")}</a>`;
    }).join("") || `<div class="card empty"><span class="badge mango" style="margin:0 auto 12px">${ic("cal")}</span><h2>Aucune semaine pour l’instant</h2><p style="margin-top:6px">Ajoutez votre semaine : Fichéo met les dates, vous écrivez le titre de chaque leçon.</p></div>`}
    <button id="newJc" class="btn btn-accent">${ic("plus")} Nouvelle semaine</button>`);
  $("#jcDir").oninput = (e) => update(id, (d) => { journalDe(d).directeur = e.target.value.trim(); });
  $("#newJc").onclick = () => nouvelleSemaineJc(id);
}

// ---------- Écran : saisie d'une semaine ----------
function renderJournalSemaine(id, sid) {
  const c = state.store.classes[id];
  const s = c && !c.deleted && journalDe(c.data).semaines.find((x) => x.id === sid);
  if (!s) { location.hash = c ? `#/classe/${id}/journal` : "#/"; return; }
  const m = JC_MODELES[s.modele] || JC_MODELES[modeleJournal(c.data)] || Object.values(JC_MODELES)[0];
  const ouvert = renderJournalSemaine.ouvert?.[sid] ?? 0;
  const champs = (j) => ["g", "d"].map((cote) => m[cote === "g" ? "gauche" : "droite"].jours[j].map((cas, ci) => cas.map((lab, r) => lab === "drapeau" ? "" :
    `<label class="field"><span>${esc(lab)}</span><textarea class="input short" rows="2" maxlength="300" data-k="${cleJc(cote, j, ci, r)}" placeholder="Titre de la leçon">${esc(s.cases[cleJc(cote, j, ci, r)])}</textarea></label>`).join("")).join("")).join("");
  const rempli = (j) => Object.entries(s.cases || {}).some(([k, v]) => new RegExp(`^[gd]${j}-`).test(k) && (v || "").trim());
  setView(`<div id="jcv"><a href="#/classe/${id}/journal" class="btn btn-text back">${ic("back")} Journal de classe</a>
    <div class="page-head"><div><h1 id="jtitle">Semaine ${esc(s.numero || "?")}</h1><p class="muted">${esc(m.nom)}</p></div></div>
    <section class="card"><div class="grid2">
      <label class="field"><span>Semaine n°</span><input class="input num" data-h="numero" inputmode="numeric" maxlength="3" value="${esc(s.numero)}"></label>
      <label class="field"><span>Du (lundi)</span><input class="input" type="date" data-h="du" value="${esc(s.du)}"></label>
    </div><p class="muted small">Pour chaque jour, écrivez le titre de la leçon sous chaque rubrique. Une case vide s’imprime avec des lignes, à remplir à la main.</p></section>
    ${JC_JOURS.map(([nom, dec], j) => `<details class="card day" data-j="${j}" ${ouvert === j ? "open" : ""}>
      <summary><span class="dot ${rempli(j) ? "on" : ""}" aria-hidden="true"></span><span class="grow"><h2>${nom.charAt(0) + nom.slice(1).toLowerCase()}</h2><span class="muted small jc-date" data-dec="${dec}">${s.du ? dateFr(ajouterJours(s.du, dec)) : ""}</span></span>${ic("chev", "ic chev day-chev")}</summary>
      <div class="seance">${champs(j)}</div></details>`).join("")}
    <div class="pass-nav"><a class="btn btn-accent" href="#/classe/${id}/journal/${sid}/fiche">${ic("print")} Semaine à imprimer</a></div>
    <button id="delJc" class="btn btn-text danger">${ic("trash")} Supprimer cette semaine</button></div>`);
  const save = (fn) => update(id, (d) => fn(journalDe(d).semaines.find((x) => x.id === sid)));
  const jcv = $("#jcv");
  jcv.addEventListener("input", (e) => {
    const el = e.target;
    if (el.dataset.h) {
      save((x) => { x[el.dataset.h] = el.value.trim(); });
      if (el.dataset.h === "numero") $("#jtitle").textContent = `Semaine ${el.value.trim() || "?"}`;
      if (el.dataset.h === "du") jcv.querySelectorAll(".jc-date").forEach((sp) => { sp.textContent = el.value ? dateFr(ajouterJours(el.value, +sp.dataset.dec)) : ""; });
      return;
    }
    if (!el.dataset.k) return;
    save((x) => { x.cases[el.dataset.k] = el.value; });
    const det = el.closest("details"); $(".dot", det).classList.toggle("on", [...det.querySelectorAll("textarea")].some((t) => t.value.trim()));
  });
  jcv.addEventListener("toggle", (e) => {
    const det = e.target; if (!det.matches?.("details.day") || !det.open) return;
    renderJournalSemaine.ouvert = { ...(renderJournalSemaine.ouvert || {}), [sid]: +det.dataset.j };
    jcv.querySelectorAll("details.day").forEach((o) => { if (o !== det) o.open = false; });
  }, true);
  $("#delJc").onclick = () => {
    if (!confirm(`Supprimer la semaine ${s.numero || ""} du journal ? Cette action est définitive.`)) return;
    update(id, (d) => { journalDe(d).semaines = journalDe(d).semaines.filter((x) => x.id !== sid); });
    toast("Semaine supprimée."); location.hash = `#/classe/${id}/journal`;
  };
}

// ---------- Impression ----------
const jcLignes = (n) => `<div class="jc-l">${"<i></i>".repeat(n)}</div>`;
const jcTexte = (t) => (t || "").trim() ? `<div class="jc-t">${esc(t.trim()).replace(/\n/g, "<br>")}</div>` : "";
const jcDrapeau = `<div class="jc-drap"><i style="background:#F77F00"></i><i style="background:#fff"></i><i style="background:#009E60"></i></div>`;
function pageJc(d, m, s, cote) {
  const p = m[cote === "g" ? "gauche" : "droite"], ncol = p.jours[0].length;
  const entete = cote === "g"
    ? `<div class="jc-haut"><b class="jc-rouge">${esc(m.titre)}</b> SEMAINE <u>${esc(s.numero || "\u00a0\u00a0\u00a0\u00a0")}</u> DU LUNDI <u>${s.du ? dateFr(s.du) : "\u00a0".repeat(16)}</u></div>`
    : `<div class="jc-haut">AU VENDREDI <u>${s.du ? dateFr(ajouterJours(s.du, 4)) : "\u00a0".repeat(16)}</u></div>`;
  const tete = `<tr>${cote === "g" ? `<th class="jc-jours" rowspan="2">JOURS</th>` : ""}${p.matiere ? `<th colspan="${ncol}" class="jc-mat">${esc(p.matiere)}</th></tr><tr>` : ""}${p.groupes.map(([t, n]) => `<th colspan="${n}">${t.split("|").map((x, i) => i ? `<small>${esc(x)}</small>` : esc(x)).join("<br>")}</th>`).join("")}</tr>`;
  const corps = p.jours.map((jour, j) => `<tr>${cote === "g" ? `<td class="jc-jour"><b>${JC_JOURS[j][0]}</b><span>${s.du ? dateFr(ajouterJours(s.du, JC_JOURS[j][1])) : "……/……/……"}</span><em>Visa du<br>Directeur</em></td>` : ""}${jour.map((cas, ci) => {
    const lignes = cas.length > 1 ? 4 : 9;
    return `<td>${cas.map((lab, r) => lab === "drapeau" ? jcDrapeau : `<div class="jc-rub">${esc(lab)}</div>${jcTexte(s.cases[cleJc(cote, j, ci, r)]) || jcLignes(lignes)}`).join("")}</td>`;
  }).join("")}</tr>`).join("");
  return `<div class="jc-page">${entete}<table class="jc">${cote === "g" ? `<col style="width:13%">` : ""}${p.jours[0].map(() => `<col>`).join("")}<thead>${tete}</thead><tbody>${corps}</tbody></table><div class="jc-pied">${d.iepp ? "IEPP DE " + esc(d.iepp.toUpperCase()) : ""}</div></div>`;
}

function ecranImpressionJc(id, retour, retourLib, titre, sousTitre, contenu, type, ficheId) {
  document.body.classList.add("print-mode");
  setView(`<div class="no-print">
      <a href="${retour}" class="btn btn-text back">${ic("back")} ${esc(retourLib)}</a>
      <div class="page-head"><div><h1>${titre}</h1><p class="muted">${sousTitre}</p></div></div>
      <div class="row-actions" style="margin-bottom:16px"><button class="btn btn-accent" id="print">${ic("print")} Imprimer ou enregistrer en PDF</button></div>
      <p class="muted small" style="margin-bottom:16px">Sur téléphone : touchez « Imprimer », puis choisissez <b>« Enregistrer au format PDF »</b>. Format A4, orientation portrait.</p>
    </div>
    <div class="fiche-wrap"><div class="fiche jc-fiche" id="fiche">${contenu}</div></div>`);
  porteImpression(type, ficheId);
  const fit = () => { const w = $(".fiche-wrap"), f = $("#fiche"); if (!w || !f) return; const sc = Math.min(1, w.clientWidth / f.offsetWidth); f.style.transform = `scale(${sc})`; w.style.height = f.offsetHeight * sc + "px"; };
  fit(); window.onresize = fit;
}

function renderJournalFiche(id, sid) {
  const c = state.store.classes[id];
  const s = c && !c.deleted && journalDe(c.data).semaines.find((x) => x.id === sid);
  if (!s) { location.hash = "#/"; return; }
  const m = JC_MODELES[s.modele] || Object.values(JC_MODELES)[0];
  ecranImpressionJc(id, `#/classe/${id}/journal/${sid}`, `Semaine ${s.numero || "?"}`, "Semaine à imprimer", "Journal de classe : deux pages A4, la page de gauche puis la page de droite.",
    pageJc(c.data, m, s, "g") + pageJc(c.data, m, s, "d"), "journal", `${id}:journal:${sid}`);
}

function renderJournalGarde(id) {
  const c = state.store.classes[id];
  if (!c || c.deleted) { location.hash = "#/"; return; }
  const d = c.data, J = journalDe(d), v = (x) => esc((x || "").toUpperCase()) || "\u00a0";
  const page = `<div class="jc-page jc-garde">
    <p class="jc-g1">REPUBLIQUE DE CÔTE D’IVOIRE<br><small>Union-Discipline-Travail</small></p>
    <p class="jc-g2">MINISTERE DE L’EDUCATION NATIONALE,<br>DE L’ALPHABETISATION<br>ET DE L’ENSEIGNEMENT TECHNIQUE</p>
    <p class="jc-g2">DIRECTION REGIONALE DE <b>${v(d.drena)}</b></p>
    <p class="jc-g2">INSPECTION DE L’ENSEIGNEMENT PRESCOLAIRE ET PRIMAIRE<br>DE <b>${v(d.iepp)}</b></p>
    <h1 class="jc-gt">JOURNAL<br>DE CLASSE</h1>
    <p class="jc-gan">ANNEE SCOLAIRE : <b>${esc(d.annee || "")}</b></p>
    <dl class="jc-gl"><dt>EPP :</dt><dd>${v(d.ecole)}</dd><dt>DIRIGEE PAR M :</dt><dd>${v(J.directeur)}</dd><dt>COURS :</dt><dd>${v(d.classe)}</dd><dt>TENU PAR M / M<sup>me</sup> / M<sup>lle</sup> :</dt><dd>${v(d.enseignant)}</dd></dl>
  </div>`;
  ecranImpressionJc(id, `#/classe/${id}/journal`, "Journal de classe", "Page de garde à imprimer", "Journal de classe : page de garde, A4.", page, "journal", `${id}:journal:garde`);
}

function routeJournal(hash) {
  let m = hash.match(/^#\/classe\/([A-Za-z0-9]+)\/journal$/);
  if (m) { renderJournal(m[1]); return true; }
  m = hash.match(/^#\/classe\/([A-Za-z0-9]+)\/journal-garde$/);
  if (m) { renderJournalGarde(m[1]); return true; }
  m = hash.match(/^#\/classe\/([A-Za-z0-9]+)\/journal\/([A-Za-z0-9]+)\/fiche$/);
  if (m) { renderJournalFiche(m[1], m[2]); return true; }
  m = hash.match(/^#\/classe\/([A-Za-z0-9]+)\/journal\/([A-Za-z0-9]+)$/);
  if (m) { renderJournalSemaine(m[1], m[2]); return true; }
  return false;
}
