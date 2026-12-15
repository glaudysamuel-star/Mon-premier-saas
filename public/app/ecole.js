// Fichéo — version 3 : profils (enseignant, directeur, conseiller) et écoles.
// Utilise les fonctions communes définies dans app.js ($, ic, esc, api, toast, setView, state…).
// Tout ce qui touche à l'école demande internet : c'est le serveur qui décide qui voit quoi.
"use strict";

const PROFILS = [
  { k: "enseignant", nom: "Enseignant tenant de classe", aide: "Votre classe, les notes et moyennes, vos fiches PNAPAS." },
  { k: "directeur", nom: "Directeur d’école", aide: "Votre école et ses enseignants. Vous gardez aussi « Mes classes » si vous tenez une classe." },
  { k: "conseiller", nom: "Conseiller pédagogique", aide: "Les écoles de votre secteur (espace en préparation)." },
];
const nomProfil = (k) => (PROFILS.find((p) => p.k === k) || PROFILS[0]).nom;
const profilDe = (u) => (PROFILS.some((p) => p.k === u?.profil) ? u.profil : "enseignant");
// Ce que le directeur voit d'un enseignant qui rejoint l'école (rappelé à chaque étape)
const CE_QUE_VOIT_LE_DIRECTEUR = "Le directeur verra seulement des chiffres de vos classes (effectifs, moyennes de classe, nombre d’admis, résultats ASER). Jamais les noms ni les notes de vos élèves, ni vos fiches.";
const MSG_HORS_LIGNE_ECOLE = "Connectez-vous à internet pour voir votre école.";

// Choix du profil (inscription et Mon compte) : grandes cartes à toucher, une seule choisie
function choixProfil(actuel) {
  return `<div class="profils" role="radiogroup" aria-label="Votre profil">${PROFILS.map((p) => `<button type="button" class="offre profil ${p.k === actuel ? "on" : ""}" data-profil="${p.k}" role="radio" aria-checked="${p.k === actuel}">
    <span class="radio" aria-hidden="true"></span><span class="grow"><b>${p.nom}</b><span class="muted small">${p.aide}</span></span></button>`).join("")}</div>`;
}
function brancherChoixProfil(racine, onChange) {
  const boutons = racine.querySelectorAll("[data-profil]");
  boutons.forEach((b) => b.onclick = () => {
    boutons.forEach((x) => { const on = x === b; x.classList.toggle("on", on); x.setAttribute("aria-checked", on); });
    onChange && onChange(b.dataset.profil);
  });
}
const profilChoisi = (racine) => racine.querySelector("[data-profil].on")?.dataset.profil || "enseignant";

// Accueil : carte d'entrée vers l'espace du profil (au-dessus de « Mes classes »)
function carteEspaceProfil() {
  const p = profilDe(state.user);
  if (p === "directeur") return `<a class="card class-card espace" href="#/ecole" id="carteEcole"><span class="badge mango">${ic("school")}</span>
    <span class="grow"><h2>Mon école</h2><span class="muted" id="carteEcoleTxt">Vos enseignants, le code de l’école</span></span>${ic("chev", "ic chev")}</a>`;
  if (p === "conseiller") return `<div class="card espace"><b class="card-t">Espace conseiller pédagogique</b>
    <p class="muted small" style="margin-top:6px">Votre espace (écoles de votre secteur, synthèses, fiches de visite) est en préparation. En attendant, vous pouvez utiliser toutes les fonctions de l’enseignant ci-dessous.</p></div>`;
  return "";
}
// Petit résumé de la carte « Mon école » (demandes en attente), si internet
async function majCarteEcole() {
  const t = $("#carteEcoleTxt");
  if (!t || !navigator.onLine) return;
  try {
    const r = await api("/api/ecole");
    if (!t.isConnected) return;
    if (!r.ecole) { t.textContent = "Créez votre école et invitez vos enseignants"; return; }
    const n = r.ecole.demandes.length, e = r.ecole.enseignants.length;
    t.innerHTML = `${esc(r.ecole.nom)} · <span class="num">${e}</span> enseignant${e > 1 ? "s" : ""}${n ? ` · <b class="txt-accent">${n} demande${n > 1 ? "s" : ""} en attente</b>` : ""}`;
  } catch {}
}

// ---------- Mon compte : profil et école ----------
function carteProfilCompte() {
  return `<div class="card" id="carteProfil"><b class="card-t">Mon profil</b>
    <p class="muted small" style="margin:6px 0 12px">Vous êtes : <b id="profilActuel">${nomProfil(profilDe(state.user))}</b></p>
    <details><summary class="btn btn-ghost btn-sm">Changer de profil</summary><div style="margin-top:12px">${choixProfil(profilDe(state.user))}
      <small class="err" id="profilErr" hidden></small>
      <button class="btn btn-primary btn-sm" id="enregProfil" type="button">Enregistrer le profil</button></div></details></div>
    <div class="card" id="monEcole"><b class="card-t">Mon école</b><div id="monEcoleCorps"><p class="muted small" style="margin-top:8px">Chargement…</p></div></div>`;
}
function brancherProfilCompte() {
  const box = $("#carteProfil");
  if (!box) return;
  brancherChoixProfil(box);
  $("#enregProfil").onclick = async () => {
    if (!navigator.onLine) return toast("Connectez-vous à internet pour changer de profil.");
    const b = $("#enregProfil"), err = $("#profilErr"); b.disabled = true; err.hidden = true;
    const u = state.user;
    try {
      const r = await api("/api/me/profil", { method: "POST", body: JSON.stringify({ nom: u.name, whatsapp: u.whatsapp, profil: profilChoisi(box) }) });
      state.user = r.user; setAcces(r.acces); localStorage.setItem("ficheo:user", JSON.stringify(r.user));
      $("#profilActuel").textContent = nomProfil(profilDe(r.user)); $("details", box).open = false;
      toast("Profil enregistré."); chargerMonEcole();
    } catch (e) { err.textContent = e.message || "Vérifiez votre connexion puis réessayez."; err.hidden = false; }
    b.disabled = false;
  };
  chargerMonEcole();
}
async function chargerMonEcole() {
  const box = $("#monEcoleCorps");
  if (!box) return;
  if (!navigator.onLine) { box.innerHTML = `<p class="muted small" style="margin-top:8px">${MSG_HORS_LIGNE_ECOLE}</p>`; return; }
  let r;
  try { r = await api("/api/ecole"); } catch { if (box.isConnected) box.innerHTML = `<p class="muted small" style="margin-top:8px">Impossible d’afficher votre école pour le moment. Réessayez plus tard.</p>`; return; }
  if (!box.isConnected) return;
  dessinerMonEcole(box, r);
}
function dessinerMonEcole(box, r) {
  if (r.profil === "directeur") {
    box.innerHTML = r.ecole
      ? `<p class="small" style="margin:6px 0 10px">Vous dirigez <b>${esc(r.ecole.nom)}</b>.</p><a class="btn btn-ghost btn-sm" href="#/ecole">Ouvrir Mon école</a>`
      : `<p class="small" style="margin:6px 0 10px">Créez votre école, puis partagez son code avec vos enseignants.</p><a class="btn btn-accent btn-sm" href="#/ecole">Créer mon école</a>`;
    return;
  }
  if (r.profil === "conseiller") {
    box.innerHTML = `<p class="muted small" style="margin-top:6px">Les écoles de votre secteur pourront bientôt vous rejoindre avec votre code de conseiller.</p>`;
    return;
  }
  const a = r.adhesion;
  if (a) {
    const e = a.ecole;
    box.innerHTML = `${a.statut === "accepte"
      ? `<p class="small" style="margin:6px 0 4px">Vous êtes membre de <b>${esc(e.nom)}</b>${e.directeur ? `, directeur : ${esc(e.directeur)}` : ""}.</p>`
      : `<div class="alert alert-info" style="margin:8px 0"><b>Demande envoyée à ${esc(e.nom)}</b> En attente de l’accord du directeur${e.directeur ? ` (${esc(e.directeur)})` : ""}.</div>`}
      <p class="muted small" style="margin-bottom:10px">${CE_QUE_VOIT_LE_DIRECTEUR}</p>
      <button class="btn btn-text btn-sm danger" id="quitterEcole" style="padding:0">${a.statut === "accepte" ? "Quitter l’école" : "Annuler la demande"}</button>`;
    $("#quitterEcole").onclick = async () => {
      if (!confirm(a.statut === "accepte" ? `Quitter ${e.nom} ? Le directeur ne verra plus les chiffres de vos classes.` : "Annuler votre demande ?")) return;
      try { dessinerMonEcole(box, await api("/api/ecole/quitter", { method: "POST" })); toast(a.statut === "accepte" ? "Vous avez quitté l’école." : "Demande annulée."); }
      catch (err) { toast(err.message || "Vérifiez votre connexion puis réessayez."); }
    };
    return;
  }
  box.innerHTML = `<p class="small" style="margin:6px 0 10px">Votre directeur utilise Fichéo ? Demandez-lui le code de l’école et tapez-le ici.</p>
    <form id="formCode" novalidate style="display:flex;gap:8px;align-items:flex-start">
      <label class="field" style="flex:1;margin:0"><span class="sr">Code de l’école</span><input class="input num" name="code" placeholder="EC-XXXXXX" maxlength="12" autocapitalize="characters" autocomplete="off" spellcheck="false"></label>
      <button class="btn btn-primary btn-sm" type="submit" style="margin-top:4px">Voir</button></form>
    <small class="err" id="codeErr" hidden></small><div id="apercuEcole"></div>`;
  const f = $("#formCode"), err = $("#codeErr");
  f.onsubmit = async (ev) => {
    ev.preventDefault(); err.hidden = true; $("#apercuEcole").innerHTML = "";
    const code = f.code.value.trim();
    if (!code) { err.textContent = "Tapez le code donné par votre directeur."; err.hidden = false; return; }
    try {
      const { ecole: e } = await api(`/api/ecole/apercu/${encodeURIComponent(code.replace(/\s+/g, ""))}`);
      $("#apercuEcole").innerHTML = `<div class="apercu-ecole"><b>${esc(e.nom)}</b><span class="muted small">${esc([e.iepp && "IEPP " + e.iepp, e.drena && "DRENA " + e.drena].filter(Boolean).join(" · "))}</span>
        ${e.directeur ? `<span class="small">Directeur : ${esc(e.directeur)}</span>` : ""}
        <p class="muted small" style="margin:8px 0">${CE_QUE_VOIT_LE_DIRECTEUR}</p>
        <button class="btn btn-accent btn-block" id="rejoindre">Demander à rejoindre cette école</button></div>`;
      $("#rejoindre").onclick = async () => {
        $("#rejoindre").disabled = true;
        try { dessinerMonEcole(box, await api("/api/ecole/rejoindre", { method: "POST", body: JSON.stringify({ code }) })); toast("Demande envoyée au directeur."); }
        catch (e2) { toast(e2.message || "Vérifiez votre connexion puis réessayez."); $("#rejoindre").disabled = false; }
      };
    } catch (e) { err.textContent = e.message || "Vérifiez votre connexion puis réessayez."; err.hidden = false; }
  };
}

// ---------- Écran du directeur : Mon école ----------
function routeEcole(hash) {
  if (hash !== "#/ecole") return false;
  renderEcole();
  return true;
}
async function renderEcole() {
  const tete = `<a href="#/" class="btn btn-text back">${ic("back")} Accueil</a>`;
  if (profilDe(state.user) !== "directeur") {
    setView(`${tete}<div class="page-head"><div><h1>Mon école</h1></div></div>
      <div class="card"><p class="small">Cette page est réservée aux directeurs d’école. Si vous êtes directeur, changez votre profil dans <a href="#/compte">Mon compte</a>.</p></div>`);
    return;
  }
  if (!navigator.onLine) { setView(`${tete}<div class="page-head"><div><h1>Mon école</h1></div></div><div class="alert alert-info">${MSG_HORS_LIGNE_ECOLE}</div>`); return; }
  setView(`${tete}<div class="spinner" aria-label="Chargement"></div>`);
  let r;
  try { r = await api("/api/ecole"); }
  catch (e) { if (location.hash === "#/ecole") setView(`${tete}<div class="page-head"><div><h1>Mon école</h1></div></div><div class="alert alert-error">${esc(e.message || "Impossible d’afficher votre école. Réessayez.")}</div>`); return; }
  if (location.hash !== "#/ecole") return;
  dessinerEcole(r);
}
function formEcole(e, creer) {
  const u = state.user;
  const v = (k) => esc(e ? e[k] : k === "nom" ? "" : u[k] || "");
  return `<form class="card" id="formEcole" novalidate><b class="card-t">${creer ? "Votre école" : "Modifier l’école"}</b>
    <label class="field" id="e-nom" style="margin-top:10px"><span>Nom de l’école</span><input class="input" name="nom" maxlength="80" placeholder="Ex. EPP Les Flamboyants" value="${v("nom")}"><small class="err" hidden></small></label>
    <label class="field" id="e-drena"><span>DRENA</span><input class="input" name="drena" maxlength="60" placeholder="Ex. Divo" value="${v("drena")}"><small class="err" hidden></small></label>
    <label class="field" id="e-iepp"><span>Inspection (IEPP)</span><input class="input" name="iepp" maxlength="60" placeholder="Ex. Divo 3" value="${v("iepp")}"><small class="err" hidden></small></label>
    <label class="field" id="e-secteur"><span>Secteur pédagogique</span><input class="input" name="secteur" maxlength="60" placeholder="Ex. Boudoukou" value="${v("secteur")}"><small class="err" hidden></small></label>
    <button class="btn ${creer ? "btn-accent btn-block" : "btn-primary btn-sm"}" type="submit">${creer ? "Créer mon école" : "Enregistrer"}</button></form>`;
}
function brancherFormEcole(creer) {
  const f = $("#formEcole");
  const montrer = (erreurs = {}) => ["nom", "drena", "iepp", "secteur"].forEach((k) => {
    const box = $("#e-" + k), e = $(".err", box);
    box.classList.toggle("field-err", !!erreurs[k]); e.hidden = !erreurs[k]; e.textContent = erreurs[k] || "";
  });
  f.onsubmit = async (ev) => {
    ev.preventDefault();
    const b = $("button[type=submit]", f); b.disabled = true;
    try {
      const r = await api("/api/ecole", { method: creer ? "POST" : "PUT", body: JSON.stringify({ nom: f.nom.value, drena: f.drena.value, iepp: f.iepp.value, secteur: f.secteur.value }) });
      toast(creer ? "Votre école est créée. Partagez son code avec vos enseignants." : "École enregistrée.");
      dessinerEcole(r);
    } catch (e) { montrer(e.erreurs || {}); toast(e.message || "Vérifiez votre connexion puis réessayez."); b.disabled = false; }
  };
}
function dessinerEcole(r) {
  const tete = `<a href="#/" class="btn btn-text back">${ic("back")} Accueil</a>`;
  const e = r.ecole;
  if (!e) {
    setView(`${tete}<div class="page-head"><div><h1>Créer mon école</h1><p class="muted">Vos enseignants la rejoindront avec un code. Vous verrez les chiffres de leurs classes, jamais les noms ni les notes des élèves.</p></div></div>${formEcole(null, true)}`);
    brancherFormEcole(true);
    return;
  }
  const v = e.verification;
  const message = `Bonjour, notre école ${e.nom} utilise Fichéo pour les notes, les moyennes et les fiches PNAPAS. Pour rejoindre l'école : ouvrez Fichéo, Mon compte, Mon école, et tapez le code ${e.code}. ${location.origin}/app/`;
  const ligne = (m, actions) => `<div class="lst membre"><div class="grow"><b>${esc(m.nom)}</b><div class="muted small num">${actions === "demande" ? "Demande du " + jourFr(m.demandeLe) : "Membre depuis le " + jourFr(m.accepteLe || m.demandeLe)}</div></div>
    ${actions === "demande"
      ? `<button class="btn btn-primary btn-sm" data-act="accepter" data-id="${esc(m.id)}">Accepter</button><button class="btn btn-ghost btn-sm" data-act="refuser" data-id="${esc(m.id)}" data-nom="${esc(m.nom)}">Refuser</button>`
      : `<button class="btn btn-text btn-sm danger" data-act="retirer" data-id="${esc(m.id)}" data-nom="${esc(m.nom)}">Retirer</button>`}</div>`;
  setView(`${tete}<div class="page-head"><div><p class="muted">Mon école</p><h1>${esc(e.nom)}</h1>
      <p class="muted small">${esc([e.iepp && "IEPP " + e.iepp, e.drena && "DRENA " + e.drena, e.secteur && "Secteur " + e.secteur].filter(Boolean).join(" · "))}</p></div></div>
    ${v.verifiee ? `<div class="alert alert-success"><b>École vérifiée</b> ${v.parAdmin ? "Vérifiée par l’équipe Fichéo." : `${v.enseignants} enseignants l’ont rejointe.`} Le tableau de bord de l’école arrive à la prochaine mise à jour.</div>`
      : `<div class="alert alert-info"><b>École en attente de vérification</b> Elle sera vérifiée quand ${v.seuil} enseignants l’auront rejointe (<span class="num">${Math.min(v.enseignants, v.seuil)}</span> sur <span class="num">${v.seuil}</span>).${v.parAdmin === "non" ? " L’équipe Fichéo a suspendu la vérification : écrivez-nous sur WhatsApp." : ""}</div>`}
    <div class="card"><b class="card-t">Code de l’école</b>
      <p class="muted small" style="margin:6px 0 10px">Vos enseignants le tapent dans Mon compte, Mon école. Vous acceptez ensuite leur demande.</p>
      <div class="code-ecole num" id="codeEcole">${esc(e.code)}</div>
      <a class="btn btn-block wa" href="https://wa.me/?text=${encodeURIComponent(message)}" target="_blank" rel="noopener" style="margin-top:10px">${ic("wa")} Envoyer le code sur WhatsApp</a>
      <button class="btn btn-text btn-sm" id="nouveauCode" style="padding:0;margin-top:10px">Changer le code</button></div>
    ${e.demandes.length ? `<div class="card"><b class="card-t">Demandes en attente (<span class="num">${e.demandes.length}</span>)</b>
      <p class="muted small" style="margin:6px 0 6px">N’acceptez que les enseignants de votre école.</p>${e.demandes.map((m) => ligne(m, "demande")).join("")}</div>` : ""}
    <div class="card"><b class="card-t">Enseignants (<span class="num">${e.enseignants.length}</span>)</b>
      ${e.enseignants.length ? e.enseignants.map((m) => ligne(m, "membre")).join("") : `<p class="muted small" style="margin-top:6px">Aucun enseignant pour l’instant. Envoyez-leur le code de l’école.</p>`}</div>
    ${formEcole(e, false)}
    <div class="card"><b class="card-t">Fermer l’école</b>
      <p class="muted small" style="margin:6px 0 10px">Tous les enseignants sont retirés et le code ne marche plus. Leurs classes ne sont pas touchées.</p>
      <button class="btn btn-text btn-sm danger" id="fermer" style="padding:0">Fermer l’école</button>
      <div id="zoneFermer" hidden><label class="field" style="margin-top:10px"><span>Pour confirmer, tapez FERMER</span><input class="input" id="confFermer" autocomplete="off" autocapitalize="characters"></label>
        <button class="btn btn-danger btn-block" id="confirmerFermer" disabled>Fermer définitivement</button></div></div>`);
  brancherFormEcole(false);
  view.querySelectorAll("[data-act]").forEach((b) => b.onclick = async () => {
    const act = b.dataset.act;
    if (act === "refuser" && !confirm(`Refuser la demande de ${b.dataset.nom} ?`)) return;
    if (act === "retirer" && !confirm(`Retirer ${b.dataset.nom} de l’école ? Vous ne verrez plus les chiffres de ses classes.`)) return;
    b.disabled = true;
    try {
      dessinerEcole(await api(`/api/ecole/membres/${encodeURIComponent(b.dataset.id)}/${act}`, { method: "POST" }));
      toast(act === "accepter" ? "Enseignant accepté." : act === "refuser" ? "Demande refusée." : "Enseignant retiré.");
    } catch (err) { toast(err.message || "Vérifiez votre connexion puis réessayez."); b.disabled = false; }
  });
  $("#nouveauCode").onclick = async () => {
    if (!confirm("Changer le code ? L’ancien code ne marchera plus. Les enseignants déjà membres restent dans l’école.")) return;
    try { dessinerEcole(await api("/api/ecole/code", { method: "POST" })); toast("Nouveau code créé."); }
    catch (err) { toast(err.message || "Vérifiez votre connexion puis réessayez."); }
  };
  $("#fermer").onclick = () => { $("#zoneFermer").hidden = false; $("#confFermer").focus(); };
  $("#confFermer").oninput = (ev) => { $("#confirmerFermer").disabled = ev.target.value.trim().toUpperCase() !== "FERMER"; };
  $("#confirmerFermer").onclick = async () => {
    $("#confirmerFermer").disabled = true;
    try { dessinerEcole(await api("/api/ecole", { method: "DELETE", body: JSON.stringify({ confirmation: $("#confFermer").value }) })); toast("L’école est fermée."); }
    catch (err) { toast(err.message || "Vérifiez votre connexion puis réessayez."); $("#confirmerFermer").disabled = false; }
  };
}
