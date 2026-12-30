// Fichéo — identité de l'enseignant sur toutes ses fiches imprimées (anti-fraude).
// Demandes du propriétaire (30/12/2026) : chaque fiche d'une classe (fiches PNAPAS, fiches de préparation, ASER, notes,
// bulletins…) porte le nom, l'école, l'inspection (IEPP), la DRENA et le secteur pédagogique de l'enseignant, pour qu'une fiche
// ne puisse pas servir à un autre enseignant. DRENA, IEPP et secteur viennent du profil (gardé par le serveur), l'école de la classe.
// Sans ces informations, l'impression est bloquée et un petit formulaire les demande une seule fois.
// Chargé APRÈS app.js : il enveloppe porteImpression, appelée par chaque écran « Fiche à imprimer ».
"use strict";

const horsCI = () => typeof paysBf === "function" && paysBf(); // hors Côte d'Ivoire : pas de DRENA ni de secteur pédagogique
function identiteFiche(d) {
  const u = (typeof state !== "undefined" && state.user) || {}, net = (x) => String(x || "").replace(/\s+/g, " ").trim();
  return {
    nom: net(typeof nomFichesActuel === "function" && nomFichesActuel()) || net(d.enseignant) || net(u.name),
    drena: net(u.drena) || net(d.drena), iepp: net(u.iepp) || net(d.iepp), secteur: net(u.secteur) || net(d.secteur), ecole: net(d.ecole),
  };
}
const champsIdentite = () => (horsCI() ? ["iepp", "ecole"] : ["drena", "iepp", "secteur", "ecole"]);
const LIB_IDENTITE = {
  drena: ["DRENA (direction régionale)", "Ex. Divo", 60], iepp: ["Inspection (IEPP)", "Ex. Divo 3", 60],
  secteur: ["Secteur pédagogique", "Ex. Boudoukou", 60], ecole: ["École", "Ex. EPP Les Palmiers", 80],
};

// Ligne imprimée en haut de chaque page (marge de la page, hors du tableau officiel)
function ligneIdentite(i) {
  const circ = horsCI() && typeof infoPays === "function" ? infoPays().circ : "IEPP";
  return [i.nom && `Fiche de ${i.nom}`, i.ecole, i.iepp && `${circ} ${i.iepp}`, !horsCI() && i.drena && `DRENA ${i.drena}`, !horsCI() && i.secteur && `Secteur ${i.secteur}`].filter(Boolean).join(" · ");
}
function poserIdentite(i) {
  document.getElementById("identite-page")?.remove();
  const t = ligneIdentite(i).replace(/[\\"]/g, "").replace(/[\r\n]/g, " ");
  document.head.insertAdjacentHTML("beforeend", `<style id="identite-page">@page { @top-center { content: "${t}"; font: 6.5pt "Fiche Sans", Arial, sans-serif; color: #333; } }</style>`);
  const wrap = document.querySelector(".fiche-wrap");
  if (wrap && !document.getElementById("identiteApercu"))
    wrap.insertAdjacentHTML("beforebegin", `<p class="muted small no-print" id="identiteApercu" style="margin:0 0 8px">${ic("check")} En haut de chaque page : <b>${esc(ligneIdentite(i))}</b></p>`);
}

function exigerIdentite(id) {
  const c = state.store.classes[id]; if (!c) return false;
  const idt = identiteFiche(c.data), manque = champsIdentite().filter((k) => !idt[k]);
  const btn = $("#print");
  if (!manque.length || !btn || $("#identiteFiche")) return false;
  const rang = btn.closest(".row-actions"); rang.hidden = true; if (rang.nextElementSibling?.matches("p")) rang.nextElementSibling.hidden = true;
  rang.insertAdjacentHTML("beforebegin", `<form class="card" id="identiteFiche" novalidate style="margin-bottom:16px">
    <b class="card-t">Avant d’imprimer : vos informations</b>
    <p class="muted small" style="margin:6px 0 10px">Votre nom, votre école, votre inspection${horsCI() ? "" : ", votre DRENA et votre secteur pédagogique"} s’impriment sur chacune de vos fiches : une fiche à votre nom ne peut pas servir à quelqu’un d’autre. À remplir une seule fois.</p>
    ${manque.map((k) => `<label class="field"><span>${k === "iepp" && horsCI() && typeof infoPays === "function" ? infoPays().circLong : LIB_IDENTITE[k][0]}</span><input class="input" name="${k}" maxlength="${LIB_IDENTITE[k][2]}" placeholder="${LIB_IDENTITE[k][1]}" required></label>`).join("")}
    <button class="btn btn-accent btn-block" type="submit">Enregistrer et imprimer</button></form>`);
  $("#identiteFiche").onsubmit = async (e) => {
    e.preventDefault();
    const v = Object.fromEntries(manque.map((k) => [k, String($(`#identiteFiche [name=${k}]`).value || "").replace(/\s+/g, " ").trim()]));
    if (manque.some((k) => v[k].length < 2)) return toast("Remplissez chaque case.");
    const b = e.submitter || $("#identiteFiche button"); b.disabled = true;
    try {
      if (v.drena || v.iepp || v.secteur) {
        const u = state.user || {};
        const r = await api("/api/me/profil", { method: "POST", body: JSON.stringify({ nom: u.name || "", whatsapp: u.whatsapp || "", drena: v.drena || u.drena || "", iepp: v.iepp || u.iepp || "", secteur: v.secteur || u.secteur || "" }) });
        state.user = r.user; localStorage.setItem("ficheo:user", JSON.stringify(r.user));
      }
      update(id, (dd) => { if (v.ecole) dd.ecole = v.ecole; const i = identiteFiche(dd); dd.drena = dd.drena || i.drena; dd.iepp = dd.iepp || i.iepp; dd.secteur = dd.secteur || i.secteur; });
      toast("C’est enregistré : vos fiches porteront ces informations.");
      render();
    } catch (err) { b.disabled = false; toast(err.status === 400 ? "Vérifiez vos informations dans Mon compte, puis réessayez." : "Pas de connexion. Réessayez dans un instant."); }
  };
  return true;
}

// Toutes les fiches d'une classe passent par porteImpression(type, "<classe>:…") ; les fiches d'école (directeur, inspection) non.
if (typeof porteImpression === "function") {
  const porteSansIdentite = porteImpression;
  porteImpression = function (type, ficheId) {
    document.getElementById("identite-page")?.remove();
    const r = porteSansIdentite(type, ficheId);
    const id = String(ficheId || "").split(":")[0], c = type !== "ecole" && state.store?.classes?.[id];
    if (c && !c.deleted) { poserIdentite(identiteFiche(c.data)); exigerIdentite(id); }
    return r;
  };
}
