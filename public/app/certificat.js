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
    ligne.moyenne = `${nombreFr(l.annuelle)} / ${b.sur}`;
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
  const vide = `<tr><td></td><td></td><td></td><td></td><td></td></tr>`;
  return `<div class="cs-head">
      <div class="cs-min"><p>MINISTERE DE L’EDUCATION NATIONALE<br>ET DE L’ALPHABETISATION</p><p class="tiret">------------------------------</p>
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
      <tbody>${vide}${vide}<tr><td>${esc(a.annee)}</td><td>${esc(a.cours)}</td><td>${esc(a.moyenne)}</td><td>${esc(a.rang)}</td><td>${esc(a.obs)}</td></tr></tbody></table>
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

function routeCertificat(hash) {
  const m = hash.match(/^#\/classe\/([A-Za-z0-9]+)\/certificat\/([A-Za-z0-9_-]{1,64})$/);
  if (m) { renderCertificat(m[1], m[2]); return true; }
  return false;
}
