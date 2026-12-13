// Fichéo — petit script des pages publiques (aucune bibliothèque, aucun traceur).
"use strict";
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
["go", "go2"].forEach((id) => { const b = document.getElementById(id); if (b) b.addEventListener("click", fete); });

// Source de la visite (publicité, lien partagé) : gardée sur l'appareil, rattachée au compte à l'inscription
try {
  const q = new URLSearchParams(location.search), keys = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "fbclid", "ttclid", "gclid"];
  const src = {}; keys.forEach((k) => { if (q.get(k)) src[k] = q.get(k).slice(0, 200); });
  if (Object.keys(src).length) localStorage.setItem("ficheo:source", JSON.stringify({ ...src, page: location.pathname, le: Date.now() }));
  else if (!localStorage.getItem("ficheo:source") && document.referrer && !document.referrer.startsWith(location.origin))
    localStorage.setItem("ficheo:source", JSON.stringify({ referrer: document.referrer.slice(0, 200), page: location.pathname, le: Date.now() }));
} catch (e) { /* stockage indisponible : sans importance */ }

// Réglages publics (email de contact…) affichés dans les pages
const cfgEls = document.querySelectorAll("[data-cfg]");
if (cfgEls.length) fetch("/api/config").then((r) => r.ok ? r.json() : {}).then((cfg) => {
  cfgEls.forEach((el) => {
    if (el.dataset.cfg === "email" && cfg.contactEmail) {
      const a = document.createElement("a"); a.href = "mailto:" + cfg.contactEmail; a.textContent = cfg.contactEmail; el.replaceWith(a);
    }
  });
}).catch(() => {});
