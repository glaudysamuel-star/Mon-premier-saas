// Fichéo — bulletins de visite de classe et d'inspection du conseiller pédagogique (version 3, étape 5, partie 2).
// Trois modèles (MODELES_CONSEILLER.md) : « Bulletin de visite de classe » (appréciations TB à Insf.),
// « Bulletin d’inspection pédagogique » (noté sur 100, par demi-point) et « Bulletin de visite de classe :
// développement de compétences » (TS à NA, recto-verso avec bilan). Le conseiller choisit le modèle.
// Le serveur vérifie tout (src/visites.js) ; le téléphone garde un brouillon tant que le bulletin n'est pas enregistré.
// Écrans : #/visites (liste), #/visites/nouvelle, #/visites/vi_… (bulletin), #/visites/vi_…/fiche (A4 à imprimer).

const VI_NOTES = ["TB", "B", "AB", "P", "INSF"];
const VI_LIB_NOTES = { TB: "TB", B: "B", AB: "AB", P: "P", INSF: "Insf." };
let viGrille = null; // grille du bulletin de visite envoyée par le serveur (rubriques et éléments, dans l'ordre du modèle)
let viModeles = null; // modèles envoyés par le serveur : { visite: {titre, grille}, inspection: {titre, grille, points} }
let viListe = null; // liste des bulletins (résumés)

function routeVisites(hash) {
  if (hash === "#/visites") { renderVisites(); return true; }
  if (hash === "#/visites/nouvelle") { renderVisite(null); return true; }
  const m = hash.match(/^#\/visites\/(vi_[a-f0-9]{20})(\/fiche)?$/);
  if (m) { if (m[2]) renderFicheVisite(m[1]); else renderVisite(m[1]); return true; }
  return false;
}

const viTete = (href = "#/secteur", txt = "Mon secteur") => `<a href="${href}" class="btn btn-text back">${ic("back")} ${txt}</a>`;
const viDateFr = (j) => (j && /^\d{4}-\d{2}-\d{2}$/.test(j) ? j.split("-").reverse().join("/") : "");
const viAnnee = (j) => { const d = j ? new Date(j + "T12:00:00") : new Date(); const y = d.getMonth() >= 7 ? d.getFullYear() : d.getFullYear() - 1; return `${y}-${y + 1}`; };
const viAujourdhui = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const viInsp = (d) => d && d.modele === "inspection";
const viComp = (d) => d && d.modele === "competences";
const VI_TITRES = { visite: "Bulletin de visite de classe", inspection: "Bulletin d’inspection pédagogique", competences: "Bulletin de visite de classe : développement de compétences" };
const VI_TYPES = { visite: "Visite", inspection: "Inspection", competences: "Compétences" };
const viGrilleDe = (d) => (viModeles?.[d.modele]?.grille || (d.modele === "visite" ? viGrille : null)) || [];
const viNotesDe = (d) => (viComp(d) ? viModeles?.competences?.notes || [] : VI_NOTES);
const viTitre = (d) => VI_TITRES[d.modele] || VI_TITRES.visite;
const viNomComplet = (d) => [d.enseignant.nom, d.enseignant.prenoms].map((x) => (x || "").trim()).filter(Boolean).join(" ");
const viNb = (x) => String(x).replace(".", ",");
// Total d'un bulletin d'inspection : par rubrique et sur 100
function viTotaux(d) {
  const rub = viGrilleDe(d).map((r) => { const max = r.elements.reduce((s, e) => s + e[2], 0);
    const pts = r.elements.reduce((s, [k]) => s + (typeof d.grille[k] === "number" ? d.grille[k] : 0), 0);
    return { k: r.k, max, pts, notes: r.elements.filter(([k]) => typeof d.grille[k] === "number").length, n: r.elements.length }; });
  return { rub, total: rub.reduce((s, r) => s + r.pts, 0), max: rub.reduce((s, r) => s + r.max, 0) };
}
const viCleBrouillon = (id) => `ficheo:visite:${state.user?.id}:${id || "nouvelle"}`;

async function viChargerListe() {
  const r = await api("/api/secteur/visites");
  viGrille = r.grille; viModeles = r.modeles || null; viListe = r.visites;
  return r;
}
function viReserve() {
  if (profilDe(state.user) === "conseiller") return false;
  setView(`${viTete("#/", "Accueil")}<div class="page-head"><div><h1>Bulletins de visite et d’inspection</h1></div></div><div class="card"><p class="small">Cette page est réservée aux conseillers pédagogiques. Si vous êtes conseiller, changez votre profil dans <a href="#/compte">Mon compte</a>.</p></div>`);
  return true;
}

// ---------- Liste ----------
async function renderVisites() {
  document.body.classList.remove("print-mode");
  if (viReserve()) return;
  if (!navigator.onLine) { setView(`${viTete()}<div class="page-head"><div><h1>Bulletins de visite et d’inspection</h1></div></div><div class="alert alert-info">Connectez-vous à internet pour voir vos bulletins.</div>`); return; }
  setView(`${viTete()}<div class="spinner" aria-label="Chargement"></div>`);
  try { await viChargerListe(); }
  catch (e) { if (location.hash === "#/visites") setView(`${viTete()}<div class="alert alert-error">${esc(e.message || "Impossible d’afficher vos bulletins. Réessayez.")}</div>`); return; }
  if (location.hash !== "#/visites") return;
  const brouillon = localStorage.getItem(viCleBrouillon(null));
  setView(`${viTete()}<div class="page-head"><div><p class="muted">Mon secteur</p><h1>Bulletins de visite et d’inspection</h1>
      <p class="muted small">Sur les modèles de l’inspection. Remplis sur le téléphone, imprimés en A4. Vous seul les voyez.</p></div></div>
    <a class="btn btn-accent btn-block" href="#/visites/nouvelle" id="nouvelleVisite">${ic("plus")} ${brouillon ? "Reprendre le bulletin commencé" : "Nouveau bulletin"}</a>
    <div class="card" style="margin-top:14px"><b class="card-t">Mes bulletins (<span class="num">${viListe.length}</span>)</b>
      ${viListe.length ? viListe.map((v) => `<a class="lst membre vi-ligne" href="#/visites/${esc(v.id)}"><div class="grow"><b>${esc(v.enseignant)}</b>
          <div class="muted small">${VI_TYPES[v.modele] || "Visite"} · ${esc([v.classe, v.ecole].filter(Boolean).join(" · "))}</div></div><span class="num small">${esc(viDateFr(v.date))}</span>${ic("chev", "ic chev")}</a>`).join("")
        : `<p class="muted small" style="margin-top:6px">Aucun bulletin pour l’instant. Touchez « Nouveau bulletin » le jour de votre visite.</p>`}</div>`);
}

// ---------- Bulletin (formulaire) ----------
function viVide(modele = "visite") {
  const u = state.user || {};
  return { modele, numero: "", coordonnees: "", annee: viAnnee(), drena: u.drena || "", iepp: u.iepp || "", rs: "",
    enseignant: { nom: "", prenoms: "", anciennete: "", pnapas: "", matricule: "", contacts: "", emploi: "", statut: "", priseService: "", diplome: "", derniereVisite: "" },
    ecole: { nom: "", secteur: u.secteur || "", statut: "", classe: "", profil: "", date: viAujourdhui(), effectif: null, filles: null, garcons: null, aspect: "", construction: "" },
    seance: { discipline: "", nature: "", semaine: "", theme: "", titre: "", seance: "", duree: "" }, grille: {}, bilan: viBilanVide(), appreciation: "" };
}
function viBilanVide() { return Object.fromEntries(["organisation", "animation", "evaluation"].map((k) => [k, { positifs: "", ameliorer: "", recommandations: "" }]));
}
async function renderVisite(id) {
  document.body.classList.remove("print-mode");
  if (viReserve()) return;
  const ici = location.hash;
  setView(`${viTete("#/visites", "Mes bulletins")}<div class="spinner" aria-label="Chargement"></div>`);
  let v = null, secteur = null;
  try {
    if (!viGrille || !viListe) await viChargerListe();
    if (id) v = (await api(`/api/secteur/visites/${id}`)).visite;
    secteur = (await api("/api/secteur").catch(() => ({}))).secteur || null;
  } catch (e) {
    if (location.hash === ici) setView(`${viTete("#/visites", "Mes bulletins")}<div class="alert alert-error">${esc(e.message || "Connectez-vous à internet puis réessayez.")}</div>`);
    return;
  }
  if (location.hash !== ici) return;
  // Brouillon gardé sur le téléphone (bulletin pas encore enregistré, ou modifié sans connexion)
  let b = null; try { b = JSON.parse(localStorage.getItem(viCleBrouillon(id)) || "null"); } catch {}
  const d = b || v || viVide();
  // Anciens bulletins et brouillons : champs ajoutés depuis
  d.modele = ["inspection", "competences"].includes(d.modele) ? d.modele : "visite";
  d.ecole.construction ??= ""; d.ecole.statut ??= ""; d.seance.seance ??= ""; d.coordonnees ??= "";
  d.enseignant.prenoms ??= ""; d.enseignant.anciennete ??= ""; d.enseignant.pnapas ??= "";
  d.bilan = { ...viBilanVide(), ...(d.bilan || {}) }; d.appreciation ??= "";
  if (!id && !b) {
    if (secteur) { d.drena = secteur.drena || d.drena; d.iepp = secteur.iepp || d.iepp; d.ecole.secteur = secteur.nom || d.ecole.secteur; }
    viNumero(d);
  }
  dessinerVisite(id, d, secteur, !!b);
}
// Numéro proposé : bulletins du même modèle cette année scolaire, plus un
function viNumero(d) { d.numero = String(viListe.filter((x) => (x.modele || "visite") === d.modele && viAnnee(x.date) === d.annee).length + 1); }
function dessinerVisite(id, d, secteur, avecBrouillon) {
  const val = (x) => esc(x == null ? "" : x);
  const champ = (k, lib, x, attrs = "") => `<label class="field" id="vf-${k.replace(/\./g, "-")}"><span>${lib}</span><input class="input" data-v="${k}" value="${val(x)}" ${attrs}><small class="err" hidden></small></label>`;
  const radios = (k, lib, opts, x) => `<div class="field"><span>${lib}</span><div class="vi-choix">${opts.map(([o, t]) => `<button type="button" class="vi-opt${x === o ? " on" : ""}" data-r="${k}" data-o="${o}" aria-pressed="${x === o}">${t}</button>`).join("")}</div></div>`;
  const ecolesOk = secteur && secteur.etat && secteur.etat.reconnu ? secteur.ecoles.filter((e) => e.verifiee) : [];
  const insp = viInsp(d);
  const grille = insp
    ? viGrilleDe(d).map((r) => `<div class="vi-rub"><b class="vi-rub-t vi-rub-pts"><span>${esc(r.nom)}</span><span class="vi-sous num" data-sous="${r.k}"></span></b>
      ${r.elements.map(([k, lib, max]) => `<div class="vi-el"><span>${esc(lib)} <small class="muted num">(sur ${max})</small></span><div class="vi-pts" role="group" aria-label="${esc(lib)}" style="--n:${max + 2}">
        ${Array.from({ length: max + 1 }, (_, i) => `<button type="button" data-p="${k}" data-i="${i}">${i}</button>`).join("")}<button type="button" class="vi-demi" data-p="${k}" data-i="demi" aria-label="Ajouter ou enlever un demi-point">+½</button></div></div>`).join("")}</div>`).join("")
    : viGrilleDe(d).map((r, i, t) => `${r.section && r.section !== t[i - 1]?.section ? `<p class="vi-section">${esc(r.section)}</p>` : ""}<div class="vi-rub">${r.nom || r.sous ? `<b class="vi-rub-t">${esc([r.nom, r.sous].filter(Boolean).join(" — "))}</b>` : ""}
      ${r.elements.map(([k, lib]) => `<div class="vi-el"><span>${esc(lib)}</span><div class="vi-notes" role="group" aria-label="${esc(lib)}" style="--n:${viNotesDe(d).length}">
        ${viNotesDe(d).map((n) => `<button type="button" class="${d.grille[k] === n ? "on" : ""}" data-g="${k}" data-n="${n}" aria-pressed="${d.grille[k] === n}">${VI_LIB_NOTES[n] || n}</button>`).join("")}</div></div>`).join("")}</div>`).join("");
  const comp = viComp(d);
  const bilan = comp ? `<div class="card"><b class="card-t">Bilan de la visite</b>
      ${[["organisation", "Organisation"], ["animation", "Animation"], ["evaluation", "Évaluation"]].map(([k, t]) => `<div class="vi-rub"><b class="vi-rub-t">${t}</b>
        ${[["positifs", "Aspects positifs"], ["ameliorer", "Aspects à améliorer / appui apporté"], ["recommandations", "Recommandations / suggestions"]].map(([c, l]) =>
          `<label class="field"><span>${l}</span><textarea class="input" data-v="bilan.${k}.${c}" maxlength="400" rows="2">${val(d.bilan[k][c])}</textarea></label>`).join("")}</div>`).join("")}
      <label class="field" style="margin-top:12px"><span>Appréciation générale</span><textarea class="input" data-v="appreciation" maxlength="600" rows="3">${val(d.appreciation)}</textarea></label></div>` : "";
  const choixModele = id ? "" : `<div class="card"><b class="card-t">Type de bulletin</b><div class="vi-choix" style="margin-top:8px">
      ${[["inspection", "Inspection (noté sur 100)"], ["competences", "Développement de compétences"], ["visite", "Visite de classe"]].map(([m, t]) =>
        `<button type="button" class="vi-opt${d.modele === m ? " on" : ""}" data-modele="${m}" aria-pressed="${d.modele === m}">${t}</button>`).join("")}</div></div>`;
  setView(`${viTete("#/visites", "Mes bulletins")}<div class="page-head"><div><p class="muted">${viTitre(d)}</p><h1>${id ? esc(d.enseignant.nom || "Bulletin") : "Nouveau bulletin"}</h1></div></div>
    ${avecBrouillon ? `<div class="alert alert-info">Brouillon gardé sur ce téléphone : touchez « Enregistrer » pour l’envoyer.</div>` : ""}
    ${choixModele}
    <form id="formVisite" novalidate>
    <div class="card"><b class="card-t">Classe ${insp ? "inspectée" : "visitée"}</b>
      ${ecolesOk.length ? `<p class="muted small" style="margin:6px 0 8px">Choisissez l’école et la classe : le nom du maître et l’effectif se remplissent tout seuls.</p>
        <label class="field"><span>École du secteur</span><select class="input" id="viEcole"><option value="">Choisir…</option>${ecolesOk.map((e) => `<option value="${esc(e.id)}" ${d.rs === e.id ? "selected" : ""}>${esc(e.nom)}</option>`).join("")}</select></label>
        <label class="field" id="viClasseBox" hidden><span>Classe</span><select class="input" id="viClasse"></select></label>`
        : `<p class="muted small" style="margin:6px 0 8px">Remplissez à la main. Quand votre secteur est reconnu (2 écoles vérifiées), l’école, la classe, le maître et l’effectif se remplissent tout seuls.</p>`}
      ${champ("ecole.date", insp ? "Date de l’inspection" : "Date de la visite", d.ecole.date, `type="date"`)}
      ${champ("numero", `Bulletin N° (année ${esc(d.annee)})`, d.numero, `inputmode="numeric" maxlength="20"`)}
      ${insp ? champ("coordonnees", "Coordonnées de l’inspection (BP, téléphone) — facultatif", d.coordonnees, `maxlength="120"`) : ""}</div>
    <div class="card"><b class="card-t">${comp ? "Enseignant visité" : "I. Identification de l’enseignant"}</b>
      ${comp ? champ("enseignant.nom", "Nom", d.enseignant.nom, `maxlength="80" autocapitalize="characters"`) + champ("enseignant.prenoms", "Prénoms", d.enseignant.prenoms, `maxlength="80"`)
        : champ("enseignant.nom", "Nom et prénoms", d.enseignant.nom, `maxlength="80" autocapitalize="characters"`)}
      ${champ("enseignant.matricule", "Matricule", d.enseignant.matricule, `maxlength="20"`)}
      ${champ("enseignant.contacts", "Contact(s)", d.enseignant.contacts, `maxlength="60" inputmode="tel"`)}
      ${radios("enseignant.emploi", "Emploi", [["ordinaire", "Instituteur ordinaire"], ["adjoint", "Instituteur adjoint"], ["autre", "Autre"]], d.enseignant.emploi)}
      ${radios("enseignant.statut", "Statut", [["fonctionnaire", "Fonctionnaire"], ["contrat", "Contrat part."]], d.enseignant.statut)}
      ${comp ? champ("enseignant.anciennete", "Ancienneté", d.enseignant.anciennete, `maxlength="20"`) + radios("enseignant.pnapas", "Formation PNAPAS", [["oui", "Oui"], ["non", "Non"]], d.enseignant.pnapas)
        : champ("enseignant.priseService", insp ? "Date de 1re prise de service" : "1re prise de service", d.enseignant.priseService, `maxlength="40"`)
        + champ("enseignant.diplome", "Diplôme scolaire ou universitaire le plus élevé", d.enseignant.diplome, `maxlength="80"`)}
      ${champ("enseignant.derniereVisite", insp ? "Date de la dernière inspection" : "Date de la dernière visite de classe", d.enseignant.derniereVisite, `maxlength="40"`)}
      <p class="muted small" id="viDerniere" hidden></p></div>
    <div class="card"><b class="card-t">${comp ? "École et classe de l’enseignant" : `II. Identification de l’école${insp ? " et de la classe" : ""}`}</b>
      ${champ("ecole.nom", "École", d.ecole.nom, `maxlength="80"`)}
      ${champ("ecole.secteur", "Secteur", d.ecole.secteur, `maxlength="60"`)}
      ${comp ? radios("ecole.statut", "Statut de l’école", [["public", "Public"], ["prive", "Privé"]], d.ecole.statut) : ""}
      ${champ("ecole.classe", insp ? "Classe" : "Classe visitée", d.ecole.classe, `maxlength="40"`)}
      ${radios("ecole.profil", "Profil de la classe", comp ? [["simple", "Simple"], ["jumele", "Jumelée"], ["vacation", "Double vacation"], ["multigrade", "Multigrade"], ["flux", "Double-flux"]]
        : [["simple", "Simple"], ["jumele", "Jumelé"], ["multigrade", "Multigrade"]], d.ecole.profil)}
      <div class="vi-eff">${champ("ecole.effectif", "Effectif", d.ecole.effectif, `inputmode="numeric" maxlength="3"`)}${champ("ecole.filles", "F", d.ecole.filles, `inputmode="numeric" maxlength="3"`)}${champ("ecole.garcons", "G", d.ecole.garcons, `inputmode="numeric" maxlength="3"`)}</div>
      ${comp ? "" : insp ? champ("ecole.construction", "Type de construction de la salle de classe", d.ecole.construction, `maxlength="60"`)
        : `<label class="field"><span>Aspect physique de la classe</span><textarea class="input" data-v="ecole.aspect" maxlength="300" rows="2">${val(d.ecole.aspect)}</textarea></label>`}</div>
    <div class="card"><b class="card-t">La séance</b>
      ${champ("seance.discipline", "Discipline", d.seance.discipline, `maxlength="60"`)}
      ${comp ? "" : champ("seance.nature", insp ? "Nature de l’activité" : "Nature de la séance", d.seance.nature, `maxlength="60"`)}
      ${champ("seance.semaine", "Semaine", d.seance.semaine, `maxlength="20"`)}
      ${champ("seance.theme", "Thème", d.seance.theme, `maxlength="120"`)}
      ${champ("seance.titre", comp ? "Leçon" : "Titre de la leçon", d.seance.titre, `maxlength="160"`)}
      ${insp || comp ? champ("seance.seance", comp ? "Séance" : "Titre de la séance", d.seance.seance, `maxlength="160"`) : ""}
      ${champ("seance.duree", "Durée", d.seance.duree, `maxlength="20"`)}</div>
    <div class="card"><b class="card-t">${comp ? "Éléments d’appréciation" : "III. Grille d’observation de cours"}</b>
      <p class="muted small" style="margin:6px 0 4px">${insp ? "Touchez la note de chaque élément. « +½ » ajoute ou enlève un demi-point. Touchez encore la note pour l’effacer."
        : comp ? "Touchez l’appréciation de chaque élément : TS et S (correctement appliqué), PS et INS (peu appliqué), INEX (pas appliqué), NA. Touchez encore pour effacer."
        : "Touchez l’appréciation de chaque élément : TB (très bien), B (bien), AB (assez bien), P (passable), Insf. (insuffisant). Touchez encore pour effacer."}</p>
      ${grille}${insp ? `<div class="vi-total" id="viTotal"></div>` : ""}</div>
    ${bilan}
    ${insp || comp ? "" : `<div class="alert alert-info small">La suite du modèle (page 2 : observations, conseils, signatures) sera ajoutée dès que Fichéo aura reçu le modèle complet.</div>`}
    <div class="vi-actions"><button class="btn btn-accent btn-block" type="submit" id="viEnregistrer">Enregistrer</button>
      ${id ? `<a class="btn btn-primary btn-block" href="#/visites/${esc(id)}/fiche" id="viImprimer">${ic("print")} Voir et imprimer le bulletin</a>` : ""}</div>
    </form>
    ${id ? `<div class="card"><b class="card-t">Supprimer ce bulletin</b><p class="muted small" style="margin:6px 0 10px">Il disparaît de votre compte. Une copie déjà imprimée n’est pas touchée.</p>
      <button class="btn btn-text btn-sm danger" id="viSupprimer" style="padding:0">Supprimer le bulletin</button></div>` : ""}`);
  brancherVisite(id, d, ecolesOk, secteur);
}
function brancherVisite(id, d, ecolesOk, secteurDe) {
  const f = $("#formVisite");
  const lire = (k) => k.split(".").reduce((o, x) => o[x], d);
  const ecrire = (k, x) => { const p = k.split("."), last = p.pop(); p.reduce((o, y) => o[y], d)[last] = x; };
  const garder = () => { try { localStorage.setItem(viCleBrouillon(id), JSON.stringify(d)); } catch {} };
  const num = (k) => ["ecole.effectif", "ecole.filles", "ecole.garcons"].includes(k);
  f.querySelectorAll("[data-v]").forEach((el) => el.addEventListener("input", () => {
    const k = el.dataset.v; let x = el.value;
    if (num(k)) { x = x.replace(/\D/g, "").slice(0, 3); if (el.value !== x) el.value = x; x = x === "" ? null : Number(x); }
    ecrire(k, x);
    if (k === "ecole.date") { const a = viAnnee(x); if (!id && a !== d.annee) { d.annee = a; viNumero(d); const n = f.querySelector('[data-v="numero"]'); if (n) n.value = d.numero; } else d.annee = a; }
    if (k === "enseignant.nom" || k === "enseignant.prenoms" || k === "ecole.date") majDerniere();
    garder();
  }));
  f.querySelectorAll("[data-r]").forEach((bt) => bt.onclick = () => {
    const k = bt.dataset.r, o = lire(k) === bt.dataset.o ? "" : bt.dataset.o;
    ecrire(k, o); garder();
    f.querySelectorAll(`[data-r="${k}"]`).forEach((x) => { const on = x.dataset.o === o; x.classList.toggle("on", on); x.setAttribute("aria-pressed", on); });
  });
  document.querySelectorAll("[data-modele]").forEach((bt) => bt.onclick = () => {
    if (bt.dataset.modele === d.modele) return;
    if (Object.keys(d.grille).length && !confirm("Changer de type de bulletin efface la grille déjà remplie. Continuer ?")) return;
    d.modele = bt.dataset.modele; d.grille = {}; viNumero(d); garder();
    dessinerVisite(id, d, secteurDe, !!$(".alert-info", $("#view")) && /Brouillon gardé/.test($("#view").textContent));
  });
  // Bulletin d'inspection : notes par élément (0 au maximum, demi-points avec « +½ »)
  const majPoints = () => {
    if (!viInsp(d)) return;
    for (const r of viGrilleDe(d)) for (const [k, , max] of r.elements) {
      const x = d.grille[k], ent = typeof x === "number" ? Math.floor(x) : null, demi = typeof x === "number" && x % 1 !== 0;
      f.querySelectorAll(`[data-p="${k}"]`).forEach((b) => {
        const on = b.dataset.i === "demi" ? demi : Number(b.dataset.i) === ent;
        b.classList.toggle("on", on); b.setAttribute("aria-pressed", on);
        if (b.dataset.i === "demi") b.disabled = ent === null || (ent >= max && !demi);
      });
    }
    const t = viTotaux(d);
    for (const r of t.rub) { const el = f.querySelector(`[data-sous="${r.k}"]`); if (el) el.textContent = `${viNb(r.pts)} / ${r.max}`; }
    const reste = t.rub.reduce((s, r) => s + r.n - r.notes, 0);
    $("#viTotal").innerHTML = `<div class="vi-total-l"><span>Total</span><b class="num">${viNb(t.total)} <small>/ ${t.max}</small></b></div>
      <p class="muted small">${reste ? `${reste} élément${reste > 1 ? "s" : ""} pas encore noté${reste > 1 ? "s" : ""}.` : "Tous les éléments sont notés."}</p>`;
  };
  f.querySelectorAll("[data-p]").forEach((bt) => bt.onclick = () => {
    const k = bt.dataset.p, x = d.grille[k];
    const max = viGrilleDe(d).flatMap((r) => r.elements).find((e) => e[0] === k)[2];
    let n;
    if (bt.dataset.i === "demi") { if (typeof x !== "number") return; n = x % 1 ? x - 0.5 : x + 0.5; if (n > max) return; }
    else { const i = Number(bt.dataset.i); n = typeof x === "number" && Math.floor(x) === i ? null : i; }
    if (n === null) delete d.grille[k]; else d.grille[k] = n;
    garder(); majPoints();
  });
  majPoints();
  f.querySelectorAll("[data-g]").forEach((bt) => bt.onclick = () => {
    const k = bt.dataset.g, n = d.grille[k] === bt.dataset.n ? null : bt.dataset.n;
    if (n) d.grille[k] = n; else delete d.grille[k];
    garder();
    f.querySelectorAll(`[data-g="${k}"]`).forEach((x) => { const on = x.dataset.n === n; x.classList.toggle("on", on); x.setAttribute("aria-pressed", on); });
  });
  const remplir = (k, x) => { ecrire(k, x); const el = f.querySelector(`[data-v="${k}"]`); if (el) el.value = x == null ? "" : x; };
  // Date de la dernière visite : le bulletin précédent du même enseignant (dans vos bulletins)
  function majDerniere() {
    const p = $("#viDerniere"), nom = viNomComplet(d).toLowerCase();
    const avant = nom ? (viListe || []).filter((x) => x.id !== id && (x.modele || "visite") === d.modele && x.enseignant.trim().toLowerCase() === nom && x.date < (d.ecole.date || "9999")).sort((a, b) => (a.date < b.date ? 1 : -1))[0] : null;
    if (!avant) { p.hidden = true; return; }
    p.hidden = false;
    p.innerHTML = `${viInsp(d) ? "Dernière inspection" : "Dernière visite"} dans vos bulletins : <b class="num">${esc(viDateFr(avant.date))}</b>. ${d.enseignant.derniereVisite ? "" : `<button type="button" class="btn btn-text btn-sm" id="viPrendre" style="padding:0">La reporter</button>`}`;
    const bt = $("#viPrendre"); if (bt) bt.onclick = () => { remplir("enseignant.derniereVisite", viDateFr(avant.date)); garder(); majDerniere(); };
  }
  majDerniere();
  // Pré-remplissage depuis le tableau de bord de l'école (chiffres seulement : maître et effectif de la classe)
  const selE = $("#viEcole"), selC = $("#viClasse");
  let classes = [];
  const chargerClasses = async (rs, garderChoix) => {
    $("#viClasseBox").hidden = true; classes = [];
    if (!rs) return;
    try {
      const t = await api(`/api/secteur/ecoles/${encodeURIComponent(rs)}/tableau?annee=${encodeURIComponent(d.annee)}`);
      classes = t.classes;
      if (!garderChoix) { d.rs = rs; remplir("ecole.nom", t.etablissement.nom || ""); if (t.etablissement.secteur) remplir("ecole.secteur", t.etablissement.secteur); garder(); }
      selC.innerHTML = `<option value="">${classes.length ? "Choisir…" : "Aucune classe partagée cette année"}</option>` + classes.map((c, i) => `<option value="${i}" ${garderChoix && c.classe === d.ecole.classe ? "selected" : ""}>${esc(c.classe)} · ${esc(c.enseignant)}</option>`).join("");
      $("#viClasseBox").hidden = false;
    } catch (e) { toast(e.message || "Connectez-vous à internet pour remplir depuis le tableau de bord."); }
  };
  if (selE) {
    selE.onchange = () => chargerClasses(selE.value, false);
    selC.onchange = () => {
      const c = classes[Number(selC.value)]; if (!c) return;
      remplir("ecole.classe", c.classe);
      if (viComp(d)) { const [n, ...pr] = String(c.enseignant).trim().split(/\s+/); remplir("enseignant.nom", n || ""); remplir("enseignant.prenoms", pr.join(" ")); }
      else remplir("enseignant.nom", c.enseignant);
      remplir("ecole.effectif", c.effectif.T); remplir("ecole.filles", c.effectif.F); remplir("ecole.garcons", c.effectif.G);
      garder(); majDerniere(); toast("École, classe, maître et effectif remplis.");
    };
    if (d.rs && ecolesOk.some((e) => e.id === d.rs)) chargerClasses(d.rs, true);
  }
  const montrer = (erreurs = {}) => {
    const lien = { date: "ecole-date", classe: "ecole-classe", nom: "enseignant-nom", effectifT: "ecole-effectif", effectifF: "ecole-filles", effectifG: "ecole-garcons" };
    for (const [k, idc] of Object.entries(lien)) { const box = $("#vf-" + idc); if (!box) continue; const e = $(".err", box);
      box.classList.toggle("field-err", !!erreurs[k]); e.hidden = !erreurs[k]; e.textContent = erreurs[k] || ""; }
    const premier = f.querySelector(".field-err"); if (premier) premier.scrollIntoView({ block: "center" });
  };
  f.onsubmit = async (ev) => {
    ev.preventDefault();
    if (!navigator.onLine) { garder(); toast("Pas de connexion : le bulletin est gardé sur ce téléphone. Touchez « Enregistrer » une fois connecté."); return; }
    const bt = $("#viEnregistrer"); bt.disabled = true;
    try {
      const r = await api(id ? `/api/secteur/visites/${id}` : "/api/secteur/visites", { method: id ? "PUT" : "POST", body: JSON.stringify(d) });
      localStorage.removeItem(viCleBrouillon(id));
      viListe = null;
      toast("Bulletin enregistré.");
      if (!id) location.hash = `#/visites/${r.visite.id}`; else { montrer(); bt.disabled = false; $(".alert-info")?.remove(); }
    } catch (e) { montrer(e.erreurs || {}); toast(e.message || "Vérifiez votre connexion puis réessayez."); bt.disabled = false; }
  };
  const sup = $("#viSupprimer");
  if (sup) sup.onclick = async () => {
    if (!confirm("Supprimer ce bulletin de visite ?")) return;
    try { await api(`/api/secteur/visites/${id}`, { method: "DELETE" }); localStorage.removeItem(viCleBrouillon(id)); viListe = null; toast("Bulletin supprimé."); location.hash = "#/visites"; }
    catch (e) { toast(e.message || "Vérifiez votre connexion puis réessayez."); }
  };
}

// ---------- Fiche A4 (modèle de l'inspection) ----------
async function renderFicheVisite(id) {
  if (viReserve()) return;
  const ici = location.hash, retour = viTete(`#/visites/${id}`, "Bulletin");
  setView(`${retour}<div class="spinner" aria-label="Chargement"></div>`);
  let v;
  try { if (!viGrille) await viChargerListe(); v = (await api(`/api/secteur/visites/${id}`)).visite; }
  catch (e) { if (location.hash === ici) setView(`${retour}<div class="alert alert-error">${esc(e.message || "Connectez-vous à internet puis réessayez.")}</div>`); return; }
  if (location.hash !== ici) return;
  // Un brouillon plus récent sur le téléphone ? On imprime ce qui est enregistré, et on le dit
  const brouillon = !!localStorage.getItem(viCleBrouillon(id));
  document.body.classList.add("print-mode");
  setView(`<div class="no-print">${retour}
      <div class="page-head"><div><h1>Bulletin à imprimer</h1><p class="muted">${viTitre(v)}. A4 vertical${viComp(v) ? ", recto-verso (2 pages)" : ""}, sur le modèle de l’inspection.</p></div></div>
      ${brouillon ? `<div class="alert alert-warning">Des changements ne sont pas encore enregistrés : la fiche montre la dernière version enregistrée.</div>` : ""}
      <div class="row-actions" style="margin-bottom:16px"><button class="btn btn-accent" id="print">${ic("print")} Imprimer ou enregistrer en PDF</button></div></div>
    <div class="fiche-wrap"><div class="fiche nf-fiche bv-fiche" id="fiche">${viInsp(v) ? ficheInspection(v) : viComp(v) ? ficheCompetences(v) : ficheVisite(v)}</div></div>`);
  // Impression : espace conseiller, formule de l'IEPP, essai, ou conseiller inscrit avant les formules (décidé par le serveur)
  const droit = state.acces && state.acces.statut !== "suspendu" && state.acces.conseillerImprime;
  if (droit) $("#print").onclick = async () => { journalImpression("visite", droit, `${id}:visite`); await chargerPolicesFiche(); window.print(); };
  else {
    document.body.classList.add("print-locked");
    $("#fiche").insertAdjacentHTML("beforeend", `<div class="filigrane" aria-hidden="true">${"<span>APERÇU – FICHÉO</span>".repeat(60)}</div>`);
    const actions = $("#print").closest(".row-actions");
    actions.insertAdjacentHTML("beforebegin", `<div class="alert alert-warning"><b>Votre bulletin est enregistré.</b> Pour l’imprimer : l’espace conseiller, ou la formule de votre inspection si votre secteur y est rattaché.</div>`);
    actions.innerHTML = `<a class="btn btn-accent btn-block" href="#/secteur/formule" id="debloquerVisite">${ic("print")} Débloquer l’impression</a>`;
  }
  const fit = () => { const w = $(".fiche-wrap"), fi = $("#fiche"); if (!w || !fi) return; const s = Math.min(1, w.clientWidth / fi.offsetWidth); fi.style.transform = `scale(${s})`; w.style.height = fi.offsetHeight * s + "px"; };
  fit(); window.onresize = fit;
}
function ficheVisite(v) {
  const p = (x, n) => (x === null || x === undefined || x === "" ? pts(n) : esc(String(x)));
  const case_ = (on) => `<span class="bv-case">${on ? "X" : ""}</span>`;
  const profil = (k, t) => `<span class="${v.ecole.profil === k ? "bv-entoure" : ""}">${t}</span>`;
  const rangees = viGrilleDe(v).map((r) => r.elements.map(([k, lib], i) => `<tr>${i === 0 ? `<td class="bv-rub" rowspan="${r.elements.length}">${esc(r.nom)}</td>` : ""}<td class="bv-elt">${esc(lib)}</td>
    ${VI_NOTES.map((n) => `<td class="bv-n">${v.grille[k] === n ? "X" : ""}</td>`).join("")}</tr>`).join("")).join("");
  return `<div class="bv-head"><div class="bv-g"><p>MINISTERE DE L’EDUCATION NATIONALE,<br>DE L’ALPHABETISATION ET DE L’ENSEIGNEMENT TECHNIQUE</p><p class="bv-tr">------------------------------</p>
      <p class="bv-al">DIRECTION REGIONALE DE : ${p(v.drena, 30)}</p><p class="bv-tr">------------------------------</p>
      <p class="bv-al">INSPECTION DE L’ENSEIGNEMENT PRESCOLAIRE ET PRIMAIRE DE : ${p(v.iepp, 24)}</p></div>
    <div class="bv-d"><p>REPUBLIQUE DE COTE D’IVOIRE<br>Union Discipline Travail</p><p class="bv-tr">----------------------</p></div></div>
    <div class="bv-titre">BULLETIN DE VISITE DE CLASSE N°${p(v.numero, 10)}/${esc(v.annee || "")}</div>
    <table class="bv-id"><colgroup><col style="width:52%"><col></colgroup>
      <thead><tr><th>I- IDENTIFICATION DE L’ENSEIGNANT</th><th>II- IDENTIFICATION DE L’ECOLE</th></tr></thead>
      <tbody><tr><td>
        <p>Nom et Prénoms : ${p(v.enseignant.nom, 50)}</p><p>Matricule : ${p(v.enseignant.matricule, 50)}</p><p>Contact(s) : ${p(v.enseignant.contacts, 50)}</p>
        <div class="bv-cols"><div><p class="bv-c"><b>EMPLOI :</b></p><p>Instituteur Ordinaire ${case_(v.enseignant.emploi === "ordinaire")}</p><p>Instituteur Adjoint ${case_(v.enseignant.emploi === "adjoint")}</p><p>Autre ${case_(v.enseignant.emploi === "autre")}</p></div>
          <div><p class="bv-c"><b>STATUT :</b></p><p>Fonctionnaire ${case_(v.enseignant.statut === "fonctionnaire")}</p><p>Contrat Part. ${case_(v.enseignant.statut === "contrat")}</p></div></div>
        <div class="bv-sep"><p>1<sup>ère</sup> prise de service : ${p(v.enseignant.priseService, 40)}</p><p>Diplôme scolaire/universitaire le plus élevé : ${p(v.enseignant.diplome, 24)}</p>
          <p>Date de la dernière visite de classe : ${p(v.enseignant.derniereVisite, 26)}</p></div></td>
      <td><p>Ecole : ${p(v.ecole.nom, 50)}</p><p>Secteur : ${p(v.ecole.secteur, 50)}</p><p>Classe visitée : ${p(v.ecole.classe, 20)}</p>
        <p>Profil de la classe : ${profil("simple", "Simple")} ${profil("jumele", "Jumelé")} ${profil("multigrade", "multigrade")}</p>
        <p>Date de la visite : ${v.ecole.date ? esc(viDateFr(v.ecole.date)) : pts(24)}</p>
        <p>Effectif : ${p(v.ecole.effectif, 10)} F : ${p(v.ecole.filles, 10)} G : ${p(v.ecole.garcons, 10)}</p>
        <p>Aspect physique de la classe : ${p(v.ecole.aspect, 60)}</p></td></tr></tbody></table>
    <table class="bv-seance"><colgroup><col style="width:36%"><col><col style="width:14%"></colgroup><tbody><tr>
      <td><p>Discipline : ${p(v.seance.discipline, 30)}</p><p>Nature de la séance : ${p(v.seance.nature, 22)}</p><p>Semaine : ${p(v.seance.semaine, 30)}</p></td>
      <td><p>Thème : ${p(v.seance.theme, 60)}</p><p>Titre de la leçon : ${p(v.seance.titre, 50)}</p></td>
      <td class="bv-duree"><p>DUREE :</p><p>${p(v.seance.duree, 14)}</p></td></tr></tbody></table>
    <p class="bv-iii">III- GRILLE D’OBSERVATION DE COURS</p>
    <table class="bv-grille"><colgroup><col style="width:21%"><col><col class="bv-cn"><col class="bv-cn"><col class="bv-cn"><col class="bv-cn"><col class="bv-cn"></colgroup>
      <thead><tr><th rowspan="2">RUBRIQUES</th><th rowspan="2">ELEMENTS D’APPRECIATION</th><th colspan="5">APPRECIATION*</th></tr>
        <tr><th>TB</th><th>B</th><th>AB</th><th>P</th><th>INSF.</th></tr></thead>
      <tbody>${rangees}</tbody></table>
    <p class="bv-leg">* TB (Très Bien) &nbsp; B (Bien) &nbsp; AB (Assez Bien) &nbsp; P (Passable) &nbsp; INSF. (Insuffisant)</p>`;
}

// Bulletin d'inspection pédagogique (modèle de l'IEPP Divo 3) : une page A4, grille notée sur 100
function ficheInspection(v) {
  const p = (x, n) => (x === null || x === undefined || x === "" ? pts(n) : esc(String(x)));
  const case_ = (on) => `<span class="bv-case">${on ? "X" : ""}</span>`;
  const profil = (k, t) => `<span class="${v.ecole.profil === k ? "bv-entoure" : ""}">${t}</span>`;
  const t = viTotaux(v), note = (k) => (typeof v.grille[k] === "number" ? viNb(v.grille[k]) : "");
  const rangees = viGrilleDe(v).map((r, ri) => r.elements.map(([k, lib, max], i) => `<tr>${i === 0 ? `<td class="bv-rub" rowspan="${r.elements.length}">${esc(r.nom)}</td>
      <td class="bv-n" rowspan="${r.elements.length}">${t.rub[ri].notes ? `${viNb(t.rub[ri].pts)}/` : ""}${t.rub[ri].max}</td><td class="bv-n" rowspan="${r.elements.length}">${Math.round((t.rub[ri].max / t.max) * 100)}%</td>` : ""}
    <td class="bv-elt">${esc(lib)}</td><td class="bi-note"><b>${note(k)}</b>/${max}</td></tr>`).join("")).join("");
  return `<div class="bv-head"><div class="bv-g"><p>MINISTERE DE L’EDUCATION NATIONALE,<br>DE L’ALPHABETISATION ET DE L’ENSEIGNEMENT TECHNIQUE</p><p class="bv-tr">------------------------------</p>
      <p class="bv-al">DIRECTION REGIONALE DE : ${p(v.drena, 30)}</p><p class="bv-tr">------------------------------</p>
      <p class="bv-al">INSPECTION DE L’ENSEIGNEMENT PRESCOLAIRE ET PRIMAIRE DE : ${p(v.iepp, 24)}</p>
      ${v.coordonnees ? `<p class="bv-al">${esc(v.coordonnees)}</p>` : ""}</div>
    <div class="bv-d"><p>REPUBLIQUE DE COTE D’IVOIRE<br>Union – Discipline – Travail</p><p class="bv-tr">----------------------</p></div></div>
    <div class="bv-titre">BULLETIN D’INSPECTION PEDAGOGIQUE N° ${p(v.numero, 10)}/${esc(v.annee || "")}</div>
    <table class="bv-id"><colgroup><col style="width:52%"><col></colgroup>
      <thead><tr><th>I- IDENTIFICATION DE L’ENSEIGNANT</th><th>II- IDENTIFICATION DE L’ECOLE ET DE LA CLASSE</th></tr></thead>
      <tbody><tr><td>
        <p>Nom et Prénoms : ${p(v.enseignant.nom, 50)}</p><p>Matricule : ${p(v.enseignant.matricule, 50)}</p><p>Contact(s) : ${p(v.enseignant.contacts, 50)}</p>
        <div class="bv-cols"><div><p class="bv-c"><b>EMPLOI :</b></p><p>Instituteur Ordinaire ${case_(v.enseignant.emploi === "ordinaire")}</p><p>Instituteur Adjoint ${case_(v.enseignant.emploi === "adjoint")}</p><p>Autre ${case_(v.enseignant.emploi === "autre")}</p></div>
          <div><p class="bv-c"><b>STATUT :</b></p><p>Fonctionnaire ${case_(v.enseignant.statut === "fonctionnaire")}</p><p>Contrat Part. ${case_(v.enseignant.statut === "contrat")}</p></div></div>
        <div class="bv-sep"><p>Date de 1<sup>ère</sup> prise de service : ${p(v.enseignant.priseService, 34)}</p><p>Diplôme scolaire/universitaire le plus élevé : ${p(v.enseignant.diplome, 24)}</p>
          <p>Date de la dernière inspection : ${p(v.enseignant.derniereVisite, 30)}</p></div></td>
      <td><p>Ecole : ${p(v.ecole.nom, 50)}</p><p>Secteur : ${p(v.ecole.secteur, 50)}</p><p>Classe : ${p(v.ecole.classe, 20)}</p>
        <p>Profil de la classe : ${profil("simple", "Simple")} ${profil("jumele", "Jumelé")} ${profil("multigrade", "multigrade")}</p>
        <p>Date de l’inspection : ${v.ecole.date ? esc(viDateFr(v.ecole.date)) : pts(24)}</p>
        <p>Effectif : ${p(v.ecole.effectif, 10)} F : ${p(v.ecole.filles, 10)} G : ${p(v.ecole.garcons, 10)}</p>
        <p>Type de construction de la salle de classe : ${p(v.ecole.construction, 30)}</p></td></tr></tbody></table>
    <table class="bv-seance"><colgroup><col style="width:36%"><col><col style="width:14%"></colgroup><tbody><tr>
      <td><p>Discipline : ${p(v.seance.discipline, 30)}</p><p>Nature de l’activité : ${p(v.seance.nature, 22)}</p><p>Semaine : ${p(v.seance.semaine, 30)}</p></td>
      <td><p>Thème : ${p(v.seance.theme, 60)}</p><p>Titre de la leçon : ${p(v.seance.titre, 50)}</p><p>Titre de la séance : ${p(v.seance.seance, 50)}</p></td>
      <td class="bv-duree"><p>DUREE :</p><p>${p(v.seance.duree, 14)}</p></td></tr></tbody></table>
    <p class="bv-iii">III- GRILLE D’OBSERVATION DE COURS</p>
    <table class="bv-grille bi-grille"><colgroup><col style="width:20%"><col style="width:9%"><col style="width:7%"><col><col style="width:13%"></colgroup>
      <thead><tr><th rowspan="2">RUBRIQUES</th><th colspan="2">POIDS</th><th rowspan="2">ELEMENTS D’APPRECIATION</th><th rowspan="2">NOTATION</th></tr>
        <tr><th>POINTS</th><th>%</th></tr></thead>
      <tbody>${rangees}
        <tr class="bi-total"><td>TOTAL (T)</td><td class="bv-n">${t.max}</td><td class="bv-n">100%</td><td></td><td class="bi-note"><b>${Object.keys(v.grille).length ? viNb(t.total) : ""}</b>/${t.max}</td></tr></tbody></table>`;
}

// Bulletin de visite de classe : développement de compétences (DRENA Divo, IEPP Divo 3) : recto-verso, A4
function ficheCompetences(v) {
  const p = (x, n) => (x === null || x === undefined || x === "" ? pts(n) : esc(String(x)));
  const case_ = (on) => `<span class="bv-case">${on ? "X" : ""}</span>`;
  const notes = viNotesDe(v), grille = viGrilleDe(v);
  const coupe = grille.findIndex((r) => r.k === "pratiquesCP"); // le verso commence aux pratiques enseignantes
  const lignes = (rubs) => {
    let h = "", sec = null;
    rubs.forEach((r, i) => {
      if (r.section !== sec) { if (sec !== null || rubs === grille.slice(0, coupe)) h += `<tr><td class="bc-sec" colspan="${3 + notes.length}">${esc(r.section.toUpperCase())}</td></tr>`; sec = r.section; }
      // Rubrique sur plusieurs sous-parties (pratiques enseignantes) : une seule cellule pour toutes
      const memeAvant = i > 0 && r.nom && rubs[i - 1].nom === r.nom;
      const n = r.nom ? rubs.slice(i).filter((x, j) => rubs.slice(i, i + j + 1).every((y) => y.nom === r.nom)).reduce((s, x) => s + x.elements.length, 0) : r.elements.length;
      r.elements.forEach(([k, lib], j) => {
        h += `<tr>${j === 0 && !memeAvant ? `<td class="bv-rub" rowspan="${n}" ${r.sous ? "" : `colspan="2"`}>${esc(r.nom)}</td>` : ""}${j === 0 && r.sous ? `<td class="bc-sous" rowspan="${r.elements.length}">${esc(r.sous)}</td>` : ""}
          <td class="bv-elt">${esc(lib)}</td>${notes.map((x) => `<td class="bv-n">${v.grille[k] === x ? "X" : ""}</td>`).join("")}</tr>`;
      });
    });
    return h;
  };
  const cols = `<colgroup><col style="width:15%"><col style="width:11%"><col>${notes.map((n) => `<col style="width:${n === "INEX" ? 11 : 9}mm">`).join("")}</colgroup>`;
  const prof = (k, t) => `${t} ${case_(v.ecole.profil === k)}`;
  const b = v.bilan || {};
  return `<div class="bc-head"><div class="bc-g"><p>MINISTÈRE DE L’ÉDUCATION NATIONALE,<br>DE L’ALPHABÉTISATION ET DE L’ENSEIGNEMENT TECHNIQUE</p><p class="bv-tr">---------------------</p>
      <p class="bc-gras">DRENA ${p(v.drena ? v.drena.toUpperCase() : "", 20)}</p><p class="bc-gras">IEPP ${p(v.iepp ? v.iepp.toUpperCase() : "", 20)}</p></div>
    <div class="bc-d"><p>RÉPUBLIQUE DE CÔTE D’IVOIRE<br>Union – Discipline – Travail</p><p class="bc-num">N° ${p(v.numero, 8)} &nbsp;&nbsp; ${v.annee ? esc(v.annee.replace("-", "/")) : "20……/20……"}</p></div></div>
    <div class="bc-titre">BULLETIN DE VISITE DE CLASSE : DÉVELOPPEMENT DE COMPÉTENCES</div>
    <table class="bv-id"><colgroup><col style="width:42%"><col></colgroup>
      <thead><tr><th>ENSEIGNANT VISITÉ</th><th>ÉCOLE ET CLASSE DE L’ENSEIGNANT</th></tr></thead>
      <tbody><tr><td>
        <p>Nom : ${p(v.enseignant.nom, 40)}</p><p>Prénoms : ${p(v.enseignant.prenoms, 36)}</p><p>Matricule : ${p(v.enseignant.matricule, 34)}</p><p>Contact(s) : ${p(v.enseignant.contacts, 32)}</p>
        <div class="bv-cols"><div><p><b>EMPLOI :</b></p><p>Instituteur Ordinaire ${case_(v.enseignant.emploi === "ordinaire")}</p><p>Instituteur Adjoint ${case_(v.enseignant.emploi === "adjoint")}</p><p>Autre ${case_(v.enseignant.emploi === "autre")}</p></div>
          <div><p><b>STATUT :</b></p><p>Fonctionnaire ${case_(v.enseignant.statut === "fonctionnaire")}</p><p>Contrat Part ${case_(v.enseignant.statut === "contrat")}</p></div></div>
        <div class="bv-sep"><p>Ancienneté : ${p(v.enseignant.anciennete, 14)}</p><p>Formation PNAPAS : &nbsp; Oui ${case_(v.enseignant.pnapas === "oui")} &nbsp; Non ${case_(v.enseignant.pnapas === "non")}</p>
          <p>Date de la dernière visite de classe : ${p(v.enseignant.derniereVisite, 14)}</p></div></td>
      <td><p>Secteur : ${p(v.ecole.secteur, 50)}</p><p>École : ${p(v.ecole.nom, 50)}</p>
        <p>Statut : &nbsp; Public ${case_(v.ecole.statut === "public")} &nbsp;&nbsp; Privé ${case_(v.ecole.statut === "prive")}</p>
        <p>Classe visitée : ${p(v.ecole.classe, 20)}</p><p>Profil de la classe :</p>
        <p class="bc-profils"><span>${prof("simple", "Simple")}</span><span>${prof("jumele", "Jumelée")}</span><span>${prof("vacation", "Double vacation")}</span><span>${prof("multigrade", "Multigrade")}</span><span>${prof("flux", "Double-flux")}</span></p>
        <p>Effectif : ${p(v.ecole.effectif, 10)} F : ${p(v.ecole.filles, 8)} G : ${p(v.ecole.garcons, 8)}</p></td></tr></tbody></table>
    <table class="bv-seance"><colgroup><col><col style="width:27%"></colgroup><tbody><tr>
      <td><p>Discipline : ${p(v.seance.discipline, 60)}</p><p>Thème : ${p(v.seance.theme, 60)}</p><p>Leçon : ${p(v.seance.titre, 60)}</p><p>Séance : ${p(v.seance.seance, 60)}</p></td>
      <td><p>Semaine : ${p(v.seance.semaine, 16)}</p><p>Date : ${v.ecole.date ? esc(viDateFr(v.ecole.date)) : pts(18)}</p><p>Durée : ${p(v.seance.duree, 16)}</p></td></tr></tbody></table>
    <table class="bv-grille bc-grille">${cols}
      <thead><tr><th colspan="3" rowspan="3">ÉLÉMENTS D’APPRÉCIATION</th><th colspan="${notes.length}">APPRÉCIATIONS</th></tr>
        <tr><th colspan="2" class="bc-pt">Correctement appliqué</th><th colspan="2" class="bc-pt">Peu appliqué</th><th class="bc-pt">Pas appliqué</th><th rowspan="2">NA</th></tr>
        <tr><th>TS</th><th>S</th><th>PS</th><th>INS</th><th>INEX</th></tr></thead>
      <tbody>${lignes(grille.slice(0, coupe))}</tbody></table>
    <div class="bc-p2">
    <table class="bv-grille bc-grille">${cols}<tbody>${lignes(grille.slice(coupe))}</tbody></table>
    <table class="bc-bilan"><colgroup><col style="width:17%"><col><col><col></colgroup>
      <thead><tr><th>Rubrique</th><th>Aspects positifs</th><th>Aspects à améliorer/Appui apporté</th><th>Recommandations/ suggestions</th></tr></thead>
      <tbody>${[["organisation", "Organisation"], ["animation", "Animation"], ["evaluation", "Évaluation"]].map(([k, t]) => `<tr><th>${t}</th>
        <td>${esc(b[k]?.positifs || "")}</td><td>${esc(b[k]?.ameliorer || "")}</td><td>${esc(b[k]?.recommandations || "")}</td></tr>`).join("")}</tbody></table>
    <div class="bc-app"><p><b><u><i>Appréciation générale</i></u> :</b> ${esc(v.appreciation || "")}</p></div>
    <table class="bc-sign"><tbody><tr><td><p><b><u><i>Signature de l’Enseignant</i></u></b></p></td>
      <td><p><b><u><i>L’Encadreur Pédagogique</i></u></b></p><p class="bc-petit">Nom, signature et cachet</p></td>
      <td><p>Le Chef de Circonscription</p><p class="bc-bas">Inspecteur de l’Enseignement Préscolaire et Primaire</p></td></tr></tbody></table></div>`;
}
