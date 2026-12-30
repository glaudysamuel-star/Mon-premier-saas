// Admin → « Comptes démo » (demande du propriétaire, 30/12/2026) : un compte de démonstration pour chacun des 8 pays
// autres que la Côte d'Ivoire, pour voir Fichéo comme un enseignant de ce pays. Réservé au super-administrateur (décidé par le serveur,
// src/demos.js). Le serveur donne un lien à usage unique, valable 10 minutes. Utilise les outils communs de admin.js ($, esc, api, toast, main).
const DEMO_DRAPEAUX = { BF: "🇧🇫", BJ: "🇧🇯", GA: "🇬🇦", ML: "🇲🇱", SN: "🇸🇳", CM: "🇨🇲", TG: "🇹🇬", NE: "🇳🇪" };

async function vueDemos() {
  const r = await api("/api/admin/demos");
  const date = (ms) => ms ? new Date(ms).toLocaleString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "jamais ouvert";
  main.innerHTML = `<h1>Comptes démo</h1>
    <p class="muted" style="margin-bottom:16px">Un compte d'essai par pays, pour voir Fichéo comme un enseignant de ce pays : classes, notes, moyennes, bulletins avec l'en-tête du pays.
      Accès complet offert, aucun numéro WhatsApp (aucun message ne part), et ces comptes ne comptent pas dans les statistiques.</p>
    <div class="alert" style="margin-bottom:16px"><b>Conseil :</b> ouvrez le lien dans une <b>fenêtre de navigation privée</b> (ou sur un autre téléphone).
      Dans la même fenêtre, le compte démo remplace votre connexion : il faudra vous reconnecter avec Google pour revenir à l'admin.</div>
    <div class="card">${r.demos.map((d) => `<div class="kv" style="align-items:center;gap:12px;padding:10px 0">
        <span><b>${DEMO_DRAPEAUX[d.pays] || ""} Démo ${esc(d.nom)}</b><br><span class="small muted">${d.cree ? `Dernière ouverture : ${esc(date(d.derniere))} · ${d.classes} classe(s)` : "Pas encore créé"}</span></span>
        <button class="btn btn-accent btn-sm" data-demo="${esc(d.pays)}">Ouvrir</button></div>`).join("")}</div>
    <div id="demoLien"></div>`;
  main.querySelectorAll("[data-demo]").forEach((b) => b.onclick = async () => {
    b.disabled = true;
    try {
      const res = await api(`/api/admin/demos/${b.dataset.demo}`, { method: "POST", body: "{}" });
      const lien = location.origin + res.lien, nom = r.demos.find((d) => d.pays === b.dataset.demo).nom;
      $("#demoLien").innerHTML = `<div class="card" style="margin-top:16px"><h2>Lien de la démo ${esc(nom)}</h2>
        <p class="small muted">Valable 10 minutes, une seule fois. Copiez-le dans une fenêtre de navigation privée.</p>
        <input class="input" id="demoUrl" readonly value="${esc(lien)}" style="margin:8px 0">
        <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-accent" id="demoCopier">Copier le lien</button>
          <a class="btn btn-ghost" href="${esc(lien)}">Ouvrir ici (quitte l'admin)</a></div></div>`;
      $("#demoCopier").onclick = async () => {
        try { await navigator.clipboard.writeText(lien); toast("Lien copié."); }
        catch { $("#demoUrl").select(); toast("Sélectionnez le lien et copiez-le."); }
      };
      $("#demoLien").scrollIntoView({ behavior: "smooth" });
    } catch (e) { toast(e.message); }
    b.disabled = false;
  });
}
