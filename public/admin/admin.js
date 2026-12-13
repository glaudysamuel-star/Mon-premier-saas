// Fichéo — administration. Toutes les décisions (rôle, validation, chiffrement) sont prises par le serveur.
"use strict";
const $ = (s, el = document) => el.querySelector(s);
const main = $("#main");
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const prix = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ") + " F";
const dateHeure = (t) => (t ? new Date(t).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" }) : "—");
let toastTimer;
function toast(msg) { const t = $("#toast"); t.textContent = msg; t.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => (t.hidden = true), 4000); }

async function api(path, opts = {}) {
  const res = await fetch(path, { credentials: "same-origin", headers: { "content-type": "application/json" }, ...opts });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) { const e = new Error(body.error || "Erreur"); e.status = res.status; e.erreurs = body.erreurs; throw e; }
  return body;
}
async function copier(texte) {
  try { await navigator.clipboard.writeText(texte); toast("Copié."); }
  catch { toast("Copie impossible : sélectionnez le texte et copiez-le."); }
}

let moi = null;

// ---------- Première installation : fabrique MASTER_KEY sur cet appareil ----------
function nouvelleCle() {
  const o = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...o)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function blocInstallation() {
  return `<div class="card" id="installation">
    <h2>Première installation : la clé principale (MASTER_KEY)</h2>
    <p>Elle chiffre vos clés SasPay avant de les enregistrer. Elle est fabriquée ici, sur votre appareil : elle ne passe ni par internet, ni par le chat, ni par GitHub.</p>
    <button class="btn btn-primary btn-sm" id="genCle" style="margin:12px 0">Fabriquer une clé</button>
    <div id="cleZone" hidden>
      <p class="cle-gen" id="cleTexte"></p>
      <button class="btn btn-ghost btn-sm" id="copierCle" style="margin:10px 0">Copier la clé</button>
      <ol class="etapes">
        <li>Gardez une copie de cette clé dans un endroit sûr (gestionnaire de mots de passe).</li>
        <li>Ouvrez <b>dash.cloudflare.com</b> → <b>Compute (Workers)</b> → <b>Workers &amp; Pages</b> → <b>ficheo</b>.</li>
        <li>Onglet <b>Settings</b> → <b>Variables and Secrets</b> → <b>+ Add</b>.</li>
        <li>Type <b>Secret</b>, nom <code>MASTER_KEY</code>, valeur : collez la clé → <b>Deploy</b>.</li>
        <li>Revenez ici et rechargez la page.</li>
      </ol>
    </div></div>`;
}
function brancherInstallation() {
  const b = $("#genCle"); if (!b) return;
  b.onclick = () => { $("#cleTexte").textContent = nouvelleCle(); $("#cleZone").hidden = false; b.textContent = "Fabriquer une autre clé"; };
  $("#copierCle").onclick = () => copier($("#cleTexte").textContent);
}

// ---------- Onglet Paiement ----------
async function vuePaiement() {
  const p = await api("/api/admin/paiement");
  const lecture = !p.superadmin ? "disabled" : "";
  const etat = (v, illisible) => illisible ? `<span class="etat-cle">Illisible : MASTER_KEY a changé, ressaisissez-la</span>`
    : v ? `<span class="etat-cle ok">Enregistrée : ${esc(v)}</span>` : `<span class="etat-cle">Pas encore enregistrée</span>`;
  const champSecret = (nom, label, aide, valeur, illisible, placeholder) => `<label class="field" id="f-${nom}"><span>${label}</span>
      <input class="input" type="password" name="${nom}" autocomplete="off" spellcheck="false" placeholder="${placeholder}" ${lecture}>
      <small>${etat(valeur, illisible)}${aide ? " · " + aide : ""}</small><small class="err" hidden></small></label>
      ${/Webhook$/.test(nom) && p.superadmin ? `<div class="gen-secret" style="margin:-8px 0 16px"><button type="button" class="btn btn-ghost btn-sm" data-generer="${nom}">Générer un secret</button>
        <button type="button" class="btn btn-text btn-sm" data-copier-champ="${nom}" hidden>Copier</button>
        <small class="muted" data-aide="${nom}" hidden style="display:block;margin-top:6px">Collez ce secret dans SasPay (« Nouveau secret » → Enregistrer), puis touchez « Enregistrer » ici. Les deux doivent être identiques.</small></div>` : ""}`;
  const webhooks = p.webhooks.length ? p.webhooks.map((w) => `<tr><td>${dateHeure(w.recu_le)}</td><td>${w.mode === "live" ? "Réel" : "Test"}</td>
      <td>${esc(w.evenement || "—")}</td><td>${w.signature_ok ? "✔ valide" : "✘ refusée"}</td><td>${esc(w.resultat || "")}</td></tr>`).join("")
    : `<tr><td colspan="5" class="muted">Aucun webhook reçu pour l'instant. Dans SasPay, déclenchez l'événement <b>webhook.test</b>.</td></tr>`;

  main.innerHTML = `
    ${p.mode === "live" ? `<div class="livebar">Mode RÉEL : les paiements encaissent de vrais francs.</div>`
      : `<div class="testbar">⚠ Mode TEST (sandbox) : aucun vrai paiement n'est encaissé, et seuls les administrateurs voient le bouton « Payer ».</div>`}
    <h1>Paiement (SasPay)</h1>
    <p class="muted" style="margin-bottom:18px">${p.superadmin ? "Les clés sont chiffrées avant d'être enregistrées et ne sont plus jamais affichées en entier." : "Lecture seule : seul le super-administrateur peut modifier ces réglages."}</p>
    ${p.masterKey ? "" : blocInstallation()}
    <form id="fPaiement" novalidate>
      <div class="card"><h2>Mode</h2>
        <div class="modes" id="f-mode">
          <label><input type="radio" name="mode" value="sandbox" ${p.mode === "sandbox" ? "checked" : ""} ${lecture}><b>Test (sandbox)</b><br><small class="muted">sandbox-api.saspay.me · clé sk_test_</small></label>
          <label><input type="radio" name="mode" value="live" ${p.mode === "live" ? "checked" : ""} ${lecture}><b>Réel (live)</b><br><small class="muted">api.saspay.me · clé sk_live_</small></label>
        </div><small class="err" hidden></small>
        <p class="muted small" style="margin-top:8px">L'adresse SasPay et la clé changent toujours ensemble : impossible d'utiliser une clé de test sur l'adresse réelle.</p>
      </div>
      <div class="grille">
        <div class="card"><h2>Test (sandbox)</h2>
          ${champSecret("sandboxCle", "Clé API de test", "", p.cles.sandbox.cle, p.cles.sandbox.illisible, "sk_test_…")}
          ${champSecret("sandboxWebhook", "Secret du webhook de test", "", p.cles.sandbox.webhook, false, "secret de signature")}
          <button type="button" class="btn btn-ghost btn-sm tester" data-mode="sandbox">Tester la connexion</button>
          <p class="small resultat" data-mode="sandbox" style="margin-top:8px"></p></div>
        <div class="card"><h2>Réel (live)</h2>
          ${champSecret("liveCle", "Clé API réelle", "", p.cles.live.cle, p.cles.live.illisible, "sk_live_…")}
          ${champSecret("liveWebhook", "Secret du webhook réel", "", p.cles.live.webhook, false, "secret de signature")}
          <button type="button" class="btn btn-ghost btn-sm tester" data-mode="live">Tester la connexion</button>
          <p class="small resultat" data-mode="live" style="margin-top:8px"></p></div>
      </div>
      <div class="card" style="margin-top:16px"><h2>Encaissement</h2>
        <div class="grille" style="gap:12px">
          <label class="field" id="f-pays"><span>Pays par défaut</span><select class="input" name="pays" ${lecture}>
            <option value="CI" ${p.pays === "CI" ? "selected" : ""}>Côte d'Ivoire (CI)</option></select><small class="err" hidden></small></label>
          <label class="field"><span>Devise</span><input class="input" value="${esc(p.devise)} (franc CFA)" disabled></label>
        </div>
        <div class="field" id="f-frais"><span style="display:block;font-weight:600;margin-bottom:6px">Qui paie les frais SasPay ?</span>
          <div class="modes">
            <label><input type="radio" name="frais" value="DEDUCTED" ${p.frais === "DEDUCTED" ? "checked" : ""} ${lecture}><b>Fichéo</b> (DEDUCTED)<br><small class="muted">L'enseignant paie exactement le prix affiché.</small></label>
            <label><input type="radio" name="frais" value="ADD_ON" ${p.frais === "ADD_ON" ? "checked" : ""} ${lecture}><b>L'enseignant</b> (ADD_ON)<br><small class="muted">Les frais s'ajoutent au prix.</small></label>
          </div><small class="err" hidden></small>
          <small>Pris en compte seulement si « Autoriser le choix du mode de frais par l'API » est activé dans SasPay (Paramètres → Frais).</small></div>
      </div>
      ${p.superadmin ? `<button class="btn btn-accent" type="submit" style="margin:4px 0 24px">Enregistrer</button>` : ""}
    </form>
    <div class="card"><h2>Adresses à copier dans SasPay</h2>
      <p class="small muted" style="margin-bottom:8px">Tableau de bord SasPay → Développeur → Webhooks : créez un webhook par mode, cochez <b>transaction.success</b>, <b>transaction.failed</b> et <b>webhook.test</b>, puis copiez le secret affiché (une seule fois) dans le champ ci-dessus.</p>
      <p class="small" style="margin:10px 0 4px"><b>Webhook test</b></p><div class="copie"><code>${esc(p.urls.webhookSandbox)}</code><button class="btn btn-ghost btn-sm" data-copier="${esc(p.urls.webhookSandbox)}">Copier</button></div>
      <p class="small" style="margin:10px 0 4px"><b>Webhook réel</b></p><div class="copie"><code>${esc(p.urls.webhookLive)}</code><button class="btn btn-ghost btn-sm" data-copier="${esc(p.urls.webhookLive)}">Copier</button></div>
      <p class="small" style="margin:10px 0 4px"><b>Adresse de retour</b> (envoyée automatiquement à chaque paiement)</p><div class="copie"><code>${esc(p.urls.retour)}</code></div>
    </div>
    <h2 style="margin:22px 0 10px">Derniers webhooks reçus</h2>
    <div class="defile"><table class="liste"><thead><tr><th>Reçu le</th><th>Mode</th><th>Événement</th><th>Signature</th><th>Résultat</th></tr></thead><tbody>${webhooks}</tbody></table></div>`;

  brancherInstallation();
  main.querySelectorAll("[data-copier]").forEach((b) => (b.onclick = () => copier(b.dataset.copier)));
  // Secret de webhook fabriqué sur cet appareil (SasPay demande de saisir soi-même le nouveau secret)
  main.querySelectorAll("[data-generer]").forEach((b) => (b.onclick = () => {
    const champ = $(`[name=${b.dataset.generer}]`);
    champ.type = "text"; champ.value = "whsec_" + nouvelleCle();
    main.querySelector(`[data-copier-champ=${b.dataset.generer}]`).hidden = false;
    main.querySelector(`[data-aide=${b.dataset.generer}]`).hidden = false;
    copier(champ.value);
  }));
  main.querySelectorAll("[data-copier-champ]").forEach((b) => (b.onclick = () => copier($(`[name=${b.dataset.copierChamp}]`).value)));
  main.querySelectorAll(".tester").forEach((b) => (b.onclick = async () => {
    const zone = main.querySelector(`.resultat[data-mode="${b.dataset.mode}"]`);
    b.disabled = true; zone.textContent = "Test en cours…"; zone.style.color = "";
    try {
      const r = await api("/api/admin/paiement/tester", { method: "POST", body: JSON.stringify({ mode: b.dataset.mode }) });
      zone.textContent = r.message + (r.ok && r.reseaux ? ` Réseaux ouverts en Côte d'Ivoire : ${r.reseaux.length ? r.reseaux.join(", ") : "aucun"}.` : "");
      zone.style.color = r.ok ? "var(--color-success)" : "var(--color-error)";
    } catch (e) { zone.textContent = e.message; zone.style.color = "var(--color-error)"; }
    b.disabled = false;
  }));

  const f = $("#fPaiement");
  f.onsubmit = async (ev) => {
    ev.preventDefault();
    const corps = { mode: f.mode.value, frais: f.frais.value, pays: f.pays.value };
    for (const k of ["sandboxCle", "liveCle", "sandboxWebhook", "liveWebhook"]) if (f[k].value.trim()) corps[k] = f[k].value.trim();
    if (corps.mode === "live" && p.mode !== "live") {
      if (!confirm("Passer en mode RÉEL ? Les enseignants pourront payer et de vrais francs seront encaissés.")) return;
      corps.confirmation = "REEL";
    }
    const b = $("button[type=submit]", f); b.disabled = true;
    f.querySelectorAll(".err").forEach((e) => { e.hidden = true; e.textContent = ""; });
    try {
      await api("/api/admin/paiement", { method: "POST", body: JSON.stringify(corps) });
      toast("Réglages enregistrés.");
      await vuePaiement();
    } catch (e) {
      for (const [k, m] of Object.entries(e.erreurs || {})) { const err = $(`#f-${k} .err`) || $(`#f-${k} ~ .err`); if (err) { err.hidden = false; err.textContent = m; } }
      toast(e.message); b.disabled = false;
    }
  };
}

// ---------- Onglet Commandes ----------
const STATUTS = { payee: "Payée", en_attente: "En attente", creation: "Création", echouee: "Échouée", erreur: "Erreur", remboursee: "Remboursée" };
async function vueCommandes() {
  const { commandes } = await api("/api/admin/commandes");
  main.innerHTML = `<h1>Commandes</h1><p class="muted" style="margin-bottom:16px">Les 100 dernières. « Vérifier » interroge SasPay ; l'accès n'est accordé que si SasPay confirme le paiement.</p>
    <div class="defile"><table class="liste"><thead><tr><th>Date</th><th>Enseignant</th><th>Formule</th><th>Montant</th><th>Statut</th><th class="masquer-mobile">Détail SasPay</th><th></th></tr></thead><tbody>
    ${commandes.length ? commandes.map((c) => `<tr><td>${dateHeure(c.cree_le)}</td><td>${esc(c.nom || "")}<br><span class="muted small">${esc(c.email || "compte supprimé")}</span></td>
      <td>${esc(c.offre_nom)}${c.mode === "sandbox" ? ' <span class="st creation">test</span>' : ""}</td><td class="num">${prix(c.montant_xof)}</td>
      <td><span class="st ${esc(c.statut)}">${STATUTS[c.statut] || esc(c.statut)}</span>${c.moyen ? `<br><span class="muted small">${esc(c.moyen)}</span>` : ""}</td>
      <td class="masquer-mobile muted small">${esc(c.dernier_etat || "")}</td>
      <td>${["en_attente", "echouee"].includes(c.statut) ? `<button class="btn btn-ghost btn-sm" data-verifier="${esc(c.id)}">Vérifier</button>` : ""}</td></tr>`).join("")
      : `<tr><td colspan="7" class="muted">Aucune commande pour l'instant.</td></tr>`}</tbody></table></div>`;
  main.querySelectorAll("[data-verifier]").forEach((b) => (b.onclick = async () => {
    b.disabled = true;
    try { const r = await api(`/api/admin/commandes/${b.dataset.verifier}/verifier`, { method: "POST" }); toast(`Statut : ${STATUTS[r.statut] || r.statut}`); await vueCommandes(); }
    catch (e) { toast(e.message); b.disabled = false; }
  }));
}

// Sur téléphone, chaque ligne de tableau devient une carte : chaque cellule reçoit le nom de sa colonne
function etiqueter() {
  main.querySelectorAll("table.liste").forEach((t) => {
    const noms = [...t.querySelectorAll("thead th")].map((th) => th.textContent.trim());
    t.querySelectorAll("tbody tr").forEach((tr) => [...tr.children].forEach((td, i) => { if (!td.hasAttribute("data-label")) td.setAttribute("data-label", td.colSpan > 1 ? "" : noms[i] || ""); }));
  });
}
new MutationObserver(etiqueter).observe(main, { childList: true, subtree: true });

// ---------- Navigation ----------
async function afficher() {
  const tab = (location.hash.match(/^#\/(\w+)/) || [])[1] || "paiement";
  document.querySelectorAll(".side [data-tab]").forEach((a) => a.classList.toggle("on", a.dataset.tab === tab));
  main.innerHTML = '<div class="spinner" aria-label="Chargement"></div>';
  try { await (tab === "commandes" ? vueCommandes() : vuePaiement()); }
  catch (e) { main.innerHTML = `<div class="alert alert-error">${esc(e.message || "Erreur")}</div>`; }
}

(async function demarrer() {
  try { moi = await api("/api/admin/moi"); }
  catch (e) {
    main.innerHTML = e.status === 401
      ? `<h1>Administration</h1><p style="margin:10px 0 16px">Connectez-vous d'abord avec votre compte Google.</p><a class="btn btn-accent" href="/app/">Se connecter</a>`
      : `<h1>Accès réservé</h1><p style="margin-top:10px">Cet espace est réservé aux administrateurs de Fichéo.</p><a class="btn btn-ghost" href="/app/" style="margin-top:16px">Retour</a>`;
    return;
  }
  window.addEventListener("hashchange", afficher);
  afficher();
})();
