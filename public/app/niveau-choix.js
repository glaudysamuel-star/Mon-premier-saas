// Fichéo — choix « Primaire ou Préscolaire ? » sur une classe sans niveau (demande du propriétaire, 31/12/2026 : le
// préscolaire, caché en bas de la liste « Niveau », n'était pas trouvé). Deux gros boutons, puis les classes de la partie
// choisie ; le choix remplit la liste « Niveau » de la page (même enregistrement que si l'enseignant l'avait choisie).
// Chargé après app.js : il enveloppe renderClass.
"use strict";

const NC_PRIMAIRE = ["CP1", "CP2", "CE1", "CE2", "CM1", "CM2"];
const NC_PRESCO = [["PS", "Petite section"], ["MS", "Moyenne section"], ["GS", "Grande section"]];

const ncRenderClass0 = renderClass;
renderClass = function (id) {
  ncRenderClass0(id);
  const c = state.store.classes[id], sel = $("#niveau");
  if (!c || c.deleted || c.data.niveau || !sel || (typeof estBf === "function" && estBf())) return;
  const carte = document.createElement("section");
  carte.className = "card nc-choix"; carte.id = "ncChoix";
  const boutons = (liste) => liste.map(([v, l]) => `<button type="button" class="btn btn-ghost nc-niv" data-nc="${v}">${l}</button>`).join("");
  const accueil = () => {
    carte.innerHTML = `<h2>Votre classe est-elle du primaire ou du préscolaire ?</h2>
      <div class="nc-deux"><button type="button" class="btn btn-accent nc-gros" data-partie="primaire">Primaire<small>CP1 à CM2</small></button>
        <button type="button" class="btn btn-accent nc-gros" data-partie="presco">Préscolaire<small>Petite, moyenne, grande section</small></button></div>`;
    carte.querySelectorAll("[data-partie]").forEach((b) => b.onclick = () => partie(b.dataset.partie));
  };
  const partie = (p) => {
    carte.innerHTML = `<h2>${p === "presco" ? "Préscolaire : quelle section ?" : "Primaire : quelle classe ?"}</h2>
      <div class="nc-nivs">${boutons(p === "presco" ? NC_PRESCO : NC_PRIMAIRE.map((n) => [n, n]))}</div>
      <button type="button" class="btn btn-text" id="ncRetour">${ic("back")} Retour</button>`;
    carte.querySelector("#ncRetour").onclick = accueil;
    carte.querySelectorAll("[data-nc]").forEach((b) => b.onclick = () => {
      sel.value = b.dataset.nc;
      carte.remove();
      sel.dispatchEvent(new Event("change"));
    });
  };
  accueil();
  const infos = sel.closest("section.card");
  (infos || sel.closest(".field")).before(carte);
  sel.addEventListener("change", () => carte.remove());
};
