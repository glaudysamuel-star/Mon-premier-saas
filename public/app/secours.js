/* Filet de sécurité, écrit en JavaScript ancien (ES5) : si l'application ne démarre pas (navigateur trop ancien,
   script bloqué), on n'affiche pas une page blanche mais un message clair, et on le signale à Fichéo (Journaux).
   - Connexion lente (29/12/2026) : tant que les scripts de l'application se téléchargent encore, on affiche
     « Chargement… » et on attend (jusqu'à 90 secondes), au lieu de dire à tort que le navigateur est trop ancien.
   - Anciens navigateurs : le code de l'application est réécrit à la mise en ligne (outils/compat.mjs) ; les
     fonctions récentes qu'il utilise sont ajoutées ici si le navigateur ne les a pas. */
(function () {
  // Fonctions récentes utilisées par l'application (Chrome 69 à 92), pour les navigateurs plus anciens
  function definir(o, nom, f) { if (!o[nom]) try { Object.defineProperty(o, nom, { value: f, writable: true, configurable: true }); } catch (e) { o[nom] = f; } }
  definir(Object, "fromEntries", function (l) { var o = {}; var t = Array.from(l); for (var i = 0; i < t.length; i++) o[t[i][0]] = t[i][1]; return o; });
  definir(Array.prototype, "flat", function (p) {
    var d = p === undefined ? 1 : Number(p) || 0, r = [];
    (function aplatir(a, n) { for (var i = 0; i < a.length; i++) { if (!(i in a)) continue; if (Array.isArray(a[i]) && n > 0) aplatir(a[i], n - 1); else r.push(a[i]); } })(this, d);
    return r;
  });
  definir(Array.prototype, "flatMap", function (f, t) { return Array.prototype.map.call(this, f, t).flat(1); });
  function at(i) { var n = this.length, k = Math.trunc ? Math.trunc(i) || 0 : parseInt(i, 10) || 0; if (k < 0) k += n; return k < 0 || k >= n ? undefined : this[k]; }
  definir(Array.prototype, "at", at); definir(String.prototype, "at", at);

  var erreurs = [], manque = [], pret = false, debut = Date.now(), MAX = 90000;
  // Trois cas (journaux du 29 au 31/12/2026) : un fichier de Fichéo non téléchargé (3G coupée : « Réessayer », pas « mettez Chrome
  // à jour »), un « Script error » sans fichier (script ajouté par le navigateur de Facebook ou de TikTok : ignoré), une vraie erreur
  // de nos scripts (navigateur trop ancien)
  window.addEventListener("error", function (e) {
    var t = e.target, f = t && t !== window && (t.src || t.href);
    if (f) { if (manque.length < 3) manque.push(String(f).split("?")[0].split("/").pop()); return; }
    if (!e.filename && /^Script error/i.test(e.message || "")) return;
    if (erreurs.length < 3) erreurs.push((e.message || "erreur") + " (" + String(e.filename || "").split("/").pop() + ":" + (e.lineno || 0) + ")");
  }, true);
  // DOMContentLoaded arrive quand tous les scripts « defer » de l'application ont été téléchargés et lancés
  document.addEventListener("DOMContentLoaded", function () { pret = true; });
  var vide = function (v) { return v && v.innerHTML.replace(/\s/g, "") === ""; };
  function attente(v) {
    if (v.querySelector && v.querySelector("#secoursCharge")) return;
    v.innerHTML = '<section class="login" id="secoursCharge"><h1>Chargement de Fichéo…</h1>'
      + '<p>Votre connexion internet est lente. Patientez quelques secondes : Fichéo s’ouvre tout seul.</p></section>';
  }
  var pretLe = 0;
  document.addEventListener("DOMContentLoaded", function () { pretLe = Date.now(); });
  function verifier() {
    var v = document.getElementById("view");
    if (!v) return;
    var charge = v.querySelector && v.querySelector("#secoursCharge");
    if (!vide(v) && !charge) return; // l'application s'est affichée
    var maintenant = Date.now();
    // Pas d'erreur : on attend tant que les scripts se téléchargent, puis encore 15 s (premier appel au serveur)
    if (!erreurs.length && !manque.length && maintenant - debut < MAX && (!pret || maintenant - pretLe < 15000)) { attente(v); setTimeout(verifier, 3000); return; }
    v.innerHTML = '<section class="login"><h1>Fichéo ne s’ouvre pas sur ce téléphone</h1>'
      + (erreurs.length ? '<p>Votre navigateur est sans doute trop ancien.</p>'
        + '<p><b>1.</b> Ouvrez le <b>Play Store</b>, cherchez <b>Google Chrome</b> et touchez <b>Mettre à jour</b>.</p>'
        + '<p><b>2.</b> Rouvrez ce lien avec Chrome.</p>'
        : '<p>La connexion internet est peut-être trop lente ou coupée. Vérifiez votre connexion, puis touchez « Réessayer ».</p>'
        + '<p><button class="btn btn-primary btn-block" type="button" onclick="location.reload()">Réessayer</button></p>')
      + '<p><a class="btn btn-accent btn-block" href="https://wa.me/2250565107155?text=' + encodeURIComponent("Bonjour Fichéo, l'application reste blanche sur mon téléphone.") + '">Écrire sur WhatsApp</a></p></section>';
    try {
      var x = new XMLHttpRequest(); x.open("POST", "/api/erreur-app"); x.setRequestHeader("content-type", "application/json");
      x.send(JSON.stringify({ message: (erreurs.join(" | ") || (manque.length ? "fichier non téléchargé : " + manque.join(", ") : "") || (pret ? "page blanche sans erreur" : "chargement trop long (" + Math.round((Date.now() - debut) / 1000) + " s)")) + " — " + navigator.userAgent }));
    } catch (e) {}
  }
  setTimeout(verifier, 12000);
})();
