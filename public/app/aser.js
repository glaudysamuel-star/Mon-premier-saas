// Fichéo — module Test ASER : passage élève par élève, résultats, fiche officielle.
// Utilise les fonctions communes définies dans app.js ($, ic, esc, update, state…).
"use strict";

const ASER = {
  periodes: [
    { k: "debut", label: "Début", titre: "DEBUT" },
    { k: "mi", label: "Mi-parcours", titre: "MI-PARCOURS" },
    { k: "fin", label: "Fin", titre: "FIN" },
  ],
  fr: ["Débutant", "Lettre", "Mot", "Paragraphe", "Histoire", "Compréhension"],
  ma: ["Débutant", "1 chiffre", "2 chiffres", "Soustraction", "Division"],
  outils: 4,
};

// Numéro d'outil proposé : différent pour deux élèves qui se suivent
// et différent pour un même élève d'un test à l'autre.
const outilPropose = (i, pIndex) => ((i + pIndex) % ASER.outils) + 1;

function aserData(d) {
  d.tests = d.tests || {};
  d.tests.aser = d.tests.aser || {};
  for (const p of ASER.periodes) d.tests.aser[p.k] = d.tests.aser[p.k] || { periode: "", res: {} };
  return d.tests.aser;
}
const resultat = (d, p, eleveId) => aserData(d)[p].res[eleveId] || null;
const estTeste = (r) => r && (r.fr?.niveau != null || r.ma?.niveau != null);

// « Arrivé après l'enquête de début » : pas de résultat au début, mais un résultat plus tard
function arriveApres(d, e) {
  if (typeof e.arriveApres === "boolean") return e.arriveApres;
  const a = aserData(d);
  return !estTeste(a.debut.res[e.id]) && (estTeste(a.mi.res[e.id]) || estTeste(a.fin.res[e.id]));
}

function statsPeriode(d, p) {
  const eleves = (d.eleves || []).slice(0, MAX_ELEVES);
  const s = { testes: 0, fr: ASER.fr.map(() => ({ t: 0, g: 0, f: 0 })), ma: ASER.ma.map(() => ({ t: 0, g: 0, f: 0 })), incomplets: [], mentor: 0 };
  for (const e of eleves) {
    const r = resultat(d, p, e.id);
    if (!estTeste(r)) continue;
    s.testes++;
    if (r.mentor) s.mentor++;
    for (const m of ["fr", "ma"]) {
      const n = r[m]?.niveau;
      if (n == null) { s.incomplets.push({ e, m }); continue; }
      s[m][n].t++;
      if (e.sexe === "G") s[m][n].g++;
      if (e.sexe === "F") s[m][n].f++;
    }
  }
  return s;
}

// ---------- Écran : vue d'ensemble du test ----------
function renderAserHome(id, pSel) {
  const c = state.store.classes[id];
  if (!c || c.deleted) { location.hash = "#/"; return; }
  const d = c.data, a = aserData(d), eleves = (d.eleves || []).slice(0, MAX_ELEVES);
  const p = ASER.periodes.find((x) => x.k === pSel) ? pSel : (ASER.periodes.slice().reverse().find((x) => statsPeriode(d, x.k).testes) || ASER.periodes[0]).k;
  const s = statsPeriode(d, p);
  const pi = ASER.periodes.findIndex((x) => x.k === p);
  const pct = eleves.length ? Math.round((s.testes / eleves.length) * 100) : 0;

  const tabs = ASER.periodes.map((x) => {
    const n = statsPeriode(d, x.k).testes;
    return `<a href="#/classe/${id}/aser/${x.k}" class="tab" aria-current="${x.k === p}">${x.label}<span class="num">${n}/${eleves.length}</span></a>`;
  }).join("");

  const bars = (m) => {
    const lv = ASER[m], max = Math.max(1, ...s[m].map((x) => x.t));
    return lv.map((nom, i) => `<div class="bar-row"><span class="bar-label">${nom}</span><span class="bar-track"><span class="bar-fill ${m}" style="--w:${(s[m][i].t / max) * 100}%"></span></span><span class="bar-val num">${s[m][i].t}</span><span class="bar-gf muted">${s[m][i].g} G · ${s[m][i].f} F</span></div>`).join("");
  };

  const groupes = (m) => ASER[m].map((nom, i) => {
    const l = eleves.filter((e) => resultat(d, p, e.id)?.[m]?.niveau === i);
    return l.length ? `<details class="group"><summary><b>${nom}</b> <span class="num muted">${l.length}</span></summary><p>${l.map((e) => esc(e.nom || "Sans nom")).join(", ")}</p></details>` : "";
  }).join("");

  // Progression début → fin (ou → mi-parcours)
  const cible = statsPeriode(d, "fin").testes ? "fin" : statsPeriode(d, "mi").testes ? "mi" : null;
  let prog = "";
  if (cible && statsPeriode(d, "debut").testes) {
    const lab = ASER.periodes.find((x) => x.k === cible).label;
    const ligne = (m) => {
      let plus = 0, egal = 0, moins = 0, n = 0;
      for (const e of eleves) {
        const a0 = resultat(d, "debut", e.id)?.[m]?.niveau, a1 = resultat(d, cible, e.id)?.[m]?.niveau;
        if (a0 == null || a1 == null) continue;
        n++; if (a1 > a0) plus++; else if (a1 === a0) egal++; else moins++;
      }
      return n ? `<div class="prog"><h3>${m === "fr" ? "Français" : "Mathématiques"}</h3><div class="prog-bar"><span class="up" style="flex:${plus}"></span><span class="eq" style="flex:${egal}"></span><span class="down" style="flex:${moins}"></span></div>
        <p class="muted"><b class="num" style="color:var(--color-success)">${plus}</b> ont progressé · <b class="num">${egal}</b> au même niveau · <b class="num" style="color:var(--color-error)">${moins}</b> ont baissé <span class="muted">(sur ${n} élèves testés aux deux)</span></p></div>` : "";
    };
    prog = `<section class="card"><div class="card-head"><span class="badge">${ic("chart")}</span><h2>Progression Début → ${lab}</h2></div>${ligne("fr")}${ligne("ma")}</section>`;
  }

  setView(`<a href="#/classe/${id}" class="btn btn-text back">${ic("back")} ${esc(d.classe || "Ma classe")}</a>
    <div class="page-head"><div><h1>Test ASER</h1><p class="muted">${esc(d.classe || "")}${d.annee ? " · " + esc(d.annee) : ""}</p></div></div>
    ${eleves.length ? "" : `<div class="alert alert-warning">Ajoutez d’abord vos élèves dans <a href="#/classe/${id}">Ma classe</a>.</div>`}
    <nav class="tabs" aria-label="Passage du test">${tabs}</nav>

    <section class="card">
      <label class="field" style="margin-bottom:12px"><span>Période du test ${ASER.periodes[pi].label.toLowerCase()}</span><input class="input" id="periode" placeholder="Ex. du 6 au 10 octobre 2026" value="${esc(a[p].periode)}"></label>
      <div class="progress-line"><span class="num big">${s.testes}<small>/${eleves.length}</small></span><span class="muted">élèves testés</span></div>
      <div class="meter"><span style="--w:${pct}%"></span></div>
      <div class="row-actions" style="margin-top:16px">
        <a class="btn btn-accent" href="#/classe/${id}/aser/${p}/${Math.max(0, eleves.findIndex((e) => !estTeste(resultat(d, p, e.id))))}" ${eleves.length ? "" : 'aria-disabled="true" style="pointer-events:none;opacity:.5"'}>${ic("edit")} ${s.testes ? (s.testes >= eleves.length ? "Revoir les résultats" : "Continuer le test") : "Commencer le test"}</a>
        <a class="btn btn-ghost" href="#/classe/${id}/aser-fiche">${ic("print")} Fiche à imprimer</a>
      </div>
    </section>

    ${s.incomplets.length ? `<div class="alert alert-warning"><b>À compléter :</b> ${s.incomplets.map((x) => `${esc(x.e.nom || "Sans nom")} (${x.m === "fr" ? "français" : "maths"})`).join(", ")}.</div>` : ""}

    ${s.testes ? `<section class="card"><div class="card-head"><span class="badge mango">${ic("chart")}</span><h2>Résultats · ${ASER.periodes[pi].label}</h2></div>
      <h3 class="sub">Français</h3>${bars("fr")}
      <h3 class="sub">Mathématiques</h3>${bars("ma")}
      <p class="muted" style="margin-top:12px">Vérifiés par un mentor : <b class="num">${s.mentor}</b></p></section>
      <section class="card"><div class="card-head"><span class="badge orange">${ic("users")}</span><h2>Groupes de niveau</h2></div>
      <p class="muted" style="margin:-8px 0 12px">Touchez un niveau pour voir les élèves.</p>
      <h3 class="sub">Français</h3>${groupes("fr")}<h3 class="sub">Mathématiques</h3>${groupes("ma")}</section>` : ""}
    ${prog}`);

  $("#periode").addEventListener("input", (ev) => update(id, (d) => { aserData(d)[p].periode = ev.target.value; }));
}

// ---------- Écran : passage élève par élève ----------
function renderAserPass(id, p, i) {
  const c = state.store.classes[id];
  if (!c || c.deleted) { location.hash = "#/"; return; }
  const d = c.data, eleves = (d.eleves || []).slice(0, MAX_ELEVES);
  if (!eleves.length) { location.hash = `#/classe/${id}/aser`; return; }
  i = Math.min(Math.max(0, i), eleves.length - 1);
  const e = eleves[i], pi = ASER.periodes.findIndex((x) => x.k === p), per = ASER.periodes[pi];
  const r = resultat(d, p, e.id) || {};
  const outil = (m) => r[m]?.outil ?? outilPropose(i, pi);
  const done = eleves.filter((x) => estTeste(resultat(d, p, x.id))).length;

  const bloc = (m, titre) => `<section class="card subject">
      <div class="subject-head"><h2>${titre}</h2>
        <div class="outil" role="group" aria-label="Numéro de l’outil ASER">${Array.from({ length: ASER.outils }, (_, k) => `<button type="button" data-m="${m}" data-outil="${k + 1}" aria-pressed="${outil(m) === k + 1}">${k + 1}</button>`).join("")}</div></div>
      <p class="muted small">Outil n° <b class="num">${outil(m)}</b>${r[m]?.outil ? "" : " (proposé)"} · Touchez le niveau atteint</p>
      <div class="levels">${ASER[m].map((nom, k) => `<button type="button" class="level" data-m="${m}" data-n="${k}" aria-pressed="${r[m]?.niveau === k}"><span class="num">${k + 1}</span>${nom}</button>`).join("")}</div>
    </section>`;

  setView(`<a href="#/classe/${id}/aser/${p}" class="btn btn-text back">${ic("back")} Test ASER · ${per.label}</a>
    <div class="pass-head">
      <p class="muted">Élève <b class="num">${i + 1}</b> sur <span class="num">${eleves.length}</span> · <span class="num">${done}</span> testé${done > 1 ? "s" : ""}</p>
      <div class="meter"><span style="--w:${(done / eleves.length) * 100}%"></span></div>
      <label class="pick"><span class="sr">Choisir un élève</span><select class="input" id="pick">${eleves.map((x, k) => `<option value="${k}" ${k === i ? "selected" : ""}>${k + 1}. ${esc(x.nom || "Sans nom")}${estTeste(resultat(d, p, x.id)) ? " ✓" : ""}</option>`).join("")}</select></label>
      <h1 class="pupil-name">${esc(e.nom || "Élève sans nom")} ${e.sexe ? `<span class="pill ${e.sexe === "F" ? "" : "pill-blue"}">${e.sexe === "F" ? "Fille" : "Garçon"}</span>` : ""}</h1>
    </div>
    ${bloc("fr", "Français")}
    ${bloc("ma", "Mathématiques")}
    <section class="card mentor-row"><span>Résultat vérifié par un mentor ?</span>
      <span class="yn" role="group"><button type="button" data-mentor="1" aria-pressed="${!!r.mentor}">Oui</button><button type="button" data-mentor="0" aria-pressed="${!r.mentor}">Non</button></span></section>
    ${estTeste(r) ? `<button id="clear" class="btn btn-text danger">${ic("trash")} Effacer les résultats de cet élève</button>` : ""}
    <div class="pass-nav">
      <button class="btn btn-ghost" id="prev" ${i === 0 ? "disabled" : ""}>${ic("back")} Précédent</button>
      <button class="btn btn-accent" id="next">${i === eleves.length - 1 ? "Terminer" : "Suivant"} ${i === eleves.length - 1 ? ic("check") : ic("chev")}</button>
    </div>`);

  const save = (fn) => update(id, (d) => { const res = aserData(d)[p].res; res[e.id] = res[e.id] || {}; fn(res[e.id]); });
  view.querySelectorAll(".outil button").forEach((b) => b.onclick = () => {
    const m = b.dataset.m;
    save((x) => { x[m] = x[m] || {}; x[m].outil = +b.dataset.outil; });
    renderKeep(id, p, i);
  });
  view.querySelectorAll(".level").forEach((b) => b.onclick = () => {
    const m = b.dataset.m, n = +b.dataset.n;
    save((x) => {
      x[m] = x[m] || {};
      if (x[m].niveau === n) delete x[m].niveau; else { x[m].niveau = n; x[m].outil = x[m].outil ?? outilPropose(i, pi); }
    });
    renderKeep(id, p, i);
  });
  view.querySelectorAll("[data-mentor]").forEach((b) => b.onclick = () => { save((x) => { x.mentor = b.dataset.mentor === "1"; }); renderKeep(id, p, i); });
  $("#pick").onchange = (ev) => (location.hash = `#/classe/${id}/aser/${p}/${ev.target.value}`);
  $("#prev").onclick = () => (location.hash = `#/classe/${id}/aser/${p}/${i - 1}`);
  $("#next").onclick = () => {
    const now = statsPeriode(d, p);
    if (i === eleves.length - 1) {
      if (now.testes === eleves.length) fete();
      toast(now.testes === eleves.length ? "Bravo, toute la classe est testée !" : `${now.testes} élève${now.testes > 1 ? "s" : ""} testé${now.testes > 1 ? "s" : ""} sur ${eleves.length}.`);
      location.hash = `#/classe/${id}/aser/${p}`;
    } else location.hash = `#/classe/${id}/aser/${p}/${i + 1}`;
  };
  if ($("#clear")) $("#clear").onclick = () => {
    if (!confirm(`Effacer les résultats de ${e.nom || "cet élève"} pour ce passage ?`)) return;
    update(id, (d) => { delete aserData(d)[p].res[e.id]; }); renderKeep(id, p, i);
  };
}
// Redessine sans remonter en haut de l'écran ni rejouer l'animation
function renderKeep(id, p, i) {
  const y = window.scrollY; renderAserPass(id, p, i); view.classList.remove("enter"); window.scrollTo(0, y);
}

// ---------- Fiche officielle à imprimer (A4 vertical) ----------
function ficheTable(d, debut, fin, pageNo) {
  const eleves = (d.eleves || []).slice(0, MAX_ELEVES);
  const per = ASER.periodes;
  const colsPer = (p) => {
    const cells = [];
    cells.push({ k: "outil", m: "fr" }); ASER.fr.forEach((_, n) => cells.push({ k: "lv", m: "fr", n }));
    cells.push({ k: "outil", m: "ma" }); ASER.ma.forEach((_, n) => cells.push({ k: "lv", m: "ma", n }));
    cells.push({ k: "mentor" });
    return cells.map((x) => ({ ...x, p }));
  };
  const cols = per.flatMap((p) => colsPer(p.k));
  const rows = [];
  const tot = cols.map(() => 0); let totG = 0, totF = 0, totArr = 0;
  for (let n = debut; n <= fin; n++) {
    const e = eleves[n - 1];
    const cells = cols.map((col, ci) => {
      if (!e) return "";
      const r = resultat(d, col.p, e.id);
      if (!estTeste(r)) return "";
      let v = "";
      if (col.k === "outil") v = r[col.m]?.niveau != null ? (r[col.m].outil ?? "") : "";
      else if (col.k === "lv") v = r[col.m]?.niveau === col.n ? 1 : "";
      else if (col.k === "mentor") v = r.mentor ? 1 : "";
      if (col.k === "outil" && v !== "") tot[ci]++; else if (v === 1) tot[ci]++;
      return v;
    });
    const g = e?.sexe === "G" ? 1 : "", f = e?.sexe === "F" ? 1 : "", arr = e && arriveApres(d, e) ? 1 : "";
    if (g) totG++; if (f) totF++; if (arr) totArr++;
    rows.push(`<tr><td class="c-n">${n}</td><td class="c-nom">${esc(e?.nom || "")}</td><td>${g}</td><td>${f}</td><td class="blk"></td>${cells.map((v, ci) => `<td class="${cols[ci].k === "outil" ? "c-outil" : ""}${cols[ci].k === "mentor" ? " c-sep" : ""}">${v}</td>`).join("")}<td>${arr}</td></tr>`);
  }
  const vh = (t, cls = "") => `<th class="v ${cls}"><span>${t}</span></th>`;
  const headPer = per.map((p) => `<th colspan="14" class="per"><u>${p.titre}</u>: PERIODE DU TEST <span class="per-val">${esc(aserData(d)[p.k].periode || "")}</span></th>`).join("");
  const headMat = per.map(() => `<th rowspan="2" class="v c-outil"><span>Numéro de l'outil ASER</span></th><th colspan="6" class="mat">Français<br><i>Inscrivez "1" pour le niveau atteint par l'élève.</i></th><th rowspan="2" class="v c-outil"><span>Numéro de l'outil ASER</span></th><th colspan="5" class="mat">Mathématiques<br><i>Inscrivez "1" pour le niveau atteint par l'élève.</i></th><th rowspan="2" class="v c-sep"><span>Le résultat de cet enfant a-t-il été vérifié par un mentor ?</span></th>`).join("");
  const headLv = per.map(() => ASER.fr.map((x) => vh(x)).join("") + ASER.ma.map((x) => vh(x)).join("")).join("");
  return `<div class="fiche-page">
    <div class="f-title"><b>Fiche de résultats du test ASER</b><b>(Page ${pageNo})</b></div>
    ${pageNo === 1 ? `<div class="f-instr"><b>Instructions :</b><br>- Cette fiche doit être renseignée par l'enseignant pendant les tests ASER.<br>- Indiquez le niveau atteint par chaque élève en Français et Mathématiques. Vérifiez le total des élèves testés colonne par colonne. Le total d'élèves testés doit être égal à la somme des élèves testés aux différents niveaux en Français et Maths.<br>- Indiquez le numéro de l'outil ASER. Utilisez un outil ASER différent d'un test à un autre, pour un même élève. Utilisez un outil différent d'un élève à un autre.</div>` : ""}
    <table class="f-info"><tr><td style="width:58%"><b>Nom de l'enseignant :</b> ${esc(d.enseignant)}</td><td><b>IEPP :</b> ${esc(d.iepp)}</td><td><b>Ecole :</b> ${esc(d.ecole)}</td><td><b>Classe:</b> ${esc(d.classe)}</td></tr>
    <tr><td><b>Nombre total d'élèves dans la classe :</b> ${eleves.length || ""}</td><td colspan="3"><b>Taux de passage en classe supérieure/CEPE l'année passée:</b> ${d.tauxPassage ? esc(d.tauxPassage) + " %" : ""}</td></tr></table>
    <table class="f-grid">
      <colgroup><col class="w-n"><col class="w-nom"><col class="w-s"><col class="w-s"><col class="w-blk">${cols.map(() => "<col>").join("")}<col></colgroup>
      <thead>
        <tr><th colspan="4" class="info">INFORMATIONS GENERALES</th><th class="blk" rowspan="3"></th>${headPer}<th rowspan="3" class="v last"><span>Cet enfant est-il arrivé après l'enquête de début ? Écrivez "1" si oui.</span></th></tr>
        <tr><th rowspan="2" class="v"><span>Numéro de l'élève</span></th><th rowspan="2">Nom et prénom de l'élève</th><th colspan="2">Sexe</th>${headMat}</tr>
        <tr><th>G</th><th>F</th>${headLv}</tr>
      </thead>
      <tbody>${rows.join("")}</tbody>
      <tfoot><tr><td colspan="2" class="tot">TOTAL PAGE <i>(comptez le total des "1")</i></td><td>${totG || ""}</td><td>${totF || ""}</td><td class="blk"></td>${tot.map((v, ci) => `<td class="${cols[ci].k === "outil" ? "c-outil" : ""}">${v || ""}</td>`).join("")}<td>${totArr || ""}</td></tr></tfoot>
    </table>
    <p class="f-note">Dans les colonnes « Numéro de l'outil ASER », la ligne TOTAL indique le total d'élèves testés.</p>
  </div>`;
}

function renderAserFiche(id) {
  const c = state.store.classes[id];
  if (!c || c.deleted) { location.hash = "#/"; return; }
  const d = c.data;
  document.body.classList.add("print-mode");
  setView(`<div class="no-print">
      <a href="#/classe/${id}/aser" class="btn btn-text back">${ic("back")} Test ASER</a>
      <div class="page-head"><div><h1>Fiche à imprimer</h1><p class="muted">Fiche officielle de résultats, A4 vertical, remplie automatiquement.</p></div></div>
      <div class="row-actions" style="margin-bottom:16px"><button class="btn btn-accent" id="print">${ic("print")} Imprimer ou enregistrer en PDF</button></div>
      <p class="muted small" style="margin-bottom:16px">Sur téléphone : touchez « Imprimer », puis choisissez <b>« Enregistrer au format PDF »</b> pour l’envoyer au cybercafé. Format A4, orientation portrait.</p>
    </div>
    <div class="fiche-wrap"><div class="fiche" id="fiche">${ficheTable(d, 1, 26, 1)}${ficheTable(d, 27, 54, 2)}</div></div>`);
  $("#print").onclick = () => window.print();
  const fit = () => { const w = $(".fiche-wrap"), f = $("#fiche"); if (!w || !f) return; const s = Math.min(1, w.clientWidth / f.offsetWidth); f.style.transform = `scale(${s})`; w.style.height = f.offsetHeight * s + "px"; };
  fit(); window.onresize = fit;
}

function fete() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const c = ["#243B7A", "#F4A621", "#C2410C", "#8FA8F0"];
  for (let k = 0; k < 40; k++) {
    const el = document.createElement("i"); el.className = "confetti";
    el.style.left = Math.random() * 100 + "vw"; el.style.background = c[k % 4];
    el.style.animationDelay = Math.random() * 0.4 + "s"; el.style.animationDuration = 1.4 + Math.random() + "s";
    document.body.appendChild(el); setTimeout(() => el.remove(), 3000);
  }
}

// Route : renvoie true si l'adresse concerne le test ASER
function routeAser(hash) {
  document.body.classList.remove("print-mode");
  let m = hash.match(/^#\/classe\/([A-Za-z0-9]+)\/aser-fiche$/);
  if (m) { renderAserFiche(m[1]); return true; }
  m = hash.match(/^#\/classe\/([A-Za-z0-9]+)\/aser\/(debut|mi|fin)\/(\d+)$/);
  if (m) { renderAserPass(m[1], m[2], +m[3]); return true; }
  m = hash.match(/^#\/classe\/([A-Za-z0-9]+)\/aser(?:\/(debut|mi|fin))?$/);
  if (m) { renderAserHome(m[1], m[2]); return true; }
  return false;
}
