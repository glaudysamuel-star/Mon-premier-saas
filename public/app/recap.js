// Fichéo — Tableau récapitulatif de la classe : tableau de scolarité (garçons, filles), tableau alphabétique,
// tableau des âges, tableau des effectifs (effectifs, RED, NON RED), chants et récitations, signatures.
// Modèle envoyé par le propriétaire le 15/12/2026 (CE2). Règles données par le propriétaire :
// - âge = âge de l'élève le jour de son inscription dans la classe (e.inscription, sinon le jour où il a été ajouté dans Fichéo) ;
// - colonnes : CP âges 4 à 10 puis « 10+ », Sco-Total 1 à 4 ; CE âges 6 à 13 puis « 13+ », Sco-Total 3 à 6 ;
//   CM âges 8 à 14 puis « 14+ », Sco-Total 5 à 10 ; scolarité en classe 1, 2, 3 ;
// - RED / NON RED, Sco-Clas et Sco-Total : voir scolarite() dans app.js.
// Chants et récitations : texte libre de l'enseignant, rangé dans d.recap (synchronisé, hors connexion).

const RC_GRILLES = { CP: { age: [4, 10], tot: [1, 4] }, CE: { age: [6, 13], tot: [3, 6] }, CM: { age: [8, 14], tot: [5, 10] } };
const RC_CLAS = [1, 2, 3], RC_TEXTE_MAX = 600;
const rcSuite = (a, b) => [...Array(b - a + 1)].map((_, k) => a + k);

function rcGrille(d) {
  const g = RC_GRILLES[String(niveauClasse(d) || "").slice(0, 2)];
  if (!g) return null;
  return { ages: [...rcSuite(g.age[0], g.age[1]).map(String), `${g.age[1]}+`], ageMin: g.age[0], ageMax: g.age[1], tots: rcSuite(g.tot[0], g.tot[1]) };
}
// Date d'inscription d'un élève (AAAA-MM-JJ) : saisie par l'enseignant, sinon le jour où il a été ajouté à la classe
function rcInscription(e) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(e.inscription || "")) return e.inscription;
  if (!e.ajouteLe) return "";
  const t = new Date(e.ajouteLe);
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`;
}
function rcAge(e) {
  const ins = rcInscription(e);
  return ageEleve(e.dateNaissance, ins ? new Date(ins + "T12:00:00") : new Date());
}

function rcCalcul(d) {
  const g = rcGrille(d), eleves = (d.eleves || []).filter((x) => String(x.nom || "").trim());
  const ligne = (e) => {
    const s = scolarite(d, e), age = rcAge(e);
    const ageCol = age == null || age < g.ageMin ? null : age > g.ageMax ? `${g.ageMax}+` : String(age);
    return { e, s, age, ageCol, clasCol: Math.min(3, s.clas), totCol: g.tots.includes(s.total) ? s.total : null };
  };
  const groupe = (sexe) => {
    const l = parNom(eleves.filter((x) => x.sexe === sexe)).map(ligne);
    return { l, ages: g.ages.map((a) => l.filter((x) => x.ageCol === a).length), clas: RC_CLAS.map((c) => l.filter((x) => x.clasCol === c).length),
      tots: g.tots.map((t) => l.filter((x) => x.totCol === t).length), red: l.filter((x) => x.s.red).length };
  };
  const G = groupe("G"), F = groupe("F");
  const tous = [...G.l, ...F.l];
  return { g, G, F, alpha: parNom(eleves), sansSexe: eleves.filter((x) => x.sexe !== "G" && x.sexe !== "F"),
    sansDate: tous.filter((x) => x.age == null), agesHors: tous.filter((x) => x.age != null && x.ageCol == null),
    totHors: tous.filter((x) => x.totCol == null) };
}

const rcNoms = (t) => t.slice(0, 6).map((x) => esc((x.e || x).nom)).join(", ") + (t.length > 6 ? ` et ${t.length - 6} autre${t.length - 6 > 1 ? "s" : ""}` : "");
function renderRecap(id) {
  const c = state.store.classes[id];
  if (!c || c.deleted) { location.hash = "#/"; return; }
  const d = c.data;
  const head = `<a href="#/classe/${id}" class="btn btn-text back">${ic("back")} Ma classe</a>
    <div class="page-head"><div><h1>Tableau récapitulatif</h1><p class="muted">Scolarité, âges et effectifs de la classe, remplis à partir de vos élèves.</p></div></div>`;
  if (!rcGrille(d)) {
    setView(head + `<div class="alert alert-info">Choisissez d’abord le niveau de la classe (CP1 à CM2) dans <a href="#/classe/${id}">Ma classe</a>.</div>`);
    return;
  }
  if (!(d.eleves || []).some((x) => String(x.nom || "").trim())) {
    setView(head + `<div class="alert alert-info">Ajoutez d’abord vos élèves dans <a href="#/classe/${id}">Ma classe</a>.</div>`);
    return;
  }
  const r = rcCalcul(d), rc = d.recap || {};
  const nG = r.G.l.length, nF = r.F.l.length;
  const alerte = (t, txt) => (t.length ? `<div class="alert alert-warning">${txt} : ${rcNoms(t)}. <a href="#/classe/${id}">Complétez dans Ma classe</a> (bouton « ⋮ » de l’élève).</div>` : "");
  setView(`${head}
    ${alerte(r.sansSexe, `${r.sansSexe.length} élève${r.sansSexe.length > 1 ? "s n’ont" : " n’a"} pas de sexe indiqué et ${r.sansSexe.length > 1 ? "ne sont" : "n’est"} pas dans le tableau`)}
    ${alerte(r.sansDate, `${r.sansDate.length} élève${r.sansDate.length > 1 ? "s n’ont" : " n’a"} pas de date de naissance (âge non compté)`)}
    ${alerte(r.agesHors, `Âge trop petit pour les colonnes du ${String(niveauClasse(d)).slice(0, 2)} (à partir de ${r.g.ageMin} ans), vérifiez la date de naissance`)}
    ${alerte(r.totHors, `Sco-Total en dehors des colonnes (${r.g.tots[0]} à ${r.g.tots.at(-1)})`)}
    <section class="card">
      <div class="stats"><div class="stat"><b>${nG + nF}</b><span>élèves</span></div><div class="stat"><b>${r.G.red + r.F.red}</b><span>RED</span></div><div class="stat"><b>${nG + nF - r.G.red - r.F.red}</b><span>NON RED</span></div></div>
      <a class="btn btn-accent btn-block" href="#/classe/${id}/recap/fiche">${ic("print")} Tableau à imprimer</a>
      <button type="button" class="btn btn-ghost btn-block" id="exporter" style="margin-top:8px">${ic("download")} Exporter (Excel)</button>
    </section>
    <section class="card">
      <label class="field"><span>Chants</span><textarea class="input rc-texte" data-k="chants" maxlength="${RC_TEXTE_MAX}" placeholder="Titres ou paroles des chants appris">${esc(rc.chants || "")}</textarea></label>
      <label class="field"><span>Récitations</span><textarea class="input rc-texte" data-k="recitations" maxlength="${RC_TEXTE_MAX}" placeholder="Récitations apprises">${esc(rc.recitations || "")}</textarea></label>
      <p class="muted small">Ces deux textes s’impriment sur le tableau.</p>
    </section>`);
  $("#exporter").onclick = () => exporterRecap(id);
  view.querySelectorAll(".rc-texte").forEach((t) => t.addEventListener("input", () => update(id, (dd) => {
    if (!dd.recap || typeof dd.recap !== "object") dd.recap = {};
    dd.recap[t.dataset.k] = t.value.slice(0, RC_TEXTE_MAX);
  })));
}

function ficheRecap(d) {
  const r = rcCalcul(d), g = r.g, L = lieux(d), rc = d.recap || {};
  const nG = r.G.l.length, nF = r.F.l.length, N = nG + nF;
  // Lignes vides comme sur le modèle papier, tant que la page le permet ; hauteur des lignes ajustée à l'effectif
  // Place des lignes sur la page 1 (A4 moins les marges, titres, en-têtes des tableaux, chants et récitations)
  const GAUCHE = 200, DROITE = 186;
  let pG = Math.max(nG, 15), pF = Math.max(nF, 15);
  if (GAUCHE / (pG + pF + 2) < 4.6) { pG = nG; pF = nF; }
  const h = Math.max(2.6, Math.min(5.2, GAUCHE / (pG + pF + 2), DROITE / (r.alpha.length + 2)));
  const taille = h >= 4.4 ? 7.5 : h >= 3.4 ? 6.3 : 5.4;
  const cols = `<col class="rc-n"><col class="rc-mat"><col class="rc-nom">${[...g.ages, ...RC_CLAS, ...g.tots].map(() => "<col>").join("")}`;
  const table = (grp, nb, titre, effTitre) => `<table class="rc-t">
    <colgroup>${cols}</colgroup>
    <thead><tr><th colspan="${3 + g.ages.length + RC_CLAS.length + g.tots.length}" class="rc-bande">NOM ET PRENOM DES ${titre}</th></tr>
      <tr><th rowspan="2">N°</th><th rowspan="2">MAT</th><th rowspan="2">NOM ET PRENOMS</th><th colspan="${g.ages.length}">ÂGE</th><th colspan="3" class="rc-petit">SCOLARITE EN CLASSE</th><th colspan="${g.tots.length}" class="rc-petit">SCOLARITE TOTALE</th></tr>
      <tr>${[...g.ages, ...RC_CLAS, ...g.tots].map((x) => `<th>${x}</th>`).join("")}</tr></thead>
    <tbody>${[...Array(nb)].map((_, k) => { const x = grp.l[k];
      if (!x) return `<tr><td>${k + 1}</td><td></td><td></td>${[...g.ages, ...RC_CLAS, ...g.tots].map(() => "<td></td>").join("")}</tr>`;
      return `<tr><td>${k + 1}</td><td class="rc-matv">${esc(x.e.matricule || "")}</td><td class="nom">${esc(x.e.nom)}</td>
        ${g.ages.map((a) => `<td>${x.ageCol === a ? x.age : ""}</td>`).join("")}${RC_CLAS.map((c) => `<td>${x.clasCol === c ? x.s.clas : ""}</td>`).join("")}${g.tots.map((t) => `<td>${x.totCol === t ? t : ""}</td>`).join("")}</tr>`; }).join("")}
      <tr class="rc-total"><th colspan="3">TOTAL</th>${[...grp.ages, ...grp.clas, ...grp.tots].map((v) => `<td>${v}</td>`).join("")}</tr></tbody></table>
    <p class="rc-eff">EFFECTIF TOTAL ${effTitre} : ${grp.l.length}</p>`;
  const somme = (t) => t.reduce((a, b) => a + b, 0);
  const lAges = (nom, v) => `<tr><th class="rc-des">${nom}</th>${v.map((x) => `<td>${x}</td>`).join("")}<td><b>${somme(v)}</b></td></tr>`;
  const lEff = (nom, a, b) => `<tr><th rowspan="2" class="rc-des">${nom}</th><td>G : ${a}</td><td rowspan="2"><b>${a + b}</b></td></tr><tr><td>F : ${b}</td></tr>`;
  const redG = r.G.red, redF = r.F.red;
  return `<div class="rc-fiche" style="--rc-h:${h.toFixed(2)}mm;--rc-f:${taille}pt;--rc-libre:${h >= 4 ? 20 : 10}mm">
    <div class="rc-titre">TABLEAU RECAPITULATIF</div>
    <div class="rc-tete"><span>INSPECTION PRIMAIRE DE <b>${esc(L.iepp) || pts(16)}</b></span><span>E.P.P. DE <b>${esc(sansEpp(d.ecole)) || pts(20)}</b></span><span>CLASSE <b>${esc(d.classe || niveauClasse(d))}</b> <b>${esc(d.annee || "")}</b></span></div>
    <div class="rc-sous">TABLEAU DE SCOLARITE</div>
    <div class="rc-p1">
      <div class="rc-gauche">${table(r.G, pG, "GARCONS", "GARCONS")}${table(r.F, pF, "FILLES", "FILLES")}</div>
      <div class="rc-droite">
        <table class="rc-t rc-alpha"><colgroup><col class="rc-n"><col><col class="rc-date"></colgroup>
          <thead><tr><th colspan="3" class="rc-bande">TABLEAU ALPHABETIQUE</th></tr><tr><th>N°</th><th>NOMS ET PRENOMS</th><th>DATE DE NAISSANCE</th></tr></thead>
          <tbody>${r.alpha.map((e, k) => `<tr><td>${k + 1}</td><td class="nom">${esc(e.nom)}</td><td>${e.dateNaissance ? e.dateNaissance.split("-").reverse().join("/") : ""}</td></tr>`).join("")}</tbody></table>
        <p class="rc-eff">EFFECTIFS TOTAL : ${r.alpha.length}</p>
        <div class="rc-bloc"><p class="rc-bande">CHANTS</p><p class="rc-libre">${esc(rc.chants || "")}</p></div>
        <div class="rc-bloc"><p class="rc-bande">RECITATIONS</p><p class="rc-libre">${esc(rc.recitations || "")}</p></div>
      </div>
    </div>
    <p class="rc-eff rc-general">TOTAL GENERAL : ${r.alpha.length}</p>
    <div class="rc-p2">
      <div class="rc-p2-l">
        <table class="rc-t rc-ages"><colgroup><col class="rc-desc">${g.ages.map(() => "<col>").join("")}<col class="rc-tot"></colgroup><thead><tr><th colspan="${g.ages.length + 2}" class="rc-bande">TABLEAU DES AGES</th></tr>
          <tr><th rowspan="2">DESIGNATION</th><th colspan="${g.ages.length}">AGE</th><th rowspan="2">TOTAL</th></tr><tr>${g.ages.map((a) => `<th>${a}</th>`).join("")}</tr></thead>
          <tbody>${lAges("GARCONS", r.G.ages)}${lAges("FILLES", r.F.ages)}${lAges("GARCONS ET FILLES", r.G.ages.map((v, k) => v + r.F.ages[k]))}</tbody></table>
        <table class="rc-t rc-effs"><colgroup><col class="rc-desc"><col><col></colgroup><thead><tr><th colspan="3" class="rc-bande">TABLEAU DES EFFECTIFS</th></tr><tr><th>DESIGNATION</th><th>NOMBRE</th><th>TOTAL</th></tr></thead>
          <tbody>${lEff("EFFECTIFS", nG, nF)}${lEff("RED", redG, redF)}${lEff("NON RED", nG - redG, nF - redF)}</tbody></table>
      </div>
      <div class="rc-sign"><div><p>L’INSPECTEUR PRIMAIRE</p></div><div><p>LE DIRECTEUR DE L’ECOLE</p></div><div><p>LE MAITRE CHARGE DU COURS</p><p class="rc-nomm">${esc(d.enseignant || "")}</p></div></div>
    </div></div>`;
}

// Export Excel du tableau récapitulatif : mêmes tableaux que la fiche, un sous l'autre. Payant comme l'impression ;
// une fiche « recap » déjà débloquée avec le carnet s'exporte sans nouvelle fiche.
async function exporterRecap(id) {
  const pendant = await autoriserFiche("recap", `${id}:recap`);
  if (!pendant) return;
  const d = state.store.classes[id].data, r = rcCalcul(d), g = r.g, L = lieux(d), rc = d.recap || {};
  const somme = (t) => t.reduce((a, b) => a + b, 0), vide = [];
  const groupe = (grp, titre) => [[`NOM ET PRENOM DES ${titre}`], ["N°", "Matricule", "Nom et prénoms", "Date de naissance", "Âge", "Statut", "Sco-Clas", "Sco-Total"],
    ...grp.l.map((x, k) => [k + 1, x.e.matricule || "", x.e.nom, dateFrCourte(x.e.dateNaissance), x.age == null ? "" : x.age, x.s.statut, x.s.clas, x.s.total]),
    [`EFFECTIF TOTAL ${titre}`, grp.l.length], vide];
  const nG = r.G.l.length, nF = r.F.l.length, redG = r.G.red, redF = r.F.red;
  const lignes = [["TABLEAU RECAPITULATIF"], ["Inspection primaire", L.iepp || ""], ["E.P.P.", sansEpp(d.ecole) || ""], ["Classe", d.classe || niveauClasse(d)], ["Année scolaire", d.annee || ""], vide,
    ...groupe(r.G, "GARCONS"), ...groupe(r.F, "FILLES"),
    ["TABLEAU ALPHABETIQUE"], ["N°", "Nom et prénoms", "Date de naissance"], ...r.alpha.map((e, k) => [k + 1, e.nom, dateFrCourte(e.dateNaissance)]), ["EFFECTIF TOTAL", r.alpha.length], vide,
    ["TABLEAU DES AGES"], ["Désignation", ...g.ages, "Total"],
    ["Garçons", ...r.G.ages, somme(r.G.ages)], ["Filles", ...r.F.ages, somme(r.F.ages)], ["Garçons et filles", ...r.G.ages.map((v, k) => v + r.F.ages[k]), somme(r.G.ages) + somme(r.F.ages)], vide,
    ["TABLEAU DES EFFECTIFS"], ["Désignation", "Garçons", "Filles", "Total"],
    ["Effectifs", nG, nF, nG + nF], ["RED", redG, redF, redG + redF], ["NON RED", nG - redG, nF - redF, nG + nF - redG - redF], vide,
    ["CHANTS", rc.chants || ""], ["RECITATIONS", rc.recitations || ""]];
  telechargerCsv(lignes, `${d.classe || niveauClasse(d)}-tableau-recapitulatif`);
  journalImpression("recap-export", pendant, `${id}:recap`);
}

function renderRecapFiche(id) {
  const c = state.store.classes[id];
  if (!c || c.deleted) { location.hash = "#/"; return; }
  const d = c.data;
  if (!rcGrille(d) || !(d.eleves || []).some((x) => String(x.nom || "").trim())) { location.hash = `#/classe/${id}/recap`; return; }
  const r = rcCalcul(d), manque = r.sansSexe.length + r.sansDate.length + r.agesHors.length + r.totHors.length;
  document.body.classList.add("print-mode");
  setView(`<div class="no-print">
      <a href="#/classe/${id}/recap" class="btn btn-text back">${ic("back")} Tableau récapitulatif</a>
      <div class="page-head"><div><h1>Fiche à imprimer</h1><p class="muted">A4 vertical, 2 pages, remplie automatiquement.</p></div></div>
      ${manque ? `<div class="alert alert-warning">Certains élèves ne sont pas comptés partout. <a href="#/classe/${id}/recap">Voir le détail</a>.</div>` : ""}
      <div class="row-actions" style="margin-bottom:16px"><button class="btn btn-accent" id="print">${ic("print")} Imprimer ou enregistrer en PDF</button></div>
    </div>
    <div class="fiche-wrap"><div class="fiche nf-fiche" id="fiche">${ficheRecap(d)}</div></div>`);
  porteImpression("recap", `${id}:recap`);
  const fit = () => { const w = $(".fiche-wrap"), f = $("#fiche"); if (!w || !f) return; const s = Math.min(1, w.clientWidth / f.offsetWidth); f.style.transform = `scale(${s})`; w.style.height = f.offsetHeight * s + "px"; };
  fit(); window.onresize = fit;
}

function routeRecap(hash) {
  let m = hash.match(/^#\/classe\/([A-Za-z0-9]+)\/recap\/fiche$/);
  if (m) { renderRecapFiche(m[1]); return true; }
  m = hash.match(/^#\/classe\/([A-Za-z0-9]+)\/recap$/);
  if (m) { renderRecap(m[1]); return true; }
  return false;
}
