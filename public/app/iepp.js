// Fichéo — l'inspection (IEPP) : l'inspecteur, son équipe, les secteurs de la circonscription, et les formules
// de l'inspection (espace conseiller, formule IEPP). Tout est décidé par le serveur (src/iepp.js) : ici, on affiche.
// Utilise les fonctions communes de app.js et ecole.js ($, ic, esc, api, toast, setView, prixFr, pluriel, tauxFr, choisirCtx…).
"use strict";

const MSG_HORS_LIGNE_IEPP = "Connectez-vous à internet pour voir l’inspection.";
const DROITS_CONSEILLER = {
  "conseiller-gratuit": "Impression gratuite : vous étiez inscrit avant les formules.",
  "espace-conseiller": "Espace conseiller en cours.",
  noel: "Cadeau de Noël : impression gratuite jusqu’au 6 janvier.",
  iepp: "Impression couverte par la formule de votre inspection.",
  essai: "Essai gratuit en cours.",
};
const dureeFr = (j) => (j >= 365 ? "12 mois" : j >= 28 ? "1 mois" : `${j} jours`);
// Ouvre la page de paiement SasPay (même chemin que les autres formules ; la commande est vérifiée au retour)
async function payerFormule(url, corps, b, ouvert) {
  if (!ouvert) return toast("Le paiement en ligne arrive très bientôt. En attendant, écrivez-nous sur WhatsApp.");
  if (!navigator.onLine) return toast("Connectez-vous à internet pour payer.");
  const texte = b.textContent; b.disabled = true; b.textContent = "Ouverture du paiement…";
  try {
    const r = await api(url, { method: "POST", body: JSON.stringify(corps) });
    localStorage.setItem("ficheo:commande", r.commande.id);
    location.href = r.checkoutUrl;
  } catch (e) { toast(e.message || "Le paiement n’a pas pu démarrer. Réessayez."); b.disabled = false; b.textContent = texte; }
}

// ---------- Conseiller pédagogique : impression et rattachement du secteur à l'IEPP ----------
function carteImpressionConseiller(droit, accueil) {
  return `<a class="card class-card espace" href="#/secteur/formule" id="${accueil ? "carteImpressionAccueil" : "carteImpressionConseiller"}"><span class="badge ${droit ? "" : "mango"}">${ic("print")}</span>
    <span class="grow">${accueil ? "<h2>Impression</h2>" : "<b>Impression</b>"}<span class="muted small" style="display:block">${droit ? DROITS_CONSEILLER[droit] || "Impression ouverte." : "Pour imprimer vos bulletins et les fiches des écoles : espace conseiller, ou formule de votre inspection."}</span></span>${ic("chev", "ic chev")}</a>`;
}
function carteIeppDuSecteur(s) {
  const x = s.inspection;
  if (x) return `<div class="card" id="carteIeppSecteur"><b class="card-t">Inspection (IEPP)</b>
    <p class="small" style="margin:6px 0">${x.statut === "accepte" ? "Votre secteur est rattaché à l’inspection" : "Demande envoyée à l’inspection"} <b>${esc(x.iepp.nom)}</b>${x.iepp.inspecteur ? ` (inspecteur : ${esc(x.iepp.inspecteur)})` : ""}.</p>
    <p class="muted small" style="margin:0 0 8px">${x.statut === "accepte" ? "L’inspection voit les chiffres des écoles de votre secteur, jamais les noms ni les notes des élèves. Si elle a la formule IEPP, votre impression est couverte." : "En attente de l’accord de l’inspecteur."}</p>
    <button class="btn btn-text btn-sm danger" id="quitterIepp" style="padding:0">${x.statut === "accepte" ? "Quitter l’inspection" : "Annuler la demande"}</button></div>`;
  return `<div class="card" id="carteIeppSecteur"><b class="card-t">Inspection (IEPP)</b>
    <p class="muted small" style="margin:6px 0 10px">Rattachez votre secteur à votre inspection avec le code donné par l’inspecteur (IP-…). L’inspection verra les chiffres de vos écoles. Si elle a la formule IEPP, votre impression est couverte.</p>
    <label class="field"><span>Code de l’inspection</span><input class="input num" id="codeIepp" maxlength="12" autocapitalize="characters" autocomplete="off" placeholder="IP-XXXXXX"><small class="err" id="codeIeppErr" hidden></small></label>
    <button class="btn btn-primary btn-sm" id="voirIepp">Vérifier le code</button><div id="apercuIepp"></div></div>`;
}
function brancherIeppDuSecteur(s) {
  const q = $("#quitterIepp");
  if (q) q.onclick = async () => {
    if (!confirm(s.inspection.statut === "accepte" ? "Quitter l’inspection ? Elle ne verra plus les chiffres de votre secteur." : "Annuler la demande ?")) return;
    q.disabled = true;
    try { dessinerSecteur(await api("/api/secteur/iepp/quitter", { method: "POST" })); toast("C’est fait."); }
    catch (e) { toast(e.message || "Vérifiez votre connexion puis réessayez."); q.disabled = false; }
  };
  const v = $("#voirIepp");
  if (!v) return;
  v.onclick = async () => {
    const code = $("#codeIepp").value.trim(), err = $("#codeIeppErr"); err.hidden = true;
    if (!code) { err.textContent = "Tapez le code de l’inspection."; err.hidden = false; return; }
    v.disabled = true;
    try {
      const a = (await api(`/api/secteur/iepp/apercu/${encodeURIComponent(code)}`)).iepp;
      $("#apercuIepp").innerHTML = `<div class="apercu-ecole" style="margin-top:10px"><b>Inspection ${esc(a.nom)}</b><span class="muted small">${a.drena ? "DRENA " + esc(a.drena) : ""}</span>
        ${a.inspecteur ? `<span class="small">Inspecteur : ${esc(a.inspecteur)}</span>` : ""}
        <button class="btn btn-accent btn-block" id="demanderIepp" style="margin-top:8px">Rattacher mon secteur à cette inspection</button></div>`;
      $("#demanderIepp").onclick = async () => {
        $("#demanderIepp").disabled = true;
        try { dessinerSecteur(await api("/api/secteur/iepp", { method: "POST", body: JSON.stringify({ code }) })); toast("Demande envoyée à l’inspecteur."); }
        catch (e) { toast(e.message || "Vérifiez votre connexion puis réessayez."); $("#demanderIepp").disabled = false; }
      };
    } catch (e) { err.textContent = e.message || "Vérifiez votre connexion puis réessayez."; err.hidden = false; }
    v.disabled = false;
  };
}
async function renderFormuleConseiller() {
  const tete = `<a href="#/secteur" class="btn btn-text back">${ic("back")} Mon secteur</a>`;
  const page = (corps) => setView(`${tete}<div class="page-head"><div><h1>Impression</h1><p class="muted">Bulletins de visite et fiches des écoles de votre secteur.</p></div></div>${corps}`);
  if (profilDe(state.user) !== "conseiller") { page(`<div class="card"><p class="small">Cette page est réservée aux conseillers pédagogiques.</p></div>`); return; }
  if (!navigator.onLine) { page(`<div class="alert alert-info">Connectez-vous à internet pour voir votre formule.</div>`); return; }
  setView(`${tete}<div class="spinner" aria-label="Chargement"></div>`);
  let f;
  try { f = await api("/api/secteur/formule"); }
  catch (e) { if (location.hash === "#/secteur/formule") page(`<div class="alert alert-error">${esc(e.message || "Vérifiez votre connexion puis réessayez.")}</div>`); return; }
  if (location.hash !== "#/secteur/formule") return;
  const etat = f.droit === "conseiller-gratuit" ? `<div class="alert alert-success"><b>Impression gratuite jusqu’au ${jourFr(f.gratuitJusqua - 1)}</b> Vous étiez inscrit avant les formules : merci de votre confiance.</div>`
    : f.droit === "espace-conseiller" ? `<div class="alert alert-success"><b>Espace conseiller jusqu’au ${jourFr(f.conseillerJusqua)}</b> Un nouveau paiement s’ajoute à la fin de la formule en cours.</div>`
    : f.droit === "noel" ? `<div class="alert alert-success"><b>🎄 ${esc(f.noel.libelle)} : impression gratuite jusqu’au ${esc(f.noel.finTexte)}</b> Imprimez vos bulletins de visite et les fiches des écoles de votre secteur sans rien payer. À partir du 7 janvier, l’espace conseiller redevient payant.</div>`
    : f.droit === "iepp" ? `<div class="alert alert-success"><b>Couvert par votre inspection</b> La formule IEPP de votre inspection couvre votre impression. Rien à payer.</div>`
    : f.droit === "essai" ? `<div class="alert alert-info"><b>Essai gratuit jusqu’au ${jourFr(f.essaiFin)}</b> Ensuite, choisissez une formule pour continuer à imprimer.</div>`
    : `<div class="alert alert-warning"><b>Impression fermée</b> Le tableau de bord du secteur reste gratuit. Pour imprimer, choisissez une formule.</div>`;
  // Ce que le droit ouvre : les bulletins tout de suite, les fiches des écoles seulement quand le secteur est reconnu
  const sec = f.secteur, ouvertes = !!f.droit;
  const fichesEcoles = !sec ? `Créez d’abord votre secteur dans <a href="#/secteur">Mon secteur</a>, puis faites-y entrer 2 écoles vérifiées.`
    : sec.reconnu ? (ouvertes ? "Ouvertes." : "Elles s’ouvriront avec votre formule.")
    : `Elles s’ouvrent quand ${sec.seuil} écoles vérifiées ont rejoint votre secteur (<b>${sec.ecoles} sur ${sec.seuil}</b>). Une école est vérifiée quand 2 enseignants l’ont rejointe.`;
  const ligneEtat = (ok, titre, texte) => `<div class="lst"><span class="badge ${ok ? "" : "mango"}" style="flex:none">${ic(ok ? "check" : "lock")}</span>
    <div class="grow"><b>${titre}</b><div class="muted small">${texte}</div></div></div>`;
  const ouvert = `<section class="card" id="etatImpression"><b class="card-t">Ce que vous pouvez imprimer</b>
    ${ligneEtat(ouvertes, "Bulletins de visite et d’inspection", ouvertes ? "Ouverts." : "Ils s’ouvriront avec votre formule.")}
    ${ligneEtat(ouvertes && sec && sec.reconnu, "Fiches des écoles de votre secteur", fichesEcoles)}</section>`;
  page(`${etat}${ouvert}
    ${f.modeTest && !f.noel ? `<div class="alert alert-info">Paiement en mode test.</div>` : ""}
    <section class="card"><b class="card-t">Espace conseiller</b>
      <p class="small" style="margin:6px 0 10px">Imprimer vos bulletins de visite et d’inspection, et les fiches des écoles de votre secteur.</p>
      ${f.noel ? `<p class="small" style="margin:0 0 4px"><b>Rien à payer jusqu’au ${esc(f.noel.finTexte)}.</b> Ensuite :</p>
        ${f.offres.map((o) => `<p class="small" style="margin:4px 0">${dureeFr(o.duree)} · <b>${prixFr(o.prix)}</b></p>`).join("")}`
      : (!sec || !sec.reconnu ? `<div class="alert alert-warning" style="margin:4px 0 8px"><b>À savoir avant de payer</b> La formule ouvre tout de suite vos bulletins de visite. Les fiches des écoles s’ouvriront quand ${sec ? sec.seuil : 2} écoles vérifiées auront rejoint votre secteur.</div>` : "")
      + f.offres.map((o) => `<button class="btn ${o.duree >= 365 ? "btn-accent" : "btn-ghost"} btn-block" data-offre="${esc(o.id)}" style="margin-top:8px">${dureeFr(o.duree)} · ${prixFr(o.prix)}</button>`).join("") || `<p class="muted small">Formule bientôt disponible.</p>`}</section>
    <p class="muted small" style="margin:0 4px 18px">Si votre inspection prend la formule IEPP, votre impression est comprise. Paiement par Wave, Orange Money, MTN MoMo, Moov Money ou carte. Une question ? <a href="${waLien("Bonjour Fichéo, une question sur l’espace conseiller.")}" target="_blank" rel="noopener">WhatsApp</a></p>`);
  view.querySelectorAll("[data-offre]").forEach((b) => b.onclick = () => payerFormule("/api/secteur/formule", { offre: b.dataset.offre }, b, f.ouvert));
}

// ---------- Mon inspection ----------
function routeIepp(hash) {
  if (hash === "#/iepp") { renderIepp(); return true; }
  if (hash.startsWith("#/iepp/examens")) return routeExamens(hash);
  if (hash === "#/iepp/tableau") { renderIeppTableau(); return true; }
  if (hash === "#/iepp/formule") { renderFormuleIepp(); return true; }
  const s = hash.match(/^#\/iepp\/secteur\/(is_[a-f0-9]{20})$/);
  if (s) { renderIeppSecteur(s[1]); return true; }
  const e = hash.match(/^#\/iepp\/ecole\/(rs_[a-f0-9]{20})\/(tableau|fiche\/([1-4]|bilan|fin|effectifs))$/);
  if (e) {
    choisirCtx({ base: `#/iepp/ecole/${e[1]}`, api: `/api/iepp/ecoles/${e[1]}/tableau`, retour: "Mon inspection", retourHref: "#/iepp/tableau", cle: ":iepp:" + e[1] });
    if (e[2] === "tableau") renderTableau(); else renderFicheEcole(e[3]);
    return true;
  }
  return false;
}
const carteExamensIepp = () => `<a class="card class-card espace" href="#/iepp/examens" id="carteExamens" style="margin-top:14px"><span class="badge orange">${ic("clip")}</span>
  <span class="grow"><b>Examens et concours</b><span class="muted small" style="display:block">Effectifs par classe et par école, évaluations, CEPE : les situations du service.</span></span>${ic("chev", "ic chev")}</a>`;
const teteIepp = (href = "#/", nom = "Accueil") => `<a href="${href}" class="btn btn-text back">${ic("back")} ${nom}</a>`;
async function renderIepp() {
  const page = (h, corps) => setView(`${teteIepp()}<div class="page-head"><div><h1>${h}</h1></div></div>${corps}`);
  if (profilDe(state.user) !== "inspection") {
    page("Mon inspection", `<div class="card"><p class="small">Cette page est réservée à l’inspection (IEPP). Si vous en faites partie, changez votre profil dans <a href="#/compte">Mon compte</a>.</p></div>`);
    return;
  }
  if (!navigator.onLine) { page("Mon inspection", `<div class="alert alert-info">${MSG_HORS_LIGNE_IEPP}</div>`); return; }
  setView(`${teteIepp()}<div class="spinner" aria-label="Chargement"></div>`);
  let r;
  try { r = await api("/api/iepp"); }
  catch (e) { if (location.hash === "#/iepp") page("Mon inspection", `<div class="alert alert-error">${esc(e.message || "Vérifiez votre connexion puis réessayez.")}</div>`); return; }
  if (location.hash !== "#/iepp") return;
  dessinerIepp(r);
}
const etatOuverture = (i, inspecteur) => i.ouverte === "iepp" ? `<div class="alert alert-success"><b>Formule IEPP jusqu’au ${jourFr(i.accesJusqua)}</b> Toute l’équipe voit les chiffres ; les conseillers des secteurs rattachés impriment sans payer.</div>`
  : i.ouverte === "essai" ? `<div class="alert alert-info"><b>Essai gratuit de l’inspecteur</b> Les chiffres sont ouverts pendant l’essai.${inspecteur ? " Ensuite, la formule IEPP les garde ouverts." : ""}</div>`
  : `<div class="alert alert-warning"><b>Chiffres fermés</b> ${inspecteur ? "Choisissez la formule IEPP pour ouvrir les chiffres de la circonscription à toute l’équipe." : "L’inspecteur doit renouveler la formule de l’inspection."}</div>`;
function formIepp(i) {
  const u = state.user;
  return `<form class="card" id="formIepp" novalidate><b class="card-t">${i ? "Modifier l’inspection" : "Je suis l’inspecteur : créer l’inspection"}</b>
    <label class="field" id="i-nom" style="margin-top:10px"><span>Inspection (IEPP)</span><input class="input" name="nom" maxlength="60" placeholder="Ex. Divo 3" value="${esc(i ? i.nom : u.iepp || "")}"><small class="err" hidden></small></label>
    <label class="field" id="i-drena"><span>DRENA</span><input class="input" name="drena" maxlength="60" placeholder="Ex. Divo" value="${esc(i ? i.drena : u.drena || "")}"><small class="err" hidden></small></label>
    <button class="btn ${i ? "btn-primary btn-sm" : "btn-accent btn-block"}" type="submit">${i ? "Enregistrer" : "Créer l’inspection"}</button></form>`;
}
function brancherFormIepp(creer) {
  const f = $("#formIepp");
  if (!f) return;
  f.onsubmit = async (ev) => {
    ev.preventDefault();
    const b = $("button[type=submit]", f); b.disabled = true;
    try {
      const r = await api("/api/iepp", { method: creer ? "POST" : "PUT", body: JSON.stringify({ nom: f.nom.value, drena: f.drena.value }) });
      toast(creer ? "Votre inspection est créée. Partagez son code avec votre équipe et vos conseillers." : "Inspection enregistrée.");
      dessinerIepp(r);
    } catch (e) {
      ["nom", "drena"].forEach((k) => { const box = $("#i-" + k), m = (e.erreurs || {})[k]; box.classList.toggle("field-err", !!m); $(".err", box).hidden = !m; $(".err", box).textContent = m || ""; });
      toast(e.message || "Vérifiez votre connexion puis réessayez."); b.disabled = false;
    }
  };
}
function dessinerIepp(r) {
  const i = r.iepp, a = r.adhesion;
  const titre = (h, sous = "") => `${teteIepp()}<div class="page-head"><div><p class="muted">Mon inspection</p><h1>${h}</h1>${sous}</div></div>`;
  // Ni inspection ni demande : créer (inspecteur) ou rejoindre (équipe)
  if (!r.inspecteur && !a) {
    setView(`${titre("Mon inspection", `<p class="muted">L’inspecteur crée l’inspection ; son équipe et les conseillers pédagogiques la rejoignent avec son code. Seulement des chiffres : jamais le nom ni la note d’un élève.</p>`)}
      <div class="card" id="rejoindreIepp"><b class="card-t">Je fais partie de l’équipe : rejoindre l’inspection</b>
        <label class="field" style="margin-top:10px"><span>Code de l’inspection</span><input class="input num" id="codeRejIepp" maxlength="12" autocapitalize="characters" autocomplete="off" placeholder="IP-XXXXXX"></label>
        <label class="field" id="f-role"><span>Ma fonction</span><select class="input" id="roleIepp"><option value="">Choisissez…</option>${r.roles.map((x) => `<option value="${esc(x.k)}">${esc(x.nom)}</option>`).join("")}</select><small class="err" hidden></small></label>
        <small class="err" id="rejIeppErr" hidden></small>
        <button class="btn btn-primary btn-block" id="envoyerRejIepp">Demander à rejoindre</button>
        <p class="muted small" style="margin-top:8px">Conseiller pédagogique ? Gardez le profil « Conseiller pédagogique » et rattachez votre secteur dans Mon secteur.</p></div>
      ${formIepp(null)}`);
    brancherFormIepp(true);
    $("#envoyerRejIepp").onclick = async () => {
      const b = $("#envoyerRejIepp"), err = $("#rejIeppErr"); err.hidden = true; b.disabled = true;
      try { dessinerIepp(await api("/api/iepp/rejoindre", { method: "POST", body: JSON.stringify({ code: $("#codeRejIepp").value, role: $("#roleIepp").value }) })); toast("Demande envoyée à l’inspecteur."); }
      catch (e) { err.textContent = e.message || "Vérifiez votre connexion puis réessayez."; err.hidden = false; b.disabled = false; }
    };
    return;
  }
  // Membre de l'équipe (demande ou accepté)
  if (!r.inspecteur) {
    setView(`${titre(`Inspection ${esc(a.iepp.nom)}`, `<p class="muted small">${esc(a.roleNom)}${a.iepp.inspecteur ? ` · Inspecteur : ${esc(a.iepp.inspecteur)}` : ""}</p>`)}
      ${a.statut !== "accepte" ? `<div class="alert alert-info"><b>Demande envoyée</b> En attente de l’accord de l’inspecteur.</div>`
        : `${etatOuverture(i, false)}${i.ouverte ? `<a class="btn btn-accent btn-block" href="#/iepp/tableau" id="ouvrirTableauIepp">${ic("chart")} Tableau de la circonscription</a>` : ""}
          ${i.ouverte && r.examens ? carteExamensIepp() : ""}
          <div class="card" style="margin-top:14px"><b class="card-t">Secteurs (<span class="num">${i.secteurs.length}</span>)</b>${i.secteurs.map((x) => `<p class="small" style="margin-top:6px">Secteur ${esc(x.nom)}${x.conseiller ? ` · ${esc(x.conseiller)}` : ""}</p>`).join("") || `<p class="muted small" style="margin-top:6px">Aucun secteur rattaché pour l’instant.</p>`}</div>`}
      <div class="card"><button class="btn btn-text btn-sm danger" id="quitterIeppMembre" style="padding:0">${a.statut === "accepte" ? "Quitter l’inspection" : "Annuler la demande"}</button></div>`);
    $("#quitterIeppMembre").onclick = async () => {
      if (!confirm("Quitter l’inspection ?")) return;
      try { dessinerIepp(await api("/api/iepp/quitter", { method: "POST" })); toast("C’est fait."); } catch (e) { toast(e.message || "Vérifiez votre connexion puis réessayez."); }
    };
    return;
  }
  // L'inspecteur
  // Message de l'inspecteur à ses conseillers et à son équipe (demande du propriétaire, 25/12/2026 : même ton que le message du directeur)
  const message = `Bonjour chers collaborateurs 👋 L’inspection ${i.nom} utilise maintenant Fichéo, l’application des écoles primaires : les enseignants y préparent leurs fiches de leçon et leurs fiches PNAPAS, tiennent le registre d’appel, les notes, les moyennes et les bulletins ; les directeurs suivent leur école ; les conseillers suivent les écoles de leur secteur. Tout sur le téléphone, même sans réseau.

En tant que votre inspecteur, je vous recommande Fichéo : il va alléger notre travail et nous aider à mieux suivre nos écoles. Je compte sur chacun de vous pour nous rejoindre dès aujourd’hui.

Pour nous rejoindre :
1. Ouvrez Fichéo : ${location.origin}/app/ et connectez-vous avec votre compte Google.
2. Conseillers pédagogiques : ouvrez « Mon secteur », puis « Inspection », et tapez le code ci-dessous.
3. Équipe de l’inspection : choisissez le profil « Inspection (IEPP) », ouvrez « Mon inspection » et tapez le même code avec votre fonction.
Je valide votre demande.

Code de l’inspection : ${i.code}`;
  const ligneSect = (x, demande) => `<div class="lst membre"><div class="grow"><b>Secteur ${esc(x.nom)}</b><div class="muted small">${esc([x.conseiller && "Conseiller : " + x.conseiller, x.iepp && "IEPP " + x.iepp].filter(Boolean).join(" · "))}</div></div>
    ${demande ? `<button class="btn btn-primary btn-sm" data-i-act="secteurs/${esc(x.id)}/accepter">Accepter</button><button class="btn btn-ghost btn-sm" data-i-act="secteurs/${esc(x.id)}/refuser" data-conf="Refuser la demande du secteur ${esc(x.nom)} ?">Refuser</button>`
      : `<div class="sect-actions">${i.ouverte ? `<a class="btn btn-primary btn-sm" href="#/iepp/secteur/${esc(x.id)}">Écoles</a>` : ""}<button class="btn btn-text btn-sm danger" data-i-act="secteurs/${esc(x.id)}/retirer" data-conf="Retirer le secteur ${esc(x.nom)} de l’inspection ?">Retirer</button></div>`}</div>`;
  const ligneMembre = (x, demande) => `<div class="lst membre"><div class="grow"><b>${esc(x.nom)}</b><div class="muted small">${esc(x.roleNom)}</div></div>
    ${demande ? `<button class="btn btn-primary btn-sm" data-i-act="membres/${esc(x.id)}/accepter">Accepter</button><button class="btn btn-ghost btn-sm" data-i-act="membres/${esc(x.id)}/refuser" data-conf="Refuser la demande de ${esc(x.nom)} ?">Refuser</button>`
      : `<button class="btn btn-text btn-sm danger" data-i-act="membres/${esc(x.id)}/retirer" data-conf="Retirer ${esc(x.nom)} de l’équipe ?">Retirer</button>`}</div>`;
  setView(`${titre(`Inspection ${esc(i.nom)}`, `<p class="muted small">${i.drena ? "DRENA " + esc(i.drena) + " · " : ""}Chef de circonscription</p>`)}
    ${etatOuverture(i, true)}
    ${i.ouverte ? `<a class="btn btn-accent btn-block" href="#/iepp/tableau" id="ouvrirTableauIepp">${ic("chart")} Tableau de la circonscription</a>${carteExamensIepp()}` : ""}
    <a class="card class-card espace" href="#/iepp/formule" id="carteFormuleIepp" style="margin-top:14px"><span class="badge mango">${ic("print")}</span>
      <span class="grow"><b>Formule IEPP</b><span class="muted small" style="display:block">Au mois ou à l’année. Moins chère quand vos classes sont couvertes.</span></span>${ic("chev", "ic chev")}</a>
    <div class="card"><b class="card-t">Code de l’inspection</b>
      <p class="muted small" style="margin:6px 0 10px">Les conseillers pédagogiques rattachent leur secteur avec ce code (Mon secteur) ; votre équipe (conseiller principal, intendance, conseillers extrascolaires, services) rejoint l’inspection avec ce code et sa fonction. Vous acceptez chaque demande ici.</p>
      <div class="code-ecole num" id="codeIeppInsp">${esc(i.code)}</div>
      <a class="btn btn-block wa" href="https://wa.me/?text=${encodeURIComponent(message)}" target="_blank" rel="noopener" style="margin-top:10px">${ic("wa")} Envoyer le code sur WhatsApp</a>
      <button class="btn btn-text btn-sm" id="nouveauCodeIepp" style="padding:0;margin-top:10px">Changer le code</button></div>
    ${i.demandesSecteurs.length ? `<div class="card"><b class="card-t">Secteurs en attente (<span class="num">${i.demandesSecteurs.length}</span>)</b><p class="muted small" style="margin:6px 0">N’acceptez que les secteurs de votre circonscription.</p>${i.demandesSecteurs.map((x) => ligneSect(x, true)).join("")}</div>` : ""}
    <div class="card"><b class="card-t">Secteurs (<span class="num">${i.secteurs.length}</span>)</b>${i.secteurs.map((x) => ligneSect(x, false)).join("") || `<p class="muted small" style="margin-top:6px">Aucun secteur pour l’instant. Envoyez le code à vos conseillers pédagogiques.</p>`}</div>
    ${i.demandes.length ? `<div class="card"><b class="card-t">Équipe : demandes (<span class="num">${i.demandes.length}</span>)</b><p class="muted small" style="margin:6px 0">N’acceptez que les membres de votre inspection.</p>${i.demandes.map((x) => ligneMembre(x, true)).join("")}</div>` : ""}
    <div class="card"><b class="card-t">Équipe de l’inspection (<span class="num">${i.membres.length}</span>)</b>${i.membres.map((x) => ligneMembre(x, false)).join("") || `<p class="muted small" style="margin-top:6px">Personne pour l’instant. Envoyez le code à votre équipe.</p>`}
      <p class="muted small" style="margin-top:8px">Chaque membre voit les mêmes chiffres que vous, sans nom ni note d’élève. Le service examens et concours (${r.maxExamens} personnes au plus) a en plus son espace : effectifs par école, évaluations et CEPE.</p></div>
    ${formIepp(i)}
    <div class="card"><b class="card-t">Fermer l’inspection</b>
      <p class="muted small" style="margin:6px 0 10px">L’équipe et les secteurs sont retirés et le code ne marche plus. Les secteurs, les écoles et leurs classes ne sont pas touchés.</p>
      <button class="btn btn-text btn-sm danger" id="fermerIepp" style="padding:0">Fermer l’inspection</button>
      <div id="zoneFermerIepp" hidden><label class="field" style="margin-top:10px"><span>Pour confirmer, tapez FERMER</span><input class="input" id="confFermerIepp" autocomplete="off" autocapitalize="characters"></label>
        <button class="btn btn-danger btn-block" id="confirmerFermerIepp" disabled>Fermer définitivement</button></div></div>`);
  brancherFormIepp(false);
  view.querySelectorAll("[data-i-act]").forEach((b) => b.onclick = async () => {
    if (b.dataset.conf && !confirm(b.dataset.conf)) return;
    b.disabled = true;
    try { dessinerIepp(await api(`/api/iepp/${b.dataset.iAct}`, { method: "POST" })); toast("C’est fait."); }
    catch (e) { toast(e.message || "Vérifiez votre connexion puis réessayez."); b.disabled = false; }
  });
  $("#nouveauCodeIepp").onclick = async () => {
    if (!confirm("Changer le code ? L’ancien ne marchera plus. L’équipe et les secteurs déjà acceptés restent.")) return;
    try { dessinerIepp(await api("/api/iepp/code", { method: "POST" })); toast("Nouveau code créé."); } catch (e) { toast(e.message || "Vérifiez votre connexion puis réessayez."); }
  };
  $("#fermerIepp").onclick = () => { $("#zoneFermerIepp").hidden = false; $("#confFermerIepp").focus(); };
  $("#confFermerIepp").oninput = (ev) => { $("#confirmerFermerIepp").disabled = ev.target.value.trim().toUpperCase() !== "FERMER"; };
  $("#confirmerFermerIepp").onclick = async () => {
    $("#confirmerFermerIepp").disabled = true;
    try { dessinerIepp(await api("/api/iepp", { method: "DELETE", body: JSON.stringify({ confirmation: $("#confFermerIepp").value }) })); toast("L’inspection est fermée."); }
    catch (e) { toast(e.message || "Vérifiez votre connexion puis réessayez."); $("#confirmerFermerIepp").disabled = false; }
  };
}

// ---------- Tableau de la circonscription ----------
const tuileIepp = (titre, valeur, sous) => `<div class="tb-tuile"><span class="muted small">${titre}</span><b class="num">${valeur}</b>${sous ? `<span class="muted small">${sous}</span>` : ""}</div>`;
async function chargerIepp(url, ici, retour) {
  if (!navigator.onLine) { setView(`${retour}<div class="alert alert-info">${MSG_HORS_LIGNE_IEPP}</div>`); return null; }
  setView(`${retour}<div class="spinner" aria-label="Chargement"></div>`);
  try { const r = await api(url); return location.hash === ici ? r : null; }
  catch (e) {
    if (location.hash === ici) setView(`${retour}<div class="alert ${e.status === 403 ? "alert-info" : "alert-error"}">${esc(e.message || "Vérifiez votre connexion puis réessayez.")}</div>
      ${e.formule ? `<a class="btn btn-accent btn-block" href="#/iepp/formule">Formule IEPP</a>` : ""}`);
    return null;
  }
}
async function renderIeppTableau() {
  const retour = teteIepp("#/iepp", "Mon inspection");
  const t = await chargerIepp("/api/iepp/tableau", "#/iepp/tableau", retour);
  if (!t) return;
  const T = t.total;
  setView(`${retour}<div class="page-head"><div><p class="muted">Inspection ${esc(t.etablissement.nom)}</p><h1>Tableau de la circonscription</h1></div></div>
    <p class="muted small" style="margin:-6px 4px 14px">Année ${esc(t.annee)}. Écoles vérifiées des secteurs rattachés. Aucun nom d’élève.</p>
    <div class="tb-tuiles tb-tuiles-2">${tuileIepp("Secteurs", T.secteurs)}${tuileIepp("Écoles", T.ecoles)}${tuileIepp("Classes", T.classes, `${tauxFr(T.couvertes, T.classes)} avec une formule`)}${tuileIepp("Élèves", T.effectif.T, `${T.effectif.G} garçons · ${T.effectif.F} filles`)}</div>
    <div class="card"><b class="card-t">Effectifs par niveau</b>
      <div class="defile"><table class="tb"><thead><tr><th>Niveau</th><th>G</th><th>F</th><th>Total</th></tr></thead><tbody>
      ${NIVEAUX.map((n) => `<tr><td>${n}</td><td class="num">${T.niveaux[n].G}</td><td class="num">${T.niveaux[n].F}</td><td class="num">${T.niveaux[n].T}</td></tr>`).join("")}
      <tr class="tot"><td>Circonscription</td><td class="num">${T.effectif.G}</td><td class="num">${T.effectif.F}</td><td class="num">${T.effectif.T}</td></tr></tbody></table></div></div>
    <div class="card"><b class="card-t">Par secteur</b>
      ${t.secteurs.map((s) => `<a class="lst membre" href="#/iepp/secteur/${esc(s.id)}"><div class="grow"><b>Secteur ${esc(s.nom)}</b>
          <div class="muted small">${s.conseiller ? esc(s.conseiller) + " · " : ""}${s.reconnu ? `${pluriel(s.ecoles, "école vérifiée", "écoles vérifiées")} sur ${s.ecolesInscrites}` : "secteur pas encore reconnu (2 écoles vérifiées)"}</div>
          <div class="small">${pluriel(s.classes, "classe")} · ${pluriel(s.effectif.T, "élève")} · ${tauxFr(s.couvertes, s.classes)} avec une formule</div></div>${ic("chev", "ic chev")}</a>`).join("")
        || `<p class="muted small" style="margin-top:6px">Aucun secteur rattaché pour l’instant.</p>`}</div>`);
}
async function renderIeppSecteur(id) {
  const retour = teteIepp("#/iepp/tableau", "Circonscription"), ici = `#/iepp/secteur/${id}`;
  const s = await chargerIepp(`/api/iepp/secteurs/${id}/synthese`, ici, retour);
  if (!s) return;
  const T = s.total;
  setView(`${retour}<div class="page-head"><div><p class="muted">Inspection ${esc(s.etablissement.nom)}</p><h1>Secteur ${esc(s.nom)}</h1>${s.conseiller ? `<p class="muted small">Conseiller : ${esc(s.conseiller)}</p>` : ""}</div></div>
    ${s.reconnu ? "" : `<div class="alert alert-info">Les chiffres des écoles s’ouvrent quand 2 écoles vérifiées ont rejoint le secteur.</div>`}
    <div class="tb-tuiles">${tuileIepp("Écoles", T.ecoles)}${tuileIepp("Classes", T.classes, `${tauxFr(T.couvertes, T.classes)} avec une formule`)}${tuileIepp("Élèves", T.effectif.T, `${T.effectif.G} garçons · ${T.effectif.F} filles`)}</div>
    <div class="card"><b class="card-t">Écoles (<span class="num">${s.ecoles.length}</span>)</b>
      ${s.ecoles.map((e) => `<div class="lst membre"><div class="grow"><b>${esc(e.nom)}</b>
          ${e.verifiee ? `<div class="small">${pluriel(e.classes, "classe")} · ${pluriel(e.effectif.T, "élève")}${e.derniere ? ` · Éval. ${e.derniere.k} : <b>${tauxFr(e.derniere.admis, e.derniere.presents)}</b> d’admis` : ""}</div>` : `<div class="muted small">École pas encore vérifiée</div>`}</div>
        ${e.verifiee ? `<a class="btn btn-primary btn-sm" href="#/iepp/ecole/${esc(e.id)}/tableau">Tableau</a>` : ""}</div>`).join("") || `<p class="muted small" style="margin-top:6px">Aucune école dans ce secteur.</p>`}</div>`);
}

// ---------- Formule IEPP (l'inspecteur) ----------
async function renderFormuleIepp() {
  const retour = teteIepp("#/iepp", "Mon inspection");
  const f = await chargerIepp("/api/iepp/formule", "#/iepp/formule", retour);
  if (!f) return;
  const c = f.couverture, palier = f.paliers.find((p) => c.taux != null && c.taux >= p.des);
  const paliers = [...f.paliers].reverse().map((p) => `${Math.round(p.des * 100)} % des classes : −${Math.round((1 - p.facteur) * 100)} %`).join(" · ");
  setView(`${retour}<div class="page-head"><div><h1>Formule IEPP</h1><p class="muted">Toute l’équipe de l’inspection voit les chiffres de la circonscription, et les conseillers des secteurs rattachés impriment sans payer.</p></div></div>
    ${f.ouverte === "iepp" ? `<div class="alert alert-success"><b>Formule en cours jusqu’au ${jourFr(f.accesJusqua)}</b> Un nouveau paiement s’ajoute à la fin de la formule en cours.</div>`
      : f.ouverte === "essai" ? `<div class="alert alert-info"><b>Essai gratuit en cours</b> Choisissez une formule pour garder les chiffres ouverts après l’essai.</div>` : ""}
    ${f.modeTest ? `<div class="alert alert-info">Paiement en mode test.</div>` : ""}
    <section class="card"><b class="card-t">Classes couvertes dans votre circonscription</b>
      <p class="tb-grand"><b class="num">${tauxFr(c.couvertes, c.classes)}</b></p>
      <p class="small">${pluriel(c.couvertes, "classe")} sur ${c.classes} ont une formule (année scolaire de l’enseignant ou formule école).</p>
      <p class="muted small" style="margin-top:6px">Plus vos écoles utilisent Fichéo, moins vous payez : ${paliers}.${palier ? ` <b class="txt-ok">Votre réduction : −${Math.round((1 - palier.facteur) * 100)} %.</b>` : ""}</p></section>
    <section class="card"><b class="card-t">Choisir la durée</b>
      ${f.offres.map((o) => `<button class="btn ${o.duree >= 365 ? "btn-accent" : "btn-ghost"} btn-block" data-offre="${esc(o.id)}" style="margin-top:8px">${dureeFr(o.duree)} · ${o.prix < o.prixBase ? `<s>${prixFr(o.prixBase)}</s> ` : ""}${prixFr(o.prix)}</button>`).join("") || `<p class="muted small">Formule bientôt disponible.</p>`}
      <p class="muted small" style="margin-top:8px">L’inspection travaille 12 mois sur 12 : la formule court à partir du paiement (30 jours ou 12 mois), pas jusqu’au 31 août.</p></section>
    <p class="muted small" style="margin:0 4px 18px">Paiement par Wave, Orange Money, MTN MoMo, Moov Money ou carte. Une question ? <a href="${waLien("Bonjour Fichéo, une question sur la formule IEPP.")}" target="_blank" rel="noopener">WhatsApp</a></p>`);
  view.querySelectorAll("[data-offre]").forEach((b) => b.onclick = () => payerFormule("/api/iepp/formule", { offre: b.dataset.offre }, b, f.ouvert));
}
