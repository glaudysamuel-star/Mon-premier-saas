// Fichéo — espace Parents, phase 1 (serveur : src/parents.js).
// Parent : « Mes enfants » (code donné par l'enseignant, validé par lui), absences du mois, résultats publiés, formule « Suivi parent ».
// Enseignant : « Parents d'élèves » dans la classe (codes à imprimer, demandes à valider, évaluations à publier, rang).
// Tout demande internet : c'est le serveur qui décide ce que le parent voit.
"use strict";

const LIENS_PARENT = { mere: "Mère", pere: "Père", tuteur: "Tuteur ou tutrice" };
const MOIS_FR = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
const estParent = () => state.user?.profil === "parent";
// Enseignant, directeur, conseiller ou inspecteur : il suit aussi ses propres enfants, depuis « #/mes-enfants » (menu du compte).
// Avec un abonnement Fichéo, c'est compris (le serveur répond droit « inclus ») ; seuls les autres parents paient « Suivi parent ».
const ACCUEIL_PARENT = () => (estParent() ? "#/" : "#/mes-enfants");
const pNote = (x) => (x == null ? "—" : String(Math.round(x * 100) / 100).replace(".", ","));
const pMois = (ym) => { const [a, m] = ym.split("-").map(Number); return `${MOIS_FR[m - 1]} ${a}`; };
const decalerMois = (ym, n) => { const [a, m] = ym.split("-").map(Number); const d = new Date(Date.UTC(a, m - 1 + n, 1)); return d.toISOString().slice(0, 7); };
const pMatiere = (n) => n.nom || (typeof MATIERES !== "undefined" && MATIERES[n.id] ? MATIERES[n.id][0] : n.id);
const horsLigneParents = () => `<div class="alert alert-info">Connectez-vous à internet pour voir les nouvelles de votre enfant.</div>`;

function routeParents(hash) {
  const me = document.getElementById("menuEnfants"); if (me) me.hidden = !state.user || estParent();
  if (!estParent() && state.user) {
    const m = hash.match(/^#\/enfant\/(lp_[a-f0-9]{20})(?:\/(\d{4}-\d{2}))?$/);
    if (m) { renderEnfant(m[1], m[2]); return true; }
    if (hash === "#/enfants/ajouter") { renderAjouterEnfant(); return true; }
    if (hash === "#/mes-enfants") { renderParentAccueil(); return true; }
  }
  if (estParent()) {
    if (hash === "#/abonnement" || hash === "#/abonnement/lecons") { renderParentAbonnement(); return true; }
    const m = hash.match(/^#\/enfant\/(lp_[a-f0-9]{20})(?:\/(\d{4}-\d{2}))?$/);
    if (m) { renderEnfant(m[1], m[2]); return true; }
    if (hash === "#/enfants/ajouter") { renderAjouterEnfant(); return true; }
    if (hash === "" || hash === "#/" || hash === "#") { renderParentAccueil(); return true; }
    return false;
  }
  const c = hash.match(/^#\/classe\/([A-Za-z0-9]+)\/parents(\/codes)?$/);
  if (c) { c[2] ? renderCodesParents(c[1]) : renderParentsClasse(c[1]); return true; }
  return false;
}

// ---------- Parent : accueil ----------
async function renderParentAccueil() {
  const prenom = esc((state.user.name || "").split(" ")[0]);
  setView(`${typeof bandeauPaiement === "function" ? bandeauPaiement() : ""}<div class="page-head"><div><p class="muted">Bonjour ${prenom} 👋</p><h1>Mes enfants</h1></div></div><div id="enfants"><div class="spinner" aria-label="Chargement"></div></div>`);
  if (!navigator.onLine) { $("#enfants").innerHTML = horsLigneParents(); return; }
  try {
    const r = await api("/api/parents/enfants"); state.parentJusqua = r.parentJusqua;
    if (estParent() ? location.hash !== "#/" && location.hash !== "" && location.hash !== "#" : location.hash !== "#/mes-enfants") return;
    const droit = r.droit === "inclus" ? `<div class="alert alert-success"><b>Compris dans votre abonnement Fichéo.</b> Suivez vos propres enfants sans rien payer de plus.</div>`
      : r.pro ? (r.droit ? `<div class="alert alert-info"><b>Essai gratuit jusqu’au ${jourFr(r.essaiFin)}</b> Ensuite, l’espace parents est compris dans votre abonnement Fichéo. <a href="#/abonnement">Voir les formules</a></div>`
        : `<a class="alert alert-warning" href="#/abonnement" style="display:block;text-decoration:none"><b>Votre essai gratuit est terminé.</b> L’espace parents est compris dans votre abonnement Fichéo : touchez ici pour voir les formules.</a>`)
      : r.droit ? (r.droit === "abonne" ? `<div class="alert alert-success"><b>Suivi parent jusqu’au ${jourFr(r.parentJusqua)}</b></div>`
      : `<div class="alert alert-info"><b>Essai gratuit jusqu’au ${jourFr(r.essaiFin)}</b> Ensuite, le suivi de vos enfants demande la formule « Suivi parent », au mois. <a href="#/abonnement">Voir le prix</a></div>`)
      : `<a class="alert alert-warning" href="#/abonnement" style="display:block;text-decoration:none"><b>Votre essai gratuit est terminé.</b> Touchez ici pour continuer à suivre vos enfants.</a>`;
    const cartes = r.enfants.map((e) => e.statut === "accepte"
      ? `<a class="card class-card" href="#/enfant/${esc(e.id)}"><span class="badge mango">${ic("users")}</span><span class="grow"><h2>${esc(e.nom)}</h2><span class="muted">${esc(e.classe)}${e.enseignant ? " · " + esc(e.enseignant) : ""}</span></span>${ic("chev", "ic chev")}</a>`
      : e.statut === "attente" ? `<div class="card class-card"><span class="badge">${ic("dots")}</span><span class="grow"><h2>Demande envoyée</h2><span class="muted">L’enseignant doit accepter votre demande. Vous pourrez ensuite suivre votre enfant ici.</span></span></div>`
      : `<div class="card class-card"><span class="badge">${ic("users")}</span><span class="grow"><h2>Enfant introuvable</h2><span class="muted">La classe a changé. Demandez un nouveau code à l’enseignant.</span></span><button class="btn btn-text btn-sm danger" data-retirer="${esc(e.id)}">Retirer</button></div>`).join("");
    $("#enfants").innerHTML = `${droit}${cartes || `<div class="card empty"><span class="badge mango" style="margin:0 auto 12px">${ic("users")}</span><h2>Ajoutez votre enfant</h2>
      <p style="margin-top:6px">Demandez à l’enseignant de votre enfant son <b>code parent</b> (il commence par PA-). Avec ce code, vous verrez ses absences et ses notes.</p></div>`}
      <a class="btn btn-accent btn-block" href="#/enfants/ajouter">${ic("plus")} Ajouter un enfant</a>
      <p class="muted small" style="margin-top:14px">Vous voyez seulement vos enfants : jamais les autres élèves. L’enseignant valide chaque demande.</p>
      ${estParent() ? "" : `<div class="card" id="inviterMaitre" hidden style="margin-top:16px"></div>`}`;
    if (!estParent()) carteInviterMaitre();
    view.querySelectorAll("[data-retirer]").forEach((b) => b.onclick = async () => {
      try { await api(`/api/parents/liens/${b.dataset.retirer}/retirer`, { method: "POST" }); renderParentAccueil(); } catch (e) { toast(e.message || "Réessayez."); }
    });
  } catch (e) { $("#enfants").innerHTML = `<div class="alert alert-error">${esc(e.message || "Impossible d’afficher vos enfants. Réessayez.")}</div>`; }
}

// Enseignant parent : le maître de son enfant n'est pas sur Fichéo → il l'invite avec son lien personnel (parrainage)
async function carteInviterMaitre() {
  const box = document.getElementById("inviterMaitre"); if (!box) return;
  let p; try { p = await api("/api/me/parrainage"); } catch { return; }
  if (!p || !p.lien || !document.body.contains(box)) return;
  const message = `Bonjour, je suis parent d'un élève de votre classe 👋

J'utilise *Fichéo* sur mon téléphone pour ma propre classe : l'appel, les notes, les moyennes, les bulletins et les fiches se font tout seuls 📱

Avec Fichéo, je pourrais aussi suivre les absences et les notes de mon enfant, si vous l'utilisez pour votre classe.
🎁 Essayez gratuitement pendant ${p.essaiTotal || 14} jours, sans rien payer :
👉 ${p.lien}`;
  box.innerHTML = `<b class="card-t">Le maître de votre enfant n’est pas sur Fichéo ?</b>
    <p class="small" style="margin:6px 0 10px">Invitez-le. Dès qu’il a créé sa classe, il vous donne le code de votre enfant. Avec votre lien, il a <b>${p.essaiTotal || 14} jours d’essai</b>${p.joursMois > 0 ? ", et vous gagnez des jours gratuits s’il achète une formule" : ""}.</p>
    <a class="btn btn-block wa" id="inviterMaitreWa" href="https://wa.me/?text=${encodeURIComponent(message)}" target="_blank" rel="noopener">${ic("wa")} Invitez le maître sur WhatsApp</a>`;
  box.hidden = false;
}

function renderAjouterEnfant() {
  setView(`<a href="${ACCUEIL_PARENT()}" class="btn btn-text back">${ic("back")} Mes enfants</a>
    <div class="page-head"><div><h1>Ajouter un enfant</h1><p class="muted">Tapez le code parent donné par l’enseignant.</p></div></div>
    <form class="card" id="fEnfant" novalidate>
      <label class="field" data-champ="code"><span>Code parent</span><input class="input" name="code" autocapitalize="characters" autocomplete="off" maxlength="14" placeholder="PA-7K2M9QXT" style="font-family:monospace;letter-spacing:1px"><small class="err" hidden></small></label>
      <div class="field" data-champ="lien"><span class="lbl">Vous êtes</span><div class="seg" role="radiogroup">${Object.entries(LIENS_PARENT).map(([k, v]) => `<button type="button" data-lien="${k}" role="radio" aria-checked="false">${v}</button>`).join("")}</div><small class="err" hidden></small></div>
      <p class="muted small">L’enseignant verra votre nom et votre numéro WhatsApp pour accepter la demande.</p>
      <button class="btn btn-accent btn-block">Envoyer la demande</button>
    </form>`);
  const f = $("#fEnfant"); let lien = "";
  f.querySelectorAll("[data-lien]").forEach((b) => b.onclick = () => { lien = b.dataset.lien; f.querySelectorAll("[data-lien]").forEach((x) => { x.classList.toggle("on", x === b); x.setAttribute("aria-checked", String(x === b)); }); });
  f.onsubmit = async (ev) => {
    ev.preventDefault(); f.querySelectorAll(".err").forEach((e) => { e.hidden = true; });
    if (!navigator.onLine) return toast("Connectez-vous à internet pour envoyer la demande.");
    const b = $("button.btn-accent", f); b.disabled = true;
    try { await api("/api/parents/rejoindre", { method: "POST", body: JSON.stringify({ code: f.code.value, lien }) }); toast("Demande envoyée à l’enseignant."); location.hash = ACCUEIL_PARENT(); }
    catch (e) {
      for (const [k, v] of Object.entries(e.erreurs || {})) { const x = f.querySelector(`[data-champ="${k}"] .err`); if (x) { x.textContent = v; x.hidden = false; } }
      toast(e.message || "Réessayez."); b.disabled = false;
    }
  };
}

// ---------- Parent : la page d'un enfant ----------
async function renderEnfant(id, ym) {
  ym = ym || new Date().toISOString().slice(0, 7);
  setView(`<a href="${ACCUEIL_PARENT()}" class="btn btn-text back no-print">${ic("back")} Mes enfants</a><div id="enfant"><div class="spinner" aria-label="Chargement"></div></div>`);
  if (!navigator.onLine) { $("#enfant").innerHTML = horsLigneParents(); return; }
  let r;
  try { r = await api(`/api/parents/enfant/${id}?mois=${ym}`); }
  catch (e) {
    if (e.status === 402 && e.data) r = e.data;
    else { $("#enfant").innerHTML = `<div class="alert alert-error">${esc(e.message || "Impossible d’afficher votre enfant. Réessayez.")}</div>`; return; }
  }
  const tete = `<div class="page-head"><div><h1>${esc(r.nom)}</h1><p class="muted">${esc(r.classe)}${r.annee ? " · " + esc(r.annee) : ""}${r.enseignant ? " · " + esc(r.enseignant) : ""}${r.ecole ? "<br>" + esc(r.ecole) : ""}</p></div></div>`;
  if (r.abonnement) {
    $("#enfant").innerHTML = `${tete}<div class="card"><h2>Suivez ${esc(r.nom.split(" ").slice(-1)[0] || "votre enfant")} chaque mois</h2>
      <ul class="lst" style="margin:10px 0 14px 18px"><li>ses absences et retards, jour par jour ;</li><li>ses notes et sa moyenne à chaque évaluation ;</li><li>la moyenne de la classe pour comparer.</li></ul>
      ${estParent() ? `<a class="btn btn-accent btn-block" href="#/abonnement">Voir la formule Suivi parent</a>`
        : `<p class="muted" style="margin-bottom:12px">C’est compris dans votre abonnement Fichéo : rien de plus à payer.</p><a class="btn btn-accent btn-block" href="#/abonnement">Voir les formules</a>`}</div>`;
    return;
  }
  const p = r.presences, jours = p.absences.map((a) => `${a.jour}${a.marque === "m" ? " (matin)" : a.marque === "a" ? " (après-midi)" : ""}`);
  const presences = `<section class="card"><div class="card-head"><span class="badge">${ic("check")}</span><h2>Présences</h2></div>
    <div class="row-actions" style="justify-content:space-between;align-items:center;margin-bottom:8px"><a class="btn btn-ghost btn-sm" href="#/enfant/${id}/${decalerMois(ym, -1)}" aria-label="Mois précédent">‹</a><b>${pMois(p.mois)}</b><a class="btn btn-ghost btn-sm" href="#/enfant/${id}/${decalerMois(ym, 1)}" aria-label="Mois suivant">›</a></div>
    ${p.demiPossibles === 0 ? `<p class="muted">Pas de jour de classe ce mois-ci.</p>` : p.absences.length
      ? `<p><b>${pNote(p.demiAbsences / 2)} jour${p.demiAbsences > 2 ? "s" : ""} d’absence</b> sur ${pNote(p.demiPossibles / 2)} jours de classe.</p><p class="muted">Absent le ${jours.join(", ")} ${pMois(p.mois)}.</p>${p.motif ? `<p class="muted">Motif noté par l’enseignant : ${esc(p.motif)}</p>` : ""}`
      : `<p><b>Aucune absence</b> notée ce mois-ci. Bravo !</p>`}
    <p class="muted small">Selon le registre d’appel de l’enseignant.</p></section>`;
  const evals = r.evaluations.length ? r.evaluations.map((v) => `<section class="card"><div class="card-head"><span class="badge mango">${ic("edit")}</span><h2>${esc(v.libelle)}</h2></div>
      ${v.absent ? `<p><b>Absent</b> à cette évaluation.</p>` : `<p style="font-size:1.25em"><b>Moyenne : ${pNote(v.moyenne)} / ${v.sur}</b> ${v.moyenne == null ? "" : v.admis ? "✅" : ""}</p>
      ${v.rang ? `<p>Rang : <b>${v.rang}${v.rang === 1 ? "er" : "e"}</b> sur ${v.classes} élèves classés</p>` : ""}
      <p class="muted">Moyenne de la classe : ${pNote(v.moyenneClasse)} / ${v.sur}</p>
      <table class="tbl" style="width:100%;margin-top:8px"><tbody>${v.notes.map((n) => `<tr><td>${esc(pMatiere(n))}</td><td style="text-align:right"><b>${pNote(n.note)}</b> / ${n.max}</td></tr>`).join("")}</tbody></table>`}
    </section>`).join("")
    : `<section class="card"><h2>Notes</h2><p class="muted" style="margin-top:6px">L’enseignant n’a pas encore publié de résultats. Ils apparaîtront ici après chaque évaluation.</p></section>`;
  // Signaler une absence à l'enseignant (il la voit dans son appel du jour)
  const PM = { j: "toute la journée", m: "le matin", a: "l’après-midi" };
  const jourFr = (iso) => { const [a, m, j] = iso.split("-").map(Number); return new Date(Date.UTC(a, m - 1, j)).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }); };
  const auj = r.aujourdhui || new Date().toISOString().slice(0, 10), dec = (n) => new Date(Date.parse(auj + "T00:00:00Z") + n * 86400000).toISOString().slice(0, 10);
  const sigs = (r.signalements || []).map((x) => `<li style="display:flex;gap:8px;align-items:center;padding:8px 0;border-bottom:1px solid var(--line, #E3E6F0)"><span class="grow"><b>${esc(jourFr(x.date))}</b>, ${PM[x.moment] || ""} : ${esc(x.motif)}<br>
      <span class="muted small">${x.vu ? "✓ Vu par l’enseignant" : "Envoyé à l’enseignant"}</span></span>${x.vu ? "" : `<button class="btn btn-text danger btn-sm" data-annuler="${esc(x.date)}">Annuler</button>`}</li>`).join("");
  const absence = `<section class="card no-print" id="carteAbsence"><div class="card-head"><span class="badge mango">${ic("cal")}</span><h2>Signaler une absence</h2></div>
    <p class="muted small" style="margin-bottom:10px">Votre enfant ne viendra pas à l’école ? Prévenez l’enseignant : il le verra dans son appel du jour.</p>
    ${sigs ? `<ul style="list-style:none;margin:0 0 12px;padding:0">${sigs}</ul>` : ""}
    <form id="fAbsence" novalidate>
      <label class="field"><span>Jour de l’absence</span><input class="input" type="date" name="date" value="${auj}" min="${dec(-7)}" max="${dec(30)}" required></label>
      <label class="field"><span>Moment</span><select class="input" name="moment"><option value="j">Toute la journée</option><option value="m">Le matin</option><option value="a">L’après-midi</option></select></label>
      <label class="field"><span>Motif</span><input class="input" name="motif" maxlength="60" placeholder="Ex. Maladie, rendez-vous chez le médecin" required></label>
      <button class="btn btn-accent btn-block" type="submit">${ic("bulle")} Envoyer à l’enseignant</button>
    </form></section>`;
  $("#enfant").innerHTML = `${tete}${absence}${presences}${evals}
    <button class="btn btn-ghost btn-block no-print" id="imprimerEnfant" style="margin-top:8px">${ic("print")} Imprimer cette page</button>
    <p class="muted small" style="margin-top:12px">Une question sur les notes ou les absences ? Adressez-vous à l’enseignant de votre enfant.</p>`;
  $("#imprimerEnfant").onclick = () => { document.body.classList.add("print-mode"); window.print(); setTimeout(() => document.body.classList.remove("print-mode"), 500); };
  const f = $("#fAbsence");
  f.onsubmit = async (ev) => {
    ev.preventDefault();
    f.querySelectorAll(".err").forEach((x) => x.remove()); f.querySelectorAll(".field-err").forEach((x) => x.classList.remove("field-err"));
    const btn = f.querySelector("button[type=submit]"); btn.disabled = true;
    try {
      await api(`/api/parents/enfant/${id}/absences`, { method: "POST", body: JSON.stringify({ date: f.date.value, moment: f.moment.value, motif: f.motif.value }) });
      toast("Absence envoyée à l’enseignant."); renderEnfant(id, ym);
    } catch (e) {
      btn.disabled = false;
      const er = (e.data && e.data.erreurs) || {};
      for (const [k, m] of Object.entries(er)) { const el = f[k]; if (el) { el.closest(".field").classList.add("field-err"); el.insertAdjacentHTML("afterend", `<span class="err small">${esc(m)}</span>`); } }
      if (!Object.keys(er).length) toast(e.message || "Envoi impossible. Réessayez.");
    }
  };
  document.querySelectorAll("[data-annuler]").forEach((b) => (b.onclick = async () => {
    if (!confirm("Annuler ce signalement ?")) return;
    try { await api(`/api/parents/enfant/${id}/absences?date=${encodeURIComponent(b.dataset.annuler)}`, { method: "DELETE" }); toast("Signalement annulé."); renderEnfant(id, ym); }
    catch (e) { toast(e.message || "Réessayez."); }
  }));
}

// ---------- Parent : formule « Suivi parent » ----------
function renderParentAbonnement() {
  setView(`<a href="#/" class="btn btn-text back">${ic("back")} Mes enfants</a>
    <div class="page-head"><div><h1>Suivi parent</h1><p class="muted">Les absences et les notes de vos enfants, sur votre téléphone.</p></div></div>
    <div id="offreParent"><div class="spinner" aria-label="Chargement"></div></div>`);
  if (!navigator.onLine) { $("#offreParent").innerHTML = horsLigneParents(); return; }
  api("/api/paiement/offres").then((r) => {
    const offres = r.offres.filter((x) => x.type === "parent");
    if (!offres.length) { $("#offreParent").innerHTML = `<div class="alert alert-info">La formule Suivi parent arrive bientôt.</div>`; return; }
    let choix = (offres.find((o) => o.mise_en_avant) || offres[0]).id;
    const duree = (o) => (o.duree_jours >= 365 ? `jusqu’au ${jourFr(r.finAnnee)}` : o.duree_jours >= 28 && o.duree_jours <= 31 ? "pendant 1 mois" : `pendant ${o.duree_jours} jours`);
    const jusqua = state.parentJusqua && state.parentJusqua > Date.now() ? `<div class="alert alert-success">Suivi parent jusqu’au ${jourFr(state.parentJusqua)}. Un nouveau mois s’ajoute à cette date.</div>` : "";
    $("#offreParent").innerHTML = `${jusqua}${offres.map((o) => `<button type="button" class="offre ${o.id === choix ? "on" : ""}" data-o="${esc(o.id)}"><span class="radio" aria-hidden="true"></span><span class="grow"><b>${esc(o.nom)}</b><span class="muted small">Tous vos enfants ${duree(o)}.</span></span><span class="prix num">${prixTexte(o.prix_xof)}</span></button>`).join("")}
      <p class="muted small" style="margin:8px 0">Rien n’est prélevé automatiquement : vous payez un mois quand vous voulez, avec Wave, Orange Money, MTN MoMo, Moov Money ou carte bancaire.</p>
      <button class="btn btn-accent btn-block" id="payerParent" ${r.ouvert ? "" : "disabled"}></button>
      ${typeof consigneOrange === "function" ? consigneOrange() : ""}
      <p class="muted small" style="text-align:center;margin-top:16px"><a href="${waLien("Bonjour Fichéo, j'ai une question sur le suivi parent.")}" target="_blank" rel="noopener">Une question ? Écrivez-nous sur WhatsApp</a></p>`;
    const b = $("#payerParent");
    const maj = () => { const o = offres.find((x) => x.id === choix); b.textContent = r.ouvert ? `Payer ${prixTexte(o.prix_xof)}` : "Paiement bientôt disponible";
      view.querySelectorAll("[data-o]").forEach((x) => x.classList.toggle("on", x.dataset.o === choix)); };
    view.querySelectorAll("[data-o]").forEach((x) => x.onclick = () => { choix = x.dataset.o; maj(); });
    maj();
    b.onclick = async () => {
      b.disabled = true; b.textContent = "Ouverture du paiement…";
      try { const c = await api("/api/paiement/commande", { method: "POST", body: JSON.stringify({ offre: choix }) }); localStorage.setItem("ficheo:commande", c.commande.id); location.href = c.checkoutUrl; }
      catch (e) { toast(e.message || "Le paiement n’a pas pu démarrer. Réessayez."); b.disabled = false; maj(); }
    };
  }).catch((e) => { $("#offreParent").innerHTML = `<div class="alert alert-error">${esc(e.message || "Réessayez dans un instant.")}</div>`; });
}

// ---------- Enseignant : carte et page « Parents d'élèves » de la classe ----------
const carteParentsClasse = (id) => `<a class="card class-card" href="#/classe/${id}/parents" id="carteParents"><span class="badge mango">${ic("users")}</span>
  <span class="grow"><h2>Parents d’élèves</h2><span class="muted">Les parents suivent les absences et les notes de leur enfant. Vous choisissez ce qu’ils voient.</span></span>${ic("chev", "ic chev")}</a>`;

async function renderParentsClasse(id) {
  const c = state.store.classes[id];
  if (!c || c.deleted) { location.hash = "#/"; return; }
  const d = c.data;
  setView(`<a href="#/classe/${id}" class="btn btn-text back">${ic("back")} ${esc(d.classe || "Ma classe")}</a>
    <div class="page-head"><div><h1>Parents d’élèves</h1><p class="muted">Chaque parent voit seulement son enfant : ses absences, et les notes des évaluations que vous publiez. Jamais les autres élèves.</p></div></div>
    <div id="parentsClasse"><div class="spinner" aria-label="Chargement"></div></div>`);
  if (!navigator.onLine) { $("#parentsClasse").innerHTML = `<div class="alert alert-info">Connectez-vous à internet pour gérer les parents.</div>`; return; }
  if (state.store.dirty.includes(id)) { try { await sync(); } catch {} } // les élèves ajoutés sur ce téléphone doivent être enregistrés
  let r;
  try { r = await api(`/api/parents/classe/${id}`); } catch (e) { $("#parentsClasse").innerHTML = `<div class="alert alert-info">${esc(e.status === 404 ? "Votre classe n’est pas encore enregistrée sur internet. Attendez quelques secondes puis revenez." : e.message || "Réessayez.")}</div>`; return; }
  const el = (d.eleves || []).filter((x) => String(x.nom || "").trim()), nom = (eid) => esc((el.find((x) => x.id === eid) || {}).nom || "Élève");
  const attente = r.liens.filter((l) => l.statut === "attente"), acceptes = r.liens.filter((l) => l.statut === "accepte");
  const ligne = (l, btn) => `<div class="lst membre"><span class="grow"><b>${esc(l.nom)}</b> · ${esc(LIENS_PARENT[l.lien] || "Parent")} de <b>${nom(l.eleveId)}</b><br><span class="muted small">${esc(l.whatsapp)}</span></span>${btn}</div>`;
  const niv = typeof niveauClasse === "function" ? niveauClasse(d) : "";
  const evals = [1, 2, 3, 4].map((k) => ({ k, lib: typeof libelleCompo === "function" ? libelleCompo(niv, k) : `Évaluation ${k}` }));
  $("#parentsClasse").innerHTML = `
    <section class="card"><div class="card-head"><span class="badge mango">${ic("print")}</span><h2>1. Donnez un code à chaque parent</h2></div>
      <p class="muted">Un code par élève. Imprimez les codes, découpez-les et donnez-les aux élèves pour leurs parents.</p>
      <p><b>${Object.keys(r.codes).length}</b> code(s) prêt(s) sur ${el.length} élève(s).</p>
      <a class="btn btn-accent btn-block" href="#/classe/${id}/parents/codes">${ic("print")} Préparer et imprimer les codes</a></section>
    <section class="card"><div class="card-head"><span class="badge">${ic("users")}</span><h2>2. Acceptez les parents</h2></div>
      ${attente.length ? attente.map((l) => ligne(l, `<button class="btn btn-primary btn-sm" data-acc="${l.id}">Accepter</button><button class="btn btn-ghost btn-sm" data-ret="${l.id}">Refuser</button>`)).join("") : `<p class="muted">Aucune demande en attente.</p>`}
      ${acceptes.length ? `<p style="margin-top:12px"><b>${acceptes.length} parent(s) suivent leur enfant</b></p>${acceptes.map((l) => ligne(l, `<button class="btn btn-text btn-sm danger" data-ret="${l.id}">Retirer</button>`)).join("")}` : ""}</section>
    <section class="card"><div class="card-head"><span class="badge mango">${ic("edit")}</span><h2>3. Publiez les notes</h2></div>
      <p class="muted">Les parents voient les notes d’une évaluation seulement quand vous la publiez. Les absences se voient toujours.</p>
      ${niv && /^(CP|CE|CM)/.test(niv) ? evals.map((v) => `<label class="check"><input type="checkbox" data-pub="${v.k}" ${r.publies.includes(v.k) ? "checked" : ""}><span>${esc(v.lib)} : montrer aux parents</span></label>`).join("")
        + `<label class="check" style="margin-top:10px"><input type="checkbox" id="rangParents" ${r.rang ? "checked" : ""}><span>Montrer aux parents le rang de leur enfant</span></label>` : `<p class="muted">Pas de notes pour cette classe.</p>`}
    </section>`;
  view.querySelectorAll("[data-acc]").forEach((b) => b.onclick = () => action(`/api/parents/liens/${b.dataset.acc}/accepter`, "Parent accepté."));
  view.querySelectorAll("[data-ret]").forEach((b) => b.onclick = () => confirm("Retirer ce parent ? Il ne verra plus l’enfant.") && action(`/api/parents/liens/${b.dataset.ret}/retirer`, "C’est fait."));
  view.querySelectorAll("[data-pub]").forEach((x) => x.onchange = () => action(`/api/parents/classe/${id}/publier`, x.checked ? "Résultats publiés pour les parents." : "Résultats cachés aux parents.", { k: Number(x.dataset.pub), publie: x.checked }, false));
  const rg = $("#rangParents"); if (rg) rg.onchange = () => action(`/api/parents/classe/${id}/rang`, rg.checked ? "Le rang sera visible." : "Le rang est caché.", { rang: rg.checked }, false);
  async function action(url, msg, corps, recharger = true) {
    try { await api(url, { method: "POST", body: JSON.stringify(corps || {}) }); toast(msg); if (recharger) renderParentsClasse(id); } catch (e) { toast(e.message || "Réessayez."); renderParentsClasse(id); }
  }
}

// Message WhatsApp de l'enseignant au parent (le parent choisit le contact dans WhatsApp : Fichéo ne connaît pas son numéro)
const messageCodeParent = (nom, classe, lien, code) => `Bonjour 👋 Vous pouvez suivre les absences et les notes de votre enfant ${nom}${classe ? " (" + classe + ")" : ""} sur votre téléphone, avec Fichéo.

1. Touchez ce lien : ${lien} et connectez-vous avec votre compte Google.
2. Choisissez « Parent d’élève ».
3. Touchez « Ajouter un enfant » et tapez le code : ${code}

Je validerai votre demande.`;

async function renderCodesParents(id) {
  const c = state.store.classes[id];
  if (!c || c.deleted) { location.hash = "#/"; return; }
  const d = c.data;
  setView(`<a href="#/classe/${id}/parents" class="btn btn-text back no-print">${ic("back")} Parents d’élèves</a><div id="codesParents"><div class="spinner" aria-label="Chargement"></div></div>`);
  if (!navigator.onLine) { $("#codesParents").innerHTML = `<div class="alert alert-info">Connectez-vous à internet pour préparer les codes.</div>`; return; }
  let r;
  try { r = await api(`/api/parents/classe/${id}/codes`, { method: "POST" }); } catch (e) { $("#codesParents").innerHTML = `<div class="alert alert-error">${esc(e.message || "Réessayez.")}</div>`; return; }
  const el = (d.eleves || []).filter((x) => String(x.nom || "").trim() && r.codes[x.id]);
  const lien = `${location.origin}/app/`;
  $("#codesParents").innerHTML = `<div class="no-print"><h1>Codes des parents</h1><p class="muted">${el.length} code(s). Envoyez chaque code au parent sur WhatsApp, ou imprimez, découpez et donnez le papier à l’élève.</p>
      <button class="btn btn-accent btn-block" id="imprimerCodes" style="margin:12px 0">${ic("print")} Imprimer les codes</button></div>
    <div class="codes-parents">${el.map((e) => `<div class="code-parent"><b>Fichéo · Suivi de votre enfant</b><br>Élève : <b>${esc(e.nom)}</b> · ${esc(d.classe || "")}<br>
      1. Ouvrez ${esc(lien)} et connectez-vous avec Google.<br>2. Choisissez « Parent d’élève ».<br>3. Touchez « Ajouter un enfant » et tapez le code :
      <div class="code-parent-code">${esc(r.codes[e.id])}</div>
      <a class="btn btn-primary btn-block btn-sm no-print" style="margin-top:8px" target="_blank" rel="noopener" data-wa-code="${esc(e.id)}"
        href="https://wa.me/?text=${encodeURIComponent(messageCodeParent(e.nom, d.classe, lien, r.codes[e.id]))}">${ic("wa")} Envoyer sur WhatsApp</a></div>`).join("")}</div>`;
  $("#imprimerCodes").onclick = () => { document.body.classList.add("print-mode"); window.print(); setTimeout(() => document.body.classList.remove("print-mode"), 500); };
}

// Le lien « Mes enfants » du menu du compte ferme le menu, comme « Mon compte »
document.addEventListener("click", (e) => { if (e.target.closest && e.target.closest("#menuEnfants")) { const m = document.getElementById("userMenu"); if (m) m.hidden = true; } });
