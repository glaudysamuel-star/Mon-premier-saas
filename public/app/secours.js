/* Filet de sécurité, écrit en JavaScript ancien (ES5) : si l'application ne démarre pas (navigateur trop ancien,
   script bloqué), on n'affiche pas une page blanche mais un message clair, et on le signale à Fichéo (Journaux). */
(function () {
  var erreurs = [];
  window.addEventListener("error", function (e) { if (erreurs.length < 3) erreurs.push((e.message || "erreur") + " (" + String(e.filename || "").split("/").pop() + ":" + (e.lineno || 0) + ")"); }, true);
  setTimeout(function () {
    var v = document.getElementById("view");
    if (!v || v.innerHTML.replace(/\s/g, "") !== "") return;
    v.innerHTML = '<section class="login"><h1>Fichéo ne s’ouvre pas sur ce téléphone</h1>'
      + '<p>Votre navigateur est sans doute trop ancien.</p>'
      + '<p><b>1.</b> Ouvrez le <b>Play Store</b>, cherchez <b>Google Chrome</b> et touchez <b>Mettre à jour</b>.</p>'
      + '<p><b>2.</b> Rouvrez ce lien avec Chrome.</p>'
      + '<p><a class="btn btn-accent btn-block" href="https://wa.me/2250565107155?text=' + encodeURIComponent("Bonjour Fichéo, l'application reste blanche sur mon téléphone.") + '">Écrire sur WhatsApp</a></p></section>';
    try {
      var x = new XMLHttpRequest(); x.open("POST", "/api/erreur-app"); x.setRequestHeader("content-type", "application/json");
      x.send(JSON.stringify({ message: erreurs.join(" | ") || "page blanche sans erreur" }));
    } catch (e) {}
  }, 12000);
})();
