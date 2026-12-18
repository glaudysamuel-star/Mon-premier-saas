// Fichéo — espace du service examens et concours de l'inspection (IEPP).
// Situations de la circonscription, remplies au fur et à mesure par les directeurs et les enseignants dans Fichéo :
// effectifs par classe et par école (primaire public, primaire privé, préscolaire, récapitulatif), évaluations, CEPE.
// Les écoles absentes de Fichéo peuvent être saisies à la main par le service. Tout est décidé par le serveur (src/examens.js).
// Utilise les fonctions communes de app.js, ecole.js et iepp.js ($, ic, esc, api, toast, setView, tauxFr, pluriel, pct, tuileIepp…).
"use strict";

const EX_PRESCO = [["PS", "Petite Section"], ["MS", "Moyenne Section"], ["GS", "Grande Section"]];
const EX_TYPES = [["public", "publique", "PUBLIQUES", "PUBLIQUE"], ["prive", "privée", "PRIVEES", "PRIVEE"]];
const exCache = { annee: null, r: null };
const exZero = () => ({ G: 0, F: 0, T: 0 });
const exAjout = (a, b) => { if (b) for (const s of ["G", "F", "T"]) a[s] += b[s] || 0; return a; };
const exSomme = (e, niveaux) => niveaux.reduce((t, n) => exAjout(t, e.effectifs?.[n]), exZero());
const exPrimaire = (e) => exSomme(e, NIVEAUX), exPresco = (e) => exSomme(e, EX_PRESCO.map((x) => x[0]));
const exTete = (href = "#/iepp", nom = "Mon inspection") => `<a href="${href}" class="btn btn-text back">${ic("back")} ${nom}</a>`;
const exMaj = (t) => esc(String(t || "").toUpperCase());
const exCellsGFT = (x, vide) => (vide ? "<td></td><td></td><td></td>" : `<td>${x.G}</td><td>${x.F}</td><td class="ex-t">${x.T}</td>`);
const exParType = (r, k) => r.ecoles.filter((e) => e.type === k);

function routeExamens(hash) {
  if (hash === "#/iepp/examens") { renderExamens(); return true; }
  const v = hash.match(/^#\/iepp\/examens\/(effectifs|evaluations|cepe|saisies)$/);
  if (v) { renderExamensVue(v[1]); return true; }
  const f = hash.match(/^#\/iepp\/examens\/fiche\/(effectifs|cepe|eval-[1-4])$/);
  if (f) { renderExamensFiche(f[1]); return true; }
  const s = hash.match(/^#\/iepp\/examens\/saisie\/(nouvelle|xe_[a-f0-9]{20})$/);
  if (s) { renderExamensSaisie(s[1]); return true; }
  return false;
}

async function chargerExamens(ici, retour, force) {
  if (!force && exCache.r && Date.now() - exCache.le < 60_000) return exCache.r;
  if (!navigator.onLine) { setView(`${retour}<div class="alert alert-info">${MSG_HORS_LIGNE_IEPP}</div>`); return null; }
  setView(`${retour}<div class="spinner" aria-label="Chargement"></div>`);
  try {
    const r = await api("/api/iepp/examens" + (exCache.annee ? `?annee=${encodeURIComponent(exCache.annee)}` : ""));
    exCache.r = r; exCache.le = Date.now(); exCache.annee = r.annee;
    return location.hash === ici ? r : null;
  } catch (e) {
    if (location.hash === ici) setView(`${retour}<div class="alert ${e.status === 403 ? "alert-info" : "alert-error"}">${esc(e.message || "Vérifiez votre connexion puis réessayez.")}</div>
      ${e.formule ? `<a class="btn btn-ghost btn-block" href="#/iepp">Mon inspection</a>` : ""}`);
    return null;
  }
}
const exOublier = () => { exCache.r = null; };

// ---------- Accueil de l'espace ----------
async function renderExamens() {
  const retour = exTete();
  const r = await chargerExamens("#/iepp/examens", retour, true);
  if (!r) return;
  const pub = exParType(r, "public"), pri = exParType(r, "prive"), sans = r.ecoles.filter((e) => e.source === "ficheo" && !e.type);
  const attente = r.ecoles.filter((e) => !e.verifiee), saisies = r.ecoles.filter((e) => e.source === "saisie");
  const tot = (l, f) => l.reduce((t, e) => exAjout(t, f(e)), exZero());
  const tPub = tot(pub, exPrimaire), tPri = tot(pri, exPrimaire), tPs = tot([...pub, ...pri], exPresco);
  const carte = (href, badge, icone, titre, texte, id) => `<a class="card class-card" href="${href}" id="${id}"><span class="badge ${badge}">${ic(icone)}</span>
    <span class="grow"><h2>${titre}</h2><span class="muted">${texte}</span></span>${ic("chev", "ic chev")}</a>`;
  setView(`${retour}<div class="page-head"><div><p class="muted">Inspection ${esc(r.etablissement.nom)}</p><h1>Examens et concours</h1></div></div>
    <p class="muted small" style="margin:-6px 4px 14px">Année ${esc(r.annee)}. Les chiffres se remplissent au fur et à mesure que directeurs et enseignants travaillent dans Fichéo. Aucun nom d’élève.</p>
    <div class="tb-tuiles tb-tuiles-2">${tuileIepp("Primaire public", tPub.T, `${tPub.G} G · ${tPub.F} F`)}${tuileIepp("Primaire privé", tPri.T, `${tPri.G} G · ${tPri.F} F`)}${tuileIepp("Préscolaire", tPs.T, `${tPs.G} G · ${tPs.F} F`)}${tuileIepp("Écoles", r.ecoles.length - attente.length, `dont ${saisies.length} saisie${saisies.length > 1 ? "s" : ""} à la main`)}</div>
    ${attente.length ? `<div class="alert alert-info"><b>${pluriel(attente.length, "école pas encore vérifiée", "écoles pas encore vérifiées")}</b> Leurs chiffres s’ajoutent quand 2 enseignants ont rejoint l’école et que le secteur est reconnu.</div>` : ""}
    ${sans.length ? `<div class="alert alert-warning" id="alerteSansType"><b>Type d’école non précisé :</b> ${sans.map((e) => esc(e.nom)).join(", ")}. Le directeur l’indique dans Mon compte (publique ou privée) ; en attendant, ces écoles ne sont pas dans les situations.</div>` : ""}
    ${carte("#/iepp/examens/effectifs", "mango", "users", "Effectifs par classe et par école", "Primaire public, primaire privé, préscolaire et récapitulatif, prêts à imprimer.", "carteExEffectifs")}
    ${carte("#/iepp/examens/evaluations", "", "chart", "Résultats des évaluations", "Présents, admis et taux par niveau et par école, garçons et filles.", "carteExEval")}
    ${carte("#/iepp/examens/cepe", "orange", "check", "CEPE", "Inscrits, présents, admis et taux par école, d’après les décisions de fin d’année du CM2.", "carteExCepe")}
    ${carte("#/iepp/examens/saisies", "", "edit", "Écoles saisies à la main", "Pour une école qui n’utilise pas encore Fichéo : tapez ses effectifs (et son CEPE).", "carteExSaisies")}`);
}

// ---------- Vues ----------
const exChips = (liste, actif, attr) => `<div class="tb-chips" role="group">${liste.map(([k, nom]) => `<button type="button" class="tb-chip petit ${k === actif ? "on" : ""}" ${attr}="${k}">${nom}</button>`).join("")}</div>`;
let exOnglet = "public", exEval = 1;
async function renderExamensVue(vue) {
  const ici = `#/iepp/examens/${vue}`, retour = exTete("#/iepp/examens", "Examens et concours");
  const r = await chargerExamens(ici, retour);
  if (!r) return;
  const titre = { effectifs: "Effectifs par classe et par école", evaluations: "Résultats des évaluations", cepe: "CEPE", saisies: "Écoles saisies à la main" }[vue];
  const tete = `${retour}<div class="page-head"><div><p class="muted">Année ${esc(r.annee)}</p><h1>${titre}</h1></div></div>`;
  if (vue === "effectifs") {
    const onglets = [["public", "Public"], ["prive", "Privé"], ["presco", "Préscolaire"], ["recap", "Récapitulatif"]];
    const ligne = (e, niv) => { const vide = !e.verifiee;
      return `<tr><td class="nom">${esc(e.nom)}${e.source === "saisie" ? ` <span class="muted small">(saisie)</span>` : ""}${vide ? ` <span class="muted small">(pas encore vérifiée)</span>` : ""}</td>${niv.map((n) => `<td class="num">${vide ? "" : e.effectifs[n]?.T || 0}</td>`).join("")}<td class="num"><b>${vide ? "" : exSomme(e, niv).T}</b></td></tr>`; };
    const table = (liste, niv, noms) => {
      const t = niv.map((n) => liste.reduce((s, e) => s + (e.effectifs?.[n]?.T || 0), 0));
      return `<div class="defile"><table class="tb ex-tb"><thead><tr><th>École</th>${noms.map((n) => `<th>${n}</th>`).join("")}<th>Total</th></tr></thead><tbody>
        ${liste.map((e) => ligne(e, niv)).join("") || `<tr><td colspan="${niv.length + 2}" class="muted small">Aucune école.</td></tr>`}
        <tr class="tot"><td>Total</td>${t.map((v) => `<td class="num">${v}</td>`).join("")}<td class="num">${t.reduce((a, b) => a + b, 0)}</td></tr></tbody></table></div>`;
    };
    let corps;
    if (exOnglet === "recap") {
      const rec = exRecap(r);
      corps = `<div class="defile"><table class="tb ex-tb"><thead><tr><th></th><th>Public</th><th>Privé</th><th>Total</th></tr></thead><tbody>
        ${["presco", "primaire", "total"].map((k) => `<tr class="${k === "total" ? "tot" : ""}"><td>${{ presco: "Préscolaire", primaire: "Primaire", total: "Total général" }[k]}</td>${["public", "prive", "total"].map((t) => `<td class="num">${rec[k][t].T}<span class="muted small"> (${rec[k][t].G} G · ${rec[k][t].F} F)</span></td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
    } else if (exOnglet === "presco") {
      const avec = (k) => exParType(r, k).filter((e) => e.verifiee && exPresco(e).T);
      corps = EX_TYPES.map(([k, , , nom]) => `<div class="card"><b class="card-t">Préscolaire ${nom.toLowerCase()}</b>${table(avec(k), EX_PRESCO.map((x) => x[0]), ["PS", "MS", "GS"])}</div>`).join("");
    } else {
      const l = exParType(r, exOnglet).filter((e) => !e.verifiee || exPrimaire(e).T || !exPresco(e).T);
      corps = `<div class="card">${table(l, NIVEAUX, NIVEAUX)}<p class="muted small" style="margin-top:6px">Garçons et filles de chaque niveau : sur la fiche à imprimer.</p></div>`;
    }
    setView(`${tete}${exChips(onglets, exOnglet, "data-onglet")}${corps}
      <a class="btn btn-accent btn-block" href="#/iepp/examens/fiche/effectifs" id="ficheExEffectifs">${ic("print")} Fiche « Effectif par classe et par école »</a>
      <p class="muted small" style="margin:8px 4px 18px">La fiche reprend le modèle de l’inspection : primaire public, primaire privé, préscolaire et récapitulatif (A4 paysage).</p>`);
    view.querySelectorAll("[data-onglet]").forEach((b) => b.onclick = () => { exOnglet = b.dataset.onglet; renderExamensVue("effectifs"); });
    return;
  }
  if (vue === "evaluations") {
    const k = exEval, tot = exTotEval(r.ecoles.filter((e) => e.type), k);
    const ligneSexe = (x) => `<span class="muted small">Garçons ${x.G.admis}/${x.G.presents} (${tauxFr(x.G.admis, x.G.presents)}) · Filles ${x.F.admis}/${x.F.presents} (${tauxFr(x.F.admis, x.F.presents)})</span>`;
    const parNiv = NIVEAUX.filter((n) => tot.niveaux[n].T.presents).map((n) => `<div class="card tb-niveau"><div class="tb-niv-tete"><h2>${n}${n === "CM2" && k >= 3 ? ` <span class="muted small">examen blanc ${k - 2}</span>` : ""}</h2><span class="muted small">${pluriel(tot.niveaux[n].ecoles, "école")}</span></div>
      <p class="small">Admis ${tot.niveaux[n].T.admis}/${tot.niveaux[n].T.presents} (<b>${tauxFr(tot.niveaux[n].T.admis, tot.niveaux[n].T.presents)}</b>)</p>${ligneSexe(tot.niveaux[n])}</div>`).join("");
    const ecoles = r.ecoles.filter((e) => e.type && e.evaluations?.[k]).map((e) => { const x = exTotEcole(e, k);
      return `<div class="tb-classe"><div class="grow"><b>${esc(e.nom)}</b> <span class="muted small">${EX_TYPES.find((t) => t[0] === e.type)[1]}</span><div class="small">admis ${x.T.admis}/${x.T.presents}</div></div><div class="tb-taux"><b class="num">${tauxFr(x.T.admis, x.T.presents)}</b></div></div>`; }).join("");
    setView(`${tete}${exChips([1, 2, 3, 4].map((x) => [x, `Évaluation ${x}`]), k, "data-eval")}
      ${tot.T.presents ? `<div class="card tb-ecole"><b class="card-t">Circonscription</b><p class="tb-grand"><b class="num">${tauxFr(tot.T.admis, tot.T.presents)}</b> d’admis</p>
        <p class="small">${pluriel(tot.T.admis, "admis", "admis")} sur ${pluriel(tot.T.presents, "élève composé", "élèves composés")}</p>${ligneSexe(tot)}</div>${parNiv}
        <div class="card"><b class="card-t">Par école</b>${ecoles}</div>`
      : `<div class="alert alert-info">Pas encore de notes saisies pour l’évaluation ${k}.</div>`}
      <a class="btn btn-accent btn-block" href="#/iepp/examens/fiche/eval-${k}" id="ficheExEval">${ic("print")} Fiche « Résultats de l’évaluation ${k} par école »</a>
      <p class="muted small" style="margin:8px 4px 18px">Taux = admis ÷ élèves composés. Au CM2, les évaluations 3 et 4 sont les examens blancs.</p>`);
    view.querySelectorAll("[data-eval]").forEach((b) => b.onclick = () => { exEval = +b.dataset.eval; renderExamensVue("evaluations"); });
    return;
  }
  if (vue === "cepe") {
    const liste = r.ecoles.filter((e) => e.type && e.cepe), t = exTotCepe(liste);
    const ligne = (e) => `<div class="tb-classe"><div class="grow"><b>${esc(e.nom)}</b> <span class="muted small">${EX_TYPES.find((x) => x[0] === e.type)[1]}${e.source === "saisie" ? " · saisie" : ""}</span>
      <div class="small">Inscrits ${e.cepe.T.inscrits} · présents ${e.cepe.T.presents} · admis ${e.cepe.T.admis}${e.cepe.T.nonDecides ? ` <span class="txt-accent">· ${e.cepe.T.nonDecides} sans décision</span>` : ""}</div></div>
      <div class="tb-taux"><b class="num">${tauxFr(e.cepe.T.admis, e.cepe.T.presents)}</b></div></div>`;
    setView(`${tete}
      ${liste.length ? `<div class="card tb-ecole"><b class="card-t">Circonscription</b><p class="tb-grand"><b class="num">${tauxFr(t.T.admis, t.T.presents)}</b> d’admis</p>
        <p class="small">${pluriel(t.T.admis, "admis", "admis")} sur ${pluriel(t.T.presents, "présent")} · ${pluriel(t.T.inscrits, "inscrit")}</p>
        <span class="muted small">Garçons ${t.G.admis}/${t.G.presents} (${tauxFr(t.G.admis, t.G.presents)}) · Filles ${t.F.admis}/${t.F.presents} (${tauxFr(t.F.admis, t.F.presents)})</span></div>
        <div class="card"><b class="card-t">Par école</b>${liste.map(ligne).join("")}</div>`
      : `<div class="alert alert-info">Pas encore de résultats du CEPE. Ils s’affichent quand les maîtres de CM2 indiquent, dans Notes et moyennes → Fin d’année, les élèves admis.</div>`}
      <a class="btn btn-accent btn-block" href="#/iepp/examens/fiche/cepe" id="ficheExCepe">${ic("print")} Fiche « Résultats du CEPE par école »</a>
      <p class="muted small" style="margin:8px 4px 18px">Inscrits = élèves de CM2 ; présents = inscrits moins les abandons ; admis = « admis » dans la décision de fin d’année du maître.</p>`);
    return;
  }
  // Écoles saisies à la main
  const saisies = r.ecoles.filter((e) => e.source === "saisie");
  setView(`${tete}<p class="muted small" style="margin:-6px 4px 14px">Pour une école qui n’utilise pas encore Fichéo. Quand elle rejoint Fichéo, retirez-la d’ici pour ne pas la compter deux fois.</p>
    <a class="btn btn-accent btn-block" href="#/iepp/examens/saisie/nouvelle" id="nouvelleSaisie">${ic("plus")} Ajouter une école</a>
    <div class="card" style="margin-top:14px">${saisies.map((e) => `<a class="lst membre" href="#/iepp/examens/saisie/${esc(e.id)}"><div class="grow"><b>${esc(e.nom)}</b>
      <div class="muted small">École ${EX_TYPES.find((x) => x[0] === e.type)[1]} · ${pluriel(exPrimaire(e).T + exPresco(e).T, "élève")}${e.cepe ? " · CEPE" : ""}${e.auteur ? ` · par ${esc(e.auteur)}` : ""}</div></div>${ic("chev", "ic chev")}</a>`).join("")
      || `<p class="muted small">Aucune école saisie à la main.</p>`}</div>`);
}

// ---------- Totaux ----------
function exRecap(r) {
  const out = {};
  for (const [k, f] of [["presco", exPresco], ["primaire", exPrimaire]]) {
    out[k] = { public: exZero(), prive: exZero(), total: exZero() };
    for (const e of r.ecoles) if (e.type && e.verifiee) { const x = f(e); exAjout(out[k][e.type], x); exAjout(out[k].total, x); }
  }
  out.total = Object.fromEntries(["public", "prive", "total"].map((t) => [t, exAjout(exAjout(exZero(), out.presco[t]), out.primaire[t])]));
  return out;
}
const exZeroPA = () => ({ G: { presents: 0, admis: 0 }, F: { presents: 0, admis: 0 }, T: { presents: 0, admis: 0 } });
const exAjoutPA = (a, b) => { if (b) for (const s of ["G", "F", "T"]) { a[s].presents += b[s].presents; a[s].admis += b[s].admis; } return a; };
const exTotEcole = (e, k) => Object.values(e.evaluations?.[k] || {}).reduce(exAjoutPA, exZeroPA());
function exTotEval(ecoles, k) {
  const t = exZeroPA(); t.niveaux = Object.fromEntries(NIVEAUX.map((n) => [n, Object.assign(exZeroPA(), { ecoles: 0 })]));
  for (const e of ecoles) for (const [n, x] of Object.entries(e.evaluations?.[k] || {})) { exAjoutPA(t, x); if (t.niveaux[n]) { exAjoutPA(t.niveaux[n], x); t.niveaux[n].ecoles++; } }
  return t;
}
function exTotCepe(liste) {
  const z = () => ({ inscrits: 0, presents: 0, admis: 0 }), t = { G: z(), F: z(), T: z() };
  for (const e of liste) for (const s of ["G", "F", "T"]) for (const k of ["inscrits", "presents", "admis"]) t[s][k] += e.cepe[s][k];
  return t;
}

// ---------- Fiches à imprimer (A4 paysage, modèle de l'inspection) ----------
function exEnTete(r, titre) {
  const n = localStorage.getItem("ficheo:situation") || "";
  return `<div class="ex-head"><p>IEPP ${exMaj(r.etablissement.nom)}</p><p>${titre}</p><p>SITUATION N°${esc(n) || "…"} (${esc(r.annee)})</p></div>`;
}
function ficheExEffectifs(r) {
  const niv = NIVEAUX, cols = 2 + (niv.length + 1) * 3;
  const ligne = (e, i) => { const vide = !e.verifiee;
    return `<tr><td>${i + 1}</td><td class="nom">${esc(e.nom)}${vide ? " *" : ""}</td>${niv.map((n) => exCellsGFT(e.effectifs?.[n] || exZero(), vide)).join("")}${exCellsGFT(exPrimaire(e), vide)}</tr>`; };
  const totLigne = (lib, l, cls = "ex-st") => `<tr class="${cls}"><td colspan="2">${lib}</td>${niv.map((n) => exCellsGFT(l.reduce((t, e) => exAjout(t, e.effectifs?.[n]), exZero()))).join("")}${exCellsGFT(l.reduce((t, e) => exAjout(t, exPrimaire(e)), exZero()))}</tr>`;
  const primaire = (k) => exParType(r, k).filter((e) => !e.verifiee || exPrimaire(e).T || !exPresco(e).T);
  const [pub, pri] = [primaire("public"), primaire("prive")];
  const ok = (l) => l.filter((e) => e.verifiee);
  const tPrim = `<table class="ex-t ex-prim"><colgroup><col class="c-no"><col class="c-ec">${"<col>".repeat(cols - 2)}</colgroup>
    <thead><tr><th rowspan="3">N°</th><th rowspan="3">ECOLES</th>${niv.map((n) => `<th colspan="3">${n}</th>`).join("")}<th colspan="3">EFFECTIF</th></tr>
      <tr>${niv.map(() => `<th colspan="3" class="ex-nb">Nombre de</th>`).join("")}<th colspan="3" class="ex-nb"></th></tr>
      <tr>${niv.map(() => "<th>G</th><th>F</th><th>T</th>").join("")}<th>G</th><th>F</th><th>T</th></tr></thead>
    <tbody><tr class="ex-sec"><td colspan="${cols}">ECOLES PRIMAIRES PUBLIQUES</td></tr>${pub.map(ligne).join("")}${totLigne("TOTAL PRIMAIRE PUBLIQUE", ok(pub))}
      <tr class="ex-sec"><td colspan="${cols}">ECOLES PRIMAIRES PRIVEES</td></tr>${pri.map(ligne).join("")}${totLigne("TOTAL PRIMAIRE PRIVEE", ok(pri))}
      ${totLigne("TOTAL GENERAL PRIMAIRE", [...ok(pub), ...ok(pri)], "ex-gt")}</tbody></table>`;
  const ps = EX_PRESCO.map((x) => x[0]);
  const lignePs = (e, i) => `<tr><td>${i + 1}</td><td class="nom">${esc(e.nom)}</td>${ps.map((n) => exCellsGFT(e.effectifs?.[n] || exZero())).join("")}${exCellsGFT(exPresco(e))}</tr>`;
  const totPs = (lib, l, cls = "ex-st") => `<tr class="${cls}"><td colspan="2">${lib}</td>${ps.map((n) => exCellsGFT(l.reduce((t, e) => exAjout(t, e.effectifs?.[n]), exZero()))).join("")}${exCellsGFT(l.reduce((t, e) => exAjout(t, exPresco(e)), exZero()))}</tr>`;
  const avecPs = (k) => exParType(r, k).filter((e) => e.verifiee && exPresco(e).T);
  const [psPub, psPri] = [avecPs("public"), avecPs("prive")];
  const tPs = `<table class="ex-t ex-ps"><colgroup><col class="c-no"><col class="c-ec">${"<col>".repeat(12)}</colgroup>
    <thead><tr><th rowspan="3">N°</th><th rowspan="3">ECOLES</th>${EX_PRESCO.map(([, nom]) => `<th colspan="3">${nom}</th>`).join("")}<th colspan="3">TOTAL</th></tr>
      <tr>${EX_PRESCO.map(() => `<th colspan="3" class="ex-nb">Nombre de</th>`).join("")}<th colspan="3" class="ex-nb">Nombre de</th></tr>
      <tr>${"<th>G</th><th>F</th><th>T</th>".repeat(4)}</tr></thead>
    <tbody><tr class="ex-sec"><td colspan="14">PUBLIQUE</td></tr>${psPub.map(lignePs).join("")}${totPs("TOTAL PRESCOLAIRE PUBLIQUE", psPub)}
      <tr class="ex-sec"><td colspan="14">PRIVEE</td></tr>${psPri.map(lignePs).join("")}${totPs("TOTAL PRIVEE", psPri)}
      ${totPs("TOTAL PRESCOLAIRE", [...psPub, ...psPri], "ex-gt")}</tbody></table>`;
  const rec = exRecap(r);
  const tRec = `<table class="ex-t ex-rec"><colgroup><col class="c-lib">${"<col>".repeat(9)}</colgroup><thead><tr><th rowspan="2"></th><th colspan="3">PUBLIQUE</th><th colspan="3">PRIVEE</th><th colspan="3">TOTAL</th></tr>
      <tr>${"<th>G</th><th>F</th><th>T</th>".repeat(3)}</tr></thead>
    <tbody>${[["presco", "PRESCOLAIRE"], ["primaire", "PRIMAIRE"], ["total", "TOTAL GENERAL"]].map(([k, lib]) => `<tr class="${k === "total" ? "ex-gt" : ""}"><th class="nom">${lib}</th>${["public", "prive", "total"].map((t) => exCellsGFT(rec[k][t])).join("")}</tr>`).join("")}</tbody></table>`;
  const attente = r.ecoles.filter((e) => !e.verifiee && e.type).length;
  return `${exEnTete(r, "EFFECTIF PAR CLASSE ET PAR ECOLE")}${tPrim}
    ${attente ? `<p class="ex-note">* École pas encore vérifiée dans Fichéo : effectifs à compléter.</p>` : ""}
    <div class="ex-page">${exEnTete(r, "PRESCOLAIRE")}${tPs}</div>
    <div class="ex-page">${exEnTete(r, "RECAPITULATIF")}${tRec}</div>`;
}
function ficheExEval(r, k) {
  const cols = NIVEAUX.length * 3 + 5;
  const cellsPA = (x) => (x && x.T.presents ? `<td>${x.T.presents}</td><td>${x.T.admis}</td><td class="ex-t">${pct(x.T.admis, x.T.presents)}</td>` : "<td></td><td></td><td></td>");
  const ligne = (e, i) => `<tr><td>${i + 1}</td><td class="nom">${esc(e.nom)}</td>${NIVEAUX.map((n) => cellsPA(e.evaluations?.[k]?.[n])).join("")}${cellsPA(exTotEcole(e, k))}</tr>`;
  const tot = (lib, l, cls = "ex-st") => { const t = exTotEval(l, k); return `<tr class="${cls}"><td colspan="2">${lib}</td>${NIVEAUX.map((n) => cellsPA(t.niveaux[n])).join("")}${cellsPA(t)}</tr>`; };
  const avec = (t) => exParType(r, t).filter((e) => e.verifiee && e.source === "ficheo");
  const [pub, pri] = [avec("public"), avec("prive")];
  return `${exEnTete(r, `RESULTATS DE L'EVALUATION N°${k} PAR ECOLE`)}
    <table class="ex-t ex-eval"><colgroup><col class="c-no"><col class="c-ec">${"<col>".repeat(cols - 2)}</colgroup>
    <thead><tr><th rowspan="2">N°</th><th rowspan="2">ECOLES</th>${NIVEAUX.map((n) => `<th colspan="3">${n}${n === "CM2" && k >= 3 ? ` (EX. BLANC ${k - 2})` : ""}</th>`).join("")}<th colspan="3">TOTAL</th></tr>
      <tr>${"<th>Prés.</th><th>Adm.</th><th>%</th>".repeat(NIVEAUX.length + 1)}</tr></thead>
    <tbody><tr class="ex-sec"><td colspan="${cols}">ECOLES PRIMAIRES PUBLIQUES</td></tr>${pub.map(ligne).join("")}${tot("TOTAL PUBLIC", pub)}
      <tr class="ex-sec"><td colspan="${cols}">ECOLES PRIMAIRES PRIVEES</td></tr>${pri.map(ligne).join("")}${tot("TOTAL PRIVE", pri)}
      ${tot("TOTAL GENERAL", [...pub, ...pri], "ex-gt")}</tbody></table>
    <p class="ex-note">Prés. = élèves composés ; Adm. = admis (moyenne au moins égale à la moitié de la note) ; % = admis ÷ composés.</p>`;
}
function ficheExCepe(r) {
  const z = () => ({ inscrits: 0, presents: 0, admis: 0 });
  const cells = (c) => { c = c || { G: z(), F: z(), T: z() };
    return ["inscrits", "presents", "admis"].map((k) => ["G", "F", "T"].map((s) => `<td class="${s === "T" ? "ex-t" : ""}">${c[s][k]}</td>`).join("")).join("")
      + ["G", "F", "T"].map((s) => `<td class="${s === "T" ? "ex-t" : ""}">${c[s].presents ? pct(c[s].admis, c[s].presents) : ""}</td>`).join(""); };
  const ligne = (e, i) => `<tr><td>${i + 1}</td><td class="nom">${esc(e.nom)}</td>${e.cepe ? cells(e.cepe) : `<td colspan="12" class="abs">résultats non saisis</td>`}</tr>`;
  const avec = (t) => exParType(r, t).filter((e) => e.verifiee && (e.cepe || e.effectifs?.CM2?.T));
  const [pub, pri] = [avec("public"), avec("prive")];
  const tot = (lib, l, cls = "ex-st") => `<tr class="${cls}"><td colspan="2">${lib}</td>${cells(exTotCepe(l.filter((e) => e.cepe)))}</tr>`;
  return `${exEnTete(r, "RESULTATS DU CEPE PAR ECOLE")}
    <table class="ex-t ex-cepe"><colgroup><col class="c-no"><col class="c-ec">${"<col>".repeat(12)}</colgroup>
    <thead><tr><th rowspan="2">N°</th><th rowspan="2">ECOLES</th><th colspan="3">INSCRITS</th><th colspan="3">PRESENTS</th><th colspan="3">ADMIS</th><th colspan="3">% ADMIS</th></tr>
      <tr>${"<th>G</th><th>F</th><th>T</th>".repeat(4)}</tr></thead>
    <tbody><tr class="ex-sec"><td colspan="14">ECOLES PRIMAIRES PUBLIQUES</td></tr>${pub.map(ligne).join("")}${tot("TOTAL PUBLIC", pub)}
      <tr class="ex-sec"><td colspan="14">ECOLES PRIMAIRES PRIVEES</td></tr>${pri.map(ligne).join("")}${tot("TOTAL PRIVE", pri)}
      ${tot("TOTAL GENERAL", [...pub, ...pri], "ex-gt")}</tbody></table>
    <p class="ex-note">Présents = inscrits moins les abandons. % admis = admis ÷ présents.</p>`;
}
async function renderExamensFiche(quoi) {
  const retourHref = quoi === "effectifs" ? "#/iepp/examens/effectifs" : quoi === "cepe" ? "#/iepp/examens/cepe" : "#/iepp/examens/evaluations";
  const ici = `#/iepp/examens/fiche/${quoi}`, retour = exTete(retourHref, "Retour");
  const r = await chargerExamens(ici, retour);
  if (!r) return;
  const dessiner = () => quoi === "effectifs" ? ficheExEffectifs(r) : quoi === "cepe" ? ficheExCepe(r) : ficheExEval(r, +quoi.slice(5));
  document.body.classList.add("print-mode");
  document.head.insertAdjacentHTML("beforeend", `<style id="page-paysage">@page { size: A4 landscape; }</style>`);
  setView(`<div class="no-print">${retour}
      <div class="page-head"><div><h1>Fiche à imprimer</h1><p class="muted">A4 paysage. Seulement les chiffres des écoles, jamais un nom d’élève.</p></div></div>
      <label class="field"><span>Numéro de la situation</span><input class="input num" id="numSituation" inputmode="numeric" maxlength="3" placeholder="Ex. 2" value="${esc(localStorage.getItem("ficheo:situation") || "")}"></label>
      <div class="row-actions" style="margin-bottom:16px"><button class="btn btn-accent" id="print">${ic("print")} Imprimer ou enregistrer en PDF</button></div></div>
    <div class="fiche-wrap"><div class="fiche nf-fiche nf-paysage ex-fiche" id="fiche">${dessiner()}</div></div>`);
  porteImpression("ecole", `iepp:ecole:ex-${quoi}`);
  const fit = () => { const w = $(".fiche-wrap"), fi = $("#fiche"); if (!w || !fi) return; const s = Math.min(1, w.clientWidth / fi.offsetWidth); fi.style.transform = `scale(${s})`; w.style.height = fi.offsetHeight * s + "px"; };
  $("#numSituation").oninput = (ev) => {
    const v = ev.target.value.replace(/\D/g, "").slice(0, 3); ev.target.value = v;
    try { localStorage.setItem("ficheo:situation", v); } catch {}
    const fi = $("#fiche"), filigrane = $(".filigrane", fi);
    fi.innerHTML = dessiner(); if (filigrane) fi.append(filigrane); fit();
  };
  fit(); window.onresize = fit;
}

// ---------- Saisie à la main d'une école absente de Fichéo ----------
async function renderExamensSaisie(id) {
  const ici = `#/iepp/examens/saisie/${id}`, retour = exTete("#/iepp/examens/saisies", "Écoles saisies");
  const r = await chargerExamens(ici, retour);
  if (!r) return;
  const e = id === "nouvelle" ? null : r.ecoles.find((x) => x.id === id && x.source === "saisie");
  if (id !== "nouvelle" && !e) { setView(`${retour}<div class="alert alert-info">Cette école n’existe plus.</div>`); return; }
  const v = (n, s) => e?.effectifs?.[n]?.[s] || "";
  const c = (s, k) => e?.cepe?.[s]?.[k] ?? "";
  const ligneNiv = (n, nom) => `<tr><th>${nom}</th>${["G", "F"].map((s) => `<td><input class="input num ex-in" inputmode="numeric" maxlength="3" data-n="${n}" data-s="${s}" value="${v(n, s)}" aria-label="${nom} ${s === "G" ? "garçons" : "filles"}"></td>`).join("")}</tr>`;
  setView(`${retour}<div class="page-head"><div><h1>${e ? esc(e.nom) : "Ajouter une école"}</h1><p class="muted small">École qui n’utilise pas encore Fichéo. Année ${esc(r.annee)}.</p></div></div>
    <form class="card" id="formSaisie" novalidate>
      <label class="field" id="s-nom"><span>Nom de l’école</span><input class="input" name="nom" maxlength="60" placeholder="Ex. EPP Les Palmiers" value="${esc(e?.nom || "")}"><small class="err" hidden></small></label>
      <div class="field" id="s-type"><span class="lbl">L’école est</span><div class="seg" role="radiogroup">${EX_TYPES.map(([k, nom]) => `<button type="button" data-type="${k}" class="${e?.type === k ? "on" : ""}" aria-checked="${e?.type === k}" role="radio">${nom[0].toUpperCase() + nom.slice(1)}</button>`).join("")}</div><small class="err" hidden></small></div>
      <b class="card-t">Effectifs</b><p class="muted small" style="margin:4px 0 8px">Laissez vide un niveau que l’école n’a pas.</p>
      <div id="s-effectifs"><table class="tb ex-saisie"><thead><tr><th>Niveau</th><th>Garçons</th><th>Filles</th></tr></thead><tbody>
        ${EX_PRESCO.map(([k, nom]) => ligneNiv(k, nom)).join("")}${NIVEAUX.map((n) => ligneNiv(n, n)).join("")}</tbody></table><small class="err" hidden></small></div>
      <details ${e?.cepe ? "open" : ""} style="margin-top:14px"><summary class="btn btn-ghost btn-sm">Résultats du CEPE (facultatif)</summary>
        <div id="s-cepe"><table class="tb ex-saisie" style="margin-top:10px"><thead><tr><th></th><th>Garçons</th><th>Filles</th></tr></thead><tbody>
          ${[["inscrits", "Inscrits"], ["presents", "Présents"], ["admis", "Admis"]].map(([k, nom]) => `<tr><th>${nom}</th>${["G", "F"].map((s) => `<td><input class="input num ex-in" inputmode="numeric" maxlength="3" data-c="${k}" data-s="${s}" value="${c(s, k)}" aria-label="CEPE ${nom} ${s === "G" ? "garçons" : "filles"}"></td>`).join("")}</tr>`).join("")}</tbody></table><small class="err" hidden></small></div></details>
      <button class="btn btn-accent btn-block" type="submit" style="margin-top:16px">Enregistrer</button>
    </form>
    ${e ? `<button class="btn btn-text danger" id="retirerSaisie">${ic("trash")} Retirer cette école</button>` : ""}`);
  const f = $("#formSaisie");
  const types = f.querySelectorAll("[data-type]");
  types.forEach((b) => b.onclick = () => types.forEach((x) => { const on = x === b; x.classList.toggle("on", on); x.setAttribute("aria-checked", on); }));
  const montrer = (err = {}) => ["nom", "type", "effectifs", "cepe"].forEach((k) => { const box = $("#s-" + k), m = err[k]; box.classList.toggle("field-err", !!m); $(".err", box).hidden = !m; $(".err", box).textContent = m || ""; });
  f.onsubmit = async (ev) => {
    ev.preventDefault();
    const b = $("button[type=submit]", f); b.disabled = true;
    const effectifs = {}, cepe = { G: {}, F: {} };
    f.querySelectorAll("[data-n]").forEach((i) => { (effectifs[i.dataset.n] ||= {})[i.dataset.s] = i.value.trim(); });
    f.querySelectorAll("[data-c]").forEach((i) => { cepe[i.dataset.s][i.dataset.c] = i.value.trim(); });
    const corps = { nom: f.nom.value, type: f.querySelector("[data-type].on")?.dataset.type || null, effectifs, cepe };
    try {
      await api(e ? `/api/iepp/examens/ecoles/${e.id}` : "/api/iepp/examens/ecoles", { method: e ? "PUT" : "POST", body: JSON.stringify(corps) });
      exOublier(); toast("École enregistrée."); location.hash = "#/iepp/examens/saisies";
    } catch (err) { montrer(err.erreurs || {}); toast(err.message || "Vérifiez votre connexion puis réessayez."); b.disabled = false; }
  };
  const del = $("#retirerSaisie");
  if (del) del.onclick = async () => {
    if (!confirm(`Retirer l’école « ${e.nom} » des situations ?`)) return;
    del.disabled = true;
    try { await api(`/api/iepp/examens/ecoles/${e.id}`, { method: "DELETE" }); exOublier(); toast("École retirée."); location.hash = "#/iepp/examens/saisies"; }
    catch (err) { toast(err.message || "Vérifiez votre connexion puis réessayez."); del.disabled = false; }
  };
}
