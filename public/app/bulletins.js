// Fichéo — bulletins de notes des élèves (A4 vertical, un élève par page).
// Bulletin de chaque évaluation (notes par matière, total, moyenne, rang, moyennes de la classe) et bulletin de fin d'année
// (moyennes des évaluations, moyenne annuelle, rang, décision du maître). Tout vient de Notes et moyennes (notes.js) :
// barème, moyennes, rangs, bilanAnnuel et decisionsFin. Seule l'observation du maître est rangée en plus :
// d.notes.obs = { "1": { idÉlève: "texte" }, …, "annuel": { … } } (160 caractères au plus ; vide = observation proposée).
// Pas de modèle officiel unique trouvé en ligne : mise en page sur la forme courante des bulletins du primaire
// Pas de bulletin de fin d'année au CM2 : le passage en 6e dépend du CEPE.
// (en-tête du ministère, identité de l'élève, tableau des matières, résultats, observation, signatures).
const BN_OBS_MAX = 160;
const BN_SUIVANTE = { CP1: "CP2", CP2: "CE1", CE1: "CE2", CE2: "CM1", CM1: "CM2", CM2: "6e" };
const bnObsDe = (d, p) => { const o = d.notes && d.notes.obs; return o && typeof o === "object" && o[p] && typeof o[p] === "object" ? o[p] : {}; };
// Observation proposée selon l'appréciation (l'enseignant peut la changer, élève par élève)
const BN_OBS_AUTO = {
  Excellent: "Excellent travail. Félicitations, continue ainsi !", Bien: "Bon travail. Continue tes efforts.",
  "Assez bien": "Assez bon travail. Tu peux encore mieux faire.", Passable: "Résultats justes. Il faut travailler davantage.",
  Insuffisant: "Résultats insuffisants. Beaucoup d’efforts à fournir.",
};
const bnRang = (l, n) => (l && l.rang != null ? `${rangTexte(l)} sur ${n}` : "—");
// Couleur des mentions importantes : vert (admis), rouge (sous la moyenne) ; appréciation : vert, orange ou rouge
const bnAdmis = (moy, b) => (moy == null ? "" : moy >= b.seuil ? " ok" : " ko");
const bnTon = (app) => (/Excellent|^Bien/.test(app) ? " ton-bon" : /Assez bien|Passable/.test(app) ? " ton-moyen" : app ? " ton-faible" : "");
const bnNe = (e) => (e.sexe === "F" ? "Née" : e.sexe === "G" ? "Né" : "Né(e)");

function bnEntete(d) {
  d = lieux(d);
  // Burkina Faso : en-tête sans les services ivoiriens (CEB et école écrites par l'enseignant)
  if (paysBf()) return `<div class="cs-head">
      <div class="cs-min">${d.drena ? `<p class="g">RÉGION ${esc(String(d.drena).toUpperCase())}</p><p class="tiret">------------------------------</p>` : ""}
        <p class="g">CEB ${esc(String(d.iepp || "").toUpperCase()) || pts(20)}</p><p class="tiret">------------------------------</p>
        <p class="g">${/^\s*[ÉE]COLE\b/i.test(d.ecole || "") ? "" : "ÉCOLE "}${esc(String(d.ecole || "").toUpperCase()) || pts(24)}</p></div>
      <div class="cs-rep"><p class="g">BURKINA FASO</p><p class="i">La Patrie ou la Mort, nous Vaincrons</p><p class="tiret">---------------------------</p>
        <p style="margin-top:3mm">Année scolaire : <b>${esc(d.annee || "")}</b></p></div>
    </div>`;
  const drena = String(d.drena || "").trim().toUpperCase(), de = /^[AEIOUYÉH]/.test(drena) ? "D’" : "DE ";
  return `<div class="cs-head">
      <div class="cs-min"><p>MINISTERE DE L’EDUCATION NATIONALE,<br>DE L’ALPHABETISATION ET DE L’ENSEIGNEMENT TECHNIQUE</p><p class="tiret">------------------------------</p>
        <p class="g">DIRECTION REGIONALE ${drena ? de + esc(drena) : "DE " + pts(20)}</p><p class="tiret">------------------------------</p>
        <p class="g">IEPP ${esc(String(sansIeppCert(d.iepp)).toUpperCase()) || pts(20)}</p><p class="tiret">------------------------------</p>
        <p class="g">EPP ${esc(String(sansEpp(d.ecole)).toUpperCase()) || pts(24)}</p></div>
      <div class="cs-rep"><p class="g">REPUBLIQUE DE COTE D’IVOIRE</p><p class="i">Union – Discipline – Travail</p><p class="tiret">---------------------------</p>
        <p style="margin-top:3mm">Année scolaire : <b>${esc(d.annee || "")}</b></p></div>
    </div>`;
}
function bnIdentite(d, e, effectif) {
  return `<table class="bn-id"><tbody>
      <tr><td colspan="2">Nom et prénoms : <b>${esc(String(e.nom || "").toUpperCase())}</b></td><td>Sexe : <b>${e.sexe === "G" ? "Masculin" : e.sexe === "F" ? "Féminin" : ""}</b></td></tr>
      <tr><td>Matricule : <b>${esc(e.matricule || "")}</b></td><td>${bnNe(e)} le : <b>${esc(dateFrCourte(e.dateNaissance)) || pts(14)}</b></td><td>Classe : <b>${esc(d.classe || niveauClasse(d) || "")}</b></td></tr>
      <tr><td colspan="2">Enseignant(e) : <b>${esc(d.enseignant || (typeof nomFichesActuel === "function" && nomFichesActuel()) || state.user?.name || "")}</b></td><td>Effectif : <b>${effectif}</b></td></tr>
    </tbody></table>`;
}
function bnBas(obs) {
  return `<div class="bn-obs"><b>Observation du maître :</b> ${obs ? esc(obs) : `<span class="bn-lignes">${pts(90)}<br>${pts(110)}</span>`}</div>
    <p class="bn-fait">Fait à ${pts(30)}, le ${pts(24)}</p>
    <table class="dv bn-sign"><thead><tr><th>LE MAÎTRE</th><th>LE DIRECTEUR</th><th>LES PARENTS</th></tr></thead><tbody><tr><td></td><td></td><td></td></tr></tbody></table>`;
}

// Bulletin d'une évaluation, pour un élève
function bulletinCompo(d, k, r, l) {
  const b = r.b, sur = b.sur, n = r.stats.classes;
  const obs = bnObsDe(d, k)[l.e.id] || (l.moyenne != null ? BN_OBS_AUTO[l.appreciation] || "" : "");
  const lignesM = b.matieres.map((m, i) => {
    const v = l.absent ? null : l.notes[i];
    return `<tr><td class="g">${esc(m.nom)}</td><td>${v == null ? (l.absent ? "abs" : "") : noteFr(v)}</td><td>${m.max}</td><td>${v == null ? "" : appreciation(arrondi((v / m.max) * sur), sur)}</td></tr>`;
  }).join("");
  return `<div class="fiche-page bn-page">${bnEntete(d)}
    <div class="cs-titre bn-titre">BULLETIN DE NOTES</div><p class="bn-sous">${esc(libelleCompo(b.niveau, k))}</p>
    ${bnIdentite(d, l.e, r.stats.effectif)}
    <table class="dv bn-t"><colgroup><col><col style="width:24mm"><col style="width:24mm"><col style="width:42mm"></colgroup>
      <thead><tr><th>MATIERES</th><th>NOTE</th><th>NOTE SUR</th><th>APPRECIATION</th></tr></thead>
      <tbody>${lignesM}<tr class="bn-total"><td class="g">TOTAL</td><td>${l.absent || l.total == null ? "" : noteFr(l.total)}</td><td>${b.totalMax}</td><td></td></tr></tbody></table>
    ${l.absent ? `<p class="bn-absent">${l.e.sexe === "F" ? "Absente" : l.e.sexe === "G" ? "Absent" : "Absent(e)"} à cette évaluation.</p>` : ""}
    <table class="dv bn-res"><tbody>
      <tr><th>MOYENNE</th><td class="bn-moy${bnAdmis(l.moyenne, b)}">${l.moyenne == null ? "" : `${nombreFr(l.moyenne)} / ${sur}`}</td><th>RANG</th><td class="bn-moy bn-rang">${l.moyenne == null ? "" : bnRang(l, n)}</td></tr>
      <tr><th>APPRECIATION</th><td colspan="3" class="bn-app${l.moyenne == null ? "" : bnTon(l.appreciation)}">${esc(l.moyenne == null ? "" : l.appreciation)}</td></tr>
      <tr><th>Moyenne de la classe</th><td>${r.stats.moyenne == null ? "" : nombreFr(r.stats.moyenne)}</td><th>Plus forte / plus faible</th><td>${r.stats.forte == null ? "" : `${nombreFr(r.stats.forte)} / ${nombreFr(r.stats.faible)}`}</td></tr>
    </tbody></table>
    ${bnBas(obs)}</div>`;
}

// Bulletin de fin d'année, pour un élève : synthèse des évaluations et décision du maître
function bulletinAnnuel(d, ctx, i) {
  const { bil, parCompo, dec } = ctx, b = bil.b, sur = b.sur, l = bil.lignes[i], e = l.e, niv = b.niveau;
  const f = dec[i] || {}, fille = e.sexe === "F", g = (m, fem) => (fille ? fem : e.sexe === "G" ? m : `${m}(e)`);
  const nAnnuel = bil.lignes.filter((x) => x.annuelle != null).length;
  const obs = bnObsDe(d, "annuel")[e.id] || (l.annuelle != null ? BN_OBS_AUTO[appreciation(l.annuelle, sur)] || "" : "");
  const lignesC = COMPOS.map((c, k) => {
    const lc = parCompo[k].lignes[i], coef = c === 4 ? " <small>(compte double)</small>" : "";
    return `<tr><td class="g">${esc(libelleCompo(niv, c))}${coef}</td><td>${lc.absent ? "abs" : lc.moyenne == null ? "" : nombreFr(lc.moyenne)}</td><td>${lc.moyenne == null ? "" : bnRang(lc, parCompo[k].stats.classes)}</td><td>${lc.moyenne == null ? "" : lc.appreciation}</td></tr>`;
  }).join("");
  const suiv = BN_SUIVANTE[niv] || "la classe supérieure";
  const choix = [["admis", `${g("Admis", "Admise")} en ${suiv}`], ["redouble", `Redouble le ${niv}`], ["exclu", g("Exclu", "Exclue")], ["abandon", "Abandon"]];
  const formule = bil.formule === "moyenne" ? "moyenne simple des évaluations faites" : bil.formule === "iepp" ? "(Évaluations 1 + 2 + 3 + évaluation 4 × 2) ÷ 5" : "(moyenne des évaluations 1 à 3 + évaluation 4 × 2) ÷ 3";
  return `<div class="fiche-page bn-page">${bnEntete(d)}
    <div class="cs-titre bn-titre">BULLETIN DE FIN D’ANNEE</div><p class="bn-sous">Synthèse des évaluations de l’année</p>
    ${bnIdentite(d, e, bil.lignes.length)}
    <table class="dv bn-t"><colgroup><col><col style="width:30mm"><col style="width:30mm"><col style="width:36mm"></colgroup>
      <thead><tr><th>EVALUATIONS</th><th>MOYENNE / ${sur}</th><th>RANG</th><th>APPRECIATION</th></tr></thead>
      <tbody>${lignesC}<tr class="bn-total bn-annuelle"><td class="g">MOYENNE ANNUELLE</td><td class="bn-moy${bnAdmis(l.annuelle, b)}">${l.annuelle == null ? "" : nombreFr(l.annuelle)}</td><td class="bn-rang">${l.annuelle == null ? "" : bnRang(l, nAnnuel)}</td><td class="bn-app${l.annuelle == null ? "" : bnTon(appreciation(l.annuelle, sur))}">${l.annuelle == null ? "" : appreciation(l.annuelle, sur)}</td></tr></tbody></table>
    <p class="bn-formule">Moyenne annuelle = ${formule}. Admis à partir de ${nombreFr(b.seuil, 0)} / ${sur}.
      ${bil.stats.moyenne != null ? ` Moyenne annuelle de la classe : <b>${nombreFr(bil.stats.moyenne)}</b> (plus forte ${nombreFr(bil.stats.forte)}, plus faible ${nombreFr(bil.stats.faible)}).` : ""}</p>
    <div class="bn-dec"><b>DECISION DU MAÎTRE</b>
      <div class="bn-choix">${choix.map(([k, t]) => `<span class="${f.decision === k ? "bn-choisi" : ""}"><i class="bn-case">${f.decision === k ? "X" : ""}</i>${esc(t)}</span>`).join("")}</div></div>
    ${bnBas(obs)}</div>`;
}

function ficheBulletins(d, p, eid) {
  if (p === "annuel") {
    const ctx = { bil: bilanAnnuel(d), parCompo: COMPOS.map((c) => resultatsCompo(d, c)), dec: decisionsFin(d) };
    return ctx.bil.lignes.map((l, i) => (eid && l.e.id !== eid ? "" : bulletinAnnuel(d, ctx, i))).join("");
  }
  const r = resultatsCompo(d, Number(p));
  return r.lignes.filter((l) => !eid || l.e.id === eid).map((l) => bulletinCompo(d, Number(p), r, l)).join("");
}

// ---------- Écrans ----------
function renderBulletinsHome(id) {
  const cl = state.store.classes[id];
  if (!cl || cl.deleted) { location.hash = "#/"; return; }
  const d = cl.data, niv = niveauClasse(d);
  if (!BAREMES[niv]) { location.hash = `#/classe/${id}/notes`; return; }
  const carte = (href, badge, titre, sous) => `<a class="card class-card" href="${href}">${badge}<span class="grow"><h2>${titre}</h2><span class="muted">${sous}</span></span>${ic("chev", "ic chev")}</a>`;
  const cartes = COMPOS.map((k) => {
    const r = resultatsCompo(d, k);
    return carte(`#/classe/${id}/bulletins/${k}`, `<span class="badge ${r.stats.classes ? "" : "mango"}"><b class="num">${k}</b></span>`, `Bulletins · ${libelleCompo(niv, k)}`,
      r.stats.classes ? `${r.stats.classes} élève${r.stats.classes > 1 ? "s" : ""} avec une moyenne` : "Saisissez d’abord les notes");
  }).join("");
  const f = comptesFin(decisionsFin(d)).T;
  setView(`<a href="#/classe/${id}/notes" class="btn btn-text back">${ic("back")} Notes et moyennes</a>
    <div class="page-head"><div><h1>Bulletins de notes</h1><p class="muted">${esc(d.classe || niv)} · un bulletin par élève, prêt à imprimer et à remettre aux parents.</p></div></div>
    ${(d.eleves || []).length ? "" : `<div class="alert alert-info">Ajoutez d’abord vos élèves dans <a href="#/classe/${id}">Ma classe</a>.</div>`}
    ${cartes}
    ${bareme(d, 4).sansBilan ? `<p class="muted small" style="margin:4px 4px 16px">Au CM2, pas de bulletin de fin d’année : le passage en 6e dépend du CEPE.</p>` : carte(`#/classe/${id}/bulletins/annuel`, `<span class="badge orange">${ic("check")}</span>`, "Bulletin de fin d’année",
      f.effectif && !f.nonDecides ? "Moyennes de l’année, moyenne annuelle, rang et décision du maître." : "Moyennes de l’année et décision du maître (à choisir dans « Fin d’année »).")}`);
}

function renderBulletins(id, p) {
  const cl = state.store.classes[id];
  if (!cl || cl.deleted) { location.hash = "#/"; return; }
  const d = cl.data, niv = niveauClasse(d), eleves = d.eleves || [];
  if (!BAREMES[niv]) { location.hash = `#/classe/${id}/notes`; return; }
  if (!eleves.length) { toast("Ajoutez d’abord les élèves de votre classe."); location.hash = `#/classe/${id}`; return; }
  // CM2 : pas de bulletin de fin d'année, le passage en 6e dépend du CEPE
  if (p === "annuel" && bareme(d, 4).sansBilan) { location.hash = `#/classe/${id}/bulletins`; return; }
  const annuel = p === "annuel", titre = annuel ? "Bulletin de fin d’année" : `Bulletins · ${libelleCompo(niv, Number(p))}`;
  let eid = sessionStorage.getItem(`ficheo:bulletin:${id}`) || "";
  if (eid && !eleves.some((e) => e.id === eid)) eid = "";
  // Ce qui manque encore, dit simplement
  let manque = "";
  if (annuel) {
    const dec = comptesFin(decisionsFin(d)).T;
    if (dec.nonDecides) manque = `${dec.nonDecides} élève${dec.nonDecides > 1 ? "s" : ""} sans décision. Choisissez-la dans <a href="#/classe/${id}/notes/fin">Fin d’année</a>.`;
  } else {
    const r = resultatsCompo(d, Number(p)), inc = r.lignes.filter((l) => !l.absent && !l.complet).length;
    if (inc) manque = `${inc} élève${inc > 1 ? "s n’ont" : " n’a"} pas encore toutes les notes : pas de moyenne sur ${inc > 1 ? "leur" : "son"} bulletin. <a href="#/classe/${id}/notes/${p}">Compléter les notes</a>`;
  }
  const obsDe = () => bnObsDe(state.store.classes[id].data, p)[eid] || "";
  document.body.classList.add("print-mode");
  setView(`<div class="no-print">
      <a href="#/classe/${id}/bulletins" class="btn btn-text back">${ic("back")} Bulletins de notes</a>
      <div class="page-head"><div><h1>${titre}</h1><p class="muted">${esc(d.classe || niv)} · A4 vertical, un élève par page.</p></div></div>
      ${manque ? `<div class="alert alert-warning">${manque}</div>` : ""}
      <div class="card cs-form">
        <label class="field"><span>Élève</span><select class="input" id="bnEleve"><option value="">Tous les élèves (${eleves.length} bulletins)</option>
          ${parNom(eleves).map((e) => `<option value="${esc(e.id)}" ${e.id === eid ? "selected" : ""}>${esc(e.nom || "Élève")}</option>`).join("")}</select></label>
        <label class="field" id="bnObsChamp" ${eid ? "" : "hidden"}><span>Observation du maître (facultatif)</span>
          <textarea class="input" id="bnObs" rows="2" maxlength="${BN_OBS_MAX}" placeholder="Laissez vide pour garder l’observation proposée">${esc(obsDe())}</textarea></label>
        <p class="muted small">L’observation est proposée selon la moyenne. Pour la changer, choisissez un élève.</p>
      </div>
      <div class="row-actions" style="margin-bottom:16px"><button class="btn btn-accent" id="print">${ic("print")} Imprimer ou enregistrer en PDF</button></div>
    </div>
    <div class="fiche-wrap"><div class="fiche nf-fiche bn-fiche" id="fiche">${ficheBulletins(d, p, eid)}</div></div>`);
  const fit = () => { const w = $(".fiche-wrap"), f = $("#fiche"); if (!w || !f) return; const s = Math.min(1, w.clientWidth / f.offsetWidth); f.style.transform = `scale(${s})`; w.style.height = f.offsetHeight * s + "px"; };
  const redessiner = () => { const f = $("#fiche"), fl = f.querySelector(".filigrane"); f.innerHTML = ficheBulletins(state.store.classes[id].data, p, eid); if (fl) f.appendChild(fl); fit(); };
  $("#bnEleve").onchange = (ev) => {
    eid = ev.target.value; sessionStorage.setItem(`ficheo:bulletin:${id}`, eid);
    $("#bnObsChamp").hidden = !eid; $("#bnObs").value = obsDe(); redessiner();
  };
  $("#bnObs").addEventListener("input", (ev) => {
    if (!eid) return;
    const v = String(ev.target.value || "").replace(/\s+/g, " ").trim().slice(0, BN_OBS_MAX);
    update(id, (dd) => {
      const n = notesDe(dd); if (!n.obs || typeof n.obs !== "object") n.obs = {};
      const o = { ...(n.obs[p] && typeof n.obs[p] === "object" ? n.obs[p] : {}) };
      if (v) o[eid] = v; else delete o[eid];
      if (Object.keys(o).length) n.obs[p] = o; else delete n.obs[p];
    });
    redessiner();
  });
  porteImpression("bulletin", `${id}:bulletin:${p}`);
  fit(); window.onresize = fit;
}

function routeBulletins(hash) {
  const m = hash.match(/^#\/classe\/([A-Za-z0-9]+)\/bulletins(?:\/([1-4]|annuel))?$/);
  if (!m) return false;
  if (m[2]) renderBulletins(m[1], m[2]); else renderBulletinsHome(m[1]);
  return true;
}
