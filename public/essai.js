// Page de vente /essai : choix du pays (adresse ?pays=SN possible, pour les liens des vidéos par pays).
(() => {
  const NOMS = { CI: "En Côte d'Ivoire", SN: "Au Sénégal", BF: "Au Burkina Faso", ML: "Au Mali", BJ: "Au Bénin", TG: "Au Togo", NE: "Au Niger", CM: "Au Cameroun", GA: "Au Gabon" };
  const choisir = (p) => {
    if (!NOMS[p]) p = "CI";
    document.querySelectorAll(".ess-puces [data-pays]").forEach((b) => { b.classList.toggle("on", b.dataset.pays === p); b.setAttribute("aria-pressed", String(b.dataset.pays === p)); });
    document.getElementById("offreTitre").textContent = `${NOMS[p]}, Fichéo vous donne :`;
    document.getElementById("offreListe").hidden = p !== "CI";
    document.getElementById("offreAutres").hidden = p === "CI";
  };
  document.querySelectorAll(".ess-puces [data-pays]").forEach((b) => b.addEventListener("click", () => choisir(b.dataset.pays)));
  choisir((new URLSearchParams(location.search).get("pays") || "CI").toUpperCase());
})();
