// Fichéo — service worker : l'application s'ouvre même sans connexion.
const CACHE = "ficheo-app-v209";
const SHELL = ["/app/", "/app/app.css", "/polices/marque.css", "/polices/plus-jakarta-sans-latin.woff2", "/polices/source-sans-3-latin.woff2", "/polices/dm-mono-500-latin.woff2", "/app/polices/polices.css", "/app/polices/arimo-droit-vf-latin.woff2", "/app/polices/arimo-italique-400-latin.woff2", "/app/polices/tinos-droit-400-latin.woff2", "/app/polices/tinos-droit-700-latin.woff2", "/app/polices/tinos-italique-400-latin.woff2", "/app/polices/carlito-400-latin.woff2", "/app/polices/carlito-700-latin.woff2", "/app/polices/saira-etroite-600-latin.woff2", "/app/app.js", "/app/aser.js", "/app/plans.js", "/app/reflexion.js", "/app/journal.js", "/app/notes.js", "/app/eps.js", "/app/presences.js", "/app/progressions.js", "/app/programme.js", "/app/repartition.js", "/app/lecons.js", "/app/banque.js", "/app/lecture-sn.js", "/app/lecon-sn.js", "/app/illustrations.js", "/app/illustrations.css", "/app/presco.js", "/app/certificat.js", "/app/bulletins.js", "/app/recap.js", "/app/ecole.js", "/app/visites.js", "/app/iepp.js", "/app/examens.js", "/app/avis.js", "/app/aide.js", "/app/parents.js", "/app/ambassadeur.js", "/app/secours.js", "/app/identite.js", "/app/niveau-choix.js", "/app/installation.js", "/app/manifest.webmanifest", "/logo/ficheo-favicon.svg", "/logo/ficheo-icone-app.svg", "/logo/ficheo-icone-192.png", "/logo/ficheo-apple-touch-180.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.pathname.startsWith("/api/") || url.hostname === "accounts.google.com") return;
  if (url.origin !== location.origin) return; // polices de la marque : servies par Fichéo (/polices/), plus par Google Fonts
  // Réseau d'abord (pour avoir la dernière version), cache si hors connexion
  e.respondWith(
    fetch(e.request).then((res) => {
      if (res.ok || res.type === "opaque") { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
      return res;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || (e.request.mode === "navigate" ? caches.match("/app/") : undefined)))
  );
});
