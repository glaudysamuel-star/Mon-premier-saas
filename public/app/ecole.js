// Fichéo — version 3 : profils (enseignant, directeur, conseiller) et écoles.
// Utilise les fonctions communes définies dans app.js ($, ic, esc, api, toast, setView, state…).
// Tout ce qui touche à l'école demande internet : c'est le serveur qui décide qui voit quoi.
"use strict";

const PROFILS = [
  { k: "enseignant", nom: "Enseignant tenant de classe", aide: "Votre classe, les notes et moyennes, vos fiches." },
  { k: "directeur", nom: "Directeur d’école", aide: "Votre école (primaire ou préscolaire) et ses enseignants, le code de l’école à partager." },
  { k: "conseiller", nom: "Conseiller pédagogique", aide: "Les écoles de votre secteur et leurs chiffres, vos bulletins de visite." },
  { k: "inspection", nom: "Inspection (IEPP)", aide: "Inspecteur, conseiller principal, intendance, conseillers extrascolaires, services : les chiffres de toute la circonscription." },
  { k: "parent", nom: "Parent d’élève", aide: "Suivez les absences et les notes de votre enfant, avec le code donné par son enseignant." },
];
// Type d'école (enseignant et directeur) : public ou privé, pour les situations du service examens et concours
const TYPES_ECOLE = [{ k: "public", nom: "École primaire publique" }, { k: "prive", nom: "École primaire privée" }];
const nomTypeEcole = (k) => TYPES_ECOLE.find((t) => t.k === k)?.nom || "";
const exerceEnEcole = (p) => p === "enseignant" || p === "directeur";
const typeEcoleManquant = () => !!state.user?.onboarded && exerceEnEcole(profilDe(state.user)) && !state.user.typeEcole;
const nomProfil = (k) => (PROFILS.find((p) => p.k === k) || PROFILS[0]).nom;
const profilDe = (u) => (PROFILS.some((p) => p.k === u?.profil) ? u.profil : "enseignant");
// Ce que le directeur voit d'un enseignant qui rejoint l'école (rappelé à chaque étape)
const CE_QUE_VOIT_LE_DIRECTEUR = "Le directeur verra seulement des chiffres de vos classes (effectifs, moyennes de classe, nombre d’admis, résultats ASER). Jamais les noms ni les notes de vos élèves, ni vos fiches. Si l’école rejoint le secteur d’un conseiller pédagogique, il verra les mêmes chiffres.";
const MSG_HORS_LIGNE_ECOLE = "Connectez-vous à internet pour voir votre école.";

// Choix du profil (inscription et Mon compte) : grandes cartes à toucher, une seule choisie
// Directeur : case « Je tiens aussi une classe » (cochée = « Mes classes » ; vide = seulement l'école)
function choixProfil(actuel, tient = state.user?.profil === "directeur" ? state.user.tientClasse !== false : false) {
  return `<div class="profils" role="radiogroup" aria-label="Votre profil">${PROFILS.map((p) => `<button type="button" class="offre profil ${p.k === actuel ? "on" : ""}" data-profil="${p.k}" role="radio" aria-checked="${p.k === actuel}">
    <span class="radio" aria-hidden="true"></span><span class="grow"><b>${p.nom}</b><span class="muted small">${p.aide}</span></span></button>`).join("")}</div>
    <label class="check tient-classe" ${actuel === "directeur" ? "" : "hidden"}><input type="checkbox" name="tientClasse" ${tient ? "checked" : ""}>
      <span><b>Je tiens aussi une classe</b><br><span class="muted small">Cochez si vous enseignez dans une classe : vous aurez « Mes classes ». Sinon, laissez vide.</span></span></label>
    <div class="type-ecole" ${exerceEnEcole(actuel) ? "" : "hidden"}><span class="lbl">Votre école est</span>
      <div class="seg" role="radiogroup" aria-label="Type d’école">${TYPES_ECOLE.map((t) => `<button type="button" data-type-ecole="${t.k}" role="radio" class="${state.user?.typeEcole === t.k ? "on" : ""}" aria-checked="${state.user?.typeEcole === t.k}">${t.nom}</button>`).join("")}</div>
      <small class="err" id="typeEcoleErr" hidden></small></div>`;
}
function brancherChoixProfil(racine, onChange) {
  const boutons = racine.querySelectorAll("[data-profil]");
  boutons.forEach((b) => b.onclick = () => {
    boutons.forEach((x) => { const on = x === b; x.classList.toggle("on", on); x.setAttribute("aria-checked", on); });
    const t = racine.querySelector(".tient-classe"); if (t) t.hidden = b.dataset.profil !== "directeur";
    const te = racine.querySelector(".type-ecole"); if (te) te.hidden = !exerceEnEcole(b.dataset.profil);
    onChange && onChange(b.dataset.profil);
  });
  const types = racine.querySelectorAll("[data-type-ecole]");
  types.forEach((b) => b.onclick = () => types.forEach((x) => { const on = x === b; x.classList.toggle("on", on); x.setAttribute("aria-checked", on); }));
}
// Type d'école choisi (envoyé seulement pour un enseignant ou un directeur)
const typeEcoleChoisi = (racine) => (exerceEnEcole(profilChoisi(racine)) ? racine.querySelector("[data-type-ecole].on")?.dataset.typeEcole || null : undefined);
function montrerErreurTypeEcole(racine, msg) {
  const e = racine.querySelector("#typeEcoleErr"); if (!e) return;
  e.textContent = msg || ""; e.hidden = !msg; racine.querySelector(".type-ecole")?.classList.toggle("field-err", !!msg);
}
const profilChoisi = (racine) => racine.querySelector("[data-profil].on")?.dataset.profil || "enseignant";
// À envoyer au serveur seulement pour un directeur
const tientClasseChoisi = (racine) => (profilChoisi(racine) === "directeur" ? !!racine.querySelector("[name=tientClasse]")?.checked : undefined);
// Directeur sans classe : l'accueil ne propose pas « Mes classes » (sauf s'il en a déjà)
const sansMesClasses = () => profilDe(state.user) === "directeur" && state.user?.tientClasse === false;

// Accueil : carte d'entrée vers l'espace du profil (au-dessus de « Mes classes »)
function carteEspaceProfil() {
  return (typeEcoleManquant() ? `<a class="alert alert-warning" href="#/compte" id="rappelTypeEcole" style="display:block;text-decoration:none"><b>Votre école est-elle publique ou privée ?</b> Touchez ici pour l’indiquer dans Mon compte.</a>` : "") + carteEspaceDuProfil();
}
function carteEspaceDuProfil() {
  const p = profilDe(state.user);
  if (p === "directeur") return `<a class="card class-card espace" href="#/ecole" id="carteEcole"><span class="badge mango">${ic("school")}</span>
    <span class="grow"><h2>Mon école</h2><span class="muted" id="carteEcoleTxt">Vos enseignants, le code de l’école</span></span>${ic("chev", "ic chev")}</a>`;
  if (p === "conseiller") return `<a class="card class-card espace" href="#/secteur" id="carteSecteurAccueil"><span class="badge mango">${ic("school")}</span>
    <span class="grow"><h2>Mon secteur</h2><span class="muted" id="carteSecteurTxt">Les écoles de votre secteur et leurs chiffres</span></span>${ic("chev", "ic chev")}</a>
    <a class="card class-card espace" href="#/visites" id="carteVisitesAccueil"><span class="badge mango">${ic("clip")}</span>
    <span class="grow"><h2>Bulletins de visite et d’inspection</h2><span class="muted">Remplis au téléphone, imprimés sur le modèle de l’inspection</span></span>${ic("chev", "ic chev")}</a>
    ${typeof carteImpressionConseiller === "function" ? carteImpressionConseiller(state.acces && state.acces.statut !== "suspendu" && state.acces.conseillerImprime, true) : ""}`;
  if (p === "inspection") return `<a class="card class-card espace" href="#/iepp" id="carteIeppAccueil"><span class="badge mango">${ic("school")}</span>
    <span class="grow"><h2>Mon inspection</h2><span class="muted">Les secteurs et les écoles de la circonscription, en chiffres</span></span>${ic("chev", "ic chev")}</a>`;
  return "";
}
// Petit résumé de la carte « Mon école » (demandes en attente), si internet
async function majCarteEcole() {
  if ($("#carteSecteurTxt")) return majCarteSecteur();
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
    <p class="muted small" style="margin:6px 0 12px">Vous êtes : <b id="profilActuel">${nomProfil(profilDe(state.user))}${state.user?.typeEcole && exerceEnEcole(profilDe(state.user)) ? " · " + nomTypeEcole(state.user.typeEcole) : ""}</b></p>
    ${typeEcoleManquant() ? `<div class="alert alert-warning" id="typeEcoleAlerte"><b>Votre école est-elle publique ou privée ?</b> Touchez « Changer de profil », choisissez, puis enregistrez.</div>` : ""}
    <details ${typeEcoleManquant() ? "open" : ""}><summary class="btn btn-ghost btn-sm">Changer de profil</summary><div style="margin-top:12px">${choixProfil(profilDe(state.user))}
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
      const r = await api("/api/me/profil", { method: "POST", body: JSON.stringify({ nom: u.name, whatsapp: u.whatsapp, profil: profilChoisi(box), tientClasse: tientClasseChoisi(box), typeEcole: typeEcoleChoisi(box) }) });
      state.user = r.user; setAcces(r.acces); localStorage.setItem("ficheo:user", JSON.stringify(r.user));
      montrerErreurTypeEcole(box, "");
      $("#profilActuel").textContent = nomProfil(profilDe(r.user)) + (r.user.typeEcole && exerceEnEcole(profilDe(r.user)) ? " · " + nomTypeEcole(r.user.typeEcole) : "");
      $("#typeEcoleAlerte")?.remove(); $("details", box).open = false;
      toast("Profil enregistré."); chargerMonEcole();
    } catch (e) { montrerErreurTypeEcole(box, e.erreurs?.typeEcole); err.textContent = e.message || "Vérifiez votre connexion puis réessayez."; err.hidden = false; }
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
    box.innerHTML = `<p class="small" style="margin:6px 0 10px">Les directeurs rattachent leur école à votre secteur avec votre code de conseiller.</p><a class="btn btn-ghost btn-sm" href="#/secteur">Ouvrir Mon secteur</a>`;
    return;
  }
  const a = r.adhesion;
  if (a) {
    const e = a.ecole;
    box.innerHTML = `${a.statut === "accepte"
      ? `<p class="small" style="margin:6px 0 4px">Vous êtes membre de <b>${esc(e.nom)}</b>${e.directeur ? `, directeur : ${esc(e.directeur)}` : ""}.</p>`
      : `<div class="alert alert-info" style="margin:8px 0"><b>Demande envoyée à ${esc(e.nom)}</b> En attente de l’accord du directeur${e.directeur ? ` (${esc(e.directeur)})` : ""}.</div>`}
      <p class="muted small" style="margin-bottom:10px">${CE_QUE_VOIT_LE_DIRECTEUR}</p>
      ${a.statut === "accepte" && liveClasses().length ? `<div class="partage"><b class="small">Classes partagées avec l’école</b>
        ${liveClasses().map((c) => `<label class="check"><input type="checkbox" data-partage="${esc(c.id)}" ${c.data.partageEcole === false ? "" : "checked"}><span>${esc(c.data.classe || "Classe sans nom")}${c.data.annee ? ` <span class="muted small">· ${esc(c.data.annee)}</span>` : ""}</span></label>`).join("")}
        <p class="muted small">Décochez une classe pour que le directeur ne voie pas ses chiffres.</p></div>` : ""}
      <button class="btn btn-text btn-sm danger" id="quitterEcole" style="padding:0">${a.statut === "accepte" ? "Quitter l’école" : "Annuler la demande"}</button>`;
    box.querySelectorAll("[data-partage]").forEach((cb) => cb.onchange = () => {
      update(cb.dataset.partage, (d) => { if (cb.checked) delete d.partageEcole; else d.partageEcole = false; });
      toast(cb.checked ? "Classe partagée avec l’école." : "Classe retirée du tableau de l’école.");
    });
    $("#quitterEcole").onclick = async () => {
      if (!confirm(a.statut === "accepte" ? `Quitter ${e.nom} ? Le directeur ne verra plus les chiffres de vos classes.` : "Annuler votre demande ?")) return;
      try { dessinerMonEcole(box, await api("/api/ecole/quitter", { method: "POST" })); toast(a.statut === "accepte" ? "Vous avez quitté l’école." : "Demande annulée."); }
      catch (err) { toast(err.message || "Vérifiez votre connexion puis réessayez."); }
    };
    return;
  }
  const inv = (r.invitations || []).map((x) => `<div class="alert alert-info" style="margin:8px 0"><b>${esc(x.ecole)} vous a mis dans sa liste du personnel</b>
      ${x.directeur ? `Directeur : ${esc(x.directeur)}. ` : ""}${CE_QUE_VOIT_LE_DIRECTEUR}
      <button class="btn btn-accent btn-block" data-inv="${esc(x.id)}" style="margin-top:8px">Rejoindre ${esc(x.ecole)}</button></div>`).join("");
  box.innerHTML = `${inv}<p class="small" style="margin:6px 0 10px">Votre directeur utilise Fichéo ? Demandez-lui le code de l’école et tapez-le ici.</p>
    <form id="formCode" novalidate style="display:flex;gap:8px;align-items:flex-start">
      <label class="field" style="flex:1;margin:0"><span class="sr">Code de l’école</span><input class="input num" name="code" placeholder="EC-XXXXXX" maxlength="12" autocapitalize="characters" autocomplete="off" spellcheck="false"></label>
      <button class="btn btn-primary btn-sm" type="submit" style="margin-top:4px">Voir</button></form>
    <small class="err" id="codeErr" hidden></small><div id="apercuEcole"></div>`;
  box.querySelectorAll("[data-inv]").forEach((b) => b.onclick = async () => {
    b.disabled = true;
    try { dessinerMonEcole(box, await api(`/api/ecole/invitations/${encodeURIComponent(b.dataset.inv)}/accepter`, { method: "POST" })); toast("Vous avez rejoint l’école."); }
    catch (e) { toast(e.message || "Vérifiez votre connexion puis réessayez."); b.disabled = false; }
  });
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
  if (hash === "#/ecole") { renderEcole(); return true; }
  if (hash === "#/ecole/tableau") { choisirCtx(CTX_DIRECTEUR); renderTableau(); return true; }
  if (hash === "#/ecole/formule") { renderFormule(); return true; }
  if (hash === "#/ecole/personnel/fiche") { renderFichePersonnel(); return true; }
  const m = hash.match(/^#\/ecole\/fiche\/([1-4]|bilan|fin|effectifs)$/);
  if (m) { choisirCtx(CTX_DIRECTEUR); renderFicheEcole(m[1]); return true; }
  // Étape 5 : le conseiller pédagogique
  if (hash === "#/secteur") { renderSecteur(); return true; }
  if (hash === "#/secteur/formule") { renderFormuleConseiller(); return true; }
  if (routeIepp(hash)) return true;
  if (hash === "#/rejoindre") { renderRejoindre(); return true; }
  const s = hash.match(/^#\/secteur\/ecole\/(rs_[a-f0-9]{20})\/(tableau|fiche\/([1-4]|bilan|fin|effectifs))$/);
  if (s) {
    choisirCtx({ base: `#/secteur/ecole/${s[1]}`, api: `/api/secteur/ecoles/${s[1]}/tableau`, retour: "Mon secteur", retourHref: "#/secteur", cle: ":" + s[1] });
    if (s[2] === "tableau") renderTableau(); else renderFicheEcole(s[3]);
    return true;
  }
  return false;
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
    <div class="field" id="e-ordre"><span class="lbl" style="display:block;font-weight:600;margin-bottom:4px">Ordre d’enseignement</span>
      <div class="seg" role="radiogroup" aria-label="Ordre d’enseignement">${[["primaire", "Primaire"], ["prescolaire", "Préscolaire"]].map(([k, n]) =>
        `<button type="button" role="radio" data-ordre="${k}" class="${(e?.ordre || "primaire") === k ? "on" : ""}" aria-checked="${(e?.ordre || "primaire") === k}">${n}</button>`).join("")}</div>
      <small class="muted">Le préscolaire a sa direction à part : choisissez « Préscolaire » si vous dirigez une école maternelle.</small></div>
    <label class="field" id="e-secteur"><span>Secteur pédagogique</span><input class="input" name="secteur" maxlength="60" placeholder="Ex. Boudoukou" value="${v("secteur")}"><small class="err" hidden></small></label>
    <button class="btn ${creer ? "btn-accent btn-block" : "btn-primary btn-sm"}" type="submit">${creer ? "Créer mon école" : "Enregistrer"}</button></form>`;
}
function brancherFormEcole(creer) {
  const f = $("#formEcole");
  let ordre = f.querySelector("[data-ordre].on")?.dataset.ordre || "primaire";
  f.querySelectorAll("[data-ordre]").forEach((b) => b.onclick = () => { ordre = b.dataset.ordre;
    f.querySelectorAll("[data-ordre]").forEach((x) => { x.classList.toggle("on", x === b); x.setAttribute("aria-checked", String(x === b)); }); });
  const montrer = (erreurs = {}) => ["nom", "drena", "iepp", "secteur"].forEach((k) => {
    const box = $("#e-" + k), e = $(".err", box);
    box.classList.toggle("field-err", !!erreurs[k]); e.hidden = !erreurs[k]; e.textContent = erreurs[k] || "";
  });
  f.onsubmit = async (ev) => {
    ev.preventDefault();
    const b = $("button[type=submit]", f); b.disabled = true;
    try {
      const r = await api("/api/ecole", { method: creer ? "POST" : "PUT", body: JSON.stringify({ nom: f.nom.value, drena: f.drena.value, iepp: f.iepp.value, secteur: f.secteur.value, ordre }) });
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
  // Message envoyé par le directeur à ses enseignants (demande du propriétaire, 25/12/2026 : plus général que les fiches PNAPAS)
  const message = `Bonjour chers collègues 👋 Notre école ${e.nom} utilise maintenant Fichéo, l'application des enseignants du ${e.ordre === "prescolaire" ? "préscolaire" : "primaire"} : fiches de leçon et fiches PNAPAS, registre d'appel, notes, moyennes, bulletins et documents de la classe, tout sur le téléphone, même sans réseau. Moins de papier, plus de temps pour nos élèves. Essai gratuit de 14 jours.

En tant que votre directeur, je l'ai testée pour vous et je vous la recommande : elle va vraiment alléger notre travail. Je compte sur chacun de vous pour nous rejoindre dès aujourd'hui.

Pour rejoindre l'école :
1. Touchez ce lien : ${lienInvitation("ecole", e.code)}
2. Connectez-vous avec votre compte Google.
3. Touchez « Demander à rejoindre cette école ». Je valide votre demande.

Code de l'école : ${e.code}`;
  const ligne = (m, actions) => `<div class="lst membre"><div class="grow"><b>${esc(m.nom)}</b><div class="muted small num">${actions === "demande" ? "Demande du " + jourFr(m.demandeLe) : "Membre depuis le " + jourFr(m.accepteLe || m.demandeLe)}</div></div>
    ${actions === "demande"
      ? `<button class="btn btn-primary btn-sm" data-act="accepter" data-id="${esc(m.id)}">Accepter</button><button class="btn btn-ghost btn-sm" data-act="refuser" data-id="${esc(m.id)}" data-nom="${esc(m.nom)}">Refuser</button>`
      : `<button class="btn btn-text btn-sm danger" data-act="retirer" data-id="${esc(m.id)}" data-nom="${esc(m.nom)}">Retirer</button>`}</div>`;
  setView(`${tete}<div class="page-head"><div><p class="muted">Mon école${e.ordre === "prescolaire" ? " · préscolaire" : ""}</p><h1>${esc(e.nom)}</h1>
      <p class="muted small">${esc([e.iepp && "IEPP " + e.iepp, e.drena && "DRENA " + e.drena, e.secteur && "Secteur " + e.secteur].filter(Boolean).join(" · "))}</p></div></div>
    ${v.verifiee ? `<div class="alert alert-success"><b>École vérifiée</b> ${v.parAdmin ? "Vérifiée par l’équipe Fichéo." : `${v.enseignants} enseignants l’ont rejointe.`}</div>
      <a class="card class-card espace" href="#/ecole/tableau" id="ouvrirTableau"><span class="badge mango">${ic("users")}</span><span class="grow"><h2>Tableau de bord</h2>
        <span class="muted">Effectifs, moyennes, admis et ASER de vos classes</span></span>${ic("chev", "ic chev")}</a>
      <a class="card class-card espace" href="#/ecole/formule" id="ouvrirFormule"><span class="badge">${ic("print")}</span><span class="grow"><h2>Formule école</h2>
        <span class="muted">${e.espaceJusqua && e.espaceJusqua > Date.now() ? `Espace directeur actif jusqu’au <b class="num">${jourFr(e.espaceJusqua - 1)}</b>` : "L’année de vos enseignants en un seul paiement, et l’impression des fiches de l’école"}</span></span>${ic("chev", "ic chev")}</a>`
      : `<div class="alert alert-info"><b>École en attente de vérification</b> Le tableau de bord de l’école s’ouvrira quand ${v.seuil} enseignants l’auront rejointe (<span class="num">${Math.min(v.enseignants, v.seuil)}</span> sur <span class="num">${v.seuil}</span>).${v.parAdmin === "non" ? " L’équipe Fichéo a suspendu la vérification : écrivez-nous sur WhatsApp." : ""}</div>`}
    <div class="card"><b class="card-t">Code de l’école</b>
      <p class="muted small" style="margin:6px 0 10px">Envoyez le lien sur WhatsApp : chaque enseignant l’ouvre sur son propre téléphone, avec son propre compte, et demande à rejoindre l’école. Il peut aussi taper le code dans Mon compte, Mon école. Vous acceptez ensuite sa demande ici.</p>
      <div class="code-ecole num" id="codeEcole">${esc(e.code)}</div>
      <a class="btn btn-block wa" href="https://wa.me/?text=${encodeURIComponent(message)}" target="_blank" rel="noopener" style="margin-top:10px">${ic("wa")} Envoyer le lien sur WhatsApp</a>
      <button class="btn btn-text btn-sm" id="nouveauCode" style="padding:0;margin-top:10px">Changer le code</button></div>
    ${e.demandes.length ? `<div class="card"><b class="card-t">Demandes en attente (<span class="num">${e.demandes.length}</span>)</b>
      <p class="muted small" style="margin:6px 0 6px">N’acceptez que les enseignants de votre école.</p>${e.demandes.map((m) => ligne(m, "demande")).join("")}</div>` : ""}
    <div class="card"><b class="card-t">Enseignants (<span class="num">${e.enseignants.length}</span>)</b>
      ${e.enseignants.length ? e.enseignants.map((m) => ligne(m, "membre")).join("") : `<p class="muted small" style="margin-top:6px">Aucun enseignant pour l’instant. Envoyez-leur le code de l’école.</p>`}</div>
    ${cartePersonnel(e)}
    ${carteSecteurDirecteur(e)}
    ${formEcole(e, false)}
    <div class="card"><b class="card-t">Fermer l’école</b>
      <p class="muted small" style="margin:6px 0 10px">Tous les enseignants sont retirés et le code ne marche plus. Leurs classes ne sont pas touchées.</p>
      <button class="btn btn-text btn-sm danger" id="fermer" style="padding:0">Fermer l’école</button>
      <div id="zoneFermer" hidden>${e.espaceJusqua && e.espaceJusqua > Date.now() ? `<div class="alert alert-warning" style="margin-top:10px">Votre espace directeur (payé jusqu’au ${jourFr(e.espaceJusqua - 1)}) sera perdu. Les enseignants couverts gardent leur année.</div>` : ""}<label class="field" style="margin-top:10px"><span>Pour confirmer, tapez FERMER</span><input class="input" id="confFermer" autocomplete="off" autocapitalize="characters"></label>
        <button class="btn btn-danger btn-block" id="confirmerFermer" disabled>Fermer définitivement</button></div></div>`);
  brancherFormEcole(false);
  brancherSecteurDirecteur(e);
  brancherPersonnel(e);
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

// ---------- Liste du personnel (28/12/2026) ----------
// Le directeur tape ses enseignants (nom, classe, WhatsApp) et les invite un par un sur WhatsApp. L'enseignant inscrit avec ce numéro
// rejoint l'école d'un geste, sans attendre l'accord du directeur. Le statut (membre, inscrit, pas encore inscrit) vient du serveur.
const STATUT_PERSONNEL = { membre: ["A rejoint l’école ✓", "abonne"], inscrit: ["Inscrit sur Fichéo, pas encore dans l’école", "essai"], invite: ["Pas encore sur Fichéo", ""] };
function messageInvitation(e, x) {
  return `Bonjour ${x.nom} 👋 Notre école ${e.nom} utilise maintenant Fichéo, l'application des enseignants du ${e.ordre === "prescolaire" ? "préscolaire" : "primaire"}. Je vous ai mis dans la liste du personnel de l'école.

Pour nous rejoindre :
1. Touchez ce lien : ${lienInvitation("ecole", e.code)}
2. Connectez-vous avec votre compte Google et inscrivez-vous avec ce numéro WhatsApp.
3. Touchez le bouton pour rejoindre l'école : comme vous êtes dans ma liste, vous êtes accepté tout de suite.

Code de l'école : ${e.code}`;
}
function cartePersonnel(e) {
  const l = e.personnel || [];
  const ligne = (x) => `<div class="lst membre" style="align-items:flex-start"><div class="grow"><b>${esc(x.nom)}</b>${x.classe ? `<span class="muted small"> · ${esc(x.classe)}</span>` : ""}
      <div class="small num muted">${x.whatsapp ? esc(x.whatsapp) : "Pas de numéro WhatsApp"}</div>
      <span class="pill etat ${STATUT_PERSONNEL[x.statut][1]}" style="margin:4px 0 0;display:inline-block">${STATUT_PERSONNEL[x.statut][0]}</span>
      <div style="display:flex;gap:16px;margin-top:2px"><button class="btn btn-text btn-sm" style="padding:6px 0" data-pe-modif="${esc(x.id)}">Modifier</button>
        <button class="btn btn-text btn-sm danger" style="padding:6px 0" data-pe-suppr="${esc(x.id)}" data-nom="${esc(x.nom)}">Retirer</button></div></div>
    ${x.statut !== "membre" && x.whatsapp ? `<a class="btn btn-sm wa" target="_blank" rel="noopener" href="https://wa.me/${esc(x.whatsapp.replace(/\D/g, ""))}?text=${encodeURIComponent(messageInvitation(e, x))}">${ic("wa")} Inviter</a>` : ""}</div>`;
  return `<div class="card" id="cartePersonnel"><b class="card-t">Personnel de l’école (<span class="num">${l.length}</span>)</b>
    <p class="muted small" style="margin:6px 0 8px">Tapez vous-même la liste de vos enseignants, puis invitez-les sur WhatsApp. Celui qui s’inscrit avec ce numéro rejoint l’école d’un geste : vous n’avez rien à accepter. Ses chiffres n’arrivent dans le tableau de bord que lorsqu’il utilise Fichéo pour sa classe.</p>
    ${l.map(ligne).join("")}
    <form id="formPersonnel" novalidate style="margin-top:10px"><input type="hidden" name="id" value="">
      <label class="field" id="pe-nom"><span>Nom et prénoms</span><input class="input" name="nom" maxlength="80" placeholder="Ex. KOUADIO Marie"><small class="err" hidden></small></label>
      <label class="field" id="pe-classe"><span>Classe tenue</span><input class="input" name="classe" maxlength="40" placeholder="Ex. CE1 A ou Grande section"><small class="err" hidden></small></label>
      <label class="field" id="pe-whatsapp"><span>Numéro WhatsApp</span><input class="input num" name="whatsapp" inputmode="tel" maxlength="20" placeholder="Ex. 07 01 02 03 04"><small class="err" hidden></small></label>
      <div class="row-actions"><button class="btn btn-primary" type="submit" id="pe-ok">Ajouter à la liste</button><button class="btn btn-text" type="button" id="pe-annuler" hidden>Annuler</button></div></form>
    ${l.length ? `<a class="btn btn-ghost btn-block" style="margin-top:12px" href="#/ecole/personnel/fiche">${ic("print")} Imprimer la liste du personnel</a>` : ""}</div>`;
}
function brancherPersonnel(e) {
  const f = $("#formPersonnel"); if (!f) return;
  const montrer = (erreurs = {}) => ["nom", "classe", "whatsapp"].forEach((k) => {
    const box = $("#pe-" + k), x = $(".err", box);
    box.classList.toggle("field-err", !!erreurs[k]); x.hidden = !erreurs[k]; x.textContent = erreurs[k] || "";
  });
  f.onsubmit = async (ev) => {
    ev.preventDefault(); montrer();
    const id = f.id.value, b = $("#pe-ok"); b.disabled = true;
    try {
      const r = await api(id ? `/api/ecole/personnel/${encodeURIComponent(id)}` : "/api/ecole/personnel", { method: id ? "PUT" : "POST",
        body: JSON.stringify({ nom: f.nom.value, classe: f.classe.value, whatsapp: f.whatsapp.value }) });
      toast(id ? "Ligne modifiée." : "Ajouté à la liste du personnel.");
      dessinerEcole(r); $("#formPersonnel [name=nom]")?.focus();
    } catch (err) { montrer(err.erreurs || {}); toast(err.message || "Vérifiez votre connexion puis réessayez."); b.disabled = false; }
  };
  $("#pe-annuler").onclick = () => { f.reset(); f.id.value = ""; $("#pe-ok").textContent = "Ajouter à la liste"; $("#pe-annuler").hidden = true; montrer(); };
  view.querySelectorAll("[data-pe-modif]").forEach((b) => b.onclick = () => {
    const x = e.personnel.find((p) => p.id === b.dataset.peModif); if (!x) return;
    f.id.value = x.id; f.nom.value = x.nom; f.classe.value = x.classe; f.whatsapp.value = x.whatsapp;
    $("#pe-ok").textContent = "Enregistrer"; $("#pe-annuler").hidden = false; f.scrollIntoView({ block: "center" }); f.nom.focus();
  });
  view.querySelectorAll("[data-pe-suppr]").forEach((b) => b.onclick = async () => {
    if (!confirm(`Retirer ${b.dataset.nom} de la liste du personnel ? S’il a rejoint l’école, il en reste membre.`)) return;
    b.disabled = true;
    try { dessinerEcole(await api(`/api/ecole/personnel/${encodeURIComponent(b.dataset.peSuppr)}`, { method: "DELETE" })); toast("Retiré de la liste."); }
    catch (err) { toast(err.message || "Vérifiez votre connexion puis réessayez."); b.disabled = false; }
  });
}
async function renderFichePersonnel() {
  const retour = `<a href="#/ecole" class="btn btn-text back">${ic("back")} Mon école</a>`;
  setView(`${retour}<div class="spinner" aria-label="Chargement"></div>`);
  let r; try { r = await api("/api/ecole"); }
  catch (e) { if (location.hash === "#/ecole/personnel/fiche") setView(`${retour}<div class="alert alert-error">${esc(e.message || "Vérifiez votre connexion puis réessayez.")}</div>`); return; }
  if (location.hash !== "#/ecole/personnel/fiche" || !r.ecole) return;
  const e = r.ecole, l = e.personnel || [], c = "border:1px solid #000;padding:6px 8px;text-align:left";
  document.body.classList.add("print-mode");
  setView(`<div class="no-print">${retour}<div class="page-head"><div><h1>Fiche à imprimer</h1><p class="muted">Liste du personnel de l’école, A4.</p></div></div>
      <div class="row-actions" style="margin-bottom:16px"><button class="btn btn-accent" id="print">${ic("print")} Imprimer ou enregistrer en PDF</button></div></div>
    <div class="fiche-wrap"><div class="fiche" id="fiche" style="font:13px Arial,sans-serif;color:#000;background:#fff;padding:24px">
      <div style="display:flex;justify-content:space-between;gap:12px"><div><u>DRENA</u> : ${esc(e.drena || "")}<br><u>IEPP</u> : ${esc(e.iepp || "")}<br><u>ÉCOLE</u> : ${esc(e.nom)}</div>
        <div><u>ANNÉE SCOLAIRE</u> : ${esc(anneeScolaire())}<br><u>SECTEUR</u> : ${esc(e.secteur || "")}</div></div>
      <h2 style="text-align:center;border:1px solid #000;padding:8px;margin:18px auto;width:max-content;font-size:16px">LISTE DU PERSONNEL ENSEIGNANT</h2>
      <table style="width:100%;border-collapse:collapse"><thead><tr><th style="${c}">N°</th><th style="${c}">Nom et prénoms</th><th style="${c}">Classe tenue</th><th style="${c}">Contact</th></tr></thead>
        <tbody>${l.map((x, i) => `<tr><td style="${c}">${i + 1}</td><td style="${c}">${esc(x.nom)}</td><td style="${c}">${esc(x.classe)}</td><td style="${c}">${esc(x.whatsapp)}</td></tr>`).join("")}</tbody></table>
      <p style="text-align:right;margin-top:40px"><u>Le Directeur</u></p></div></div>`);
  porteImpression("ecole", `${e.id}:ecole:personnel`);
}

// ---------- Version 3, étape 2 : tableau de bord du directeur ----------
// Les chiffres viennent du serveur (classes partagées par les enseignants de l'école) ; le dernier tableau reçu
// est gardé sur le téléphone pour être relu (et imprimé) sans connexion.
// Contexte : le tableau du directeur (#/ecole), ou celui d'une école du secteur pour le conseiller (#/secteur/ecole/rs_…)
const CTX_DIRECTEUR = { base: "#/ecole", api: "/api/ecole/tableau", retour: "Mon école", retourHref: "#/ecole", cle: "" };
let ctxT = CTX_DIRECTEUR;
function choisirCtx(c) { if (c.base !== ctxT.base) choixTableau = { annee: null, vue: null, periode: null }; ctxT = c; }
const cleTableau = () => `ficheo:tableau:${state.user?.id}${ctxT.cle}`;
let choixTableau = { annee: null, vue: null, periode: null };
const tauxFr = (a, b) => (b ? String(Math.round((a / b) * 1000) / 10).replace(".", ",") + "\u00a0%" : "—");
const moyFr = (x, sur) => (x == null ? "—" : `${nombreFr(x)}<span class="muted small">/${sur}</span>`);
const pluriel = (n, mot, motP = mot + "s") => `<span class="num">${n}</span> ${n > 1 ? motP : mot}`;

async function chargerTableau(annee) {
  let cache = null; try { cache = JSON.parse(localStorage.getItem(cleTableau())); } catch {}
  if (!navigator.onLine) {
    if (cache && (!annee || cache.t.annee === annee)) return { ...cache.t, horsLigne: cache.le };
    throw Object.assign(new Error("Connectez-vous à internet pour voir le tableau de bord de l’école."), { status: 0 });
  }
  const t = await api(ctxT.api + (annee ? "?annee=" + encodeURIComponent(annee) : ""));
  try { localStorage.setItem(cleTableau(), JSON.stringify({ le: Date.now(), t })); } catch {}
  return t;
}
// Les vues possibles : chaque évaluation saisie, le bilan annuel, l'ASER
function vuesTableau(t) {
  const v = t.ecole.evaluations.map((e) => ({ k: String(e.k), nom: `Évaluation ${e.k}` }));
  if (t.niveaux.some((n) => n.bilan)) v.push({ k: "bilan", nom: "Bilan annuel" });
  if (t.niveaux.some((n) => Object.keys(n.aser).length)) v.push({ k: "aser", nom: "ASER" });
  const f = t.ecole.fin;
  if (f && f.T.nonDecides < f.T.effectif) v.push({ k: "fin", nom: "Fin d’année" });
  for (const p of ["1", "2", "3"]) if (t.ecole.presco && t.ecole.presco[p]) v.push({ k: "ps" + p, nom: `Préscolaire · ${p}${p === "1" ? "er" : "e"} trimestre` });
  return v;
}
async function renderTableau() {
  const tete = `<a href="${ctxT.retourHref}" class="btn btn-text back">${ic("back")} ${ctxT.retour}</a>`;
  setView(`${tete}<div class="spinner" aria-label="Chargement"></div>`);
  let t;
  try { t = await chargerTableau(choixTableau.annee); }
  catch (e) {
    if (location.hash !== `${ctxT.base}/tableau`) return;
    setView(`${tete}<div class="page-head"><div><h1>Tableau de bord</h1></div></div>
      <div class="alert ${e.status === 403 ? "alert-info" : "alert-error"}">${esc(e.message || "Impossible d’afficher le tableau de bord. Réessayez.")}</div>`);
    return;
  }
  if (location.hash !== `${ctxT.base}/tableau`) return;
  dessinerTableau(t);
}
function dessinerTableau(t) {
  const vues = vuesTableau(t);
  if (!vues.some((v) => v.k === choixTableau.vue)) choixTableau.vue = (vues.filter((v) => /^\d$/.test(v.k)).pop() || vues[0] || {}).k || null;
  const vue = choixTableau.vue, e = t.ecole, sansClasse = t.enseignants.filter((x) => !x.classes);
  const tuile = (titre, valeur, sous) => `<div class="tb-tuile"><span class="muted small">${titre}</span><b class="num">${valeur}</b>${sous ? `<span class="muted small">${sous}</span>` : ""}</div>`;
  const chips = vues.map((v) => `<button type="button" class="tb-chip ${v.k === vue ? "on" : ""}" data-vue="${v.k}" aria-pressed="${v.k === vue}">${v.nom}</button>`).join("");
  setView(`<a href="${ctxT.retourHref}" class="btn btn-text back">${ic("back")} ${ctxT.retour}</a>
    <div class="page-head"><div><p class="muted">${esc(t.etablissement.nom || "")}</p><h1>Tableau de bord</h1></div>
      ${t.annees.length > 1 ? `<select class="input tb-annee" id="tbAnnee" aria-label="Année scolaire">${t.annees.map((a) => `<option ${a === t.annee ? "selected" : ""}>${a}</option>`).join("")}</select>` : ""}</div>
    ${t.horsLigne ? `<div class="alert alert-info">Hors connexion : chiffres du ${jourFr(t.horsLigne)}.</div>` : ""}
    <p class="muted small" style="margin:-6px 4px 14px">Année ${esc(t.annee)}. ${ctxT.cle ? "Chiffres des classes partagées par les enseignants de l’école." : "Chiffres des classes partagées par vos enseignants (et des vôtres)."} Aucun nom d’élève.</p>
    ${!t.classes.length ? `<div class="card empty"><h2>Aucune classe pour ${esc(t.annee)}</h2><p style="margin-top:6px">Les chiffres apparaissent quand ${ctxT.cle ? "les" : "vos"} enseignants ont créé leur classe dans Fichéo (avec l’année scolaire ${esc(t.annee)}) et l’ont partagée avec l’école.</p></div>` : `
    <div class="tb-tuiles">${tuile("Classes", t.classes.length)}${tuile("Élèves", e.effectif.T, `${e.effectif.G} garçons · ${e.effectif.F} filles`)}
      ${tuile("Enseignants", t.enseignants.length, sansClasse.length ? `${sansClasse.length} sans classe partagée` : "toutes classes partagées")}</div>
    ${vues.length ? `<div class="tb-chips" role="group" aria-label="Résultats à afficher">${chips}</div><div id="tbVue"></div>`
      : `<div class="card"><p class="small">Aucune note ni aucun test ASER saisi pour l’instant dans ces classes.</p></div>`}
    ${blocEffectifs(t)}`}
    ${sansClasse.length ? `<div class="card"><b class="card-t">Sans classe partagée pour ${esc(t.annee)}</b><p class="muted small" style="margin:6px 0 4px">Ces enseignants n’ont pas encore de classe dans Fichéo pour cette année, ou ne l’ont pas partagée (Mon compte, Mon école).</p>
      <p class="small">${sansClasse.map((x) => esc(x.nom)).join(" · ")}</p></div>` : ""}`);
  const sel = $("#tbAnnee");
  if (sel) sel.onchange = () => { choixTableau.annee = sel.value; choixTableau.vue = null; renderTableau(); };
  view.querySelectorAll("[data-vue]").forEach((b) => b.onclick = () => { choixTableau.vue = b.dataset.vue; dessinerTableau(t); });
  const box = $("#tbVue");
  if (box) box.innerHTML = /^ps[1-3]$/.test(vue || "") ? vuePresco(t, vue.slice(2)) : vue === "aser" ? vueAser(t) : vue === "fin" ? vueFin(t) : vue === "bilan" ? vueResultats(t, "bilan") : vueResultats(t, Number(vue));
  view.querySelectorAll("[data-periode]").forEach((b) => b.onclick = () => { choixTableau.periode = b.dataset.periode; dessinerTableau(t); });
}
// Préscolaire : par compétence du programme officiel (depuis le 30/12/2026), groupées par discipline ; part des enfants Acquis / En cours / Non acquis,
// pour l'école puis pour chaque classe. Aucun nom d'enfant. Mêmes clés que PR_COMP (presco.js) et PS_DOMAINES (src/synthese.js).
const PS_NOMS = [["AEC", { aec1: "Arts plastiques", aec2: "Musique", aec3: "Expression par le corps" }],
  ["AEM", { aem1: "Repérage dans l’environnement", aem2: "Le temps", aem3: "Les plantes", aem4: "Les animaux", aem5: "Le corps humain et les aliments", aem6: "Les états de la matière", aem7: "Les objets techniques simples" }],
  ["EDHC", { edhc1: "Symboles de la République", edhc2: "Droits de l’enfant", edhc3: "Vie communautaire et biens publics", edhc4: "Santé et cadre de vie", edhc5: "Activités productives" }],
  ["EPS", { eps1: "Coordination motrice", eps2: "Intégration dans un groupe" }],
  ["Français", { fr1: "Communication orale", fr2: "Graphisme", fr3: "Lecture", fr4: "Comptines et poèmes" }],
  ["Mathématiques", { math1: "Propriétés des objets", math2: "Nombres, dénombrement et grandeurs", math3: "Formes géométriques et repérage" }]];
function vuePresco(t, p) {
  const ligne = (nom, c) => { const n = c.A + c.EC + c.NA; if (!n) return "";
    const w = (x) => Math.round((x / n) * 100);
    return `<div class="tb-classe" style="display:block"><div class="small"><b>${esc(nom)}</b> <span class="muted">· ${n} enfant${n > 1 ? "s" : ""} évalué${n > 1 ? "s" : ""}</span></div>
      <div style="display:flex;height:12px;border-radius:6px;overflow:hidden;margin:6px 0 4px;background:var(--color-border)" aria-hidden="true"><i style="width:${w(c.A)}%;background:#1F9D55"></i><i style="width:${w(c.EC)}%;background:#F4A621"></i><i style="width:${w(c.NA)}%;background:#B3261E"></i></div>
      <div class="muted small">Acquis ${c.A} (${w(c.A)} %) · En cours ${c.EC} · Non acquis ${c.NA}</div></div>`; };
  const doms = (x) => PS_NOMS.map(([disc, cs]) => { const l = Object.entries(cs).map(([k, nom]) => ligne(nom, x[k] || { A: 0, EC: 0, NA: 0 })).join("");
    return l ? `<div class="small" style="margin:10px 0 2px;font-weight:700">${esc(disc)}</div>${l}` : ""; }).join("");
  let html = `<div class="card tb-ecole"><b class="card-t">Toute l’école · ${p}${p === "1" ? "er" : "e"} trimestre</b>${doms(t.ecole.presco[p])}</div>`;
  for (const c of t.classes.filter((c) => c.presco && c.presco[p]))
    html += `<div class="card tb-niveau"><div class="tb-niv-tete"><h2>${esc(c.classe)}</h2><span class="muted small">${esc(c.enseignant)}</span></div>${doms(c.presco[p])}</div>`;
  return html + `<p class="muted small" style="margin:8px 4px 18px">Chiffres des évaluations saisies par les enseignants (acquis, en cours, non acquis). Aucun nom d’enfant n’est montré.</p>`;
}
// Effectifs par niveau et par classe (toujours affichés)
function blocEffectifs(t) {
  return `<div class="card"><b class="card-t">Effectifs</b>
    <div class="defile"><table class="tb"><thead><tr><th>Classe</th><th>G</th><th>F</th><th>Total</th></tr></thead><tbody>
    ${t.niveaux.map((n) => t.classes.filter((c) => (c.niveau || "Autre") === n.niveau).map((c) => `<tr><td>${esc(c.classe)}<span class="muted small"> · ${esc(c.enseignant)}</span></td><td class="num">${c.effectif.G}</td><td class="num">${c.effectif.F}</td><td class="num">${c.effectif.T}</td></tr>`).join("")
      + (n.classes > 1 ? `<tr class="st"><td>Total ${esc(n.niveau)}</td><td class="num">${n.effectif.G}</td><td class="num">${n.effectif.F}</td><td class="num">${n.effectif.T}</td></tr>` : "")).join("")}
    <tr class="tot"><td>École</td><td class="num">${t.ecole.effectif.G}</td><td class="num">${t.ecole.effectif.F}</td><td class="num">${t.ecole.effectif.T}</td></tr></tbody></table></div>
    <a class="btn btn-accent btn-block" style="margin-top:12px" href="${ctxT.base}/fiche/effectifs">${ic("print")} Fiche « Effectifs prévisionnels de fin de trimestre »</a></div>`;
}
// Résultats d'une évaluation (1 à 4) ou du bilan annuel : école, puis chaque niveau et ses classes
function vueResultats(t, k) {
  const bilan = k === "bilan";
  const deClasse = (c) => (bilan ? c.bilan : c.evaluations.find((e) => e.k === k));
  const deNiveau = (n) => (bilan ? n.bilan : n.evaluations.find((e) => e.k === k));
  const barre = (a, b) => `<span class="tb-barre" aria-hidden="true"><i style="width:${b ? Math.round((a / b) * 100) : 0}%"></i></span>`;
  const ligneSexe = (x) => `<span class="muted small">Garçons ${x.G.admis}/${x.G.presents} (${tauxFr(x.G.admis, x.G.presents)}) · Filles ${x.F.admis}/${x.F.presents} (${tauxFr(x.F.admis, x.F.presents)})</span>`;
  const tot = bilan ? null : t.ecole.evaluations.find((e) => e.k === k);
  let html = tot ? `<div class="card tb-ecole"><b class="card-t">Toute l’école</b>
      <p class="tb-grand"><b class="num">${tauxFr(tot.T.admis, tot.T.presents)}</b> d’admis</p>
      <p class="small">${pluriel(tot.T.admis, "admis", "admis")} sur ${pluriel(tot.T.presents, "élève composé", "élèves composés")} · ${pluriel(tot.T.absents, "absent")} · ${tot.classesNotees} classe${tot.classesNotees > 1 ? "s" : ""} sur ${t.classes.length}</p>
      ${ligneSexe(tot)}${k >= 3 && t.classes.some((c) => c.niveau === "CM2") ? `<p class="muted small" style="margin-top:4px">Au CM2, l’évaluation ${k} est l’examen blanc ${k - 2}.</p>` : ""}</div>` : "";
  for (const n of t.niveaux) {
    const r = deNiveau(n), cl = t.classes.filter((c) => (c.niveau || "Autre") === n.niveau);
    if (nivPresco(n.niveau)) continue; // préscolaire : pas de notes
    if (bilan && n.niveau === "CM2") continue; // pas de bilan annuel au CM2
    html += `<div class="card tb-niveau"><div class="tb-niv-tete"><h2>${esc(n.niveau)}</h2><span class="muted small">${pluriel(n.effectif.T, "élève")}</span></div>
      ${r ? `<p class="small"><b>Moyenne ${moyFr(r.T.moyenne, r.sur)}</b> · admis ${r.T.admis}/${r.T.presents} (<b>${tauxFr(r.T.admis, r.T.presents)}</b>)</p>${ligneSexe(r)}` : `<p class="muted small">${bilan ? "Bilan annuel pas encore calculé." : "Pas encore saisie."}</p>`}
      ${cl.map((c) => { const x = deClasse(c);
        return `<div class="tb-classe"><div class="grow"><b>${esc(c.classe)}</b> <span class="muted small">${esc(c.enseignant)}</span>
          ${x ? `<div class="small">Moy. ${moyFr(x.T.moyenne, x.sur)} · admis ${x.T.admis}/${x.T.presents}${x.T.classes < x.T.presents ? ` <span class="txt-accent small">· notes incomplètes</span>` : ""}</div>` : `<div class="muted small">${bilan ? "Pas encore de bilan" : "Pas encore saisie"}</div>`}</div>
          ${x ? `<div class="tb-taux"><b class="num">${tauxFr(x.T.admis, x.T.presents)}</b>${barre(x.T.admis, x.T.presents)}</div>` : ""}</div>`; }).join("")}</div>`;
  }
  return html + `<a class="btn btn-accent btn-block" href="${ctxT.base}/fiche/${k}">${ic("print")} Fiche « Résultats de l’école »</a>
    <p class="muted small" style="margin:8px 4px 18px">Taux = admis ÷ élèves composés. Une moyenne n’est calculée que pour les élèves qui ont toutes leurs notes.</p>`;
}
// ASER : par niveau et par période, nombre d'élèves à chaque niveau de lecture et de calcul
function vueAser(t) {
  const periodes = ASER.periodes.filter((p) => t.niveaux.some((n) => n.aser[p.k]));
  if (!periodes.some((p) => p.k === choixTableau.periode)) choixTableau.periode = (periodes[periodes.length - 1] || ASER.periodes[0]).k;
  const p = choixTableau.periode;
  const table = (titre, noms, l, testes) => `<table class="tb tb-aser"><thead><tr><th>${titre}</th><th>G</th><th>F</th><th>Total</th><th>%</th></tr></thead><tbody>
    ${noms.map((nom, i) => `<tr><td>${nom}</td><td class="num">${l[i].g}</td><td class="num">${l[i].f}</td><td class="num">${l[i].t}</td><td class="num">${tauxFr(l[i].t, testes)}</td></tr>`).join("")}</tbody></table>`;
  return `<div class="tb-chips" role="group" aria-label="Période du test ASER">${periodes.map((x) => `<button type="button" class="tb-chip petit ${x.k === p ? "on" : ""}" data-periode="${x.k}">${x.label}</button>`).join("")}</div>
    ${t.niveaux.filter((n) => n.aser[p]).map((n) => { const a = n.aser[p];
      return `<div class="card tb-niveau"><div class="tb-niv-tete"><h2>${esc(n.niveau)}</h2><span class="muted small">${pluriel(a.testes, "élève testé", "élèves testés")} sur ${n.effectif.T}</span></div>
        <div class="defile">${table("Lecture", ASER.fr, a.fr, a.testes)}</div><div class="defile">${table("Calcul", ASER.ma, a.ma, a.testes)}</div></div>`; }).join("")}`;
}

// Fin d'année : admis, redoublants, abandons et exclus, par niveau et par classe (décisions des enseignants)
function vueFin(t) {
  const f = t.ecole.fin, T = f.T;
  const ligne = (nom, x, cls = "") => `<tr class="${cls}"><td>${nom}</td><td class="num">${x.T.effectif}</td><td class="num">${x.T.abandons}</td><td class="num">${x.T.admis}</td><td class="num">${x.T.redoublants}</td><td class="num">${x.T.exclus}</td><td class="num">${x.T.presents ? String(Math.round((x.T.admis / x.T.presents) * 1000) / 10).replace(".", ",") : "—"}</td></tr>`;
  const sans = t.classes.filter((c) => c.fin && c.fin.T.nonDecides);
  return `<div class="card tb-ecole"><b class="card-t">Toute l’école</b>
      <p class="tb-grand"><b class="num">${tauxFr(T.admis, T.presents)}</b> d’admis</p>
      <p class="small">${pluriel(T.admis, "admis", "admis")} · ${pluriel(T.redoublants, "redoublant")} · ${pluriel(T.abandons, "abandon")} · ${pluriel(T.exclus, "exclu")}</p>
      <span class="muted small">Garçons ${f.G.admis}/${f.G.presents} (${tauxFr(f.G.admis, f.G.presents)}) · Filles ${f.F.admis}/${f.F.presents} (${tauxFr(f.F.admis, f.F.presents)})</span></div>
    ${sans.length ? `<div class="alert alert-warning"><b>${pluriel(T.nonDecides, "élève", "élèves")} sans décision</b> dans ${sans.map((c) => `${esc(c.classe)} (${esc(c.enseignant)})`).join(", ")}. L’enseignant complète dans Notes et moyennes, Fin d’année.</div>` : ""}
    <div class="card"><b class="card-t">Par niveau et par classe</b>
      <div class="defile"><table class="tb tb-fin"><thead><tr><th>Classe</th><th title="Effectif">Eff.</th><th title="Abandons">Ab.</th><th>Admis</th><th title="Redoublants">Red.</th><th title="Exclus">Ex.</th><th>%</th></tr></thead><tbody>
      ${t.niveaux.filter((n) => n.fin).map((n) => t.classes.filter((c) => (c.niveau || "Autre") === n.niveau && c.fin).map((c) => ligne(esc(c.classe), c.fin)).join("")
        + (n.fin.classes > 1 ? ligne(`Total ${esc(n.niveau)}`, n.fin, "st") : "")).join("")}
      ${ligne("École", f, "tot")}</tbody></table></div></div>
    <a class="btn btn-accent btn-block" href="${ctxT.base}/fiche/fin">${ic("print")} Fiche « Bilan de fin d’année »</a>
    <p class="muted small" style="margin:8px 4px 18px">Eff. effectif · Ab. abandons · Red. redoublants · Ex. exclus · % d’admis. Présents = effectif − abandons. % admis = admis ÷ présents. Du CP1 au CM1, sans choix de l’enseignant, la moyenne annuelle décide (admis ou redouble).</p>`;
}

// ---------- Fiche « Bilan de fin d'année » (modèle de l'IEPP Divo 3, A4 paysage) ----------
const sansIepp = (t) => String(t || "").replace(/^\s*I\.?E\.?P\.?P\.?\s*/i, "").trim();
function ficheFinAnnee(t) {
  const e = t.etablissement, iepp = sansIepp(e.iepp).toUpperCase(), ville = iepp.replace(/\s*\d+\s*$/, "");
  const groupes = ["effectif", "abandons", "presents", "admis", "redoublants", "exclus"];
  const base = { effectif: null, abandons: "effectif", presents: "effectif", admis: "presents", redoublants: "presents", exclus: "presents" };
  const cellules = (x) => groupes.map((k) => `<td>${x ? x.G[k] : ""}</td><td>${x ? x.F[k] : ""}</td><td class="t">${x ? x.T[k] : ""}</td>${base[k] ? `<td class="pc">${x && x.T[base[k]] ? pct(x.T[k], x.T[base[k]]) : ""}</td>` : ""}`).join("");
  const parNiv = Object.fromEntries(t.niveaux.map((n) => [n.niveau, n.fin]));
  const corps = NIVEAUX.map((n) => `<tr><th>${n}</th>${cellules(parNiv[n])}</tr>`).join("") + `<tr class="tot"><th>TOTAL</th>${cellules(t.ecole.fin)}</tr>`;
  const tetes = [["EFFECTIFS", 3], ["ABANDONS", 4], ["PRESENTS", 4], ["ADMIS", 4], ["REDOUBLANTS", 4], ["EXCLUS", 4]];
  return `<div class="bf-head"><p class="bf-iepp">IEPP ${esc(iepp) || pts(24)}</p><p class="bf-ecole">ECOLE : ${esc(e.nom) || pts(40)}</p></div>
    <div class="bf-titre">BILAN DE FIN D’ANNEE</div>
    <p class="bf-annee">Année scolaire ${esc(t.annee)}</p>
    <table class="bf"><colgroup><col class="c-cours">${groupes.map((k) => `<col><col><col>${base[k] ? `<col class="c-pc">` : ""}`).join("")}</colgroup>
      <thead><tr><th rowspan="2">COURS</th>${tetes.map(([n, c]) => `<th colspan="${c}">${n}</th>`).join("")}</tr>
        <tr>${groupes.map((k) => `<th>G</th><th>F</th><th>T</th>${base[k] ? "<th>%</th>" : ""}`).join("")}</tr></thead>
      <tbody>${corps}</tbody></table>
    <p class="bf-fait">Fait à ${esc(ville) || pts(24)}, le ${pts(8)}/${pts(8)}/20${pts(6)}</p>
    <div class="bf-sign"><p class="bf-dir">LE DIRECTEUR</p><p>(Signature, Nom, Prénoms, Cachet du DR)</p></div>
    <p class="bf-nb"><b>NB</b> : Cette fiche est à déposer le lendemain des résultats du CEPE en deux exemplaires</p>`;
}

// ---------- Fiche « Résultats de l'école » (A4 vertical, sur le canevas des fiches de notes) ----------
async function renderFicheEcole(k) {
  const bilan = k === "bilan";
  const retour = `<a href="${ctxT.base}/tableau" class="btn btn-text back">${ic("back")} Tableau de bord</a>`;
  setView(`${retour}<div class="spinner" aria-label="Chargement"></div>`);
  let t;
  try { t = await chargerTableau(choixTableau.annee); }
  catch (e) { setView(`${retour}<div class="alert alert-error">${esc(e.message || "Impossible d’afficher la fiche. Réessayez.")}</div>`); return; }
  if (location.hash !== `${ctxT.base}/fiche/${k}`) return;
  if (k === "fin") return dessinerFicheFin(t, retour);
  if (k === "effectifs") return dessinerFicheEffectifs(t, retour);
  const num = bilan ? null : Number(k);
  const deClasse = (c) => (bilan ? c.bilan : c.evaluations.find((e) => e.k === num));
  const deNiveau = (n) => (bilan ? n.bilan : n.evaluations.find((e) => e.k === num));
  const cellules = (nom, maitre, eff, r, classe = "") => `<tr class="${classe}"><td class="nom">${nom}</td><td class="nom">${maitre}</td><td>${eff.G}</td><td>${eff.F}</td><td>${eff.T}</td>
    ${r ? `<td>${r.T.presents}${r.T.classes < r.T.presents ? "*" : ""}</td><td>${r.G.admis}</td><td>${r.F.admis}</td><td>${r.T.admis}</td><td>${r.T.presents ? pct(r.T.admis, r.T.presents) : ""}</td><td class="moy">${r.T.moyenne == null ? "" : nombreFr(r.T.moyenne) + "/" + r.sur}</td>`
      : `<td colspan="6" class="abs">${bilan ? "pas de bilan" : "non saisie"}</td>`}</tr>`;
  let corps = "";
  for (const n of t.niveaux) {
    if ((bilan && n.niveau === "CM2") || nivPresco(n.niveau)) continue;
    const cl = t.classes.filter((c) => (c.niveau || "Autre") === n.niveau);
    corps += cl.map((c) => cellules(esc(c.classe), esc(c.enseignant), c.effectif, deClasse(c))).join("");
    if (cl.length > 1) corps += cellules(`Total ${esc(n.niveau)}`, "", n.effectif, deNiveau(n), "st");
  }
  const tot = bilan ? null : t.ecole.evaluations.find((e) => e.k === num);
  const effTot = t.niveaux.filter((n) => !nivPresco(n.niveau) && !(bilan && n.niveau === "CM2")).reduce((s, n) => ({ G: s.G + n.effectif.G, F: s.F + n.effectif.F, T: s.T + n.effectif.T }), { G: 0, F: 0, T: 0 });
  const totBilan = bilan ? (() => { const l = t.niveaux.map((n) => n.bilan).filter(Boolean); if (!l.length) return null;
    const s = (sx, c) => l.reduce((a, b) => a + b[sx][c], 0); return { T: { presents: s("T", "presents"), classes: s("T", "classes"), admis: s("T", "admis") }, G: { admis: s("G", "admis") }, F: { admis: s("F", "admis") } }; })() : tot;
  corps += cellules("TOTAL ÉCOLE", "", effTot, totBilan && { ...totBilan, T: { ...totBilan.T, moyenne: null } }, "tot");
  const titre = bilan ? "BILAN ANNUEL DES RÉSULTATS DE L’ÉCOLE" : `RÉSULTATS DE L’ÉCOLE – ÉVALUATION N° ${num}`;
  const e = t.etablissement;
  document.body.classList.add("print-mode");
  setView(`<div class="no-print">${retour}
      <div class="page-head"><div><h1>Fiche à imprimer</h1><p class="muted">A4 vertical, remplie avec les chiffres ${ctxT.cle ? "des classes de l’école" : "de vos classes"}.</p></div></div>
      ${t.horsLigne ? `<div class="alert alert-info">Hors connexion : chiffres du ${jourFr(t.horsLigne)}.</div>` : ""}
      <div class="row-actions" style="margin-bottom:16px"><button class="btn btn-accent" id="print">${ic("print")} Imprimer ou enregistrer en PDF</button></div></div>
    <div class="fiche-wrap"><div class="fiche nf-fiche" id="fiche">
      <div class="dv-head"><div class="dv-gauche"><p><u class="dv-esp">DRENA</u> : ${esc(e.drena) || pts(30)}</p><p><u class="dv-esp">IEPP</u> : ${esc(e.iepp) || pts(30)}</p><p><u>EPP</u> : ${esc(sansEpp(e.nom)) || pts(36)}</p></div>
        <div class="dv-droite"><p><u>ANNEE SCOLAIRE</u> : ${esc(t.annee)}</p><p class="dv-cours"><u>SECTEUR</u> : ${esc(e.secteur) || pts(20)}</p></div></div>
      <div class="dv-titre">${titre}</div>
      <table class="dv ec-fiche"><colgroup><col class="c-cl"><col class="c-mt"><col class="c-n"><col class="c-n"><col class="c-n"><col class="c-cp"><col class="c-n"><col class="c-n"><col class="c-n"><col class="c-pc"><col class="c-my"></colgroup>
        <thead><tr><th rowspan="2">Cours</th><th rowspan="2">Maître</th><th colspan="3">Effectif</th><th rowspan="2">Composés</th><th colspan="3">Admis</th><th rowspan="2">% admis</th><th rowspan="2">Moyenne de la classe</th></tr>
          <tr><th>G</th><th>F</th><th>T</th><th>G</th><th>F</th><th>T</th></tr></thead>
        <tbody>${corps}</tbody></table>
      <p class="dv-note">Moyennes sur 10 (CP1 à CE2) et sur 20 (CM1 et CM2). % admis = admis ÷ composés. * notes pas toutes saisies.${!bilan && num >= 3 && t.classes.some((c) => c.niveau === "CM2") ? ` Au CM2 : examen blanc N° ${num - 2}.` : ""}${bilan ? " Pas de bilan annuel au CM2." : ""}</p>
      <div class="dv-bas"><p class="dv-fait">Fait à${pts(40)}, le${pts(30)}</p><div class="dv-sign ec-sign"><span>Le Directeur</span></div></div>
    </div></div>`);
  porteImpression("ecole", `${e.id}:ecole:${k}`);
  const fit = () => { const w = $(".fiche-wrap"), f = $("#fiche"); if (!w || !f) return; const s = Math.min(1, w.clientWidth / f.offsetWidth); f.style.transform = `scale(${s})`; w.style.height = f.offsetHeight * s + "px"; };
  fit(); window.onresize = fit;
}
function dessinerFicheFin(t, retour) {
  const f = t.ecole.fin;
  document.body.classList.add("print-mode");
  document.head.insertAdjacentHTML("beforeend", `<style id="page-paysage">@page { size: A4 landscape; }</style>`);
  setView(`<div class="no-print">${retour}
      <div class="page-head"><div><h1>Fiche à imprimer</h1><p class="muted">A4 paysage, sur le modèle de l’IEPP, remplie avec les décisions de fin d’année.</p></div></div>
      ${t.horsLigne ? `<div class="alert alert-info">Hors connexion : chiffres du ${jourFr(t.horsLigne)}.</div>` : ""}
      ${!f ? `<div class="alert alert-info">Aucune décision de fin d’année pour l’instant : la fiche est vide.</div>`
        : f.T.nonDecides ? `<div class="alert alert-warning"><b>${f.T.nonDecides} élève${f.T.nonDecides > 1 ? "s" : ""} sans décision</b> : ils comptent dans les présents, pas dans les admis, redoublants ou exclus. Voir le tableau de bord.</div>` : ""}
      <div class="row-actions" style="margin-bottom:16px"><button class="btn btn-accent" id="print">${ic("print")} Imprimer ou enregistrer en PDF</button></div></div>
    <div class="fiche-wrap"><div class="fiche nf-fiche nf-paysage bf-fiche" id="fiche">${ficheFinAnnee(t)}</div></div>`);
  porteImpression("ecole", `${t.etablissement.id}:ecole:fin`);
  const fit = () => { const w = $(".fiche-wrap"), fi = $("#fiche"); if (!w || !fi) return; const s = Math.min(1, w.clientWidth / fi.offsetWidth); fi.style.transform = `scale(${s})`; w.style.height = fi.offsetHeight * s + "px"; };
  fit(); window.onresize = fit;
}

// ---------- Fiche « Effectifs prévisionnels de fin de trimestre » (modèle du primaire public, A4 paysage) ----------
// Effectif actualisé = élèves des classes partagées, par niveau. Majoré de 10 % : arrondi à l'élève supérieur, niveau par niveau ;
// le total majoré est la somme des niveaux majorés (les colonnes s'additionnent sur la fiche).
const majore10 = (n) => Math.ceil((n * 11) / 10);
function effectifsPrevisionnels(t) {
  const parNiv = Object.fromEntries(t.niveaux.map((n) => [n.niveau, n.effectif.T]));
  const actu = NIVEAUX.map((n) => parNiv[n] || 0), maj = actu.map(majore10);
  return { actu, maj, totActu: actu.reduce((a, b) => a + b, 0), totMaj: maj.reduce((a, b) => a + b, 0), autres: parNiv.Autre || 0 };
}
function ficheEffectifs(t) {
  const e = t.etablissement, x = effectifsPrevisionnels(t);
  return `<div class="ep-head"><p>SECTEUR PEDAGOGIQUE : ${esc(String(e.secteur || "").toUpperCase()) || pts(40)}</p>
      <p>ECOLE : ${esc(String(e.nom || "").toUpperCase()) || pts(50)}</p>
      <p>IEPP : ${esc(String(sansIepp(e.iepp)).toUpperCase()) || pts(30)}${e.drena ? ` · DRENA : ${esc(String(e.drena).toUpperCase())}` : ""}</p></div>
    <p class="ep-titre">EFFECTIFS PREVISIONNELS DE FIN DE TRIMESTRE AU PRIMAIRE PUBLIC</p>
    <p class="ep-annee">Année scolaire : ${esc(t.annee)}</p>
    <table class="dv ep-t"><thead><tr><th class="ep-lib">CLASSES</th>${NIVEAUX.map((n) => `<th>${n}</th>`).join("")}<th>TOTAL</th></tr></thead>
      <tbody><tr><th class="ep-lib">EFFECTIF TOTAL ACTUALISE<span class="ep-note">(Voir codification de poste de décembre)</span></th>${x.actu.map((v) => `<td>${v}</td>`).join("")}<td class="ep-tot">${x.totActu}</td></tr>
        <tr><th class="ep-lib">EFFECTIF TOTAL ACTUALISE MAJORE DE 10 %</th>${x.maj.map((v) => `<td>${v}</td>`).join("")}<td class="ep-tot">${x.totMaj}</td></tr></tbody></table>
    <p class="ep-fait">Fait à ${pts(30)}, le ${pts(24)}</p>
    <p class="ep-dir">Le Directeur</p>`;
}
function dessinerFicheEffectifs(t, retour) {
  const x = effectifsPrevisionnels(t);
  document.body.classList.add("print-mode");
  document.head.insertAdjacentHTML("beforeend", `<style id="page-paysage">@page { size: A4 landscape; }</style>`);
  setView(`<div class="no-print">${retour}
      <div class="page-head"><div><h1>Fiche à imprimer</h1><p class="muted">A4 paysage, remplie avec les effectifs ${ctxT.cle ? "des classes de l’école" : "de vos classes"} partagées. Majoré de 10 % : arrondi à l’élève supérieur.</p></div></div>
      ${t.horsLigne ? `<div class="alert alert-info">Hors connexion : chiffres du ${jourFr(t.horsLigne)}.</div>` : ""}
      ${x.autres ? `<div class="alert alert-warning">${pluriel(x.autres, "élève")} dans des classes sans niveau ne ${x.autres > 1 ? "sont" : "est"} pas compté${x.autres > 1 ? "s" : ""}. L’enseignant choisit le niveau dans Ma classe.</div>` : ""}
      <div class="row-actions" style="margin-bottom:16px"><button class="btn btn-accent" id="print">${ic("print")} Imprimer ou enregistrer en PDF</button></div></div>
    <div class="fiche-wrap"><div class="fiche nf-fiche nf-paysage ep-fiche" id="fiche">${ficheEffectifs(t)}</div></div>`);
  porteImpression("ecole", `${t.etablissement.id}:ecole:effectifs`);
  const fit = () => { const w = $(".fiche-wrap"), fi = $("#fiche"); if (!w || !fi) return; const s = Math.min(1, w.clientWidth / fi.offsetWidth); fi.style.transform = `scale(${s})`; w.style.height = fi.offsetHeight * s + "px"; };
  fit(); window.onresize = fit;
}

// ---------- Version 3, étape 4 : formule école et espace directeur ----------
// Le directeur choisit les enseignants couverts (et lui-même s'il a une classe). Le prix et les droits sont décidés par le serveur.
const prixFr = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0") + "\u00a0F";
async function renderFormule() {
  const tete = `<a href="#/ecole" class="btn btn-text back">${ic("back")} Mon école</a>`;
  if (!navigator.onLine) { setView(`${tete}<div class="page-head"><div><h1>Formule école</h1></div></div><div class="alert alert-info">Connectez-vous à internet pour payer.</div>`); return; }
  setView(`${tete}<div class="spinner" aria-label="Chargement"></div>`);
  let f;
  try { f = await api("/api/ecole/formule"); }
  catch (e) { if (location.hash === "#/ecole/formule") setView(`${tete}<div class="page-head"><div><h1>Formule école</h1></div></div><div class="alert alert-error">${esc(e.message || "Impossible d’afficher la formule. Réessayez.")}</div>`); return; }
  if (location.hash !== "#/ecole/formule") return;
  const actif = f.espaceJusqua && f.espaceJusqua > Date.now();
  const choix = new Set(f.enseignants.filter((x) => !x.couvert).map((x) => x.id));
  let moi = false;
  const ligne = (x) => `<label class="check formule-ens"><input type="checkbox" data-ens="${esc(x.id)}" ${choix.has(x.id) ? "checked" : ""}>
    <span class="grow"><b>${esc(x.nom)}</b>${x.couvert ? `<span class="muted small">déjà couvert jusqu’au ${jourFr(f.finAnnee - 1)}</span>` : ""}</span></label>`;
  setView(`${tete}<div class="page-head"><div><h1>Formule école</h1><p class="muted">Un seul paiement pour l’année de vos enseignants. Votre espace directeur est inclus.</p></div></div>
    ${f.modeTest && f.ouvert ? `<div class="alert alert-warning"><b>Mode test</b> Visible seulement par les administrateurs : aucun vrai argent n’est débité.</div>` : ""}
    ${actif ? `<div class="alert alert-success"><b>Espace directeur actif</b> jusqu’au <span class="num">${jourFr(f.espaceJusqua - 1)}</span> : vous pouvez imprimer les fiches de l’école.</div>` : ""}
    ${!f.verifiee ? `<div class="alert alert-info">Votre école doit d’abord être vérifiée : 2 enseignants doivent l’avoir rejointe.</div>` : ""}
    ${f.prixClasse ? `<section class="card"><b class="card-t">Classes couvertes</b>
      ${f.prixClasseNormal ? `<p class="promo-offre small" id="promoEcole">Cadeau de Noël : ${prixFr(f.prixClasse)} par classe au lieu de ${prixFr(f.prixClasseNormal)}, jusqu’au 6 janvier.</p>` : ""}
      <p class="muted small" style="margin:4px 0 10px">Chaque enseignant coché reçoit l’année scolaire : impression et export illimités jusqu’au ${jourFr(f.finAnnee - 1)}. Un enseignant déjà abonné garde ses jours en plus.</p>
      ${f.enseignants.map(ligne).join("") || `<p class="small">Aucun enseignant dans votre école pour l’instant.</p>`}
      <label class="check formule-ens"><input type="checkbox" id="moi"><span class="grow"><b>Moi aussi</b><span class="muted small">${f.moi.couvert ? "vous êtes déjà couvert cette année" : "j’ai aussi une classe"}</span></span></label>
      <div class="formule-total"><span id="nbClasses"></span><b class="num" id="montant"></b></div>
      <p class="muted small" id="minimum"></p>
      <button class="btn btn-accent btn-block" id="payerEcole" ${f.verifiee ? "" : "disabled"}></button></section>` : ""}
    ${f.prixEspace ? `<section class="card"><b class="card-t">Espace directeur seul</b>
      <p class="small" style="margin:6px 0 10px">Imprimer les fiches de l’école (résultats, bilan de fin d’année) jusqu’au ${jourFr(f.finAnnee - 1)}, sans payer pour les enseignants : <b>${prixFr(f.prixEspace)}</b>.</p>
      <button class="btn btn-ghost btn-block" id="payerEspace" ${f.verifiee ? "" : "disabled"}>Payer l’espace directeur · ${prixFr(f.prixEspace)}</button></section>` : ""}
    <p class="muted small" style="margin:0 4px 18px">Paiement par Wave, Orange Money, MTN MoMo, Moov Money ou carte, sur la page sécurisée de SasPay. Une question ? <a href="${waLien("Bonjour Fichéo, une question sur la formule école.")}" target="_blank" rel="noopener">WhatsApp</a></p>`);
  const maj = () => {
    if (!$("#payerEcole")) return;
    const n = choix.size + (moi ? 1 : 0), ok = n >= f.minClasses;
    $("#nbClasses").innerHTML = `${n} classe${n > 1 ? "s" : ""} × ${f.prixClasseNormal ? `<s class="muted">${prixFr(f.prixClasseNormal)}</s> ` : ""}${prixFr(f.prixClasse)}`;
    $("#montant").textContent = prixFr(n * f.prixClasse).split(" ").join(" "); // espaces simples : la police des chiffres élargit les insécables
    $("#minimum").textContent = ok ? "" : `La formule école commence à ${f.minClasses} classes. Pour vous seul, choisissez l’espace directeur.`;
    $("#payerEcole").disabled = !f.verifiee || !ok;
    $("#payerEcole").textContent = `Payer ${prixFr(n * f.prixClasse)}`;
  };
  view.querySelectorAll("[data-ens]").forEach((c) => c.onchange = () => { c.checked ? choix.add(c.dataset.ens) : choix.delete(c.dataset.ens); maj(); });
  const cm = $("#moi"); if (cm) cm.onchange = () => { moi = cm.checked; maj(); };
  maj();
  const payer = async (b, corps) => {
    if (!f.ouvert) return toast("Le paiement en ligne arrive très bientôt. En attendant, écrivez-nous sur WhatsApp.");
    if (!navigator.onLine) return toast("Connectez-vous à internet pour payer.");
    const texte = b.textContent; b.disabled = true; b.textContent = "Ouverture du paiement…";
    try {
      const r = await api("/api/ecole/formule", { method: "POST", body: JSON.stringify(corps) });
      localStorage.setItem("ficheo:commande", r.commande.id);
      location.href = r.checkoutUrl;
    } catch (e) { toast(e.message || "Le paiement n’a pas pu démarrer. Réessayez."); b.disabled = false; b.textContent = texte; maj(); }
  };
  const pe = $("#payerEcole"); if (pe) pe.onclick = () => payer(pe, { offre: "ecole", enseignants: [...choix], moi });
  const ps = $("#payerEspace"); if (ps) ps.onclick = () => payer(ps, { offre: "directeur" });
}


// ---------- Version 3, étape 5 : le conseiller pédagogique ----------
// Le conseiller crée son secteur et partage son code ; les directeurs le tapent dans « Mon école » ; le conseiller accepte.
// Il voit les chiffres des écoles vérifiées de son secteur quand 2 écoles vérifiées l'ont rejoint (gratuit) ;
// l'impression demande l'espace conseiller, la formule de son IEPP ou l'essai (public/app/iepp.js).
const CE_QUE_VOIT_LE_CONSEILLER = "Le conseiller verra les mêmes chiffres que vous dans le tableau de bord (effectifs, moyennes de classe, admis, ASER, fin d’année). Jamais les noms ni les notes des élèves.";
const lieuFr = (x) => esc([x.iepp && "IEPP " + x.iepp, x.drena && "DRENA " + x.drena].filter(Boolean).join(" · "));

// Carte « Secteur pédagogique » dans Mon école (directeur)
function carteSecteurDirecteur(e) {
  const r = e.rattachement;
  if (r) return `<div class="card" id="carteSecteur"><b class="card-t">Secteur pédagogique</b>
    ${r.statut === "accepte"
      ? `<p class="small" style="margin:6px 0 4px">Votre école est dans le secteur <b>${esc(r.secteur.nom)}</b>${r.secteur.conseiller ? `, conseiller : ${esc(r.secteur.conseiller)}` : ""}.</p>`
      : `<div class="alert alert-info" style="margin:8px 0"><b>Demande envoyée au secteur ${esc(r.secteur.nom)}</b> En attente de l’accord du conseiller${r.secteur.conseiller ? ` (${esc(r.secteur.conseiller)})` : ""}.</div>`}
    <p class="muted small" style="margin-bottom:10px">${CE_QUE_VOIT_LE_CONSEILLER}</p>
    <button class="btn btn-text btn-sm danger" id="quitterSecteur" style="padding:0">${r.statut === "accepte" ? "Quitter le secteur" : "Annuler la demande"}</button></div>`;
  return `<div class="card" id="carteSecteur"><b class="card-t">Secteur pédagogique</b>
    <p class="muted small" style="margin:6px 0 10px">Votre conseiller pédagogique utilise Fichéo ? Demandez-lui le code de son secteur et tapez-le ici.</p>
    <form id="formSecteur" novalidate style="display:flex;gap:8px;align-items:flex-start">
      <label class="field" style="flex:1;margin:0"><span class="sr">Code du secteur</span><input class="input num" name="code" placeholder="SC-XXXXXX" maxlength="12" autocapitalize="characters" autocomplete="off" spellcheck="false" value="${lireInvitation()?.type === "secteur" ? esc(lireInvitation().code) : ""}"></label>
      <button class="btn btn-primary btn-sm" type="submit" style="margin-top:4px">Voir</button></form>
    <small class="err" id="secteurErr" hidden></small><div id="apercuSecteur"></div></div>`;
}
function brancherSecteurDirecteur(e) {
  const q = $("#quitterSecteur");
  if (q) q.onclick = async () => {
    const acc = e.rattachement.statut === "accepte";
    if (!confirm(acc ? `Quitter le secteur ${e.rattachement.secteur.nom} ? Le conseiller ne verra plus les chiffres de l’école.` : "Annuler la demande ?")) return;
    q.disabled = true;
    try { dessinerEcole(await api("/api/ecole/secteur/quitter", { method: "POST" })); toast(acc ? "L’école a quitté le secteur." : "Demande annulée."); }
    catch (err) { toast(err.message || "Vérifiez votre connexion puis réessayez."); q.disabled = false; }
  };
  const f = $("#formSecteur");
  if (!f) return;
  const err = $("#secteurErr");
  f.onsubmit = async (ev) => {
    ev.preventDefault(); err.hidden = true; $("#apercuSecteur").innerHTML = "";
    const code = f.code.value.trim();
    if (!code) { err.textContent = "Tapez le code donné par votre conseiller pédagogique."; err.hidden = false; return; }
    try {
      const { secteur: s } = await api(`/api/ecole/secteur/apercu/${encodeURIComponent(code.replace(/\s+/g, ""))}`);
      $("#apercuSecteur").innerHTML = `<div class="apercu-ecole"><b>Secteur ${esc(s.nom)}</b><span class="muted small">${lieuFr(s)}</span>
        ${s.conseiller ? `<span class="small">Conseiller : ${esc(s.conseiller)}</span>` : ""}
        <p class="muted small" style="margin:8px 0">${CE_QUE_VOIT_LE_CONSEILLER}</p>
        <button class="btn btn-accent btn-block" id="rejoindreSecteur">Demander à rejoindre ce secteur</button></div>`;
      $("#rejoindreSecteur").onclick = async () => {
        $("#rejoindreSecteur").disabled = true;
        try { dessinerEcole(await api("/api/ecole/secteur", { method: "POST", body: JSON.stringify({ code }) })); toast("Demande envoyée au conseiller."); }
        catch (e2) { toast(e2.message || "Vérifiez votre connexion puis réessayez."); $("#rejoindreSecteur").disabled = false; }
      };
    } catch (e1) { err.textContent = e1.message || "Vérifiez votre connexion puis réessayez."; err.hidden = false; }
  };
}

// Petit résumé de la carte « Mon secteur » sur l'accueil
async function majCarteSecteur() {
  const t = $("#carteSecteurTxt");
  if (!t || !navigator.onLine) return;
  try {
    const r = await api("/api/secteur");
    if (!t.isConnected) return;
    if (!r.secteur) { t.textContent = "Créez votre secteur et invitez les directeurs"; return; }
    const n = r.secteur.demandes.length, e = r.secteur.ecoles.length;
    t.innerHTML = `Secteur ${esc(r.secteur.nom)} · <span class="num">${e}</span> école${e > 1 ? "s" : ""}${n ? ` · <b class="txt-accent">${n} demande${n > 1 ? "s" : ""} en attente</b>` : ""}`;
  } catch {}
}

async function renderSecteur() {
  const tete = `<a href="#/" class="btn btn-text back">${ic("back")} Accueil</a>`;
  const titre = (h) => `${tete}<div class="page-head"><div><h1>${h}</h1></div></div>`;
  if (profilDe(state.user) !== "conseiller") {
    setView(`${titre("Mon secteur")}<div class="card"><p class="small">Cette page est réservée aux conseillers pédagogiques. Si vous êtes conseiller, changez votre profil dans <a href="#/compte">Mon compte</a>.</p></div>`);
    return;
  }
  if (!navigator.onLine) { setView(`${titre("Mon secteur")}<div class="alert alert-info">Connectez-vous à internet pour voir votre secteur.</div>`); return; }
  setView(`${tete}<div class="spinner" aria-label="Chargement"></div>`);
  let r;
  try { r = await api("/api/secteur"); }
  catch (e) { if (location.hash === "#/secteur") setView(`${titre("Mon secteur")}<div class="alert alert-error">${esc(e.message || "Impossible d’afficher votre secteur. Réessayez.")}</div>`); return; }
  if (location.hash !== "#/secteur") return;
  dessinerSecteur(r);
}
function formSecteur(s, creer) {
  const u = state.user;
  const v = (k) => esc(s ? s[k] : (k === "nom" ? u.secteur : u[k]) || "");
  return `<form class="card" id="formSect" novalidate><b class="card-t">${creer ? "Votre secteur" : "Modifier le secteur"}</b>
    <label class="field" id="s-nom" style="margin-top:10px"><span>Secteur pédagogique</span><input class="input" name="nom" maxlength="60" placeholder="Ex. Boudoukou" value="${v("nom")}"><small class="err" hidden></small></label>
    <label class="field" id="s-iepp"><span>Inspection (IEPP)</span><input class="input" name="iepp" maxlength="60" placeholder="Ex. Divo 3" value="${v("iepp")}"><small class="err" hidden></small></label>
    <label class="field" id="s-drena"><span>DRENA</span><input class="input" name="drena" maxlength="60" placeholder="Ex. Divo" value="${v("drena")}"><small class="err" hidden></small></label>
    <button class="btn ${creer ? "btn-accent btn-block" : "btn-primary btn-sm"}" type="submit">${creer ? "Créer mon secteur" : "Enregistrer"}</button></form>`;
}
function brancherFormSecteur(creer) {
  const f = $("#formSect");
  const montrer = (erreurs = {}) => ["nom", "iepp", "drena"].forEach((k) => {
    const box = $("#s-" + k), e = $(".err", box);
    box.classList.toggle("field-err", !!erreurs[k]); e.hidden = !erreurs[k]; e.textContent = erreurs[k] || "";
  });
  f.onsubmit = async (ev) => {
    ev.preventDefault();
    const b = $("button[type=submit]", f); b.disabled = true;
    try {
      const r = await api("/api/secteur", { method: creer ? "POST" : "PUT", body: JSON.stringify({ nom: f.nom.value, iepp: f.iepp.value, drena: f.drena.value }) });
      toast(creer ? "Votre secteur est créé. Partagez son code avec les directeurs." : "Secteur enregistré.");
      dessinerSecteur(r);
    } catch (e) { montrer(e.erreurs || {}); toast(e.message || "Vérifiez votre connexion puis réessayez."); b.disabled = false; }
  };
}
function dessinerSecteur(r) {
  const tete = `<a href="#/" class="btn btn-text back">${ic("back")} Accueil</a>`;
  const s = r.secteur;
  if (!s) {
    setView(`${tete}<div class="page-head"><div><h1>Créer mon secteur</h1><p class="muted">Les directeurs rattacheront leur école avec un code. Vous verrez les chiffres des écoles, jamais les noms ni les notes des élèves.</p></div></div>${formSecteur(null, true)}
      <p class="muted small" style="margin:18px 4px 8px">Vos bulletins de visite s’impriment déjà, même sans secteur :</p>${carteImpressionConseiller(r.impression)}`);
    brancherFormSecteur(true);
    return;
  }
  const et = s.etat;
  // Message du conseiller aux directeurs de son secteur (demande du propriétaire, 25/12/2026 : même ton que le message du directeur)
  const message = `Bonjour chers directeurs 👋 Je suis votre conseiller pédagogique (secteur ${s.nom}). Notre secteur utilise maintenant Fichéo, l'application des écoles primaires : chaque enseignant y prépare ses fiches de leçon et ses fiches PNAPAS, tient son registre d'appel, ses notes, ses moyennes et ses bulletins, tout sur le téléphone, même sans réseau. Le directeur suit toute son école et imprime ses fiches. Moins de papier, plus de temps pour nos élèves. Essai gratuit de 14 jours.

En tant que votre conseiller, je l'ai testée pour vous et je vous la recommande : elle va vraiment alléger notre travail et faciliter le suivi des écoles. Je compte sur chacun de vous pour rattacher son école dès aujourd'hui, puis inviter ses enseignants.

Pour rattacher votre école :
1. Touchez ce lien : ${lienInvitation("secteur", s.code)}
2. Connectez-vous avec votre compte de directeur (compte Google).
3. Touchez « Demander à rejoindre ce secteur ». Je valide votre demande.

Code du secteur : ${s.code}`;
  const ligne = (x, demande) => `<div class="lst membre" data-rs="${esc(x.id)}"><div class="grow"><b>${esc(x.nom)}</b>
      <div class="muted small">${esc([x.directeur && "Directeur : " + x.directeur, x.iepp && "IEPP " + x.iepp].filter(Boolean).join(" · "))}</div>
      <div class="muted small">${x.verifiee ? `<span class="txt-ok">École vérifiée</span>` : "École pas encore vérifiée"}${demande ? ` · demande du <span class="num">${jourFr(x.demandeLe)}</span>` : ""}</div>
      ${demande ? "" : `<div class="small sect-chiffres" data-chiffres="${esc(x.id)}"></div>`}</div>
    ${demande
      ? `<button class="btn btn-primary btn-sm" data-act="accepter" data-id="${esc(x.id)}">Accepter</button><button class="btn btn-ghost btn-sm" data-act="refuser" data-id="${esc(x.id)}" data-nom="${esc(x.nom)}">Refuser</button>`
      : `<div class="sect-actions">${et.reconnu && x.verifiee ? `<a class="btn btn-primary btn-sm" href="#/secteur/ecole/${esc(x.id)}/tableau">Tableau</a>` : ""}<button class="btn btn-text btn-sm danger" data-act="retirer" data-id="${esc(x.id)}" data-nom="${esc(x.nom)}">Retirer</button></div>`}</div>`;
  setView(`${tete}<div class="page-head"><div><p class="muted">Mon secteur</p><h1>Secteur ${esc(s.nom)}</h1><p class="muted small">${lieuFr(s)}</p></div></div>
    ${et.reconnu ? `<div class="alert alert-success"><b>Secteur reconnu</b> ${et.ecoles} écoles vérifiées l’ont rejoint. Touchez « Tableau » pour voir les chiffres d’une école.</div><div id="sectTuiles"></div>`
      : `<div class="alert alert-info"><b>Secteur en attente</b> Les chiffres des écoles s’ouvriront quand ${et.seuil} écoles vérifiées auront rejoint votre secteur (<span class="num">${Math.min(et.ecoles, et.seuil)}</span> sur <span class="num">${et.seuil}</span>). Une école est vérifiée quand 2 enseignants l’ont rejointe.</div>`}
    <a class="card class-card espace" href="#/visites" id="carteVisites"><span class="badge mango">${ic("clip")}</span>
      <span class="grow"><b>Bulletins de visite et d’inspection</b><span class="muted small" style="display:block">Inspection notée sur 100 ou visite de classe, imprimées sur le modèle de l’inspection</span></span>${ic("chev", "ic chev")}</a>
    ${carteImpressionConseiller(r.impression)}
    ${carteIeppDuSecteur(s)}
    <div class="card"><b class="card-t">Code du secteur</b>
      <p class="muted small" style="margin:6px 0 10px">Envoyez le lien sur WhatsApp : chaque directeur l’ouvre sur son téléphone, avec son compte, et demande à rattacher son école. Il peut aussi taper le code dans Mon école, Secteur pédagogique. Vous acceptez ensuite sa demande ici.</p>
      <div class="code-ecole num" id="codeSecteur">${esc(s.code)}</div>
      <a class="btn btn-block wa" href="https://wa.me/?text=${encodeURIComponent(message)}" target="_blank" rel="noopener" style="margin-top:10px">${ic("wa")} Envoyer le lien sur WhatsApp</a>
      <button class="btn btn-text btn-sm" id="nouveauCodeSect" style="padding:0;margin-top:10px">Changer le code</button></div>
    ${s.demandes.length ? `<div class="card"><b class="card-t">Demandes en attente (<span class="num">${s.demandes.length}</span>)</b>
      <p class="muted small" style="margin:6px 0 6px">N’acceptez que les écoles de votre secteur.</p>${s.demandes.map((x) => ligne(x, true)).join("")}</div>` : ""}
    <div class="card"><b class="card-t">Écoles (<span class="num">${s.ecoles.length}</span>)</b>
      ${s.ecoles.length ? s.ecoles.map((x) => ligne(x, false)).join("") : `<p class="muted small" style="margin-top:6px">Aucune école pour l’instant. Envoyez le code du secteur aux directeurs.</p>`}</div>
    ${formSecteur(s, false)}
    <div class="card"><b class="card-t">Fermer le secteur</b>
      <p class="muted small" style="margin:6px 0 10px">Toutes les écoles sont retirées et le code ne marche plus. Les écoles et leurs classes ne sont pas touchées.</p>
      <button class="btn btn-text btn-sm danger" id="fermerSect" style="padding:0">Fermer le secteur</button>
      <div id="zoneFermerSect" hidden><label class="field" style="margin-top:10px"><span>Pour confirmer, tapez FERMER</span><input class="input" id="confFermerSect" autocomplete="off" autocapitalize="characters"></label>
        <button class="btn btn-danger btn-block" id="confirmerFermerSect" disabled>Fermer définitivement</button></div></div>`);
  brancherFormSecteur(false);
  view.querySelectorAll("[data-act]").forEach((b) => b.onclick = async () => {
    const act = b.dataset.act;
    if (act === "refuser" && !confirm(`Refuser la demande de ${b.dataset.nom} ?`)) return;
    if (act === "retirer" && !confirm(`Retirer ${b.dataset.nom} du secteur ? Vous ne verrez plus ses chiffres.`)) return;
    b.disabled = true;
    try {
      dessinerSecteur(await api(`/api/secteur/ecoles/${encodeURIComponent(b.dataset.id)}/${act}`, { method: "POST" }));
      toast(act === "accepter" ? "École acceptée." : act === "refuser" ? "Demande refusée." : "École retirée.");
    } catch (err) { toast(err.message || "Vérifiez votre connexion puis réessayez."); b.disabled = false; }
  });
  $("#nouveauCodeSect").onclick = async () => {
    if (!confirm("Changer le code ? L’ancien code ne marchera plus. Les écoles déjà rattachées restent dans le secteur.")) return;
    try { dessinerSecteur(await api("/api/secteur/code", { method: "POST" })); toast("Nouveau code créé."); }
    catch (err) { toast(err.message || "Vérifiez votre connexion puis réessayez."); }
  };
  $("#fermerSect").onclick = () => { $("#zoneFermerSect").hidden = false; $("#confFermerSect").focus(); };
  $("#confFermerSect").oninput = (ev) => { $("#confirmerFermerSect").disabled = ev.target.value.trim().toUpperCase() !== "FERMER"; };
  $("#confirmerFermerSect").onclick = async () => {
    $("#confirmerFermerSect").disabled = true;
    try { dessinerSecteur(await api("/api/secteur", { method: "DELETE", body: JSON.stringify({ confirmation: $("#confFermerSect").value }) })); toast("Le secteur est fermé."); }
    catch (err) { toast(err.message || "Vérifiez votre connexion puis réessayez."); $("#confirmerFermerSect").disabled = false; }
  };
  brancherIeppDuSecteur(s);
  if (et.reconnu) chargerSyntheseSecteur();
}
// Chiffres du secteur : tuiles (écoles, classes, élèves) et une ligne par école
async function chargerSyntheseSecteur() {
  let y;
  try { y = await api("/api/secteur/synthese"); } catch { return; }
  const box = $("#sectTuiles");
  if (!box || location.hash !== "#/secteur") return;
  const ok = y.ecoles.filter((e) => e.verifiee);
  const som = (k) => ok.reduce((a, e) => a + (k === "classes" ? e.classes : e.effectif[k]), 0);
  const tuile = (titre, valeur, sous) => `<div class="tb-tuile"><span class="muted small">${titre}</span><b class="num">${valeur}</b>${sous ? `<span class="muted small">${sous}</span>` : ""}</div>`;
  box.innerHTML = `<p class="muted small" style="margin:0 4px 8px">Année ${esc(y.annee)}, écoles vérifiées seulement.</p>
    <div class="tb-tuiles">${tuile("Écoles", ok.length)}${tuile("Classes", som("classes"))}${tuile("Élèves", som("T"), `${som("G")} garçons · ${som("F")} filles`)}</div>`;
  for (const e of y.ecoles) {
    const c = view.querySelector(`[data-chiffres="${e.id}"]`);
    if (!c || !e.verifiee) continue;
    c.innerHTML = `${pluriel(e.classes, "classe")} · ${pluriel(e.effectif.T, "élève")}${e.derniere ? ` · Éval. ${e.derniere.k} : <b>${tauxFr(e.derniere.admis, e.derniere.presents)}</b> d’admis` : ""}`;
  }
}

// ---------- Lien d'invitation : …/app/?ecole=EC-XXXXXX (enseignants) ou …/app/?secteur=SC-XXXXXX (directeurs) ----------
// Le code est gardé sur le téléphone (30 jours) pour survivre à la connexion Google et à l'inscription,
// puis la page « Rejoindre » s'ouvre avec le bouton de demande. C'est toujours le serveur qui décide.
const CLE_INVITATION = "ficheo:invitation", DUREE_INVITATION = 30 * 86400_000;
function lireInvitation() {
  try { const i = JSON.parse(localStorage.getItem(CLE_INVITATION) || "null"); return i && Date.now() - i.le < DUREE_INVITATION && /^(ecole|secteur)$/.test(i.type) ? i : null; } catch { return null; }
}
const oublierInvitation = () => { try { localStorage.removeItem(CLE_INVITATION); } catch {} };
let invitationMontree = false; // une seule ouverture automatique par visite
try {
  const q = new URLSearchParams(location.search);
  const brut = q.get("ecole") || q.get("secteur");
  const type = q.get("ecole") ? "ecole" : "secteur";
  const code = brut && String(brut).toUpperCase().replace(/[^A-Z0-9]/g, "").replace(/^(EC|SC)/, "");
  if (code && /^[A-Z0-9]{6}$/.test(code)) {
    localStorage.setItem(CLE_INVITATION, JSON.stringify({ type, code: (type === "ecole" ? "EC-" : "SC-") + code, le: Date.now() }));
    q.delete("ecole"); q.delete("secteur"); // les autres paramètres (lien de parrainage ?p=…) restent pour app.js
    history.replaceState(null, "", location.pathname + (q.toString() ? "?" + q : "") + location.hash);
  }
} catch { /* stockage indisponible : l'enseignant tapera le code à la main */ }
const lienInvitation = (type, code) => `${location.origin}/app/?${type}=${encodeURIComponent(code)}`;

// Appelé par render() : ouvre la page « Rejoindre » une fois, si une invitation attend
function ouvrirInvitationSiBesoin() {
  if (invitationMontree || !lireInvitation()) return false;
  if (location.hash && location.hash !== "#/" && location.hash !== "#") return false;
  invitationMontree = true;
  location.hash = "#/rejoindre";
  return true;
}
// Texte d'accueil sur l'écran d'inscription
function texteInvitationInscription() {
  const i = lireInvitation();
  if (!i) return null;
  return i.type === "ecole"
    ? { profil: "enseignant", html: `<b>Vous êtes invité à rejoindre une école</b> (code <span class="num">${esc(i.code)}</span>). Terminez votre inscription, puis demandez à la rejoindre.` }
    : { profil: "directeur", html: `<b>Un conseiller pédagogique vous invite dans son secteur</b> (code <span class="num">${esc(i.code)}</span>). Terminez votre inscription comme directeur, créez votre école, puis rattachez-la au secteur.` };
}

async function renderRejoindre() {
  const tete = `<a href="#/" class="btn btn-text back">${ic("back")} Accueil</a>`;
  const i = lireInvitation();
  const page = (titre, corps) => setView(`${tete}<div class="page-head"><div><h1>${titre}</h1></div></div>${corps}`);
  if (!i) { page("Rejoindre une école", `<div class="card"><p class="small">Aucune invitation en attente. Demandez le lien ou le code à votre directeur, puis tapez le code dans <a href="#/compte">Mon compte</a>, Mon école.</p></div>`); return; }
  const ecole = i.type === "ecole";
  const titre = ecole ? "Rejoindre une école" : "Rejoindre un secteur";
  if (!navigator.onLine) { page(titre, `<div class="alert alert-info">Connectez-vous à internet pour rejoindre ${ecole ? "l’école" : "le secteur"}.</div>`); return; }
  setView(`${tete}<div class="spinner" aria-label="Chargement"></div>`);
  const profil = profilDe(state.user);
  const fin = (msg) => `<div class="row-actions" style="margin-top:12px"><button class="btn btn-ghost btn-block" id="oublierInv">${msg || "Fermer cette invitation"}</button></div>`;
  const brancherOublier = () => { const b = $("#oublierInv"); if (b) b.onclick = () => { oublierInvitation(); location.hash = "#/"; }; };
  let r;
  try { r = await api(ecole ? "/api/ecole" : (profil === "conseiller" ? "/api/secteur" : "/api/ecole")); }
  catch (e) { if (location.hash === "#/rejoindre") page(titre, `<div class="alert alert-error">${esc(e.message || "Vérifiez votre connexion puis réessayez.")}</div>`); return; }
  if (location.hash !== "#/rejoindre") return;
  const propre = ecole ? r.ecole && r.ecole.code === i.code : r.secteur && r.secteur.code === i.code;
  if (propre) {
    page(titre, `<div class="alert alert-info"><b>C’est le lien de ${ecole ? "votre école" : "votre secteur"}</b> Il est fait pour ${ecole ? "vos enseignants" : "les directeurs"} : chacun l’ouvre sur son propre téléphone et se connecte avec son propre compte Google. Ensuite, vous acceptez leur demande dans ${ecole ? "Mon école" : "Mon secteur"}.</div>
      <a class="btn btn-accent btn-block" href="${ecole ? "#/ecole" : "#/secteur"}">${ecole ? "Ouvrir Mon école" : "Ouvrir Mon secteur"}</a>`);
    oublierInvitation();
    return;
  }
  const attendu = ecole ? "enseignant" : "directeur";
  if (profil !== attendu) {
    page(titre, `<div class="card"><p class="small">${ecole
      ? "Ce lien sert aux enseignants à rejoindre leur école. Votre profil est « " + esc(nomProfil(profil)) + " » : pour rejoindre une école comme enseignant, changez votre profil dans <a href=\"#/compte\">Mon compte</a>."
      : "Ce lien sert aux directeurs à rattacher leur école au secteur d’un conseiller pédagogique. Votre profil est « " + esc(nomProfil(profil)) + " » : si vous êtes directeur, changez votre profil dans <a href=\"#/compte\">Mon compte</a>."}</p></div>${fin()}`);
    brancherOublier();
    return;
  }
  if (!ecole && !r.ecole) {
    page(titre, `<div class="card"><p class="small">Créez d’abord votre école. Ensuite, revenez ici pour la rattacher au secteur (code <b class="num">${esc(i.code)}</b>).</p>
      <a class="btn btn-accent btn-block" href="#/ecole" style="margin-top:10px">Créer mon école</a></div>`);
    return;
  }
  // Déjà membre ou demande déjà envoyée
  const deja = ecole ? r.adhesion : r.ecole.rattachement;
  if (deja) {
    const nom = ecole ? deja.ecole.nom : "Secteur " + deja.secteur.nom;
    page(titre, `<div class="alert ${deja.statut === "accepte" ? "alert-success" : "alert-info"}"><b>${deja.statut === "accepte" ? (ecole ? "Vous êtes membre de " : "Votre école est dans le ") + esc(nom) : "Demande envoyée à " + esc(nom)}</b>
      ${deja.statut === "accepte" ? "" : ecole ? "En attente de l’accord du directeur." : "En attente de l’accord du conseiller."}</div>
      <p class="muted small" style="margin:0 4px 12px">${ecole ? "Pour changer d’école, quittez d’abord la vôtre dans Mon compte, Mon école." : "Pour changer de secteur, quittez d’abord le vôtre dans Mon école."}</p>
      <a class="btn btn-primary btn-block" href="${ecole ? "#/" : "#/ecole"}">${ecole ? "Mes classes" : "Mon école"}</a>`);
    oublierInvitation();
    return;
  }
  let a;
  try { a = await api(ecole ? `/api/ecole/apercu/${encodeURIComponent(i.code)}` : `/api/ecole/secteur/apercu/${encodeURIComponent(i.code)}`); }
  catch (e) {
    if (location.hash !== "#/rejoindre") return;
    page(titre, `<div class="alert alert-error">${esc(e.message || "Vérifiez votre connexion puis réessayez.")}</div>
      <p class="muted small" style="margin:0 4px">${e.status === 404 ? (ecole ? "Le code a peut-être été changé. Demandez le nouveau lien à votre directeur." : "Le code a peut-être été changé. Demandez le nouveau lien à votre conseiller.") : ""}</p>${e.status === 404 ? fin() : ""}`);
    brancherOublier();
    return;
  }
  if (location.hash !== "#/rejoindre") return;
  const x = ecole ? a.ecole : a.secteur;
  page(titre, `<div class="apercu-ecole card"><b>${ecole ? esc(x.nom) : "Secteur " + esc(x.nom)}</b><span class="muted small">${esc([x.iepp && "IEPP " + x.iepp, x.drena && "DRENA " + x.drena].filter(Boolean).join(" · "))}</span>
      ${ecole ? (x.directeur ? `<span class="small">Directeur : ${esc(x.directeur)}</span>` : "") : (x.conseiller ? `<span class="small">Conseiller : ${esc(x.conseiller)}</span>` : "")}
      <p class="muted small" style="margin:8px 0">${ecole ? CE_QUE_VOIT_LE_DIRECTEUR : CE_QUE_VOIT_LE_CONSEILLER}</p>
      <button class="btn btn-accent btn-block" id="demanderInv">${ecole ? "Demander à rejoindre cette école" : "Demander à rejoindre ce secteur"}</button></div>
    ${fin(ecole ? "Ce n’est pas mon école" : "Ce n’est pas mon secteur")}`);
  brancherOublier();
  $("#demanderInv").onclick = async () => {
    const b = $("#demanderInv"); b.disabled = true;
    try {
      const r = await api(ecole ? "/api/ecole/rejoindre" : "/api/ecole/secteur", { method: "POST", body: JSON.stringify({ code: i.code }) });
      oublierInvitation();
      const accepte = ecole && r.adhesion && r.adhesion.statut === "accepte"; // numéro dans la liste du personnel : accepté tout de suite
      toast(accepte ? "Vous avez rejoint l’école." : ecole ? "Demande envoyée au directeur." : "Demande envoyée au conseiller.");
      renderRejoindreEnvoye(ecole, x, accepte);
    } catch (e) { toast(e.message || "Vérifiez votre connexion puis réessayez."); b.disabled = false; }
  };
}
function renderRejoindreEnvoye(ecole, x, accepte = false) {
  setView(`<a href="#/" class="btn btn-text back">${ic("back")} Accueil</a><div class="page-head"><div><h1>${accepte ? "Vous avez rejoint l’école" : "Demande envoyée"}</h1></div></div>
    <div class="alert alert-success" id="demandeEnvoyee"><b>${ecole ? esc(x.nom) : "Secteur " + esc(x.nom)}</b> ${accepte
      ? `Votre directeur vous avait mis dans la liste du personnel : vous êtes membre de l’école. Vous pouvez choisir les classes partagées dans Mon compte, Mon école.`
      : ecole
      ? `Le directeur${x.directeur ? ` (${esc(x.directeur)})` : ""} doit maintenant accepter votre demande dans Mon école. Vous verrez l’état de la demande dans Mon compte, Mon école.`
      : `Le conseiller${x.conseiller ? ` (${esc(x.conseiller)})` : ""} doit maintenant accepter la demande dans Mon secteur.`}</div>
    <a class="btn btn-primary btn-block" href="${ecole ? "#/" : "#/ecole"}">${ecole ? "Mes classes" : "Mon école"}</a>`);
}
