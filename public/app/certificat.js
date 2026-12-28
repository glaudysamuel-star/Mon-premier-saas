// Certificat de scolarité d'un élève, imprimé par l'enseignant (A4 portrait).
// Sur le modèle des certificats du primaire : en-tête du ministère, identité de l'élève, scolarité, appréciation, signature du directeur.
// Les compléments (lieu de naissance, acte, travail, conduite, motif du départ) sont rangés dans l'élève : e.cert = { … }.
// Le nom du directeur est rangé dans la classe : d.directeurNom. Tout reste dans le document de la classe (synchronisé, hors ligne).
const CERT_CHAMPS = [
  ["lieu", "Lieu de naissance", 60],
  ["acte", "Acte de naissance N°", 40],
  ["appreciation", "Appréciation générale", 120],
  ["travail", "Travail", 60],
  ["conduite", "Conduite", 60],
  ["motif", "Motif du départ", 120],
];
const certDe = (e) => (e.cert && typeof e.cert === "object" ? e.cert : {});
const certTexte = (v, max) => String(v || "").replace(/\s+/g, " ").trim().slice(0, max);

// Scolarité de l'année en cours : moyenne annuelle, rang et décision (du CP1 au CM1, si le bilan annuel est calculé)
function certAnnee(d, e) {
  const niv = niveauClasse(d), b = BAREMES[niv];
  const ligne = { annee: d.annee || "", cours: d.classe || niv || "", moyenne: "", rang: "", obs: "" };
  if (!b || b.sansBilan) return ligne;
  const r = bilanAnnuel(d), l = r.lignes.find((x) => x.e.id === e.id);
  if (l && l.annuelle != null) {
    ligne.moyenne = `${nombreFr(l.annuelle)} / ${r.b.sur}`;
    ligne.rang = `${rangTexte(l)} sur ${r.lignes.filter((x) => x.annuelle != null).length}`;
  }
  const f = decisionsFin(d).find((x) => x.e.id === e.id);
  if (f && f.decision) ligne.obs = DECISIONS[f.decision];
  return ligne;
}

function ficheCertificat(d, e) {
  d = lieux(d);
  const c = certDe(e), a = certAnnee(d, e), fille = e.sexe === "F";
  const drena = String(d.drena || "").trim().toUpperCase(), de = /^[AEIOUYÉH]/.test(drena) ? "D’" : "DE ";
  const val = (v, n) => (v ? `<b>${esc(v)}</b>` : pts(n));
  const nai = e.dateNaissance ? dateFrCourte(e.dateNaissance) : "";
  return `<div class="cs-head">
      <div class="cs-min"><p>MINISTERE DE L’EDUCATION NATIONALE,<br>DE L’ALPHABETISATION ET DE L’ENSEIGNEMENT TECHNIQUE</p><p class="tiret">------------------------------</p>
        <p class="g">DIRECTION REGIONALE ${drena ? de + esc(drena) : "DE " + pts(20)}</p><p class="tiret">------------------------------</p>
        <p class="g">IEPP ${esc(String(sansIeppCert(d.iepp)).toUpperCase()) || pts(20)}</p><p class="tiret">------------------------------</p>
        <p class="g">EPP ${esc(String(sansEpp(d.ecole)).toUpperCase()) || pts(24)}</p></div>
      <div class="cs-rep"><p class="g">REPUBLIQUE DE COTE D’IVOIRE</p><p class="i">Union – Discipline – Travail</p><p class="tiret">---------------------------</p></div>
    </div>
    <div class="cs-titre">CERTIFICAT DE SCOLARITE</div>
    <div class="cs-corps">
      <p>Le Directeur de l’école ${val(sansEpp(d.ecole) ? "EPP " + sansEpp(d.ecole) : "", 40)} certifie que l’élève :</p>
      <p class="cs-nom">${val(String(e.nom || "").toUpperCase(), 60)}</p>
      <p>${fille ? "née" : e.sexe === "G" ? "né" : "né(e)"} le ${val(nai, 18)} à ${val(c.lieu, 40)}</p>
      <p>Acte de naissance N° ${val(c.acte, 22)} Matricule DSPS : ${val(e.matricule, 22)}</p>
      <p>Fréquente régulièrement ledit établissement.</p>
      <p>Sa scolarité s’établit comme suit :</p>
    </div>
    <table class="dv cs-t"><thead><tr><th>ANNEE SCOLAIRE</th><th>COURS FREQUENTE</th><th>MOYENNE ANNUELLE</th><th>CLASSEMENT</th><th>OBSERVATION</th></tr></thead>
      <tbody><tr><td>${esc(a.annee)}</td><td>${esc(a.cours)}</td><td>${esc(a.moyenne)}</td><td>${esc(a.rang)}</td><td>${esc(a.obs)}</td></tr></tbody></table>
    <div class="cs-corps">
      <p>Appréciation générale : ${val(c.appreciation, 70)}</p>
      <p>Travail : ${val(c.travail, 40)}</p>
      <p>Conduite : ${val(c.conduite, 40)}</p>
      <p>Motif du départ : ${val(c.motif, 60)}</p>
      <p class="cs-exact">Certifie exact : ${pts(30)}, le ${pts(24)}</p>
    </div>
    <table class="dv cs-sign"><thead><tr><th>NOM ET PRENOMS DU DIRECTEUR</th><th>CACHET D’ETABLISSEMENT</th><th>SIGNATURE DU DIRECTEUR</th></tr></thead>
      <tbody><tr><td>${esc(d.directeurNom || "")}</td><td></td><td></td></tr></tbody></table>`;
}
const sansIeppCert = (t) => String(t || "").replace(/^\s*I\.?E\.?P\.?P\.?\s*/i, "").trim();

function renderCertificat(id, eid) {
  const cl = state.store.classes[id];
  if (!cl || cl.deleted) { location.hash = "#/"; return; }
  const d = cl.data, e = (d.eleves || []).find((x) => x.id === eid);
  if (!e) { location.hash = `#/classe/${id}`; return; }
  const c = certDe(e);
  document.body.classList.add("print-mode");
  setView(`<div class="no-print">
      <a href="#/classe/${id}" class="btn btn-text back">${ic("back")} Ma classe</a>
      <div class="page-head"><div><h1>Certificat de scolarité</h1><p class="muted">${esc(e.nom || "Élève")} · A4 vertical. Complétez puis imprimez : le directeur signe et met le cachet.</p></div></div>
      <div class="card cs-form">
        ${CERT_CHAMPS.map(([k, l, max]) => `<label class="field"><span>${l} (facultatif)</span><input class="input" data-cert="${k}" maxlength="${max}" value="${esc(c[k] || "")}"></label>`).join("")}
        <label class="field"><span>Nom et prénoms du directeur (facultatif)</span><input class="input" id="csDir" maxlength="60" value="${esc(d.directeurNom || "")}"><small>Il sert pour tous les certificats de la classe.</small></label>
        <p class="muted small">La date de naissance et le matricule se changent dans les détails de l’élève (Ma classe). La moyenne annuelle, le rang et la décision viennent de Notes et moyennes.</p>
      </div>
      <div class="row-actions" style="margin-bottom:16px"><button class="btn btn-accent" id="print">${ic("print")} Imprimer ou enregistrer en PDF</button></div>
    </div>
    <div class="fiche-wrap"><div class="fiche nf-fiche cs-fiche" id="fiche">${ficheCertificat(d, e)}</div></div>`);
  const redessiner = () => { const f = $("#fiche"), fl = f.querySelector(".filigrane"); f.innerHTML = ficheCertificat(state.store.classes[id].data, (state.store.classes[id].data.eleves || []).find((x) => x.id === eid) || e); if (fl) f.appendChild(fl); fit(); };
  view.querySelectorAll("[data-cert]").forEach((inp) => inp.addEventListener("input", () => {
    const k = inp.dataset.cert, max = CERT_CHAMPS.find((x) => x[0] === k)[2], v = certTexte(inp.value, max);
    update(id, (dd) => { const el = (dd.eleves || []).find((x) => x.id === eid); if (!el) return;
      const cc = { ...certDe(el) }; if (v) cc[k] = v; else delete cc[k];
      if (Object.keys(cc).length) el.cert = cc; else delete el.cert; });
    redessiner();
  }));
  $("#csDir").addEventListener("input", (ev) => { const v = certTexte(ev.target.value, 60); update(id, (dd) => { if (v) dd.directeurNom = v; else delete dd.directeurNom; }); redessiner(); });
  porteImpression("certificat", `${id}:certificat:${eid}`);
  const fit = () => { const w = $(".fiche-wrap"), f = $("#fiche"); if (!w || !f) return; const s = Math.min(1, w.clientWidth / f.offsetWidth); f.style.transform = `scale(${s})`; w.style.height = f.offsetHeight * s + "px"; };
  fit(); window.onresize = fit;
}

// ---------- Liste de classe (A4 vertical) : tous les élèves, imprimée dès qu'ils sont saisis ----------
function ficheListe(d, alpha) {
  d = lieux(d);
  const el = (d.eleves || []).filter((e) => e && typeof e === "object").slice();
  if (alpha) el.sort((a, b) => String(a.nom || "").localeCompare(String(b.nom || ""), "fr"));
  const g = el.filter((e) => e.sexe === "G").length, f = el.filter((e) => e.sexe === "F").length;
  const drena = String(d.drena || "").trim().toUpperCase(), de = /^[AEIOUYÉH]/.test(drena) ? "D’" : "DE ";
  // Burkina Faso et Bénin : le même en-tête que leurs bulletins (bnEntete, bulletins.js)
  return `${paysBf() ? bnEntete(d) : `<div class="cs-head">
      <div class="cs-min"><p>MINISTERE DE L’EDUCATION NATIONALE,<br>DE L’ALPHABETISATION ET DE L’ENSEIGNEMENT TECHNIQUE</p><p class="tiret">------------------------------</p>
        <p class="g">DIRECTION REGIONALE ${drena ? de + esc(drena) : "DE " + pts(20)}</p><p class="tiret">------------------------------</p>
        <p class="g">IEPP ${esc(String(sansIeppCert(d.iepp)).toUpperCase()) || pts(20)}</p><p class="tiret">------------------------------</p>
        <p class="g">EPP ${esc(String(sansEpp(d.ecole)).toUpperCase()) || pts(24)}</p></div>
      <div class="cs-rep"><p class="g">REPUBLIQUE DE COTE D’IVOIRE</p><p class="i">Union – Discipline – Travail</p><p class="tiret">---------------------------</p>
        <p style="margin-top:3mm">Année scolaire : <b>${esc(d.annee || "")}</b></p></div>
    </div>`}
    <div class="cs-titre lc-titre">LISTE DE CLASSE</div>
    <p class="lc-info">Classe : <b>${esc(d.classe || niveauClasse(d) || "")}</b><span>Enseignant(e) : <b>${esc(d.enseignant || (typeof nomFichesActuel === "function" && nomFichesActuel()) || state.user?.name || "")}</b></span></p>
    <table class="dv lc-t"><colgroup><col style="width:10mm"><col style="width:28mm"><col><col style="width:12mm"><col style="width:26mm"><col style="width:36mm"></colgroup>
      <thead><tr><th>N°</th><th>MATRICULE</th><th>NOM ET PRENOMS</th><th>SEXE</th><th>DATE DE NAISSANCE</th><th>OBSERVATIONS</th></tr></thead>
      <tbody>${el.map((e, i) => `<tr><td>${i + 1}</td><td>${esc(e.matricule || "")}</td><td class="nom">${esc(String(e.nom || "").toUpperCase())}</td><td>${e.sexe === "G" ? "G" : e.sexe === "F" ? "F" : ""}</td><td>${esc(dateFrCourte(e.dateNaissance))}</td><td></td></tr>`).join("")}</tbody></table>
    <div class="lc-bas"><p class="lc-eff">Effectif : <b>${el.length}</b><span>Garçons : <b>${g}</b></span><span>Filles : <b>${f}</b></span></p>
    <p class="lc-fait">Fait à ${pts(30)}, le ${pts(24)}</p></div>`;
}
function renderListeClasse(id) {
  const cl = state.store.classes[id];
  if (!cl || cl.deleted) { location.hash = "#/"; return; }
  const d = cl.data, n = (d.eleves || []).length;
  if (!n) { toast("Ajoutez d’abord les élèves de votre classe."); location.hash = `#/classe/${id}`; return; }
  const alpha = localStorage.getItem("ficheo:liste:alpha") === "1";
  document.body.classList.add("print-mode");
  setView(`<div class="no-print">
      <a href="#/classe/${id}" class="btn btn-text back">${ic("back")} Ma classe</a>
      <div class="page-head"><div><h1>Liste de classe</h1><p class="muted">${esc(d.classe || "Ma classe")} · <span class="num">${n}</span> élève${n > 1 ? "s" : ""} · A4 vertical.</p></div></div>
      <label class="check" style="margin-bottom:14px"><input type="checkbox" id="lcAlpha" ${alpha ? "checked" : ""}><span>Ranger par ordre alphabétique</span></label>
      <p class="muted small" style="margin-bottom:12px">Le matricule et la date de naissance se remplissent dans les détails de chaque élève (Ma classe).</p>
      <div class="row-actions" style="margin-bottom:16px"><button class="btn btn-accent" id="print">${ic("print")} Imprimer ou enregistrer en PDF</button></div>
    </div>
    <div class="fiche-wrap"><div class="fiche nf-fiche lc-fiche" id="fiche">${ficheListe(d, alpha)}</div></div>`);
  const fit = () => { const w = $(".fiche-wrap"), f = $("#fiche"); if (!w || !f) return; const s = Math.min(1, w.clientWidth / f.offsetWidth); f.style.transform = `scale(${s})`; w.style.height = f.offsetHeight * s + "px"; };
  $("#lcAlpha").onchange = (ev) => { localStorage.setItem("ficheo:liste:alpha", ev.target.checked ? "1" : "0"); const f = $("#fiche"), fl = f.querySelector(".filigrane"); f.innerHTML = ficheListe(state.store.classes[id].data, ev.target.checked); if (fl) f.appendChild(fl); fit(); };
  porteImpression("liste", `${id}:liste`);
  fit(); window.onresize = fit;
}

function routeCertificat(hash) {
  const l = hash.match(/^#\/classe\/([A-Za-z0-9]+)\/liste$/);
  if (l) { renderListeClasse(l[1]); return true; }
  const m = hash.match(/^#\/classe\/([A-Za-z0-9]+)\/certificat\/([A-Za-z0-9_-]{1,64})$/);
  if (m) { renderCertificat(m[1], m[2]); return true; }
  return false;
}
