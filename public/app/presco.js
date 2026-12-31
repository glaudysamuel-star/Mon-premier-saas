// Fichéo — préscolaire (petite, moyenne et grande section) : fiches de préparation, évaluation par domaine et livret de l'enfant.
// Demande du propriétaire (28/12/2026) : « les enseignants du préscolaire réclament tout ».
// Fiche de préparation, évaluation et livret : programme officiel depuis le 30/12/2026 (presco-prog.js, compétences PR_COMP).
// Le programme ne donne ni échelle ni modèle de livret : A / EC / NA et la mise en page du livret restent des choix Fichéo (voir DECISIONS).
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
const PR_MAX = 150, PR_ETAPES_MAX = 10;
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
.pr-hab { border: 1px solid var(--color-border); border-radius: 14px; padding: 12px; margin-bottom: 10px; display: grid; gap: 8px; }
.pr-cols { display: flex; justify-content: space-between; gap: 6mm; margin-bottom: 3mm; }
.pr-cols p { margin: 0 0 1mm; } .pr-cols > div:first-child { flex: 1; } .pr-cols > div:last-child { width: 32%; }
.pr-sous { text-align: center; font-weight: 700; margin: 3mm 0 2mm; }
.pr-habtab { margin-bottom: 3mm; }
.pr-livtab { font-size: 9pt; line-height: 1.15; } .pr-livtab td, .pr-livtab th { padding: 0.4mm 2mm; }
.pr-signs { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4mm; margin-top: 4mm; font-size: 10pt; }
.pr-signs > div { border: 1px solid #000; min-height: 44mm; padding: 1.5mm 2mm; text-align: center; }
.pr-signs small { display: block; font-size: 8pt; margin-top: 0.5mm; }
.pr-livret .pr-titre { margin: 3mm auto 3mm; padding: 1.5mm 6mm; font-size: 13pt; }
.pr-livret .pr-legende { margin: 1mm 0 2mm; font-size: 8.5pt; } .pr-livtab td.c { width: auto; }
.pr-livtab td.pr-disc { background: #F2F2F2; font-weight: 700; vertical-align: middle; }
.pr-enfant { display: flex; justify-content: space-between; border: 1px solid #000; padding: 1.5mm 2mm; margin: 0 0 3mm; }
.pr-livret .pr-appr { min-height: 14mm; margin-top: 1.5mm; }
.pr-situation { margin: 2mm 0 0; text-align: justify; white-space: pre-line; }
</style>`);
}

// En-tête des fiches : DRENA, IEPP, école à gauche ; année, section, enseignant à droite
function prEntete(d) {
  const L = identiteFiche(d), u = state.user || {};
  return `<div class="pr-head"><div><p><u>DRENA</u> : ${esc(L.drena)}</p><p><u>IEPP</u> : ${esc(L.iepp)}</p><p><u>ÉCOLE</u> : ${esc(L.ecole)}</p></div>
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
      <span class="grow"><h2>Fiches de préparation</h2><span class="muted">Choisissez la leçon du programme officiel : Fichéo remplit la fiche, vous l’imprimez.</span></span>
      ${ic("chev", "ic chev")}</a>
    <a class="card class-card" href="#/classe/${id}/presco-eval/1" id="cartePrEval">
      <span class="badge">${ic("check")}</span>
      <span class="grow"><h2>Évaluation et livrets</h2><span class="muted">Pour chaque enfant : acquis, en cours ou non acquis, par compétence du programme. Fichéo remplit le livret à remettre aux parents.</span></span>
      ${ic("chev", "ic chev")}</a>`;
}

// ---------- Fiches de préparation ----------
// Depuis le 30/12/2026 : modèle des « exemples de fiches » des guides d'exécution officiels (Côte d'Ivoire) :
// discipline, thème, leçon, séance, matériel, documentation, durée, tableau des habiletés et des contenus, situation,
// déroulement en 4 colonnes (étapes, activités de l'enseignant, stratégies pédagogiques, activités des élèves).
// Le programme (presco-prog.js, chargé à la demande) propose les leçons de la section et pré-remplit la fiche ; tout reste modifiable.
// Les fiches créées avant (avec « domaine ») gardent leur ancien modèle.
const PR_DISC = [["aec", "AEC"], ["aem", "AEM (Activités d’éveil au milieu)"], ["edhc", "EDHC"], ["eps", "EPS"], ["fr", "Français"], ["math", "Mathématiques"]];
const PR_DISC_COURT = { aec: "AEC", aem: "AEM", edhc: "EDHC", eps: "EPS", fr: "Français", math: "Mathématiques" };
// Durées des exemples de fiches des guides (modifiables) ; vide quand le guide n'en donne pas.
const PR_DUREES = { PS: { aec: "20 min", aem: "20 min", eps: "20 min", fr: "15 min" }, MS: { aec: "20 min", aem: "20 min", edhc: "15 min", eps: "20 min", fr: "20 min" },
  GS: { aec: "20 min", aem: "25 min", edhc: "15 min", eps: "20 min", fr: "25 min", math: "30 min" } };
const PR_ETAPES2 = [
  ["Présentation : rappel des prérequis, découverte de la situation", "Travail collectif"],
  ["Développement : exploitation de la situation", "Travail de groupes"],
  ["Évaluation", "Travail individuel"],
];
const PR_DOC = "Programme éducatif et guide d’exécution";
const PR_HAB_MAX = 10;
Object.assign(PR_LIM, { lecon: 150, seance: 150, situation: 1200, documentation: 200, semaine: 20, strategie: 200, hv: 60, hc: 400 });

let prProgCharge = null;
function prProg() { // charge presco-prog.js une fois (≈ 100 Ko, gardé en cache par le service worker)
  if (typeof PRESCO_PROG !== "undefined") return Promise.resolve(PRESCO_PROG);
  return prProgCharge = prProgCharge || new Promise((ok, ko) => {
    const s = document.createElement("script"); s.src = "/app/presco-prog.js"; s.onload = () => ok(PRESCO_PROG); s.onerror = () => { prProgCharge = null; ko(); };
    document.head.appendChild(s);
  });
}
const prLecons = (d, disc) => (typeof PRESCO_PROG !== "undefined" && PRESCO_PROG[d.niveau] && PRESCO_PROG[d.niveau][disc]) || [];
const prTitreFiche = (f) => f.discipline ? (f.lecon || "Leçon à choisir") : (f.activite || "Activité à préciser");
const prSousFiche = (f) => f.discipline ? [PR_DISC_COURT[f.discipline], f.seance].filter(Boolean).join(" · ") : prNomDom(f.domaine);

function renderPrepas(id) {
  const c = prClasse(id); if (!c) { location.hash = "#/"; return; }
  document.body.classList.remove("print-mode");
  const d = c.data, l = prepasDe(d).slice().sort((a, b) => (b.date || "").localeCompare(a.date || "") || b.creeLe - a.creeLe);
  setView(`${prRetour(id, d)}
    <div class="page-head"><div><h1>Fiches de préparation</h1><p class="muted">${esc(prSection(d))} : choisissez la leçon du programme, la fiche se remplit.</p></div></div>
    <button class="btn btn-accent btn-block" id="newPrepa">${ic("plus")} Nouvelle fiche</button>
    <div style="margin-top:16px">${l.map((f) => `<a class="card class-card" href="#/classe/${id}/prepa/${f.id}">
        <span class="grow"><h2>${esc(prTitreFiche(f))}</h2><span class="muted">${esc(prSousFiche(f))}${f.date ? " · " + esc(dateCourte(f.date)) : ""}</span></span>${ic("chev", "ic chev")}</a>`).join("")
      || `<div class="card empty"><h2>Aucune fiche pour l’instant</h2><p style="margin-top:6px">Créez une fiche : choisissez la discipline et la leçon, Fichéo écrit le thème, les habiletés et la situation du programme.</p></div>`}</div>`);
  $("#newPrepa").onclick = () => {
    if (prepasDe(d).length >= PR_MAX) { toast(`${PR_MAX} fiches au plus par classe. Supprimez une ancienne fiche.`); return; }
    const prec = l.find((x) => x.discipline), disc = prec?.discipline || "fr";
    const f = { id: uid(), creeLe: Date.now(), date: psAujourdhui(), discipline: disc, theme: "", lecon: "", seance: "", semaine: prec?.semaine || "",
      materiel: "", documentation: PR_DOC, duree: (PR_DUREES[d.niveau] || {})[disc] || "", habiletes: [], situation: "",
      etapes: PR_ETAPES2.map(([etape, strategie]) => ({ etape, maitre: "", strategie, enfants: "" })) };
    update(id, (dd) => prepasDe(dd).push(f));
    location.hash = `#/classe/${id}/prepa/${f.id}`;
  };
}

function renderPrepa(id, fid) {
  const c = prClasse(id), f0 = c && prepasDe(c.data).find((x) => x.id === fid);
  if (!f0) { location.hash = c ? `#/classe/${id}/prepas` : "#/"; return; }
  if (!f0.discipline) { renderPrepaAncienne(id, fid); return; }
  prStyles(); document.body.classList.remove("print-mode");
  const d = c.data, fiche = () => prepasDe(d).find((x) => x.id === fid);
  const save = (fn) => update(id, (dd) => { const x = prepasDe(dd).find((y) => y.id === fid); if (x) fn(x); });
  const champ = (k, lib, ph, long) => `<label class="field"><span>${lib}</span>${long
    ? `<textarea class="input" data-k="${k}" rows="${long}" maxlength="${PR_LIM[k]}" placeholder="${ph}">${esc(fiche()[k] || "")}</textarea>`
    : `<input class="input" data-k="${k}" maxlength="${PR_LIM[k]}" placeholder="${ph}" value="${esc(fiche()[k] || "")}">`}</label>`;
  const optLecons = () => {
    const ls = prLecons(d, fiche().discipline), f = fiche();
    if (!ls.length) return "";
    const groupes = []; ls.forEach((x, i) => { const g = groupes[groupes.length - 1]; if (g && g[0] === x[0]) g[1].push(i); else groupes.push([x[0], [i]]); });
    return `<option value="">Choisir une leçon du programme</option>` + groupes.map(([th, is]) => `<optgroup label="${esc(th || PR_DISC_COURT[f.discipline])}">${is.map((i) =>
      `<option value="${i}"${ls[i][1] === f.lecon && (ls[i][0] || "") === (f.theme || "") ? " selected" : ""}>${esc(ls[i][1])}</option>`).join("")}</optgroup>`).join("");
  };
  const optSeances = () => {
    const f = fiche(), x = prLecons(d, f.discipline).find((y) => y[1] === f.lecon), n = (x && x[2]) || 4;
    const opts = Array.from({ length: n }, (_, i) => `Séance ${i + 1}/${n}`).concat(["Évaluation de la leçon"]);
    const cur = (f.seance || "").split(" : ")[0];
    return `<option value="">Choisir</option>` + opts.map((o) => `<option${o === cur ? " selected" : ""}>${o}</option>`).join("");
  };
  const habs = () => (fiche().habiletes || []).map((h, i) => `<div class="pr-hab" data-h="${i}">
      <input class="input" data-hk="0" maxlength="${PR_LIM.hv}" placeholder="Habileté (ex. Identifier)" value="${esc(h[0] || "")}">
      <textarea class="input" data-hk="1" rows="2" maxlength="${PR_LIM.hc}" placeholder="Contenus">${esc(h[1] || "")}</textarea>
      <button class="btn btn-text btn-sm" data-hsuppr="${i}" type="button">Retirer</button></div>`).join("");
  const etapes = () => (fiche().etapes || []).map((e, i) => `<div class="pr-etape" data-i="${i}">
      <label class="field"><span>Étape ${i + 1}</span><input class="input" data-e="etape" maxlength="${PR_LIM.etape}" value="${esc(e.etape || "")}"></label>
      <label class="field"><span>Activités de l’enseignant(e)</span><textarea class="input" data-e="maitre" rows="3" maxlength="${PR_LIM.maitre}">${esc(e.maitre || "")}</textarea></label>
      <label class="field"><span>Stratégies pédagogiques</span><input class="input" data-e="strategie" maxlength="${PR_LIM.strategie}" placeholder="Ex. Travail collectif" value="${esc(e.strategie || "")}"></label>
      <label class="field"><span>Activités des élèves</span><textarea class="input" data-e="enfants" rows="3" maxlength="${PR_LIM.enfants}">${esc(e.enfants || "")}</textarea></label>
      <label class="field"><span>Image d’illustration (dessinée par Fichéo)</span><select class="input" data-pill="t">${ILL_TYPES.map(([k, n]) => `<option value="${k}"${(e.ill?.t || "") === k ? " selected" : ""}>${n}</option>`).join("")}</select></label>
      <div data-pillz${e.ill?.t ? "" : " hidden"}><label class="field"><span>Ce qu’il faut dessiner</span><input class="input" data-pill="d" maxlength="160" value="${esc(e.ill?.d || "")}" placeholder="${esc(illAide(e.ill?.t))}"><small class="muted" data-pillaide>${esc(illAide(e.ill?.t))}</small></label>
      <div class="lc-ill-ap" data-pillap>${lcIllus(e.ill) || '<span class="small muted">Rien à dessiner pour l’instant : vérifiez l’exemple ci-dessus.</span>'}</div></div>
      ${fiche().etapes.length > 1 ? `<button class="btn btn-text btn-sm" data-suppr="${i}" type="button">Retirer cette étape</button>` : ""}</div>`).join("");
  const f1 = fiche();
  setView(`<a href="#/classe/${id}/prepas" class="btn btn-text back">${ic("back")} Fiches de préparation</a>
    <div class="page-head"><div><h1>Fiche de préparation</h1><p class="muted">${esc(prSection(d))}</p></div></div>
    <section class="card">
      <label class="field"><span>Discipline</span><select class="input" id="prDisc">${PR_DISC.map(([k, n]) => `<option value="${k}"${f1.discipline === k ? " selected" : ""}>${n}</option>`).join("")}</select></label>
      <label class="field" id="prLeconChoix" hidden><span>Leçon du programme</span><select class="input" id="prLecon"></select>
        <small class="muted">Fichéo écrit le thème, les habiletés, les contenus et l’exemple de situation du programme officiel.</small></label>
      <p class="muted" id="prProgEtat" hidden></p>
      ${champ("theme", "Thème", "Ex. Les échanges oraux", 0)}${champ("lecon", "Leçon", "Ex. L’école", 0)}
      <label class="field"><span>Séance</span><select class="input" id="prSeanceNum">${optSeances()}</select></label>
      <label class="field"><span>Titre de la séance</span><input class="input" id="prSeanceTitre" maxlength="100" placeholder="Ex. La cour de l’école" value="${esc((f1.seance || "").split(" : ").slice(1).join(" : "))}"></label>
      <label class="field"><span>Date</span><input class="input" type="date" data-k="date" value="${esc(f1.date || "")}"></label>
      ${champ("semaine", "Semaine", "Ex. 12", 0)}${champ("duree", "Durée", "Ex. 20 min", 0)}
      ${champ("materiel", "Matériel", "Ex. Images, cerceaux, craies de couleur", 2)}${champ("documentation", "Documentation", PR_DOC, 0)}
    </section>
    <h2 class="part">Habiletés et contenus</h2>
    <div id="prHabs">${habs()}</div>
    <button class="btn btn-ghost btn-block" id="prHabAjout" type="button">${ic("plus")} Ajouter une habileté</button>
    <h2 class="part">Situation</h2>
    <section class="card">${champ("situation", "Situation d’apprentissage", "Les élèves de la classe…", 5)}</section>
    <h2 class="part">Déroulement</h2>
    <section class="card" id="prIA" hidden></section>
    <div id="prEtapes">${etapes()}</div>
    <button class="btn btn-ghost btn-block" id="prAjout" type="button">${ic("plus")} Ajouter une étape</button>
    <div class="row-actions" style="margin-top:16px"><a class="btn btn-accent" href="#/classe/${id}/prepa/${fid}/fiche">${ic("print")} Fiche à imprimer</a>
      <button class="btn btn-text" id="prSuppr" type="button">Supprimer la fiche</button></div>`);
  if (!(typeof estBf === "function" && estBf())) prIA(id, fid, d, fiche, save);
  const lierChamps = () => view.querySelectorAll("[data-k]").forEach((el) => el.oninput = () => save((x) => { x[el.dataset.k] = el.value.slice(0, PR_LIM[el.dataset.k] || 20); }));
  lierChamps();
  const remplirLecons = () => {
    const o = optLecons();
    $("#prLeconChoix").hidden = !o; $("#prLecon").innerHTML = o;
  };
  if (typeof estBf === "function" && estBf()) { /* programme de Côte d'Ivoire seulement */ }
  else prProg().then(() => { if ($("#prLecon")) remplirLecons(); }).catch(() => {
    const p = $("#prProgEtat"); if (p) { p.hidden = false; p.textContent = "Le programme n’a pas pu s’ouvrir (connexion). Vous pouvez écrire la fiche vous-même, ou revenir plus tard."; }
  });
  const majChamp = (k) => { const el = view.querySelector(`[data-k="${k}"]`); if (el) el.value = fiche()[k] || ""; };
  $("#prDisc").onchange = (e) => {
    const disc = e.target.value;
    save((x) => { x.discipline = disc; if (!x.duree || Object.values(PR_DUREES[d.niveau] || {}).includes(x.duree)) x.duree = (PR_DUREES[d.niveau] || {})[disc] || ""; });
    majChamp("duree"); remplirLecons();
  };
  $("#prLecon").onchange = (e) => {
    const x = prLecons(d, fiche().discipline)[+e.target.value]; if (e.target.value === "" || !x) return;
    const f = fiche(), pleine = (f.habiletes || []).some((h) => h[0] || h[1]) || f.situation;
    if (pleine && f.lecon !== x[1] && !confirm("Remplacer le thème, les habiletés et la situation par ceux de cette leçon ?")) { remplirLecons(); return; }
    save((y) => { y.theme = x[0] || ""; y.lecon = x[1]; y.habiletes = x[3].map((h) => [h[0], h[1]]); if (x[4]) y.situation = x[4]; y.seance = ""; });
    ["theme", "lecon", "situation"].forEach(majChamp);
    $("#prHabs").innerHTML = habs(); lierHabs(); $("#prSeanceNum").innerHTML = optSeances(); $("#prSeanceTitre").value = "";
  };
  const majSeance = () => save((x) => { const n = $("#prSeanceNum").value, t = $("#prSeanceTitre").value.trim(); x.seance = [n, t].filter(Boolean).join(" : ").slice(0, PR_LIM.seance); });
  $("#prSeanceNum").onchange = majSeance; $("#prSeanceTitre").oninput = majSeance;
  view.querySelector('[data-k="lecon"]').addEventListener("change", () => { $("#prSeanceNum").innerHTML = optSeances(); });
  const lierHabs = () => {
    view.querySelectorAll("[data-hk]").forEach((el) => el.oninput = () => { const i = +el.closest("[data-h]").dataset.h, k = +el.dataset.hk;
      save((x) => { x.habiletes[i][k] = el.value.slice(0, k ? PR_LIM.hc : PR_LIM.hv); }); });
    view.querySelectorAll("[data-hsuppr]").forEach((b) => b.onclick = () => { save((x) => x.habiletes.splice(+b.dataset.hsuppr, 1)); $("#prHabs").innerHTML = habs(); lierHabs(); });
  };
  lierHabs();
  $("#prHabAjout").onclick = () => {
    if ((fiche().habiletes || []).length >= PR_HAB_MAX) { toast(`${PR_HAB_MAX} habiletés au plus.`); return; }
    save((x) => { x.habiletes = x.habiletes || []; x.habiletes.push(["", ""]); }); $("#prHabs").innerHTML = habs(); lierHabs();
  };
  const lier = () => {
    view.querySelectorAll("[data-e]").forEach((el) => el.oninput = () => { const i = +el.closest("[data-i]").dataset.i; save((x) => { x.etapes[i][el.dataset.e] = el.value.slice(0, PR_LIM[el.dataset.e]); }); });
    // Image d'illustration de l'étape (illustrations.js) : type et données, aperçu tout de suite
    view.querySelectorAll("[data-pill]").forEach((el) => el.oninput = () => {
      const z = el.closest("[data-i]"), i = +z.dataset.i, t = z.querySelector('[data-pill="t"]').value, dEl = z.querySelector('[data-pill="d"]');
      save((x) => { if (t) x.etapes[i].ill = { t, d: dEl.value.slice(0, 160) }; else delete x.etapes[i].ill; });
      z.querySelector("[data-pillz]").hidden = !t; dEl.placeholder = illAide(t); z.querySelector("[data-pillaide]").textContent = illAide(t);
      z.querySelector("[data-pillap]").innerHTML = lcIllus(fiche().etapes[i].ill) || '<span class="small muted">Rien à dessiner pour l’instant : vérifiez l’exemple ci-dessus.</span>';
    });
    view.querySelectorAll("[data-suppr]").forEach((b) => b.onclick = () => { save((x) => x.etapes.splice(+b.dataset.suppr, 1)); $("#prEtapes").innerHTML = etapes(); lier(); });
  };
  lier();
  $("#prAjout").onclick = () => {
    if (fiche().etapes.length >= PR_ETAPES_MAX) { toast(`${PR_ETAPES_MAX} étapes au plus.`); return; }
    save((x) => x.etapes.push({ etape: "", maitre: "", strategie: "", enfants: "" })); $("#prEtapes").innerHTML = etapes(); lier();
  };
  $("#prSuppr").onclick = () => { if (!confirm("Supprimer cette fiche de préparation ?")) return;
    update(id, (dd) => { dd.presco.prepas = prepasDe(dd).filter((x) => x.id !== fid); }); location.hash = `#/classe/${id}/prepas`; };
}

// ---------- Aide par l'IA (même route, même interrupteur et mêmes 5 propositions par jour que les fiches de leçon du primaire) ----------
// Le serveur décide de tout (en service, abonné, propositions restantes). Les habiletés et la situation du programme sont envoyées :
// l'IA les reprend et rédige le déroulement (et le matériel si la fiche n'en a pas). Rien n'est gardé sans que l'enseignant le voie.
let prIAMsg = "";
async function prIA(id, fid, d, fiche, save) {
  const zone = $("#prIA"); if (!zone || !navigator.onLine) return;
  let etat; try { etat = await api("/api/ia/lecon"); } catch { return; }
  if (!etat.actif || !document.body.contains(zone)) return;
  zone.hidden = false;
  const essai = !etat.abonne && etat.essai;
  if (!etat.abonne && !(essai && etat.essaiRestantes > 0)) {
    if (essai) { zone.innerHTML = `<p class="small"><b>${ic("bulb")} Aide par l’IA</b> : vous avez utilisé vos ${etat.essaiTotal} essais gratuits. Abonnez-vous pour continuer à remplir vos fiches avec l’IA. <a href="#/abonnement${etat.formuleLecons ? "/lecons" : ""}">Voir les formules</a></p>`; return; }
    zone.innerHTML = `<p class="small"><b>${ic("bulb")} Aide par l’IA</b> : Fichéo peut écrire le déroulement de cette fiche d’après la leçon du programme. ${etat.formuleLecons ? `Compris dans la formule « Fiches de leçon + IA ». <a href="#/abonnement/lecons">Voir la formule</a>` : `Réservé aux abonnés. <a href="#/abonnement">Voir les formules</a>`}</p>`;
    return;
  }
  const dessiner = (reste, msg = "", ok = false) => {
    zone.innerHTML = `<button type="button" class="btn btn-primary btn-block" id="prIABtn"${reste > 0 ? "" : " disabled"}>${ic("bulb")} Remplir avec l’aide de l’IA</button>
      <p class="small muted" style="margin-top:8px" id="prIAInfo">${reste > 0 ? `D’après la leçon, les habiletés du programme, la séance et la durée. ${essai ? `Essai gratuit : il vous reste ${reste} essai${reste > 1 ? "s" : ""} de l’IA.` : `Encore ${reste} proposition${reste > 1 ? "s" : ""} aujourd’hui.`}` : essai ? "Vous avez utilisé vos essais gratuits de l’IA. Abonnez-vous pour continuer." : "Vous avez utilisé vos propositions d’aujourd’hui. Revenez demain."}</p>
      ${msg ? `<div class="alert ${ok ? "alert-info" : "alert-error"}" id="prIAMsg" style="margin-top:8px">${msg}</div>` : ""}`;
    const b = $("#prIABtn"); if (b) b.onclick = () => lancer(reste);
  };
  const lancer = async (reste) => {
    const x = fiche();
    if (!x.lecon || x.lecon.trim().length < 3) { toast("Choisissez d’abord la leçon du programme."); ($("#prLecon:not([hidden])") || view.querySelector('[data-k="lecon"]')).focus(); return; }
    if (!navigator.onLine) { toast("Pas de connexion internet. Réessayez quand vous êtes connecté."); return; }
    if ((x.etapes || []).some((e) => (e.maitre || "").trim() || (e.enfants || "").trim()) && !confirm("L’IA va remplacer le déroulement déjà écrit. Continuer ?")) return;
    const b = $("#prIABtn"); b.disabled = true; b.innerHTML = `${ic("bulb")} L’IA prépare votre fiche…`;
    $("#prIAInfo").textContent = "Cela peut prendre jusqu’à une minute. Restez sur cette page.";
    const habs = (x.habiletes || []).filter((h) => h[0] || h[1]).map((h) => `${h[0]} : ${String(h[1] || "").replace(/\n/g, " ; ")}`);
    try {
      const r = await api("/api/ia/lecon", { method: "POST", body: JSON.stringify({ modele: "presco", niveau: d.niveau, discipline: x.discipline, theme: x.theme || "", lecon: x.lecon,
        seance: x.seance || "", materiel: x.materiel || "", documentation: x.documentation || PR_DOC, duree: x.duree || "", habiletes: habs, situation: x.situation || "" }) });
      if (!document.body.contains(zone)) return;
      save((y) => {
        if (!(y.habiletes || []).some((h) => h[0] || h[1])) y.habiletes = r.fiche.habiletes.map((h) => [h.h, h.c]);
        if (!(y.situation || "").trim()) y.situation = r.fiche.situation;
        if (!(y.materiel || "").trim() && r.fiche.materiel) y.materiel = r.fiche.materiel;
        if (!(y.documentation || "").trim()) y.documentation = PR_DOC; // mention des fiches exemples des guides du préscolaire
        y.etapes = r.fiche.deroulement.slice(0, PR_ETAPES_MAX).map((e) => ({ etape: e.phase, maitre: e.ens, strategie: e.strat, enfants: e.elev, ...(e.ill ? { ill: e.ill } : {}) }));
      });
      prIAMsg = `${r.restantes}|Proposition de l’IA : relisez-la et corrigez-la avant d’imprimer. Vous restez l’auteur de votre fiche.`;
      renderPrepa(id, fid);
    } catch (e) {
      if (!document.body.contains(zone)) return;
      const dd = e.data || {};
      dessiner(typeof dd.restantes === "number" ? dd.restantes : reste, esc(e.status ? e.message : "Pas de connexion internet. Réessayez quand vous êtes connecté.")
        + (e.status >= 500 ? ` <a href="${waLien("Bonjour Fichéo, l’aide par l’IA ne marche pas sur ma fiche de préparation du préscolaire.")}" target="_blank" rel="noopener">Écrire sur WhatsApp</a>` : ""));
    }
  };
  if (prIAMsg) { const [n, m] = prIAMsg.split("|"); prIAMsg = ""; dessiner(Number(n), m, true); $("#prIAMsg").scrollIntoView({ block: "center" }); }
  else dessiner(etat.restantes);
}

// Ancien modèle (fiches créées avant le 30/12/2026, avec un « domaine ») : toujours modifiable et imprimable.
function renderPrepaAncienne(id, fid) {
  const c = prClasse(id), f0 = prepasDe(c.data).find((x) => x.id === fid);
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
    <div class="page-head"><div><h1>Fiche de préparation</h1><p class="muted">${esc(prSection(d))} · ancien modèle</p></div></div>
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
  if (!f.discipline) return `<div class="fiche-page">${prEntete(d)}<div class="pr-titre">FICHE DE PRÉPARATION</div>
    <table class="pr-info"><tbody>
      <tr><th>Domaine</th><td>${t(prNomDom(f.domaine))}</td></tr><tr><th>Activité</th><td>${t(f.activite)}</td></tr>
      <tr><th>Thème</th><td>${t(f.theme)}</td></tr><tr><th>Date</th><td>${f.date ? t(dateFr(f.date)) : ""}</td></tr>
      <tr><th>Durée</th><td>${t(f.duree)}</td></tr><tr><th>Objectif</th><td>${t(f.objectif)}</td></tr><tr><th>Matériel</th><td>${t(f.materiel)}</td></tr>
    </tbody></table>
    <table class="pr-tab"><thead><tr><th style="width:22%">Étapes</th><th>Activités de l’enseignant(e)</th><th>Activités des enfants</th></tr></thead>
      <tbody>${(f.etapes || []).map((e) => `<tr><td><b>${t(e.etape)}</b></td><td>${t(e.maitre)}</td><td>${t(e.enfants)}</td></tr>`).join("")}</tbody></table>
    <div class="pr-sign"><span>L’enseignant(e)</span><span>Le Directeur</span></div></div>`;
  const habs = (f.habiletes || []).filter((h) => h[0] || h[1]);
  return `<div class="fiche-page">${prEntete(d)}<div class="pr-titre">FICHE DE PRÉPARATION</div>
    <div class="pr-cols"><div>
      <p><b>Discipline :</b> ${t(PR_DISC_COURT[f.discipline])}</p><p><b>Thème :</b> ${t(f.theme)}</p>
      <p><b>Leçon :</b> ${t(f.lecon)}</p><p>${/^Séance /.test(f.seance || "") ? `<b>Séance</b> ${t(f.seance.replace(/^Séance /, ""))}` : `<b>Séance :</b> ${t(f.seance)}`}</p>
      <p><b>Matériel :</b> ${t(f.materiel)}</p><p><b>Documentation :</b> ${t(f.documentation)}</p></div>
      <div><p><b>Niveau :</b> ${t(prSection(d))}</p><p><b>Semaine :</b> ${t(f.semaine)}</p>
      <p><b>Date :</b> ${f.date ? t(dateFr(f.date)) : ""}</p><p><b>Durée :</b> ${t(f.duree)}</p></div></div>
    <div class="pr-sous">TABLEAU DES HABILETÉS ET DES CONTENUS</div>
    <table class="pr-tab pr-habtab"><thead><tr><th style="width:30%">Habiletés</th><th>Contenus</th></tr></thead>
      <tbody>${(habs.length ? habs : [["", ""]]).map((h) => `<tr><td>${t(h[0])}</td><td>${t(h[1])}</td></tr>`).join("")}</tbody></table>
    <p class="pr-situation"><b>Situation :</b> ${t(f.situation)}</p>
    <div class="pr-sous">DÉROULEMENT</div>
    <table class="pr-tab"><thead><tr><th style="width:21%">Étapes</th><th>Activités de l’enseignant(e)</th><th style="width:17%">Stratégies pédagogiques</th><th>Activités des élèves</th></tr></thead>
      <tbody>${(f.etapes || []).map((e) => `<tr><td><b>${t(e.etape)}</b></td><td>${t(e.maitre)}</td><td>${t(e.strategie)}</td><td>${t(e.enfants)}${lcIllus(e.ill)}</td></tr>`).join("")}</tbody></table>
    <div class="pr-sign"><span>L’enseignant(e)</span><span>Le Directeur</span></div></div>`;
}

function renderPrepaFiche(id, fid) {
  const c = prClasse(id), f = c && prepasDe(c.data).find((x) => x.id === fid);
  if (!f) { location.hash = c ? `#/classe/${id}/prepas` : "#/"; return; }
  prPageFiche(`#/classe/${id}/prepa/${fid}`, "Fiche de préparation", "A4 vertical, remplie automatiquement.", fichePrepa(c.data, f), "prepa", `${id}:prepa:${fid}`);
}

// ---------- Évaluation ----------
// Depuis le 30/12/2026 : par compétence du programme éducatif officiel (disciplines AEC, AEM, EDHC, EPS, Français, Mathématiques).
// Le programme ne fixe ni échelle ni modèle de livret : Fichéo garde Acquis / En cours / Non acquis (voir DECISIONS).
// Clés : aec1…math3 (numérotées à la suite dans chaque discipline ; le programme d'AEM recommence à 1 au 2e bloc).
// Les évaluations faites avant par « domaine » restent enregistrées et s'impriment encore sur le livret d'un enfant qui n'a que celles-là.
const PR_COMP = [
  ["aec1", "aec", "Arts plastiques", "Traiter une situation de vie courante en utilisant des techniques d’arts plastiques (découpage, collage, assemblage…)."],
  ["aec2", "aec", "Musique", "Traiter une situation de vie courante en utilisant des éléments musicaux : jeux musicaux, sons, rythmes et instruments de musique."],
  ["aec3", "aec", "Expression par le corps", "Traiter des situations de communication de vie courante en utilisant des éléments d’expression corporelle : mimes, imitations et danses."],
  ["aem1", "aem", "Repérage dans l’environnement", "Traiter une situation relative au repérage dans l’environnement."],
  ["aem2", "aem", "Le temps", "Traiter une situation relative au temps."],
  ["aem3", "aem", "Les plantes", "Traiter une situation relative à la vie des plantes dans leur milieu."],
  ["aem4", "aem", "Les animaux", "Traiter une situation relative à la vie des animaux dans leur milieu."],
  ["aem5", "aem", "Le corps humain et les aliments", "Traiter une situation relative au corps humain et aux aliments."],
  ["aem6", "aem", "Les états de la matière", "Traiter une situation relative aux états de la matière."],
  ["aem7", "aem", "Les objets techniques simples", "Traiter une situation relative aux objets techniques simples.", ["MS", "GS"]],
  ["edhc1", "edhc", "Symboles de la République et principes démocratiques", "Traiter une situation mobilisant des ressources relatives aux symboles de la République et aux principes démocratiques."],
  ["edhc2", "edhc", "Droits de l’enfant et droits de l’homme", "Traiter une situation mobilisant des ressources relatives aux droits de l’enfant et aux droits de l’homme."],
  ["edhc3", "edhc", "Règles de vie communautaire et biens publics", "Traiter une situation mobilisant des ressources relatives aux règles de vie communautaire et au respect des biens publics (valeurs sociales, éducation routière, secourisme)."],
  ["edhc4", "edhc", "Santé et entretien du cadre de vie", "Traiter une situation mobilisant des ressources relatives aux règles de protection de la santé et de l’entretien du cadre de vie."],
  ["edhc5", "edhc", "Activités productives", "Traiter une situation mobilisant des ressources relatives aux activités productives.", ["MS", "GS"]],
  ["eps1", "eps", "Coordination motrice", "Traiter une situation de coordination motrice générale par la pratique des jeux de marches, de sauts, de courses, de mouvements gymniques et de manipulations d’objets."],
  ["eps2", "eps", "Intégration dans un groupe", "Traiter une situation relative à son intégration dans un groupe par la pratique des jeux d’opposition et / ou de coopération."],
  ["fr1", "fr", "Communication orale", "Traiter une situation relative à la communication orale."],
  ["fr2", "fr", "Graphisme", "Traiter une situation relative au graphisme."],
  ["fr3", "fr", "Lecture", "Traiter une situation relative à la lecture."],
  ["fr4", "fr", "Comptines et poèmes", "Traiter une situation relative aux comptines et aux poèmes."],
  ["math1", "math", "Propriétés des objets", "Traiter une situation relative aux propriétés des objets."],
  ["math2", "math", "Nombres, dénombrement et grandeurs", "Traiter une situation relative à la suite des nombres, au dénombrement et aux grandeurs (en grande section : et au partage)."],
  ["math3", "math", "Formes géométriques et repérage", "Traiter une situation relative aux formes géométriques et au repérage."],
];
const prComps = (d, disc) => PR_COMP.filter((c) => (!c[4] || c[4].includes(d.niveau)) && (!disc || c[1] === disc));
const prEval = (d, t) => { const p = prDe(d); p.eval = p.eval || {}; return (p.eval[t] = p.eval[t] || {}); };
const prAppr = (d, t) => { const p = prDe(d); p.appr = p.appr || {}; return (p.appr[t] = p.appr[t] || {}); };
const CLE_COMP = "ficheo:presco:competence";

function renderPrEval(id, t) {
  const c = prClasse(id); if (!c) { location.hash = "#/"; return; }
  prStyles(); document.body.classList.remove("print-mode");
  const d = c.data, enfants = prEnfants(d), comps = prComps(d);
  let cle = sessionStorage.getItem(CLE_COMP); if (!comps.some((x) => x[0] === cle)) cle = "fr1"; // Français · communication orale par défaut
  const comp = comps.find((x) => x[0] === cle), disc = comp[1];
  const evDe = () => (d.presco && d.presco.eval && d.presco.eval[t]) || {}, ev = evDe();
  const fait = (k) => { const x = evDe(); return enfants.filter((e) => x[e.id] && x[e.id][k]).length; };
  setView(`${prRetour(id, d)}
    <div class="page-head"><div><h1>Évaluation</h1><p class="muted">${esc(prSection(d))} · choisissez le trimestre, la discipline et la compétence du programme, puis touchez A, EC ou NA pour chaque enfant.</p></div></div>
    <div class="seg" style="grid-template-columns:repeat(3,1fr)">${TRIMESTRES.map((x) => `<a href="#/classe/${id}/presco-eval/${x}" aria-current="${x === t}">${x}${x === 1 ? "er" : "e"} trimestre</a>`).join("")}</div>
    ${enfants.length ? `<div class="mat-choix">${PR_DISC.map(([k]) => `<button class="chip" role="tab" aria-selected="${k === disc}" data-disc="${k}" type="button">${PR_DISC_COURT[k]}</button>`).join("")}</div>
    <div class="mat-choix">${prComps(d, disc).map(([k, , n]) => `<button class="chip" role="tab" aria-selected="${k === cle}" data-comp="${k}" type="button">${esc(n)} <span class="small">${fait(k)}/${enfants.length}</span></button>`).join("")}</div>
    <section class="card"><h2>${esc(PR_DISC_COURT[disc])} · ${esc(comp[2])}</h2><p class="muted small" style="margin-top:4px">Compétence du programme : ${esc(comp[3])}</p>
      <p class="muted small">A = acquis · EC = en cours · NA = non acquis. Touchez encore pour effacer.</p>
      <ul class="pr-liste">${enfants.map((e) => `<li data-e="${esc(e.id)}"><span class="grow"><b>${esc(e.nom)}</b></span><span class="pr-choix">${PR_NIVEAUX.map(([v, n]) =>
        `<button type="button" data-v="${v}" class="${ev[e.id] && ev[e.id][cle] === v ? "on" : ""}" aria-label="${n}">${v}</button>`).join("")}</span></li>`).join("")}</ul></section>
    <div class="row-actions" style="margin-top:16px"><a class="btn btn-accent" href="#/classe/${id}/livret/${t}" id="allerLivret">${ic("print")} Livrets du ${t}${t === 1 ? "er" : "e"} trimestre</a></div>`
      : `<div class="alert alert-info">Ajoutez d’abord les enfants dans <a href="#/classe/${id}">Ma classe</a>.</div>`}`);
  view.querySelectorAll("[data-disc]").forEach((b) => b.onclick = () => { sessionStorage.setItem(CLE_COMP, prComps(d, b.dataset.disc)[0][0]); renderPrEval(id, t); });
  view.querySelectorAll("[data-comp]").forEach((b) => b.onclick = () => { sessionStorage.setItem(CLE_COMP, b.dataset.comp); renderPrEval(id, t); });
  view.querySelectorAll(".pr-liste li").forEach((li) => li.querySelectorAll("[data-v]").forEach((b) => b.onclick = () => {
    const e = li.dataset.e, v = b.classList.contains("on") ? "" : b.dataset.v;
    update(id, (dd) => { const x = prEval(dd, t); x[e] = x[e] || {}; if (v) x[e][cle] = v; else delete x[e][cle]; });
    li.querySelectorAll("[data-v]").forEach((y) => y.classList.toggle("on", y.dataset.v === v));
    const chip = view.querySelector(`[data-comp="${cle}"] .small`); if (chip) chip.textContent = `${fait(cle)}/${enfants.length}`;
  }));
}

// ---------- Livret de l'enfant ----------
function renderLivret(id, t) {
  const c = prClasse(id); if (!c) { location.hash = "#/"; return; }
  prStyles(); document.body.classList.remove("print-mode");
  const d = c.data, enfants = prEnfants(d), ap = (d.presco && d.presco.appr && d.presco.appr[t]) || {};
  setView(`<a href="#/classe/${id}/presco-eval/${t}" class="btn btn-text back">${ic("back")} Évaluation</a>
    <div class="page-head"><div><h1>Livrets du ${t}${t === 1 ? "er" : "e"} trimestre</h1><p class="muted">Écrivez si vous voulez une appréciation pour chaque enfant, puis imprimez : une page par enfant, compétences du programme par discipline.</p></div></div>
    ${enfants.length ? `<section class="card"><ul class="pr-liste">${enfants.map((e) => `<li style="display:block"><b>${esc(e.nom)}</b>
      <textarea class="input" data-appr="${esc(e.id)}" rows="2" maxlength="${PR_LIM.appr}" placeholder="Ex. Enfant attentif, participe bien en communication orale." style="margin-top:6px">${esc(ap[e.id] || "")}</textarea></li>`).join("")}</ul></section>
    <a class="btn btn-accent btn-block" href="#/classe/${id}/livret/${t}/fiche" id="livretFiche">${ic("print")} Imprimer les livrets</a>`
      : `<div class="alert alert-info">Ajoutez d’abord les enfants dans <a href="#/classe/${id}">Ma classe</a>.</div>`}`);
  view.querySelectorAll("[data-appr]").forEach((el) => el.oninput = () => update(id, (dd) => { const x = prAppr(dd, t); if (el.value.trim()) x[el.dataset.appr] = el.value.slice(0, PR_LIM.appr); else delete x[el.dataset.appr]; }));
}

function ficheLivret(d, t) {
  const ev = (d.presco && d.presco.eval && d.presco.eval[t]) || {}, ap = (d.presco && d.presco.appr && d.presco.appr[t]) || {};
  const comps = prComps(d), coche = (x, k, v) => `<td class="c">${x && x[k] === v ? "✓" : ""}</td>`;
  return prEnfants(d).map((e) => {
    const x = ev[e.id] || {}, ancien = !comps.some((c) => x[c[0]]) && PR_DOMAINES.some(([k]) => x[k]);
    const corps = ancien
      ? `<table class="pr-tab"><thead><tr><th>Domaines</th>${PR_NIVEAUX.map(([, n]) => `<th>${n}</th>`).join("")}</tr></thead>
      <tbody>${PR_DOMAINES.map(([k, n]) => `<tr><td>${esc(n)}</td>${PR_NIVEAUX.map(([v]) => coche(x, k, v)).join("")}</tr>`).join("")}</tbody></table>`
      : `<table class="pr-tab pr-livtab"><thead><tr><th style="width:17%">Disciplines</th><th>Compétences</th>${PR_NIVEAUX.map(([, n]) => `<th style="width:12%">${n}</th>`).join("")}</tr></thead>
      <tbody>${PR_DISC.map(([k]) => prComps(d, k).map((c, i, l) =>
        `<tr>${i ? "" : `<td rowspan="${l.length}" class="pr-disc">${esc(PR_DISC_COURT[k])}</td>`}<td>${esc(c[2])}</td>${PR_NIVEAUX.map(([v]) => coche(x, c[0], v)).join("")}</tr>`).join("")).join("")}</tbody></table>`;
    return `<div class="fiche-page pr-livret">${prEntete(d)}<div class="pr-titre">LIVRET DE L’ENFANT · ${t}${t === 1 ? "ER" : "E"} TRIMESTRE</div>
    <p class="pr-enfant"><span><b>Nom et prénoms :</b> ${esc(e.nom)}</span><span><b>Sexe :</b> ${e.sexe === "F" ? "Fille" : e.sexe === "G" ? "Garçon" : ""}</span></p>
    ${corps}
    <p class="pr-legende">Acquis : l’enfant sait faire seul. En cours : il y arrive avec de l’aide. Non acquis : pas encore.</p>
    <div><b>Appréciation de l’enseignant(e)</b><div class="pr-appr">${esc(ap[e.id] || "")}</div></div>
    <div class="pr-signs"><div><u>L’enseignant(e)</u></div><div><u>Le Directeur</u><small>Signature et cachet</small></div><div><u>Les parents</u></div></div></div>`;
  }).join("");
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
