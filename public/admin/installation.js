// Admin → « Installation » (demande du propriétaire, 30/12/2026) : combien d'enseignants ont installé Fichéo sur leur téléphone,
// et la liste de ceux qui l'ouvrent encore dans le navigateur, avec un message tutoriel prêt à envoyer sur WhatsApp.
// Données : src/installation.js (l'application signale une fois par jour « installée » ou « navigateur »).
// Aussi : bandeau d'alerte en haut de chaque page de l'admin (aide par l'IA coupée…), via /api/admin/alertes.
// Utilise les outils communs de admin.js ($, esc, api, toast, main).
const INST_DRAPEAUX = { CI: "🇨🇮", BF: "🇧🇫", BJ: "🇧🇯", GA: "🇬🇦", ML: "🇲🇱", SN: "🇸🇳", CM: "🇨🇲", TG: "🇹🇬", NE: "🇳🇪" };
const prenomDe = (nom) => { const m = String(nom || "").trim().split(/\s+/); return m.length > 1 ? m.slice(1).join(" ") : m[0] || ""; };
function messageInstallation(systeme, nom = "") {
  const app = location.origin + "/app/", guide = location.origin + "/installer";
  const bonjour = `Bonjour${nom ? " " + prenomDe(nom) : ""} 👋, c'est l'équipe Fichéo.`;
  const etapes = systeme === "ios"
    ? `1. Ouvrez ce lien dans Safari : ${app}\n2. Touchez le bouton Partager (le carré avec une flèche, en bas de l'écran).\n3. Faites défiler et touchez « Sur l'écran d'accueil », puis « Ajouter ».`
    : `1. Ouvrez ce lien dans Chrome : ${app}\n2. Touchez les trois points ⋮ en haut à droite.\n3. Touchez « Installer l'application » ou « Ajouter à l'écran d'accueil », puis « Installer ».`;
  return `${bonjour}\nPour retrouver Fichéo d'un seul toucher, comme une application, installez-le sur votre téléphone. Ça prend 1 minute, rien à télécharger :\n\n${etapes}\n\nL'icône Fichéo apparaît avec vos autres applications, et Fichéo s'ouvre même sans réseau. Le guide en images : ${guide}\n\nUn souci ? Répondez simplement à ce message.`;
}

async function vueInstallation() {
  const r = await api("/api/admin/installation"), t = r.totaux || {};
  const n = (x) => Number(x || 0);
  const suivis = n(t.inscrits) - n(t.inconnus), pc = (x) => (suivis ? Math.round((n(x) / suivis) * 100) + " %" : "—");
  const date = (ms) => ms ? new Date(ms).toLocaleDateString("fr-FR", { day: "numeric", month: "short" }) : "";
  const tuile = (v, l, s = "") => `<div class="card" style="flex:1;min-width:140px"><b style="font-size:28px">${v}</b><div class="small">${l}</div>${s ? `<div class="small muted">${s}</div>` : ""}</div>`;
  main.innerHTML = `<h1>Installation sur le téléphone</h1>
    <p class="muted" style="margin-bottom:16px">Depuis le 30/12/2026, Fichéo note une fois par jour s'il est ouvert comme application installée ou dans le navigateur.
      Les enseignants pas encore revenus depuis sont « pas encore vus ». Comptes démo et parents exclus.</p>
    <div style="display:flex;gap:12px;flex-wrap:wrap;margin-bottom:16px">
      ${tuile(n(t.installes), "ont installé Fichéo", pc(t.installes) + " des enseignants vus")}
      ${tuile(n(t.navigateur), "pas installé, sur téléphone", `${n(t.android)} Android · ${n(t.ios)} iPhone`)}
      ${tuile(n(t.ordinateur), "sur ordinateur seulement", "pas besoin d'installer")}
      ${tuile(n(t.inconnus), "pas encore vus", `sur ${n(t.inscrits)} inscrits`)}
    </div>
    <div class="card" style="margin-bottom:16px"><h2>Message tutoriel</h2>
      <p class="small muted">À envoyer sur WhatsApp. Le bouton de chaque enseignant ci-dessous ouvre ce message, avec son prénom et les gestes de son téléphone.</p>
      ${["android", "ios"].map((s) => `<h3 style="margin-top:12px">${s === "ios" ? "iPhone" : "Android"}</h3>
        <textarea class="input" rows="9" readonly id="msg-${s}" style="width:100%;font-size:13px">${esc(messageInstallation(s))}</textarea>
        <button class="btn btn-ghost btn-sm" data-copier="${s}" style="margin-top:6px">Copier le message ${s === "ios" ? "iPhone" : "Android"}</button>`).join("")}
    </div>
    <div class="card"><h2>Pas encore installé (${r.liste.length})</h2>
      <p class="small muted">Enseignants qui ouvrent Fichéo dans le navigateur de leur téléphone, les plus récents d'abord.</p>
      ${r.liste.length ? `<div class="defile"><table class="liste"><thead><tr><th>Enseignant</th><th>Téléphone</th><th>Vu le</th><th></th></tr></thead><tbody>
        ${r.liste.map((u) => { const num = String(u.whatsapp || "").replace(/\D/g, "");
          return `<tr><td>${INST_DRAPEAUX[u.pays] || ""} <a href="#/utilisateurs/${encodeURIComponent(u.id)}">${esc(u.nom || "Sans nom")}</a></td><td>${u.systeme === "ios" ? "iPhone" : "Android"}</td><td>${esc(date(u.vu_web_le))}</td>
            <td>${num ? `<a class="btn btn-accent btn-sm" target="_blank" rel="noopener" href="https://wa.me/${num}?text=${encodeURIComponent(messageInstallation(u.systeme, u.nom))}">WhatsApp</a>` : `<span class="small muted">pas de numéro</span>`}</td></tr>`; }).join("")}
      </tbody></table></div>` : `<p class="muted">Personne pour l'instant.</p>`}</div>`;
  main.querySelectorAll("[data-copier]").forEach((b) => b.onclick = async () => {
    const zone = $("#msg-" + b.dataset.copier);
    try { await navigator.clipboard.writeText(zone.value); toast("Message copié."); } catch { zone.select(); toast("Sélectionnez le message et copiez-le."); }
  });
}

// Bandeau d'alertes en haut de chaque page de l'admin (remis après chaque changement de page)
(() => {
  let alertes = [];
  const poser = () => {
    const m = document.getElementById("main");
    if (!m || !alertes.length || m.querySelector("#alertesAdmin") || m.querySelector(".spinner")) return;
    m.insertAdjacentHTML("afterbegin", `<div id="alertesAdmin">${alertes.map((a) => `<div class="alert alert-error" style="margin-bottom:12px"><b>⚠️ Attention :</b> ${esc(a.texte)} ${a.lien ? `<a href="${esc(a.lien)}">Corriger</a>` : ""}</div>`).join("")}</div>`);
  };
  const charger = () => api("/api/admin/alertes").then((r) => { alertes = r.alertes || []; document.getElementById("alertesAdmin")?.remove(); poser(); }).catch(() => {});
  addEventListener("DOMContentLoaded", () => {
    new MutationObserver(poser).observe(document.getElementById("main"), { childList: true });
    charger();
    addEventListener("hashchange", charger);
  });
})();
