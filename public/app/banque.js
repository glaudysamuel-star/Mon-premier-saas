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
  bqListe = { niveau: niv, droit: r.droit, essai: !!r.essai, essaiPris: r.essaiPris || {}, fiches: r.fiches || [], niveaux: r.niveaux || [] };
  return bqListe;
}
const bqTri = (a, b) => a.semaine - b.semaine || BQ_ORDRE.indexOf(a.discipline) - BQ_ORDRE.indexOf(b.discipline) || a.volet.localeCompare(b.volet) || a.seance - b.seance;
const BQ_VOLET_CE2 = { dictee: "Dictée préparée", acquisition: "Acquisition", renforcement: "Renforcement" };
const bqNomF = (niv, x) => lcNomDisc(niv, x.discipline) + (x.volet ? " – " + (BQ_VOLET_CE2[x.volet] || lcNomVolet({ discipline: x.discipline, volet: x.volet })) : "");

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
// CE1, français et maths (demande du propriétaire, 31/12/2026) : même canevas et mêmes couleurs que les fiches pratiques du CE2
// (vert pour le français, bleu pour les maths). Pas de plan relevé pour le CE1 : la séquence est la leçon de la progression,
// la séance « n/N », et le numéro de fiche reste vide (écrit au stylo).
const BQ_TITRES_CE1 = { lecture: "Fiche pratique de lecture", eo: "Fiche pratique d'expression orale", ee: "Fiche pratique d'expression écrite",
  poesie: "Fiche pratique de poésie", ecriture: "Fiche pratique d'écriture", vocabulaire: "Fiche pratique de vocabulaire", orthographe: "Fiche pratique d'orthographe",
  grammaire: "Fiche pratique de grammaire", conjugaison: "Fiche pratique de conjugaison", dictee: "Fiche pratique de dictée préparée", maths: "Fiche pratique de mathématiques" };
const BQ_NIV_CANEVAS = ["CE1", "CP2", "CP1"]; // CP1 et CP2 ajoutés le 31/12/2026, même demande
function bqEnteteCe1(x, f, niv) {
  const m = x.discipline === "maths", n = Number(x.total) || 0;
  return { classe: niv, titre: BQ_TITRES_CE1[x.volet] || BQ_TITRES_CE1[x.discipline] || "Fiche pratique", theme: f.theme || "", themeNom: "",
    sequence: x.lecon || "", sequenceNo: "Séquence", seance: m ? `Séance ${x.seance}` : n > 1 ? `${x.seance}/${n}` : "Séance unique", seanceNo: m ? "" : "Séance",
    ficheNo: "", maths: m ? "oui" : "", dictee: x.volet === "dictee" };
}
function bqVersFiche(d, x) {
  const idt = identiteFiche(d), f = x.fiche || {};
  const loc = idt.secteur || idt.iepp || "";
  const perso = (t) => bqLocalite(bqAvecArticle(String(t || ""), /\[(?:É|E)COLE\]/i, bqEcoleArticle(idt.ecole), "notre école"), loc);
  const pn = x.modele === "pnapas", niv = niveauClasse(d);
  // Fiche pratique PNAPAS (français et maths du CP et du CE) : thème, séquence (la leçon), support et fiche N° ; pas de compétence
  const enTete = pn ? { theme: f.theme || "", support: f.support || "", ficheNo: x.ce2 ? x.ce2.ficheNo : String(x.seance), ...(x.ce2 || BQ_NIV_CANEVAS.includes(niv) ? { materiel: f.materiel || "", materielAuto: !f.materiel, documentation: f.documentation || LC_DOC_DEF } : {}), ...(lcCp(niv) ? { competence: f.competence || "", competenceAuto: false, themeAuto: false } : {}) }
    : { competence: f.competence || "", competenceAuto: false, theme: f.theme || "", themeAuto: false };
  return {
    id: uid(), creeLe: Date.now(), modele: pn ? "pnapas" : "apc", discipline: x.discipline, ...(x.volet ? { volet: x.volet } : {}), banque: x.id,
    // CE2 : en-tête du modèle des fiches pratiques (thème, séquence, séance, fiche N°), donné par le serveur
    ...(x.ce2 ? { ce2: x.ce2 } : pn && BQ_NIV_CANEVAS.includes(niv) ? { ce2: bqEnteteCe1(x, f, niv) } : {}),
    // Fiche APC : modèle « Fiche APC recadrée » des fiches du CM1 envoyées par le propriétaire (31/12/2026) ; séance n sur N
    ...(!pn ? { apcBq: { seance: x.seance, total: Number(x.total) || 0, nom: f.seanceNom || "", titre: f.titre || "" }, support: "" } : {}),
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
  return `<div class="card"><h2>${ic("bulb")} Fiches toutes prêtes</h2><p style="margin-top:6px">Les fiches toutes prêtes s’ajoutent à l’abonnement à l’année, avec la formule « Fiches toutes prêtes » jusqu’à la fin du trimestre.
    Vous les ajoutez à votre classe ou vous imprimez tout le mois, avec votre en-tête.</p>
    <a class="btn btn-accent" href="#/abonnement/pretes" style="margin-top:12px">Voir la formule</a></div>`;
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
  if (!r.droit && !r.essai) { setView(head + bqRefus(id)); return; }
  const essai = !r.droit;
  r = { ...r, fiches: bqFiltre(niv, r.fiches || []) };
  // Essai gratuit (choix du propriétaire, 31/12/2026) : une fiche toute prête par matière, ajoutée à la classe ; pas de mois entier
  if (essai && !mois) {
    setView(head + `<div class="card bq-essai"><h2>${ic("bulb")} Pendant votre essai</h2><p style="margin-top:6px">Choisissez <b>une fiche toute prête par matière</b> : touchez « Imprimer » pour l’imprimer tout de suite, ou « Ajouter à mes fiches » pour la changer avant. Elle se met au nom de votre école.</p>
      <div class="bq-discs" style="margin-top:12px">${BQ_MOIS_APP.map(([k, l, a, b]) => { const n = r.fiches.filter((x) => x.semaine >= a && x.semaine <= b).length;
        return n ? `<a class="btn btn-accent btn-sm bq-essai-mois" href="#/classe/${id}/banque/${k}">${l}</a>` : ""; }).join("") || `<span class="muted">Les fiches arrivent bientôt.</span>`}</div>
      <p class="small" style="margin-top:14px">Pour imprimer tout le mois d’un coup : abonnement à l’année, avec la formule « Fiches toutes prêtes » au trimestre.</p>
      <a class="btn btn-ghost btn-sm" href="#/abonnement/pretes" style="margin-top:8px">Voir les formules</a></div>`);
    return;
  }
  // Écran principal (demande du propriétaire, 31/12/2026) : un bouton « Télécharger » par mois, rien d'autre à choisir
  if (!mois) {
    setView(head + `<p style="margin-bottom:12px">Toutes les fiches du mois${bqModele(niv) === "pnapas" ? " en français et en mathématiques" : bqModele(niv) === "apc" ? " des autres disciplines" : ", de toutes les disciplines"}, avec votre en-tête et la situation au nom de votre école.</p>
      ${BQ_MOIS_APP.map(([k, l, a, b]) => { const n = r.fiches.filter((x) => x.semaine >= a && x.semaine <= b).length;
        return n ? `<a class="btn btn-accent btn-block bq-telecharger" data-mois="${k}" href="#/classe/${id}/banque/${k}/imprimer">${ic("print")} ${l} (${n} fiche${n > 1 ? "s" : ""})</a>`
          : `<button class="btn btn-ghost btn-block bq-telecharger" data-mois="${k}" disabled>${l} : bientôt disponible</button>`; }).join("")}
      <p class="muted small" style="margin-top:12px">Touchez le mois, puis « Imprimer ou enregistrer en PDF » et choisissez <b>« Enregistrer au format PDF »</b>.</p>
      <p class="small" style="margin-top:16px">Vous voulez changer une fiche avant de l’imprimer ? ${BQ_MOIS_APP.map(([k, l]) => `<a href="#/classe/${id}/banque/${k}">${l}</a>`).join(" · ")}</p>`);
    return;
  }
  const deja = new Set(leconsDe(d).map((f) => f.banque).filter(Boolean));
  const items = r.fiches.filter((x) => x.semaine >= m[2] && x.semaine <= m[3]).sort(bqTri);
  setView(head + `<div class="seg bq-mois" role="tablist">${BQ_MOIS_APP.map(([k, l]) => `<a role="tab" class="${k === m[0] ? "on" : ""}" href="#/classe/${id}/banque/${k}">${l}</a>`).join("")}</div>
    ${essai ? `<p class="bq-essai-note" style="margin:12px 0">Essai : une fiche par matière. Touchez « Imprimer » ou « Ajouter à mes fiches » sur celle que vous voulez.</p>` : ""}
    ${items.length && !essai ? `<div class="row-actions" style="margin:12px 0"><a class="btn btn-accent" href="#/classe/${id}/banque/${m[0]}/imprimer">${ic("print")} Imprimer tout ${m[1].toLowerCase()} (${items.length} fiches)</a></div>
      <p class="muted small" style="margin-bottom:12px">Pour une seule discipline, touchez son nom puis « Imprimer ». Pour changer une fiche, ajoutez-la à vos fiches : elle devient la vôtre.</p>` : ""}
    ${Array.from({ length: m[3] - m[2] + 1 }, (_, i) => m[2] + i).map((s) => {
      const de = items.filter((x) => x.semaine === s);
      if (!de.length) return "";
      return `<h2 class="bq-sem">Semaine ${s}</h2>` + de.map((x) => `<div class="card bq-ligne"><span class="grow"><b>${esc(bqNomF(niv, x))}</b> · séance ${x.seance}<br><span class="muted small">${esc(x.lecon)}</span></span>
        <span class="bq-actions">${deja.has(x.id) ? `<span class="small muted">${ic("check")} Dans mes fiches</span>`
          : essai && r.essaiPris[x.discipline] && r.essaiPris[x.discipline] !== x.id ? `<span class="small muted">Essai : matière déjà prise</span>`
          : `<button class="btn btn-ghost btn-sm" data-bqadd="${esc(x.id)}">Ajouter à mes fiches</button>`}
        ${essai && r.essaiPris[x.discipline] && r.essaiPris[x.discipline] !== x.id ? "" : `<a class="btn btn-accent btn-sm bq-imprimer-une" href="#/classe/${id}/banque/${m[0]}/imprimer/f/${esc(x.id)}">${ic("print")} Imprimer</a>`}</span></div>`).join("");
    }).join("") || `<div class="card empty"><h2>Pas encore de fiches pour ${m[1].toLowerCase()}</h2><p style="margin-top:6px">Elles arrivent bientôt.</p></div>`}
    ${items.length && !essai ? `<h2 class="bq-sem">Imprimer une discipline</h2><div class="bq-discs">${[...new Set(items.map((x) => x.discipline))].map((k) => `<a class="btn btn-ghost btn-sm" href="#/classe/${id}/banque/${m[0]}/imprimer/${k}">${esc(lcNomDisc(niv, k))}</a>`).join("")}</div>` : ""}`);
  document.querySelectorAll("[data-bqadd]").forEach((b) => b.onclick = async () => {
    if (leconsDe(state.store.classes[id].data).length >= LC_MAX) return toast(`${LC_MAX} fiches au plus par classe : supprimez les plus anciennes.`);
    b.disabled = true; b.textContent = "Ajout…";
    try {
      let x;
      try { x = (await api(`/api/banque/contenu?niveau=${encodeURIComponent(niv)}&de=1&a=1&ids=${encodeURIComponent(b.dataset.bqadd)}`)).fiches[0]; }
      catch (e) { if (/essai/i.test(e.message || "")) { bqListe = null; toast(e.message); renderBanque(id, mois); return; } throw e; }
      if (!x) throw new Error();
      if (bqListe && bqListe.essai) bqListe.essaiPris[x.discipline] = x.id;
      const f = bqVersFiche(state.store.classes[id].data, x);
      update(id, (dd) => leconsDe(dd).push(f));
      toast("Fiche ajoutée à vos fiches de leçon.");
      location.hash = `#/classe/${id}/lecon/${f.id}`;
    } catch { b.disabled = false; b.textContent = "Ajouter à mes fiches"; toast("La fiche n’a pas pu être ajoutée. Vérifiez votre connexion et réessayez."); }
  });
}

// Tout un mois (ou une discipline du mois) sur une seule page à imprimer : une fiche par page A4
// fid : une seule fiche (bouton « Imprimer » de la liste, demande du propriétaire, 01/01/2027). Pendant l'essai, le serveur
// ne donne la fiche que si c'est celle de sa matière (table banque_essai) : c'est lui qui décide.
async function renderBanqueImpression(id, mois, disc, fid) {
  const c = state.store.classes[id];
  if (!c || c.deleted) { location.hash = "#/"; return; }
  const d = c.data, niv = niveauClasse(d), m = BQ_MOIS_APP.find((x) => x[0] === mois);
  if (!m) { location.hash = `#/classe/${id}/banque`; return; }
  const retour = `<a href="#/classe/${id}/banque" class="btn btn-text back">${ic("back")} Fiches toutes prêtes</a>`;
  setView(retour + `<div class="spinner" aria-label="Chargement"></div>`);
  let r;
  try { r = await api(fid ? `/api/banque/contenu?niveau=${encodeURIComponent(niv)}&de=1&a=1&ids=${encodeURIComponent(fid)}` : `/api/banque/contenu?niveau=${encodeURIComponent(niv)}&de=${m[2]}&a=${m[3]}`); if (fid) bqListe = null; }
  catch (e) { if (fid) bqListe = null; setView(retour + `<div class="alert alert-error">${esc(e.message && !/fetch|network/i.test(e.message) ? e.message : "Les fiches n’ont pas pu être chargées. Vérifiez votre connexion.")}</div>`); return; }
  if (!location.hash.startsWith(`#/classe/${id}/banque/${m[0]}/imprimer`)) return;
  const fiches = bqFiltre(niv, r.fiches || []).filter((x) => (!disc || x.discipline === disc) && (!fid || x.id === fid)).sort(bqTri).map((x) => bqVersFiche(d, x));
  if (!fiches.length) { setView(retour + `<div class="card empty"><h2>Aucune fiche à imprimer</h2></div>`); return; }
  document.body.classList.add("print-mode");
  setView(`<div class="no-print">${retour}
      <div class="page-head"><div><h1>${fid ? "Imprimer la fiche" : `Télécharger ${esc(m[1].toLowerCase())}${disc ? " · " + esc(lcNomDisc(niv, disc)) : ""}`}</h1><p class="muted">${fid ? esc(lcNomDisc(niv, fiches[0].discipline || "")) + " · A4 portrait" : `${fiches.length} fiche${fiches.length > 1 ? "s" : ""}, une par page, A4 portrait`}.</p></div></div>
      <div class="row-actions" style="margin-bottom:16px"><button class="btn btn-accent" id="print">${ic("print")} Imprimer ou enregistrer en PDF</button></div>
      <p class="muted small" style="margin-bottom:16px">Sur téléphone : touchez « Imprimer », puis choisissez <b>« Enregistrer au format PDF »</b>. Relisez l’en-tête : la leçon et la durée doivent être celles de votre classe.</p>
    </div>
    <div class="fiche-wrap"><div class="fiche lc-fiche bq-lot" id="fiche">${fiches.map((f) => `<div class="bq-page">${ficheLecon(d, f)}</div>`).join("")}</div></div>`);
  const cle = `${id}:banque:${m[0]}${disc ? ":" + disc : ""}${fid ? ":" + fid : ""}`, sa = statutAccesBrut("banque");
  if (fid && sa.statut === "essai" && sa.peutImprimer) {
    // Essai : la fiche vient d'être donnée par le serveur (celle de sa matière) ; mention « essai gratuit » en bas de page
    document.head.insertAdjacentHTML("beforeend", `<style id="essai-page">@page { @bottom-center { content: "Imprimé avec Fichéo – essai gratuit"; font: 6pt "Fiche Sans", Arial, sans-serif; color: #555; } }</style>`);
    chargerPolicesFiche();
    $("#print").onclick = async () => { journalImpression("lecon", "essai", cle); await chargerPolicesFiche(); window.print(); };
  } else porteImpression("lecon", cle);
  const fit = () => { const w = $(".fiche-wrap"), fi = $("#fiche"); if (!w || !fi) return; const s = Math.min(1, w.clientWidth / fi.offsetWidth); fi.style.transform = `scale(${s})`; w.style.height = fi.offsetHeight * s + "px"; };
  fit(); window.onresize = fit;
}

const bqRouteLecons0 = routeLecons;
routeLecons = function (hash) {
  let m = hash.match(/^#\/classe\/([A-Za-z0-9]+)\/banque(?:\/(\d{2}))?$/);
  if (m) { renderBanque(m[1], m[2]); return true; }
  m = hash.match(/^#\/classe\/([A-Za-z0-9]+)\/banque\/(\d{2})\/imprimer(?:\/f\/(bq[a-z0-9]{6,40})|\/([a-z0-9]+))?$/);
  if (m) { renderBanqueImpression(m[1], m[2], m[4], m[3]); return true; }
  return bqRouteLecons0(hash);
};

// ---------- Fiches pratiques PNAPAS du CE2 de la banque : impression sur le modèle envoyé par le propriétaire (31/12/2026) ----------
// Français (vert) : République, École et Enseignant(e), titre « FICHE PRATIQUE DE … », tableau Thème / Séquence / Séance / Support /
// Matériel / Documents | Classe / Durée / Semaine / Date / Fiche N°, CONTENUS en liste, (TEXTE DE LA DICTÉE), DÉROULEMENT en
// 4 colonnes avec bandeaux PRÉSENTATION / DÉVELOPPEMENT / ÉVALUATION (lecture : colonne « Je fais / Nous faisons / Tu fais »).
// Maths (bleu) : DRENA / IEPP / ÉCOLE, « MATHÉMATIQUES – CE2 », bandeau de la séance (acquisition ou renforcement), même suite.
// Seule la forme du modèle est reprise ; le texte vient de l'IA. Semaine et date vides : le maître les écrit au stylo.
if (!document.getElementById("bqCe2Style")) document.head.insertAdjacentHTML("beforeend", `<style id="bqCe2Style">
.c2 { --c2:#1f7a3a; --c2c:#e6f2e9; font: 10pt 'Fiche Calibri', Calibri, Carlito, sans-serif; color:#000 }
.c2.c2m { --c2:#1d4f91; --c2c:#e5edf8 }
.cp-titre { text-align:center; color:var(--c2); font-weight:700; font-size:16pt; letter-spacing:.5px; margin:2mm 0 3mm }
.cp table { width:100%; border-collapse:collapse; table-layout:fixed }
.cp-info th, .cp-info td { border:1px solid #000; padding:1mm 1.5mm; text-align:left; vertical-align:top; font-size:9.5pt }
.cp-info th { font-weight:700 } .cp-info td.cp-vide { border-top:0; border-bottom:0 }
.cp-h { text-align:center; color:var(--c2); font-weight:700; font-size:10.5pt; margin:4mm 0 1.5mm } .cp-h.cp-grand { font-size:14pt }
.cp-hab th, .cp-hab td { border:1px solid #000; padding:.8mm 1.5mm; text-align:left; vertical-align:top }
.cp-hab th { background:var(--c2c); text-align:center }
.cp-band { background:var(--c2c); color:var(--c2); text-align:center; font-weight:700; font-size:11pt; padding:1mm; margin-top:4mm }
.cp-sit { padding:1.5mm 0; text-align:justify; line-height:1.4 }
.cp-der th, .cp-der td { border:1px solid #000; padding:1mm 1.5mm; vertical-align:top; text-align:left }
.cp-der thead th { background:var(--c2c); text-align:center; font-size:8.5pt }
.cp-der tr.cp-part td { background:var(--c2); color:#fff; text-align:center; font-weight:700 }
.cp-der tr.cp-et td { background:var(--c2c); font-weight:700; text-align:center }
.cp-der td.cp-mo, .cp-der td.cp-ph { color:var(--c2); font-weight:700 } .cp-der td.cp-mo { text-align:center; vertical-align:middle }
.cp-der td.cp-st { text-align:center; font-weight:700 }
.c2-rep { display:flex; justify-content:space-between; gap:4mm; font-size:9pt; margin-bottom:2mm }
.c2-rep b { display:block; font-size:10pt } .c2-rep i { display:block }
.c2-no { border:1.5pt solid var(--c2); color:var(--c2); font-weight:700; padding:1.5mm 3mm; white-space:nowrap; align-self:flex-start }
.c2-ec { font-size:9.5pt; margin-bottom:2mm } .c2-ec span { display:inline-block; min-width:45%; border-bottom:.75pt dotted #000; margin-right:3mm }
.c2-titre { background:var(--c2); color:#fff; text-align:center; font-weight:700; font-size:12.5pt; padding:2mm; text-transform:uppercase; letter-spacing:.3pt; margin-bottom:2.5mm }
.c2-titre small { display:block; font-size:10pt; font-weight:400; text-transform:none }
.c2 table { width:100%; border-collapse:collapse; table-layout:fixed; margin-bottom:2.5mm }
.c2 th, .c2 td { border:.75pt solid #000; padding:1.2mm 1.5mm; vertical-align:top; text-align:left; overflow-wrap:anywhere }
.c2-info th { background:var(--c2c); color:var(--c2); font-weight:700; width:16% }
.c2-h { color:var(--c2); font-weight:700; font-size:11pt; margin:2.5mm 0 1.5mm; border-bottom:1pt solid var(--c2); break-after:avoid }
.c2-cont { margin:0 0 2mm 5mm; padding:0 } .c2-cont li { margin:.5mm 0 }
.c2-dictee { border:.75pt solid var(--c2); padding:2mm 3mm; margin-bottom:2mm; line-height:1.5 }
.c2-der thead th { background:var(--c2); color:#fff; font-size:8.5pt; text-align:center; vertical-align:middle }
.c2-der .c2-band td { background:var(--c2c); color:var(--c2); font-weight:700; text-transform:uppercase }
.c2-der td.c2-ph { font-weight:700 } .c2-der td.c2-st, .c2-der td.c2-mo { text-align:center; font-weight:700 }
.c2.ca { --c2:#C00000; --c2c:#eef3e6 }
.ca-ident th, .ca-ident td { font-size:9pt; padding:.8mm 1.5mm } .ca-ident th { background:#f2f2f2; width:14% }
.ca-titre { border:1.5pt solid #000; box-shadow:1.5mm 1.5mm 0 #999; width:70%; margin:1mm auto 3mm; text-align:center; font-weight:700; font-size:14pt; padding:1.5mm; letter-spacing:.5pt }
.c2.ca .c2-info th { background:transparent; color:#000; text-decoration:underline; text-transform:uppercase; font-size:9pt }
.c2.ca .c2-h { text-align:center; border:0; background:var(--c2c); text-decoration:underline; padding:.8mm }
.ca-hab thead th { text-align:center; background:#f2f2f2 } .ca-hab td.ca-h { text-align:center }
.ca-sit { margin:0 0 2mm; line-height:1.45 }
.c2.ca .c2-der thead th { background:#eef3e6; color:#000 }
.ca-ph { text-align:center } .ca-part { display:block; color:#C00000; text-decoration:underline; margin-bottom:1mm } .ca-et { display:block; margin:.5mm 0 }
.c2-pied { display:flex; justify-content:space-between; font-size:8pt; color:#555; border-top:.75pt solid var(--c2); padding-top:1mm; margin-top:2mm }
</style>`);

// Fiches APC de la banque : forme des « fiches APC recadrées » du CM1 (titre encadré, Compétence / Thème / Leçon / Séance n/N /
// Support / Matériel / Documentation | Cours / Durée / Semaine / Date / N° fiche, tableau des habiletés et contenus, situation
// d'apprentissage, déroulement ÉTAPES | ACTIVITÉS - MAÎTRE | S.P | ACTIVITÉS-ÉLÈVES en I- Présentation, II- Développement,
// III- Évaluation avec étapes numérotées). Identité du maître gardée en haut (règle du 23/12/2026). Seule la forme est reprise.
function bqFicheApc(d, f) {
  const niv = niveauClasse(d), a = f.apcBq, t = (x) => esc(x || "").replace(/\n/g, "<br>");
  const idt = identiteFiche(d), u = state.user || {};
  const nomEns = (typeof nomFichesActuel === "function" && nomFichesActuel()) || d.enseignant || u.name || "";
  const hab = f.habiletes.filter((x) => (x.h || "").trim() || (x.c || "").trim());
  const lignes = f.deroulement.filter((x) => (x.phase || "").trim() || (x.ens || "").trim() || (x.elev || "").trim());
  const PARTIES = [["présentation", "I- PRÉSENTATION"], ["développement", "II- DÉVELOPPEMENT"], ["évaluation", "III- ÉVALUATION"]];
  let corps = "", cour = "", num = 0, avant = null;
  for (const x of lignes) {
    const p = (x.phase || "").split(/\s+[–-]\s+/), pa = PARTIES.find(([q]) => p[0].trim().toLowerCase() === q);
    const et = pa ? p.slice(1).join(" – ") : x.phase || "";
    let cell = "";
    if (pa && pa[0] !== cour) { cour = pa[0]; num = 0; avant = null; cell = `<b class="ca-part">${pa[1]}</b>`; }
    if (et && et !== avant) { num++; cell += `<span class="ca-et">${num}- ${t(et)}</span>`; }
    avant = et;
    corps += `<tr><td class="ca-ph">${cell}</td><td>${t(x.ens)}</td><td class="c2-st">${t(x.strat)}</td><td>${t(x.elev)}${typeof lcIllus === "function" ? lcIllus(x.ill) : ""}</td></tr>`;
  }
  const sea = a.total > 1 ? `Séance ${a.seance}/${a.total}` : "Séance";
  const g = [["Compétence", t(lcCompetence(d, f))], ["Thème", t(lcTheme(d, f))], ["Leçon", t(lcLecon(d, f))], ...(a.titre ? [["Titre", `<b>${t(a.titre)}</b>`]] : []), [sea, t(a.nom)], ["Support", t(f.support)],
    ["Matériel", t(lcMateriel(f))], ["Documentation", t(f.documentation)]];
  const dr = [["Cours", esc(niv)], ["Durée", t(f.duree)], ["Semaine", ""], ["Date", ""], ["N° fiche", ""]];
  const info = g.map((x, k) => `<tr><th>${x[0]}</th><td>${x[1]}</td>${dr[k] ? `<th>${dr[k][0]}</th><td>${dr[k][1]}</td>` : "<th></th><td></td>"}</tr>`).join("");
  return `<div class="c2 ca">
    <table class="ca-ident"><tr><th>DRENA</th><td>${esc(idt.drena)}</td><th>IEPP</th><td>${esc(idt.iepp)}</td></tr>
      <tr><th>École</th><td>${esc(idt.ecole)}</td><th>Enseignant(e)</th><td>${esc(nomEns)}</td></tr>
      <tr><th>Secteur</th><td>${esc(idt.secteur)}</td><th>Classe</th><td>${esc(d.classe || niv || "")}</td></tr></table>
    <div class="ca-titre">${esc(lcNomDisc(niv, f.discipline).toUpperCase())} ${esc(niv)}</div>
    <table class="c2-info"><colgroup><col style="width:17%"><col style="width:53%"><col style="width:13%"><col style="width:17%"></colgroup>${info}</table>
    <div class="c2-h">TABLEAU DES HABILETÉS ET CONTENUS</div>
    <table class="ca-hab"><colgroup><col style="width:22%"><col></colgroup><thead><tr><th>HABILETÉS</th><th>CONTENUS</th></tr></thead>
      <tbody>${(hab.length ? hab : [{}, {}, {}]).map((x) => `<tr><td class="ca-h">${t(x.h)}</td><td>${t(x.c)}</td></tr>`).join("")}</tbody></table>
    <div class="c2-h">SITUATION D'APPRENTISSAGE</div><p class="ca-sit">${t(f.situation)}</p>
    <div class="c2-h">DÉROULEMENT</div>
    <table class="c2-der"><colgroup><col style="width:18%"><col style="width:37%"><col style="width:7%"><col style="width:38%"></colgroup>
      <thead><tr><th>ÉTAPES</th><th>ACTIVITÉS - MAÎTRE</th><th>S.P</th><th>ACTIVITÉS-ÉLÈVES</th></tr></thead><tbody>${corps}</tbody></table>
    <div class="c2-pied"><span>FICHE APC – ${esc(lcNomDisc(niv, f.discipline))} ${esc(niv)}</span><span>${esc(idt.ecole)}</span></div></div>`;
}
const BQ_C2_DISC = { lecture: "Lecture", eo: "Expression orale", poesie: "Poésie", ecriture: "Écriture", et2: "Exploitation de texte", et1: "Dictée préparée" };
// CP1 et CP2 (demande du propriétaire, 31/12/2026) : forme des fiches PNAPAS du CP qu'il a envoyées (lecture et maths du CP1) :
// titre de la discipline, tableau Leçon / Séance / Matériels / Documents | Date / Niveau / Semaine / Durée, tableau des habiletés
// et contenus, situation d'apprentissage, déroulement par étapes (Je fais, Nous faisons, Tu fais). La forme seulement, aucun texte
// des fiches n'est repris. Couleurs du CE1 et du CE2 : vert pour le français, bleu pour les maths.
const BQ_CP_DISC = { lecture: "Lecture", eo: "Expression orale", ee: "Expression écrite", poesie: "Poésie", ecriture: "Écriture", et1: "Exploitation de texte", et2: "Exploitation de texte", maths: "Mathématiques" };
function bqFicheCp(d, f) {
  const e = f.ce2, m = !!e.maths, t = (x) => esc(x || "").replace(/\n/g, "<br>");
  const idt = identiteFiche(d), u = state.user || {};
  const nomEns = (typeof nomFichesActuel === "function" && nomFichesActuel()) || d.enseignant || u.name || "";
  const lignes = f.deroulement.filter((x) => (x.phase || "").trim() || (x.ens || "").trim() || (x.elev || "").trim());
  const mod = lignes.some((x) => (x.mod || "").trim());
  const PARTIES = ["présentation", "développement", "évaluation"];
  let corps = "", cour = "", avant = null, no = 0;
  for (const x of lignes) {
    const p = (x.phase || "").split(/\s+[–-]\s+/), pa = PARTIES.find((q) => p[0].trim().toLowerCase().replace(/^[ivx]+\.\s*/, "") === q);
    const et = pa ? p.slice(1).join(" – ") : x.phase || "";
    if (pa && pa !== cour) { cour = pa; avant = null; corps += `<tr class="cp-part"><td colspan="4">${esc(pa.toUpperCase())}</td></tr>`; }
    const nouvelle = et !== avant; avant = et;
    if (mod && nouvelle && et) corps += `<tr class="cp-et"><td>Étape ${++no}</td><td colspan="3">${t(et)}</td></tr>`;
    const c1 = mod ? `<td class="cp-mo">${t(x.mod)}</td>` : `<td class="cp-ph">${nouvelle ? t(et) : ""}</td>`;
    corps += `<tr>${c1}<td>${t(x.ens)}</td><td class="cp-st">${t(x.strat)}</td><td>${t(x.elev)}${typeof lcIllus === "function" ? lcIllus(x.ill) : ""}</td></tr>`;
  }
  const g = [...((f.competence || "").trim() ? [["Compétence", t(f.competence)]] : []), ...((f.theme || "").trim() ? [["Thème", t(f.theme)]] : []),
    ["Leçon", t(e.sequence)], ["Séance", t(m ? e.seance : e.seance === "Séance unique" ? e.seance : "Séance " + e.seance)], ...((f.support || "").trim() ? [["Support", t(f.support)]] : []),
    [m ? "Matériels / Outils" : "Matériels", t(lcMateriel(f))], [m ? "Documentation" : "Documents", t(f.documentation)]];
  const dr = [["Date", ""], ["Niveau", esc(e.classe)], ["Semaine", ""], ["Durée", t(f.duree)], ["Fiche N°", esc(e.ficheNo)]];
  const info = Array.from({ length: Math.max(g.length, dr.length) }, (_, k) => `<tr>${g[k] ? `<th>${g[k][0]}</th><td>${g[k][1]}</td>` : "<th></th><td></td>"}<td class="cp-vide"></td>${dr[k] ? `<th>${dr[k][0]}</th><td>${dr[k][1]}</td>` : "<th></th><td></td>"}</tr>`).join("");
  const hab = f.habiletes.filter((x) => (x.h || "").trim() || (x.c || "").trim());
  return `<div class="c2 cp${m ? " c2m" : ""}">
    <div class="c2-ec"><span>École : ${esc(idt.ecole)}</span><span>Enseignant(e) : ${esc(nomEns)}</span></div>
    <div class="cp-titre">${esc((BQ_CP_DISC[f.discipline] || e.titre || "").toUpperCase())}</div>
    <table class="cp-info"><colgroup><col style="width:17%"><col style="width:50%"><col style="width:2%"><col style="width:13%"><col style="width:18%"></colgroup>${info}</table>
    <div class="cp-h">TABLEAU DES HABILETÉS ET CONTENUS</div>
    <table class="cp-hab"><colgroup><col style="width:24%"><col style="width:76%"></colgroup><thead><tr><th>Habiletés</th><th>Contenus</th></tr></thead>
      <tbody>${(hab.length ? hab : [{ h: "", c: "" }]).map((x) => `<tr><td>${t(x.h) || "&nbsp;"}</td><td>${t(x.c)}</td></tr>`).join("")}</tbody></table>
    ${e.dictee ? `<div class="cp-band">Texte de la dictée</div>` : `<div class="cp-band">Situation d'apprentissage</div>`}<div class="cp-sit">${t(f.situation)}</div>
    <div class="cp-h cp-grand">DÉROULEMENT</div>
    <table class="cp-der"><colgroup><col style="width:16%"><col style="width:37%"><col style="width:8%"><col style="width:39%"></colgroup>
      <thead><tr><th>${m && !mod ? "PLAN DU COURS" : "PHASES / ÉTAPES"}</th><th>ACTIVITÉS DU MAÎTRE</th><th>ST. PÉD</th><th>ACTIVITÉS DES ÉLÈVES</th></tr></thead>
      <tbody>${corps}</tbody></table>
    <div class="c2-pied"><span>${esc(BQ_CP_DISC[f.discipline] || "")} ${esc(e.classe)} • PNAPAS</span><span>Fiche N° ${esc(e.ficheNo)}</span></div></div>`;
}
function bqFicheCe2(d, f) {
  if (/^CP/.test(f.ce2.classe || "")) return bqFicheCp(d, f);
  const e = f.ce2, m = !!e.maths, t = (x) => esc(x || "").replace(/\n/g, "<br>");
  const idt = identiteFiche(d), u = state.user || {};
  const nomEns = (typeof nomFichesActuel === "function" && nomFichesActuel()) || d.enseignant || u.name || "";
  const cont = f.habiletes.map((x) => [x.h, x.c].filter((y) => (y || "").trim()).join(" ")).filter(Boolean);
  // Grandes parties en bandeau ; la mise en situation, si l'IA l'a écrite à part, devient la première étape de la présentation
  const lignes = f.deroulement.filter((x) => (x.phase || "").trim() || (x.ens || "").trim() || (x.elev || "").trim());
  if (!e.dictee && (f.situation || "").trim() && !lignes.some((x) => /situation/i.test(x.phase || "")))
    // après les étapes de la présentation (rappel, calcul mental, prérequis), comme sur le modèle
  { const k = lignes.findIndex((x) => !/^\s*(I\.\s*)?pr[ée]sentation/i.test(x.phase || ""));
    lignes.splice(k === -1 ? lignes.length : k, 0, { phase: "Présentation – Mise en situation", ens: f.situation, strat: "TC", elev: "" }); }
  const mod = lignes.some((x) => x.mod), nc = mod ? 5 : 4;
  const PARTIES = ["présentation", "développement", "évaluation"];
  let corps = "", cour = "", avant = null;
  for (const x of lignes) {
    const p = (x.phase || "").split(/\s+[–-]\s+/), pa = PARTIES.find((q) => p[0].trim().toLowerCase().replace(/^[ivx]+\.\s*/, "") === q);
    const et = pa ? p.slice(1).join(" – ") : x.phase || "";
    if (pa && pa !== cour) { cour = pa; avant = null; corps += `<tr class="c2-band"><td colspan="${nc}">▪ ${esc(pa)}</td></tr>`; }
    const nom = et === avant ? "" : et; avant = et;
    corps += `<tr><td class="c2-ph">${t(nom)}</td>${mod ? `<td class="c2-mo">${esc(x.mod || "")}</td>` : ""}<td>${t(x.ens)}</td><td class="c2-st">${t(x.strat)}</td><td>${t(x.elev)}${typeof lcIllus === "function" ? lcIllus(x.ill) : ""}</td></tr>`;
  }
  const col = mod ? [15, 10, 32, 11, 32] : [17, 36, 11, 36];
  const tete = m
    ? `<div class="c2-rep"><span><b>DRENA : ${esc(idt.drena)}</b><b>IEPP : ${esc(idt.iepp)}</b><b>ÉCOLE : ${esc(idt.ecole)}</b></span>
        <span style="text-align:center"><b>MATHÉMATIQUES – ${esc(e.classe || "CE2")}</b><i>Année scolaire 2026-2027</i><i>Maître : ${esc(nomEns)}</i></span><span class="c2-no">FICHE N° ${esc(e.ficheNo)}</span></div>
      <div class="c2-titre">${esc(e.titre)}<small>${esc(e.sequence)}</small></div>`
    : `<div class="c2-rep"><span><b>RÉPUBLIQUE DE CÔTE D'IVOIRE</b><i>Union – Discipline – Travail</i><i>Ministère de l'Éducation nationale</i></span><span class="c2-no">FICHE N° ${esc(e.ficheNo)}</span></div>
      <div class="c2-ec"><span>École : ${esc(idt.ecole)}</span><span>Enseignant(e) : ${esc(nomEns)}</span></div>
      <div class="c2-titre">${esc(e.titre)}</div>`;
  const g = m ? [["Thème", t(e.theme)], ["Séquence", t(e.sequence)], ["Séance", t(e.seance)], ["Matériel / Outil", t(lcMateriel(f))], ["Documentation", t(f.documentation)]]
    : [["Thème", e.theme ? `<b>${t(e.theme)}</b>${e.themeNom ? " : " + t(e.themeNom) : ""}` : ""], ...(/^CP/.test(e.classe || "") && (f.competence || "").trim() ? [["Compétence", t(f.competence)]] : []), [e.sequenceNo, t(e.sequence)], [e.seanceNo || "Séance", t(e.seance)],
      ["Support(s)", t(f.support)], ["Matériel", t(lcMateriel(f))], ["Documents", t(f.documentation)]];
  const dr = [["Classe", esc(e.classe || "CE2")], ["Durée", t(f.duree)], ["Semaine", ""], ["Date", ""], ["Fiche N°", esc(e.ficheNo)]];
  const info = Array.from({ length: Math.max(g.length, dr.length) }, (_, k) => `<tr>${g[k] ? `<th>${g[k][0]}</th><td>${g[k][1]}</td>` : "<th></th><td></td>"}${dr[k] ? `<th>${dr[k][0]}</th><td>${dr[k][1]}</td>` : "<th></th><td></td>"}</tr>`).join("");
  return `<div class="c2${m ? " c2m" : ""}">${tete}
    <table class="c2-info"><colgroup><col style="width:17%"><col style="width:51%"><col style="width:14%"><col style="width:18%"></colgroup>${info}</table>
    <div class="c2-h">CONTENUS</div><ul class="c2-cont">${(cont.length ? cont : ["", ""]).map((x) => `<li>${t(x) || "&nbsp;"}</li>`).join("")}</ul>
    ${e.dictee ? `<div class="c2-h">TEXTE DE LA DICTÉE</div><div class="c2-dictee">${t(f.situation)}</div>` : ""}
    <div class="c2-h">DÉROULEMENT</div>
    <table class="c2-der"><colgroup>${col.map((w) => `<col style="width:${w}%">`).join("")}</colgroup>
      <thead><tr><th>PHASES / ÉTAPES</th>${mod ? "<th>MODALITÉ</th>" : ""}<th>ACTIVITÉS DE L'ENSEIGNANT.E</th><th>STRATÉGIES PÉDAG.</th><th>ACTIVITÉS DES APPRENANT.E.S</th></tr></thead>
      <tbody>${corps}</tbody></table>
    <div class="c2-pied"><span>${m ? "Mathématiques " + esc(e.classe || "CE2") : "Fiches pratiques – Français " + esc(e.classe || "CE2") + " – " + esc((e.classe && e.classe !== "CE2" ? { ...BQ_C2_DISC, ee: "Expression écrite", et1: "Exploitation de texte" } : BQ_C2_DISC)[f.discipline] || "")} • PNAPAS</span><span>Fiche N° ${esc(e.ficheNo)}</span></div></div>`;
}
