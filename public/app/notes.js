// Fichéo — Notes et moyennes (CP1 à CM2).
// Barèmes de départ repris de l'étude du concurrent (ETUDE_CONCURRENT.md, section 1), à faire vérifier par un enseignant :
// tout est dans BAREMES ci-dessous. Du CE1 au CM2, l'enseignant peut régler le maximum de chaque matière
// (les IEPP n'ont pas toutes les mêmes consignes) ; le diviseur suit : total des maximums ÷ note de référence.
// Les notes sont rangées dans le document de la classe (d.notes), synchronisées et disponibles hors ligne.

const MATIERES = {
  graphisme: ["Graphisme", "Graph."], discr_visuelle: ["Discrimination visuelle", "Discr. vis."], maths: ["Mathématiques", "Maths"],
  edhc: ["EDHC", "EDHC"], dessin: ["Dessin", "Dessin"], poes_chant: ["Poésie-chant", "Poés. chant"], ecriture: ["Écriture", "Écrit."],
  copie: ["Copie", "Copie"], exp_ecrite: ["Expression écrite", "Exp. écr."], dictee: ["Dictée", "Dictée"], lecture: ["Lecture", "Lect."],
  exp_texte: ["Exploitation de texte", "Exp. texte"], eveil_milieu: ["Éveil au milieu", "Éveil"], eps: ["EPS", "EPS"],
};
const CP_DEBUT = ["graphisme", "discr_visuelle", "maths", "edhc", "dessin", "poes_chant"];
const CP_SUITE = ["ecriture", "copie", "exp_ecrite", "dictee", "edhc", "maths", "dessin", "poes_chant", "lecture"];
const QUATRE = ["exp_texte", "dictee", "eveil_milieu", "maths"];
// sur : note de référence de la moyenne ; matieres(c) : matières de la composition c ; max : maximum par défaut de chaque matière
const BAREMES = {
  CP1: { sur: 10, matieres: (c) => (c === 1 ? CP_DEBUT : CP_SUITE), max: {}, reglable: false },
  CP2: { sur: 10, matieres: () => CP_SUITE, max: {}, reglable: false },
  CE1: { sur: 10, matieres: () => QUATRE, max: { exp_texte: 30, dictee: 20, eveil_milieu: 30, maths: 30 }, reglable: true },
  CE2: { sur: 20, matieres: () => QUATRE, max: { exp_texte: 50, dictee: 20, eveil_milieu: 50, maths: 50 }, reglable: true },
  CM1: { sur: 20, matieres: () => QUATRE, max: { exp_texte: 50, dictee: 20, eveil_milieu: 50, maths: 50 }, reglable: true },
  CM2: { sur: 20, matieres: (c) => (c >= 3 ? [...QUATRE, "eps"] : QUATRE), max: { exp_texte: 50, dictee: 20, eveil_milieu: 50, maths: 50, eps: 10 }, reglable: true, sansBilan: true },
};
const COMPOS = [1, 2, 3, 4];
const libelleCompo = (niv, c, court = false) => niv === "CM2" && c >= 3
  ? (court ? `Ex. blanc ${c - 2}` : `Examen blanc ${c - 2}`) : (court ? `Compo ${c}` : `Composition ${c}`);
const arrondi = (x) => Math.round((x + 1e-9) * 100) / 100;
const nombreFr = (x, dec = 2) => (x == null ? "—" : x.toFixed(dec).replace(".", ","));
const noteFr = (x) => (x == null ? "" : String(arrondi(x)).replace(".", ",")); // 30,5 et non 30,50 ; 12 et non 12,00

function notesDe(d) {
  if (!d.notes || typeof d.notes !== "object") d.notes = {};
  d.notes.compositions = d.notes.compositions || {};
  return d.notes;
}
// Barème effectif d'une composition : matières (avec maximum), note de référence, diviseur, seuil d'admission
function bareme(d, c) {
  const niv = niveauClasse(d), b = BAREMES[niv];
  if (!b) return null;
  const reglage = (d.notes && d.notes.max) || {};
  const matieres = b.matieres(c).map((id) => ({ id, nom: MATIERES[id][0], court: MATIERES[id][1],
    max: b.reglable && Number(reglage[id]) > 0 ? Number(reglage[id]) : b.max[id] || b.sur }));
  const totalMax = matieres.reduce((s, m) => s + m.max, 0);
  return { niveau: niv, sur: b.sur, seuil: b.sur / 2, matieres, totalMax, diviseur: totalMax / b.sur, reglable: b.reglable, sansBilan: !!b.sansBilan };
}
// Appréciation selon la note de référence (10 ou 20)
function appreciation(moy, sur) {
  if (moy == null) return "";
  const t = sur === 10 ? [5, 6.5, 7.5, 9] : [10, 12, 15, 17.5];
  return moy < t[0] ? "Insuffisant" : moy < t[1] ? "Passable" : moy < t[2] ? "Assez bien" : moy < t[3] ? "Bien" : "Excellent";
}
// Lit une note tapée (« 7,5 » ou « 7.5 ») : nombre valide, "" (vide) ou null (invalide)
function lireNote(txt, max) {
  const t = String(txt ?? "").trim().replace(",", ".");
  if (t === "") return "";
  if (!/^\d{1,3}(\.\d{1,2})?$/.test(t)) return null;
  const n = Number(t);
  return n >= 0 && n <= max ? n : null;
}
// Rangs avec ex aequo : deux élèves à 7,50 sont 3e tous les deux, le suivant est 5e
function classer(lignes, cle) {
  const classes = lignes.filter((l) => l[cle] != null).sort((a, b) => b[cle] - a[cle]);
  classes.forEach((l, i) => {
    l.rang = i > 0 && classes[i - 1][cle] === l[cle] ? classes[i - 1].rang : i + 1;
  });
  classes.forEach((l) => { l.exaequo = classes.filter((x) => x.rang === l.rang).length > 1; });
}
const rangTexte = (l) => (l.rang == null ? "" : (l.rang === 1 ? (l.e.sexe === "F" ? "1re" : "1er") : l.rang + "e") + (l.exaequo ? " ex" : ""));

// Résultats d'une composition : une ligne par élève + statistiques
function resultatsCompo(d, c) {
  const b = bareme(d, c);
  const compo = notesDe(d).compositions[c] || {};
  const absents = new Set(compo.absents || []);
  const lignes = (d.eleves || []).map((e, i) => {
    const notes = b.matieres.map((m) => { const v = compo.m && compo.m[m.id] ? compo.m[m.id][e.id] : undefined; return typeof v === "number" ? v : null; });
    const saisies = notes.filter((v) => v != null).length, absent = absents.has(e.id);
    const complet = !absent && saisies === b.matieres.length;
    const total = saisies ? arrondi(notes.reduce((s, v) => s + (v || 0), 0)) : null;
    const moyenne = complet ? arrondi(total / b.diviseur) : null;
    return { e, n: i + 1, notes, saisies, absent, complet, total, moyenne, appreciation: appreciation(moyenne, b.sur), admis: moyenne != null && moyenne >= b.seuil };
  });
  classer(lignes, "moyenne");
  return { b, lignes, stats: statistiques(lignes, "moyenne", b.seuil) };
}
function statistiques(lignes, cle, seuil) {
  const cl = lignes.filter((l) => l[cle] != null), moys = cl.map((l) => l[cle]);
  const admis = cl.filter((l) => l[cle] >= seuil), compte = (l, s) => l.filter((x) => x.e.sexe === s).length;
  return {
    effectif: lignes.length, effG: compte(lignes, "G"), effF: compte(lignes, "F"), classes: cl.length, absents: lignes.filter((l) => l.absent).length,
    moyenne: moys.length ? arrondi(moys.reduce((s, x) => s + x, 0) / moys.length) : null,
    forte: moys.length ? Math.max(...moys) : null, faible: moys.length ? Math.min(...moys) : null,
    admis: admis.length, admisG: compte(admis, "G"), admisF: compte(admis, "F"),
    taux: cl.length ? arrondi((admis.length / cl.length) * 100) : null,
  };
}
// Bilan annuel. « officielle » : (moyenne des compositions 1 à 3 + composition 4 × 2) ÷ 3 ; « iepp » : (C1 + C2 + C3 + C4 × 2) ÷ 5 (sur les compositions faites)
function bilanAnnuel(d) {
  const formule = notesDe(d).formule === "iepp" ? "iepp" : "officielle";
  const parCompo = COMPOS.map((c) => resultatsCompo(d, c));
  const b = parCompo[3].b;
  const lignes = (d.eleves || []).map((e, i) => {
    const moys = parCompo.map((r) => r.lignes[i].moyenne);
    let annuelle = null;
    if (formule === "officielle") {
      const avant = moys.slice(0, 3).filter((x) => x != null);
      if (moys[3] != null && avant.length) annuelle = arrondi((avant.reduce((s, x) => s + x, 0) / avant.length + moys[3] * 2) / 3);
    } else {
      const poids = moys.map((x, k) => (x == null ? 0 : k === 3 ? 2 : 1)), p = poids.reduce((s, x) => s + x, 0);
      if (p) annuelle = arrondi(moys.reduce((s, x, k) => s + (x || 0) * poids[k], 0) / p);
    }
    return { e, n: i + 1, moys, annuelle, admis: annuelle != null && annuelle >= b.seuil, decision: annuelle == null ? "" : annuelle >= b.seuil ? "Admis" : "Refusé" };
  });
  classer(lignes, "annuelle");
  return { b, formule, lignes, stats: statistiques(lignes, "annuelle", b.seuil) };
}

// ---------- Écrans ----------
function enTeteNotes(id, titre, retour, sous = "") {
  return `<a href="${retour}" class="btn btn-text back">${ic("back")} ${retour.endsWith("/notes") ? "Notes et moyennes" : "Ma classe"}</a>
    <div class="page-head"><div><h1>${titre}</h1>${sous ? `<p class="muted">${sous}</p>` : ""}</div></div>`;
}
function renderNotesHome(id) {
  const c = state.store.classes[id];
  if (!c || c.deleted) { location.hash = "#/"; return; }
  const d = c.data, niv = niveauClasse(d);
  if (!BAREMES[niv]) {
    setView(`${enTeteNotes(id, "Notes et moyennes", `#/classe/${id}`)}
      <section class="card"><h2>Quel est le niveau de la classe ?</h2><p class="muted" style="margin:6px 0 14px">Il fixe les matières et le barème.</p>
      <div class="levels">${NIVEAUX.map((n) => `<button class="level" data-niv="${n}" aria-pressed="false">${n}</button>`).join("")}</div></section>`);
    view.querySelectorAll("[data-niv]").forEach((bt) => (bt.onclick = () => { update(id, (dd) => { dd.niveau = bt.dataset.niv; }); renderNotesHome(id); }));
    return;
  }
  const b1 = bareme(d, 1);
  const cartes = COMPOS.map((k) => {
    const r = resultatsCompo(d, k), total = r.lignes.length * r.b.matieres.length, saisies = r.lignes.reduce((s, l) => s + (l.absent ? r.b.matieres.length : l.saisies), 0);
    const fini = total && saisies === total;
    return `<a class="card class-card compo-carte" href="#/classe/${id}/notes/${k}">
      <span class="badge ${fini ? "" : "mango"}">${fini ? ic("check") : `<b class="num">${k}</b>`}</span>
      <span class="grow"><h2>${libelleCompo(niv, k)}</h2>
        <span class="muted">${saisies ? `${r.stats.classes} élève${r.stats.classes > 1 ? "s" : ""} classé${r.stats.classes > 1 ? "s" : ""}${r.stats.moyenne != null ? ` · moyenne de la classe ${nombreFr(r.stats.moyenne)}` : ""}` : "Pas encore de notes"}</span>
        ${total ? `<span class="meter"><span style="--w:${Math.round((saisies / total) * 100)}%"></span></span>` : ""}</span>
      ${ic("chev", "ic chev")}</a>`;
  }).join("");
  setView(`${enTeteNotes(id, "Notes et moyennes", `#/classe/${id}`, `${esc(d.classe || niv)} · notes sur ${b1.sur} · admis à partir de ${b1.seuil}`)}
    ${(d.eleves || []).length ? "" : `<div class="alert alert-info">Ajoutez d’abord vos élèves dans <a href="#/classe/${id}">Ma classe</a>.</div>`}
    ${cartes}
    ${b1.sansBilan ? `<p class="muted small" style="margin:4px 4px 16px">Au CM2, pas de bilan annuel : les examens blancs préparent le CEPE.</p>`
      : `<a class="card class-card" href="#/classe/${id}/notes/bilan"><span class="badge orange">${ic("chart")}</span>
        <span class="grow"><h2>Bilan annuel</h2><span class="muted">Moyenne annuelle, rang et décision : admis ou refusé.</span></span>${ic("chev", "ic chev")}</a>`}
    <section class="card"><div class="card-head"><span class="badge">${ic("edit")}</span><h2>Barème</h2></div>
      <p class="muted small" style="margin:-6px 0 8px">Moyenne = total ÷ ${nombreFr(arrondi(b1.diviseur), b1.diviseur % 1 ? 2 : 0)}${niv === "CP1" ? " (composition 1 : 6 matières, puis 9)" : niv === "CM2" ? " (examens blancs : EPS en plus)" : ""}</p>
      ${b1.matieres.map((m) => `<div class="kv"><span>${m.nom}</span><b class="num">/ ${m.max}</b></div>`).join("")}
      ${b1.reglable ? `<button class="btn btn-ghost btn-sm" id="regBareme" style="margin-top:10px">Modifier les maximums</button>` : ""}
      <p class="muted small" style="margin-top:8px">Votre IEPP utilise un autre barème ? Écrivez-nous sur WhatsApp, nous l’ajouterons.</p></section>`);
  const rb = $("#regBareme");
  if (rb) rb.onclick = () => reglerBareme(id);
}
function reglerBareme(id) {
  const d = state.store.classes[id].data, niv = niveauClasse(d), b = BAREMES[niv];
  const ids = [...new Set(COMPOS.flatMap((k) => b.matieres(k)))];
  const actuel = (k) => (Number((d.notes && d.notes.max || {})[k]) > 0 ? Number(d.notes.max[k]) : b.max[k]);
  const bg = document.createElement("div");
  bg.className = "sheet-bg";
  bg.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="barTitle"><h2 id="barTitle">Maximums des matières (${niv})</h2>
    <p class="muted small" style="margin-bottom:10px">La moyenne reste sur ${b.sur} : le diviseur se calcule tout seul.</p>
    ${ids.map((k) => `<label class="field"><span>${MATIERES[k][0]}</span><input class="input num" inputmode="numeric" data-mat="${k}" value="${actuel(k)}"></label>`).join("")}
    <p class="muted small" id="barDiv"></p>
    <div class="row-actions"><button class="btn btn-text" id="barDefaut">Valeurs de départ</button><button class="btn btn-accent" id="barOk">Enregistrer</button></div></div>`;
  document.body.appendChild(bg);
  const lire = () => Object.fromEntries([...bg.querySelectorAll("[data-mat]")].map((i) => [i.dataset.mat, Number(i.value)]));
  const maj = () => { const v = lire(), t = QUATRE.reduce((s, k) => s + (v[k] || 0), 0); $("#barDiv", bg).textContent = `Diviseur : ${nombreFr(arrondi(t / b.sur))}`; };
  bg.querySelectorAll("[data-mat]").forEach((i) => i.addEventListener("input", maj)); maj();
  bg.addEventListener("click", (e) => { if (e.target === bg) bg.remove(); });
  $("#barDefaut", bg).onclick = () => { bg.querySelectorAll("[data-mat]").forEach((i) => { i.value = b.max[i.dataset.mat]; }); maj(); };
  $("#barOk", bg).onclick = () => {
    const v = lire();
    if (Object.values(v).some((x) => !Number.isInteger(x) || x < 1 || x > 200)) return toast("Chaque maximum est un nombre entier entre 1 et 200.");
    update(id, (dd) => { notesDe(dd).max = v; });
    bg.remove(); toast("Barème enregistré."); renderNotesHome(id);
  };
}

function renderNotesCompo(id, k, mode) {
  const c = state.store.classes[id];
  if (!c || c.deleted) { location.hash = "#/"; return; }
  const d = c.data, niv = niveauClasse(d);
  if (!BAREMES[niv]) { location.hash = `#/classe/${id}/notes`; return; }
  const b = bareme(d, k), compo = notesDe(d).compositions[k] || {};
  const cleMat = `ficheo:notes:mat:${id}:${k}`;
  let mat = sessionStorage.getItem(cleMat);
  if (!b.matieres.some((m) => m.id === mat)) mat = b.matieres[0].id;
  const onglets = `<nav class="tabs tabs4">${COMPOS.map((x) => `<a class="tab" href="#/classe/${id}/notes/${x}${mode === "resultats" ? "/resultats" : ""}" aria-current="${x === k}">${libelleCompo(niv, x, true)}</a>`).join("")}</nav>`;
  const modes = `<div class="seg"><a href="#/classe/${id}/notes/${k}" aria-current="${mode !== "resultats"}">Saisir les notes</a><a href="#/classe/${id}/notes/${k}/resultats" aria-current="${mode === "resultats"}">Résultats</a></div>`;
  const head = `${enTeteNotes(id, libelleCompo(niv, k), `#/classe/${id}/notes`)}${onglets}
    <label class="field" style="max-width:240px"><span>Date de la composition</span><input class="input num" type="date" id="dateCompo" value="${esc(compo.date || "")}"></label>${modes}`;
  if (!(d.eleves || []).length) { setView(head + `<div class="alert alert-info">Ajoutez d’abord vos élèves dans <a href="#/classe/${id}">Ma classe</a>.</div>`); brancherDate(); return; }

  if (mode === "resultats") {
    const r = resultatsCompo(d, k), s = r.stats;
    const ordre = [...r.lignes].sort((a, b2) => (a.rang ?? 1e9) - (b2.rang ?? 1e9) || a.n - b2.n);
    setView(head + `<section class="card"><div class="stats">
        <div class="stat"><b>${nombreFr(s.moyenne)}</b><span>moyenne de la classe</span></div>
        <div class="stat"><b>${s.admis}/${s.classes}</b><span>admis</span></div>
        <div class="stat"><b>${s.taux == null ? "—" : nombreFr(s.taux, s.taux % 1 ? 1 : 0) + "\u00a0%"}</b><span>de réussite</span></div></div>
        <ol class="resultats">${ordre.map((l) => `<li class="${l.moyenne == null ? "attente" : l.admis ? "ok" : "ko"}"><span class="rg num">${rangTexte(l) || "—"}</span>
          <span class="grow"><b>${esc(l.e.nom || "Sans nom")}</b><span class="muted small">${l.absent ? "Absent" : l.complet ? `Total ${noteFr(l.total)} / ${r.b.totalMax}` : `${l.saisies}/${r.b.matieres.length} notes`}</span></span>
          <span class="moy"><b class="num">${nombreFr(l.moyenne)}</b><span class="small">${l.appreciation}</span></span></li>`).join("")}</ol></section>
      <div class="row-actions"><a class="btn btn-accent" href="#/classe/${id}/notes/${k}/fiche">${ic("print")} Fiche de résultats</a>
        <button class="btn btn-ghost" id="exporter">Exporter (Excel)</button></div>`);
    brancherDate();
    $("#exporter").onclick = () => exporterNotes(id, k);
    return;
  }

  const m = b.matieres.find((x) => x.id === mat), absents = new Set(compo.absents || []);
  const valeur = (e) => { const v = compo.m && compo.m[mat] ? compo.m[mat][e.id] : undefined; return typeof v === "number" ? String(v).replace(".", ",") : ""; };
  const compte = (mid) => { const cp = notesDe(d).compositions[k] || {}; return (d.eleves || []).filter((e) => absents.has(e.id) || (cp.m && cp.m[mid] && typeof cp.m[mid][e.id] === "number")).length; };
  setView(head + `<div class="mat-choix" role="tablist">${b.matieres.map((x) => `<button class="chip" role="tab" data-mat="${x.id}" aria-selected="${x.id === mat}">${x.nom}<span class="num">${compte(x.id)}/${d.eleves.length}</span></button>`).join("")}</div>
    <section class="card"><div class="card-head"><h2>${m.nom} <span class="muted num">/ ${m.max}</span></h2></div>
      <p class="muted small" style="margin:-8px 0 10px">Tapez la note puis « Suivant » sur le clavier. Virgule acceptée (7,5).</p>
      <ol class="saisie">${d.eleves.map((e, i) => `<li data-e="${esc(e.id)}" class="${absents.has(e.id) ? "absent" : ""}"><span class="n">${i + 1}</span><span class="grow nom">${esc(e.nom || "Sans nom")}</span>
        <input class="input num note" inputmode="decimal" enterkeyhint="next" autocomplete="off" aria-label="Note de ${esc(e.nom || "l’élève " + (i + 1))} en ${m.nom}, sur ${m.max}" value="${valeur(e)}" ${absents.has(e.id) ? "disabled" : ""}>
        <button type="button" class="abs" aria-pressed="${absents.has(e.id)}" title="Absent à cette composition">Abs</button></li>`).join("")}</ol></section>
    <a class="btn btn-accent btn-block" href="#/classe/${id}/notes/${k}/resultats">Voir les résultats</a>`);
  brancherDate();
  view.querySelectorAll(".chip").forEach((bt) => (bt.onclick = () => { sessionStorage.setItem(cleMat, bt.dataset.mat); renderNotesCompo(id, k, "saisie"); }));
  const champs = [...view.querySelectorAll(".saisie .note")];
  champs.forEach((inp, i) => {
    const eid = inp.closest("li").dataset.e;
    inp.addEventListener("input", () => {
      const v = lireNote(inp.value, m.max);
      inp.classList.toggle("bad", v === null);
      if (v === null) return;
      update(id, (dd) => {
        const cp = notesDe(dd).compositions[k] = notesDe(dd).compositions[k] || {};
        cp.m = cp.m || {}; cp.m[mat] = cp.m[mat] || {};
        if (v === "") delete cp.m[mat][eid]; else cp.m[mat][eid] = v;
      });
      const puce = view.querySelector(`.chip[data-mat="${mat}"] .num`);
      if (puce) puce.textContent = `${compte(mat)}/${d.eleves.length}`;
    });
    inp.addEventListener("blur", () => { if (lireNote(inp.value, m.max) === null) toast(`Note entre 0 et ${m.max}, avec 2 chiffres après la virgule au plus.`); });
    inp.addEventListener("keydown", (ev) => {
      if (ev.key !== "Enter") return;
      ev.preventDefault();
      const suivant = champs.slice(i + 1).find((x) => !x.disabled);
      if (suivant) suivant.focus(); else { inp.blur(); toast(`${m.nom} : toutes les notes sont saisies.`); }
    });
  });
  view.querySelectorAll(".saisie .abs").forEach((bt) => (bt.onclick = () => {
    const eid = bt.closest("li").dataset.e;
    update(id, (dd) => {
      const cp = notesDe(dd).compositions[k] = notesDe(dd).compositions[k] || {};
      const s = new Set(cp.absents || []);
      if (s.has(eid)) s.delete(eid); else s.add(eid);
      cp.absents = [...s];
    });
    renderNotesCompo(id, k, "saisie");
  }));
  function brancherDate() {
    $("#dateCompo").onchange = (ev) => update(id, (dd) => { const cp = notesDe(dd).compositions[k] = notesDe(dd).compositions[k] || {}; cp.date = ev.target.value; });
  }
}

function renderNotesBilan(id) {
  const c = state.store.classes[id];
  if (!c || c.deleted) { location.hash = "#/"; return; }
  const d = c.data;
  if (!BAREMES[niveauClasse(d)] || bareme(d, 4).sansBilan) { location.hash = `#/classe/${id}/notes`; return; }
  const r = bilanAnnuel(d), s = r.stats;
  const ordre = [...r.lignes].sort((a, b) => (a.rang ?? 1e9) - (b.rang ?? 1e9) || a.n - b.n);
  setView(`${enTeteNotes(id, "Bilan annuel", `#/classe/${id}/notes`)}
    <section class="card"><h2>Formule de la moyenne annuelle</h2>
      <label class="check" style="margin-top:10px"><input type="radio" name="formule" value="officielle" ${r.formule === "officielle" ? "checked" : ""}><span>(Moyenne des compositions 1 à 3 + composition 4 × 2) ÷ 3</span></label>
      <label class="check"><input type="radio" name="formule" value="iepp" ${r.formule === "iepp" ? "checked" : ""}><span>(C1 + C2 + C3 + C4 × 2) ÷ 5</span></label>
      <p class="muted small" style="margin-top:6px">Suivez la consigne de votre IEPP. La composition 4 est la composition de passage.</p></section>
    <section class="card"><div class="stats">
        <div class="stat"><b>${nombreFr(s.moyenne)}</b><span>moyenne annuelle de la classe</span></div>
        <div class="stat"><b>${s.admis}/${s.classes}</b><span>admis</span></div>
        <div class="stat"><b>${s.taux == null ? "—" : nombreFr(s.taux, s.taux % 1 ? 1 : 0) + "\u00a0%"}</b><span>de réussite</span></div></div>
      <ol class="resultats">${ordre.map((l) => `<li class="${l.annuelle == null ? "attente" : l.admis ? "ok" : "ko"}"><span class="rg num">${rangTexte(l) || "—"}</span>
        <span class="grow"><b>${esc(l.e.nom || "Sans nom")}</b><span class="muted small num">${l.moys.map((x) => nombreFr(x)).join(" · ")}</span></span>
        <span class="moy"><b class="num">${nombreFr(l.annuelle)}</b><span class="small">${l.decision}</span></span></li>`).join("")}</ol></section>
    <div class="row-actions"><a class="btn btn-accent" href="#/classe/${id}/notes/bilan/fiche">${ic("print")} Fiche du bilan</a>
      <a class="btn btn-ghost" href="#/classe/${id}/notes/admis/fiche">Liste des admis</a>
      <button class="btn btn-ghost" id="exporter">Exporter (Excel)</button></div>`);
  view.querySelectorAll("[name=formule]").forEach((i) => (i.onchange = () => { update(id, (dd) => { notesDe(dd).formule = i.value; }); renderNotesBilan(id); }));
  $("#exporter").onclick = () => exporterNotes(id, "bilan");
}

// ---------- Fiches à imprimer ----------
function enTeteFiche(d, titre) {
  return `<table class="nf-head"><tr><td><b>DRENAET :</b> ${esc(d.drena)}</td><td><b>IEPP :</b> ${esc(d.iepp)}</td><td><b>École :</b> ${esc(d.ecole)}</td></tr>
    <tr><td><b>Classe :</b> ${esc(d.classe || niveauClasse(d))}</td><td><b>Enseignant :</b> ${esc(d.enseignant)}</td><td><b>Année scolaire :</b> ${esc(d.annee)}</td></tr></table>
    <h1 class="nf-title">${titre}</h1>`;
}
function piedFiche(s, effTexte) {
  return `<table class="nf-stats"><tr>
      <td><b>Effectif :</b> ${s.effectif} (G ${s.effG} · F ${s.effF})</td><td><b>${effTexte} :</b> ${s.classes}</td>
      <td><b>Moyenne de la classe :</b> ${nombreFr(s.moyenne)}</td><td><b>Plus forte :</b> ${nombreFr(s.forte)} · <b>plus faible :</b> ${nombreFr(s.faible)}</td></tr>
    <tr><td colspan="2"><b>Admis :</b> ${s.admis} (G ${s.admisG} · F ${s.admisF})</td><td colspan="2"><b>Taux de réussite :</b> ${s.taux == null ? "—" : nombreFr(s.taux) + "\u00a0%"}</td></tr></table>
    <div class="nf-sign"><span>L’enseignant</span><span>Le directeur</span></div>`;
}
function ficheCompo(d, k) {
  const r = resultatsCompo(d, k), b = r.b, compo = notesDe(d).compositions[k] || {};
  const date = compo.date ? new Date(compo.date + "T12:00:00").toLocaleDateString("fr-FR") : "";
  return `${enTeteFiche(d, `Résultats — ${libelleCompo(b.niveau, k)}${date ? ` du ${date}` : ""}`)}
    <table class="nf"><thead><tr><th class="c-n">N°</th><th class="c-nom">Nom et prénoms</th><th class="c-s">S</th>
      ${b.matieres.map((m) => `<th class="c-m">${m.court}<br><span>/${m.max}</span></th>`).join("")}
      <th class="c-m">Total<br><span>/${b.totalMax}</span></th><th class="c-m">Moy.<br><span>/${b.sur}</span></th><th class="c-r">Rang</th><th class="c-a">Appréciation</th></tr></thead>
    <tbody>${r.lignes.map((l) => `<tr><td class="c-n">${l.n}</td><td class="c-nom">${esc(l.e.nom)}</td><td class="c-s">${esc(l.e.sexe || "")}</td>
      ${l.absent ? `<td colspan="${b.matieres.length + 4}" class="c-abs">Absent</td>`
        : `${l.notes.map((v) => `<td>${noteFr(v)}</td>`).join("")}<td>${l.complet ? noteFr(l.total) : ""}</td>
        <td><b>${l.moyenne == null ? "" : nombreFr(l.moyenne)}</b></td><td>${rangTexte(l)}</td><td class="c-a">${l.complet ? l.appreciation : "<i>Notes incomplètes</i>"}</td>`}</tr>`).join("")}</tbody></table>
    ${piedFiche(r.stats, "Classés")}`;
}
function ficheBilan(d, admisSeuls) {
  const r = bilanAnnuel(d), niv = r.b.niveau;
  let lignes = r.lignes;
  if (admisSeuls) lignes = lignes.filter((l) => l.admis).sort((a, b) => String(a.e.nom).localeCompare(String(b.e.nom), "fr"));
  const formule = r.formule === "iepp" ? "(C1 + C2 + C3 + C4 × 2) ÷ 5" : "(moyenne des compositions 1 à 3 + composition 4 × 2) ÷ 3";
  if (admisSeuls) return `${enTeteFiche(d, "Liste des élèves admis en classe supérieure")}
    <table class="nf"><thead><tr><th class="c-n">N°</th><th class="c-nom">Nom et prénoms</th><th class="c-s">S</th><th class="c-m">Moyenne annuelle</th><th class="c-r">Rang</th></tr></thead>
    <tbody>${lignes.map((l, i) => `<tr><td class="c-n">${i + 1}</td><td class="c-nom">${esc(l.e.nom)}</td><td class="c-s">${esc(l.e.sexe || "")}</td><td><b>${nombreFr(l.annuelle)}</b></td><td>${rangTexte(l)}</td></tr>`).join("")
      || `<tr><td colspan="5" class="c-abs">Aucun élève admis pour l’instant.</td></tr>`}</tbody></table>
    <p class="nf-note">Admis : moyenne annuelle d’au moins ${r.b.seuil} sur ${r.b.sur}. Moyenne annuelle = ${formule}.</p>${piedFiche(r.stats, "Classés")}`;
  return `${enTeteFiche(d, "Bilan annuel des résultats")}
    <table class="nf"><thead><tr><th class="c-n">N°</th><th class="c-nom">Nom et prénoms</th><th class="c-s">S</th>
      ${COMPOS.map((k) => `<th class="c-m">${libelleCompo(niv, k, true)}</th>`).join("")}<th class="c-m">Moy. annuelle</th><th class="c-r">Rang</th><th class="c-a">Décision</th></tr></thead>
    <tbody>${lignes.map((l) => `<tr><td class="c-n">${l.n}</td><td class="c-nom">${esc(l.e.nom)}</td><td class="c-s">${esc(l.e.sexe || "")}</td>
      ${l.moys.map((x) => `<td>${x == null ? "" : nombreFr(x)}</td>`).join("")}<td><b>${l.annuelle == null ? "" : nombreFr(l.annuelle)}</b></td><td>${rangTexte(l)}</td><td class="c-a">${l.decision}</td></tr>`).join("")}</tbody></table>
    <p class="nf-note">Moyennes sur ${r.b.sur}. Moyenne annuelle = ${formule}. Admis à partir de ${r.b.seuil}.</p>${piedFiche(r.stats, "Classés")}`;
}
function renderNotesFiche(id, quoi) {
  const c = state.store.classes[id];
  if (!c || c.deleted) { location.hash = "#/"; return; }
  const d = c.data;
  if (!BAREMES[niveauClasse(d)]) { location.hash = `#/classe/${id}/notes`; return; }
  const k = Number(quoi), compo = COMPOS.includes(k);
  const retour = compo ? `#/classe/${id}/notes/${k}/resultats` : `#/classe/${id}/notes/bilan`;
  document.body.classList.add("print-mode");
  setView(`<div class="no-print">
      <a href="${retour}" class="btn btn-text back">${ic("back")} ${compo ? "Résultats" : "Bilan annuel"}</a>
      <div class="page-head"><div><h1>Fiche à imprimer</h1><p class="muted">A4 vertical, remplie automatiquement.</p></div></div>
      <div class="row-actions" style="margin-bottom:16px"><button class="btn btn-accent" id="print">${ic("print")} Imprimer ou enregistrer en PDF</button></div>
    </div>
    <div class="fiche-wrap"><div class="fiche nf-fiche" id="fiche">${compo ? ficheCompo(d, k) : ficheBilan(d, quoi === "admis")}</div></div>`);
  porteImpression(compo ? "notes-compo" : "notes-bilan");
  const fit = () => { const w = $(".fiche-wrap"), f = $("#fiche"); if (!w || !f) return; const s = Math.min(1, w.clientWidth / f.offsetWidth); f.style.transform = `scale(${s})`; w.style.height = f.offsetHeight * s + "px"; };
  fit(); window.onresize = fit;
}

// Export Excel (CSV lisible par Excel en français : « ; », BOM). Payant comme l'impression.
function exporterNotes(id, quoi) {
  const s = statutAcces();
  if (!s.peutImprimer) { toast("L’export est réservé à l’essai et aux abonnés."); location.hash = "#/abonnement"; return; }
  const d = state.store.classes[id].data, niv = niveauClasse(d);
  const cell = (v) => { let t = v == null ? "" : String(v); if (/^[=+\-@\t\r]/.test(t)) t = "'" + t; return /[";\n\r]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };
  let lignes, nom;
  if (quoi === "bilan") {
    const r = bilanAnnuel(d);
    lignes = [["N°", "Nom et prénoms", "Sexe", ...COMPOS.map((k) => libelleCompo(niv, k)), "Moyenne annuelle", "Rang", "Décision"],
      ...r.lignes.map((l) => [l.n, l.e.nom, l.e.sexe, ...l.moys.map((x) => nombreFr(x === null ? null : x).replace("—", "")), l.annuelle == null ? "" : nombreFr(l.annuelle), rangTexte(l), l.decision])];
    nom = "bilan-annuel";
  } else {
    const r = resultatsCompo(d, quoi);
    lignes = [["N°", "Nom et prénoms", "Sexe", ...r.b.matieres.map((m) => `${m.nom} /${m.max}`), `Total /${r.b.totalMax}`, `Moyenne /${r.b.sur}`, "Rang", "Appréciation"],
      ...r.lignes.map((l) => [l.n, l.e.nom, l.e.sexe, ...(l.absent ? r.b.matieres.map(() => "abs") : l.notes.map((v) => (v == null ? "" : String(v).replace(".", ",")))),
        l.complet ? noteFr(l.total) : "", l.moyenne == null ? "" : nombreFr(l.moyenne), rangTexte(l), l.absent ? "Absent" : l.appreciation])];
    nom = libelleCompo(niv, quoi).toLowerCase().replace(/\s+/g, "-");
  }
  const csv = "﻿" + lignes.map((l) => l.map(cell).join(";")).join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  a.download = `ficheo-${(d.classe || niv).replace(/[^\wÀ-ÿ-]+/g, "-")}-${nom}.csv`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  journalImpression("notes-export", s.statut);
  toast("Fichier enregistré : ouvrez-le avec Excel ou Google Sheets.");
}

function routeNotes(hash) {
  let m = hash.match(/^#\/classe\/([A-Za-z0-9]+)\/notes\/([1-4]|bilan|admis)\/fiche$/);
  if (m) { renderNotesFiche(m[1], m[2]); return true; }
  m = hash.match(/^#\/classe\/([A-Za-z0-9]+)\/notes\/bilan$/);
  if (m) { renderNotesBilan(m[1]); return true; }
  m = hash.match(/^#\/classe\/([A-Za-z0-9]+)\/notes\/([1-4])(\/resultats)?$/);
  if (m) { renderNotesCompo(m[1], Number(m[2]), m[3] ? "resultats" : "saisie"); return true; }
  m = hash.match(/^#\/classe\/([A-Za-z0-9]+)\/notes$/);
  if (m) { renderNotesHome(m[1]); return true; }
  return false;
}
