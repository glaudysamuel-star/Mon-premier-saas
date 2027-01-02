// Fichéo — application enseignant (connexion, Mes classes, Ma classe)
// Les données sont d'abord enregistrées sur le téléphone, puis envoyées
// au serveur dès que la connexion le permet.
"use strict";

const $ = (s, el = document) => el.querySelector(s);
const view = $("#view");
const NIVEAUX = ["CP1", "CP2", "CE1", "CE2", "CM1", "CM2"];
// Niveau de la classe : choisi dans la liste, sinon déduit du nom (« CE2 B » → CE2). Il fixe matières et barème des moyennes.
const niveauDuTexte = (t) => (String(t || "").toUpperCase().replace(/\s+/g, "").match(/CP1|CP2|CE1|CE2|CM1|CM2/) || [""])[0];
const niveauClasse = (d) => (NIVEAUX.includes(d.niveau) ? d.niveau : niveauDuTexte(d.classe));
// Préscolaire (petite, moyenne, grande section) : choisi dans la liste seulement. Pas de notes, d'ASER ni de bulletins :
// la classe sert à l'appel, à la liste de classe et aux effectifs vus par l'école et l'inspection.
const PRESCO = { PS: "Petite section", MS: "Moyenne section", GS: "Grande section" };
const estPresco = (d) => Object.prototype.hasOwnProperty.call(PRESCO, d?.niveau);
// CM1 et CM2 : pas de PNAPAS (plans de session, test ASER, fiches de réflexion) ; leurs leçons se préparent avec la fiche APC (lecons.js)
const NIVEAUX_APC = ["CM1", "CM2"];
const estApc = (d) => NIVEAUX_APC.includes(niveauClasse(d || {}));
const groupeCartes = (d) => (estPresco(d) ? "presco" : estApc(d) ? "apc" : "pnapas");
const nivPresco = (n) => Object.prototype.hasOwnProperty.call(PRESCO, n);
// Âge en années révolues à une date donnée (par défaut aujourd'hui) ; null si la date de naissance est absente ou invalide
function ageEleve(dateNaissance, le = new Date()) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateNaissance || "");
  if (!m) return null;
  const [a, mo, j] = [+m[1], +m[2], +m[3]];
  let age = le.getFullYear() - a;
  if (le.getMonth() + 1 < mo || (le.getMonth() + 1 === mo && le.getDate() < j)) age--;
  return age >= 0 && age < 30 ? age : null;
}
const MAX_ELEVES = 54;
// Habillage de Noël (bonnet sur le logo de l'accueil et de l'inscription) : du 15 décembre au 6 janvier ; ?noel=1 ou ?noel=0 pour forcer
(() => {
  const f = new URLSearchParams(location.search).get("noel"), d = new Date(), m = d.getMonth(), j = d.getDate();
  if (f === "1" || (f !== "0" && ((m === 11 && j >= 15) || (m === 0 && j <= 6)))) document.documentElement.classList.add("noel");
})();

// Icônes pleines (style Tabler « filled »)
const IC = {
  camera: '<path d="M9.2 3h5.6a1.5 1.5 0 0 1 1.3.8L17 5.5h2.5A2.5 2.5 0 0 1 22 8v10a2.5 2.5 0 0 1-2.5 2.5h-15A2.5 2.5 0 0 1 2 18V8a2.5 2.5 0 0 1 2.5-2.5H7l.9-1.7A1.5 1.5 0 0 1 9.2 3ZM12 8.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9Zm0 2a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5Z"/>',
  plus: '<path d="M12 3a1.5 1.5 0 0 1 1.5 1.5v6h6a1.5 1.5 0 0 1 0 3h-6v6a1.5 1.5 0 0 1-3 0v-6h-6a1.5 1.5 0 0 1 0-3h6v-6A1.5 1.5 0 0 1 12 3Z"/>',
  users: '<path d="M9 3a4 4 0 1 1 0 8 4 4 0 0 1 0-8Zm8 2a3 3 0 1 1 0 6 3 3 0 0 1 0-6ZM9 13c3.9 0 7 2 7 4.5V20a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1v-2.5C2 15 5.1 13 9 13Zm8.6.1c2.5.4 4.4 1.9 4.4 3.9V20a1 1 0 0 1-1 1h-3v-3.5c0-1.6-.5-3.1-1.4-4.4h1Z"/>',
  school: '<path d="M11.4 2.2a1.5 1.5 0 0 1 1.2 0l9 4a1 1 0 0 1 0 1.8L19 9.2V15a1 1 0 0 1-.4.8C17 17 14.6 18 12 18s-5-1-6.6-2.2A1 1 0 0 1 5 15V9.2L2.4 8a1 1 0 0 1 0-1.8l9-4ZM21 10a1 1 0 0 1 1 1v5a1 1 0 1 1-2 0v-5a1 1 0 0 1 1-1Z"/>',
  trash: '<path d="M9 2h6a1 1 0 0 1 1 1v1h4a1 1 0 1 1 0 2h-1l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6H4a1 1 0 0 1 0-2h4V3a1 1 0 0 1 1-1Zm1 7a1 1 0 0 0-1 1v7a1 1 0 1 0 2 0v-7a1 1 0 0 0-1-1Zm4 0a1 1 0 0 0-1 1v7a1 1 0 1 0 2 0v-7a1 1 0 0 0-1-1Z"/>',
  clip: '<path d="M9 2h6a2 2 0 0 1 2 2h1a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3h1a2 2 0 0 1 2-2Zm0 2v2h6V4H9Zm-1 8a1 1 0 1 0 0 2h8a1 1 0 1 0 0-2H8Zm0 4a1 1 0 1 0 0 2h5a1 1 0 1 0 0-2H8Z"/>',
  chart: '<path d="M5 3a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2H5Zm3 9a1 1 0 0 1 1 1v4a1 1 0 1 1-2 0v-4a1 1 0 0 1 1-1Zm4-4a1 1 0 0 1 1 1v8a1 1 0 1 1-2 0V9a1 1 0 0 1 1-1Zm4 2a1 1 0 0 1 1 1v6a1 1 0 1 1-2 0v-6a1 1 0 0 1 1-1Z"/>',
  back: '<path d="M14.7 5.3a1 1 0 0 1 0 1.4L9.4 12l5.3 5.3a1 1 0 0 1-1.4 1.4l-6-6a1 1 0 0 1 0-1.4l6-6a1 1 0 0 1 1.4 0Z"/>',
  edit: '<path d="M16.3 3.3a2.4 2.4 0 0 1 3.4 0l1 1a2.4 2.4 0 0 1 0 3.4L9.4 19H5v-4.4L16.3 3.3ZM4 21h16a1 1 0 1 1 0 2H4a1 1 0 1 1 0-2Z"/>',
  print: '<path d="M7 2h10a1 1 0 0 1 1 1v4h1a3 3 0 0 1 3 3v6a2 2 0 0 1-2 2h-2v3a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1v-3H4a2 2 0 0 1-2-2v-6a3 3 0 0 1 3-3h1V3a1 1 0 0 1 1-1Zm1 2v3h8V4H8Zm0 11v5h8v-5H8Z"/>',
  check: '<path d="M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20Zm4.7 6.3a1 1 0 0 0-1.4 0L11 12.6l-1.3-1.3a1 1 0 0 0-1.4 1.4l2 2a1 1 0 0 0 1.4 0l5-5a1 1 0 0 0 0-1.4Z"/>',
  cal: '<path d="M7 2a1 1 0 0 1 1 1v1h8V3a1 1 0 1 1 2 0v1h1a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3h1V3a1 1 0 0 1 1-1Zm13 8H4v9a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-9Z"/>',
  copy: '<path d="M9 2h10a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3h-1v1a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3V9a3 3 0 0 1 3-3h1V5a3 3 0 0 1 3-3Zm0 2a1 1 0 0 0-1 1v1h7a3 3 0 0 1 3 3v7h1a1 1 0 0 0 1-1V5a1 1 0 0 0-1-1H9Z"/>',
  bulb: '<path d="M12 2a7 7 0 0 1 4 12.75V17a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2v-2.25A7 7 0 0 1 12 2Zm-2 19h4a1 1 0 1 1 0 2h-4a1 1 0 1 1 0-2Z"/>',
  fb: '<path d="M9.1 23.7v-8H6.6V12h2.5v-1.6c0-4.1 1.8-6 5.9-6 .8 0 2.1.2 2.6.3v3.3h-1.4c-1.4 0-2 .5-2 1.9V12h3.3l-.6 3.7h-2.7v8.2A12 12 0 1 0 9.1 23.7Z"/>',
  tiktok: '<path d="M12.5 0h3.9c.1 1.5.6 3.1 1.8 4.2 1.1 1.1 2.7 1.6 4.2 1.8V10a10 10 0 0 1-5.8-1.9v8.7c-.1 1.4-.5 2.8-1.4 3.9a7.4 7.4 0 0 1-10.2 1.9A7.3 7.3 0 0 1 2 16.9c-.2-2.2.8-4.5 2.6-6a7.4 7.4 0 0 1 6.1-1.7v4.4a3.3 3.3 0 0 0-4.4 3.1c.2 1.7 1.8 3 3.5 2.9 1.1 0 2.2-.7 2.8-1.6.2-.3.4-.7.4-1.1.1-1.8.1-3.6.1-5.4L12.5 0Z"/>',
  wa: '<path d="M12 2a10 10 0 0 0-8.7 14.9L2 22l5.3-1.3A10 10 0 1 0 12 2Zm-3.2 5.5c.3 0 .5 0 .7.5l.9 2.1c.1.2 0 .5-.1.7l-.6.7c-.1.2-.2.4 0 .6.6 1 1.9 2.3 3.3 2.9.2.1.4 0 .6-.1l.8-1c.2-.2.4-.2.6-.1l2 1c.3.1.4.3.3.6-.2 1.1-1.2 1.9-2.3 1.9-3.4-.3-7.3-4.1-7.5-7.4 0-1 .6-1.9 1.3-2.4Z"/>',
  phone: '<path d="M8 2h8a3 3 0 0 1 3 3v14a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V5a3 3 0 0 1 3-3Zm3 16a1 1 0 1 0 0 2h2a1 1 0 1 0 0-2h-2Z"/>',
  share: '<path d="M12 2a1 1 0 0 1 .7.3l3.5 3.5a1 1 0 0 1-1.4 1.4L13 5.4V14a1 1 0 1 1-2 0V5.4L9.2 7.2a1 1 0 0 1-1.4-1.4l3.5-3.5A1 1 0 0 1 12 2ZM6 9h2a1 1 0 0 1 0 2H7v9h10v-9h-1a1 1 0 1 1 0-2h2a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V10a1 1 0 0 1 1-1Z"/>',
  dots: '<path d="M12 3a2 2 0 1 1 0 4 2 2 0 0 1 0-4Zm0 7a2 2 0 1 1 0 4 2 2 0 0 1 0-4Zm0 7a2 2 0 1 1 0 4 2 2 0 0 1 0-4Z"/>',
  plussq: '<path d="M6 3h12a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3Zm6 4a1 1 0 0 0-1 1v3H8a1 1 0 1 0 0 2h3v3a1 1 0 1 0 2 0v-3h3a1 1 0 1 0 0-2h-3V8a1 1 0 0 0-1-1Z"/>',
  etoile: '<path d="M12 2.8l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3L2.9 9.5l6.3-.9L12 2.8Z"/>',
  lock: '<path d="M12 2a5 5 0 0 1 5 5v3h1a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h1V7a5 5 0 0 1 5-5Zm0 2a3 3 0 0 0-3 3v3h6V7a3 3 0 0 0-3-3Zm0 9a1.5 1.5 0 0 0-1 2.6V18a1 1 0 1 0 2 0v-2.4A1.5 1.5 0 0 0 12 13Z"/>',
  download: '<path d="M11 4h2v8.6l3.3-3.3 1.4 1.4L12 16.4l-5.7-5.7 1.4-1.4 3.3 3.3V4zM5 18h14v2H5z"/>',
  bulle: '<path d="M5 3h14a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3h-6.6l-4.8 3.6A1 1 0 0 1 6 21v-3H5a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3Zm3 6.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Zm4 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Zm4 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Z"/>',
  chev: '<path d="M9.3 5.3a1 1 0 0 1 1.4 0l6 6a1 1 0 0 1 0 1.4l-6 6a1 1 0 0 1-1.4-1.4l5.3-5.3-5.3-5.3a1 1 0 0 1 0-1.4Z"/>',
};
const ic = (k, cls = "ic") => `<svg class="${cls}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${IC[k]}</svg>`;
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2)).replace(/-/g, "");
const anneeScolaire = () => { const d = new Date(); const y = d.getMonth() >= 7 ? d.getFullYear() : d.getFullYear() - 1; return `${y}-${y + 1}`; };

// ---------- État ----------
const state = { user: null, acces: null, config: null, store: { classes: {}, dirty: [] }, syncing: false, online: navigator.onLine };
const storeKey = () => `ficheo:data:${state.user?.id}`;

function loadStore() {
  try { state.store = JSON.parse(localStorage.getItem(storeKey())) || { classes: {}, dirty: [] }; }
  catch { state.store = { classes: {}, dirty: [] }; }
}
function saveStore() { localStorage.setItem(storeKey(), JSON.stringify(state.store)); }
function markDirty(id) { if (!state.store.dirty.includes(id)) state.store.dirty.push(id); saveStore(); setSync(); scheduleSync(); }
const liveClasses = () => Object.values(state.store.classes).filter((c) => !c.deleted).sort((a, b) => (a.data.creeLe || 0) - (b.data.creeLe || 0));

// ---------- Droits d'impression (décidés par le serveur, gardés pour le hors ligne) ----------
let SUPPORT_WA = "2250565107155"; // remplacé par le réglage de l'admin (/api/config)
const waLien = (t = "Bonjour Fichéo, j'ai une question.") => `https://wa.me/${SUPPORT_WA}?text=${encodeURIComponent(t)}`;

// Parrainage : code reçu par lien (…/?p=CODE), gardé 60 jours sur l'appareil, envoyé à l'inscription.
// Le premier lien reçu compte ; c'est le serveur qui décide s'il est valable.
const CLE_PARRAIN = "ficheo:parrain", DUREE_PARRAIN = 60 * 86400_000;
function lireParrain() {
  try { const p = JSON.parse(localStorage.getItem(CLE_PARRAIN) || "null"); return p && Date.now() - p.le < DUREE_PARRAIN ? p.code : null; } catch { return null; }
}
try {
  const c = new URLSearchParams(location.search).get("p");
  if (c && /^[A-Za-z0-9]{6}$/.test(c) && !lireParrain()) localStorage.setItem(CLE_PARRAIN, JSON.stringify({ code: c.toUpperCase(), le: Date.now() }));
} catch { /* stockage indisponible : sans importance */ }
const dureeTexte = (j) => (j % 30 === 0 ? `${j / 30} mois` : `${j} jour${j > 1 ? "s" : ""}`);
const HORLOGE_TOLERANCE = 3600_000; // 1 h : au-delà, l'horloge du téléphone a été reculée

function setAcces(acces) {
  if (!acces) return;
  // decalage : heure du serveur moins heure du téléphone. dernierVu : l'heure la plus tardive constatée depuis
  // la dernière réponse du serveur (l'heure du serveur fait foi : elle remet le compteur à zéro).
  state.acces = { ...acces, decalage: acces.maintenant - Date.now(), dernierVu: acces.maintenant };
  localStorage.setItem("ficheo:acces", JSON.stringify(state.acces));
}
function chargerAcces() { try { state.acces = JSON.parse(localStorage.getItem("ficheo:acces")); } catch { state.acces = null; } }
// Heure estimée du serveur, et contrôle de l'horloge (hors ligne, on ne peut pas revenir avant l'heure déjà constatée)
function heureFiable() {
  const a = state.acces; if (!a) return { now: Date.now(), ok: true };
  const now = Date.now() + (a.decalage || 0);
  if (now < (a.dernierVu || 0) - HORLOGE_TOLERANCE) return { now, ok: false };
  if (now > (a.dernierVu || 0)) { a.dernierVu = now; localStorage.setItem("ficheo:acces", JSON.stringify(a)); }
  return { now, ok: true };
}
// Statut recalculé à l'instant présent (l'essai peut finir pendant que l'application est ouverte)
// type « lecon » : fiches de leçon, formule à part à partir du 7 janvier 2027 (règles du serveur, src/lecons.js)
function statutAcces(type, ficheId) {
  const r = statutAccesBrut(type, ficheId);
  if (type !== "lecon" || r.statut !== "essai") return r;
  // Essai gratuit : une fiche de leçon par matière (le serveur la retient au premier déblocage)
  const a = state.acces, L = a.lecons || {}, disc = disciplineLecon(ficheId), prise = (L.essai || {})[disc];
  if (prise && prise === ficheId) return r;
  if (!prise) return { ...r, peutImprimer: false, essaiLibre: disc || "?" };
  const apres = heureFiable().now >= L.bascule;
  const credits = apres ? (L.creditsJusqua && heureFiable().now < L.creditsJusqua ? L.credits || 0 : 0) : (a.fichesJusqua && heureFiable().now < a.fichesJusqua ? a.fiches || 0 : 0);
  return { ...r, statut: "essaiLecon", peutImprimer: false, fiches: credits, unite: apres, essaiPris: disc };
}
// Matière et date d'une fiche de leçon (« classe:lecon:id »), lues dans la classe du téléphone
function ficheLeconDe(ficheId) {
  const m = /^([^:]+):lecon:(.+)$/.exec(ficheId || ""), d = m && state.store.classes[m[1]]?.data;
  return (d && (d.lecons || []).find((x) => x.id === m[2])) || null;
}
const disciplineLecon = (ficheId) => ficheLeconDe(ficheId)?.discipline || "";
const dateLecon = (ficheId) => ficheLeconDe(ficheId)?.date || "";
// Même règle que le serveur (src/lecons.js, dansPeriodes) : date à midi UTC dans une des périodes
function dansPeriodes(periodes, date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || "")) return false;
  const t = Date.parse(date + "T12:00:00Z");
  return periodes.some(([a, b]) => t >= a && t <= b);
}
const nomMatiere = (k) => ((typeof RP_MATIERES !== "undefined" && RP_MATIERES.find(([c]) => c === k)) || [k, k])[1].toLowerCase();
function statutAccesBrut(type, ficheId) {
  const a = state.acces, h = heureFiable(), now = h.now;
  if (!a) return { statut: "inconnu", peutImprimer: false };
  if (a.statut === "suspendu") return { statut: "suspendu", peutImprimer: false };
  if (!h.ok) return { statut: "horloge", peutImprimer: false };
  const abonne = a.abonneJusqua && now < a.abonneJusqua, essai = !abonne && a.essaiFin && now < a.essaiFin;
  // Carnet : fiches restantes (si le carnet n'a pas expiré). Le serveur fait foi au moment du déblocage.
  const fiches = a.fichesJusqua && now < a.fichesJusqua ? a.fiches || 0 : 0;
  const base = { statut: abonne ? "abonne" : essai ? "essai" : a.essaiFin ? "expire" : "nouveau", peutImprimer: !!(abonne || essai), fin: abonne ? a.abonneJusqua : a.essaiFin,
    fiches, fichesJusqua: a.fichesJusqua };
  const L = a.lecons;
  if (type !== "lecon" || !L) return base;
  // Formule « Fiches de leçon + IA » au mois : fiches datées pendant un mois payé (marges comprises, calculées par le serveur)
  const mois = L.jusqua && now < L.jusqua, horsMois = mois && !!ficheId && Array.isArray(L.periodes) && !dansPeriodes(L.periodes, dateLecon(ficheId));
  if (mois && !horsMois) return { ...base, statut: "abonne", peutImprimer: true, fin: L.jusqua };
  if (now < L.bascule) return base;
  // À partir du 7 janvier : premiers abonnés, essai, ou fiches de leçon achetées à l'unité (jamais le carnet)
  if (L.fondateurJusqua && now < L.fondateurJusqua) return { ...base, statut: "abonne", peutImprimer: true, fin: L.fondateurJusqua };
  // Abonnés à l'année : leurs propres fiches de leçon s'impriment (sans l'aide par l'IA), choix du propriétaire, 01/01/2027
  if (abonne) return base;
  const credits = L.creditsJusqua && now < L.creditsJusqua ? L.credits || 0 : 0;
  return { statut: essai ? "essai" : base.statut === "nouveau" ? "nouveau" : "lecon", peutImprimer: !!essai, fin: a.essaiFin, fiches: credits, fichesJusqua: L.creditsJusqua, unite: true, horsMois };
}
// Les fiches de leçon sont-elles déjà une formule à part ? (à partir du 7 janvier 2027)
const leconsAPart = () => { const L = state.acces && state.acces.lecons; return !!L && heureFiable().now >= L.bascule; };
// Fiche débloquée avec le carnet et encore réimprimable (fonctionne sans connexion)
function ficheDebloquee(ficheId) {
  const a = state.acces, h = heureFiable();
  if (!a || !h.ok || a.statut === "suspendu" || !a.debloquees) return 0;
  const j = a.debloquees[ficheId];
  return j && h.now < j ? j : 0;
}
const ESSAI_JOURS = 14;
function resteTexte(ms) {
  const h = Math.ceil(ms / 3600_000);
  if (h <= 24) return { n: h, u: h > 1 ? "heures" : "heure" };
  const j = Math.ceil(ms / 86400_000); return { n: j, u: j > 1 ? "jours" : "jour" };
}

// ---------- API ----------
async function api(path, opts = {}) {
  const res = await fetch(path, { credentials: "same-origin", headers: { "content-type": "application/json" }, ...opts });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) { const e = new Error(body.error || "Erreur"); e.status = res.status; e.erreurs = body.erreurs; e.acces = body.acces; e.data = body; throw e; }
  return body;
}

// ---------- Synchronisation ----------
let syncTimer = null;
function scheduleSync(delay = 1200) { clearTimeout(syncTimer); syncTimer = setTimeout(sync, delay); }

async function sync() {
  if (!state.user || state.syncing || !navigator.onLine) { setSync(); return; }
  state.syncing = true; setSync();
  try {
    for (const id of [...state.store.dirty]) {
      const c = state.store.classes[id];
      if (!c) { state.store.dirty = state.store.dirty.filter((x) => x !== id); continue; }
      let r;
      try { r = await api(`/api/classes/${id}`, { method: c.deleted ? "DELETE" : "PUT", body: JSON.stringify({ updatedAt: c.updatedAt, data: c.data }) }); }
      catch (e) {
        // Limite de classes atteinte (décidée par le serveur). Nouvelle classe : elle n'est pas gardée.
        // Classe déjà enregistrée (année changée) : on reprend la version du serveur à la lecture qui suit.
        if (e.status !== 409) throw e;
        state.store.dirty = state.store.dirty.filter((x) => x !== id);
        if (e.data && e.data.existe) state.store.classes[id].updatedAt = 0; else delete state.store.classes[id];
        saveStore();
        messageLimiteClasses(e.message);
        if (e.data && e.data.existe) continue;
        if (location.hash.startsWith(`#/classe/${id}`)) location.hash = "#/"; else render();
        continue;
      }
      if (r && r.nomFiches) appliquerNomFiches(r.nomFiches);
      if (state.store.classes[id]?.updatedAt === c.updatedAt) state.store.dirty = state.store.dirty.filter((x) => x !== id);
    }
    const { classes, acces, nomFiches, classesMax } = await api("/api/classes");
    if (classesMax && state.user.classesMax !== classesMax) { state.user.classesMax = classesMax; localStorage.setItem("ficheo:user", JSON.stringify(state.user)); }
    if (acces) { const avant = statutAcces().statut; setAcces(acces); if (statutAcces().statut !== avant && !isEditing()) render(); }
    let changed = false;
    for (const s of classes) {
      const local = state.store.classes[s.id];
      if (state.store.dirty.includes(s.id)) continue;
      if (!local || s.updatedAt > local.updatedAt) {
        state.store.classes[s.id] = { id: s.id, updatedAt: s.updatedAt, deleted: s.deleted, data: s.data || {} };
        changed = true;
      }
    }
    if (nomFiches) appliquerNomFiches(nomFiches);
    saveStore();
    state.lastSync = Date.now();
    if (changed && !isEditing()) render();
  } catch (e) {
    if (e.status === 401) { state.user = null; localStorage.removeItem("ficheo:user"); render(); toast("Votre session a expiré. Reconnectez-vous."); }
  } finally { state.syncing = false; setSync(); }
}
// Nom de l'enseignant sur les fiches : fixé par la première classe, le même dans toutes les classes (le serveur l'impose aussi)
function appliquerNomFiches(nom) {
  if (state.user.nomFiches !== nom) { state.user.nomFiches = nom; localStorage.setItem("ficheo:user", JSON.stringify(state.user)); }
  Object.values(state.store.classes).forEach((c) => { if (!c.deleted && c.data && c.data.enseignant !== nom) c.data.enseignant = nom; });
  const champ = document.querySelector('[data-k="enseignant"]'); if (champ && champ.value !== nom) champ.value = nom;
}
const nomFichesActuel = () => state.user?.nomFiches || liveClasses().map((c) => c.data.enseignant).find(Boolean) || "";
function messageLimiteClasses(texte) {
  const max = state.user?.classesMax || 2;
  const bg = document.createElement("div");
  bg.className = "sheet-bg";
  bg.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="limTitre">
    <h2 id="limTitre">${max} classes par année au maximum</h2>
    <p>${esc(texte || `Votre compte a déjà ${max} classes pour cette année scolaire.`)} Vos classes des années passées restent dans votre compte et ne comptent pas. Un compte Fichéo est personnel : chaque collègue crée son propre compte (l’essai est gratuit). Vous avez vraiment plus de ${max} classes (double flux, cours multigrade) ? Écrivez-nous, nous vous en ouvrirons une de plus.</p>
    <div class="row-actions"><button class="btn btn-text" id="limOk">Fermer</button><a class="btn btn-accent wa" href="${waLien("Bonjour Fichéo, j'ai besoin d'une classe de plus sur mon compte.")}" target="_blank" rel="noopener">${ic("wa")} WhatsApp</a></div></div>`;
  document.body.appendChild(bg);
  const fermer = () => bg.remove();
  $("#limOk", bg).onclick = fermer; bg.addEventListener("click", (e) => { if (e.target === bg) fermer(); });
}
const isEditing = () => document.activeElement && ["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName);

function setSync() {
  const el = $("#sync");
  if (!state.user) { el.hidden = true; return; }
  el.hidden = false;
  if (!navigator.onLine) { el.className = "sync offline"; el.textContent = "Hors connexion"; el.title = "Vos modifications sont gardées sur ce téléphone et seront envoyées au retour de la connexion."; }
  else if (state.syncing || state.store.dirty.length) { el.className = "sync pending"; el.textContent = "Envoi…"; el.title = ""; }
  else { el.className = "sync ok"; el.textContent = "Enregistré"; el.title = "Tout est enregistré en ligne."; }
}

// ---------- Interface commune ----------
let toastTimer;
function toast(msg) { const t = $("#toast"); t.textContent = msg; t.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => (t.hidden = true), 3200); }

function setView(html) {
  view.classList.remove("enter"); view.innerHTML = html; void view.offsetWidth; view.classList.add("enter");
  window.scrollTo(0, 0);
}

function renderUser() {
  const b = $("#userBtn");
  if (!state.user) { b.hidden = true; $("#userMenu").hidden = true; return; }
  b.hidden = false;
  const name = state.user.name || state.user.email || "?";
  if (state.user.picture) { b.style.backgroundImage = `url("${state.user.picture}")`; b.textContent = ""; }
  else { b.style.backgroundImage = ""; b.textContent = name.trim()[0].toUpperCase(); }
  $("#userName").textContent = name;
  $("#userEmail").textContent = state.user.email || "";
  $("#menuAdmin").hidden = !["admin", "superadmin"].includes(state.user.role); // simple raccourci : l'admin vérifie le rôle côté serveur
}

// ---------- Écran : connexion ----------
function renderLogin() {
  const cfg = state.config || {};
  setView(`<section class="login">
    <img class="logo-big" src="/logo/ficheo-icone-app.svg" alt="">
    <h1>Bienvenue sur Fichéo</h1>
    <p class="lead">Moins de paperasse, plus de temps pour vos élèves.</p>
    ${lireInvitation() ? `<div class="alert alert-info" id="invitationLogin">${lireInvitation().type === "ecole" ? "<b>Invitation de votre école</b> Connectez-vous avec votre compte Google : ensuite, vous pourrez demander à rejoindre l’école." : "<b>Invitation d’un conseiller pédagogique</b> Connectez-vous avec votre compte de directeur : ensuite, vous pourrez rattacher votre école au secteur."}</div>` : ""}
    ${cfg.googleClientId ? '<div id="gbtn" class="gbtn"></div>' : ""}
    ${cfg.devLogin ? '<button id="devLogin" class="btn btn-ghost">Connexion de test (local)</button>' : ""}
    ${!cfg.googleClientId && !cfg.devLogin ? '<div class="alert alert-warning">La connexion n’est pas encore activée sur ce site. Revenez très bientôt.</div>' : ""}
    ${!navigator.onLine ? '<div class="alert alert-info">Vous êtes hors connexion. La première connexion demande internet ; ensuite, Fichéo fonctionne aussi sans réseau.</div>' : ""}
    <p class="notice">En vous connectant, vous créez votre espace Fichéo. Vos classes et vos résultats ne sont visibles que par vous. <a href="/confidentialite">Règles de confidentialité</a></p>
  </section>`);
  if (cfg.devLogin) $("#devLogin").onclick = () => api("/api/auth/dev", { method: "POST" }).then(onLogin).catch((e) => toast(e.message));
  if (cfg.googleClientId) mountGoogle(cfg.googleClientId);
}

function mountGoogle(clientId, tries = 0) {
  if (!window.google?.accounts?.id) { if (tries < 50) setTimeout(() => mountGoogle(clientId, tries + 1), 200); return; }
  google.accounts.id.initialize({
    client_id: clientId,
    callback: (r) => api("/api/auth/google", { method: "POST", body: JSON.stringify({ credential: r.credential }) }).then(onLogin).catch((e) => toast(e.message)),
    ux_mode: "popup",
  });
  const el = $("#gbtn");
  if (el) google.accounts.id.renderButton(el, { theme: "filled_blue", size: "large", shape: "pill", text: "continue_with", locale: "fr", width: Math.min(320, el.clientWidth || 320) });
}

function onLogin({ user, acces }) {
  state.user = user; setAcces(acces);
  localStorage.setItem("ficheo:user", JSON.stringify(user));
  loadStore(); renderUser(); setSync();
  toast(`Bonjour ${user.name || ""} !`);
  if (user.onboarded) allerInstaller("#/", true); else location.hash = "#/";
  render(); sync();
}

async function logout() {
  if (state.store.dirty.length && !confirm("Certaines modifications n’ont pas encore été envoyées. Elles resteront sur ce téléphone. Se déconnecter quand même ?")) return;
  try { await api("/api/auth/logout", { method: "POST" }); } catch {}
  window.google?.accounts?.id?.disableAutoSelect?.();
  state.user = null; state.acces = null; localStorage.removeItem("ficheo:user"); localStorage.removeItem("ficheo:acces"); localStorage.removeItem("ficheo:commande"); localStorage.removeItem(COMMUNAUTE);
  $("#userMenu").hidden = true; renderUser(); setSync(); location.hash = "#/"; render();
}

// ---------- Écran : mes classes ----------
function renderHome() {
  const list = liveClasses();
  const first = state.user?.name || ""; // nom complet : en Côte d'Ivoire le nom de famille vient souvent en premier
  const cards = list.map((c) => {
    const d = c.data, n = (d.eleves || []).length;
    return `<a class="card class-card" href="#/classe/${c.id}">
      <span class="badge">${ic("school")}</span>
      <span class="grow"><h2>${esc(d.classe || "Classe sans nom")}${d.annee ? ` <span class="muted" style="font-weight:600;font-size:15px">· ${esc(d.annee)}</span>` : ""}</h2>
      <span class="muted">${esc(d.ecole || "École non renseignée")} · <span class="num">${n}</span> élève${n > 1 ? "s" : ""}</span></span>
      ${ic("chev", "ic chev")}</a>`;
  }).join("");
  if (!list.length && sansMesClasses()) {
    // Directeur qui ne tient pas de classe : son école d'abord, sans « Mes classes »
    setView(`${bandeauPaiement()}${banniereAcces()}<div class="page-head"><div><p class="muted">Bonjour ${esc(first)} 👋</p><h1>Mon école</h1></div></div>${carteEspaceProfil()}
      <p class="muted small" id="sansClasse" style="margin:4px 4px 16px">Vous tenez aussi une classe ? Cochez « Je tiens aussi une classe » dans <a href="#/compte">Mon compte</a>.</p>
      <span id="newClass" hidden></span>${carteInstaller()}`);
    majCommunaute(); brancherInstaller(); majCarteEcole();
    return;
  }
  setView(`${bandeauPaiement()}${banniereAcces()}${carteEspaceProfil()}<div class="page-head"><div><p class="muted">Bonjour ${esc(first)} 👋</p><h1>Mes classes</h1></div></div>
    ${carteEnTete(list)}${carteEtape(list)}${cards || `<div class="card empty"><span class="badge mango" style="margin:0 auto 12px">${ic("users")}</span><h2>Créez votre première classe</h2><p style="margin-top:6px">${estBf() ? "C’est là que tout commence : ajoutez vos élèves une seule fois, ils serviront pour les notes, la fiche des résultats et les bulletins." : "Ajoutez vos élèves une seule fois : ils serviront pour le test ASER et vos autres fiches."}</p></div>`}
    <button id="newClass" class="btn btn-accent btn-block">${ic("plus")} Nouvelle classe</button>
    ${carteInstaller()}`);
  $("#newClass").onclick = newClass;
  const ouvrir = $("#etapeListe");
  if (ouvrir) ouvrir.onclick = () => { sessionStorage.setItem("ficheo:ouvrirListe", ouvrir.dataset.id); };
  majCommunaute();
  brancherInstaller();
  majCarteEcole();
}

// Carte « Prochaine étape » : guide les nouveaux inscrits jusqu'à leur première impression (classe → élèves → fiche), puis disparaît.
// Les élèves sont l'étape où beaucoup s'arrêtent : on propose tout de suite la photo de la liste.
function carteEtape(list) {
  if (!list.length || state.user?.aImprime) return "";
  const bf = estBf();
  const sansEleves = list.find((c) => !(c.data.eleves || []).length);
  const avecEleves = list.find((c) => (c.data.eleves || []).length);
  const barre = (n) => `<div class="etape-pas" aria-label="Étape ${n} sur 3">${[1, 2, 3].map((i) => `<span class="${i <= n ? "fait" : ""}"></span>`).join("")}</div>`;
  if (!avecEleves) {
    const c = sansEleves;
    return `<div class="card etape" id="carteEtape">${barre(2)}<p class="small muted">Prochaine étape · 2 sur 3</p>
      <h2>Ajoutez vos élèves</h2>
      <p>Le plus rapide : photographiez votre cahier d’appel ou votre liste. Fichéo lit les noms, vous vérifiez.</p>
      <a class="btn btn-accent btn-block" id="etapeListe" data-id="${esc(c.id)}" href="#/classe/${esc(c.id)}">${ic("camera")} Ajouter mes élèves</a></div>`;
  }
  const c = avecEleves;
  return `<div class="card etape" id="carteEtape">${barre(3)}<p class="small muted">Prochaine étape · 3 sur 3</p>
    <h2>${bf ? "Saisissez vos notes" : "Imprimez votre première fiche"}</h2>
    <p>${bf ? "Vos matières sont déjà prêtes : saisissez les notes de votre première évaluation. Fichéo calcule les moyennes et les rangs, et prépare la fiche des résultats et les bulletins." : "Vos élèves sont enregistrés. Ouvrez votre classe et choisissez une fiche : notes, test ASER, bulletins… Fichéo la remplit pour vous."}</p>
    <a class="btn btn-accent btn-block" id="etapeFiche" href="#/classe/${esc(c.id)}${bf ? "/notes" : ""}">${ic(bf ? "edit" : "print")} ${bf ? "Saisir mes notes" : "Ouvrir ma classe"}</a></div>`;
}

// Communauté : chaîne WhatsApp ouverte à tous + groupe des abonnés (mis en avant), puis Facebook et TikTok.
// Le serveur ne donne le lien du groupe qu'à ceux qui ont payé ; les autres voient le bouton « Réservé aux abonnés »,
// qui les mène aux formules. Gardé sur le téléphone pour s'afficher aussi sans réseau.
const COMMUNAUTE = "ficheo:communaute";
function carteCommunaute(c) {
  // 1) Chaîne WhatsApp : bouton vert, ouvert à tous. 2) Communauté VIP : cadenas tant que l'enseignant n'a pas payé.
  const chaine = c.chaine ? `<a class="btn btn-block wa bouton-communaute chaine-ficheo" href="${esc(c.chaine)}" target="_blank" rel="noopener">${ic("wa")}<span><b>Chaîne WhatsApp Fichéo</b><small>Ouverte à tous : les nouvelles de Fichéo</small></span></a>` : "";
  // Abonnement fini depuis la dernière visite (sans réseau) : on verrouille tout de suite, sans attendre le serveur
  const ouvert = !!c.groupe && !!c.jusqua && heureFiable().now < c.jusqua;
  const vip = !c.groupeExiste ? "" : ouvert
    ? `<a class="btn btn-block wa bouton-communaute groupe-abonnes vip" href="${esc(c.groupe)}" target="_blank" rel="noopener">${ic("wa")}<span><b>Groupe VIP WhatsApp</b><small>Vous êtes abonné : entrez dans le groupe</small></span></a>`
    : `<a class="btn btn-block btn-accent bouton-communaute groupe-abonnes vip verrou" href="#/abonnement">${ic("lock")}<span><b>Groupe VIP WhatsApp</b><small>Réservé aux abonnés</small></span></a>`;
  // Réseaux : page Facebook et compte TikTok de Fichéo (liens réglés dans l'admin), côte à côte
  const reseau = (url, cls, icone, nom, sous) => url ? `<a class="btn reseau ${cls}" href="${esc(url)}" target="_blank" rel="noopener">${ic(icone)}<span><b>${nom}</b><small>${sous}</small></span></a>` : "";
  const reseaux = reseau(c.facebook, "facebook", "fb", "Facebook", "Suivre la page") + reseau(c.tiktok, "tiktok", "tiktok", "TikTok", "Vidéos tutos");
  if (!chaine && !vip && !reseaux) return "";
  return `<div class="card communaute" id="carteCommunaute"><b class="card-t">Rejoignez Fichéo</b>
    ${chaine || vip ? `<p class="muted small" style="margin:4px 0 12px">${ouvert ? "Dans le groupe VIP, vous recevez en premier les nouveautés, les conseils et les nouvelles fiches." : "Les abonnés reçoivent tout en premier dans le groupe VIP."}</p>` : `<p class="muted small" style="margin:4px 0 12px">Astuces, vidéos et nouveautés de Fichéo.</p>`}
    ${chaine}${vip}${reseaux ? `<div class="reseaux">${reseaux}</div>` : ""}</div>`;
}
async function majCommunaute() {
  const placer = (c) => {
    $("#carteCommunaute")?.remove();
    const avant = $("#newClass");
    if (c && avant) avant.insertAdjacentHTML("afterend", carteCommunaute(c));
  };
  try { placer(JSON.parse(localStorage.getItem(COMMUNAUTE))); } catch {}
  if (!navigator.onLine) return;
  try {
    const r = await api("/api/me/communaute");
    localStorage.setItem(COMMUNAUTE, JSON.stringify(r));
    placer(r);
  } catch {}
}

// Bandeau d'état de l'accès : essai en cours, fin proche, essai terminé
function banniereAcces() {
  const s = statutAcces(), now = heureFiable().now;
  if (s.statut === "essai") {
    const r = resteTexte(s.fin - now), part = Math.max(4, Math.min(100, ((s.fin - now) / (ESSAI_JOURS * 86400_000)) * 100));
    return `<div class="trial" role="status"><div class="trial-n num">${r.n}</div><div class="grow"><b>${r.u} d’essai gratuit</b><span>Imprimez toutes vos fiches, sans limite.</span><div class="trial-bar"><i style="width:${part}%"></i></div><a class="trial-lien" href="#/abonnement">Voir les formules</a></div></div>`;
  }
  if (s.statut === "abonne" && s.fin - now < 3 * 86400_000) {
    return `<div class="alert alert-warning"><b>Votre accès se termine le ${new Date(s.fin).toLocaleDateString("fr-FR")}</b> Renouvelez pour continuer à imprimer. Les jours restants ne sont pas perdus.<a class="btn btn-accent btn-sm" href="#/abonnement" style="margin-top:10px">Renouveler</a></div>`;
  }
  if (s.statut === "expire") {
    if (s.fiches > 0) return `<div class="alert alert-info"><b>${s.fiches} fiche${s.fiches > 1 ? "s" : ""} dans votre carnet</b> Chaque fiche débloquée se réimprime gratuitement pendant 7 jours.<a class="btn btn-ghost btn-sm" href="#/abonnement" style="margin-top:10px">Voir les formules</a></div>`;
    return `<div class="alert alert-warning"><b>Votre essai gratuit est terminé</b> Vos fiches et vos notes sont toujours là : vous pouvez les remplir et voir leur aperçu. Pour les imprimer : toute l’année scolaire pour ${prixAnnee()}.<a class="btn btn-accent btn-sm" href="#/abonnement" style="margin-top:10px">Choisir une formule</a></div>`;
  }
  if (s.statut === "suspendu") return `<div class="alert alert-error"><b>Compte suspendu</b> Écrivez-nous sur WhatsApp pour en savoir plus.</div>`;
  if (s.statut === "horloge") return `<div class="alert alert-warning"><b>L’heure de votre téléphone semble incorrecte</b> Corrigez la date et l’heure, puis connectez-vous à internet pour vérifier votre accès.</div>`;
  return "";
}

// ---------- Installer Fichéo sur l'écran d'accueil ----------
// Android (Chrome) : le téléphone propose l'installation en un toucher (événement beforeinstallprompt).
// iPhone : Apple ne le permet pas ; on montre les 3 gestes (Partager → Sur l'écran d'accueil → Ajouter).
let invitInstall = null;
const PLUS_TARD = "ficheo:installer:plustard";
const estInstalle = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
const estIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const estMobile = () => estIOS() || /Android/i.test(navigator.userAgent);
const installPossible = () => !estInstalle() && (!!invitInstall || estMobile());
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault(); invitInstall = e;
  if (location.hash === "#/installer-app" && state.user?.onboarded) return render();
  if (!$("#installCard") && (!location.hash || location.hash === "#/") && state.user?.onboarded) render();
});
window.addEventListener("appinstalled", () => {
  invitInstall = null; $("#installCard")?.remove(); $("#installCompte")?.remove();
  if (location.hash === "#/installer-app") { const z = $("#instPage"); if (z) z.innerHTML = installFait(); brancherInstallPage(); }
  toast("Fichéo est installé : retrouvez son icône sur l’écran d’accueil.");
});

function carteInstaller() {
  if (!installPossible() || Date.now() - (+localStorage.getItem(PLUS_TARD) || 0) < 14 * 86400_000) return "";
  return `<div class="card install" id="installCard"><span class="badge mango">${ic("phone")}</span><div class="grow">
    <b class="card-t">Installez Fichéo sur votre téléphone</b>
    <p class="muted small">Une icône sur l’écran d’accueil, comme une application. Rien à télécharger, et Fichéo s’ouvre même sans réseau.</p>
    <div class="row-actions"><button class="btn btn-accent btn-sm" data-installer>${ic("phone")} Installer Fichéo</button><button class="btn btn-text btn-sm" id="installPlusTard">Plus tard</button></div></div></div>`;
}
function brancherInstaller() {
  document.querySelectorAll("[data-installer]").forEach((b) => (b.onclick = installer));
  const pt = $("#installPlusTard");
  if (pt) pt.onclick = () => { localStorage.setItem(PLUS_TARD, String(Date.now())); $("#installCard")?.remove(); toast("D’accord. Le bouton reste dans Mon compte."); };
}
async function installer() {
  if (invitInstall) {
    const e = invitInstall; invitInstall = null;
    try { await e.prompt(); const { outcome } = await e.userChoice; if (outcome !== "accepted") toast("Pas de souci : vous pourrez installer Fichéo plus tard."); }
    catch { guideInstaller(); }
    return;
  }
  guideInstaller();
}
// Les gestes à faire soi-même (iPhone, ou navigateur qui ne propose pas l'installation directe)
const etapesInstaller = (ios = estIOS()) => ios
  ? [["share", "Touchez le bouton <b>Partager</b>, en bas de l’écran dans Safari (le carré avec une flèche)."], ["plussq", "Faites défiler et touchez <b>Sur l’écran d’accueil</b>."], ["check", "Touchez <b>Ajouter</b>, en haut à droite."]]
  : [["dots", "Touchez les <b>trois points ⋮</b>, en haut à droite de Chrome."], ["phone", "Touchez <b>Installer l’application</b> ou <b>Ajouter à l’écran d’accueil</b>."], ["check", "Confirmez avec <b>Installer</b> ou <b>Ajouter</b>."]];
function guideInstaller() {
  const ios = estIOS(), etapes = etapesInstaller(ios);
  const bg = document.createElement("div");
  bg.className = "sheet-bg";
  bg.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="instTitre">
    <h2 id="instTitre">Installer Fichéo</h2>
    <p>${ios ? "Ouvrez Fichéo dans <b>Safari</b>, puis :" : "Ouvrez Fichéo dans <b>Chrome</b>, puis :"}</p>
    <ol class="inst-etapes">${etapes.map(([i, t], k) => `<li><span class="badge">${ic(i)}</span><span><b class="num">${k + 1}.</b> ${t}</span></li>`).join("")}</ol>
    <p class="small">L’icône Fichéo apparaît avec vos autres applications. <a href="/installer" target="_blank" rel="noopener">Voir le guide en images</a></p>
    <div class="row-actions"><button class="btn btn-accent" id="instOk">J’ai compris</button></div>
  </div>`;
  document.body.appendChild(bg);
  const close = () => bg.remove();
  $("#instOk", bg).onclick = close;
  bg.addEventListener("click", (e) => { if (e.target === bg) close(); });
}

// ---------- Page « Installez Fichéo » (demande du propriétaire, 23/12/2026) ----------
// Beaucoup d'enseignants ne retrouvaient plus Fichéo (pas d'icône : il fallait retrouver le lien). Juste après l'inscription,
// et à la connexion sur un téléphone où Fichéo n'est pas installé (au plus une fois par jour), une page plein écran propose
// l'installation : un toucher sur Android (Chrome), les 3 gestes sur iPhone. Dans le navigateur de Facebook, Instagram…
// l'installation est impossible : on explique d'ouvrir le lien dans Chrome (ou Safari) et on propose de copier le lien.
const APRES_INSTALL = "ficheo:installer:apres", INSTALL_VU = "ficheo:installer:vu";
const dansAppli = () => /FBAN|FBAV|FB_IAB|FBIOS|Instagram|Line\/|MicroMessenger|; wv\)/i.test(navigator.userAgent);
function allerInstaller(dest, apresConnexion) {
  const vu = +localStorage.getItem(INSTALL_VU) || 0;
  if (estInstalle() || !estMobile() || (apresConnexion && Date.now() - vu < 86400_000)) { location.hash = dest; return; }
  localStorage.setItem(APRES_INSTALL, dest); localStorage.setItem(INSTALL_VU, String(Date.now()));
  location.hash = "#/installer-app";
}
const installFait = () => `<div class="inst-fait">${ic("check")}<h2>Fichéo est installé</h2>
  <p>Retrouvez l’icône <b>Fichéo</b> sur l’écran d’accueil de votre téléphone. La prochaine fois, ouvrez Fichéo avec cette icône : vous restez connecté.</p>
  <button class="btn btn-accent btn-block" id="instSuite">Continuer</button></div>`;
function brancherInstallPage() {
  const dest = localStorage.getItem(APRES_INSTALL) || "#/";
  const suite = () => { localStorage.removeItem(APRES_INSTALL); location.hash = dest; };
  const b = $("#instSuite"); if (b) b.onclick = suite;
  const n = $("#instNon"); if (n) n.onclick = suite;
  const i = $("#instBtn"); if (i) i.onclick = async () => {
    if (!invitInstall) { $("#instEtapes")?.scrollIntoView({ behavior: "smooth", block: "center" }); return; }
    const e = invitInstall; invitInstall = null;
    try { const { outcome } = await (e.prompt(), e.userChoice); if (outcome === "accepted") { $("#instPage").innerHTML = installFait(); brancherInstallPage(); } else render(); }
    catch { render(); }
  };
  const c = $("#instCopier"); if (c) c.onclick = async () => {
    const lien = location.origin + "/app/";
    try { await navigator.clipboard.writeText(lien); toast("Lien copié. Ouvrez Chrome et collez-le dans la barre d’adresse."); }
    catch { prompt("Copiez ce lien, puis ouvrez-le dans Chrome :", lien); }
  };
}
function renderInstallerApp() {
  if (estInstalle()) { location.hash = localStorage.getItem(APRES_INSTALL) || "#/"; localStorage.removeItem(APRES_INSTALL); return; }
  const ios = estIOS(), appli = dansAppli(), direct = !!invitInstall && !appli;
  const etapes = etapesInstaller(ios);
  setView(`<div class="inst-page" id="instPage">
    <img class="inst-icone" src="/logo/ficheo-icone-192.png" alt="">
    <h1>Dernière étape : installez Fichéo sur votre téléphone</h1>
    <p class="inst-pourquoi">Avec l’icône <b>Fichéo</b> sur votre écran d’accueil, vous ouvrez Fichéo en un toucher et <b>vous restez connecté</b>. Plus besoin de chercher le lien. Rien à payer, et Fichéo s’ouvre même sans réseau.</p>
    ${appli ? `<div class="alert alert-warning"><b>Vous êtes dans ${/Instagram/i.test(navigator.userAgent) ? "Instagram" : /FB/i.test(navigator.userAgent) ? "Facebook" : "une autre application"}.</b> Ici, Fichéo ne peut pas s’installer. Ouvrez-le dans ${ios ? "<b>Safari</b>" : "<b>Chrome</b>"} : touchez les trois points ⋮ ou ··· puis « Ouvrir dans ${ios ? "Safari" : "Chrome"} », ou copiez le lien.</div>
      <button class="btn btn-accent btn-block btn-lg" id="instCopier">${ic("copy")} Copier le lien de Fichéo</button>`
    : direct ? `<button class="btn btn-accent btn-block btn-lg" id="instBtn">${ic("phone")} Installer Fichéo</button>
      <p class="small muted inst-sous">Touchez « Installer » dans la fenêtre qui s’ouvre.</p>`
    : `<p class="inst-titre-etapes">${ios ? "Dans <b>Safari</b>, faites ces 3 gestes :" : "Dans <b>Chrome</b>, faites ces 3 gestes :"}</p>`}
    ${appli || direct ? "" : `<ol class="inst-etapes" id="instEtapes">${etapes.map(([i, t], k) => `<li><span class="badge">${ic(i)}</span><span><b class="num">${k + 1}.</b> ${t}</span></li>`).join("")}</ol>`}
    <p class="small inst-guide"><a href="/installer" target="_blank" rel="noopener">Voir le guide en images</a> · <a href="${waLien("Bonjour Fichéo, je n’arrive pas à installer l’application sur mon téléphone.")}" target="_blank" rel="noopener">Besoin d’aide ? WhatsApp</a></p>
    <button class="btn btn-text btn-block" id="instNon">Continuer sans installer</button>
  </div>`);
  brancherInstallPage();
}

// Prix de l'année scolaire affiché dans les messages : celui de la promotion en cours si le serveur en annonce une
const prixAnnee = () => (state.config && state.config.promo && state.config.promo.prixNormal ? `${prixTexte(state.config.promo.prix)} au lieu de ${prixTexte(state.config.promo.prixNormal)} jusqu’au ${state.config.promo.finTexte}` : "2 500 F");
const prixAnneeCourt = () => (state.config && state.config.promo && state.config.promo.prixNormal ? prixTexte(state.config.promo.prix) : "2 500 F");

// ---------- Impression : autorisée, avec mention d'essai, ou verrouillée ----------
// Appelée par chaque écran « Fiche à imprimer » (ASER, plan de session, réflexion), après l'affichage.
const RAISONS = {
  // Ancien abonné (abonnement fini, pas renouvelé) : la fiche reste floutée comme après l'essai, avec un message qui parle de l'abonnement
  get expire() { const a = state.acces || {}; return [a.abonneJusqua ? "Votre abonnement est terminé" : "Votre essai gratuit est terminé", `Votre fiche est prête et enregistrée. Pour l’imprimer${a.abonneJusqua ? " à nouveau" : ""} : toute l’année scolaire pour ${prixAnnee()}.`]; },
  essaiLecon: ["Essai gratuit : une fiche de leçon par matière", "Vous avez déjà imprimé votre fiche d’essai dans cette matière. Pour imprimer celle-ci, choisissez une formule."],
  lecon: ["Les fiches de leçon ont leur propre formule", "Votre fiche est prête et enregistrée. Pour l’imprimer : formule « Fiches de leçon + IA » au mois, ou une fiche de leçon à l’unité."],
  nouveau: ["Terminez votre inscription", "Votre essai gratuit de 14 jours commence à la fin de l’inscription."],
  suspendu: ["Compte suspendu", "Écrivez-nous sur WhatsApp pour en savoir plus."],
  horloge: ["L’heure de votre téléphone semble incorrecte", "Corrigez la date et l’heure, puis connectez-vous à internet."],
  inconnu: ["Connexion nécessaire", "Connectez-vous à internet une fois pour vérifier votre accès."],
};
// Polices des fiches (Arimo et Tinos, intégrées à Fichéo) : on attend qu'elles soient prêtes avant
// d'imprimer, sinon le téléphone mettrait sa propre police (parfois fantaisie) dans le PDF.
const POLICES_FICHE = ["400 10pt 'Fiche Sans'", "700 10pt 'Fiche Sans'", "italic 400 10pt 'Fiche Sans'",
  "400 10pt 'Fiche Serif'", "700 10pt 'Fiche Serif'", "italic 400 10pt 'Fiche Serif'",
  "400 10pt 'Fiche Calibri'", "700 10pt 'Fiche Calibri'", "600 10pt 'Fiche Etroite'"];
function chargerPolicesFiche() {
  if (!document.fonts?.load) return Promise.resolve();
  const toutes = Promise.all(POLICES_FICHE.map((f) => document.fonts.load(f, "Éé"))).catch(() => {});
  return Promise.race([toutes, new Promise((r) => setTimeout(r, 4000))]); // jamais bloqué plus de 4 s
}
// Carnet : débloque une fiche auprès du serveur (retire 1 fiche du carnet), après confirmation de l'enseignant.
// Renvoie true si la fiche peut être imprimée.
async function debloquerAvecCarnet(type, ficheId) {
  const s = statutAcces(type, ficheId);
  if (!navigator.onLine) { toast("Connectez-vous à internet pour débloquer cette fiche. Ensuite, la réimpression marche sans réseau."); return false; }
  if (!confirm(`Utiliser 1 ${s.unite ? "de vos fiches de leçon à l’unité" : "fiche de votre carnet"} pour celle-ci ? Il vous en restera ${s.fiches - 1}. Vous pourrez la réimprimer gratuitement pendant 7 jours, même après des corrections.`)) return false;
  try {
    const r = await api("/api/fiches/debloquer", { method: "POST", body: JSON.stringify({ type, fiche: ficheId }) });
    setAcces(r.acces);
    if (r.resultat === "debloquee") toast(`Fiche débloquée jusqu’au ${jourFr(r.jusqua)}.`);
    return true;
  } catch (e) {
    if (e.status === 409) { if (e.data && e.data.acces) setAcces(e.data.acces); toast(e.message || "Votre carnet est vide. Choisissez une formule pour imprimer."); location.hash = "#/abonnement"; return false; }
    toast(e.message || "Connexion trop lente. Réessayez dans un instant.");
    return false;
  }
}
// Pour l'export Excel (même règle que l'impression) : essai, année scolaire, ou fiche débloquée avec le carnet
async function autoriserFiche(type, ficheId) {
  const s = statutAcces();
  if (s.peutImprimer) return s.statut;
  if (ficheDebloquee(ficheId)) return "carnet";
  if (s.fiches > 0 && !["suspendu", "horloge", "inconnu"].includes(s.statut) && (await debloquerAvecCarnet(type, ficheId))) return "carnet";
  if (!(s.fiches > 0)) { toast(`Pour exporter : toute l’année scolaire pour ${prixAnnee()}.`); location.hash = "#/abonnement"; }
  return null;
}
// Aperçu d'une fiche pas encore débloquée (demande du propriétaire, 20/12/2026) : un site ne peut pas empêcher une capture
// d'écran, alors on ne montre rien à recopier : l'en-tête est lisible, la moitié gauche est floutée dès l'ouverture, la droite légèrement (voile dans
// le filigrane, gardé quand la fiche est redessinée). Filigrane au nom et au numéro de l'enseignant, fiche visible 30 secondes puis floutée,
// floutée aussi dès que l'application passe en arrière-plan (aperçu des applications récentes). Recharger la page relance l'aperçu.
const APERCU_SECONDES = 30;
function apercuLimite(fiche, wrap) {
  const u = state.user || {}, marque = [u.nom || u.name, u.whatsapp ? telAffiche(u.whatsapp) : ""].filter(Boolean).join(" · ");
  fiche.insertAdjacentHTML("beforeend", `<div class="filigrane" aria-hidden="true"><div class="voiles"></div>${`<span>APERÇU – FICHÉO${marque ? ` · ${esc(marque)}` : ""}</span>`.repeat(60)}</div>`);
  wrap.insertAdjacentHTML("beforebegin", `<p class="small muted apercu-info">Aperçu : une partie de la fiche est floutée. Débloquez l’impression pour voir toute la fiche.</p>`);
  const finir = () => {
    if (!wrap.isConnected || !document.body.classList.contains("print-locked") || wrap.classList.contains("apercu-fini")) return;
    wrap.classList.add("apercu-fini");
    wrap.insertAdjacentHTML("beforeend", `<div class="apercu-fin"><b>Aperçu terminé</b><span>Pour voir et imprimer cette fiche, débloquez l’impression.</span></div>`);
    const info = wrap.previousElementSibling; if (info && info.classList.contains("apercu-info")) info.textContent = "Aperçu terminé.";
  };
  const cache = () => { if (document.hidden) finir(); };
  // Voiles placés page par page (un bulletin = une page par élève), recalculés quand la fiche est redessinée
  let prevu = 0; const placer = () => { if (!prevu) prevu = requestAnimationFrame(() => { prevu = 0; placerVoiles(fiche); }); };
  const ro = window.ResizeObserver ? new ResizeObserver(placer) : null, mo = new MutationObserver(placer);
  ro?.observe(fiche); mo.observe(fiche, { childList: true }); placerVoiles(fiche);
  wrap._apercu = { t: setTimeout(finir, APERCU_SECONDES * 1000), cache, obs: [ro, mo] };
  document.addEventListener("visibilitychange", cache);
  window.addEventListener("hashchange", () => finApercuLimite(wrap), { once: true });
}
// Sur chaque page : titre et en-tête lisibles ; à partir du premier tableau (après la fiche d'identité de l'élève),
// moitié gauche floutée, moitié droite légèrement. Sans tableau en haut : juste après le titre, sinon à 18 % de la page.
function placerVoiles(fiche) {
  const zone = $(".filigrane .voiles", fiche); if (!zone) return;
  const r0 = fiche.getBoundingClientRect(), k = r0.height ? fiche.offsetHeight / r0.height : 1;
  const pages = [...fiche.querySelectorAll(".fiche-page")], liste = pages.length ? pages : [fiche];
  zone.innerHTML = liste.map((pg) => {
    const r = pg.getBoundingClientRect(), t = [...pg.children].find((c) => c.tagName === "TABLE" && !c.classList.contains("bn-id"));
    let debut = t ? t.getBoundingClientRect().top - r.top : 0;
    if (!t || debut > r.height * 0.45) { // pas de tableau en haut (certificat…) : juste après le titre
      const ti = [...pg.children].find((c) => /titre|cadre/.test(c.className));
      debut = ti && ti.getBoundingClientRect().bottom - r.top < r.height * 0.45 ? ti.getBoundingClientRect().bottom - r.top + 6 : r.height * 0.18;
    }
    const haut = (r.top - r0.top + debut) * k, h = (r.height - debut) * k;
    return `<div class="voile" style="top:${haut}px;height:${h}px"></div><div class="voile voile-leger" style="top:${haut}px;height:${h}px"></div>`;
  }).join("");
}
function finApercuLimite(wrap) {
  if (wrap._apercu) { clearTimeout(wrap._apercu.t); wrap._apercu.obs.forEach((o) => o?.disconnect()); document.removeEventListener("visibilitychange", wrap._apercu.cache); wrap._apercu = null; }
  wrap.classList.remove("apercu-fini"); $(".apercu-fin", wrap)?.remove();
  const info = wrap.previousElementSibling; if (info && info.classList.contains("apercu-info")) info.remove();
}
// ficheId : identifiant de la fiche (« classe:aser », « classe:plan:id », « classe:notes:2 »…), pour le carnet
// Essai : prend la fiche d'essai de la matière auprès du serveur (après confirmation). Renvoie true si elle peut être imprimée.
async function prendreFicheEssai(ficheId, disc) {
  if (!navigator.onLine) { toast("Connectez-vous à internet pour imprimer votre fiche d’essai. Ensuite, la réimpression marche sans réseau."); return false; }
  if (!confirm(`Pendant l’essai gratuit, vous pouvez imprimer une fiche de leçon par matière. Utiliser celle de ${nomMatiere(disc)} pour cette fiche ? Vous pourrez la réimprimer pendant tout l’essai, même après des corrections.`)) return false;
  try {
    await sync(); // la fiche doit être enregistrée sur le serveur, qui y lit la matière
    const r = await api("/api/fiches/debloquer", { method: "POST", body: JSON.stringify({ type: "lecon", fiche: ficheId }) });
    setAcces(r.acces);
    return r.resultat === "essai" || r.resultat === "illimite";
  } catch (e) {
    if (e.acces) setAcces(e.acces);
    toast(e.message || "Connexion trop lente. Réessayez dans un instant.");
    if (e.status === 409 && e.data && e.data.essaiPris) location.reload();
    return false;
  }
}
function porteImpression(type, ficheId) {
  const s = statutAcces(type, ficheId), btn = $("#print"), wrap = $(".fiche-wrap"), fiche = $("#fiche");
  $("#essai-page")?.remove(); document.body.classList.remove("print-locked");
  const imprimer = async (pendant) => { journalImpression(type, pendant, ficheId); await chargerPolicesFiche(); window.print(); };
  if (type === "ecole") return porteEcole(s, btn, fiche, wrap, imprimer);
  if (s.peutImprimer) {
    // Pendant l'essai : petite mention en bas de chaque page imprimée (marge de la page, hors du tableau)
    if (s.statut === "essai") document.head.insertAdjacentHTML("beforeend",
      `<style id="essai-page">@page { @bottom-center { content: "Imprimé avec Fichéo – essai gratuit"; font: 6pt "Fiche Sans", Arial, sans-serif; color: #555; } }</style>`);
    chargerPolicesFiche();
    btn.onclick = () => imprimer(s.statut);
    return true;
  }
  const libre = ["suspendu", "horloge", "inconnu"].includes(s.statut) ? 0 : ficheDebloquee(ficheId);
  if (libre) {
    // Fiche déjà débloquée avec le carnet : réimpression gratuite, même sans connexion
    chargerPolicesFiche();
    btn.closest(".row-actions").insertAdjacentHTML("afterend", `<p class="small carnet-info" style="margin:-8px 0 16px">${ic("check")} Fiche débloquée : réimpression gratuite jusqu’au <b class="num">${jourFr(libre)}</b>.</p>`);
    btn.onclick = () => imprimer("carnet");
    return true;
  }
  if (s.essaiLibre) {
    // Essai : la première fiche de leçon d'une matière devient la fiche d'essai, après confirmation et accord du serveur
    chargerPolicesFiche();
    btn.innerHTML = `${ic("print")} Imprimer (votre fiche d’essai en ${esc(nomMatiere(s.essaiLibre))})`;
    btn.onclick = async () => {
      btn.disabled = true;
      const ok = await prendreFicheEssai(ficheId, s.essaiLibre);
      btn.disabled = false;
      if (!ok) return;
      document.head.insertAdjacentHTML("beforeend",
        `<style id="essai-page">@page { @bottom-center { content: "Imprimé avec Fichéo – essai gratuit"; font: 6pt "Fiche Sans", Arial, sans-serif; color: #555; } }</style>`);
      btn.innerHTML = `${ic("print")} Imprimer ou enregistrer en PDF`;
      btn.onclick = () => imprimer("essai");
      imprimer("essai");
    };
    return true;
  }
  // Verrouillé : aperçu avec filigrane, impression remplacée par un message
  document.body.classList.add("print-locked");
  apercuLimite(fiche, wrap);
  view.insertAdjacentHTML("beforeend", `<div class="print-locked-msg"><h1>Débloquez l’impression de cette fiche</h1><p>Votre fiche est enregistrée dans Fichéo. Pour l’imprimer, choisissez une formule dans l’application.</p></div>`);
  // Le filigrane reste la vraie protection ; on évite aussi la copie trop facile de l'aperçu
  ["contextmenu", "dragstart", "selectstart", "copy"].forEach((ev) => wrap.addEventListener(ev, (e) => e.preventDefault()));
  if (s.fiches > 0 && !["suspendu", "horloge", "inconnu"].includes(s.statut)) {
    // Carnet : le bouton annonce le coût ; la fiche n'est retirée qu'après confirmation et accord du serveur
    btn.innerHTML = s.unite ? `${ic("print")} Imprimer (1 fiche de leçon à l’unité, il en reste ${s.fiches})` : `${ic("print")} Imprimer (1 fiche de votre carnet, il en reste ${s.fiches})`;
    btn.onclick = async () => {
      btn.disabled = true;
      const ok = await debloquerAvecCarnet(type, ficheId);
      btn.disabled = false;
      if (!ok) return;
      document.body.classList.remove("print-locked"); $(".filigrane", fiche)?.remove(); $(".print-locked-msg")?.remove(); finApercuLimite(wrap);
      btn.innerHTML = `${ic("print")} Imprimer ou enregistrer en PDF`;
      btn.onclick = () => imprimer("carnet");
      imprimer("carnet");
    };
    return false;
  }
  const [titre, texte] = s.horsMois ? ["Fiche datée hors de votre mois", "Avec la formule au mois, vous imprimez les fiches de leçon datées pendant votre mois (7 jours de marge avant et après). Changez la date de la fiche, ou prenez une fiche de leçon à l’unité."]
    : RAISONS[s.statut] || RAISONS.inconnu;
  const actions = btn.closest(".row-actions");
  actions.innerHTML = s.statut === "lecon" || (s.statut === "essaiLecon" && s.unite)
    ? `<a class="btn btn-accent btn-block" href="#/abonnement">${ic("print")} Débloquer l’impression</a><p class="muted small" style="text-align:center;margin-top:6px;width:100%">Année scolaire : ${prixAnneeCourt()}</p>`
    : s.statut === "expire" || s.statut === "essaiLecon"
    ? `<a class="btn btn-accent btn-block" href="#/abonnement">${ic("print")} Débloquer l’impression</a><p class="muted small" style="text-align:center;margin-top:6px;width:100%">Année scolaire : ${prixAnneeCourt()}</p>`
    : `<a class="btn btn-ghost btn-block" href="${waLien()}" target="_blank" rel="noopener">Besoin d’aide ? WhatsApp</a>`;
  actions.insertAdjacentHTML("beforebegin", `<div class="alert alert-warning"><b>${titre}</b> ${texte}</div>`);
  actions.nextElementSibling?.remove(); // consignes d'impression, inutiles ici
  return false;
}
// Fiches de l'école (directeur) : pendant l'essai, ou avec l'espace directeur (formule école ou espace seul).
// Ni l'année scolaire ni le carnet d'un enseignant ne suffisent. Le serveur applique la même règle.
function porteEcole(s, btn, fiche, wrap, imprimer) {
  const a = state.acces || {}, h = heureFiable();
  const espace = h.ok && a.statut !== "suspendu" && a.espaceJusqua && h.now < a.espaceJusqua;
  const essai = h.ok && a.statut !== "suspendu" && a.essaiFin && h.now < a.essaiFin;
  // Conseiller pédagogique reconnu (fiches des écoles de son secteur) et inspection : droits décidés par le serveur
  const p = profilDe(state.user);
  if (a.statut !== "suspendu" && p === "conseiller" && a.conseillerReconnu && a.conseillerImprime) { chargerPolicesFiche(); btn.onclick = () => imprimer(a.conseillerImprime); return true; }
  if (a.statut !== "suspendu" && p === "inspection" && a.ieppImprime) { chargerPolicesFiche(); btn.onclick = () => imprimer(a.ieppImprime); return true; }
  if (espace || essai) {
    if (!espace) document.head.insertAdjacentHTML("beforeend",
      `<style id="essai-page">@page { @bottom-center { content: "Imprimé avec Fichéo – essai gratuit"; font: 6pt "Fiche Sans", Arial, sans-serif; color: #555; } }</style>`);
    chargerPolicesFiche();
    btn.onclick = () => imprimer(espace ? "espace" : "essai");
    return true;
  }
  document.body.classList.add("print-locked");
  apercuLimite(fiche, wrap);
  ["contextmenu", "dragstart", "selectstart", "copy"].forEach((ev) => wrap.addEventListener(ev, (e) => e.preventDefault()));
  const actions = btn.closest(".row-actions");
  actions.innerHTML = a.statut === "suspendu" || !h.ok
    ? `<a class="btn btn-ghost btn-block" href="${waLien()}" target="_blank" rel="noopener">Besoin d’aide ? WhatsApp</a>`
    : p === "conseiller" ? `<a class="btn btn-accent btn-block" href="#/secteur/formule">${ic("print")} Débloquer l’impression</a>`
    : p === "inspection" ? `<a class="btn btn-ghost btn-block" href="#/iepp">Mon inspection</a>`
    : `<a class="btn btn-accent btn-block" href="#/ecole/formule">${ic("print")} Débloquer l’impression</a>`;
  actions.insertAdjacentHTML("beforebegin", p === "conseiller"
    ? `<div class="alert alert-warning"><b>Fiches de l’école</b> Elles s’impriment quand votre secteur est reconnu (2 écoles vérifiées), avec l’espace conseiller ou la formule de votre inspection.</div>`
    : p === "inspection" ? `<div class="alert alert-warning"><b>Fiches de l’école</b> Elles s’impriment quand la formule de l’inspection est en cours. L’inspecteur la renouvelle dans Mon inspection.</div>`
    : `<div class="alert alert-warning"><b>Fiches de l’école</b> Pour les imprimer : la formule école (vos enseignants couverts, espace directeur inclus) ou l’espace directeur seul.</div>`);
  return false;
}
// Fichier « Excel » : CSV lu par Excel en français (« ; », BOM UTF-8). Une cellule qui commence par = + - @ est
// préfixée d'une apostrophe, pour qu'Excel ne l'exécute jamais comme une formule.
function celluleCsv(v) { let t = v == null ? "" : String(v); if (/^[=+\-@\t\r]/.test(t)) t = "'" + t; return /[";\n\r]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; }
function telechargerCsv(lignes, nom) {
  const csv = "\uFEFF" + lignes.map((l) => l.map(celluleCsv).join(";")).join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  a.download = `ficheo-${String(nom).replace(/[^\wÀ-ÿ-]+/g, "-")}.csv`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  toast("Fichier enregistré : ouvrez-le avec Excel ou Google Sheets.");
}
const dateFrCourte = (iso) => (/^\d{4}-\d{2}-\d{2}$/.test(iso || "") ? iso.split("-").reverse().join("/") : "");
// Liste de la classe en Excel : ce sont les données de l'enseignant, l'export est gratuit (comme « Télécharger mes données »)
function exporterListe(id) {
  const d = state.store.classes[id].data, eleves = (d.eleves || []).filter((e) => String(e.nom || "").trim());
  if (!eleves.length) { toast("Ajoutez d’abord vos élèves."); return; }
  const lignes = [["N°", "Nom et prénoms", "Sexe", "Date de naissance", "Âge", "Matricule", "Statut", "Sco-Clas", "Sco-Total"],
    ...eleves.map((e, i) => { const s = scolarite(d, e), age = e.dateNaissance ? ageEleve(e.dateNaissance) : null;
      return [i + 1, e.nom, e.sexe === "G" || e.sexe === "F" ? e.sexe : "", dateFrCourte(e.dateNaissance), age == null ? "" : age, e.matricule || "", s.statut, s.clas, s.total]; })];
  telechargerCsv(lignes, `${d.classe || niveauClasse(d) || "classe"}-liste`);
}
// Statistique : est-ce que les maîtres impriment ? (sans bloquer l'impression si le réseau manque)
function journalImpression(type, pendant, fiche) {
  if (!navigator.onLine) return;
  if (state.user && !state.user.aImprime) state.user.aImprime = true;
  fetch("/api/impressions", { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify({ type, pendant, fiche }), keepalive: true })
    .then((r) => (r.ok ? r.json() : {})).then((r) => { if (r.nomFiches) { appliquerNomFiches(r.nomFiches); saveStore(); } if (r.proposerAvis) proposerAvisApresImpression(); }).catch(() => {});
}

// ---------- Écran : formules (année scolaire ou carnet de fiches) ----------
// Valeurs de départ, remplacées par celles du serveur (qui fait foi) dès qu'elles arrivent
const OFFRES = [
  { code: "annee", nom: "Année scolaire", type: "annee_scolaire", prix: 2500, tag: "Recommandé" },
];
const moisFr = (t) => new Date(t - 1).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const detailOffre = (o, finAnnee) => o.type === "carnet"
  ? `${o.fiches} fiches à imprimer quand vous voulez, valables 12 mois${leconsAPart() ? " (sauf les fiches de leçon)" : ""}. Chaque fiche se réimprime gratuitement pendant 7 jours.`
  : o.type === "annee_scolaire" ? `${o.promo ? `<b class="promo-offre">${esc(o.promo.libelle)} : prix réduit jusqu’au ${esc(o.promo.finTexte)}.</b> ` : ""}Impression illimitée de toutes vos fiches${leconsAPart() ? " (les fiches toutes prêtes sont à part)" : ""} jusqu’au ${finAnnee ? moisFr(finAnnee) : "31 août"}, aussi sans connexion.`
  : o.type === "lecons" ? `Impression des fiches de leçon datées pendant vos ${o.jours || 30} jours (7 jours de marge avant et après) et aide par l’IA pour les remplir. Pas de prélèvement automatique : vous renouvelez quand vous voulez.`
  : o.type === "fiches_pretes" ? `Toutes les fiches toutes prêtes de vos classes, avec votre en-tête${o.fin ? `, jusqu’au ${moisFr(o.fin)} (fin du trimestre)` : " jusqu’à la fin du trimestre"}. S’ajoute à votre abonnement à l’année.`
  : o.type === "lecture_unite" ? `${o.fiches > 1 ? `${o.fiches} fiches de lecture CI-CP` : "Une fiche de lecture CI-CP (un son, 4 séances)"} à imprimer quand vous voulez, valable 12 mois. Elle se réimprime gratuitement pendant 7 jours.`
  : o.type === "lecon_unite" ? `${o.fiches > 1 ? `${o.fiches} fiches de leçon` : "Une fiche de leçon"} à imprimer quand vous voulez, valable 12 mois. Elle se réimprime gratuitement pendant 7 jours.`
  : `${o.jours} jours d’impression illimitée`;
const prixTexte = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0") + "\u00a0F"; // 10 000 F, espaces insécables
// Ce que Fichéo fait pour l'enseignant, dit simplement en haut de la page des formules (demande du propriétaire, 26/12/2026)
const atoutsFicheo = () => (estBf() ? [
  ["📋", "Votre liste de classe", "photographiez la liste écrite à la main : Fichéo l’écrit pour vous."],
  ["📝", "Notes et moyennes", "les moyennes et les rangs se calculent tout seuls, et les fiches de résultats sont prêtes à imprimer."],
  ["📶", "Même sans connexion", "vos classes restent sur le téléphone et sont sauvegardées dès que le réseau revient."],
] : [
  ["📋", "Votre liste de classe", "photographiez la liste écrite à la main : Fichéo l’écrit pour vous."],
  ["✅", "L’appel du jour", "un toucher par absent ; le registre du mois se remplit et s’imprime."],
  ["📝", "Notes, moyennes et rangs", "calculés tout seuls ; fiches de résultats et bulletins prêts, avec la photo de l’élève."],
  ["📚", "Les fiches PNAPAS", "test ASER, plans de session, fiches de réflexion et fiches pratiques, au bon format."],
  ["🗓️", "Les fiches de leçon APC", "l’en-tête se remplit d’après les progressions officielles de la semaine."],
  ["📊", "Et aussi", "répartition mensuelle, tableau récapitulatif, journal de classe, groupes d’EPS, export Excel."],
  ["👪", "Les parents", "ils suivent les absences et les notes de leur enfant, si vous le voulez."],
  ["📶", "Même sans connexion", "vos classes restent sur le téléphone et sont sauvegardées dès que le réseau revient."],
]);
const carteAtouts = () => { const li = ([i, t, d]) => `<li style="display:flex;gap:10px;margin:0 0 10px"><span aria-hidden="true" style="font-size:1.3em;line-height:1.2">${i}</span><span><b>${t}</b> : ${d}</span></li>`, a = atoutsFicheo();
  return `<section class="card" style="margin-bottom:14px"><h2>Ce que Fichéo fait pour vous</h2>
  <ul style="list-style:none;margin:10px 0 0;padding:0">${a.slice(0, 4).map(li).join("")}</ul>
  ${a.length > 4 ? `<details><summary class="btn btn-text btn-sm" style="padding-left:0">Voir tout ce que fait Fichéo</summary><ul style="list-style:none;margin:10px 0 0;padding:0">${a.slice(4).map(li).join("")}</ul></details>` : ""}</section>`; };
function renderAbonnement(cible) {
  const s = statutAcces(), sl = statutAcces("lecon"), L = (state.acces && state.acces.lecons) || null, h = heureFiable();
  let choix = "annee", offres = OFFRES, ouvert = false;
  const carteOffre = (o, finAnnee) => `<button type="button" class="offre ${o.code === choix ? "on" : ""}" data-o="${esc(o.code)}" aria-pressed="${o.code === choix}">
      ${o.tag ? `<span class="tag">${esc(o.tag)}</span>` : ""}<span class="radio" aria-hidden="true"></span>
      <span class="grow"><b>${esc(o.nom)}</b><span class="muted small">${detailOffre(o, finAnnee)}</span></span><span class="prix num">${o.prixNormal ? `<s class="muted">${prixTexte(o.prixNormal)}</s> ` : ""}${prixTexte(o.prix)}</span></button>`;
  setView(`<a href="#/" class="btn btn-text back">${ic("back")} Mes classes</a>
    <div class="page-head"><div><h1>Imprimez vos fiches</h1><p class="muted">Fiches de résultats, bilans, export Excel, fiches ASER, plans de session et fiches de réflexion, pour toutes vos classes.</p></div></div>
    ${carteAtouts()}
    ${s.statut === "abonne" ? `<div class="alert alert-success"><b>${state.acces && state.acces.aVie ? "Accès à vie : toutes les fonctionnalités de Fichéo" : `Impression illimitée jusqu’au ${jourFr(s.fin)}`}</b> ${leconsAPart() && !(state.acces && state.acces.pretesJusqua > h.now) ? "Les fiches toutes prêtes ont leur propre formule (ci-dessous). " : ""}Un nouvel achat de l’année scolaire part de cette date.</div>` : ""}
    ${state.acces && state.acces.pretesJusqua > h.now ? `<div class="alert alert-success"><b>Fiches toutes prêtes jusqu’au ${jourFr(state.acces.pretesJusqua - 1)}</b> Un nouveau trimestre part de cette date.</div>` : ""}
    ${s.fiches > 0 ? `<div class="alert alert-info"><b>${s.fiches} fiche${s.fiches > 1 ? "s" : ""} dans votre carnet</b> Valables jusqu’au ${jourFr(s.fichesJusqua)}. Un nouveau carnet s’ajoute à ces fiches.</div>` : ""}
    ${L && L.jusqua && h.now < L.jusqua ? `<div class="alert alert-success"><b>Fiches de leçon + IA jusqu’au ${jourFr(L.jusqua)}</b> Un nouveau mois part de cette date.</div>`
      : L && h.now >= L.bascule && L.fondateurJusqua && h.now < L.fondateurJusqua ? `<div class="alert alert-success"><b>Premier abonné : fiches de leçon et aide par l’IA incluses jusqu’au ${jourFr(L.fondateurJusqua)}</b> Merci de nous avoir fait confiance dès le début.</div>` : ""}
    ${sl.unite && sl.fiches > 0 ? `<div class="alert alert-info"><b>${sl.fiches} fiche${sl.fiches > 1 ? "s" : ""} de leçon à l’unité</b> Valables jusqu’au ${jourFr(sl.fichesJusqua)}.</div>` : ""}
    ${L && h.now < L.bascule ? `<div class="alert alert-info"><b>Avantage des premiers abonnés</b> ${s.statut === "abonne" ? `Vous gardez les fiches toutes prêtes et l’aide par l’IA jusqu’au ${jourFr(s.fin - 1)}.` : `Payez l’année scolaire avant le ${jourFr(L.bascule - 1)} : les fiches toutes prêtes et l’aide par l’IA restent incluses jusqu’au 31 août.`} À partir du ${jourFr(L.bascule)}, les fiches toutes prêtes deviennent une formule à part, au trimestre.</div>` : ""}
    <div id="modeTest"></div>
    <div id="offres">${OFFRES.map((o) => carteOffre(o)).join("")}</div>
    <p class="muted small" style="margin:4px 0 6px">Payez avec :</p>
    <div class="moyens"><span>Wave</span><span>Orange Money</span><span>MTN MoMo</span><span>Moov Money</span><span>Carte bancaire</span></div>
    <p class="muted small" style="margin-bottom:16px">Pas d’abonnement automatique : vous payez une fois, rien n’est prélevé ensuite. Saisir les notes, calculer les moyennes et voir les aperçus reste gratuit.</p>
    <button class="btn btn-accent btn-block" id="payer"></button>
    ${consigneOrange()}
    <p class="muted small" style="text-align:center;margin-top:16px"><a href="${waLien("Bonjour Fichéo, j'ai une question sur l'abonnement.")}" target="_blank" rel="noopener">Une question ? Écrivez-nous sur WhatsApp</a></p>`);
  // etat : "charge" (on attend le serveur), "ouvert", "ferme" (paiement pas encore ouvert), "erreur" (pas de réponse)
  let etat = "charge";
  const maj = () => { const o = offres.find((x) => x.code === choix) || offres[0]; const b = $("#payer");
    b.textContent = etat === "ouvert" ? `Payer ${prixTexte(o.prix)}` : etat === "charge" ? "Chargement…" : etat === "erreur" ? "Réessayer" : "Paiement bientôt disponible";
    b.disabled = etat === "charge";
    view.querySelectorAll(".offre").forEach((b) => { const on = b.dataset.o === choix; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); }); };
  view.querySelectorAll(".offre").forEach((b) => b.onclick = () => { choix = b.dataset.o; maj(); });
  // Prix et disponibilité : c'est le serveur qui fait foi
  const charger = () => {
    if (!navigator.onLine) { etat = "erreur"; return maj(); }
    etat = "charge"; maj();
    api("/api/paiement/offres", { signal: AbortSignal.timeout ? AbortSignal.timeout(20000) : undefined }).then((r) => {
      if (!$("#payer")) return;
      // Les offres actives du serveur, dans son ordre (l'année scolaire, mise en avant, est choisie d'avance)
      offres = r.offres.map((x) => ({ ...(OFFRES.find((o) => o.code === x.id) || {}), code: x.id, nom: x.nom, prix: x.prix_xof, prixNormal: x.prix_normal || null, promo: x.promo || null, jours: x.duree_jours,
        type: x.type, fiches: x.fiches, fin: x.fin || null, tag: x.mise_en_avant ? "Recommandé" : undefined }));
      if (!offres.length) offres = OFFRES;
      // Arrivée depuis une fiche de leçon verrouillée : la formule « Fiches de leçon + IA » est choisie d'avance
      if (cible === "lecons" && offres.some((o) => o.type === "lecons")) choix = offres.find((o) => o.type === "lecons").code;
      // Arrivée depuis les fiches toutes prêtes : la formule au trimestre est choisie d'avance (si l'enseignant est abonné à l'année)
      if (cible === "pretes" && offres.some((o) => o.type === "fiches_pretes")) choix = offres.find((o) => o.type === "fiches_pretes").code;
      if (cible === "lecture" && offres.some((o) => o.type === "lecture_unite")) choix = offres.find((o) => o.type === "lecture_unite").code;
      if (!offres.some((o) => o.code === choix)) choix = (offres.find((o) => o.tag) || offres[0]).code;
      $("#offres").innerHTML = offres.map((o) => carteOffre(o, r.finAnnee)).join("");
      view.querySelectorAll(".offre").forEach((b) => b.onclick = () => { choix = b.dataset.o; maj(); });
      etat = r.ouvert ? "ouvert" : "ferme";
      if (r.ouvert && r.modeTest) $("#modeTest").innerHTML = `<div class="alert alert-warning"><b>Mode test</b> Visible seulement par les administrateurs : aucun vrai argent n’est débité.</div>`;
      maj();
    }).catch(() => { if (!$("#payer")) return; etat = "erreur"; maj(); toast("Connexion trop lente. Appuyez sur « Réessayer »."); });
  };
  charger();
  $("#payer").onclick = async () => {
    if (etat === "erreur") return navigator.onLine ? charger() : toast("Connectez-vous à internet pour payer.");
    if (etat !== "ouvert") return toast("Le paiement en ligne arrive très bientôt. En attendant, écrivez-nous sur WhatsApp.");
    if (!navigator.onLine) return toast("Connectez-vous à internet pour payer.");
    const b = $("#payer"); b.disabled = true; b.textContent = "Ouverture du paiement…";
    try {
      const r = await api("/api/paiement/commande", { method: "POST", body: JSON.stringify({ offre: choix }) });
      localStorage.setItem("ficheo:commande", r.commande.id);
      location.href = r.checkoutUrl; // page de paiement SasPay (Wave, Orange Money, MTN, Moov, carte)
    } catch (e) { toast(e.message || "Le paiement n’a pas pu démarrer. Réessayez."); b.disabled = false; maj(); }
  };
}

// ---------- Écran : vérification d'un paiement (retour de SasPay, ou paiement resté en cours) ----------
function renderPaiement(id) {
  let essais = 0, timer = null;
  // Lien de retour : Mon école pour un directeur (formule école, espace directeur), sinon Mes classes
  // Lien de retour selon l'espace : école (directeur), secteur (conseiller), IEPP (inspection), sinon Mes classes
  const ESPACES = { ecole: ["#/ecole", "Mon école", "#/ecole/formule"], secteur: ["#/secteur", "Mon secteur", "#/secteur/formule"],
    iepp: ["#/iepp", "Mon IEPP", "#/iepp/formule"], classes: ["#/", "Mes classes", "#/abonnement"], parent: ["#/", "Mes enfants", "#/abonnement"] };
  const espaceDeType = (t) => (t === "ecole" || t === "espace_directeur" ? "ecole" : t === "espace_conseiller" ? "secteur" : t === "iepp" ? "iepp" : t === "parent" ? "parent" : "classes");
  const retour = (k) => `<a href="${ESPACES[k][0]}" class="btn btn-text back" id="retourPaiement">${ic("back")} ${ESPACES[k][1]}</a>`;
  const profil = typeof profilDe === "function" ? profilDe(state.user) : "";
  setView(`${retour(profil === "directeur" ? "ecole" : profil === "conseiller" ? "secteur" : profil === "inspection" ? "iepp" : "classes")}<div id="etatPaiement" class="card" style="text-align:center;padding:28px 20px"></div>`);
  const box = $("#etatPaiement");
  const afficher = (html) => { if (box.isConnected) box.innerHTML = html; };
  const fini = () => localStorage.removeItem("ficheo:commande");
  async function verifier() {
    if (!box.isConnected) return;
    if (!navigator.onLine) { afficher(`<h1>Paiement en cours</h1><p class="muted" style="margin-top:8px">Connectez-vous à internet : nous vérifierons votre paiement automatiquement.</p>`); return; }
    essais++;
    try {
      const r = await api(`/api/paiement/commande/${encodeURIComponent(id)}`);
      const c = r.commande, esp = espaceDeType(c.type), formules = ESPACES[esp][2];
      if (esp !== "classes" && $("#retourPaiement")) $("#retourPaiement").outerHTML = retour(esp);
      if (r.acces) setAcces(r.acces);
      if (c.statut === "payee") {
        fini();
        afficher(`<span class="badge" style="margin:0 auto 12px;background:#E3F3EA;color:var(--color-success)">${ic("check")}</span>
          <h1>Merci, c’est payé !</h1><p style="margin-top:8px">${c.type === "ecole" || c.type === "espace_directeur"
            ? `Espace directeur actif jusqu’au <b class="num">${jourFr((r.acces.espaceJusqua || Date.now()) - 1)}</b> : vous pouvez imprimer les fiches de l’école.${c.type === "ecole" ? " Les enseignants choisis ont l’année scolaire : impression illimitée. Leur téléphone le saura à la prochaine connexion." : ""}`
            : c.type === "espace_conseiller"
            ? `Espace conseiller actif jusqu’au <b class="num">${jourFr((r.acces.conseillerJusqua || Date.now()) - 1)}</b> : vous pouvez imprimer les fiches de visite et les fiches des écoles de votre secteur.`
            : c.type === "iepp"
            ? `Formule IEPP active jusqu’au <b class="num">${jourFr((r.acces.ieppJusqua || Date.now()) - 1)}</b> : toute l’équipe de l’inspection et les conseillers des secteurs rattachés peuvent imprimer.`
            : c.type === "lecons"
            ? `Fiches de leçon + IA jusqu’au <b class="num">${jourFr(((r.acces.lecons && r.acces.lecons.jusqua) || Date.now()) - 1)}</b> : impression des fiches de leçon datées pendant votre mois (7 jours de marge avant et après) et aide par l’IA.`
            : c.type === "fiches_pretes"
            ? `Fiches toutes prêtes jusqu’au <b class="num">${jourFr(((r.acces && r.acces.pretesJusqua) || Date.now()) - 1)}</b> : ajoutez-les à vos classes ou imprimez tout le mois.`
            : c.type === "lecon_unite"
            ? `Vous avez <b class="num">${(r.acces.lecons && r.acces.lecons.credits) || 0}</b> fiche${((r.acces.lecons && r.acces.lecons.credits) || 0) > 1 ? "s" : ""} de leçon à imprimer, valables jusqu’au <b class="num">${jourFr(r.acces.lecons && r.acces.lecons.creditsJusqua)}</b>.`
            : c.type === "carnet"
            ? `Votre carnet contient <b class="num">${r.acces.fiches}</b> fiche${r.acces.fiches > 1 ? "s" : ""}, valables jusqu’au <b class="num">${jourFr(r.acces.fichesJusqua)}</b>.`
            : `Impression illimitée jusqu’au <b class="num">${jourFr(r.acces.abonneJusqua - 1)}</b>.`}</p>
          <a class="btn btn-accent btn-block" href="${ESPACES[esp][0]}" style="margin-top:18px">Retour à ${ESPACES[esp][1].replace("Mon ", "mon ").replace("Mes ", "mes ")}</a>`);
        fete(); return;
      }
      if (c.statut === "echouee" || c.statut === "erreur") {
        fini();
        afficher(`<h1>Paiement non abouti</h1><p class="muted" style="margin-top:8px">Aucun accès n’a été débloqué et rien ne vous a été facturé pour cette tentative.</p>
          <a class="btn btn-accent btn-block" href="${formules}" style="margin-top:18px">Réessayer</a>
          <a class="btn btn-text btn-block" href="${waLien("Bonjour Fichéo, mon paiement n'a pas abouti (" + id + ").")}" target="_blank" rel="noopener">Besoin d’aide ? WhatsApp</a>`);
        return;
      }
      // Ancienne commande jamais terminée (page de paiement expirée, ou commande de test) : on propose un nouveau paiement
      if (r.ancienne) {
        fini();
        afficher(`<h1>Paiement non terminé</h1><p class="muted" style="margin-top:8px">Ce paiement n’a pas été terminé. Si vous l’avez validé sur votre téléphone, votre accès sera activé automatiquement.</p>
          <a class="btn btn-accent btn-block" href="${formules}" style="margin-top:18px">Payer à nouveau</a>
          <a class="btn btn-text btn-block" href="${waLien("Bonjour Fichéo, une question sur mon paiement (" + id + ").")}" target="_blank" rel="noopener">Besoin d’aide ? WhatsApp</a>`);
        return;
      }
      // Toujours en attente
      afficher(`<div class="spinner" aria-hidden="true"></div><h1 style="margin-top:12px">Vérification du paiement…</h1>
        ${c.echecRecent ? `<div class="alert alert-error" style="margin-top:12px;text-align:left">Le dernier essai de paiement a échoué (solde insuffisant ou refus). Vous pouvez réessayer.</div>` : `<p class="muted" style="margin-top:8px">Si vous avez validé sur votre téléphone, cela prend parfois une minute.</p>`}
        ${r.checkoutUrl ? `<a class="btn btn-accent btn-block" href="${esc(r.checkoutUrl)}" style="margin-top:18px">Reprendre le paiement</a>` : ""}
        ${consigneOrange()}
        <a class="btn btn-text btn-block" href="${formules}">Choisir une autre formule</a>`);
    } catch (e) {
      if (e.status === 404) { fini(); afficher(`<h1>Paiement introuvable</h1><a class="btn btn-accent btn-block" href="${ESPACES[profil === "directeur" ? "ecole" : profil === "conseiller" ? "secteur" : profil === "inspection" ? "iepp" : "classes"][2]}" style="margin-top:18px">Voir les formules</a>`); return; }
      afficher(`<h1>Vérification impossible pour le moment</h1><p class="muted" style="margin-top:8px">Nous réessayons. Votre paiement, s’il a réussi, ne sera pas perdu.</p>`);
    }
    // On revérifie : souvent au début, puis plus calmement (3G, forfait)
    clearTimeout(timer);
    if (essais < 40) timer = setTimeout(verifier, essais < 10 ? 3000 : 15000);
  }
  verifier();
}
// Bandeau sur l'accueil : un paiement commencé mais pas encore confirmé
function bandeauPaiement() {
  const id = localStorage.getItem("ficheo:commande");
  return id ? `<a class="alert alert-info bandeau-paie" href="#/paiement/${esc(id)}" style="text-decoration:none"><span class="bp-ico" aria-hidden="true">🔔</span><span><b>Votre paiement n’est pas terminé.</b><br>Touchez ici pour le reprendre ou voir où il en est.</span></a>` : "";
}

// ---------- Écran : mon compte ----------
// Orange Money Côte d'Ivoire demande un code de paiement temporaire, pas le code secret (doc SasPay, GET /pricing/my-rates/ :
// « composez #144*82# puis choisissez l'option 2 »). Beaucoup d'enseignants tapaient leur code secret : « code erroné ».
// Côte d'Ivoire seulement : la doc ne donne ce code que pour Orange Money CI
const consigneOrange = () => (estBf() ? "" : `<div class="alert alert-info consigne-om" style="margin-top:14px;text-align:left"><b>Vous payez avec Orange Money ?</b>
  La page de paiement demande un <b>code de paiement</b>, pas votre code secret. Pour l’obtenir : composez <b class="num">#144*82#</b>, choisissez l’<b>option 2</b>, puis tapez le code reçu sur la page de paiement. Faites-le vite : il ne dure pas longtemps.</div>`);
const MOYENS = { WAVE: "Wave", ORANGE: "Orange Money", MTN: "MTN MoMo", MOOV: "Moov Money", CARD: "Carte bancaire" };
const jourFr = (t) => new Date(t).toLocaleDateString("fr-FR");
// Pays du compte : Côte d'Ivoire (par défaut) ou Burkina Faso (décidé par le serveur à l'inscription)
const estBf = () => paysBf(); // hors Côte d'Ivoire (Burkina Faso, Bénin, Gabon, Mali, Sénégal, Cameroun, Togo, Niger) : notes et moyennes d'abord (notes.js)
const telAffiche = (w) => (w || "").replace(/^\+22[56]/, "").replace(/(\d{2})(?=\d)/g, "$1 ");
function renderCompte(versParrainage = false) {
  const u = state.user, s = statutAcces();
  const PILL = { abonne: ["abonne", "Année scolaire"], essai: ["essai", "Essai gratuit"], expire: ["expire", "Expiré"], suspendu: ["expire", "Suspendu"], horloge: ["attente", "À vérifier"], nouveau: ["attente", "Nouveau"], inconnu: ["attente", "—"] }[s.statut];
  const ligneFin = (s.statut === "abonne" ? (state.acces && state.acces.aVie ? `<div class="kv"><span class="muted">Accès</span><b>À vie, toutes les fonctionnalités</b></div>` : `<div class="kv"><span class="muted">Impression illimitée jusqu’au</span><b class="num">${jourFr(s.fin - 1)}</b></div>`)
    : s.statut === "essai" ? `<div class="kv"><span class="muted">Fin de l’essai</span><b class="num">${jourFr(s.fin)}</b></div>`
    : s.statut === "expire" && !s.fiches ? `<div class="kv"><span class="muted">Impression bloquée depuis le</span><b class="num">${jourFr(s.fin)}</b></div>` : "")
    + (s.fiches > 0 ? `<div class="kv"><span class="muted">Fiches dans le carnet</span><b class="num">${s.fiches} <span class="muted small">jusqu’au ${jourFr(s.fichesJusqua)}</span></b></div>` : "");
  setView(`<a href="#/" class="btn btn-text back">${ic("back")} Mes classes</a>
    <div class="page-head"><div><h1>Mon compte</h1></div></div>
    <div class="card"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding-bottom:4px"><b class="card-t">Ma formule</b><span class="pill etat ${s.statut === "expire" && s.fiches > 0 ? "abonne" : PILL[0]}">${s.statut === "expire" && s.fiches > 0 ? "Carnet" : PILL[1]}</span></div>
      ${ligneFin}
      ${s.statut === "suspendu" ? "" : `<a class="btn ${s.statut === "abonne" ? "btn-ghost" : "btn-accent"} btn-sm" href="#/abonnement" style="margin-top:10px">${s.statut === "abonne" ? "Prolonger" : "Voir les formules"}</a>`}</div>
    ${carteProfilCompte()}
    <div class="card" id="parrainage" hidden></div>
    <div class="card"><b class="card-t">Mes paiements</b><div id="paiements"><p class="muted small" style="margin-top:8px">Chargement…</p></div></div>
    <form class="card" id="profil" novalidate><b class="card-t">Mes coordonnées</b>
      <label class="field" id="p-nom" style="margin-top:10px"><span>Votre nom</span><input class="input" name="nom" autocomplete="name" maxlength="80" value="${esc(u.name || "")}"><small class="err" hidden></small>${u.nomFiches ? `<small>Sur vos fiches : <b>${esc(u.nomFiches)}</b> (fixé à la première impression ; pour le corriger, écrivez-nous sur WhatsApp).</small>` : ""}</label>
      <label class="field" id="p-whatsapp"${u.demo ? " hidden" : ""}><span>Numéro WhatsApp</span><input class="input" name="whatsapp" type="tel" inputmode="tel" autocomplete="tel-national" value="${esc(telAffiche(u.whatsapp))}"><small class="err" hidden></small></label>
      <label class="field" id="p-drena"><span>${state.user?.pays === "TG" ? "DRE (direction régionale de l’éducation)" : estBf() ? infoPays().region + " (facultatif)" : "DRENA (direction régionale)"}</span><input class="input" name="drena" maxlength="60" placeholder="${state.user?.pays === "TG" ? "Ex. Golfe-Lomé" : estBf() ? "" : "Ex. Divo"}" value="${esc(u.drena || "")}"><small class="err" hidden></small></label>
      <label class="field" id="p-iepp"><span>${estBf() ? infoPays().circLong : "Inspection (IEPP)"}</span><input class="input" name="iepp" maxlength="60" placeholder="${estBf() ? "" : "Ex. Divo 3"}" value="${esc(u.iepp || "")}"><small class="err" hidden></small></label>
      <label class="field" id="p-secteur"${estBf() ? " hidden" : ""}><span>Secteur pédagogique</span><input class="input" name="secteur" maxlength="60" placeholder="Ex. Boudoukou" value="${esc(u.secteur || "")}"><small class="err" hidden></small></label>
      <label class="check" style="margin:4px 0 10px"${u.demo ? " hidden" : ""}><input type="checkbox" name="waOk"${u.waOk ? " checked" : ""}><span>Recevoir des messages de Fichéo sur WhatsApp</span></label>
      <div class="kv"><span class="muted">Email (Google)</span><span style="overflow-wrap:anywhere;text-align:right">${esc(u.email || "")}</span></div>
      <button class="btn btn-primary btn-sm" type="submit" style="margin-top:10px">Enregistrer</button></form>
    ${installPossible() ? `<div class="card" id="installCompte"><b class="card-t">Fichéo sur l’écran d’accueil</b><p class="muted small" style="margin:6px 0 10px">Ouvrez Fichéo d’un toucher, comme une application.</p><button class="btn btn-ghost btn-sm" data-installer>${ic("phone")} Installer Fichéo</button></div>` : ""}
    <a class="card class-card" href="#/aide" id="carteAide">
      <span class="badge">${ic("bulle")}</span>
      <span class="grow"><h2>Poser une question</h2><span class="muted">L’assistant Fichéo vous répond tout de suite, jour et nuit.</span></span>
      ${ic("chev", "ic chev")}</a>
    <a class="card class-card" href="#/avis" id="carteAvis">
      <span class="badge mango">${ic("etoile")}</span>
      <span class="grow"><h2>Mon avis sur Fichéo</h2><span class="muted">Notez l’application et dites-nous ce que vous en pensez.</span></span>
      ${ic("chev", "ic chev")}</a>
    <a class="btn btn-block wa" href="${waLien("Bonjour Fichéo, j'ai besoin d'aide.")}" target="_blank" rel="noopener" style="margin-bottom:22px">${ic("wa")} Besoin d’aide ? WhatsApp</a>
    <div class="card"><b class="card-t">Mes données</b>
      <p class="muted small" style="margin:6px 0 10px">Téléchargez tout ce que Fichéo garde sur vous : compte, classes, élèves, fiches, paiements.</p>
      <button class="btn btn-ghost btn-sm" id="exporter">Télécharger mes données</button>
      <hr class="sep">
      <button class="btn btn-text btn-sm danger" id="supprimer" style="padding:0">Supprimer mon compte</button>
      <div id="zoneSuppr" hidden>
        <div class="alert alert-error" style="margin-top:10px"><b>Action définitive.</b> Vos classes, élèves et fiches seront effacés de nos serveurs et de ce téléphone.${s.statut === "abonne" ? " Votre accès en cours et les fiches de votre carnet seront perdus, sans remboursement." : ""} Les reçus de paiement sont gardés sans votre nom (obligation comptable).</div>
        <label class="field"><span>Pour confirmer, tapez SUPPRIMER</span><input class="input" id="confSuppr" autocomplete="off" autocapitalize="characters"></label>
        <button class="btn btn-danger btn-block" id="confirmerSuppr" disabled>Supprimer définitivement</button>
      </div></div>`);

  brancherInstaller();
  brancherProfilCompte();
  carteParrainage(versParrainage);

  // Paiements
  (async () => {
    const box = $("#paiements");
    if (!navigator.onLine) { box.innerHTML = `<p class="muted small" style="margin-top:8px">Connectez-vous à internet pour voir vos paiements.</p>`; return; }
    try {
      const { paiements } = await api("/api/me/paiements");
      if (!box.isConnected) return;
      box.innerHTML = paiements.length ? paiements.map((p) => `<div class="lst"><div class="grow"><b>${esc(p.offre_nom)}</b>
          <div class="muted num small">${jourFr(p.payee_le || p.cree_le)}${p.moyen ? " · " + esc(MOYENS[p.moyen] || p.moyen) : ""}${p.statut === "en_attente" ? " · en attente" : p.statut === "remboursee" ? " · remboursé" : ""}</div></div>
          <b class="num prix">${prixTexte(p.montant_xof)}</b></div>
          ${p.statut === "payee" ? `<a class="btn btn-text btn-sm" style="padding:0;margin:-4px 0 6px" href="/api/me/paiements/${esc(p.id)}/facture" target="_blank" rel="noopener">Facture SasPay (PDF)</a>` : ""}`).join("")
        : `<p class="muted small" style="margin-top:8px">Aucun paiement pour l’instant.</p>`;
    } catch { if (box.isConnected) box.innerHTML = `<p class="muted small" style="margin-top:8px">Impossible d’afficher vos paiements pour le moment. Réessayez plus tard.</p>`; }
  })();

  // Coordonnées
  const f = $("#profil");
  const montrer = (erreurs = {}) => ["nom", "whatsapp", "drena", "iepp", "secteur"].forEach((k) => {
    const box = $("#p-" + k), e = $(".err", box);
    box.classList.toggle("field-err", !!erreurs[k]); e.hidden = !erreurs[k]; e.textContent = erreurs[k] || "";
  });
  f.onsubmit = async (ev) => {
    ev.preventDefault();
    if (!navigator.onLine) return toast("Connectez-vous à internet pour modifier vos coordonnées.");
    const b = $("button[type=submit]", f); b.disabled = true;
    try {
      const r = await api("/api/me/profil", { method: "POST", body: JSON.stringify({ nom: f.nom.value, whatsapp: f.whatsapp.value, drena: f.drena.value, iepp: f.iepp.value, secteur: f.secteur.value, waOk: f.waOk.checked }) });
      state.user = r.user; setAcces(r.acces); localStorage.setItem("ficheo:user", JSON.stringify(r.user));
      completerLieux(r.user);
      montrer(); f.whatsapp.value = telAffiche(r.user.whatsapp); renderUser(); toast("Coordonnées enregistrées.");
    } catch (e) { montrer(e.erreurs || {}); toast(e.message || "Vérifiez votre connexion puis réessayez."); }
    b.disabled = false;
  };

  // Export
  $("#exporter").onclick = async () => {
    if (!navigator.onLine) return toast("Connectez-vous à internet pour télécharger vos données.");
    const b = $("#exporter"); b.disabled = true;
    try {
      const res = await fetch("/api/me/export", { credentials: "same-origin" });
      if (!res.ok) throw new Error();
      const nom = (res.headers.get("content-disposition") || "").match(/filename="([^"]+)"/)?.[1] || "ficheo-mes-donnees.json";
      const url = URL.createObjectURL(await res.blob());
      const a = Object.assign(document.createElement("a"), { href: url, download: nom });
      document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 5000);
      toast("Fichier téléchargé.");
    } catch { toast("Le téléchargement n’a pas pu se faire. Réessayez dans un moment."); }
    b.disabled = false;
  };

  // Suppression
  $("#supprimer").onclick = () => { $("#zoneSuppr").hidden = false; $("#confSuppr").focus(); };
  $("#confSuppr").oninput = (e) => { $("#confirmerSuppr").disabled = e.target.value.trim().toUpperCase() !== "SUPPRIMER"; };
  $("#confirmerSuppr").onclick = async () => {
    if (!navigator.onLine) return toast("Connectez-vous à internet pour supprimer votre compte.");
    const b = $("#confirmerSuppr"); b.disabled = true;
    try {
      await api("/api/me", { method: "DELETE", body: JSON.stringify({ confirmation: $("#confSuppr").value }) });
      localStorage.removeItem(storeKey());
      window.google?.accounts?.id?.disableAutoSelect?.();
      state.user = null; state.acces = null; state.store = { classes: {}, dirty: [] };
      localStorage.removeItem("ficheo:user"); localStorage.removeItem("ficheo:acces"); localStorage.removeItem("ficheo:commande"); localStorage.removeItem(COMMUNAUTE);
      renderUser(); setSync(); location.hash = "#/"; render();
      toast("Votre compte a été supprimé. Au revoir !");
    } catch (e) { toast(e.message || "La suppression n’a pas pu se faire. Réessayez."); b.disabled = false; }
  };
}

// ---------- Mon compte : inviter des collègues (parrainage) ----------
async function carteParrainage(defiler) {
  const box = $("#parrainage");
  if (!box || !navigator.onLine) return;
  let p; try { p = await api("/api/me/parrainage"); } catch { return; }
  if (!p.actif || !box.isConnected) return;
  // Message d'invitation : tout ce que fait Fichéo, fiches de préparation en premier (la plus grande difficulté des enseignants). Sans prix.
  const message = estBf()
    ? `Collègue, tu passes encore des heures à calculer les moyennes à la main ? 😩

Moi, j'utilise *Fichéo*, directement sur mon téléphone 📱
🧮 Je saisis les notes : Fichéo calcule les totaux, les moyennes et les rangs tout seul
📝 Les appréciations s'écrivent toutes seules
🖨️ Les fiches de résultats sont prêtes à imprimer

Plus d'erreurs de calcul, plus de soirées perdues.
🎁 Essaie gratuitement pendant ${p.essaiTotal} jours, sans rien payer :
👉 ${p.lien}`
    : `Collègue, tu passes encore tes soirées à écrire tes fiches à la main ? 😩

Moi, j'ai trouvé *Fichéo* : je prépare ma classe directement sur mon téléphone 📱

✍️ *Fiches APC* et *fiches PNAPAS* remplies avec l'aide de l'IA
📋 Plans de session, test ASER, fiches de réflexion
🧮 *Moyennes*, rangs et appréciations calculés tout seuls
📅 Présences, journal de classe, répartition mensuelle…

Plus de nuits blanches, plus d'erreurs de calcul.
🎁 Essaie gratuitement pendant ${p.essaiTotal} jours, sans rien payer :
👉 ${p.lien}`;
  const recompense = p.joursMois === p.joursAn ? `<b>${dureeTexte(p.joursMois)} gratuit${p.joursMois > 1 ? "s" : ""}</b>`
    : `<b>${dureeTexte(p.joursMois)} gratuit</b> (${dureeTexte(p.joursAn)} s’il choisit l’année scolaire)`;
  box.innerHTML = `<b class="card-t">Inviter des collègues</b>
    <p class="small" style="margin:6px 0 10px">Partagez Fichéo avec vos collègues : avec votre lien, ils ont <b>${p.essaiTotal} jours d’essai</b> au lieu de ${p.essaiJours || 14}.${p.joursMois > 0 ? ` Pour chaque collègue qui achète une formule, vous recevez ${recompense}, si vous avez vous-même payé une formule.` : ""}</p>
    ${p.joursAttente > 0 ? `<div class="alert alert-info" id="parrainAttente" style="margin-bottom:10px"><b>${p.joursAttente} jour${p.joursAttente > 1 ? "s" : ""} vous attend${p.joursAttente > 1 ? "ent" : ""}.</b> Ils s’ajouteront à votre accès dès votre premier paiement.</div>` : ""}
    <div class="lien-parrain"><span class="num" id="lienParrain">${esc(p.lien)}</span></div>
    <a class="btn btn-block wa" id="partagerParrain" href="https://wa.me/?text=${encodeURIComponent(message)}" target="_blank" rel="noopener" style="margin-top:10px">${ic("wa")} Partager sur WhatsApp</a>
    <button class="btn btn-ghost btn-sm" id="copierParrain" style="margin-top:8px">Copier le lien</button>
    <div class="parrain-stats">
      <div><b class="num">${p.inscrits}</b><span>collègue${p.inscrits > 1 ? "s" : ""} inscrit${p.inscrits > 1 ? "s" : ""}</span></div>
      <div><b class="num">${p.abonnes}</b><span>abonné${p.abonnes > 1 ? "s" : ""}</span></div>
      <div><b class="num">${p.joursGagnes}</b><span>jour${p.joursGagnes > 1 ? "s" : ""} gagné${p.joursGagnes > 1 ? "s" : ""}</span></div>
    </div>
    <p class="muted small" style="margin-top:8px">Les jours gagnés s’ajoutent tout seuls à votre accès, dès que le paiement du collègue est confirmé${p.aPaye ? "" : " et que vous avez payé une formule"}.</p>`;
  box.hidden = false;
  $("#copierParrain").onclick = async () => {
    try { await navigator.clipboard.writeText(p.lien); toast("Lien copié. Collez-le dans un message."); }
    catch { const r = document.createRange(); r.selectNodeContents($("#lienParrain")); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); toast("Lien sélectionné : appuyez dessus pour le copier."); }
  };
  if (defiler) box.scrollIntoView({ block: "start", behavior: "smooth" });
}

// Enseignant inscrit avec le formulaire court : rappel pour l'en-tête de ses fiches (DRENA, inspection, secteur), une fois sa classe créée
function carteEnTete(list) {
  const u = state.user || {};
  if (profilDe(u) !== "enseignant" || u.iepp || !list.length) return "";
  const mots = estBf() ? `${infoPays().region.toLowerCase()} et ${infoPays().circMot.toLowerCase()}` : "DRENA, inspection et secteur";
  return `<a class="card class-card" href="#/compte" style="border:2px solid var(--mangue,#F5A623)"><span class="badge mango">${ic("school")}</span>
    <span class="grow"><h2>L’en-tête de vos fiches</h2><span class="muted">Indiquez votre ${mots} : ils s’impriment en haut de vos fiches et de vos bulletins.</span></span>${ic("chev", "ic chev")}</a>`;
}

// ---------- Écran : bienvenue (fin d'inscription) ----------
function renderBienvenue() {
  const u = state.user, prenom = u.name || "";
  if (!navigator.onLine) {
    setView(`<section class="login"><img class="logo-big" src="/logo/ficheo-icone-app.svg" alt=""><h1>Encore une étape</h1>
      <div class="alert alert-info">Connectez-vous à internet pour terminer votre inscription. Ensuite, Fichéo fonctionnera aussi sans réseau.</div></section>`);
    return;
  }
  setView(`<div class="page-head"><div><h1>Bienvenue${prenom ? ", " + esc(prenom) : ""} !</h1><p class="muted" id="sousTitre">Encore une étape, et votre essai gratuit de 14 jours commence.</p></div></div>
    <div class="alert alert-info" id="invitation" hidden></div>
    <form class="card" id="bienvenue" novalidate>
      <div class="field" id="f-pays"><span class="lbl">Votre pays</span><p style="margin:6px 0 0;display:flex;align-items:center;gap:10px;flex-wrap:wrap"><b id="paysNom">🇨🇮 Côte d’Ivoire</b><button type="button" class="btn btn-ghost btn-sm" id="paysChanger">Changer de pays</button></p><div class="seg" id="paysListe" hidden role="radiogroup" style="margin:6px 0 0;grid-template-columns:repeat(2,1fr)">${PAYS_CHOIX.map(([k, nom, drapeau]) => `<button type="button" data-pays="${k}"${k === "CI" ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"'}><span class="drapeau" aria-hidden="true">${drapeau}</span> ${nom}</button>`).join("")}</div>
        <small class="aide" id="aidePays" hidden><span id="auPays">Au Burkina Faso</span>, Fichéo commence par les notes, les moyennes et les rangs. Les autres fiches arriveront avec les modèles de nos premiers enseignants.</small></div>
      <details class="field" id="autreProfil"${profilDe(u) !== "enseignant" ? " open" : ""}><summary class="small" style="cursor:pointer;color:var(--primaire,#243B7A);font-weight:600">Vous n’êtes pas enseignant ? Directeur, conseiller, inspection, parent, ou école privée</summary>
        <div id="f-profil" style="margin-top:10px"><span class="lbl">Vous êtes</span>${choixProfil(profilDe(u))}<small class="err" hidden></small></div></details>
      <label class="field" id="f-nom"><span>Votre nom (sur vos fiches)</span><input class="input" name="nom" autocomplete="name" maxlength="80" value="${esc(u.name || "")}" required><small class="err" hidden></small></label>
      <label class="field" id="f-whatsapp"><span>Numéro WhatsApp</span><input class="input" name="whatsapp" type="tel" inputmode="tel" autocomplete="tel-national" placeholder="07 12 34 56 78" value="${esc((u.whatsapp || "").replace(/^\+22[569]/, ""))}" required>
        <small class="aide">Pour vous aider en cas de besoin. Jamais de publicité.</small><small class="err" hidden></small></label>
      <div id="lieux">
      <label class="field" id="f-drena"><span data-ci="Votre DRENA (direction régionale)" data-bf="Votre région (facultatif)">Votre DRENA (direction régionale)</span><input class="input" name="drena" maxlength="60" placeholder="Ex. Divo" value="${esc(u.drena || "")}" required><small class="err" hidden></small></label>
      <label class="field" id="f-iepp"><span data-ci="Votre inspection (IEPP)" data-bf="Votre CEB (circonscription d’éducation de base)">Votre inspection (IEPP)</span><input class="input" name="iepp" maxlength="60" placeholder="Ex. Divo 3" value="${esc(u.iepp || "")}" required><small class="err" hidden></small></label>
      <label class="field" id="f-secteur"><span>Votre secteur pédagogique</span><input class="input" name="secteur" maxlength="60" placeholder="Ex. Boudoukou" value="${esc(u.secteur || "")}" required>
        <small class="aide">DRENA, inspection et secteur s’impriment en haut de vos fiches.</small><small class="err" hidden></small></label>
      </div>
      <div class="field"><label class="check"><input type="checkbox" name="waOk"><span>J’accepte de recevoir des messages de Fichéo sur WhatsApp (bienvenue, confirmation de paiement). Je peux arrêter à tout moment dans « Mon compte ».</span></label></div>
      <div class="field" id="f-cgu"><label class="check"><input type="checkbox" name="cgu"><span>J’accepte les <a href="/cgu" target="_blank" rel="noopener">conditions d’utilisation</a> et la <a href="/confidentialite" target="_blank" rel="noopener">politique de confidentialité</a>.</span></label><small class="err" hidden></small></div>
      <button class="btn btn-accent btn-block" type="submit">Commencer mon essai gratuit</button>
    </form>`);
  const f = $("#bienvenue");
  // Invité par un collègue : on annonce l'essai plus long (si le code est valable)
  const parrain = lireParrain();
  if (parrain) api(`/api/parrainage/code/${encodeURIComponent(parrain)}`).then((r) => {
    if (!r.valide || !r.bonusJours || !$("#invitation")) return;
    const base = r.essaiJours || ESSAI_JOURS, total = base + r.bonusJours;
    $("#invitation").innerHTML = `<b>Un collègue vous a invité.</b> Votre essai gratuit dure ${total} jours au lieu de ${base}.`;
    $("#invitation").hidden = false;
    $("#sousTitre").textContent = `Encore une étape, et votre essai gratuit de ${total} jours commence.`;
  }).catch(() => {});
  // Parent d'élève : ni DRENA, ni inspection, ni secteur
  // Formulaire court (02/01/2027) : un enseignant donne seulement son pays, son nom et son numéro ; DRENA, inspection et secteur
  // se remplissent plus tard (Mon compte, informations de la classe). Directeur, conseiller et inspection les donnent ici.
  const majParent = (p) => { const par = p === "parent", court = p === "enseignant" || par; $("#lieux").hidden = court;
    $("#f-secteur").hidden = court || f.querySelector("[data-pays].on")?.dataset.pays !== "CI";
    $("#f-nom span").textContent = par ? "Votre nom" : "Votre nom (sur vos fiches)"; };
  brancherChoixProfil(f, majParent); majParent(profilDe(u));
  // Arrivé par le lien d'une école (ou d'un secteur) : on le dit, et on propose le bon profil
  const inv = texteInvitationInscription();
  if (inv) {
    $("#invitation").innerHTML = inv.html; $("#invitation").hidden = false;
    if (!state.user.profil || state.user.profil === "enseignant") { f.querySelector(`[data-profil="${inv.profil}"]`)?.click(); if (inv.profil !== "enseignant") $("#autreProfil").open = true; }
  }
  // Pays : au Burkina Faso, numéro à 8 chiffres, CEB au lieu de l'IEPP, ni secteur ni profil directeur ou conseiller
  let pays = "CI";
  const choisirPays = (p) => {
    pays = p;
    f.querySelectorAll("[data-pays]").forEach((x) => { x.classList.toggle("on", x.dataset.pays === p); x.setAttribute("aria-pressed", String(x.dataset.pays === p)); });
    const bf = p !== "CI", ip = infoPays(p); // Burkina Faso ou Bénin
    $("#aidePays").hidden = !bf; $("#auPays").textContent = ip.au; majParent(profilChoisi(f));
    const ch = PAYS_CHOIX.find(([k]) => k === p); if (ch) $("#paysNom").textContent = `${ch[2]} ${ch[1]}`; $("#paysListe").hidden = true;
    // Burkina Faso : profil enseignant seulement (le choix école publique ou privée reste)
    f.querySelectorAll('#f-profil [data-profil]:not([data-profil="enseignant"])').forEach((x) => (x.hidden = bf));
    if (bf) f.querySelector('[data-profil="enseignant"]')?.click();
    f.whatsapp.placeholder = bf ? ip.tel : "07 12 34 56 78";
    // Togo (02/01/2027) : la DRE (direction régionale de l'éducation) est demandée, comme la DRENA en Côte d'Ivoire : elle est imprimée sur les bulletins
    f.drena.placeholder = p === "TG" ? "Ex. Golfe-Lomé" : bf ? "" : "Ex. Divo"; f.drena.required = !bf || p === "TG";
    f.iepp.placeholder = bf ? ip.circPh : "Ex. Divo 3"; f.secteur.required = !bf;
    f.querySelectorAll("[data-ci]").forEach((x) => (x.textContent = !bf ? x.dataset.ci : p === "BF" ? x.dataset.bf : x.closest("#f-iepp") ? ip.votreCirc : p === "TG" ? "Votre DRE (direction régionale de l’éducation)" : `Votre ${ip.region.toLowerCase()} (facultatif)`));
  };
  f.querySelectorAll("[data-pays]").forEach((bt) => (bt.onclick = () => choisirPays(bt.dataset.pays)));
  $("#paysChanger").onclick = () => { $("#paysListe").hidden = !$("#paysListe").hidden; };
  const paysLien = (location.search.match(/(?:^|[?&])pays=(bf|bj|ga|ml|sn|cm|tg|ne)\b/i) || [])[1]?.toUpperCase();
  const paysMemo = localStorage.getItem("ficheo:pays"), paysDepart = PAYS_INFO[u.pays] ? u.pays : paysLien || (PAYS_INFO[paysMemo] ? paysMemo : null);
  if (paysDepart) choisirPays(paysDepart);
  const montrer = (erreurs = {}) => ["profil", "nom", "whatsapp", "drena", "iepp", "secteur", "cgu"].forEach((k) => {
    const box = $("#f-" + k), e = $(".err", box);
    box.classList.toggle("field-err", !!erreurs[k]); e.hidden = !erreurs[k]; e.textContent = erreurs[k] || "";
  });
  f.onsubmit = async (ev) => {
    ev.preventDefault();
    const b = $("button[type=submit]", f); b.disabled = true;
    let source = null; try { source = JSON.parse(localStorage.getItem("ficheo:source")); } catch {}
    try {
      const r = await api("/api/me/inscription", { method: "POST", body: JSON.stringify({ pays, nom: f.nom.value, whatsapp: f.whatsapp.value, drena: f.drena.value, iepp: f.iepp.value, secteur: pays !== "CI" ? "" : f.secteur.value, profil: pays !== "CI" ? "enseignant" : profilChoisi(f), tientClasse: tientClasseChoisi(f), typeEcole: typeEcoleChoisi(f) || (profilChoisi(f) === "enseignant" ? "public" : typeEcoleChoisi(f)), cgu: f.cgu.checked, waOk: f.waOk.checked, source, parrain: parrain || undefined }) });
      state.user = r.user; setAcces(r.acces); localStorage.setItem("ficheo:user", JSON.stringify(r.user));
      // le nom choisi devient le nom du maître des classes qui n'en ont pas
      liveClasses().forEach((c) => { if (!c.data.enseignant) update(c.id, (d) => { d.enseignant = r.user.name; }); });
      completerLieux(r.user);
      try { localStorage.removeItem(CLE_PARRAIN); } catch {}
      const jours = r.acces.essaiFin ? Math.round((r.acces.essaiFin - Date.now()) / 86400_000) : 0;
      fete(); toast(jours > 0 ? `Votre essai gratuit de ${jours} jours commence !` : "Bienvenue sur Fichéo !");
      allerInstaller(profilDe(r.user) === "directeur" ? "#/ecole" : profilDe(r.user) === "parent" ? "#/enfants/ajouter" : "#/"); render();
    } catch (e) {
      montrer(e.erreurs || {}); montrerErreurTypeEcole(f, e.erreurs?.typeEcole); toast(e.message || "Vérifiez votre connexion puis réessayez.");
      b.disabled = false;
    }
  };
}

// DRENA et inspection du compte : reportées dans les classes où elles ne sont pas encore remplies
function completerLieux(u) {
  liveClasses().forEach((c) => {
    if (["drena", "iepp", "secteur"].some((k) => !c.data[k] && u[k])) update(c.id, (d) => { for (const k of ["drena", "iepp", "secteur"]) d[k] = d[k] || u[k] || ""; });
  });
}
// Limite de classes : par année scolaire (comme le serveur) ; une classe d'une année passée ne compte plus
const anneePassee = (a) => { a = String(a ?? "").trim(); return /^\d{4}-\d{4}$/.test(a) && +a.slice(0, 4) < +anneeScolaire().slice(0, 4); };
function newClass() {
  const max = state.user?.classesMax || 2;
  if (liveClasses().filter((c) => !anneePassee(c.data.annee)).length >= max) return messageLimiteClasses(`Votre compte a déjà ${max} classes pour cette année scolaire.`);
  const id = uid();
  state.store.classes[id] = {
    id, updatedAt: Date.now(), deleted: false,
    data: { creeLe: Date.now(), enseignant: nomFichesActuel() || state.user?.name || "", iepp: state.user?.iepp || "", drena: state.user?.drena || "", secteur: state.user?.secteur || "", ecole: "", classe: "", annee: anneeScolaire(), tauxPassage: "", eleves: [], tests: {} },
  };
  markDirty(id);
  location.hash = `#/classe/${id}`;
}

// Nom déjà fixé (par le serveur, ou par une autre classe de ce compte) : affiché sans pouvoir le modifier
const nomFixe = (id) => state.user?.nomFiches || liveClasses().filter((c) => c.id !== id).map((c) => c.data.enseignant).find(Boolean) || "";
// ---------- Écran : ma classe ----------
function renderClass(id) {
  const c = state.store.classes[id];
  if (!c || c.deleted) { location.hash = "#/"; return; }
  const d = c.data;
  setView(`<a href="#/" class="btn btn-text back">${ic("back")} Mes classes</a>
    <div class="page-head"><h1 id="title">${esc(d.classe || "Nouvelle classe")}</h1></div>

    <section class="card">
      <div class="card-head"><span class="badge">${ic("school")}</span><h2>Informations de la classe</h2></div>
      <p class="muted" style="margin:-8px 0 16px">Elles apparaîtront en haut de vos fiches imprimées.</p>
      <div class="grid2">
        ${nomFixe(id) ? `<label class="field"><span>Nom de l’enseignant</span><input class="input" id="nomFixe" readonly aria-readonly="true" value="${esc(nomFixe(id))}"><small>Le même sur toutes vos fiches. Une erreur ? <a href="${waLien("Bonjour Fichéo, je dois corriger mon nom sur mes fiches.")}" target="_blank" rel="noopener">Écrivez-nous sur WhatsApp</a>.</small></label>`
          : `<label class="field"><span>Nom de l’enseignant</span><input class="input" data-k="enseignant" autocomplete="name" value="${esc(d.enseignant)}"><small>Vérifiez-le bien : dès la première impression, il sera fixé pour toutes vos fiches.</small></label>`}
        <label class="field"><span>Classe</span><input class="input" data-k="classe" list="niveaux" placeholder="Ex. CE2 B" value="${esc(d.classe)}"></label>
        <label class="field"><span>Niveau</span><select class="input" id="niveau"><option value="">Choisir…</option><optgroup label="Primaire">${NIVEAUX.map((n) => `<option value="${n}" ${!estPresco(d) && niveauClasse(d) === n ? "selected" : ""}>${n}</option>`).join("")}</optgroup><optgroup label="Préscolaire">${Object.entries(PRESCO).map(([k, nom]) => `<option value="${k}" ${d.niveau === k ? "selected" : ""}>${nom}</option>`).join("")}</optgroup></select><small>${estPresco(d) ? "Préscolaire : appel, liste de classe et effectifs." : "Fixe les matières et le barème des moyennes."}</small></label>
        <label class="field"><span>École</span><input class="input" data-k="ecole" placeholder="${estBf() ? "Nom de l’école" : "Ex. EPP Yopougon 3"}" value="${esc(d.ecole)}"></label>
${estBf() ? `<label class="field"><span>${infoPays().circMot}</span><input class="input" data-k="iepp" value="${esc(d.iepp)}"><small>${infoPays().circLong}.</small></label>
        ${state.user?.pays === "TG" ? `<label class="field"><span>DRE</span><input class="input" data-k="drena" placeholder="Ex. Golfe-Lomé" value="${esc(d.drena)}"><small>Direction régionale de l’éducation, imprimée sur les bulletins.</small></label>` : `<label class="field"><span>${infoPays().region}</span><input class="input" data-k="drena" value="${esc(d.drena)}"><small>Facultatif.</small></label>`}` : `
        <label class="field"><span>Inspection (IEPP)</span><input class="input" data-k="iepp" placeholder="Ex. Yopougon Nord" value="${esc(d.iepp)}"></label>
        <label class="field"><span>Secteur pédagogique</span><input class="input" data-k="secteur" placeholder="Ex. Boudoukou" value="${esc(d.secteur)}"><small>Pour la fiche officielle du CM2.</small></label>
        <label class="field"><span>DRENAET</span><input class="input" data-k="drena" placeholder="Ex. Abidjan 4" value="${esc(d.drena)}"><small>Direction régionale (ex-DRENA).</small></label>`}
        <label class="field"><span>Année scolaire</span><input class="input" data-k="annee" placeholder="2026-2027" value="${esc(d.annee)}"></label>
        <label class="field"><span>Taux de passage l’année passée</span><span class="input-suffix"><input class="input num" data-k="tauxPassage" inputmode="decimal" placeholder="Ex. 78" value="${esc(d.tauxPassage)}"></span><small>En classe supérieure ou au ${estBf() ? "CEP" : "CEPE"}.</small></label>
      </div>
      <datalist id="niveaux">${NIVEAUX.map((n) => `<option value="${n}">`).join("")}</datalist>
    </section>

    <section class="card">
      <div class="card-head"><span class="badge mango">${ic("users")}</span><h2>Élèves</h2></div>
      <div class="stats" id="stats"></div>
      <div id="limit"></div>
      <ol class="pupils" id="pupils"></ol>
      <div class="row-actions">
        <button id="addPupil" class="btn btn-accent">${ic("plus")} Ajouter un élève</button>
        <button id="pasteList" class="btn btn-ghost">${ic("camera")} Photo ou liste à coller</button>
        <a id="printList" class="btn btn-ghost" href="#/classe/${id}/liste">${ic("print")} Imprimer la liste de classe</a>
        <button id="exportList" class="btn btn-ghost">${ic("download")} Exporter la liste (Excel)</button>
      </div>
    </section>

    ${typeof carteParentsClasse === "function" && !estBf() ? carteParentsClasse(id) : ""}
    ${estPresco(d) ? `<a class="card class-card" href="#/classe/${id}/presences">
      <span class="badge">${ic("check")}</span>
      <span class="grow"><h2>Présences</h2><span class="muted">Faites l’appel matin et après-midi : Fichéo compte les absences et remplit le registre du mois.</span></span>
      ${ic("chev", "ic chev")}</a>
    ${typeof cartesPresco === "function" ? cartesPresco(id) : ""}
    <p class="muted small" style="margin:4px 4px 16px" id="notePresco">Classe du préscolaire : notes, test ASER et fiches PNAPAS ne s’appliquent pas. Les effectifs comptent dans le tableau de l’école et de l’inspection.</p>` : `
    <a class="card class-card" href="#/classe/${id}/notes">
      <span class="badge mango">${ic("edit")}</span>
      <span class="grow"><h2>Notes et moyennes</h2><span class="muted">Saisissez les notes des compositions : moyennes, rangs et fiches de résultats sont calculés pour vous.</span></span>
      ${ic("chev", "ic chev")}</a>
${estBf() ? `<div class="alert alert-info" id="noteBf">${typeof lsPays === "function" && lsPays() ? "Au Sénégal, Fichéo prépare vos <b>fiches de leçon</b>, du CI au CM2, et vos <b>fiches de lecture CI-CP</b>, avec votre en-tête : touchez une carte ci-dessous. Vous utilisez un autre modèle (cahier journal…) ?" : `${infoPays().au}, Fichéo commence par les notes, les moyennes, les rangs et les bulletins. Vous voulez d’autres fiches (préparations, cahier journal…) ?`} <a href="${waLien(`Bonjour Fichéo, je suis enseignant ${infoPays().au.replace(/^Au/, "au")}. Voici le modèle d’une fiche que j’utilise :`)}" target="_blank" rel="noopener">Envoyez-nous une photo de votre modèle sur WhatsApp</a> : nous l’ajouterons.</div>${typeof carteLectureSn === "function" ? carteLectureSn(id) : ""}${typeof carteLeconSn === "function" ? carteLeconSn(id) : ""}` : `
${estApc(d) ? "" : `
    <a class="card class-card" href="#/classe/${id}/plans">
      <span class="badge">${ic("cal")}</span>
      <span class="grow"><h2>Plans de session</h2><span class="muted">Préparez votre semaine, repartez de la précédente et imprimez la fiche.</span></span>
      ${ic("chev", "ic chev")}</a>
    <a class="card class-card" href="#/classe/${id}/reflexions">
      <span class="badge mango">${ic("bulb")}</span>
      <span class="grow"><h2>Fiches de réflexion</h2><span class="muted">Faites le point sur votre semaine : aspects positifs, à améliorer, suggestions.</span></span>
      ${ic("chev", "ic chev")}</a>`}
    <a class="card class-card" href="#/classe/${id}/presences">
      <span class="badge">${ic("check")}</span>
      <span class="grow"><h2>Présences</h2><span class="muted">Faites l’appel matin et après-midi : Fichéo compte les absences et remplit le registre du mois.</span></span>
      ${ic("chev", "ic chev")}</a>
    ${modeleJournal(d) ? `<a class="card class-card" href="#/classe/${id}/journal">
      <span class="badge orange">${ic("cal")}</span>
      <span class="grow"><h2>Journal de classe</h2><span class="muted">Le titre de chaque leçon, jour par jour : Fichéo met les dates et imprime la double page de la semaine.</span></span>
      ${ic("chev", "ic chev")}</a>` : ""}
    <a class="card class-card" href="#/classe/${id}/repartition">
      <span class="badge mango">${ic("cal")}</span>
      <span class="grow"><h2>Répartition mensuelle</h2><span class="muted">Les leçons du mois dans chaque discipline, d’après les progressions officielles, prêtes à imprimer.</span></span>
      ${ic("chev", "ic chev")}</a>
    ${LC_NIVEAUX.includes(niveauClasse(d)) ? `<a class="card class-card" href="#/classe/${id}/lecons">
      <span class="badge orange">${ic("edit")}</span>
      <span class="grow"><h2>Fiches de leçon APC</h2><span class="muted">Toutes les disciplines, du CP1 au CM2. Fichéo remplit la date, le niveau, la semaine et la leçon du guide.</span></span>
      ${ic("chev", "ic chev")}</a>` : ""}
    ${lcCpCe(niveauClasse(d)) ? `<a class="card class-card" href="#/classe/${id}/pnapas">
      <span class="badge mango">${ic("edit")}</span>
      <span class="grow"><h2>Fiches pratiques PNAPAS</h2><span class="muted">Français et mathématiques, du CP1 au CE2 : thème, séquence, contenus et déroulement.</span></span>
      ${ic("chev", "ic chev")}</a>` : ""}
    <a class="card class-card" href="#/classe/${id}/recap">
      <span class="badge orange">${ic("chart")}</span>
      <span class="grow"><h2>Tableau récapitulatif</h2><span class="muted">Scolarité, âges, redoublants et effectifs de la classe, prêts à imprimer.</span></span>
      ${ic("chev", "ic chev")}</a>
    <a class="card class-card" href="#/classe/${id}/eps">
      <span class="badge">${ic("users")}</span>
      <span class="grow"><h2>Groupes d’EPS</h2><span class="muted">Fichéo forme des groupes équilibrés filles et garçons, vous ajustez et imprimez la fiche.</span></span>
      ${ic("chev", "ic chev")}</a>
${estApc(d) ? `<p class="muted small" style="margin:4px 4px 16px" id="noteApc">Classe de ${esc(niveauClasse(d))} : pas de fiches PNAPAS (plans de session, test ASER, fiches de réflexion). Préparez vos leçons avec les fiches de leçon APC.</p>` : `
    <a class="card class-card" href="#/classe/${id}/aser">
      <span class="badge orange">${ic("chart")}</span>
      <span class="grow"><h2>Test ASER</h2><span class="muted">Faites passer le test élève par élève, Fichéo calcule les totaux et prépare la fiche officielle.</span></span>
      ${ic("chev", "ic chev")}</a>`}`}
    `}

    <button id="delClass" class="btn btn-text danger">${ic("trash")} Supprimer cette classe</button>`);

  view.querySelectorAll("[data-k]").forEach((inp) => {
    inp.addEventListener("input", () => {
      update(id, (d) => { d[inp.dataset.k] = inp.value.trim(); });
      if (inp.dataset.k === "classe") {
        $("#title").textContent = inp.value.trim() || "Nouvelle classe";
        // Tant qu'aucun niveau n'a été choisi, il suit le nom de la classe
        if (!c.data.niveau) $("#niveau").value = niveauDuTexte(inp.value);
      }
    });
  });
  $("#niveau").onchange = (ev) => {
    const avant = groupeCartes(c.data);
    update(id, (d) => { d.niveau = ev.target.value; });
    if (avant !== groupeCartes(c.data)) { const y = scrollY; renderClass(id); scrollTo(0, y); return; } // les cartes changent (préscolaire, CM1-CM2)
    drawPupils(id);
  }; // le matricule n'existe qu'au CM2
  $("#addPupil").onclick = () => {
    update(id, (d) => d.eleves.push({ id: uid(), nom: "", sexe: "", ajouteLe: Date.now() }));
    drawPupils(id, true);
  };
  $("#pasteList").onclick = () => openPaste(id);
  // Venu de la carte « Prochaine étape » : la fenêtre de la liste s'ouvre tout de suite
  if (sessionStorage.getItem("ficheo:ouvrirListe") === id) { sessionStorage.removeItem("ficheo:ouvrirListe"); openPaste(id); }
  $("#exportList").onclick = () => exporterListe(id);
  $("#delClass").onclick = () => {
    if (!confirm(`Supprimer la classe « ${d.classe || "sans nom"} » et tous ses élèves ? Cette action est définitive.`)) return;
    c.deleted = true; c.updatedAt = Date.now(); markDirty(id); toast("Classe supprimée."); location.hash = "#/";
  };
  drawPupils(id);
}

// Lien direct vers une fiche PNAPAS d'une classe de CM1 ou de CM2 : message clair au lieu de l'écran
function horsPnapas(hash) {
  const m = hash.match(/^#\/classe\/([A-Za-z0-9]+)\/(?:plans$|plan\/|reflexions$|reflexion\/|aser(?:$|\/|-fiche$))/), c = m && state.store.classes[m[1]];
  if (!c || c.deleted || !estApc(c.data)) return false;
  document.body.classList.remove("print-mode");
  setView(`<a href="#/classe/${m[1]}" class="btn btn-text back">${ic("back")} ${esc(c.data.classe || "Ma classe")}</a>
    <div class="alert alert-info" id="horsPnapas">Au CM1 et au CM2, il n’y a pas de fiches PNAPAS (plans de session, test ASER, fiches de réflexion). Préparez vos leçons avec les <a href="#/classe/${m[1]}/lecons">fiches de leçon APC</a>.</div>`);
  return true;
}

function update(id, fn) {
  const c = state.store.classes[id];
  fn(c.data); c.updatedAt = Date.now(); markDirty(id);
}

// Scolarité d'un élève (fiches officielles) : RED = redoublant (il reprend la classe), NON RED sinon.
// Sco-Clas : années passées dans cette classe (1, 2 s'il la reprend, 3 s'il la reprend deux fois…).
// Sco-Total : années d'école depuis le CP1, cette année comprise. Sans autre redoublement : rang du niveau + Sco-Clas − 1
// (CP1 = 1, CP2 = 2… ; un élève qui reprend le CP2 une fois : 3). On ne garde e.scoTotal que s'il diffère de ce calcul,
// pour qu'il suive un changement de niveau de la classe.
const SCO_CLAS_MAX = 6, SCO_TOTAL_MAX = 15;
function scolarite(d, e) {
  const clas = Math.min(SCO_CLAS_MAX, Math.max(1, Math.round(Number(e.scoClas)) || 1));
  const min = Math.max(clas, NIVEAUX.indexOf(niveauClasse(d)) + clas);
  const t = Math.round(Number(e.scoTotal));
  return { clas, min, total: t >= min && t <= SCO_TOTAL_MAX ? t : min, red: clas > 1, statut: clas > 1 ? "RED" : "NON RED" };
}

function drawPupils(id, focusLast = false) {
  const d = state.store.classes[id].data, list = d.eleves, cm2 = niveauClasse(d) === "CM2";
  const g = list.filter((e) => e.sexe === "G").length, f = list.filter((e) => e.sexe === "F").length;
  $("#stats").innerHTML = `<div class="stat"><b>${list.length}</b><span>élèves</span></div><div class="stat"><b>${g}</b><span>garçons</span></div><div class="stat"><b>${f}</b><span>filles</span></div>`;
  const reds = list.filter((e) => scolarite(d, e).red).length;
  $("#limit").innerHTML = (reds ? `<p class="muted small red-total">${reds} redoublant${reds > 1 ? "s" : ""} (RED) · ${list.length - reds} non redoublant${list.length - reds > 1 ? "s" : ""}</p>` : "") + (list.length > MAX_ELEVES ? `<div class="alert alert-warning">La fiche officielle ASER prévoit ${MAX_ELEVES} élèves au maximum. Les élèves au-delà ne pourront pas y figurer.</div>` : "");
  const ol = $("#pupils");
  ol.innerHTML = list.length ? list.map((e, i) => `<li class="pupil${cm2 ? " avec-mat" : ""}" data-i="${i}">
      <span class="n">${i + 1}</span>
      <input class="input" aria-label="Nom et prénom de l’élève ${i + 1}" placeholder="Nom et prénom" value="${esc(e.nom)}" autocapitalize="words">
      <span class="sex" role="group" aria-label="Sexe"><button type="button" class="g" aria-pressed="${e.sexe === "G"}" title="Garçon">G</button><button type="button" class="f" aria-pressed="${e.sexe === "F"}" title="Fille">F</button></span>
      <button type="button" class="icon-btn details${e.matricule || e.dateNaissance || e.scoTotal ? " rempli" : ""}${scolarite(d, e).red ? " red" : ""}" aria-label="Détails de l’élève ${i + 1}${scolarite(d, e).red ? " (redoublant)" : ""}">${scolarite(d, e).red ? "RED" : ic("dots")}</button>
      ${cm2 ? `<input class="input num mat" aria-label="Matricule de l’élève ${i + 1}" placeholder="Matricule" maxlength="20" autocapitalize="characters" autocomplete="off" value="${esc(e.matricule || "")}">` : ""}
    </li>`).join("") : `<li class="empty">Aucun élève pour l’instant. Ajoutez-les un par un ou collez votre liste.</li>`;
  ol.querySelectorAll(".pupil").forEach((li) => {
    const i = +li.dataset.i;
    $("input", li).addEventListener("input", (ev) => update(id, (d) => { d.eleves[i].nom = ev.target.value; }));
    $(".mat", li)?.addEventListener("input", (ev) => update(id, (d) => {
      const v = ev.target.value.trim().toUpperCase().replace(/[^A-Z0-9 -]/g, "").slice(0, 20);
      if (v) d.eleves[i].matricule = v; else delete d.eleves[i].matricule;
    }));
    $("input", li).addEventListener("keydown", (ev) => { if (ev.key === "Enter") { ev.preventDefault(); $("#addPupil").click(); } });
    li.querySelectorAll(".sex button").forEach((b) => b.addEventListener("click", () => {
      const s = b.classList.contains("g") ? "G" : "F";
      update(id, (d) => { d.eleves[i].sexe = d.eleves[i].sexe === s ? "" : s; });
      drawPupils(id);
    }));
    $(".details", li).addEventListener("click", () => detailsEleve(id, i));
  });
  if (focusLast) { const inputs = ol.querySelectorAll(".pupil input"); inputs[inputs.length - 1]?.focus(); }
}

// Fiche d'un élève : matricule, date de naissance (âge calculé), retirer de la classe
function detailsEleve(id, i) {
  const dc = state.store.classes[id].data, e = dc.eleves[i], cm2 = niveauClasse(dc) === "CM2";
  if (!e) return;
  const bg = document.createElement("div");
  bg.className = "sheet-bg";
  const ageTexte = (v) => { const a = ageEleve(v); return a == null ? "" : `${a} an${a > 1 ? "s" : ""} aujourd’hui`; };
  bg.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="detTitle">
    <h2 id="detTitle">${esc(e.nom || `Élève ${i + 1}`)}</h2>
    <label class="field"><span>Matricule${cm2 ? "" : " (facultatif)"}</span><input class="input num" id="detMat" maxlength="20" autocapitalize="characters" value="${esc(e.matricule || "")}">${cm2 ? "" : "<small>Il s’imprime sur le tableau récapitulatif.</small>"}</label>
    <div class="field"><span>Statut</span><div class="levels" id="detRed" role="group" aria-label="Statut">
      <button type="button" class="level" data-red="0">NON RED</button><button type="button" class="level" data-red="1">RED (redoublant)</button></div></div>
    <label class="field" id="detClasF"><span>Sco-Clas : années dans cette classe</span><select class="input" id="detClas">${[...Array(SCO_CLAS_MAX - 1)].map((_, k) => `<option value="${k + 2}">${k + 2}</option>`).join("")}</select>
      <small>2 s’il reprend la classe pour la 1re fois, 3 s’il la reprend une 2e fois.</small></label>
    <label class="field"><span>Sco-Total : années d’école depuis le CP1</span><select class="input" id="detTot"></select><small id="detTotAide"></small></label>
    <label class="field"><span>Date de naissance (facultatif)</span><input class="input num" id="detNai" type="date" min="1995-01-01" max="${new Date().toISOString().slice(0, 10)}" value="${esc(e.dateNaissance || "")}"><small id="detAge">${ageTexte(e.dateNaissance)}</small></label>
    <label class="field"><span>Date d’inscription dans la classe</span><input class="input num" id="detIns" type="date" min="2000-01-01" max="${new Date().toISOString().slice(0, 10)}" value="${esc(rcInscription(e))}"><small>L’âge du tableau récapitulatif est compté à cette date.</small></label>
    ${estBf() ? "" : `<button type="button" class="btn btn-block" id="detCert">${ic("print")} Certificat de scolarité</button>`}
    <div class="row-actions"><button class="btn btn-text danger" id="detSuppr">${ic("trash")} Retirer de la classe</button><button class="btn btn-accent" id="detOk">Enregistrer</button></div>
  </div>`;
  document.body.appendChild(bg);
  const close = () => bg.remove();
  $("#detNai", bg).addEventListener("input", (ev) => { $("#detAge", bg).textContent = ageTexte(ev.target.value); });
  // Scolarité : Sco-Total proposé sans autre redoublement, modifiable vers le haut (redoublement dans une classe précédente)
  const sco0 = scolarite(dc, e);
  let clas = sco0.clas, totalAuto = !e.scoTotal || sco0.total === sco0.min, total = sco0.total;
  const dessinerSco = () => {
    const min = scolarite(dc, { scoClas: clas }).min;
    if (totalAuto || total < min) total = min;
    bg.querySelectorAll("#detRed [data-red]").forEach((b) => b.setAttribute("aria-pressed", String((b.dataset.red === "1") === clas > 1)));
    $("#detClasF", bg).hidden = clas === 1; $("#detClas", bg).value = String(Math.max(2, clas));
    $("#detTot", bg).innerHTML = [...Array(SCO_TOTAL_MAX - min + 1)].map((_, k) => `<option value="${min + k}"${min + k === total ? " selected" : ""}>${min + k}</option>`).join("");
    $("#detTotAide", bg).textContent = NIVEAUX.includes(niveauClasse(dc))
      ? `${min} s’il n’a jamais redoublé avant cette classe. Ajoutez 1 par redoublement dans une classe précédente.`
      : "Choisissez d’abord le niveau de la classe : Fichéo proposera le bon nombre.";
  };
  bg.querySelectorAll("#detRed [data-red]").forEach((b) => (b.onclick = () => { clas = b.dataset.red === "1" ? Math.max(2, clas) : 1; dessinerSco(); }));
  $("#detClas", bg).onchange = (ev) => { clas = Number(ev.target.value); dessinerSco(); };
  $("#detTot", bg).onchange = (ev) => { total = Number(ev.target.value); totalAuto = total === scolarite(dc, { scoClas: clas }).min; };
  dessinerSco();
  bg.addEventListener("click", (ev) => { if (ev.target === bg) close(); });
  $("#detOk", bg).onclick = () => {
    const mat = $("#detMat", bg).value.trim().toUpperCase().replace(/[^A-Z0-9 -]/g, "").slice(0, 20), nai = $("#detNai", bg).value, ins = $("#detIns", bg).value;
    if (nai && ageEleve(nai) == null) return toast("Vérifiez la date de naissance.");
    update(id, (d) => { const el = d.eleves[i]; if (mat) el.matricule = mat; else delete el.matricule; if (nai) el.dateNaissance = nai; else delete el.dateNaissance;
      if (/^\d{4}-\d{2}-\d{2}$/.test(ins) && ins !== rcInscription({ ajouteLe: el.ajouteLe })) el.inscription = ins; else delete el.inscription;
      if (clas > 1) el.scoClas = clas; else delete el.scoClas;
      if (total !== scolarite(d, { scoClas: clas }).min) el.scoTotal = total; else delete el.scoTotal; });
    close(); drawPupils(id); toast("Élève enregistré.");
  };
  if ($("#detCert", bg)) $("#detCert", bg).onclick = () => { if (!e.nom) return toast("Écrivez d’abord le nom de l’élève."); close(); location.hash = `#/classe/${id}/certificat/${e.id}`; };
  $("#detSuppr", bg).onclick = () => {
    if (e.nom && !confirm(`Retirer ${e.nom} de la classe ?`)) return;
    update(id, (d) => d.eleves.splice(i, 1)); close(); drawPupils(id);
  };
}

// Réduit une photo dans le téléphone avant l'envoi (3G) : 1600 px au plus, JPEG, renvoie le base64 sans en-tête.
// createImageBitmap d'abord ; sinon lecture en « data: » (les images « blob: » sont bloquées par la politique de sécurité de la page).
async function reduirePhoto(f) {
  const echec = () => { const e = new Error("Cette image n’a pas pu être ouverte. Reprenez la photo."); e.status = 400; return e; };
  let src;
  try { src = await createImageBitmap(f); }
  catch {
    src = await new Promise((ok, ko) => {
      const fr = new FileReader();
      fr.onload = () => { const img = new Image(); img.onload = () => ok(img); img.onerror = () => ko(echec()); img.src = fr.result; };
      fr.onerror = () => ko(echec()); fr.readAsDataURL(f);
    });
  }
  const w = src.width || src.naturalWidth, h = src.height || src.naturalHeight;
  if (!w || !h) throw echec();
  const k = Math.min(1, 1600 / Math.max(w, h));
  const c = document.createElement("canvas"); c.width = Math.round(w * k); c.height = Math.round(h * k);
  c.getContext("2d").drawImage(src, 0, 0, c.width, c.height);
  if (src.close) src.close();
  let q = 0.8, d = c.toDataURL("image/jpeg", q);
  while (d.length > 1_400_000 && q > 0.4) { q -= 0.15; d = c.toDataURL("image/jpeg", q); }
  return d.slice(d.indexOf(",") + 1);
}

// Lit une liste collée : une ligne par élève, sexe facultatif en fin de ligne
function parseList(text) {
  return text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map((l) => {
    l = l.replace(/^\d+\s*[.)\-–:]?\s+/, "");
    let sexe = "";
    const m = l.match(/[\s,;\t]+(g|f|garçon|garcon|fille|m|masculin|féminin|feminin)\.?$/i);
    if (m) { const t = m[1].toLowerCase(); sexe = /^(g|garçon|garcon|m|masculin)$/.test(t) ? "G" : "F"; l = l.slice(0, m.index); }
    return { id: uid(), nom: l.replace(/[\s,;\t]+$/, "").replace(/\s+/g, " "), sexe, ajouteLe: Date.now() };
  }).filter((e) => e.nom);
}

function openPaste(id) {
  const bg = document.createElement("div");
  bg.className = "sheet-bg";
  bg.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="pasteTitle">
    <h2 id="pasteTitle">Ajouter une liste d’élèves</h2>
    <div id="photoBloc" hidden>
      <button class="btn btn-accent btn-block" id="photoListe" type="button">${ic("camera")} Photographier la liste</button>
      <input type="file" id="photoFichier" accept="image/*" capture="environment" hidden>
      <p class="muted small" id="photoAide" style="margin:6px 0 12px">Cahier d’appel ou liste imprimée, bien à plat et à la lumière. Fichéo lit les noms : vous vérifiez avant d’ajouter.</p>
    </div>
    <p>Une ligne par élève. Vous pouvez ajouter G ou F à la fin de la ligne.<br><span class="num" style="font-size:14px">KOUASSI Aïcha F<br>YAO Jean-Marc G</span></p>
    <textarea class="input" id="pasteText" placeholder="Collez ou tapez la liste ici"></textarea>
    <p id="pasteCount" class="muted" style="margin:8px 0 0"></p>
    <div class="row-actions"><button class="btn btn-text" id="pasteCancel">Annuler</button><button class="btn btn-accent" id="pasteOk" disabled>Ajouter</button></div>
  </div>`;
  document.body.appendChild(bg);
  const ta = $("#pasteText", bg), ok = $("#pasteOk", bg);
  const close = () => bg.remove();
  const compter = () => ta.dispatchEvent(new Event("input"));
  // Photo de la liste : proposée seulement si la lecture par l'IA est en service
  api("/api/ia/liste").then((e) => { if (e.actif && document.body.contains(bg)) { $("#photoBloc", bg).hidden = false; if (!e.restantes) photoEpuise(); } }).catch(() => {});
  let epuise = false;
  const photoEpuise = () => { epuise = true; $("#photoListe", bg).disabled = true; $("#photoAide", bg).textContent = "Vous avez utilisé vos photos d’aujourd’hui. Revenez demain, ou tapez la liste."; };
  $("#photoListe", bg).onclick = () => $("#photoFichier", bg).click();
  $("#photoFichier", bg).onchange = async (ev) => {
    const f = ev.target.files && ev.target.files[0]; ev.target.value = "";
    if (!f) return;
    const b = $("#photoListe", bg), aide = $("#photoAide", bg);
    b.disabled = true; b.innerHTML = `${ic("camera")} Lecture de la photo…`; aide.textContent = "Cela peut prendre jusqu’à une minute.";
    try {
      const image = await reduirePhoto(f);
      const r = await api("/api/ia/liste", { method: "POST", body: JSON.stringify({ image }) });
      const lignes = r.eleves.map((e) => e.nom + (e.sexe ? " " + e.sexe : "")).join("\n");
      ta.value = (ta.value.trim() ? ta.value.trim() + "\n" : "") + lignes; compter();
      aide.textContent = `${r.eleves.length} nom${r.eleves.length > 1 ? "s" : ""} lu${r.eleves.length > 1 ? "s" : ""}. Vérifiez l’orthographe et ajoutez G ou F si besoin, puis touchez « Ajouter ». Autre page ? Reprenez une photo.`;
      if (!r.restantes) { photoEpuise(); aide.textContent = `${r.eleves.length} nom(s) lu(s). Vérifiez-les puis touchez « Ajouter ».`; }
    } catch (e) {
      aide.textContent = e.status ? e.message : "Pas de connexion. Réessayez quand le réseau revient, ou tapez la liste.";
      if (e.status === 429 && e.data && e.data.restantes === 0) photoEpuise();
    } finally { b.innerHTML = `${ic("camera")} Photographier la liste`; b.disabled = epuise; }
  };
  ta.addEventListener("input", () => { const n = parseList(ta.value).length; $("#pasteCount", bg).textContent = n ? `${n} élève${n > 1 ? "s" : ""} détecté${n > 1 ? "s" : ""}` : ""; ok.disabled = !n; ok.textContent = n ? `Ajouter ${n} élève${n > 1 ? "s" : ""}` : "Ajouter"; });
  $("#pasteCancel", bg).onclick = close;
  bg.addEventListener("click", (e) => { if (e.target === bg) close(); });
  ok.onclick = () => { const l = parseList(ta.value); update(id, (d) => d.eleves.push(...l)); close(); drawPupils(id); toast(`${l.length} élève${l.length > 1 ? "s" : ""} ajouté${l.length > 1 ? "s" : ""}.`); };
  setTimeout(() => ta.focus(), 50);
}

// ---------- Navigation ----------
function render() {
  renderUser(); setSync();
  $("#btnAide").hidden = !state.user || !state.user.onboarded || location.hash === "#/aide";
  if (!state.user) return renderLogin();
  if (!state.user.onboarded) return renderBienvenue();
  document.body.classList.remove("print-locked"); document.getElementById("essai-page")?.remove(); document.getElementById("page-paysage")?.remove();
  if (ouvrirInvitationSiBesoin()) return; // le changement d'adresse relance render() sur « Rejoindre »
  if (typeof routeParents === "function" && routeParents(location.hash)) return; // espace Parents (parents.js)
  if (typeof routeAmbassadeur === "function" && routeAmbassadeur(location.hash)) return; // ambassadeurs (ambassadeur.js)
  if (location.hash === "#/abonnement") return renderAbonnement();
  if (location.hash === "#/abonnement/lecons") return renderAbonnement("lecons");
  if (location.hash === "#/abonnement/pretes") return renderAbonnement("pretes");
  if (location.hash === "#/abonnement/lecture") return renderAbonnement("lecture");
  if (location.hash === "#/compte") return renderCompte();
  if (location.hash === "#/installer-app") return renderInstallerApp();
  if (location.hash === "#/avis") return renderAvis();
  if (location.hash === "#/aide") return renderAide();
  if (location.hash === "#/parrainage") return renderCompte(true);
  const mp = location.hash.match(/^#\/paiement\/(cmd_[a-f0-9]{20})$/);
  if (mp) return renderPaiement(mp[1]);
  if (horsPnapas(location.hash)) return;
  if (routeAser(location.hash)) return;
  if (routePlans(location.hash)) return;
  if (routeReflexion(location.hash)) return;
  if (routeJournal(location.hash)) return;
  if (routeNotes(location.hash)) return;
  if (routePresences(location.hash)) return;
  if (routeRepartition(location.hash)) return;
  if (routeLecons(location.hash)) return;
  if (typeof routePresco === "function" && routePresco(location.hash)) return;
  if (routeCertificat(location.hash)) return;
  if (routeBulletins(location.hash)) return;
  if (routeEps(location.hash)) return;
  if (routeRecap(location.hash)) return;
  if (routeVisites(location.hash)) return;
  if (routeEcole(location.hash)) return;
  const m = location.hash.match(/^#\/classe\/([A-Za-z0-9]+)/);
  if (m) return renderClass(m[1]);
  return renderHome();
}

async function boot() {
  const retour = new URLSearchParams(location.search).get("paiement");
  if (retour && /^cmd_[a-f0-9]{20}$/.test(retour)) history.replaceState(null, "", `/app/#/paiement/${retour}`);
  view.innerHTML = '<div class="spinner" aria-label="Chargement"></div>';
  $("#userBtn").onclick = (e) => { e.stopPropagation(); $("#userMenu").hidden = !$("#userMenu").hidden; };
  document.addEventListener("click", (e) => { if (!$("#userMenu").contains(e.target)) $("#userMenu").hidden = true; });
  $("#logout").onclick = logout;
  $("#menuCompte").onclick = () => { $("#userMenu").hidden = true; };
  $("#menuAide").onclick = () => { $("#userMenu").hidden = true; };
  $("#menuParrainage").onclick = () => { $("#userMenu").hidden = true; };
  // Changer de page referme une fenêtre restée ouverte (détails d'un élève, liste collée…)
  window.addEventListener("hashchange", () => { document.querySelectorAll(".sheet-bg").forEach((x) => x.remove()); render(); });
  window.addEventListener("online", () => { setSync(); sync(); toast("Connexion retrouvée."); });
  window.addEventListener("offline", () => { setSync(); toast("Hors connexion : vos saisies restent sur ce téléphone."); });
  // Changements à envoyer : toutes les 30 s ; sinon une relecture toutes les 5 minutes, seulement si l'application est à l'écran
  // (02/01/2027 : la relecture de chaque minute, même en arrière-plan, consommait trop d'opérations de la base)
  setInterval(() => { if (state.store.dirty.length || (!document.hidden && Date.now() - (state.lastSync || 0) > 300000)) sync(); }, 30000);

  const cached = JSON.parse(localStorage.getItem("ficheo:user") || "null");
  try {
    state.config = await api("/api/config");
    if (state.config.whatsapp && /^225\d{10}$/.test(state.config.whatsapp)) SUPPORT_WA = state.config.whatsapp;
    localStorage.setItem("ficheo:config", JSON.stringify(state.config));
    const { user, acces } = await api("/api/me");
    state.user = user; setAcces(acces); localStorage.setItem("ficheo:user", JSON.stringify(user));
  } catch (e) {
    state.config = state.config || JSON.parse(localStorage.getItem("ficheo:config") || "{}");
    if (state.config.whatsapp && /^225\d{10}$/.test(state.config.whatsapp)) SUPPORT_WA = state.config.whatsapp;
    if (e.status === 401) { state.user = null; localStorage.removeItem("ficheo:user"); }
    else { state.user = cached; chargerAcces(); } // hors connexion : on garde la session et les droits connus
  }
  if (state.user) loadStore();
  render();
  if (state.user) sync();
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("/app/sw.js", { scope: "/app/" }).catch(() => {});
}
boot();
