// Fichéo — module Plan de session hebdomadaire : saisie, copie de la semaine précédente, fiche A4.
// Utilise les fonctions communes définies dans app.js ($, ic, esc, update, state…).
"use strict";

const PLAN = {
  jours: [
    // Pas de classe le mercredi en Côte d'Ivoire. n : écart avec le lundi (pour la date du jour)
    { k: "lundi", label: "Lundi", n: 0 },
    { k: "mardi", label: "Mardi", n: 1 },
    { k: "jeudi", label: "Jeudi", n: 3 },
    { k: "vendredi", label: "Vendredi", n: 4 },
  ],
  champs: [
    { k: "obj", label: "Objectifs" },
    { k: "act", label: "Activités" },
    { k: "strat", label: "Stratégie pédagogique" },
    { k: "mat", label: "Matériel" },
    { k: "duree", label: "Durée", court: true },
    { k: "com", label: "Commentaires / observations" },
  ],
  seances: 2,
  niveaux: ["CP1", "CP2", "CE1", "CE2"],
};
// Retrouve le niveau (CP1 à CE2) dans un texte comme « CE2 B »
const niveauPlan = (t) => (String(t || "").toUpperCase().replace(/\s+/g, "").match(/CP1|CP2|CE1|CE2/) || [""])[0];

const seanceVide = () => ({ obj: "", act: "", strat: "", mat: "", duree: "", com: "" });
const joursVides = () => Object.fromEntries(PLAN.jours.map((j) => [j.k, Array.from({ length: PLAN.seances }, seanceVide)]));
const plansDe = (d) => (d.plans = d.plans || []);

// Dates : « du » est un lundi au format AAAA-MM-JJ
const ajouterJours = (iso, n) => { const t = new Date(iso + "T12:00:00"); t.setDate(t.getDate() + n); return t.toISOString().slice(0, 10); };
const dateFr = (iso) => (iso ? iso.split("-").reverse().join("/") : "");
const dateCourte = (iso) => (iso ? new Date(iso + "T12:00:00").toLocaleDateString("fr-FR", { day: "numeric", month: "long" }) : "");
function lundiProchain() {
  const t = new Date(); const j = t.getDay(); // 0 = dimanche
  t.setDate(t.getDate() + (j === 1 ? 0 : j === 0 ? 1 : 8 - j));
  return t.toISOString().slice(0, 10);
}

// Modèle « par groupes de niveau » (Lecture ou Mathématiques) : 4 jours, 3 lignes par jour
const PLAN_G = {
  jours: [{ k: "lundi", label: "Lundi", n: 0 }, { k: "mardi", label: "Mardi", n: 1 }, { k: "jeudi", label: "Jeudi", n: 3 }, { k: "vendredi", label: "Vendredi", n: 4 }],
  champs: [{ k: "obj", label: "Objectifs" }, { k: "act", label: "Activités menées" }, { k: "strat", label: "Stratégies" }, { k: "mat", label: "Matériel" }, { k: "duree", label: "Durée", court: true }],
  disciplines: {
    lecture: { nom: "Lecture", titre: "LECTURE", groupes: ["Débutant-Lettre-Mot", "Paragraphe-Histoire-Compréhension"] },
    maths: { nom: "Mathématiques", titre: "MATHEMATIQUES", groupes: ["Débutant-1 chiffre-2 chiffres", "Soustraction/Division"] },
  },
};
const typePlan = (p) => (p.modele === "groupes" ? `groupes:${p.discipline}` : "classique");
const nomPlan = (p) => (p.modele === "groupes" ? (PLAN_G.disciplines[p.discipline] || PLAN_G.disciplines.lecture).nom : "Plan hebdomadaire");
const MOIS = ["Janvier", "Février", "Mars", "Avril", "Mai", "Juin", "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"];
const moisDe = (iso) => (iso ? MOIS[+iso.slice(5, 7) - 1] || "" : "");
const joursGVides = () => Object.fromEntries(PLAN_G.jours.map((j) => [j.k, [0, 1, 2].map((i) => ({ obj: "", act: "", strat: "", mat: "", duree: i ? "30 min" : "15 min" }))]));

function nouveauPlan(id, copier, type) {
  const d = state.store.classes[id].data, plans = plansDe(d);
  const tri = (l) => l.slice().sort((a, b) => (b.du || "").localeCompare(a.du || "") || b.creeLe - a.creeLe)[0];
  const dernier = tri(plans);
  type = type || (dernier ? typePlan(dernier) : "classique");
  const prec = tri(plans.filter((x) => typePlan(x) === type));
  // Même modèle déjà fait : semaine suivante. Sinon, même semaine que le dernier plan (ex. Mathématiques après Lecture).
  const du = prec?.du ? ajouterJours(prec.du, 7) : dernier?.du || lundiProchain();
  const base = prec || dernier;
  const semaine = base?.semaine && /^\d+$/.test(base.semaine) ? String(+base.semaine + (prec ? 1 : 0)) : "";
  let p;
  if (type === "classique") {
    p = {
      id: uid(), creeLe: Date.now(), semaine, du, au: ajouterJours(du, 4),
      niveau: niveauPlan(niveauClasse(d)),
      objMensuel: prec?.objMensuel || "",
      objSemaine: copier && prec ? prec.objSemaine : "",
      jours: copier && prec ? JSON.parse(JSON.stringify(prec.jours)) : joursVides(),
    };
    if (copier && prec) for (const j of PLAN.jours) for (const s of p.jours[j.k] || []) s.com = ""; // les observations ne se recopient pas
  } else {
    const discipline = type.split(":")[1] === "maths" ? "maths" : "lecture", def = PLAN_G.disciplines[discipline];
    p = {
      id: uid(), creeLe: Date.now(), modele: "groupes", discipline, semaine, du, au: ajouterJours(du, 4), mois: moisDe(du),
      groupes: def.groupes.map((nom, i) => ({ nom: prec?.groupes?.[i]?.nom || nom, objMois: prec?.groupes?.[i]?.objMois || "", objSem: copier && prec ? prec.groupes[i].objSem : "" })),
      jours: copier && prec ? JSON.parse(JSON.stringify(prec.jours)) : joursGVides(),
    };
  }
  update(id, (d) => plansDe(d).push(p));
  location.hash = `#/classe/${id}/plan/${p.id}`;
}
// Choix du modèle pour un nouveau plan
function choisirModelePlan(id) {
  const bg = document.createElement("div");
  bg.className = "sheet-bg";
  bg.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="mpTitle"><h2 id="mpTitle">Quel plan de session ?</h2>
    <p>Choisissez le modèle. Vous pourrez en faire un de chaque pour la même semaine.</p>
    <button class="card class-card choix-plan" data-type="groupes:lecture"><span class="badge">${ic("edit")}</span><span class="grow"><h2>Lecture, par groupes de niveau</h2><span class="muted">Lundi, mardi, jeudi, vendredi : les 2 groupes ensemble, puis chaque groupe</span></span></button>
    <button class="card class-card choix-plan" data-type="groupes:maths"><span class="badge">${ic("plussq")}</span><span class="grow"><h2>Mathématiques, par groupes de niveau</h2><span class="muted">Même modèle, pour les mathématiques</span></span></button>
    <button class="card class-card choix-plan" data-type="classique"><span class="badge mango">${ic("cal")}</span><span class="grow"><h2>Plan hebdomadaire</h2><span class="muted">Du lundi au vendredi, 2 séances par jour</span></span></button>
  </div>`;
  document.body.appendChild(bg);
  bg.addEventListener("click", (e) => { if (e.target === bg) bg.remove(); });
  bg.querySelectorAll(".choix-plan").forEach((b) => (b.onclick = () => { bg.remove(); nouveauPlan(id, false, b.dataset.type); }));
}

// ---------- Écran : liste des plans ----------
function renderPlans(id) {
  const c = state.store.classes[id];
  if (!c || c.deleted) { location.hash = "#/"; return; }
  const d = c.data, plans = plansDe(d).slice().sort((a, b) => (b.du || "").localeCompare(a.du || "") || b.creeLe - a.creeLe);
  const remplis = (p) => (p.modele === "groupes" ? PLAN_G : PLAN).jours.reduce((n, j) => n + (p.jours[j.k] || []).filter((s) => s.obj || s.act).length, 0);
  const total = (p) => (p.modele === "groupes" ? 12 : 10);
  setView(`<a href="#/classe/${id}" class="btn btn-text back">${ic("back")} ${esc(d.classe || "Ma classe")}</a>
    <div class="page-head"><div><h1>Plans de session</h1><p class="muted">Plan hebdomadaire, ou Lecture et Mathématiques par groupes de niveau, prêts à imprimer.</p></div></div>
    ${plans.map((p) => `<a class="card class-card" href="#/classe/${id}/plan/${p.id}">
        <span class="badge">${ic("cal")}</span>
        <span class="grow"><h2>Semaine ${esc(p.semaine || "?")} · ${nomPlan(p)}</h2><span class="muted">${p.du ? `du ${dateCourte(p.du)} au ${dateCourte(p.au)}` : "Dates à préciser"} · <span class="num">${remplis(p)}</span>/${total(p)} séances</span></span>
        ${ic("chev", "ic chev")}</a>`).join("") || `<div class="card empty"><span class="badge mango" style="margin:0 auto 12px">${ic("cal")}</span><h2>Aucun plan pour l’instant</h2><p style="margin-top:6px">Créez le plan de votre semaine. La semaine suivante, vous pourrez repartir de celui-ci.</p></div>`}
    <div class="row-actions">
      <button id="newPlan" class="btn btn-accent">${ic("plus")} Nouveau plan</button>
      ${plans.length ? `<button id="copyPlan" class="btn btn-ghost">${ic("copy")} Repartir de la semaine précédente</button>` : ""}
    </div>`);
  $("#newPlan").onclick = () => choisirModelePlan(id);
  if ($("#copyPlan")) $("#copyPlan").onclick = () => nouveauPlan(id, true);
}

// ---------- Écran : saisie d'un plan ----------
function renderPlan(id, pid) {
  const c = state.store.classes[id];
  const p = c && !c.deleted && plansDe(c.data).find((x) => x.id === pid);
  if (!p) { location.hash = c ? `#/classe/${id}/plans` : "#/"; return; }
  if (p.modele === "groupes") return renderPlanGroupes(id, pid, c, p);
  const ouvert = renderPlan.ouvert?.[pid] ?? "lundi";

  const jour = (j) => {
    const ss = p.jours[j.k];
    const nb = ss.filter((s) => s.obj || s.act).length;
    return `<details class="card day" data-j="${j.k}" ${ouvert === j.k ? "open" : ""}>
      <summary><span class="badge ${nb === PLAN.seances ? "" : "mango"}">${j.label.slice(0, 2)}</span><span class="grow"><h2>${j.label}</h2><span class="muted small">${p.du ? dateCourte(ajouterJours(p.du, j.n)) + " · " : ""}<span class="num">${nb}</span>/${PLAN.seances} séances</span></span>${ic("chev", "ic chev day-chev")}</summary>
      ${ss.map((s, si) => `<div class="seance"><h3>Séance ${si + 1}</h3>
        ${PLAN.champs.map((f) => `<label class="field"><span>${f.label}</span>${f.court
          ? `<input class="input" data-j="${j.k}" data-s="${si}" data-f="${f.k}" placeholder="Ex. 30 min" value="${esc(s[f.k])}">`
          : `<textarea class="input short" rows="2" data-j="${j.k}" data-s="${si}" data-f="${f.k}">${esc(s[f.k])}</textarea>`}</label>`).join("")}
      </div>`).join("")}
    </details>`;
  };

  setView(`<a href="#/classe/${id}/plans" class="btn btn-text back">${ic("back")} Plans de session</a>
    <div class="page-head"><h1 id="ptitle">Semaine ${esc(p.semaine || "?")}</h1></div>
    <section class="card">
      <div class="card-head"><span class="badge">${ic("cal")}</span><h2>En-tête</h2></div>
      <div class="grid2">
        <label class="field"><span>Semaine n°</span><input class="input num" data-h="semaine" inputmode="numeric" value="${esc(p.semaine)}"></label>
        <label class="field"><span>Niveau</span><select class="input" data-h="niveau"><option value="">Choisir le niveau…</option>${PLAN.niveaux.map((n) => `<option value="${n}" ${niveauPlan(p.niveau) === n ? "selected" : ""}>${n}</option>`).join("")}</select></label>
        <label class="field"><span>Du (lundi)</span><input class="input" type="date" data-h="du" value="${esc(p.du)}"></label>
        <label class="field"><span>Au</span><input class="input" type="date" data-h="au" value="${esc(p.au)}"></label>
      </div>
      <label class="field"><span>Objectif mensuel</span><textarea class="input short" rows="2" data-h="objMensuel">${esc(p.objMensuel)}</textarea></label>
      <label class="field"><span>Objectif de la semaine</span><textarea class="input short" rows="2" data-h="objSemaine">${esc(p.objSemaine)}</textarea></label>
    </section>
    <section class="card" id="iaZ" hidden></section>
    ${PLAN.jours.map(jour).join("")}
    <div class="pass-nav">
      <a class="btn btn-accent" href="#/classe/${id}/plan/${pid}/fiche">${ic("print")} Fiche à imprimer</a>
    </div>
    <button id="delPlan" class="btn btn-text danger">${ic("trash")} Supprimer ce plan</button>`);

  const save = (fn) => update(id, (d) => fn(plansDe(d).find((x) => x.id === pid)));
  view.querySelectorAll("[data-h]").forEach((el) => el.addEventListener("input", () => {
    const k = el.dataset.h;
    save((x) => {
      x[k] = el.value;
      if (k === "du" && el.value) { x.au = ajouterJours(el.value, 4); $('[data-h="au"]').value = x.au; }
    });
    if (k === "semaine") $("#ptitle").textContent = `Semaine ${el.value || "?"}`;
  }));
  view.querySelectorAll("[data-f]").forEach((el) => el.addEventListener("input", () => {
    save((x) => { x.jours[el.dataset.j][+el.dataset.s][el.dataset.f] = el.value; });
  }));
  view.querySelectorAll("details.day").forEach((det) => det.addEventListener("toggle", () => {
    if (det.open) { renderPlan.ouvert = { ...(renderPlan.ouvert || {}), [pid]: det.dataset.j }; view.querySelectorAll("details.day").forEach((o) => { if (o !== det) o.open = false; }); }
  }));
  $("#delPlan").onclick = () => {
    if (!confirm(`Supprimer le plan de la semaine ${p.semaine || ""} ? Cette action est définitive.`)) return;
    update(id, (d) => { d.plans = plansDe(d).filter((x) => x.id !== pid); });
    toast("Plan supprimé."); location.hash = `#/classe/${id}/plans`;
  };
  const pc = () => plansDe(c.data).find((x) => x.id === pid);
  iaCarte("plan:" + pid, { quoi: "remplir tout votre plan de la semaine (objectifs et 8 séances)", info: "D’après le niveau et vos objectifs ; s’ils sont vides, l’IA les propose aussi.",
    demande: () => { const x = pc(); return { modele: "plan", niveau: niveauPlan(x.niveau), semaine: x.semaine || "", mois: moisDe(x.du), objMensuel: x.objMensuel || "", objSemaine: x.objSemaine || "" }; },
    rempli: () => PLAN.jours.some((j) => (pc().jours[j.k] || []).some((s) => s.obj || s.act || s.strat || s.mat)),
    avertir: "L’IA va remplacer les séances déjà écrites (les commentaires sont gardés). Continuer ?",
    appliquer: (f) => save((x) => { for (const j of PLAN.jours) x.jours[j.k] = f.jours[j.k].map((s, si) => ({ ...s, com: (x.jours[j.k][si] || {}).com || "" }));
      if (!(x.objMensuel || "").trim() && f.objMensuel) x.objMensuel = f.objMensuel; if (!(x.objSemaine || "").trim() && f.objSemaine) x.objSemaine = f.objSemaine; }),
    redessiner: () => renderPlan(id, pid), wa: "Bonjour Fichéo, l’aide par l’IA ne marche pas sur mon plan de session." });
}

// ---------- Aide par l'IA (plan de session et fiche de réflexion, 30/12/2026) ----------
// Même route, même interrupteur, mêmes droits que les fiches de leçon : 5 propositions par jour pour les abonnés,
// 3 essais pour tout l'essai gratuit. Le serveur décide de tout ; sans réseau ou hors service, la carte reste cachée.
// o = { quoi, info, demande() → corps ou { erreur }, rempli() → bool, avertir, appliquer(fiche), redessiner(), wa }
const iaMsgs = {};
async function iaCarte(cle, o) {
  const zone = $("#iaZ"); if (!zone || !navigator.onLine || (typeof estBf === "function" && estBf())) return;
  let etat; try { etat = await api("/api/ia/lecon"); } catch { return; }
  if (!etat.actif || !document.body.contains(zone)) return;
  zone.hidden = false;
  const essai = !etat.abonne && etat.essai;
  if (!etat.abonne && !(essai && etat.essaiRestantes > 0) && !iaMsgs[cle]) { // (juste après le dernier essai : on montre d'abord « relisez »)
    zone.innerHTML = `<p class="small"><b>${ic("bulb")} Aide par l’IA</b> : ${essai ? `vous avez utilisé vos ${etat.essaiTotal} essais gratuits. Abonnez-vous pour continuer avec l’IA.` : `Fichéo peut ${o.quoi}. ${etat.formuleLecons ? "Réservé aux premiers abonnés (abonnement à l’année pris avant le 7 janvier 2027)." : "Réservé aux abonnés."}`}${etat.formuleLecons ? "" : ` <a href="#/abonnement">Voir les formules</a>`}</p>`;
    return;
  }
  const dessiner = (reste, msg = "", ok = false) => {
    zone.innerHTML = `<button type="button" class="btn btn-primary btn-block" id="iaBtn"${reste > 0 ? "" : " disabled"}>${ic("bulb")} Remplir avec l’aide de l’IA</button>
      <p class="small muted" style="margin-top:8px" id="iaInfo">${reste > 0 ? `${o.info} ${essai ? `Essai gratuit : il vous reste ${reste} essai${reste > 1 ? "s" : ""} de l’IA.` : `Encore ${reste} proposition${reste > 1 ? "s" : ""} aujourd’hui.`}` : essai ? "Vous avez utilisé vos essais gratuits de l’IA. Abonnez-vous pour continuer." : "Vous avez utilisé vos propositions d’aujourd’hui. Revenez demain."}</p>
      ${msg ? `<div class="alert ${ok ? "alert-info" : "alert-error"}" id="iaMsg" style="margin-top:8px">${msg}</div>` : ""}`;
    const b = $("#iaBtn"); if (b) b.onclick = () => lancer(reste);
  };
  const lancer = async (reste) => {
    const corps = o.demande();
    if (corps.erreur) { toast(corps.erreur); return; }
    if (!navigator.onLine) { toast("Pas de connexion internet. Réessayez quand vous êtes connecté."); return; }
    if (o.rempli() && !confirm(o.avertir)) return;
    const b = $("#iaBtn"); b.disabled = true; b.innerHTML = `${ic("bulb")} L’IA prépare votre fiche…`;
    $("#iaInfo").textContent = "Cela peut prendre jusqu’à une minute. Restez sur cette page.";
    try {
      const r = await api("/api/ia/lecon", { method: "POST", body: JSON.stringify(corps) });
      if (!document.body.contains(zone)) return;
      o.appliquer(r.fiche);
      iaMsgs[cle] = [r.restantes, "Proposition de l’IA : relisez-la et corrigez-la avant d’imprimer. Vous restez l’auteur de votre fiche."];
      o.redessiner();
    } catch (e) {
      if (!document.body.contains(zone)) return;
      const d = e.data || {};
      dessiner(typeof d.restantes === "number" ? d.restantes : reste, esc(e.status ? e.message : "Pas de connexion internet. Réessayez quand vous êtes connecté.")
        + (e.status >= 500 ? ` <a href="${waLien(o.wa)}" target="_blank" rel="noopener">Écrire sur WhatsApp</a>` : ""));
    }
  };
  if (iaMsgs[cle]) { const [n, m] = iaMsgs[cle]; delete iaMsgs[cle]; dessiner(n, m, true); $("#iaMsg").scrollIntoView({ block: "center" }); }
  else dessiner(etat.restantes);
}

// ---------- Fiche officielle (A4 vertical, une page) ----------
function renderPlanFiche(id, pid) {
  const c = state.store.classes[id];
  const p = c && !c.deleted && plansDe(c.data).find((x) => x.id === pid);
  if (!p) { location.hash = "#/"; return; }
  if (p.modele === "groupes") return renderPlanGroupesFiche(id, pid, c, p);
  document.body.classList.add("print-mode");
  document.head.insertAdjacentHTML("beforeend", `<style id="page-paysage">@page { size: A4 landscape; }</style>`);
  // Demande du propriétaire (30/12/2026) : même présentation officielle en couleur que les plans par groupes de niveau
  const cell = (t) => esc(t).replace(/\n/g, "<br>"), d = c.data, idt = identiteFiche(d);
  const jourLignes = (j, k) => p.jours[j.k].map((s, si) => `<tr class="pg-l${k % 2 ? "" : " pg-teinte"}">
      ${si === 0 ? `<td class="pg-j" rowspan="${PLAN.seances}"><b>${j.label.toUpperCase()}</b><br>${p.du ? dateFr(ajouterJours(p.du, j.n)) : "…../…../……."}</td>` : ""}
      ${["obj", "act", "strat", "mat"].map((f) => `<td>${cell(s[f])}</td>`).join("")}<td class="pg-du">${esc(s.duree)}</td><td>${cell(s.com)}</td></tr>`).join("");
  const entetes = `<colgroup><col style="width:8.5%"><col style="width:16%"><col style="width:22%"><col style="width:13%"><col style="width:13%"><col style="width:8%"><col style="width:19.5%"></colgroup>
    <tr class="pg-cols"><th>DATE</th><th>OBJECTIFS</th><th>ACTIVITÉS</th><th>STRATÉGIE PÉDAGOGIQUE</th><th>MATÉRIEL</th><th>DURÉE</th><th>COMMENTAIRES / OBSERVATIONS</th></tr>`;
  setView(`<div class="no-print">
      <a href="#/classe/${id}/plan/${pid}" class="btn btn-text back">${ic("back")} Semaine ${esc(p.semaine || "?")}</a>
      <div class="page-head"><div><h1>Fiche à imprimer</h1><p class="muted">Plan de session hebdomadaire, A4 paysage, 2 pages.</p></div></div>
      <div class="row-actions" style="margin-bottom:16px"><button class="btn btn-accent" id="print">${ic("print")} Imprimer ou enregistrer en PDF</button></div>
      <p class="muted small" style="margin-bottom:16px">Sur téléphone : touchez « Imprimer », puis choisissez <b>« Enregistrer au format PDF »</b>. Format A4, orientation paysage.</p>
    </div>
    <div class="fiche-wrap"><div class="fiche plan-g" id="fiche">
      <div class="pg-page">
        <div class="pg-haut">
          <div class="pg-rep"><b>RÉPUBLIQUE DE CÔTE D’IVOIRE</b><i>Union – Discipline – Travail</i><span>MINISTÈRE DE L’ÉDUCATION NATIONALE,<br>DE L’ALPHABÉTISATION ET DE L’ENSEIGNEMENT TECHNIQUE</span></div>
          <div class="pg-annee">ANNÉE SCOLAIRE<br><b>${esc(d.annee || "………-………")}</b></div>
        </div>
        <h1 class="pg-titre">PLAN DE SESSION HEBDOMADAIRE</h1>
        <div class="pg-tete">
          <div class="pg-infos"><p><b>MOIS :</b> ${esc(moisDe(p.du))}</p><p><b>SEMAINE ${esc(p.semaine || "…")} :</b> Du ${dateFr(p.du) || "……………"} Au ${dateFr(p.au) || "……………"}</p><p><b>NIVEAU :</b> ${esc(niveauPlan(p.niveau) || p.niveau || "")}</p><p><b>DRENA :</b> ${esc(idt.drena)}</p><p><b>IEP :</b> ${esc(idt.iepp)}</p><p><b>SECTEUR :</b> ${esc(idt.secteur)}</p><p><b>ÉCOLE :</b> ${esc(idt.ecole)}</p></div>
          <table class="pg-obj"><tr><th>OBJECTIF DU MOIS</th><th>OBJECTIF DE LA SEMAINE</th></tr><tr><td>${cell(p.objMensuel)}</td><td>${cell(p.objSemaine)}</td></tr></table>
        </div>
        <table class="pg">${entetes}${PLAN.jours.slice(0, 2).map(jourLignes).join("")}</table>
      </div>
      <div class="pg-page">
        <p class="pg-rappel">OBJECTIF DU MOIS : ${esc(p.objMensuel)} ; OBJECTIF DE LA SEMAINE : ${esc(p.objSemaine)}</p>
        <table class="pg">${entetes}${PLAN.jours.slice(2).map(jourLignes).join("")}</table>
      </div>
    </div></div>`);
  porteImpression("plan", `${id}:plan:${pid}`);
  const fit = () => { const w = $(".fiche-wrap"), f = $("#fiche"); if (!w || !f) return; const s = Math.min(1, w.clientWidth / f.offsetWidth); f.style.transform = `scale(${s})`; w.style.height = f.offsetHeight * s + "px"; };
  fit(); window.onresize = fit;
}

// ---------- Modèle par groupes de niveau : saisie ----------
function renderPlanGroupes(id, pid, c, p) {
  const def = PLAN_G.disciplines[p.discipline] || PLAN_G.disciplines.lecture;
  const ouvert = renderPlan.ouvert?.[pid] ?? "lundi";
  const nomLigne = (i) => (i === 0 ? "Les 2 groupes de niveaux" : p.groupes[i - 1].nom || `Groupe ${i}`);
  const jour = (j) => {
    const ss = p.jours[j.k], nb = ss.filter((s) => s.obj || s.act).length;
    return `<details class="card day" data-j="${j.k}" ${ouvert === j.k ? "open" : ""}>
      <summary><span class="badge ${nb === 3 ? "" : "mango"}">${j.label.slice(0, 2)}</span><span class="grow"><h2>${j.label}</h2><span class="muted small">${p.du ? dateCourte(ajouterJours(p.du, j.n)) + " · " : ""}<span class="num">${nb}</span>/3 séances</span></span>${ic("chev", "ic chev day-chev")}</summary>
      ${ss.map((s, si) => `<div class="seance"><h3>${esc(nomLigne(si))}</h3>
        ${PLAN_G.champs.map((f) => `<label class="field"><span>${f.label}</span>${f.court
          ? `<input class="input" data-j="${j.k}" data-s="${si}" data-f="${f.k}" placeholder="Ex. ${si ? 30 : 15} min" value="${esc(s[f.k])}">`
          : `<textarea class="input short" rows="2" data-j="${j.k}" data-s="${si}" data-f="${f.k}"${f.k === "strat" ? ' placeholder="Ex. travail collectif, en petits groupes, individuel"' : ""}>${esc(s[f.k])}</textarea>`}</label>`).join("")}
      </div>`).join("")}
    </details>`;
  };
  setView(`<a href="#/classe/${id}/plans" class="btn btn-text back">${ic("back")} Plans de session</a>
    <div class="page-head"><div><h1 id="ptitle">Semaine ${esc(p.semaine || "?")}</h1><p class="muted">Plan de session en ${def.nom.toLowerCase()}, par groupes de niveau</p></div></div>
    <section class="card">
      <div class="card-head"><span class="badge">${ic("cal")}</span><h2>En-tête</h2></div>
      <div class="grid2">
        <label class="field"><span>Semaine n°</span><input class="input num" data-h="semaine" inputmode="numeric" value="${esc(p.semaine)}"></label>
        <label class="field"><span>Mois</span><input class="input" data-h="mois" value="${esc(p.mois)}"></label>
        <label class="field"><span>Du (lundi)</span><input class="input" type="date" data-h="du" value="${esc(p.du)}"></label>
        <label class="field"><span>Au</span><input class="input" type="date" data-h="au" value="${esc(p.au)}"></label>
      </div>
      <p class="muted small">L’IEP et l’école sont repris de votre classe.</p>
    </section>
    ${p.groupes.map((g, gi) => `<section class="card">
      <div class="card-head"><span class="badge ${gi ? "mango" : ""}">${gi + 1}</span><h2>Groupe ${gi + 1}</h2></div>
      <label class="field"><span>Nom du groupe de niveau</span><input class="input" data-g="${gi}" data-gf="nom" value="${esc(g.nom)}"></label>
      <label class="field"><span>Objectif du mois</span><textarea class="input short" rows="2" data-g="${gi}" data-gf="objMois">${esc(g.objMois)}</textarea></label>
      <label class="field"><span>Objectif de la semaine</span><textarea class="input short" rows="2" data-g="${gi}" data-gf="objSem">${esc(g.objSem)}</textarea></label>
    </section>`).join("")}
    <section class="card" id="iaZ" hidden></section>
    ${PLAN_G.jours.map(jour).join("")}
    <div class="pass-nav"><a class="btn btn-accent" href="#/classe/${id}/plan/${pid}/fiche">${ic("print")} Fiche à imprimer</a></div>
    <button id="delPlan" class="btn btn-text danger">${ic("trash")} Supprimer ce plan</button>`);

  const save = (fn) => update(id, (d) => fn(plansDe(d).find((x) => x.id === pid)));
  view.querySelectorAll("[data-h]").forEach((el) => el.addEventListener("input", () => {
    const k = el.dataset.h;
    save((x) => {
      x[k] = el.value;
      if (k === "du" && el.value) { x.au = ajouterJours(el.value, 4); $('[data-h="au"]').value = x.au; }
    });
    if (k === "semaine") $("#ptitle").textContent = `Semaine ${el.value || "?"}`;
  }));
  view.querySelectorAll("[data-g]").forEach((el) => el.addEventListener("input", () => {
    save((x) => { x.groupes[+el.dataset.g][el.dataset.gf] = el.value; });
    if (el.dataset.gf === "nom") view.querySelectorAll(`.day .seance:nth-of-type(${+el.dataset.g + 2}) h3`).forEach((h) => (h.textContent = el.value || `Groupe ${+el.dataset.g + 1}`));
  }));
  view.querySelectorAll("[data-f]").forEach((el) => el.addEventListener("input", () => {
    save((x) => { x.jours[el.dataset.j][+el.dataset.s][el.dataset.f] = el.value; });
  }));
  view.querySelectorAll("details.day").forEach((det) => det.addEventListener("toggle", () => {
    if (det.open) { renderPlan.ouvert = { ...(renderPlan.ouvert || {}), [pid]: det.dataset.j }; view.querySelectorAll("details.day").forEach((o) => { if (o !== det) o.open = false; }); }
  }));
  $("#delPlan").onclick = () => {
    if (!confirm(`Supprimer le plan de la semaine ${p.semaine || ""} ? Cette action est définitive.`)) return;
    update(id, (d) => { d.plans = plansDe(d).filter((x) => x.id !== pid); });
    toast("Plan supprimé."); location.hash = `#/classe/${id}/plans`;
  };
  const pc = () => plansDe(c.data).find((x) => x.id === pid);
  iaCarte("plan:" + pid, { quoi: "remplir tout votre plan par groupes de niveau (objectifs et activités)", info: "D’après les deux groupes de niveau ; si les objectifs sont vides, l’IA les propose aussi.",
    demande: () => { const x = pc(); return { modele: "planG", discipline: x.discipline, niveau: niveauPlan(niveauClasse(c.data)), mois: x.mois || moisDe(x.du), groupes: x.groupes }; },
    rempli: () => PLAN_G.jours.some((j) => (pc().jours[j.k] || []).some((s) => s.obj || s.act || s.strat || s.mat)),
    avertir: "L’IA va remplacer les activités déjà écrites (les durées sont gardées). Continuer ?",
    appliquer: (f) => save((x) => { for (const j of PLAN_G.jours) x.jours[j.k] = f.jours[j.k].map((s, si) => ({ ...s, duree: (x.jours[j.k][si] || {}).duree || (si ? "30 min" : "15 min") }));
      (f.groupes || []).forEach((g, i) => { const xg = x.groupes[i]; if (!xg) return; if (!(xg.objMois || "").trim() && g.objMois) xg.objMois = g.objMois; if (!(xg.objSem || "").trim() && g.objSem) xg.objSem = g.objSem; }); }),
    redessiner: () => renderPlan(id, pid), wa: "Bonjour Fichéo, l’aide par l’IA ne marche pas sur mon plan de session par groupes." });
}

// ---------- Modèle par groupes de niveau : fiche A4 paysage, 2 pages (lundi-mardi, jeudi-vendredi) ----------
function renderPlanGroupesFiche(id, pid, c, p) {
  const d = c.data, def = PLAN_G.disciplines[p.discipline] || PLAN_G.disciplines.lecture;
  document.body.classList.add("print-mode");
  document.head.insertAdjacentHTML("beforeend", `<style id="page-paysage">@page { size: A4 landscape; }</style>`);
  const cell = (t) => esc(t).replace(/\n/g, "<br>");
  const nomLigne = (i) => (i === 0 ? "Les 2 groupes de niveaux" : p.groupes[i - 1].nom);
  const jourLignes = (j, k) => {
    const ss = p.jours[j.k], fusion = (ss[1].duree || "").trim() === (ss[2].duree || "").trim();
    return ss.map((s, si) => `<tr class="pg-l${k % 2 ? "" : " pg-teinte"}">
      ${si === 0 ? `<td class="pg-j" rowspan="3"><b>${j.label.toUpperCase()}</b><br>${p.du ? dateFr(ajouterJours(p.du, j.n)) : "…../…../……."}</td>` : ""}
      <td class="pg-gr">${esc(nomLigne(si))}</td>
      ${["obj", "act", "strat", "mat"].map((f) => `<td>${cell(s[f])}</td>`).join("")}
      ${si === 2 && fusion ? "" : `<td class="pg-du"${si === 1 && fusion ? ' rowspan="2"' : ""}>${esc(s.duree)}</td>`}
    </tr>`).join("");
  };
  const entetes = `<colgroup><col style="width:8.5%"><col style="width:15%"><col style="width:17.5%"><col style="width:16.5%"><col style="width:16.5%"><col style="width:16%"><col style="width:10%"></colgroup>
    <tr class="pg-cols"><th>DATE</th><th>GROUPE DE NIVEAU</th><th>OBJECTIFS</th><th>ACTIVITÉS MENÉES</th><th>STRATÉGIES</th><th>MATÉRIEL</th><th>DURÉE</th></tr>`;
  const rappel = p.groupes.map((g) => `${esc(g.nom)} : OBJECTIF DU MOIS : ${esc(g.objMois)} ; OBJECTIF DE LA SEMAINE : ${esc(g.objSem)}`).join("<br>");
  setView(`<div class="no-print">
      <a href="#/classe/${id}/plan/${pid}" class="btn btn-text back">${ic("back")} Semaine ${esc(p.semaine || "?")}</a>
      <div class="page-head"><div><h1>Fiche à imprimer</h1><p class="muted">Plan de session en ${def.nom.toLowerCase()}, A4 paysage, 2 pages.</p></div></div>
      <div class="row-actions" style="margin-bottom:16px"><button class="btn btn-accent" id="print">${ic("print")} Imprimer ou enregistrer en PDF</button></div>
      <p class="muted small" style="margin-bottom:16px">Sur téléphone : touchez « Imprimer », puis choisissez <b>« Enregistrer au format PDF »</b>. Format A4, orientation paysage.</p>
    </div>
    <div class="fiche-wrap"><div class="fiche plan-g" id="fiche">
      <div class="pg-page">
        <div class="pg-haut">
          <div class="pg-rep"><b>RÉPUBLIQUE DE CÔTE D’IVOIRE</b><i>Union – Discipline – Travail</i><span>MINISTÈRE DE L’ÉDUCATION NATIONALE,<br>DE L’ALPHABÉTISATION ET DE L’ENSEIGNEMENT TECHNIQUE</span></div>
          <div class="pg-annee">ANNÉE SCOLAIRE<br><b>${esc(d.annee || "………-………")}</b></div>
        </div>
        <h1 class="pg-titre">PLAN DE SESSION EN ${def.titre}</h1>
        <div class="pg-tete">
          <div class="pg-infos"><p><b>MOIS :</b> ${esc(p.mois)}</p><p><b>SEMAINE ${esc(p.semaine || "…")} :</b> Du ${dateFr(p.du) || "……………"} Au ${dateFr(p.au) || "……………"}</p><p><b>DRENA :</b> ${esc(identiteFiche(d).drena)}</p><p><b>IEP :</b> ${esc(identiteFiche(d).iepp)}</p><p><b>SECTEUR :</b> ${esc(identiteFiche(d).secteur)}</p><p><b>ÉCOLE :</b> ${esc(identiteFiche(d).ecole)}</p></div>
          <table class="pg-obj"><tr><th>GROUPE DE NIVEAU</th><th>OBJECTIFS DU MOIS</th><th>OBJECTIF DE LA SEMAINE</th></tr>
            ${p.groupes.map((g) => `<tr><td class="pg-gr">${esc(g.nom)}</td><td>${cell(g.objMois)}</td><td>${cell(g.objSem)}</td></tr>`).join("")}</table>
        </div>
        <table class="pg">${entetes}${PLAN_G.jours.slice(0, 2).map(jourLignes).join("")}</table>
      </div>
      <div class="pg-page">
        <p class="pg-rappel">${rappel}</p>
        <table class="pg">${entetes}${PLAN_G.jours.slice(2).map(jourLignes).join("")}</table>
      </div>
    </div></div>`);
  porteImpression("plan", `${id}:plan:${pid}`);
  const fit = () => { const w = $(".fiche-wrap"), f = $("#fiche"); if (!w || !f) return; const s = Math.min(1, w.clientWidth / f.offsetWidth); f.style.transform = `scale(${s})`; w.style.height = f.offsetHeight * s + "px"; };
  fit(); window.onresize = fit;
}

function routePlans(hash) {
  let m = hash.match(/^#\/classe\/([A-Za-z0-9]+)\/plans$/);
  if (m) { renderPlans(m[1]); return true; }
  m = hash.match(/^#\/classe\/([A-Za-z0-9]+)\/plan\/([A-Za-z0-9]+)\/fiche$/);
  if (m) { renderPlanFiche(m[1], m[2]); return true; }
  m = hash.match(/^#\/classe\/([A-Za-z0-9]+)\/plan\/([A-Za-z0-9]+)$/);
  if (m) { renderPlan(m[1], m[2]); return true; }
  return false;
}
