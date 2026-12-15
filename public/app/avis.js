// Fichéo — avis sur l'application.
// Proposé après la première impression (le serveur décide quand), et toujours possible depuis « Mon compte » (#/avis).
// Un avis n'est publié sur le site qu'avec l'accord de l'auteur, après relecture par l'équipe Fichéo.
"use strict";

const NOTES_AVIS = ["", "Pas satisfait", "Peu satisfait", "Moyen", "Satisfait", "Très satisfait"];
const ETOILE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3L2.9 9.5l6.3-.9L12 2.8Z"/></svg>';

function formAvisHtml(av, sugg) {
  const a = av || {}, pub = av ? av.publication : true;
  return `<div class="field" id="av-note"><span class="lbl" id="avNoteLbl">Votre note</span>
      <div class="etoiles" role="radiogroup" aria-labelledby="avNoteLbl">${[1, 2, 3, 4, 5].map((n) =>
        `<button type="button" role="radio" class="etoile${a.note >= n ? " on" : ""}" data-n="${n}" aria-checked="${a.note === n}" aria-label="${n} étoile${n > 1 ? "s" : ""} : ${NOTES_AVIS[n]}">${ETOILE}</button>`).join("")}</div>
      <small id="avNoteTxt">${a.note ? NOTES_AVIS[a.note] : "Touchez une étoile."}</small><small class="err" hidden></small></div>
    <label class="field" id="av-texte"><span>Votre avis <span class="muted" style="font-weight:400">(facultatif)</span></span>
      <textarea class="input" name="texte" maxlength="500" rows="4" placeholder="Ce que Fichéo vous apporte, ce qu’il faudrait améliorer…">${esc(a.texte || "")}</textarea>
      <small id="avCompte">${(a.texte || "").length}/500</small><small class="err" hidden></small></label>
    <label class="check" style="margin-bottom:12px"><input type="checkbox" name="publication"${pub ? " checked" : ""}>
      <span>J’accepte que mon avis soit publié sur le site de Fichéo, avec le nom ci-dessous.</span></label>
    <div id="avPublic"${pub ? "" : " hidden"}>
      <label class="field" id="av-nom"><span>Nom affiché</span><input class="input" name="nom" maxlength="40" value="${esc(a.nom || sugg.nom || "")}"><small class="err" hidden></small></label>
      <label class="field" id="av-lieu"><span>Fonction et lieu <span class="muted" style="font-weight:400">(facultatif)</span></span><input class="input" name="lieu" maxlength="60" placeholder="Ex. Enseignante, IEPP Yopougon 2" value="${esc(a.lieu || sugg.lieu || "")}"></label>
      <p class="muted small" style="margin:-6px 0 14px">L’équipe Fichéo relit chaque avis avant de le publier. Vous pouvez le modifier ou le retirer à tout moment dans « Mon compte ».</p>
    </div>`;
}

// Branche le formulaire ; onEnvoye(avis) est appelé après l'enregistrement
function brancherFormAvis(root, onEnvoye) {
  let note = root.querySelectorAll(".etoile.on").length;
  const etoiles = [...root.querySelectorAll(".etoile")];
  const peindre = () => {
    etoiles.forEach((b) => { const n = Number(b.dataset.n); b.classList.toggle("on", n <= note); b.setAttribute("aria-checked", String(n === note)); });
    $("#avNoteTxt", root).textContent = note ? NOTES_AVIS[note] : "Touchez une étoile.";
  };
  etoiles.forEach((b) => { b.onclick = () => { note = Number(b.dataset.n); peindre(); erreur("note", ""); }; });
  const ta = $("[name=texte]", root), pub = $("[name=publication]", root);
  ta.addEventListener("input", () => { $("#avCompte", root).textContent = `${ta.value.length}/500`; });
  pub.addEventListener("change", () => { $("#avPublic", root).hidden = !pub.checked; });
  const erreur = (champ, msg) => {
    const f = $(`#av-${champ}`, root); if (!f) return;
    f.classList.toggle("field-err", !!msg); const e = $(".err", f); if (e) { e.textContent = msg; e.hidden = !msg; }
  };
  return async (bouton) => {
    ["note", "texte", "nom"].forEach((c) => erreur(c, ""));
    const corps = { note, texte: ta.value.trim(), publication: pub.checked, nom: $("[name=nom]", root).value.trim(), lieu: $("[name=lieu]", root).value.trim() };
    if (!note) return erreur("note", "Choisissez une note de 1 à 5 étoiles.");
    if (corps.publication && corps.texte.length < 10) return erreur("texte", "Pour que votre avis soit publié, écrivez au moins une phrase. Sinon, décochez la case ci-dessous.");
    if (corps.publication && !corps.nom) return erreur("nom", "Indiquez le nom à afficher.");
    if (!navigator.onLine) return toast("Pas de connexion internet. Réessayez quand le réseau revient.");
    bouton.disabled = true;
    try { const r = await api("/api/avis", { method: "POST", body: JSON.stringify(corps) }); onEnvoye(r.avis); }
    catch (e) { toast(e.status === 429 ? "Trop d’essais. Réessayez dans un moment." : e.status === 400 ? e.message : "L’envoi n’a pas marché. Réessayez dans un instant."); }
    finally { bouton.disabled = false; }
  };
}

// Après une impression réussie : le serveur a dit qu'il fallait proposer l'avis
let avisDejaPropose = false;
function proposerAvisApresImpression() {
  if (avisDejaPropose) return;
  avisDejaPropose = true;
  // On attend que la fenêtre d'impression soit fermée et que l'enseignant soit revenu dans Fichéo
  let fait = false;
  const ouvrir = () => {
    if (fait) return;
    if (document.hidden) return document.addEventListener("visibilitychange", ouvrir, { once: true });
    fait = true; setTimeout(ouvrirFeuilleAvis, 900);
  };
  window.addEventListener("afterprint", ouvrir, { once: true });
  setTimeout(ouvrir, 2500);
}

async function ouvrirFeuilleAvis() {
  if ($(".sheet-bg")) return; // une autre fenêtre est déjà ouverte
  let donnees;
  try { donnees = await api("/api/avis"); } catch { return; }
  if (donnees.avis) return;
  const bg = document.createElement("div");
  bg.className = "sheet-bg";
  bg.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="avTitre">
    <h2 id="avTitre">Votre fiche est prête. Que pensez-vous de Fichéo ?</h2>
    <p>Votre avis nous aide à améliorer l’application, et aide d’autres enseignants à la découvrir.</p>
    <form id="formAvis" novalidate>${formAvisHtml(null, donnees.suggestion || {})}
      <div class="row-actions"><button class="btn btn-text" type="button" id="avPlusTard">Plus tard</button><button class="btn btn-accent" type="submit">Envoyer mon avis</button></div>
      <p style="text-align:center;margin:6px 0 0"><button class="btn btn-text btn-sm" type="button" id="avJamais">Ne plus me demander</button></p>
    </form></div>`;
  document.body.appendChild(bg);
  const fermer = () => bg.remove();
  const envoyer = brancherFormAvis(bg, () => { fermer(); toast("Merci pour votre avis !"); });
  $("#formAvis", bg).addEventListener("submit", (e) => { e.preventDefault(); envoyer(e.submitter || $("#formAvis [type=submit]", bg)); });
  const reporter = (quoi) => { fermer(); fetch(`/api/avis/${quoi}`, { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" }, body: "{}" }).catch(() => {}); };
  $("#avPlusTard", bg).onclick = () => reporter("plus-tard");
  $("#avJamais", bg).onclick = () => { reporter("jamais"); toast("C’est noté. Vous pourrez toujours donner votre avis depuis « Mon compte »."); };
  bg.addEventListener("click", (e) => { if (e.target === bg) reporter("plus-tard"); });
}

// Page « Mon avis » (depuis Mon compte)
async function renderAvis() {
  setView(`<a href="#/compte" class="btn btn-text back">${ic("back")} Mon compte</a>
    <div class="page-head"><div><h1>Mon avis sur Fichéo</h1><p class="muted">Dites-nous ce que vous pensez de l’application.</p></div></div>
    <div id="avisZone"><div class="spinner" aria-label="Chargement"></div></div>`);
  const zone = $("#avisZone");
  if (!navigator.onLine) { zone.innerHTML = `<div class="card"><p>Connectez-vous à internet pour donner votre avis.</p></div>`; return; }
  let d;
  try { d = await api("/api/avis"); }
  catch { zone.innerHTML = `<div class="card"><p>Impossible d’afficher votre avis pour le moment. Réessayez plus tard.</p><a class="btn btn-ghost btn-sm" href="${waLien()}" target="_blank" rel="noopener" style="margin-top:10px">Écrire sur WhatsApp</a></div>`; return; }
  if (!zone.isConnected) return;
  const ETAT = { nouveau: "En cours de relecture", publie: "Publié sur le site", masque: "Non publié" };
  const dessiner = (av) => {
    zone.innerHTML = `${av ? `<div class="alert alert-${av.statut === "publie" ? "success" : "info"}" style="margin-bottom:16px">${av.statut === "publie" ? ic("check") + " " : ""}<b>${ETAT[av.statut] || ""}</b>${
        av.publication ? (av.statut === "nouveau" ? " : l’équipe Fichéo le relit avant de le publier." : "") : " : vous avez choisi de ne pas le publier."}</div>` : ""}
      <form class="card" id="formAvis" novalidate>${formAvisHtml(av, d.suggestion || {})}
        <button class="btn btn-accent" type="submit">${av ? "Modifier mon avis" : "Envoyer mon avis"}</button>
        ${av ? `<button class="btn btn-text btn-sm danger" type="button" id="avRetirer" style="margin-left:6px">Retirer mon avis</button>` : ""}</form>`;
    const envoyer = brancherFormAvis(zone, (nouvel) => { toast(av ? "Avis modifié. Il sera relu avant d’être publié." : "Merci pour votre avis !"); dessiner(nouvel); });
    $("#formAvis", zone).addEventListener("submit", (e) => { e.preventDefault(); envoyer(e.submitter || $("#formAvis [type=submit]", zone)); });
    const retirer = $("#avRetirer", zone);
    if (retirer) retirer.onclick = async () => {
      if (!confirm("Retirer votre avis ? Il ne sera plus visible nulle part.")) return;
      try { await api("/api/avis", { method: "DELETE" }); toast("Avis retiré."); dessiner(null); }
      catch { toast("Le retrait n’a pas marché. Réessayez dans un instant."); }
    };
  };
  dessiner(d.avis);
}
