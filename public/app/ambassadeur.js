// Fichéo — page « Ambassadeur » (demande du propriétaire, 29/12/2026) : l'ambassadeur d'un pays voit ses filleuls abonnés,
// sa part (20 % pendant 24 mois) et ce qui lui a été versé. Tout est calculé par le serveur (/api/me/ambassadeur).
// Utilise les outils communs de app.js ($, esc, api, setView, state).
const ambFcfa = (n) => `${Math.round(n || 0).toLocaleString("fr-FR").replace(/[\u202f\u00a0]/g, " ")} FCFA`;
const ambJour = (ms) => new Date(ms).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
const AMB_PAYS = { CI: "en Côte d’Ivoire", BF: "au Burkina Faso", BJ: "au Bénin", GA: "au Gabon", ML: "au Mali", SN: "au Sénégal", CM: "au Cameroun", TG: "au Togo", NE: "au Niger" };
const AMB_MOYENS = { wave: "Wave", orange: "Orange Money", mtn: "MTN MoMo", moov: "Moov Money", airtel: "Airtel Money", autre: "Autre moyen" };

function routeAmbassadeur(hash) {
  const lien = document.getElementById("menuAmbassadeur"); if (lien) lien.hidden = !state.user?.ambassadeur;
  if (hash === "#/ambassadeur" && state.user?.ambassadeur) { renderAmbassadeur(); return true; }
  return false;
}

async function renderAmbassadeur() {
  setView(`<div class="page-head"><div><p class="muted"><a href="#/">← Accueil</a></p><h1>Ambassadeur Fichéo</h1></div></div><div id="amb"><div class="spinner" aria-label="Chargement"></div></div>`);
  if (!navigator.onLine) { $("#amb").innerHTML = `<div class="alert alert-info">Connectez-vous à internet pour voir votre bilan d’ambassadeur.</div>`; return; }
  let d, p = null;
  try { [d, p] = await Promise.all([api("/api/me/ambassadeur"), api("/api/me/parrainage").catch(() => null)]); }
  catch { if (location.hash === "#/ambassadeur") $("#amb").innerHTML = `<div class="alert alert-warning">Le bilan ne s’affiche pas pour le moment. <button class="btn btn-ghost btn-sm" id="ambRe">Réessayer</button></div>`; $("#ambRe") && ($("#ambRe").onclick = renderAmbassadeur); return; }
  if (location.hash !== "#/ambassadeur") return;
  if (!d.ambassadeur) { $("#amb").innerHTML = `<div class="alert alert-info">Ce compte n’est pas ambassadeur. Pour le devenir, écrivez-nous sur WhatsApp.</div>`; return; }
  const tuile = (v, l) => `<div class="card" style="padding:12px;text-align:center"><b style="font-size:1.25rem;display:block">${v}</b><span class="muted small">${l}</span></div>`;
  const lignes = d.lignes.length ? d.lignes.map((l) => `<li style="display:flex;justify-content:space-between;gap:8px;padding:8px 0;border-bottom:1px solid #E6E9F2">
      <span><b>${esc(l.filleul)}</b><br><span class="muted small">${esc(l.offre)} · ${ambJour(l.date)}</span></span><b style="white-space:nowrap">+ ${ambFcfa(l.part)}</b></li>`).join("")
    : `<li class="muted" style="padding:8px 0">Pas encore d’abonnement payé par vos filleuls. Partagez votre lien !</li>`;
  const versements = d.versements.length ? d.versements.map((v) => `<li style="display:flex;justify-content:space-between;gap:8px;padding:8px 0;border-bottom:1px solid #E6E9F2">
      <span>${ambJour(v.date)}<br><span class="muted small">${esc(AMB_MOYENS[v.moyen] || v.moyen)}</span></span><b style="white-space:nowrap">${ambFcfa(v.montant)}</b></li>`).join("")
    : `<li class="muted" style="padding:8px 0">Aucun versement pour le moment.</li>`;
  const partage = p?.lien ? `<div class="card" style="margin-top:14px"><h2>Votre lien d’invitation</h2>
      <p class="small" style="margin:6px 0;word-break:break-all"><b>${esc(p.lien)}</b></p>
      <a class="btn btn-accent btn-block" id="ambWa" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(`Bonjour, j’utilise Fichéo pour préparer mes fiches, mes notes et mes bulletins sur le téléphone. Essayez-le gratuitement pendant 14 jours avec mon lien : ${p.lien}`)}">Partager sur WhatsApp</a></div>` : "";
  $("#amb").innerHTML = `<div class="alert alert-success"><b>Merci d’être ambassadeur de Fichéo${AMB_PAYS[d.pays] ? " " + AMB_PAYS[d.pays] : ""} !</b>
      Vous recevez <b>${d.taux} %</b> de chaque abonnement payé par les collègues inscrits avec votre lien, pendant ${d.dureeMois} mois après leur inscription.</div>
    <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:10px;margin-top:14px">
      ${tuile(ambFcfa(d.reste), "à recevoir")}${tuile(ambFcfa(d.ceMois), "gagnés ce mois-ci")}
      ${tuile(d.filleuls, d.filleuls > 1 ? "collègues invités" : "collègue invité")}${tuile(d.abonnes, d.abonnes > 1 ? "abonnés" : "abonné")}</div>
    <p class="muted small" style="margin-top:8px">Depuis le début : ${ambFcfa(d.gagne)} gagnés, ${ambFcfa(d.verse)} déjà versés. Fichéo vous envoie votre part à partir de ${ambFcfa(d.seuil)}.</p>
    ${partage}
    <div class="card" style="margin-top:14px"><h2>Abonnements de vos filleuls</h2><ul style="list-style:none;padding:0;margin:6px 0 0">${lignes}</ul></div>
    <div class="card" style="margin-top:14px"><h2>Versements reçus</h2><ul style="list-style:none;padding:0;margin:6px 0 0">${versements}</ul></div>
    <p class="muted small" style="margin-top:12px">Une question sur votre part ? Écrivez-nous sur WhatsApp.</p>`;
}

document.addEventListener("click", (e) => { if (e.target.closest && e.target.closest("#menuAmbassadeur")) { const m = document.getElementById("userMenu"); if (m) m.hidden = true; } });
