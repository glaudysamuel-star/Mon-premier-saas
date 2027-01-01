// Fichéo — Sénégal : fiche de lecture CI-CP pour un son, en 4 séances (demande du propriétaire, 01/01/2027).
// Forme reprise d'un canevas d'enseignant du Sénégal (la forme seulement) : 1) phrase-clé et mot-clé ; 2) isolement du son ;
// 3) formation syllabique ; 4) association syllabique. Fichéo forme les syllabes ; l'enseignant écrit la phrase-clé et le mot-clé ;
// l'IA peut proposer des mots, des phrases et des dictées (src/lecture-sn.js). Fiches gardées dans la classe (d.lecturesSn).
// Impression : une fiche de lecture achetée à l'unité (200 F), décidée par le serveur (/api/fiches/debloquer, type « lecture »).

const lsPays = () => state.user?.pays === "SN" && (state.user.profil || "enseignant") === "enseignant";
const LS_VOYELLES = ["a", "e", "i", "o", "u", "y", "é", "è", "ê", "ou", "on", "an", "en", "in", "oi", "au", "eau", "eu", "un", "ai", "ei"];
const LS_LETTRES_DEPART = "a e i o u é";
const lsListe = (v) => String(v || "").split(/\n+/).map((x) => x.trim()).filter(Boolean);
const lsTexte = (a) => (Array.isArray(a) ? a.join("\n") : "");
const lsVide = (v, n = 12) => (String(v || "").trim() ? esc(v) : "…".repeat(n));

// Syllabes formées avec le son : consonne → son + chaque voyelle étudiée ; voyelle → chaque consonne étudiée + son
function lsSyllabes(son, lettres) {
  const s = String(son || "").trim().toLowerCase();
  if (!s) return { depart: "", lignes: [] };
  const l = String(lettres || LS_LETTRES_DEPART).toLowerCase().split(/[\s,;]+/).filter(Boolean);
  if (LS_VOYELLES.includes(s)) {
    const cons = [...new Set(l.filter((x) => !LS_VOYELLES.includes(x) && /^[a-zç]{1,3}$/.test(x)))].slice(0, 8);
    return { depart: s, voyelle: true, lignes: cons.map((c) => [c, c + s]) };
  }
  const voy = [...new Set(l.filter((x) => LS_VOYELLES.includes(x)))].slice(0, 8);
  return { depart: s, voyelle: false, lignes: (voy.length ? voy : LS_LETTRES_DEPART.split(" ")).map((v) => [v, s + v]) };
}

const lsFiches = (d) => (Array.isArray(d.lecturesSn) ? d.lecturesSn : []);
const lsNiveau = (d) => (niveauClasse(d) === "CP2" ? "CP" : "CI");
const lsCle = (id, f) => `${id}:lecture:${f.id}`;

// Carte dans « Ma classe » (Sénégal seulement)
function carteLectureSn(id) {
  if (!lsPays()) return "";
  const n = lsFiches(state.store.classes[id]?.data || {}).length;
  return `<a class="card class-card" href="#/classe/${id}/lecture" id="carteLectureSn">
      <span class="badge mango">${ic("edit")}</span>
      <span class="grow"><h2>Fiches de lecture CI-CP</h2><span class="muted">${n ? `${n} fiche${n > 1 ? "s" : ""} · ` : ""}Choisissez le son : Fichéo prépare les 4 séances (phrase-clé, son, syllabes, mots).</span></span>
      ${ic("chev", "ic chev")}</a>`;
}

function lsReste() {
  const a = state.acces || {}, h = heureFiable();
  return a.statut !== "suspendu" && h.ok && a.lectureJusqua && h.now < a.lectureJusqua ? a.lecture || 0 : 0;
}

// Liste des fiches de la classe
function renderLectureSn(id) {
  const c = state.store.classes[id];
  if (!c || c.deleted) { location.hash = "#/"; return; }
  const d = c.data, fiches = lsFiches(d).slice().sort((a, b) => (b.maj || 0) - (a.maj || 0)), reste = lsReste();
  setView(`<a href="#/classe/${id}" class="btn btn-text back">${ic("back")} ${esc(d.classe || "Ma classe")}</a>
    <div class="page-head"><div><h1>Fiches de lecture CI-CP</h1><p class="muted">Une fiche par son, en 4 séances : phrase-clé et mot-clé, isolement du son, formation syllabique, association syllabique.</p></div></div>
    ${reste ? `<div class="alert alert-success"><b>${reste} fiche${reste > 1 ? "s" : ""} de lecture à utiliser</b> Ouvrez une fiche et touchez « Imprimer ».</div>` : ""}
    <button class="btn btn-accent btn-block" id="lsNouvelle">${ic("plus")} Nouvelle fiche de lecture</button>
    <div style="margin-top:14px">${fiches.map((f) => `<a class="card class-card" href="#/classe/${id}/lecture/${f.id}">
        <span class="badge">${ic("edit")}</span>
        <span class="grow"><h2>Son [${esc(f.son || "…")}]${f.motCle ? ` · ${esc(f.motCle)}` : ""}</h2><span class="muted">${esc(f.niveau || "CI")}${ficheDebloquee(lsCle(id, f)) || f.debloquee ? " · payée" : ""}</span></span>
        ${ic("chev", "ic chev")}</a>`).join("") || `<div class="card empty"><h2>Aucune fiche pour l’instant</h2><p class="muted" style="margin-top:6px">Touchez « Nouvelle fiche de lecture », écrivez le son étudié : la fiche se prépare toute seule.</p></div>`}</div>
    <p class="muted small" style="margin-top:12px">Vous voyez toute la fiche gratuitement. Pour l’imprimer : une fiche de lecture à l’unité. Elle se réimprime gratuitement pendant 7 jours.</p>`);
  $("#lsNouvelle").onclick = () => {
    const f = lsNouvelleFiche(d);
    update(id, (dd) => { dd.lecturesSn = [...lsFiches(dd), f]; });
    location.hash = `#/classe/${id}/lecture/${f.id}`;
  };
}

// Chaque maître retrouve ses propres réglages : la nouvelle fiche reprend ceux de sa dernière fiche
// (moyens, documentation, CB, palier, OA, durée) et les lettres déjà étudiées, avec le dernier son.
function lsNouvelleFiche(d) {
  const der = lsFiches(d).slice().sort((a, b) => (b.maj || 0) - (a.maj || 0))[0];
  const f = { id: uid(), niveau: der?.niveau || lsNiveau(d), son: "", lettres: LS_LETTRES_DEPART, maj: Date.now() };
  if (der) {
    for (const k of ["pedagogiques", "materiels", "documentation", "cb", "palier", "oa", "os", "duree", "etape"]) if (der[k]) f[k] = der[k];
    const connues = String(der.lettres || LS_LETTRES_DEPART).split(/\s+/).filter(Boolean);
    if (der.son && !connues.includes(der.son.trim().toLowerCase())) connues.push(der.son.trim().toLowerCase());
    f.lettres = connues.join(" ").slice(0, 80);
  }
  return f;
}

const LS_CHAMPS = [
  ["son", "Son étudié", "Ex. t, m, ou, on", 8],
  ["graphies", "Le son sous ses différentes formes", "Ex. t T (script et cursive)", 40],
  ["lettres", "Lettres et sons déjà étudiés", "Ex. a e i o u é", 80],
  ["phraseCle", "Phrase-clé", "Ex. Tata prépare la tomate.", 140],
  ["motCle", "Mot-clé", "Ex. tomate", 40],
  ["motDecoupe", "Mot-clé en syllabes", "Ex. to-ma-te", 40],
  ["question", "Question pour faire découvrir la phrase-clé", "Ex. Que fait Tata au marché ?", 300],
];
const LS_LISTES = [
  ["mots", "Mots à former (un par ligne, en syllabes)", "pa-té\nto-ma-te"],
  ["phrases", "Phrases à lire (une par ligne)", "Tata a une tomate."],
  ["dicteeSyllabes", "Syllabes à dicter (une par ligne)", "ta\nto"],
  ["dicteeMots", "Mots à dicter (un par ligne)", "tomate"],
];
const LS_ENTETE = [["etape", "Étape", "Ex. 1re étape"], ["date", "Date", ""], ["duree", "Durée d’une séance", "Ex. 30 min"], ["numero", "N°", ""],
  ["cb", "CB", "cf. guide"], ["palier", "Palier", "cf. guide"], ["oa", "OA", "cf. guide"]];

function renderLectureSnFiche(id, fid) {
  const c = state.store.classes[id];
  if (!c || c.deleted) { location.hash = "#/"; return; }
  const f = lsFiches(c.data).find((x) => x.id === fid);
  if (!f) { location.hash = `#/classe/${id}/lecture`; return; }
  const paye = !!(f.debloquee || ficheDebloquee(lsCle(id, f)));
  const champ = ([k, l, ph, max]) => `<label class="field"><span>${l}</span><input class="input" data-k="${k}" maxlength="${max || 80}" placeholder="${esc(ph)}" value="${esc(f[k] || "")}"${paye && (k === "son" || k === "motCle") ? " disabled" : ""}></label>`;
  setView(`<a href="#/classe/${id}/lecture" class="btn btn-text back">${ic("back")} Fiches de lecture</a>
    <div class="page-head"><div><h1>Son [${esc(f.son || "…")}]</h1><p class="muted">Remplissez ce que vous voulez : les syllabes se forment toutes seules.</p></div></div>
    <section class="card">
      <div class="seg" role="group" aria-label="Niveau" style="margin-bottom:12px">${["CI", "CP"].map((n) => `<button type="button" data-niv="${n}" class="${(f.niveau || "CI") === n ? "on" : ""}" aria-pressed="${(f.niveau || "CI") === n}">${n}</button>`).join("")}</div>
      ${paye ? `<p class="muted small" style="margin:-4px 0 10px">Fiche payée : le son et le mot-clé ne changent plus. Pour un autre son, créez une nouvelle fiche.</p>` : ""}
      ${LS_CHAMPS.map(champ).join("")}
      <div class="row-actions" style="margin:6px 0 4px"><button type="button" class="btn btn-ghost" id="lsIA">${ic("bulb")} Proposer des mots et des phrases (IA)</button></div>
      <p class="muted small" id="lsIAinfo">L’IA propose ; vous relisez et corrigez avant d’imprimer.</p>
      ${LS_LISTES.map(([k, l, ph]) => `<label class="field"><span>${l}</span><textarea class="input" data-l="${k}" rows="4" placeholder="${esc(ph)}">${esc(lsTexte(f[k]))}</textarea></label>`).join("")}
      <label class="field"><span>Petit texte pour la 5e séance (lecture dans le manuel)</span><textarea class="input" data-k="texte" rows="4" maxlength="600">${esc(f.texte || "")}</textarea></label>
      <details style="margin-top:6px"><summary>En-tête de la fiche (étape, date, CB, palier, OA…)</summary>${LS_ENTETE.map(([k, l, ph]) => champ([k, l, ph, 80])).join("")}
        <label class="field"><span>Objectif spécifique (OS) de l’en-tête</span><input class="input" data-k="os" maxlength="160" placeholder="cf. guide" value="${esc(f.os || "")}"></label>
        <label class="field"><span>Moyens pédagogiques</span><input class="input" data-k="pedagogiques" maxlength="160" placeholder="observation, répétition, interrogation" value="${esc(f.pedagogiques || "")}"></label>
        <label class="field"><span>Moyens matériels</span><input class="input" data-k="materiels" maxlength="160" placeholder="ardoises, tableau, craie, étiquettes" value="${esc(f.materiels || "")}"></label>
        <label class="field"><span>Documentation</span><input class="input" data-k="documentation" maxlength="160" placeholder="guide pédagogique, livre de lecture" value="${esc(f.documentation || "")}"></label></details>
    </section>
    <a class="btn btn-accent btn-block" href="#/classe/${id}/lecture/${f.id}/imprimer">${ic("print")} Voir et imprimer la fiche</a>
    <button type="button" class="btn btn-text btn-block" id="lsSuppr" style="margin-top:8px">Supprimer cette fiche</button>`);
  const maj = (fn) => update(id, (dd) => { const x = lsFiches(dd).find((y) => y.id === fid); if (x) { fn(x); x.maj = Date.now(); } });
  view.querySelectorAll("[data-k]").forEach((el) => el.addEventListener("input", () => maj((x) => { x[el.dataset.k] = el.value; })));
  view.querySelectorAll("[data-l]").forEach((el) => el.addEventListener("input", () => maj((x) => { x[el.dataset.l] = lsListe(el.value).slice(0, 20); })));
  view.querySelectorAll("[data-niv]").forEach((b) => (b.onclick = () => { maj((x) => { x.niveau = b.dataset.niv; }); renderLectureSnFiche(id, fid); }));
  $("#lsSuppr").onclick = () => {
    if (!confirm("Supprimer cette fiche de lecture ?")) return;
    update(id, (dd) => { dd.lecturesSn = lsFiches(dd).filter((y) => y.id !== fid); });
    location.hash = `#/classe/${id}/lecture`;
  };
  $("#lsIA").onclick = async () => {
    const x = lsFiches(state.store.classes[id].data).find((y) => y.id === fid);
    if (!String(x.son || "").trim()) { toast("Écrivez d’abord le son étudié."); return; }
    if (!navigator.onLine) { toast("Connectez-vous à internet pour demander des mots à l’IA."); return; }
    if ((x.mots || []).length && !confirm("Remplacer vos mots, phrases et dictées par ceux proposés par l’IA ?")) return;
    const b = $("#lsIA"); b.disabled = true; b.textContent = "L’IA prépare des mots…";
    try {
      const r = await api("/api/lecture-sn/ia", { method: "POST", body: JSON.stringify({ niveau: x.niveau || "CI", son: x.son, motCle: x.motCle || "", phraseCle: x.phraseCle || "", lettres: x.lettres || "" }) });
      const p = r.proposition || {};
      maj((y) => { y.mots = p.mots || []; y.phrases = p.phrases || []; y.dicteeSyllabes = p.dicteeSyllabes || []; y.dicteeMots = p.dicteeMots || [];
        if (!String(y.question || "").trim() && p.question) y.question = p.question;
        if (!String(y.texte || "").trim() && p.texte) y.texte = p.texte; });
      toast(`Mots et phrases proposés. Relisez-les. Il vous reste ${r.restantes} proposition${r.restantes > 1 ? "s" : ""} aujourd’hui.`);
      renderLectureSnFiche(id, fid);
    } catch (e) { toast(e.message || "L’aide par l’IA n’a pas répondu. Réessayez dans un instant."); b.disabled = false; b.innerHTML = `${ic("bulb")} Proposer des mots et des phrases (IA)`; }
  };
}

// ---------- La fiche imprimée (A4 portrait) ----------
function lsTable(titre, lignes) {
  return `<table class="ls-t"><thead><tr><th>${titre[0]}</th><th>${titre[1]}</th><th>${titre[2]}</th></tr></thead><tbody>
    ${lignes.map(([e, m, l]) => `<tr><td>${e}</td><td>${m}</td><td>${l}</td></tr>`).join("")}</tbody></table>`;
}
function lsSeance(n, objet, contenus, os, lignes) {
  return `<h3 class="ls-s">${n}${n === 1 ? "re" : "e"} séance</h3>
    <p><b><u>Objet</u> :</b> ${objet}</p><p><b><u>Contenus</u> :</b> ${contenus}</p><p><b><u>OS</u> :</b> ${os}</p>
    <h4 class="ls-d">DÉROULEMENT</h4>${lsTable(["ÉTAPES", "PART DU MAÎTRE", "PART DES ÉLÈVES"], lignes)}`;
}
// En-tête propre à chaque maître : son école, son IEF, sa classe, son effectif, l'année scolaire.
function lsIdentite(d) {
  const el = (d.eleves || []).filter((e) => e && String(e.nom || "").trim());
  const g = el.filter((e) => e.sexe === "G").length, fi = el.filter((e) => e.sexe === "F").length;
  const eff = el.length ? `${el.length}${g || fi ? ` (G : ${g} – F : ${fi})` : ""}` : lsVide("", 4);
  return `<div class="ls-id"><span>IEF : ${lsVide(d.iepp, 12)}<br>École : ${lsVide(d.ecole, 16)}</span>
    <span class="ls-id-d">Année scolaire ${esc(anneeScolaire())}<br>Classe : ${lsVide(d.classe, 6)} · Effectif : ${eff}</span>
    <span>Enseignant(e) : <b>${lsVide(d.enseignant, 16)}</b></span></div>`;
}
function ficheLectureSn(d, f) {
  const son = esc(f.son || "…"), mot = lsVide(f.motCle, 6), phrase = lsVide(f.phraseCle, 20), sy = lsSyllabes(f.son, f.lettres);
  const listeB = (a, sep = " – ") => ((a || []).length ? a.map(esc).join(sep) : "…".repeat(10));
  const graphies = f.graphies ? esc(f.graphies) : son;
  const fleches = sy.lignes.length ? `<div class="ls-fl"><span class="ls-fl-d">${esc(sy.depart)}</span><span class="ls-fl-l">${sy.lignes.map(([a, s]) => `<span>${sy.voyelle ? `${esc(a)} → <b>${esc(s)}</b>` : `→ ${esc(a)} <b>${esc(s)}</b>`}</span>`).join("")}</span></div>
      <p>${sy.lignes.map(([, s]) => `<b>${esc(s)}</b>`).join(" ")}</p>` : "";
  return `<div class="ls-fiche">
    ${lsIdentite(d)}
    <table class="ls-h"><tr><td>Étape : ${lsVide(f.etape, 6)}<br>Niveau : <b>${esc(f.niveau || "CI")}</b></td><td class="ls-h-t">LECTURE</td><td>Date : ${lsVide(f.date, 6)}<br>Durée : ${lsVide(f.duree, 4)}<br>N° : ${lsVide(f.numero, 3)}</td></tr></table>
    <p>DOMAINE : Langue et communication</p><p>SOUS-DOMAINE : Communication écrite</p>
    <p>CB : ${esc(f.cb || "cf. guide")}</p><p>PALIER : ${esc(f.palier || "cf. guide")}</p><p>OA : ${esc(f.oa || "cf. guide")}</p><p>OS : ${esc(f.os || "cf. guide")}</p>
    <div class="ls-moy"><b><u>Moyens</u> :</b><svg class="ls-moy-f" viewBox="0 0 40 60" aria-hidden="true"><path d="M2 30 L36 6 M2 30 L36 54" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M30 5 L37 5.5 L33 11 M30 55 L37 54.5 L33 49" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>
      <span class="ls-moy-l"><span><b>Pédagogiques</b> : ${esc(f.pedagogiques || "observation, répétition, interrogation")}.</span><span><b>Matériels</b> : ${esc(f.materiels || "ardoises mobiles, tableau, rideau, craie")}.</span></span></div>
    <p><b><u>Documentation</u> :</b> ${esc(f.documentation || "guide pédagogique, livre de lecture")}</p>
    ${lsSeance(1, `Acquisition globale de la phrase-clé et du mot-clé « ${mot} »`, "phrase-clé / mot-clé",
      `Au terme de la séance, les élèves devront être capables de lire, d’écrire et de reconnaître le mot « ${mot} ».`, [
      ["Mise en situation", `Présente la situation (image, mime ou objet) et demande : ${lsVide(f.question, 16)}`, "Observent, répondent, trouvent la phrase-clé"],
      ["Répétition de la phrase-clé", `Dit et fait dire la phrase : « ${phrase} »`, "Répètent"],
      ["Transcription", "Écrit la phrase au tableau, en script et en cursive", "Observent"],
      ["Lecture de la phrase-clé", "Fait lire la phrase par quelques élèves, avec la baguette", "Lisent au tableau"],
      ["Reconstitution de la phrase", "Mélange les étiquettes des mots et fait remettre la phrase dans l’ordre", "Reconstituent la phrase, avec puis sans modèle"],
      ["Isolement du mot-clé", `Fait retirer les autres mots : seul reste « ${mot} »`, "Retirent les étiquettes, effacent les mots"],
      ["Fixation du mot-clé", "Fait dire le mot ; le fait écrire en script et en cursive sur l’ardoise (procédé La Martinière) ; fait observer sa silhouette", "Répètent, écrivent le mot sur l’ardoise"],
      ["Explication du mot-clé", "Explique le mot de la façon la plus concrète possible (objet, image, geste)", "Écoutent, donnent des exemples"],
      ["Évaluation", "Fait reconnaître le mot-clé parmi des mots qui se ressemblent (numéro de l’étiquette sur l’ardoise)", "Écrivent le bon numéro"]])}
    ${lsSeance(2, `Isolement du son [${son}]`, "mot-clé / son",
      `Au terme de la séance, les élèves devront être capables de reconnaître, de lire et d’écrire le son [${son}].`, [
      ["Révision", `Fait relire la phrase-clé, fait retrouver le mot-clé « ${mot} » et le fait écrire sur l’ardoise`, "Relisent, écrivent le mot-clé"],
      ["Reconstitution du mot-clé", "Mélange les étiquettes et fait retrouver le mot-clé", "Retrouvent le mot-clé"],
      ["Décomposition", `Fait compter et séparer les syllabes : ${f.motDecoupe ? `<b>${esc(f.motDecoupe)}</b>` : "…".repeat(8)}`, "Comptent, séparent les syllabes"],
      ["Isolement du son", `Fait trouver la syllabe qui contient le son, puis enlever les autres lettres : il reste <b>${son}</b>. Dit et fait dire le son ; le montre sous ses formes : <b>${graphies}</b>`, "Isolent la syllabe puis le son, répètent"],
      ["Fixation", "Fait dire le son et citer des mots qui le contiennent ; le fait écrire en l’air, avec l’éponge mouillée, puis sur l’ardoise ; fait observer la silhouette de la lettre (mémoire visuelle, auditive et du geste)", "Répètent, cherchent des mots, écrivent le son"],
      ["Évaluation", "Écrit plusieurs sons qui se ressemblent, un numéro sous chacun ; fait montrer le numéro du son étudié sur l’ardoise", "Écrivent le bon numéro"]])}
    ${lsSeance(3, "Formation syllabique", "son / syllabes",
      `Au terme de la séance, les élèves devront être capables de former et de lire des syllabes avec le son [${son}].`, [
      ["Révision", `Fait lire la phrase-clé ; fait écrire les mots qui contiennent [${son}] ; fait isoler et écrire le son`, "Lisent, écrivent, isolent le son"],
      ["Prérequis", `Fait lire les lettres déjà étudiées : ${esc(f.lettres || LS_LETTRES_DEPART)}`, "Lisent"],
      ["Imprégnation", "Fait rappeler le son du jour et les voyelles étudiées ; les écrit au tableau en script et en cursive", "Rappellent, écrivent"],
      ["Formation syllabique", `Forme les syllabes avec l’ardoise à manche et au tableau :${fleches}Les fait lire de haut en bas, de gauche à droite, en script et en cursive`, "Forment les syllabes, lisent avec la baguette"],
      ["Synthèse", "Fait proposer d’autres syllabes avec le son ; les écrit ; les fait retrouver dans un texte", "Proposent, cherchent les syllabes"],
      ["Évaluation", `Dicte des syllabes (La Martinière) : ${listeB(f.dicteeSyllabes)}`, "Écrivent sur l’ardoise, corrigent"]])}
    ${lsSeance(4, "Association syllabique", "syllabes / mots",
      "Au terme de la séance, les élèves devront être capables d’associer des syllabes pour former des mots et de les lire.", [
      ["Imprégnation", "Fait rappeler le son et relire les syllabes formées ; dicte quelques syllabes", "Rappellent, lisent, écrivent, corrigent"],
      ["Analyse", `Fait associer des syllabes pour former des mots, d’abord séparées puis liées : ${listeB(f.mots)}. Écrit les mots au tableau, le son en couleur`, "Forment les mots, lisent"],
      ["Synthèse", `Fait lire les mots formés, puis des phrases : ${listeB(f.phrases, " / ")}`, "Lisent les mots et les phrases"],
      ["Évaluation", `Dicte des mots (La Martinière) : ${listeB(f.dicteeMots)}`, "Écrivent sur l’ardoise, corrigent"]])}
    ${f.texte ? `<h3 class="ls-s">5e séance : lecture</h3><p>${esc(f.texte).replace(/\n/g, "<br>")}</p>` : `<p class="ls-nb">5e séance : lecture dans le manuel.</p>`}
  </div>`;
}

function renderLectureSnImpression(id, fid) {
  const c = state.store.classes[id];
  if (!c || c.deleted) { location.hash = "#/"; return; }
  const d = c.data, f = lsFiches(d).find((x) => x.id === fid);
  if (!f) { location.hash = `#/classe/${id}/lecture`; return; }
  const cle = lsCle(id, f);
  document.body.classList.add("print-mode");
  setView(`<div class="no-print"><a href="#/classe/${id}/lecture/${f.id}" class="btn btn-text back">${ic("back")} Modifier la fiche</a>
      <div class="page-head"><div><h1>Fiche de lecture · son [${esc(f.son || "…")}]</h1><p class="muted">${esc(f.niveau || "CI")} · 4 séances · A4 portrait</p></div></div>
      <div class="row-actions" style="margin-bottom:16px"><button class="btn btn-accent" id="print">${ic("print")} Imprimer ou enregistrer en PDF</button></div>
      <p class="muted small" style="margin-bottom:16px" id="lsConsigne">Sur téléphone : touchez « Imprimer », puis choisissez <b>« Enregistrer au format PDF »</b>.</p>
    </div>
    <div class="fiche-wrap"><div class="fiche" id="fiche">${ficheLectureSn(d, f)}</div></div>`);
  lsPorte(id, f, cle);
  const fit = () => { const w = $(".fiche-wrap"), fi = $("#fiche"); if (!w || !fi) return; const s = Math.min(1, w.clientWidth / fi.offsetWidth); fi.style.transform = `scale(${s})`; w.style.height = fi.offsetHeight * s + "px"; };
  fit(); window.onresize = fit;
}

// Impression : fiche déjà payée (réimpression 7 jours), ou une fiche de lecture restante ; sinon aperçu verrouillé.
// Le serveur décide au moment du déblocage.
function lsPorte(id, f, cle) {
  const btn = $("#print"), fiche = $("#fiche"), wrap = $(".fiche-wrap"), a = state.acces || {};
  document.body.classList.remove("print-locked");
  const imprimer = async () => { journalImpression("lecture", "unite", cle); await chargerPolicesFiche(); window.print(); };
  const libre = a.statut === "suspendu" ? 0 : ficheDebloquee(cle);
  if (libre) {
    chargerPolicesFiche();
    $("#lsConsigne").insertAdjacentHTML("beforebegin", `<p class="small carnet-info" style="margin:-8px 0 12px">${ic("check")} Fiche payée : réimpression gratuite jusqu’au <b class="num">${jourFr(libre)}</b>.</p>`);
    btn.onclick = imprimer;
    return;
  }
  document.body.classList.add("print-locked");
  apercuLimite(fiche, wrap);
  view.insertAdjacentHTML("beforeend", `<div class="print-locked-msg"><h1>Débloquez l’impression de cette fiche</h1><p>Votre fiche est enregistrée dans Fichéo. Pour l’imprimer, prenez une fiche de lecture dans l’application.</p></div>`);
  const reste = lsReste();
  if (a.statut === "suspendu") { btn.closest(".row-actions").innerHTML = `<a class="btn btn-ghost btn-block" href="${waLien()}" target="_blank" rel="noopener">Compte suspendu : écrivez-nous sur WhatsApp</a>`; return; }
  if (reste > 0) {
    btn.innerHTML = `${ic("print")} Imprimer (1 fiche de lecture, il vous en reste ${reste})`;
    btn.onclick = async () => {
      if (!String(f.son || "").trim()) { toast("Écrivez d’abord le son étudié."); return; }
      if (!navigator.onLine) { toast("Connectez-vous à internet pour débloquer cette fiche. Ensuite, la réimpression marche sans réseau."); return; }
      if (!confirm(`Utiliser 1 fiche de lecture pour le son [${f.son}] ? Il vous en restera ${reste - 1}. Vous pourrez la réimprimer gratuitement pendant 7 jours.`)) return;
      btn.disabled = true;
      try {
        const r = await api("/api/fiches/debloquer", { method: "POST", body: JSON.stringify({ type: "lecture", fiche: cle }) });
        setAcces(r.acces);
        update(id, (dd) => { const x = lsFiches(dd).find((y) => y.id === f.id); if (x) x.debloquee = true; });
        document.body.classList.remove("print-locked"); $(".filigrane", fiche)?.remove(); $(".print-locked-msg")?.remove(); finApercuLimite(wrap);
        btn.disabled = false; btn.innerHTML = `${ic("print")} Imprimer ou enregistrer en PDF`; btn.onclick = imprimer;
        imprimer();
      } catch (e) {
        btn.disabled = false;
        if (e.data && e.data.acces) setAcces(e.data.acces);
        toast(e.message || "Connexion trop lente. Réessayez dans un instant.");
        if (e.status === 409) location.hash = "#/abonnement/lecture";
      }
    };
    return;
  }
  const actions = btn.closest(".row-actions");
  actions.innerHTML = `<a class="btn btn-accent btn-block" href="#/abonnement/lecture">${ic("print")} Débloquer l’impression</a>`;
  actions.insertAdjacentHTML("beforebegin", `<div class="alert alert-info"><b>Payée à part, fiche par fiche</b> Prenez une fiche de lecture : vous imprimez cette fiche et la réimprimez gratuitement pendant 7 jours.</div>`);
}

const lsRouteLecons0 = routeLecons;
routeLecons = function (hash) {
  let m = hash.match(/^#\/classe\/([A-Za-z0-9]+)\/lecture$/);
  if (m) { renderLectureSn(m[1]); return true; }
  m = hash.match(/^#\/classe\/([A-Za-z0-9]+)\/lecture\/([A-Za-z0-9]{1,64})$/);
  if (m) { renderLectureSnFiche(m[1], m[2]); return true; }
  m = hash.match(/^#\/classe\/([A-Za-z0-9]+)\/lecture\/([A-Za-z0-9]{1,64})\/imprimer$/);
  if (m) { renderLectureSnImpression(m[1], m[2]); return true; }
  return lsRouteLecons0(hash);
};
