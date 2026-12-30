// Fichéo — petit script des pages publiques (aucune bibliothèque, aucun traceur).
"use strict";
// Habillage de Noël : du 15 décembre au 6 janvier (?noel=1 ou ?noel=0 pour forcer, pour un aperçu)
const NOEL = (() => {
  const f = new URLSearchParams(location.search).get("noel");
  if (f === "1" || f === "0") return f === "1";
  const d = new Date(), m = d.getMonth(), j = d.getDate();
  return (m === 11 && j >= 15) || (m === 0 && j <= 6);
})();
if (NOEL) {
  document.documentElement.classList.add("noel");
  const h = document.querySelector("header");
  if (h) {
    const b = document.createElement("div"); b.className = "noel-bandeau";
    b.innerHTML = '<span aria-hidden="true">🎄</span> Joyeuses fêtes de fin d’année ! <span aria-hidden="true">✨</span>';
    h.after(b);
  }
}

// Apparition au défilement
const io = "IntersectionObserver" in window && new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: 0.15 });
document.querySelectorAll(".reveal").forEach((el, i) => { if (!io) { el.classList.add("in"); return; } el.style.transitionDelay = (i % 3) * 90 + "ms"; io.observe(el); });

// Confettis sur les boutons « Essayer »
function fete() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const c = ["#243B7A", "#F4A621", "#C2410C", "#8FA8F0"];
  for (let i = 0; i < 40; i++) {
    const d = document.createElement("i"); d.className = "confetti";
    d.style.left = Math.random() * 100 + "vw"; d.style.background = c[i % 4];
    d.style.animationDelay = Math.random() * 0.4 + "s"; d.style.animationDuration = 1.4 + Math.random() + "s";
    document.body.appendChild(d); setTimeout(() => d.remove(), 3000);
  }
}
["go", "go2", "go3"].forEach((id) => { const b = document.getElementById(id); if (b) b.addEventListener("click", fete); });

// Source de la visite (publicité, lien partagé) : gardée sur l'appareil, rattachée au compte à l'inscription
try {
  const q = new URLSearchParams(location.search), keys = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "fbclid", "ttclid", "gclid"];
  const src = {}; keys.forEach((k) => { if (q.get(k)) src[k] = q.get(k).slice(0, 200); });
  if (/^bf$/i.test(q.get("pays") || "")) localStorage.setItem("ficheo:pays", "BF"); // lien des publicités au Burkina Faso
  if (Object.keys(src).length) localStorage.setItem("ficheo:source", JSON.stringify({ ...src, page: location.pathname, le: Date.now() }));
  else if (!localStorage.getItem("ficheo:source") && document.referrer && !document.referrer.startsWith(location.origin))
    localStorage.setItem("ficheo:source", JSON.stringify({ referrer: document.referrer.slice(0, 200), page: location.pathname, le: Date.now() }));
} catch (e) { /* stockage indisponible : sans importance */ }

// Lien de parrainage (…/?p=CODE) : gardé 60 jours, le premier reçu compte ; le serveur vérifie le code à l'inscription
try {
  const c = new URLSearchParams(location.search).get("p"), cle = "ficheo:parrain";
  let ancien = null; try { ancien = JSON.parse(localStorage.getItem(cle) || "null"); } catch (e) {}
  if (c && /^[A-Za-z0-9]{6}$/.test(c) && !(ancien && Date.now() - ancien.le < 60 * 86400000))
    localStorage.setItem(cle, JSON.stringify({ code: c.toUpperCase(), le: Date.now() }));
} catch (e) { /* stockage indisponible : sans importance */ }

// Réglages publics (email de contact…) affichés dans les pages
const cfgEls = document.querySelectorAll("[data-cfg]");
const prixEls = document.querySelectorAll("[data-prix-annee], [data-prix-annee-texte], [data-prix-ecole], [data-prix-ecole-texte], [data-noel-conseiller]");
if (cfgEls.length || prixEls.length || NOEL) fetch("/api/config").then((r) => r.ok ? r.json() : {}).then((cfg) => {
  // Promotion en cours (le serveur l'annonce ; le prix payé est décidé par le serveur à la commande)
  const p = cfg.promo, f = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0") + "\u00a0F";
  if (p) {
    if (p.prixNormal) document.querySelectorAll("[data-prix-annee]").forEach((el) => {
      el.innerHTML = `<s class="barre">${f(p.prixNormal)}</s> ${f(p.prix)}`;
      const n = document.createElement("p"); n.className = "promo-note"; n.textContent = `${p.libelle}, jusqu’au ${p.finTexte}`; el.after(n);
    });
    if (p.prixNormal) document.querySelectorAll("[data-prix-annee-texte]").forEach((el) => { el.textContent = `${f(p.prix)} au lieu de ${f(p.prixNormal)} jusqu’au ${p.finTexte}`; });
    if (p.prixClasse) {
      document.querySelectorAll("[data-prix-ecole]").forEach((el) => {
        el.innerHTML = `<s class="barre">${f(p.prixClasseNormal)}</s> ${f(p.prixClasse)}`;
        const n = document.createElement("p"); n.className = "promo-note"; n.textContent = `${p.libelle}, jusqu’au ${p.finTexte}`; el.after(n);
      });
      document.querySelectorAll("[data-prix-ecole-texte]").forEach((el) => { el.textContent = `${f(p.prixClasse)} (au lieu de ${f(p.prixClasseNormal)} jusqu’au ${p.finTexte})`; });
    }
    const b = document.querySelector(".noel-bandeau");
    if (b && p.prixNormal) b.innerHTML = `<span aria-hidden="true">🎄</span> ${p.libelle} : l’année scolaire à ${f(p.prix)} au lieu de ${f(p.prixNormal)}, jusqu’au ${p.finTexte}. <a href="/tarifs">Voir les tarifs</a>`;
  }
  // Cadeau de Noël des conseillers : impression gratuite pendant la promotion (décidé par le serveur)
  if (cfg.noelConseiller) document.querySelectorAll("[data-noel-conseiller]").forEach((el) => { el.textContent = `Cadeau de Noël : gratuit jusqu’au ${cfg.noelConseiller}`; el.hidden = false; });
  cfgEls.forEach((el) => {
    if (el.dataset.cfg === "email" && cfg.contactEmail) {
      const a = document.createElement("a"); a.href = "mailto:" + cfg.contactEmail; a.textContent = cfg.contactEmail; el.replaceWith(a);
    }
  });
}).catch(() => {});

// Page « Installer Fichéo » : les étapes iPhone d'abord sur iPhone, et lien de partage WhatsApp vers ce guide
const grille = document.getElementById("inst-grid");
if (grille && (/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1))) grille.classList.add("ios-first");
const partager = document.getElementById("partager");
if (partager) {
  partager.href = "https://wa.me/?text=" + encodeURIComponent("Installe Fichéo sur ton téléphone pour préparer tes fiches PNAPAS (ASER, plan de session, fiche de réflexion) : " + location.origin + "/installer");
  partager.target = "_blank"; partager.rel = "noopener"; partager.hidden = false;
}

// Avis publiés (page d'accueil) : bande qui défile. Affichés comme du texte, jamais comme du HTML ; section cachée s'il n'y en a aucun.
// Les cartes sont répétées une fois (copie cachée aux lecteurs d'écran) pour une boucle sans saut. Toucher une carte arrête la bande
// et ouvre l'avis en entier ; toucher ailleurs relance. Sans animation (réglage du téléphone) : bande à faire glisser au doigt.
const avisListe = document.getElementById("avisListe");
const DRAPEAUX = { CI: ["🇨🇮", "Côte d’Ivoire"], BF: ["🇧🇫", "Burkina Faso"], BJ: ["🇧🇯", "Bénin"], GA: ["🇬🇦", "Gabon"], ML: ["🇲🇱", "Mali"],
  SN: ["🇸🇳", "Sénégal"], CM: ["🇨🇲", "Cameroun"], TG: ["🇹🇬", "Togo"], NE: ["🇳🇪", "Niger"] };
if (avisListe) fetch("/api/avis/publics").then((r) => (r.ok ? r.json() : { avis: [] })).then(({ avis }) => {
  if (!avis || !avis.length) return;
  const carteDe = (a) => {
    const carte = document.createElement("figure"); carte.className = "card avis-carte"; carte.setAttribute("role", "listitem");
    const et = document.createElement("div"); et.className = "avis-etoiles"; et.setAttribute("aria-label", a.note + " étoiles sur 5");
    et.textContent = "★".repeat(a.note) + "☆".repeat(5 - a.note);
    const q = document.createElement("blockquote"); q.textContent = "« " + a.texte + " »";
    const c = document.createElement("figcaption"); const b = document.createElement("b");
    // Drapeau du pays de l'auteur à côté de son nom (demande du propriétaire, 30/12/2026)
    const d = DRAPEAUX[a.pays] || DRAPEAUX.CI, f = document.createElement("span");
    f.className = "avis-drapeau"; f.textContent = d[0]; f.setAttribute("role", "img"); f.setAttribute("aria-label", d[1]); f.title = d[1];
    b.append(f, " " + a.nom); c.appendChild(b);
    if (a.lieu) { const l = document.createElement("span"); l.textContent = a.lieu; c.appendChild(l); }
    carte.append(et, q, c); return carte;
  };
  avis.forEach((a) => avisListe.appendChild(carteDe(a)));
  const bande = document.getElementById("avisBande");
  const bouger = !matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (bouger) {
    avis.forEach((a) => { const c = carteDe(a); c.setAttribute("aria-hidden", "true"); c.removeAttribute("role"); avisListe.appendChild(c); });
    avisListe.style.animationDuration = Math.max(20, avis.length * 9) + "s";
    bande.classList.add("defile");
    avisListe.addEventListener("click", (e) => {
      const c = e.target.closest(".avis-carte"); if (!c) return;
      const ouverte = c.classList.contains("ouvert");
      avisListe.querySelectorAll(".ouvert").forEach((x) => x.classList.remove("ouvert"));
      c.classList.toggle("ouvert", !ouverte); bande.classList.toggle("arret", !ouverte);
    });
    document.addEventListener("click", (e) => { if (!e.target.closest("#avisListe")) { bande.classList.remove("arret"); avisListe.querySelectorAll(".ouvert").forEach((x) => x.classList.remove("ouvert")); } });
  }
  document.getElementById("avis").hidden = false;
}).catch(() => {});
