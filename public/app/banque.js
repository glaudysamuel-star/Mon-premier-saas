// Fichéo — fiches toutes prêtes de la banque (demande du propriétaire, 31/12/2026), dans « Fiches de leçon APC ».
// Le serveur (src/banque.js) donne la liste des fiches publiées du niveau et, seulement aux comptes qui ont droit à l'aide
// par l'IA, leur contenu. Le maître ajoute une fiche à sa classe (puis la change comme il veut) ou imprime tout un mois,
// avec son en-tête (DRENA, IEPP, école, nom) ; dans la situation, [ÉCOLE] et [LOCALITÉ] deviennent son école et son secteur.
// Chargé après lecons.js : il ajoute une carte à la liste des fiches et ses propres écrans (#/classe/<id>/banque…).
"use strict";

const BQ_NIVEAUX_APP = ["CM1", "CE2", "CM2", "CE1", "CP2", "CP1"]; // classes où la banque est ouverte (le serveur décide du contenu)
const BQ_MOIS_APP = [["12", "Décembre", 11, 13], ["01", "Janvier", 14, 17], ["02", "Février", 18, 20]];
const BQ_ORDRE = ["poesie", "lecture", "eo", "ee", "et1", "et2", "maths", "sciences", "hg", "edhc", "aec", "eps"];
let bqListe = null; // { niveau, droit, fiches } gardé le temps de la visite

async function bqCharger(niv, force) {
  if (!force && bqListe && bqListe.niveau === niv) return bqListe;
  const r = await api(`/api/banque?niveau=${encodeURIComponent(niv)}`);
  bqListe = { niveau: niv, droit: r.droit, fiches: r.fiches || [], niveaux: r.niveaux || [] };
  return bqListe;
}
const bqTri = (a, b) => a.semaine - b.semaine || BQ_ORDRE.indexOf(a.discipline) - BQ_ORDRE.indexOf(b.discipline) || a.volet.localeCompare(b.volet) || a.seance - b.seance;
const bqNomF = (niv, x) => lcNomDisc(niv, x.discipline) + (x.volet ? " – " + lcNomVolet({ discipline: x.discipline, volet: x.volet }) : "");

// [ÉCOLE] et [LOCALITÉ] remplacés avec le bon article (demandes du propriétaire, 31/12/2026) :
// « à Les Palmiers » → « aux Palmiers », « de Le Plateau » → « du Plateau », « À EPP Exemple » → « À l'EPP Exemple »,
// « de EPP Exemple » → « de l'EPP Exemple », « [ÉCOLE] organise » en début de phrase → « L'EPP Exemple organise ».
const bqMaj = (x) => x.charAt(0).toUpperCase() + x.slice(1);
function bqAvecArticle(t, ph, nom, vide) {
  const L = ph.source, avant = "(^|[\\s(«“\"'’])";
  if (!nom) return t.replace(new RegExp(`${avant}(à|À|de|De|d’|d')\\s*${L}`, "g"), (m, av, p) => av + (/^à$/i.test(p) ? (p === "À" ? "Dans " : "dans ") + vide : (/^D/.test(p) ? "De " : "de ") + vide))
    .replace(new RegExp(`(^|[.!?]\\s+)${L}`, "g"), (m, av) => av + bqMaj(vide)).replace(new RegExp(L, "g"), vide);
  const m = /^(les|le|la|l['’])\s*(.+)$/i.exec(nom.trim());
  if (m) {
    const art = m[1].toLowerCase().replace("’", "'"), reste = m[2];
    const a = { les: "aux ", le: "au ", la: "à la ", "l'": "à l'" }[art], de = { les: "des ", le: "du ", la: "de la ", "l'": "de l'" }[art];
    t = t.replace(new RegExp(`${avant}(à|À)\\s+${L}`, "g"), (x, av, p) => av + (p === "À" ? bqMaj(a) : a) + reste)
      .replace(new RegExp(`${avant}(de|De|d['’])\\s*${L}`, "g"), (x, av, p) => av + (/^D/.test(p) ? bqMaj(de) : de) + reste);
    // ailleurs : article en minuscule, sauf en début de phrase
    const corps = art === "l'" ? "l'" + reste : art + " " + reste;
    return t.replace(new RegExp(`(^|[.!?]\\s+)${L}`, "g"), (x, av) => av + bqMaj(corps)).replace(new RegExp(L, "g"), corps);
  }
  if (/^[aeiouyéèêâîôûh]/i.test(nom)) t = t.replace(new RegExp(`${avant}(de|De)\\s+${L}`, "g"), (x, av, p) => av + (p === "De" ? "D'" : "d'") + nom);
  return t.replace(new RegExp(L, "g"), nom);
}
// Nom d'école avec son article : « EPP Exemple » → « l'EPP Exemple », « Groupe scolaire Les Lauriers » → « le groupe scolaire Les Lauriers »
function bqEcoleArticle(nom) {
  nom = String(nom || "").trim();
  if (!nom || /^(les|le|la|l['’])\s*/i.test(nom)) return nom;
  if (/^(EP[PVC]?|EPPC|EPV|École|Ecole|Institut|Établissement|Etablissement|Institution|Académie|Academie)\b/i.test(nom)) return "l'" + nom.replace(/^(École|Ecole|Institut|Établissement|Etablissement|Institution|Académie|Academie)\b/i, (x) => x.toLowerCase());
  if (/^(Groupe scolaire|Complexe scolaire|Collège|College|Cours|Centre|GS|CS)\b/i.test(nom)) return "le " + nom.replace(/^(Groupe scolaire|Complexe scolaire|Collège|College|Cours|Centre)\b/i, (x) => x.toLowerCase());
  return nom;
}
const bqLocalite = (t, loc) => bqAvecArticle(t, /\[LOCALIT(?:É|E)\]/i, loc, "notre localité");

// Fiche de la classe faite à partir d'une fiche de la banque : en-tête rempli, situation au nom de l'école du maître
function bqVersFiche(d, x) {
  const idt = identiteFiche(d), f = x.fiche || {};
  const loc = idt.secteur || idt.iepp || "";
  const perso = (t) => bqLocalite(bqAvecArticle(String(t || ""), /\[(?:É|E)COLE\]/i, bqEcoleArticle(idt.ecole), "notre école"), loc);
  const pn = x.modele === "pnapas", niv = niveauClasse(d);
  // Fiche pratique PNAPAS (français et maths du CP et du CE) : thème, séquence (la leçon), support et fiche N° ; pas de compétence
  const enTete = pn ? { theme: f.theme || "", support: "", ficheNo: String(x.seance), ...(lcCp(niv) ? { competence: f.competence || "", competenceAuto: false, themeAuto: false } : {}) }
    : { competence: f.competence || "", competenceAuto: false, theme: f.theme || "", themeAuto: false };
  return {
    id: uid(), creeLe: Date.now(), modele: pn ? "pnapas" : "apc", discipline: x.discipline, ...(x.volet ? { volet: x.volet } : {}), banque: x.id,
    // Date et semaine laissées vides (demande du propriétaire, 31/12/2026) : beaucoup d'enseignants sont en retard sur la
    // progression ; ils les écrivent au stylo après impression. Compétence et thème viennent de la banque (pas de recherche par semaine).
    date: "", semaine: null, semaineAuto: false, lecon: x.lecon, leconAuto: false,
    seance: `${x.lecon} (${x.seance})`, seanceAuto: false, materiel: "", materielAuto: true, documentation: LC_DOC_DEF, duree: x.duree || "",
    ...enTete,
    habiletes: (f.habiletes || []).map((h) => ({ h: h.h || "", c: perso(h.c) })), situation: perso(f.situation),
    deroulement: (f.deroulement || []).map((e) => ({ ...e, ens: perso(e.ens), elev: perso(e.elev) })),
  };
}

// Carte ajoutée en haut de « Fiches de leçon APC » et, au CP et au CE, de « Fiches pratiques PNAPAS »
const bqRenderLecons0 = renderLecons;
renderLecons = function (id, modele = "apc") {
  bqRenderLecons0(id, modele);
  const c = state.store.classes[id];
  if (!c || c.deleted || !BQ_NIVEAUX_APP.includes(niveauClasse(c.data)) || !$("#newLecon") || !$(".page-head")) return;
  const niv = niveauClasse(c.data), deux = /^C[PE][12]$/.test(niv); // du CP1 au CE2 : PNAPAS (français, maths) et APC (le reste) à part
  const quoi = !deux ? "toutes les disciplines" : modele === "pnapas" ? "français et mathématiques (PNAPAS)" : "sciences, histoire-géographie, EDHC, AEC, EPS (APC)";
  $(".page-head").insertAdjacentHTML("afterend", `<a class="card class-card bq-carte" href="#/classe/${id}/banque">
    <span class="badge orange">${ic("check")}</span><span class="grow"><h2>Fiches toutes prêtes</h2>
    <span class="muted">Décembre, janvier, février : ${quoi}, séance par séance, avec votre en-tête.</span></span>${ic("chev", "ic chev")}</a>`);
  $(".bq-carte").onclick = () => { if (deux) sessionStorage.setItem("ficheo:bqModele", modele); else sessionStorage.removeItem("ficheo:bqModele"); };
};
// Venu de « Fiches de leçon APC » : seulement les fiches APC ; venu de « Fiches pratiques PNAPAS » : seulement les PNAPAS
// (signalé par le propriétaire, 31/12/2026 : la carte APC téléchargeait aussi les fiches PNAPAS du mois)
const bqModele = (niv) => (/^C[PE][12]$/.test(niv) ? sessionStorage.getItem("ficheo:bqModele") || "" : "");
const bqFiltre = (niv, l) => { const m = bqModele(niv); return m ? l.filter((x) => x.modele === m) : l; };
const bqSous = (niv) => ({ pnapas: " · fiches pratiques PNAPAS", apc: " · fiches de leçon APC" })[bqModele(niv)] || "";

function bqRefus(id) {
  return `<div class="card"><h2>${ic("bulb")} Fiches toutes prêtes</h2><p style="margin-top:6px">Les fiches toutes prêtes font partie de la formule « Fiches de leçon + IA ».
    Vous les ajoutez à votre classe ou vous imprimez tout le mois, avec votre en-tête.</p>
    <a class="btn btn-accent" href="#/abonnement/lecons" style="margin-top:12px">Voir la formule</a></div>`;
}

async function renderBanque(id, mois) {
  const c = state.store.classes[id];
  if (!c || c.deleted) { location.hash = "#/"; return; }
  const d = c.data, niv = niveauClasse(d), m = BQ_MOIS_APP.find((x) => x[0] === mois) || BQ_MOIS_APP[1];
  const head = mois ? `<a href="#/classe/${id}/banque" class="btn btn-text back">${ic("back")} Fiches toutes prêtes</a>` : `<a href="#/classe/${id}" class="btn btn-text back">${ic("back")} ${esc(d.classe || "Ma classe")}</a>
    <div class="page-head"><div><h1>Fiches toutes prêtes</h1><p class="muted">${esc(niv)}${bqSous(niv)} · une fiche par séance, avec votre en-tête.</p></div></div>`;
  setView(head + `<div class="spinner" aria-label="Chargement"></div>`);
  let r;
  try { r = await bqCharger(niv); }
  catch { setView(head + `<div class="alert alert-error">Les fiches n’ont pas pu être chargées. Vérifiez votre connexion.</div><button class="btn btn-accent" id="bqRe" style="margin-top:12px">Réessayer</button>`); $("#bqRe").onclick = () => { bqListe = null; renderBanque(id, mois); }; return; }
  if (!location.hash.startsWith(`#/classe/${id}/banque`)) return;
  if (!r.niveaux.includes(niv)) { setView(head + `<div class="card"><p>Les fiches toutes prêtes arrivent du CP1 au CM2. Les autres classes suivront.</p></div>`); return; }
  if (!r.droit) { setView(head + bqRefus(id)); return; }
  r = { ...r, fiches: bqFiltre(niv, r.fiches || []) };
  // Écran principal (demande du propriétaire, 31/12/2026) : un bouton « Télécharger » par mois, rien d'autre à choisir
  if (!mois) {
    setView(head + `<p style="margin-bottom:12px">Toutes les fiches du mois${bqModele(niv) === "pnapas" ? " en français et en mathématiques" : bqModele(niv) === "apc" ? " des autres disciplines" : ", de toutes les disciplines"}, avec votre en-tête et la situation au nom de votre école.</p>
      ${BQ_MOIS_APP.map(([k, l, a, b]) => { const n = r.fiches.filter((x) => x.semaine >= a && x.semaine <= b).length;
        return n ? `<a class="btn btn-accent btn-block bq-telecharger" data-mois="${k}" href="#/classe/${id}/banque/${k}/imprimer">${ic("print")} ${l} (${n} fiche${n > 1 ? "s" : ""})</a>`
          : `<button class="btn btn-ghost btn-block bq-telecharger" data-mois="${k}" disabled>${l} : bientôt disponible</button>`; }).join("")}
      <p class="muted small" style="margin-top:12px">Touchez « Télécharger », puis « Imprimer » et choisissez <b>« Enregistrer au format PDF »</b>.</p>
      <p class="small" style="margin-top:16px">Vous voulez changer une fiche avant de l’imprimer ? ${BQ_MOIS_APP.map(([k, l]) => `<a href="#/classe/${id}/banque/${k}">${l}</a>`).join(" · ")}</p>`);
    return;
  }
  const deja = new Set(leconsDe(d).map((f) => f.banque).filter(Boolean));
  const items = r.fiches.filter((x) => x.semaine >= m[2] && x.semaine <= m[3]).sort(bqTri);
  setView(head + `<div class="seg bq-mois" role="tablist">${BQ_MOIS_APP.map(([k, l]) => `<a role="tab" class="${k === m[0] ? "on" : ""}" href="#/classe/${id}/banque/${k}">${l}</a>`).join("")}</div>
    ${items.length ? `<div class="row-actions" style="margin:12px 0"><a class="btn btn-accent" href="#/classe/${id}/banque/${m[0]}/imprimer">${ic("print")} Imprimer tout ${m[1].toLowerCase()} (${items.length} fiches)</a></div>
      <p class="muted small" style="margin-bottom:12px">Pour une seule discipline, touchez son nom puis « Imprimer ». Pour changer une fiche, ajoutez-la à vos fiches : elle devient la vôtre.</p>` : ""}
    ${Array.from({ length: m[3] - m[2] + 1 }, (_, i) => m[2] + i).map((s) => {
      const de = items.filter((x) => x.semaine === s);
      if (!de.length) return "";
      return `<h2 class="bq-sem">Semaine ${s}</h2>` + de.map((x) => `<div class="card bq-ligne"><span class="grow"><b>${esc(bqNomF(niv, x))}</b> · séance ${x.seance}<br><span class="muted small">${esc(x.lecon)}</span></span>
        ${deja.has(x.id) ? `<span class="small muted">${ic("check")} Dans mes fiches</span>` : `<button class="btn btn-ghost btn-sm" data-bqadd="${esc(x.id)}">Ajouter à mes fiches</button>`}</div>`).join("");
    }).join("") || `<div class="card empty"><h2>Pas encore de fiches pour ${m[1].toLowerCase()}</h2><p style="margin-top:6px">Elles arrivent bientôt.</p></div>`}
    ${items.length ? `<h2 class="bq-sem">Imprimer une discipline</h2><div class="bq-discs">${[...new Set(items.map((x) => x.discipline))].map((k) => `<a class="btn btn-ghost btn-sm" href="#/classe/${id}/banque/${m[0]}/imprimer/${k}">${esc(lcNomDisc(niv, k))}</a>`).join("")}</div>` : ""}`);
  document.querySelectorAll("[data-bqadd]").forEach((b) => b.onclick = async () => {
    if (leconsDe(state.store.classes[id].data).length >= LC_MAX) return toast(`${LC_MAX} fiches au plus par classe : supprimez les plus anciennes.`);
    b.disabled = true; b.textContent = "Ajout…";
    try {
      const x = (await api(`/api/banque/contenu?niveau=${encodeURIComponent(niv)}&de=1&a=1&ids=${encodeURIComponent(b.dataset.bqadd)}`)).fiches[0];
      if (!x) throw new Error();
      const f = bqVersFiche(state.store.classes[id].data, x);
      update(id, (dd) => leconsDe(dd).push(f));
      toast("Fiche ajoutée à vos fiches de leçon.");
      location.hash = `#/classe/${id}/lecon/${f.id}`;
    } catch { b.disabled = false; b.textContent = "Ajouter à mes fiches"; toast("La fiche n’a pas pu être ajoutée. Vérifiez votre connexion et réessayez."); }
  });
}

// Tout un mois (ou une discipline du mois) sur une seule page à imprimer : une fiche par page A4
async function renderBanqueImpression(id, mois, disc) {
  const c = state.store.classes[id];
  if (!c || c.deleted) { location.hash = "#/"; return; }
  const d = c.data, niv = niveauClasse(d), m = BQ_MOIS_APP.find((x) => x[0] === mois);
  if (!m) { location.hash = `#/classe/${id}/banque`; return; }
  const retour = `<a href="#/classe/${id}/banque" class="btn btn-text back">${ic("back")} Fiches toutes prêtes</a>`;
  setView(retour + `<div class="spinner" aria-label="Chargement"></div>`);
  let r;
  try { r = await api(`/api/banque/contenu?niveau=${encodeURIComponent(niv)}&de=${m[2]}&a=${m[3]}`); }
  catch (e) { setView(retour + `<div class="alert alert-error">${esc(e.message && !/fetch|network/i.test(e.message) ? e.message : "Les fiches n’ont pas pu être chargées. Vérifiez votre connexion.")}</div>`); return; }
  if (!location.hash.startsWith(`#/classe/${id}/banque/${m[0]}/imprimer`)) return;
  const fiches = bqFiltre(niv, r.fiches || []).filter((x) => !disc || x.discipline === disc).sort(bqTri).map((x) => bqVersFiche(d, x));
  if (!fiches.length) { setView(retour + `<div class="card empty"><h2>Aucune fiche à imprimer</h2></div>`); return; }
  document.body.classList.add("print-mode");
  setView(`<div class="no-print">${retour}
      <div class="page-head"><div><h1>Télécharger ${esc(m[1].toLowerCase())}${disc ? " · " + esc(lcNomDisc(niv, disc)) : ""}</h1><p class="muted">${fiches.length} fiche${fiches.length > 1 ? "s" : ""}, une par page, A4 portrait.</p></div></div>
      <div class="row-actions" style="margin-bottom:16px"><button class="btn btn-accent" id="print">${ic("print")} Imprimer ou enregistrer en PDF</button></div>
      <p class="muted small" style="margin-bottom:16px">Sur téléphone : touchez « Imprimer », puis choisissez <b>« Enregistrer au format PDF »</b>. Relisez l’en-tête : la leçon et la durée doivent être celles de votre classe.</p>
    </div>
    <div class="fiche-wrap"><div class="fiche lc-fiche bq-lot" id="fiche">${fiches.map((f) => `<div class="bq-page">${ficheLecon(d, f)}</div>`).join("")}</div></div>`);
  porteImpression("lecon", `${id}:banque:${m[0]}${disc ? ":" + disc : ""}`);
  const fit = () => { const w = $(".fiche-wrap"), fi = $("#fiche"); if (!w || !fi) return; const s = Math.min(1, w.clientWidth / fi.offsetWidth); fi.style.transform = `scale(${s})`; w.style.height = fi.offsetHeight * s + "px"; };
  fit(); window.onresize = fit;
}

const bqRouteLecons0 = routeLecons;
routeLecons = function (hash) {
  let m = hash.match(/^#\/classe\/([A-Za-z0-9]+)\/banque(?:\/(\d{2}))?$/);
  if (m) { renderBanque(m[1], m[2]); return true; }
  m = hash.match(/^#\/classe\/([A-Za-z0-9]+)\/banque\/(\d{2})\/imprimer(?:\/([a-z0-9]+))?$/);
  if (m) { renderBanqueImpression(m[1], m[2], m[3]); return true; }
  return bqRouteLecons0(hash);
};
