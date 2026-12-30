// Admin → « Ambassadeurs » (demande du propriétaire, 29/12/2026) : nommer un ambassadeur par pays, voir ce qui lui revient
// (20 % des abonnements payés par ses filleuls pendant 24 mois, calculé par le serveur) et noter chaque versement envoyé.
// Utilise les outils communs de admin.js ($, esc, api, toast, main).
const AMB_PAYS_ADMIN = { CI: "Côte d'Ivoire", BF: "Burkina Faso", BJ: "Bénin", GA: "Gabon", ML: "Mali", SN: "Sénégal", CM: "Cameroun", TG: "Togo", NE: "Niger" };
const ambF = (n) => `${Math.round(n || 0).toLocaleString("fr-FR").replace(/[\u202f\u00a0]/g, " ")} FCFA`;
const ambD = (ms) => new Date(ms).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });
const AMB_MOYENS_ADMIN = { wave: "Wave", orange: "Orange Money", mtn: "MTN MoMo", moov: "Moov Money", airtel: "Airtel Money", autre: "Autre moyen" };

function ambErreurs(form, e) {
  form.querySelectorAll("[data-champ] .err").forEach((x) => { x.hidden = true; x.textContent = ""; });
  for (const [k, v] of Object.entries(e.erreurs || {})) { const x = form.querySelector(`[data-champ="${k}"] .err`); if (x) { x.textContent = v; x.hidden = false; } }
  if (!e.erreurs) toast(e.message);
}

async function vueAmbassadeurs() {
  const d = await api("/api/admin/ambassadeurs");
  const ro = d.superadmin ? "" : "disabled";
  const cartes = d.ambassadeurs.map((a) => `<div class="card" style="margin-top:14px" data-amb="${esc(a.id)}">
      <h2>${esc(a.nom || a.email)} ${a.actif ? "" : `<small class="muted">(retiré)</small>`}</h2>
      <p class="small muted">${esc(AMB_PAYS_ADMIN[a.pays] || a.pays)} · ${esc(a.email || "")} · ${esc(a.whatsapp || "")} · ${a.taux} % depuis le ${ambD(a.debut)} · ${a.annuel ? `abonnement annuel payé le ${ambD(a.annuel)}` : "abonnement annuel non trouvé"}</p>
      <p style="margin:8px 0"><b>${a.filleuls}</b> filleul(s) · <b>${a.abonnes}</b> abonné(s) · gagné <b>${ambF(a.gagne)}</b> · versé <b>${ambF(a.verse)}</b></p>
      <p class="amb-reste" style="font-size:1.1rem;margin-bottom:8px">Reste à verser : <b>${ambF(a.reste)}</b>
        ${a.reste >= d.seuil ? ` <span class="badge" style="background:#F4A621;color:#243B7A;padding:2px 8px;border-radius:10px">À verser</span>` : ""}</p>
      ${a.lignes.length ? `<details><summary class="small">Derniers abonnements des filleuls</summary><ul class="small" style="margin:6px 0 0 18px">${a.lignes.map((l) => `<li>${ambD(l.date)} · ${esc(l.filleul)} · ${esc(l.offre)} · ${ambF(l.montant)} → ${ambF(l.part)}</li>`).join("")}</ul></details>` : ""}
      ${a.versements.length ? `<details><summary class="small">Versements notés</summary><ul class="small" style="margin:6px 0 0 18px">${a.versements.map((v) => `<li>${ambD(v.date)} · ${ambF(v.montant)} · ${esc(AMB_MOYENS_ADMIN[v.moyen] || v.moyen)}${v.reference ? " · " + esc(v.reference) : ""}</li>`).join("")}</ul></details>` : ""}
      ${d.superadmin && a.reste > 0 ? `<form class="amb-versement" novalidate style="margin-top:10px;display:grid;gap:8px">
        <p class="small">Après avoir envoyé l'argent, notez le versement ici :</p>
        <label class="field" data-champ="montant"><span>Montant envoyé (FCFA)</span><input class="input" name="montant" inputmode="numeric" value="${a.reste}"><small class="err" hidden></small></label>
        <label class="field" data-champ="moyen"><span>Moyen</span><select class="input" name="moyen"><option value="">Choisir…</option>${d.moyens.map((m) => `<option value="${m}">${AMB_MOYENS_ADMIN[m]}</option>`).join("")}</select><small class="err" hidden></small></label>
        <label class="field" data-champ="reference"><span>Référence de la transaction (facultatif)</span><input class="input" name="reference" maxlength="80"><small class="err" hidden></small></label>
        <button class="btn btn-accent btn-sm">Noter le versement</button></form>` : ""}
      ${d.superadmin ? `<button class="btn btn-ghost btn-sm amb-actif" data-actif="${a.actif ? 0 : 1}" style="margin-top:8px">${a.actif ? "Retirer le rôle d'ambassadeur" : "Rendre ambassadeur de nouveau"}</button>` : ""}
    </div>`).join("");
  main.innerHTML = `<h1>Ambassadeurs</h1>
    <p class="muted" style="margin:6px 0 16px">Un ambassadeur reçoit ${d.tauxDefaut} % des abonnements payés par les enseignants inscrits avec son lien d'invitation, pendant 24 mois après l'inscription de chacun. Fichéo calcule tout ; vous envoyez l'argent (Wave, Mobile Money) puis vous notez le versement. « À verser » apparaît à partir de ${ambF(d.seuil)}.</p>
    <form class="card" id="ambNouveau" novalidate><h2>Nommer un ambassadeur</h2>
      <p class="small muted" style="margin-bottom:8px">Condition : le compte doit avoir payé l'abonnement annuel de Fichéo.</p>
      <label class="field" data-champ="email"><span>Adresse e-mail du compte Fichéo</span><input class="input" name="email" type="email" ${ro}><small class="err" hidden></small></label>
      <label class="field" data-champ="taux"><span>Pourcentage</span><input class="input" name="taux" inputmode="numeric" value="${d.tauxDefaut}" ${ro}><small class="err" hidden></small></label>
      <button class="btn btn-accent btn-sm" ${ro}>Nommer</button>${d.superadmin ? "" : `<p class="small muted">Réservé au super-administrateur.</p>`}</form>
    ${cartes || `<p class="muted" style="margin-top:14px">Aucun ambassadeur pour le moment.</p>`}`;
  const fn = $("#ambNouveau");
  fn.onsubmit = async (ev) => {
    ev.preventDefault();
    try { await api("/api/admin/ambassadeurs", { method: "POST", body: JSON.stringify({ email: fn.email.value.trim(), taux: fn.taux.value.trim() }) }); toast("Ambassadeur nommé."); await vueAmbassadeurs(); }
    catch (e) { ambErreurs(fn, e); }
  };
  main.querySelectorAll("[data-amb]").forEach((carte) => {
    const id = encodeURIComponent(carte.dataset.amb), fv = carte.querySelector(".amb-versement");
    if (fv) fv.onsubmit = async (ev) => {
      ev.preventDefault();
      const montant = Number(fv.montant.value.replace(/\s/g, ""));
      if (!confirm(`Confirmer : ${ambF(montant)} envoyés à cet ambassadeur ?`)) return;
      try { await api(`/api/admin/ambassadeurs/${id}/versement`, { method: "POST", body: JSON.stringify({ montant, moyen: fv.moyen.value, reference: fv.reference.value.trim() }) }); toast("Versement noté."); await vueAmbassadeurs(); }
      catch (e) { ambErreurs(fv, e); }
    };
    const bt = carte.querySelector(".amb-actif");
    if (bt) bt.onclick = async () => {
      if (bt.dataset.actif === "0" && !confirm("Retirer le rôle d'ambassadeur ? Les abonnements suivants ne compteront plus.")) return;
      try { await api(`/api/admin/ambassadeurs/${id}/actif`, { method: "POST", body: JSON.stringify({ actif: bt.dataset.actif === "1" }) }); await vueAmbassadeurs(); }
      catch (e) { toast(e.message); }
    };
  });
}

// ---------- Concours « ambassadeur » : classement des parrains par pays (affiché dans l'onglet Parrainage) ----------
// Demande du propriétaire (30/12/2026) : tirer vite le vainqueur de chaque pays. Le serveur fait tout le calcul.
async function blocConcours(el) {
  let d;
  try { d = await api("/api/admin/ambassadeurs/concours"); } catch (e) { el.innerHTML = `<p class="small muted">${esc(e.message)}</p>`; return; }
  const ordre = ["SN", "ML", "BF", "BJ", "CM", "TG", "NE", "GA", "CI"];
  const finTxt = new Date(d.fin - 1).toLocaleString("fr-FR", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "UTC" });
  const cartes = ordre.map((k) => {
    const l = d.pays[k] || [];
    const lignes = l.map((p, i) => {
      const gagnant = i === 0 && p.abonnes > 0;
      return `<tr${gagnant ? ' style="background:#FFF4DA"' : ""}><td><b>${i + 1}</b>${gagnant ? " 🏆" : ""}</td>
        <td><a href="#/utilisateurs/${encodeURIComponent(p.id)}">${esc(p.nom || "—")}</a>${p.whatsapp ? `<br><span class="small muted">${esc(p.whatsapp)}</span>` : ""}</td>
        <td><b>${p.abonnes}</b></td><td>${p.inscrits}</td>
        <td>${p.abonnes ? (p.annuel ? '<span class="small" style="color:#1E7B34">✓ abonné à l’année</span>' : '<span class="small" style="color:#B3261E">✗ pas abonné à l’année</span>') : ""}</td></tr>`;
    }).join("");
    return `<div class="card" style="margin-top:12px"><h3 style="margin-bottom:8px">${esc(AMB_PAYS_ADMIN[k] || k)}${k === "CI" ? ' <small class="muted">(hors concours ?)</small>' : ""}</h3>
      ${l.length ? `<div class="defile"><table class="liste"><thead><tr><th>Rang</th><th>Parrain</th><th>Abonnés par son lien</th><th>Inscrits</th><th>Condition</th></tr></thead><tbody>${lignes}</tbody></table></div>`
        : `<p class="small muted">Aucun parrain pour l'instant.</p>`}</div>`;
  }).join("");
  el.innerHTML = `<h2 style="margin:20px 0 6px">Concours ambassadeur : classement par pays</h2>
    <p class="small muted">${d.termine ? `<b>Concours terminé</b> (${esc(finTxt)} GMT) : classement figé.` : `Jusqu'au ${esc(finTxt)} (GMT).`}
      Rang = collègues <b>abonnés</b> (paiement réel confirmé) par le lien du parrain, puis le nombre d'inscrits, puis le premier arrivé. 🏆 = en tête de son pays.
      Pour être nommé ambassadeur, il doit être abonné à l'année (sinon prenez le suivant ✓).</p>${cartes}`;
}
