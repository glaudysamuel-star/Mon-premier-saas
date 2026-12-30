// Fichéo — signale au serveur, une fois par jour et par appareil, si Fichéo est ouvert comme application installée
// (écran d'accueil) ou dans le navigateur, et le système (android, ios, ordinateur). Sert à la statistique
// « Installation » de l'admin (src/installation.js). Rien d'autre n'est envoyé. Sans connexion ou sans compte : rien ne se passe.
(() => {
  const CLE = "ficheo:appareil:jour";
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const systeme = ios ? "ios" : /Android/i.test(navigator.userAgent) ? "android" : "ordinateur";
  const installe = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  const envoyer = (inst, force = false) => {
    const jour = new Date().toISOString().slice(0, 10) + (inst ? "a" : "n");
    try { if (!force && localStorage.getItem(CLE) === jour) return; } catch { return; }
    fetch("/api/me/appareil", { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify({ installe: inst, systeme }) })
      .then((r) => { if (r.ok) try { localStorage.setItem(CLE, jour); } catch {} }).catch(() => {});
  };
  addEventListener("load", () => setTimeout(() => { if (navigator.onLine) envoyer(installe()); }, 5000));
  addEventListener("appinstalled", () => envoyer(true, true));
})();
