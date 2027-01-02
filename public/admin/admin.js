// Fichéo — administration. Toutes les décisions (rôle, validation, chiffrement) sont prises par le serveur.
"use strict";
const $ = (s, el = document) => el.querySelector(s);
const main = $("#main");
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const prix = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ") + " F";
const dateHeure = (t) => (t ? new Date(t).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" }) : "—");
let toastTimer;
function toast(msg) { const t = $("#toast"); t.textContent = msg; t.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => (t.hidden = true), 4000); }

// Une lecture (GET) coupée par le réseau (3G/4G instable) est retentée 2 fois ; jamais un envoi, pour ne rien faire en double.
async function api(path, opts = {}) {
  const lecture = !opts.method || opts.method === "GET";
  let res;
  for (let essai = 0; ; essai++) {
    try { res = await fetch(path, { credentials: "same-origin", headers: { "content-type": "application/json" }, ...opts }); break; }
    catch {
      if (!lecture || essai >= 2) { const e = new Error("Pas de connexion avec Fichéo. Vérifiez internet, puis touchez « Réessayer »."); e.reseau = true; throw e; }
      await new Promise((ok) => setTimeout(ok, 1200 * (essai + 1)));
    }
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok) { const e = new Error(body.error || "Erreur du serveur. Réessayez dans un instant."); e.status = res.status; e.erreurs = body.erreurs; throw e; }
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
      <p class="small muted" style="margin-bottom:8px">Pour chaque mode : 1) touchez « Générer un secret » ci-dessus puis « Enregistrer » ; 2) dans SasPay → Développeur → Webhooks, collez l'adresse ci-dessous et ce même secret dans « Secret de signature », cochez tous les événements, puis « Ajouter ». SasPay vérifie l'adresse à la création : le secret doit déjà être enregistré ici.</p>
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

// ---------- Outils communs ----------
// Raison lisible d'une commande non payée (d'après le dernier état SasPay enregistré)
function raisonCmd(e) {
  e = String(e || "");
  if (/abandon:72h/.test(e)) return "Pas payé dans les 72 h : l'enseignant n'est pas allé au bout";
  if (/CANCELLED/.test(e)) return "Annulé par l'enseignant sur la page de paiement";
  if (/FAILED/.test(e)) return "Paiement refusé (solde insuffisant, code faux ou délai dépassé)";
  if (/EXPIRED/.test(e)) return "Page de paiement expirée sans paiement";
  if (/PENDING/.test(e)) return "Paiement pas encore confirmé";
  return e;
}
// Message de relance d'un paiement non abouti (à envoyer par l'admin, sur WhatsApp)
// Paiement tenté resté en attente : en général une tentative refusée (solde, code Orange Money…), la page reste ouverte
const relanceTente = (c) => `Bonjour ${String(c.nom || "").split(" ")[0]}, c'est Fichéo. Votre paiement de ${Number(c.montant_xof).toLocaleString("fr-FR")} F (${c.offre_nom}) n'a pas encore été confirmé par votre opérateur : souvent, il a été refusé. Si l'argent n'a pas été retiré de votre compte, vous pouvez réessayer : ouvrez Fichéo, touchez « Abonnement », puis payez à nouveau.
• Vérifiez d'abord que votre solde Mobile Money suffit.
• Avec Orange Money : la page demande un code de paiement, pas votre code secret. Composez #144*82#, choisissez l'option 2, puis tapez le code reçu.
• Validez vite la demande qui arrive sur votre téléphone.
Si l'argent a été retiré, ne payez pas une deuxième fois : répondez-moi ici, je vérifie pour vous.`;
const relance = (c) => c.statut === "en_attente" && c.saspay_transaction_id ? relanceTente(c) : `Bonjour ${String(c.nom || "").split(" ")[0]}, c'est Fichéo. Votre paiement de ${Number(c.montant_xof).toLocaleString("fr-FR")} F (${c.offre_nom}) n'est pas allé au bout : aucun argent n'a été pris. Pour réessayer : ouvrez Fichéo, touchez « Abonnement », puis validez le paiement avec votre code Mobile Money sur votre téléphone. Si vous avez un souci, répondez-moi ici, je vous aide.`;
const STATUTS = { payee: "Payée", en_attente: "En attente", creation: "Création", echouee: "Échouée", erreur: "Erreur", remboursee: "Remboursée" };
const STATUTS_USER = { essai: "Essai", abonne: "Abonné", expire: "Expiré", nouveau: "Nouveau", suspendu: "Suspendu" };
const CLASSE_USER = { essai: "en_attente", abonne: "payee", expire: "creation", nouveau: "creation", suspendu: "echouee" };
const STATUTS_PARRAINAGE = { inscrit: "inscrit, pas encore abonné", recompense: "abonné, jours offerts", attente: "abonné, jours en attente (le parrain n’a pas encore payé)", plafond: "abonné, plafond atteint", annule: "annulé" };
const CLASSE_PARRAINAGE = { inscrit: "en_attente", recompense: "payee", attente: "creation", plafond: "creation", annule: "echouee" };
const jour = (t) => (t ? new Date(t).toLocaleDateString("fr-FR") : "—");
const nombre = (n) => String(n ?? 0).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
const pct = (a, b) => (b ? String(Math.round((a / b) * 1000) / 10).replace(".", ",") + " %" : "—");
const waUser = (w) => (w ? `https://wa.me/${String(w).replace(/^\+/, "")}` : null);
// ---------- Contacter un enseignant : modèles de messages (WhatsApp ou email), à relire avant l'envoi ----------
// Le numéro WhatsApp a été donné « pour vous aider en cas de besoin, jamais de publicité » : les modèles restent des messages d'aide.
function modelesContact(u, statut, appUrl, support, chaine) {
  const nom = (u.nom || "").trim(), bonjour = nom ? `Bonjour ${nom},` : "Bonjour,";
  const aide = `Une difficulté ? Écrivez-nous sur WhatsApp au ${support}.`;
  const m = [];
  if (statut === "nouveau") m.push({ id: "relance", titre: "Terminer l'inscription", objet: "Votre espace Fichéo vous attend",
    texte: `${bonjour}\n\nVous vous êtes connecté(e) à Fichéo, mais votre inscription n'est pas tout à fait terminée.\n\nIl ne reste qu'une étape, moins d'une minute :\n1. Ouvrez Fichéo : ${appUrl}\n2. Connectez-vous avec le même compte Google.\n3. Indiquez votre nom (celui qui sera écrit sur vos fiches) et votre numéro WhatsApp, puis cochez les conditions d'utilisation.\n\nVotre essai gratuit de 14 jours commence alors. Vous pourrez saisir les notes de vos élèves, calculer les moyennes et imprimer vos fiches : résultats des évaluations, test ASER, plan de session et fiche de réflexion.\n\nVotre numéro WhatsApp sert uniquement à vous aider en cas de besoin. Jamais de publicité.\n\n${aide}\n\nL'équipe Fichéo` });
  if (statut === "essai") {
    // Bienvenue d'un nouvel inscrit, avec le lien de la chaîne WhatsApp (Réglages) ; premiers pas selon le profil
    const pas = u.profil === "directeur" ? `1️⃣ Ouvrez « Mon école » et créez votre école.\n2️⃣ Envoyez le lien de l'école à vos enseignants sur WhatsApp, puis acceptez leurs demandes.\n3️⃣ Suivez vos classes dans le tableau de bord et imprimez les fiches de l'école.`
      : u.profil === "conseiller" ? `1️⃣ Ouvrez « Mon secteur » et créez votre secteur.\n2️⃣ Envoyez le code du secteur à vos directeurs sur WhatsApp, puis acceptez leurs écoles.\n3️⃣ Remplissez vos bulletins de visite sur le téléphone et imprimez-les (Mon secteur → Impression).`
      : u.profil === "inspection" ? `1️⃣ Ouvrez « Mon inspection » et créez votre inspection.\n2️⃣ Envoyez le code de l'inspection à votre équipe et à vos conseillers pédagogiques.\n3️⃣ Suivez les chiffres de la circonscription, secteur par secteur.`
      : `1️⃣ Créez votre classe et renseignez TOUS vos élèves (vous pouvez coller ou dicter la liste).\n2️⃣ Imprimez votre liste de classe : « Imprimer la liste de classe ».\n3️⃣ Ensuite : notes et moyennes, plan de session, présences… puis « Imprimer ».`;
    m.push({ id: "bienvenue", titre: chaine ? "Bienvenue + chaîne WhatsApp" : "Bienvenue (lien de la chaîne à ajouter dans Réglages)", objet: "Bienvenue sur Fichéo",
      texte: `${bonjour.replace(/,$/, "")} 👋\nBienvenue sur Fichéo ! Votre essai gratuit de 14 jours a commencé.\n\n`
        + (chaine ? `📢 Rejoignez la chaîne WhatsApp Fichéo pour recevoir les vidéos tutos, les astuces et les nouveautés :\n${chaine}\nSur une chaîne, personne ne voit votre numéro.\n\n` : "")
        + `Pour bien démarrer :\n${pas}\n\nUne question ? Répondez simplement à ce message, nous vous aidons pas à pas. 🙂\n\nL'équipe Fichéo` });
    m.push({ id: "demarrer", titre: "Aide au démarrage", objet: "Bien démarrer avec Fichéo",
      texte: `${bonjour.replace(/,$/, "")} 👋\nIci l'équipe Fichéo. Merci de vous être inscrit(e) !\n\nPour bien démarrer, la première chose à faire : renseigner tous les élèves de votre classe.\n\n1️⃣ Ouvrez Fichéo : ${appUrl}\nInscription pas terminée ? Choisissez « Enseignant tenant de classe », indiquez votre nom et votre numéro WhatsApp : votre essai gratuit de 14 jours commence.\n2️⃣ Touchez « Nouvelle classe », puis ajoutez TOUS vos élèves : nom et prénoms, sexe (vous pouvez coller ou dicter la liste).\n3️⃣ Touchez « Imprimer la liste de classe » : votre liste est prête à imprimer ou à enregistrer en PDF.\n\nVos élèves sont saisis une seule fois : ils servent ensuite pour les notes et moyennes, les présences et toutes vos fiches.\n\nAvez-vous pu renseigner votre classe ? Si quelque chose bloque, répondez simplement à ce message, nous vous aidons pas à pas. 🙂` });
    m.push({ id: "finessai", titre: "Fin de l'essai", objet: "Votre essai Fichéo se termine bientôt",
      texte: `${bonjour}\nVotre essai gratuit Fichéo se termine bientôt. Toutes vos fiches restent enregistrées dans votre espace, rien n'est perdu.\n\nAvez-vous rencontré une difficulté pendant l'essai ? Votre avis nous aide à améliorer Fichéo pour tous les enseignants. 🙏` });
  }
  m.push({ id: "libre", titre: "Message libre", objet: "Fichéo", texte: `${bonjour}\n\n\n\nL'équipe Fichéo` });
  return m;
}
const emailValide = (e) => /^[^\s@?&#<>"']+@[^\s@?&#<>"']+\.[^\s@?&#<>"']+$/.test(e || "");
// Statistiques par pays (30/12/2026) : les 9 pays de l'inscription, même ceux sans inscrit ; comptes démo exclus par le serveur
const PAYS_NOMS = { CI: "🇨🇮 Côte d'Ivoire", BF: "🇧🇫 Burkina Faso", BJ: "🇧🇯 Bénin", GA: "🇬🇦 Gabon", ML: "🇲🇱 Mali", SN: "🇸🇳 Sénégal", CM: "🇨🇲 Cameroun", TG: "🇹🇬 Togo", NE: "🇳🇪 Niger" };
function carteParPays(liste) {
  const par = Object.fromEntries(liste.map((x) => [x.pays, x]));
  const cles = Object.keys(PAYS_NOMS).sort((a, b) => (par[b]?.inscrits || 0) - (par[a]?.inscrits || 0));
  const cols = ["inscrits", "abonnes", "essais", "nouveaux7", "actifs24"];
  return `<div class="card"><h2>Par pays</h2><div class="defile"><table class="liste"><thead><tr><th>Pays</th><th class="num">Inscrits</th><th class="num">Abonnés</th><th class="num">En essai</th><th class="num">Nouveaux 7 j</th><th class="num">Venus en 24 h</th></tr></thead><tbody>
    ${cles.map((k) => `<tr><td>${PAYS_NOMS[k]}</td>${cols.map((c) => `<td class="num">${(par[k]?.[c] || 0).toLocaleString("fr-FR")}</td>`).join("")}</tr>`).join("")}
    <tr><td><b>Total</b></td>${cols.map((c) => `<td class="num"><b>${liste.reduce((a, x) => a + (x[c] || 0), 0).toLocaleString("fr-FR")}</b></td>`).join("")}</tr></tbody></table></div></div>`;
}

// Petit formulaire dans une fenêtre : renvoie les valeurs, ou null si annulé
function demander({ titre, texte = "", champs, bouton = "Valider", danger = false }) {
  return new Promise((resolve) => {
    const d = document.createElement("dialog");
    d.className = "dlg";
    d.innerHTML = `<form method="dialog" novalidate><h2>${titre}</h2>${texte ? `<p class="small" style="margin:6px 0 12px">${texte}</p>` : ""}
      ${champs.map((c) => `<label class="field" data-champ="${c.nom}"><span>${c.label}</span>
        ${c.options ? `<select class="input" name="${c.nom}">${c.options.map(([v, t]) => `<option value="${esc(v)}" ${v === c.valeur ? "selected" : ""}>${esc(t)}</option>`).join("")}</select>` : `<input class="input" name="${c.nom}" type="${c.type || "text"}" ${c.min != null ? `min="${c.min}"` : ""} ${c.max != null ? `max="${c.max}"` : ""}
          ${c.inputmode ? `inputmode="${c.inputmode}"` : ""} value="${esc(c.valeur ?? "")}" placeholder="${esc(c.placeholder || "")}" autocomplete="off">`}
        <small class="err" hidden></small></label>`).join("")}
      <div class="dlg-actions"><button type="button" class="btn btn-text" value="annuler">Annuler</button>
        <button type="submit" class="btn ${danger ? "btn-danger" : "btn-accent"}">${bouton}</button></div></form>`;
    document.body.append(d);
    const fin = (v) => { d.close(); d.remove(); resolve(v); };
    d.querySelector("[value=annuler]").onclick = () => fin(null);
    d.addEventListener("cancel", () => fin(null));
    d.querySelector("form").onsubmit = (ev) => {
      ev.preventDefault();
      const v = {}; for (const c of champs) v[c.nom] = d.querySelector(`[name=${c.nom}]`).value.trim();
      d.erreurs = (errs) => { for (const [k, m] of Object.entries(errs || {})) { const e = d.querySelector(`[data-champ=${k}] .err`); if (e) { e.hidden = false; e.textContent = m; } } };
      fin(v);
    };
    d.showModal();
    const premier = d.querySelector("input"); if (premier) premier.focus();
  });
}

// ---------- Vue d'ensemble ----------
async function vueVue() {
  const v = await api("/api/admin/vue");
  const tuile = (titre, valeur, sous) => `<div class="tuile"><span class="t">${titre}</span><b class="num">${valeur}</b>${sous ? `<span class="s">${sous}</span>` : ""}</div>`;
  const max = Math.max(1, ...v.serie.map((j) => j.brut));
  const alertes = [];
  const tentes = v.alertes.enAttenteTentes || 0, ouverts = (v.alertes.enAttente || 0) - tentes;
  if (tentes) alertes.push(`<a href="#/commandes?statut=en_attente&mode=live">${tentes} paiement(s) tenté(s), pas encore confirmé(s) par l'opérateur</a> : touchez « Vérifier »`);
  if (ouverts > 0) alertes.push(`<a href="#/commandes?statut=en_attente&mode=live">${ouverts} enseignant(s) ont ouvert la page de paiement sans payer</a> : aucun argent pris, à relancer sur WhatsApp`);
  if (v.alertes.webhooksRefuses) alertes.push(`<a href="#/journaux">${v.alertes.webhooksRefuses} webhook(s) refusé(s) (signature) en 24 h</a>`);
  if (v.alertes.erreurs) alertes.push(`<a href="#/journaux">${v.alertes.erreurs} erreur(s) du serveur en 24 h</a>`);
  main.innerHTML = `<h1>Vue d'ensemble</h1><p class="muted" style="margin-bottom:16px">Paiements réels uniquement (les tests ne comptent pas). Heure d'Abidjan.</p>
    ${alertes.length ? `<div class="alert alert-warning" style="margin-bottom:16px"><b>À regarder</b><ul class="lst">${alertes.map((a) => `<li>${a}</li>`).join("")}</ul></div>` : ""}
    <div class="tuiles">
      ${tuile("Aujourd'hui", prix(v.ca.jour.brut), `${v.ca.jour.ventes} vente(s) · reçu ${prix(v.ca.jour.net)}`)}
      ${tuile("7 jours", prix(v.ca.semaine.brut), `${v.ca.semaine.ventes} vente(s) · reçu ${prix(v.ca.semaine.net)}`)}
      ${tuile("30 jours", prix(v.ca.mois.brut), `${v.ca.mois.ventes} vente(s) · reçu ${prix(v.ca.mois.net)}`)}
      ${tuile("Depuis le début", prix(v.ca.total.brut), `${v.ca.total.ventes} vente(s) · reçu ${prix(v.ca.total.net)}`)}
      ${tuile("Inscrits", nombre(v.inscrits.total), `+${v.inscrits.jour} aujourd'hui · +${v.inscrits.semaine} en 7 j · +${v.inscrits.mois} en 30 j`)}
      ${tuile("Abonnés actifs", nombre(v.actifs.abonnes), `${nombre(v.actifs.essais)} en essai gratuit${detailAbonnes(v.actifs.origines)}`)}
      ${tuile("Conversion", pct(v.conversion.payeurs, v.conversion.inscrits), `${v.conversion.payeurs} payeur(s) sur ${v.conversion.inscrits} inscrit(s) · 30 j : ${pct(v.conversion.payeurs30, v.conversion.inscrits30)}`)}
    </div>
    ${v.usage ? (() => { const u = v.usage, base = u.inscrits || 1;
      const etape = (nom, n, aide) => `<div class="usage-l"><div class="kv"><span>${nom}<br><span class="small muted">${aide}</span></span><b style="white-space:nowrap;flex:none">${nombre(n)} <span class="small muted">${pct(n, u.inscrits)}</span></b></div>
        <div class="usage-barre"><span style="width:${Math.round((n / base) * 100)}%"></span></div></div>`;
      return `<div class="card" id="usage"><h2>Utilisation</h2>
      <p class="small muted" style="margin-bottom:10px">Parmi les ${nombre(u.inscrits)} inscrits : qui a vraiment commencé ? Un inscrit qui n'a pas créé de classe ne paiera pas.</p>
      ${etape("Inscrits", u.inscrits, "inscription terminée")}
      ${etape("Ont créé une classe", u.classe, "au moins une classe")}
      ${etape("Ont ajouté des élèves", u.eleves, "au moins un élève dans une classe")}
      ${etape("Ont imprimé", u.imprime, "au moins une fiche imprimée ou en PDF")}
      ${etape("Ont payé", u.payeurs, "au moins un paiement réel")}
      <div class="kv" style="margin-top:10px"><span class="muted">Revenus dans Fichéo ces 7 derniers jours <span class="small">(connectés)</span></span><b>${nombre(u.revenus7)}</b></div>
      <div class="kv"><span class="muted">Essais qui finissent dans les 7 jours</span><b>${nombre(u.finEssai7)}</b></div></div>`; })() : ""}
    <div class="card"><h2>Ventes des 30 derniers jours</h2>
      <p class="small muted" style="margin-bottom:10px">Touchez une barre pour voir le détail du jour.</p>
      <div class="barres" role="img" aria-label="Montant des ventes par jour sur 30 jours">
        ${v.serie.map((j) => `<button type="button" class="barre" style="--h:${j.brut ? Math.max(3, (j.brut / max) * 100) : 0}%"
          data-info="${esc(jour(j.jour))} : ${esc(prix(j.brut))} · ${j.ventes} vente(s) · ${j.inscrits} inscrit(s)" aria-label="${esc(jour(j.jour))} : ${esc(prix(j.brut))}"></button>`).join("")}
      </div>
      <div class="axe"><span>${jour(v.serie[0].jour)}</span><span>max ${prix(max)}</span><span>${jour(v.serie[29].jour)}</span></div>
      <p class="small" id="infoBarre" aria-live="polite" style="margin-top:8px;min-height:1.4em"></p>
    </div>
    <div class="grille" style="margin-top:16px">
      <div class="card"><h2>Revenus par formule</h2>${v.parOffre.length ? `<ul class="lst">${v.parOffre.map((o) => `<li><b>${esc(o.offre_nom)}</b> : ${prix(o.brut)} (${o.ventes} vente(s))</li>`).join("")}</ul>` : `<p class="muted small">Aucune vente pour l'instant.</p>`}</div>
      <div class="card"><h2>Derniers paiements</h2>${v.derniers.length ? `<ul class="lst">${v.derniers.map((c) => `<li>${dateHeure(c.payee_le)} · <b>${esc(c.nom || "compte supprimé")}</b> · ${esc(c.offre_nom)} · ${prix(c.montant_xof)}${c.moyen ? " · " + esc(c.moyen) : ""}</li>`).join("")}</ul>` : `<p class="muted small">Aucun paiement pour l'instant.</p>`}</div>
    </div>`;
  main.querySelectorAll(".barre").forEach((b) => (b.onclick = b.onmouseenter = () => {
    main.querySelectorAll(".barre.on").forEach((x) => x.classList.remove("on")); b.classList.add("on"); $("#infoBarre").textContent = b.dataset.info;
  }));
}

// ---------- Statistiques (mises à jour toutes les 30 s tant que l'écran est ouvert) ----------
let minuteurStats = null;
// Relances (27/12/2026) : maîtres, directeurs, conseillers, inspecteurs. Un bouton WhatsApp par personne, avec un message adapté
// à l'étape où elle s'est arrêtée ; « Envoyé » est gardé sur ce téléphone. Les listes viennent de /api/admin/statistiques (admin seulement).
const CLE_RELANCES_DIR = "ficheo:admin:relances-directeurs";
const bonjour = (x) => `Bonjour ${x.nom || ""}, c'est Fichéo 👋`;
const PROMO_NOEL = Date.UTC(2027, 0, 7);
const RELANCES_GROUPES = [
  { cle: "maitres", titre: "Maîtres", listes: {
    sans_classe: { titre: "Inscrit sans classe", aide: "Inscription terminée, aucune classe créée.",
      msg: (x) => `${bonjour(x)} Merci pour votre inscription ! Pour commencer, ouvrez Fichéo et touchez « Nouvelle classe » : choisissez votre niveau, c'est tout. Ensuite, ajoutez vos élèves : tapez les noms, ou collez la liste copiée depuis WhatsApp. Une question ? Répondez à ce message.` },
    sans_eleves: { titre: "Classe sans élèves", aide: "Classe créée, aucun élève ajouté.",
      msg: (x) => `${bonjour(x)} Votre classe est prête sur Fichéo, il ne manque que vos élèves. Ouvrez votre classe : touchez « Ajouter un élève » pour taper les noms, ou « Photo ou liste à coller » pour coller d'un coup la liste copiée depuis WhatsApp. Ensuite, les moyennes, les rangs et les fiches se font tout seuls.` },
    sans_fiche: { titre: "Élèves sans fiche imprimée", aide: "Élèves ajoutés, aucune fiche imprimée.",
      msg: (x) => x.pays && x.pays !== "CI"
        ? `${bonjour(x)} Vos élèves sont bien enregistrés, bravo ! Ouvrez votre classe, touchez « Notes et moyennes » et saisissez les notes d'une composition : Fichéo calcule les moyennes et les rangs, et prépare la fiche de résultats à imprimer.`
        : `${bonjour(x)} Vos élèves sont bien enregistrés, bravo ! 🎁 Nouveau : les fiches de leçon toutes prêtes, séance par séance, avec votre en-tête. Ouvrez votre classe, touchez « Fiches de leçon APC » (ou « Fiches pratiques PNAPAS »), puis « Fiches toutes prêtes ». Pendant votre essai, une fiche toute prête par matière est gratuite : choisissez-la et imprimez-la en deux minutes.` },
    fin_7j: { titre: "Essai qui finit dans 7 jours", aide: "Essai en cours, rien payé.",
      msg: (x) => `${bonjour(x)} Votre essai gratuit se termine le ${new Date(x.fin).toLocaleDateString("fr-FR", { day: "numeric", month: "long" })}. Vos classes, vos élèves et vos notes restent enregistrés.${!x.pays || x.pays === "CI" ? " 🎁 Avant la fin de l'essai, prenez vos fiches toutes prêtes gratuites : une par matière. Ouvrez votre classe, touchez « Fiches de leçon APC » (ou « Fiches pratiques PNAPAS »), puis « Fiches toutes prêtes ». Avec l'abonnement, vous avez les fiches de décembre, janvier et février, séance par séance, avec votre en-tête." : ""}${(!x.pays || x.pays === "CI") && Date.now() < PROMO_NOEL ? " 🎁 Cadeau de Noël : jusqu'au 6 janvier, l'année scolaire est à prix réduit." : ""} Pour continuer à imprimer vos fiches, touchez « Voir les formules » dans Fichéo. Une question ? Répondez à ce message.` },
  } },
  { cle: "directeurs", titre: "Directeurs", listes: {
    attente: { titre: "Demandes à accepter", aide: "Des enseignants attendent l'accord du directeur.",
      msg: (x) => `${bonjour(x)} ${x.n} enseignant(s) de ${x.lieu} ont demandé à rejoindre votre école sur Fichéo. Ouvrez Fichéo, touchez « Mon école », puis « Accepter » devant chaque nom. Dès que 2 enseignants sont acceptés, le tableau de bord de votre école s'ouvre.` },
    vides: { titre: "École sans enseignant", aide: "École créée, aucun enseignant ni demande.",
      msg: (x) => `${bonjour(x)} Votre école ${x.lieu} est bien créée. Pour y ajouter vos enseignants : ouvrez « Mon école », touchez « Envoyer le lien sur WhatsApp », puis envoyez-le dans le groupe de vos enseignants. Dès que 2 enseignants vous ont rejoint, le tableau de bord de l'école s'ouvre.` },
    sansEcole: { titre: "École pas encore créée", aide: "Directeur inscrit, école pas encore créée.",
      msg: (x) => `${bonjour(x)} Votre compte directeur est prêt. Il reste à créer votre école : ouvrez Fichéo, touchez « Créer mon école », puis partagez son lien avec vos enseignants sur WhatsApp. Une question ? Répondez à ce message.` },
  } },
  { cle: "conseillers", titre: "Conseillers pédagogiques", listes: {
    attente: { titre: "Demandes à accepter", aide: "Des écoles attendent l'accord du conseiller.",
      msg: (x) => `${bonjour(x)} ${x.n} école(s) ont demandé à rejoindre votre secteur ${x.lieu} sur Fichéo. Ouvrez Fichéo, touchez « Mon secteur », puis « Accepter » devant chaque école. Les chiffres de vos écoles s'ouvrent quand 2 écoles vérifiées ont rejoint votre secteur.` },
    vides: { titre: "Secteur sans école", aide: "Secteur créé, aucune école ni demande.",
      msg: (x) => `${bonjour(x)} Votre secteur ${x.lieu} est bien créé sur Fichéo. Pour y rattacher vos écoles : ouvrez « Mon secteur », touchez « Envoyer le lien sur WhatsApp », puis envoyez-le à vos directeurs. Les chiffres s'ouvrent quand 2 écoles vérifiées vous ont rejoint.` },
    sans: { titre: "Secteur pas encore créé", aide: "Conseiller inscrit, secteur pas encore créé.",
      msg: (x) => `${bonjour(x)} Votre compte de conseiller pédagogique est prêt. Il reste à créer votre secteur : ouvrez Fichéo, touchez « Mon secteur », puis « Créer mon secteur », et partagez son lien avec vos directeurs sur WhatsApp. Une question ? Répondez à ce message.` },
  } },
  { cle: "inspecteurs", titre: "Inspecteurs (IEPP)", listes: {
    attente: { titre: "Demandes à accepter", aide: "Des secteurs ou des membres de l'équipe attendent l'accord de l'inspecteur.",
      msg: (x) => `${bonjour(x)} ${x.n} demande(s) attendent votre accord dans l'inspection ${x.lieu} sur Fichéo (secteurs de vos conseillers ou membres de votre équipe). Ouvrez Fichéo, touchez « Mon inspection », puis « Accepter » devant chaque demande.` },
    vides: { titre: "Inspection sans secteur", aide: "Inspection créée, aucun secteur ni demande.",
      msg: (x) => `${bonjour(x)} Votre inspection ${x.lieu} est bien créée sur Fichéo. Pour que vos conseillers pédagogiques la rejoignent : ouvrez « Mon inspection », touchez « Envoyer le code sur WhatsApp », puis envoyez-le à vos conseillers et à votre équipe.` },
    sans: { titre: "Inspection pas encore créée ni rejointe", aide: "Compte Inspection inscrit, sans inspection.",
      msg: (x) => `${bonjour(x)} Votre compte Inspection est prêt. Ouvrez Fichéo et touchez « Mon inspection » : si vous êtes l'inspecteur, touchez « Créer l'inspection » ; si vous faites partie de l'équipe, tapez le code de votre inspection. Une question ? Répondez à ce message.` },
  } },
];
// Compteur du jour (27/12/2026) : WhatsApp a limité le numéro du propriétaire pendant 24 h après trop de nouvelles discussions
// ouvertes en peu de temps. Au-delà de 10 envois dans la journée, « Pause conseillée » et une confirmation avant chaque envoi.
const LIMITE_RELANCES_JOUR = 10;
const envoisDuJour = () => { const v = JSON.parse(localStorage.getItem(CLE_RELANCES_DIR) || "{}"), d = new Date(); d.setHours(0, 0, 0, 0);
  return Object.values(v).filter((t) => t >= d.getTime()).length; };
const bandeauEnvois = (n) => n >= LIMITE_RELANCES_JOUR
  ? `<div class="alert alert-warning" id="envoisJour" style="margin:0 0 10px"><b>Pause conseillée : reprenez demain.</b> ${nombre(n)} relances envoyées aujourd'hui. Au-delà, WhatsApp peut limiter votre numéro pendant 24 heures.</div>`
  : `<p class="small" id="envoisJour" style="margin-bottom:8px">Envois aujourd'hui : <b class="num">${nombre(n)} / ${LIMITE_RELANCES_JOUR}</b> · pas plus de ${LIMITE_RELANCES_JOUR} par jour, étalés dans la journée, pour protéger votre numéro.</p>`;
// Origine des abonnements en cours (tuile « Abonnés actifs ») : payé par l'enseignant, formule école du directeur, jours ajoutés dans l'admin, parrainage
const detailAbonnes = (o) => {
  if (!o) return "";
  const parts = [[o.paiement, "payé eux-mêmes"], [o.ecole, "par l’école"], [o.manuel, "offerts par vous"], [o.parrainage, "parrainage"], [o.autre, "autre"]]
    .filter(([n]) => n > 0).map(([n, t]) => `${n} ${t}`);
  return parts.length ? `<span id="detailAbonnes" style="display:block;margin-top:4px">dont ${parts.join(" · ")}</span>` : "";
};
function carteRelances(r) {
  const faits = JSON.parse(localStorage.getItem(CLE_RELANCES_DIR) || "{}");
  return `<div class="card" id="relances" style="margin-bottom:16px"><h2>📣 Relancer</h2>
    <p class="small muted" style="margin-bottom:8px">Choisissez un groupe, puis une liste. Touchez « WhatsApp » : le message est déjà écrit, vous n'avez qu'à l'envoyer.</p>
    ${bandeauEnvois(envoisDuJour())}
    ${RELANCES_GROUPES.map((G) => { const listes = r[G.cle] || {}, total = Object.keys(G.listes).reduce((a, k) => a + (listes[k] || []).length, 0);
      return `<details data-rd="${G.cle}" style="border-top:1px solid #e3e6ef;padding:8px 0"><summary><b>${G.titre}</b> · <span class="num">${nombre(total)}</span> à relancer</summary>
      ${Object.entries(G.listes).map(([k, R]) => { const l = listes[k] || [], id = `${G.cle}.${k}`;
        return `<details class="card" data-rd="${id}" style="margin:8px 0 0;padding:10px 12px"><summary><b>${R.titre}</b> · <span class="num">${nombre(l.length)}</span> <span class="small muted">${R.aide}</span></summary>
        ${l.length ? `<ul class="lst" style="margin-top:8px">${l.map((x) => { const cle = G.cle === "directeurs" ? `${k}:${x.id}` : `${id}:${x.id}`, fait = faits[cle];
          return `<li style="display:flex;gap:8px;align-items:center;justify-content:space-between"><span>${esc(x.nom || "—")}${x.lieu || x.n ? `<br><span class="small muted">${esc(x.lieu || "")}${k === "attente" ? ` · ${nombre(x.n)} demande(s)` : ""}</span>` : ""}</span>
            ${x.whatsapp ? `<a class="btn btn-accent btn-sm" style="flex:none" data-rdcle="${esc(cle)}" target="_blank" rel="noopener" href="${esc(waUser(x.whatsapp))}?text=${encodeURIComponent(R.msg(x))}">${fait ? "✓ Envoyé" : "WhatsApp"}</a>` : '<span class="small muted">pas de numéro</span>'}</li>`; }).join("")}</ul>`
          : '<p class="small muted" style="margin-top:8px">Personne dans cette liste.</p>'}</details>`; }).join("")}</details>`; }).join("")}</div>`;
}
async function vueStatistiques(maj) {
  clearTimeout(minuteurStats);
  const s = await api("/api/admin/statistiques");
  if (!/^#\/statistiques/.test(location.hash)) return;
  const NOMS = { enseignant: "Enseignants", directeur: "Directeurs", conseiller: "Conseillers pédagogiques", inspection: "Inspecteurs (IEPP)" };
  const p = Object.fromEntries(s.profils.map((x) => [x.profil, x]));
  const total = s.profils.reduce((a, x) => a + x.inscrits, 0);
  const tuile = (titre, valeur, sous) => `<div class="tuile"><span class="t">${titre}</span><b class="num">${valeur}</b>${sous ? `<span class="s">${sous}</span>` : ""}</div>`;
  const type = (liste, t) => liste.filter((x) => x.type === t).reduce((a, x) => a + x.n, 0);
  const lignes = (rows) => `<div class="defile"><table class="liste">${rows}</table></div>`;
  const d = s.directeurs, maxT = Math.max(1, ...d.tranches.map((t) => t[1]));
  const ens = s.types.filter((x) => x.profil === "enseignant"), dir = s.types.filter((x) => x.profil === "directeur");
  const ouverts = [...main.querySelectorAll("details[data-rd][open]")].map((x) => x.dataset.rd);
  main.innerHTML = `<h1>Statistiques</h1>
    <p class="muted" style="margin-bottom:16px">Comptes inscrits (inscription terminée). Mis à jour automatiquement toutes les 30 secondes · dernière mise à jour <b id="statsLe">${new Date(s.le).toLocaleTimeString("fr-FR")}</b>.</p>
    ${s.relances ? carteRelances(s.relances) : ""}
    <div class="tuiles">
      ${tuile("Tous les utilisateurs", nombre(total))}
      ${Object.keys(NOMS).map((k) => tuile(NOMS[k], nombre(p[k]?.inscrits || 0), `${nombre(p[k]?.abonnes || 0)} abonné(s) · ${nombre(p[k]?.essais || 0)} en essai · +${p[k]?.nouveaux7 || 0} en 7 j`)).join("")}
    </div>
    <div class="card"><h2>Par catégorie</h2>${lignes(`<thead><tr><th>Catégorie</th><th class="num">Inscrits</th><th class="num">Abonnés</th><th class="num">En essai</th><th class="num">Nouveaux 7 j</th><th class="num">Venus en 24 h</th></tr></thead><tbody>
      ${Object.keys(NOMS).map((k) => { const x = p[k] || {}; return `<tr><td>${NOMS[k]}</td><td class="num">${nombre(x.inscrits || 0)}</td><td class="num">${nombre(x.abonnes || 0)}</td><td class="num">${nombre(x.essais || 0)}</td><td class="num">${nombre(x.nouveaux7 || 0)}</td><td class="num">${nombre(x.actifs24 || 0)}</td></tr>`; }).join("")}
      <tr><td><b>Total</b></td>${["inscrits", "abonnes", "essais", "nouveaux7", "actifs24"].map((c) => `<td class="num"><b>${nombre(s.profils.reduce((a, x) => a + (x[c] || 0), 0))}</b></td>`).join("")}</tr></tbody>`)}</div>
    ${s.pays ? carteParPays(s.pays) : ""}
    <div class="card"><h2>Écoles publiques et privées</h2>${lignes(`<thead><tr><th></th><th class="num">Publiques</th><th class="num">Privées</th><th class="num">Non précisé</th></tr></thead><tbody>
      <tr><td>Écoles créées par un directeur</td><td class="num">${nombre(type(s.ecolesType, "public"))}</td><td class="num">${nombre(type(s.ecolesType, "prive"))}</td><td class="num">${nombre(type(s.ecolesType, ""))}</td></tr>
      <tr><td>Enseignants</td><td class="num">${nombre(type(ens, "public"))}</td><td class="num">${nombre(type(ens, "prive"))}</td><td class="num">${nombre(type(ens, ""))}</td></tr>
      <tr><td>Directeurs</td><td class="num">${nombre(type(dir, "public"))}</td><td class="num">${nombre(type(dir, "prive"))}</td><td class="num">${nombre(type(dir, ""))}</td></tr></tbody>`)}
      <p class="small muted" style="margin-top:8px">Le type est celui que l'enseignant ou le directeur a choisi dans son profil.</p></div>
    <div class="card"><h2>Directeurs</h2>
      <div class="tuiles">
        ${tuile("Directeurs inscrits", nombre(d.inscrits), `${nombre(d.ecoles)} ont créé leur école · ${nombre(d.sansEcole)} pas encore`)}
        ${tuile("Enseignants par directeur", String(d.moyenne).replace(".", ","), `en moyenne · médiane ${String(d.mediane).replace(".", ",")} · maximum ${nombre(d.max)}`)}
        ${tuile("Enseignants rattachés", nombre(d.enseignants), `${nombre(d.attente)} demande(s) en attente du directeur`)}
        ${tuile("Écoles rattachées à un secteur", nombre(d.avecSecteur), `sur ${nombre(d.ecoles)} école(s)`)}
      </div>
      <h3 style="margin:14px 0 8px">Nombre d'enseignants par école</h3>
      ${d.tranches.map(([nom, n]) => `<div class="usage-l"><div class="kv"><span>${nom}</span><b>${nombre(n)} école(s)</b></div><div class="usage-barre"><span style="width:${Math.round((n / maxT) * 100)}%"></span></div></div>`).join("")}
      <h3 style="margin:14px 0 8px">Les 10 écoles qui ont le plus d'enseignants</h3>
      ${d.top.length ? lignes(`<thead><tr><th>École</th><th>Directeur</th><th>DRENA / IEPP</th><th>Type</th><th class="num">Enseignants</th><th class="num">En attente</th></tr></thead><tbody>
        ${d.top.map((e) => `<tr><td>${esc(e.nom)}</td><td>${esc(e.directeur || "—")}</td><td>${esc([e.drena, e.iepp].filter(Boolean).join(" / ") || "—")}</td><td>${e.type === "prive" ? "Privée" : e.type === "public" ? "Publique" : "—"}</td><td class="num">${nombre(e.enseignants)}</td><td class="num">${nombre(e.attente)}</td></tr>`).join("")}</tbody>`)
        : '<p class="muted">Aucune école pour le moment.</p>'}
    </div>
    <div class="grille" style="margin-top:16px">
      <div class="card"><h2>Conseillers et inspections</h2><ul class="lst">
        <li><b>${nombre(s.conseillers.secteurs)}</b> secteur(s) créé(s) par un conseiller · <b>${nombre(s.conseillers.ecoles)}</b> école(s) rattachée(s)${s.conseillers.secteurs ? ` (${String(Math.round((s.conseillers.ecoles / s.conseillers.secteurs) * 10) / 10).replace(".", ",")} par conseiller)` : ""}</li>
        <li><b>${nombre(s.inspection.iepps)}</b> inspection(s) créée(s) · <b>${nombre(s.inspection.secteurs)}</b> secteur(s) rattaché(s) · <b>${nombre(s.inspection.membres)}</b> membre(s) de l'équipe</li></ul></div>

    </div>
      <div class="card" style="margin-top:16px"><h2>Abonnés par DRENA</h2>${s.drenas.length ? lignes(`<thead><tr><th>DRENA</th><th class="num">Abonnés</th><th class="num">Inscrits</th><th class="num">Part abonnée</th></tr></thead><tbody>
        ${s.drenas.map((x) => `<tr><td>${esc(x.drena)}</td><td class="num"><b>${nombre(x.abonnes)}</b></td><td class="num">${nombre(x.n)}</td><td class="num">${pct(x.abonnes, x.n)}</td></tr>`).join("")}
        <tr><td><b>Total</b></td><td class="num"><b>${nombre(s.drenas.reduce((a, x) => a + x.abonnes, 0))}</b></td><td class="num"><b>${nombre(s.drenas.reduce((a, x) => a + x.n, 0))}</b></td><td></td></tr></tbody>`)
        + '<p class="small muted" style="margin-top:8px">Abonnés actifs aujourd\'hui (année scolaire ou accès à vie). La DRENA est celle écrite par l\'utilisateur dans son profil.</p>' : '<p class="muted">—</p>'}</div>
          <div class="card" style="margin-top:16px"><h2>Abonnés par IEPP</h2>${s.ieppsAbonnes.length ? lignes(`<thead><tr><th>IEPP</th><th>DRENA</th><th class="num">Abonnés</th><th class="num">Inscrits</th><th class="num">Part abonnée</th></tr></thead><tbody>
        ${s.ieppsAbonnes.map((x) => `<tr><td>${esc(x.iepp)}</td><td>${esc(x.drena || "—")}</td><td class="num"><b>${nombre(x.abonnes)}</b></td><td class="num">${nombre(x.n)}</td><td class="num">${pct(x.abonnes, x.n)}</td></tr>`).join("")}
        <tr><td><b>Total</b></td><td></td><td class="num"><b>${nombre(s.ieppsAbonnes.reduce((a, x) => a + x.abonnes, 0))}</b></td><td class="num"><b>${nombre(s.ieppsAbonnes.reduce((a, x) => a + x.n, 0))}</b></td><td></td></tr></tbody>`)
        + '<p class="small muted" style="margin-top:8px">Abonnés actifs aujourd\'hui (année scolaire ou accès à vie). L\'IEPP et la DRENA sont celles écrites par l\'utilisateur dans son profil.</p>' : '<p class="muted">—</p>'}</div>
    <div class="card" style="margin-top:16px"><h2>Abonnés par secteur pédagogique</h2>${s.secteursAbonnes.length ? lignes(`<thead><tr><th>Secteur</th><th>IEPP</th><th class="num">Abonnés</th><th class="num">Inscrits</th><th class="num">Part abonnée</th></tr></thead><tbody>
        ${s.secteursAbonnes.map((x) => `<tr><td>${esc(x.secteur)}</td><td>${esc(x.iepp || "—")}</td><td class="num"><b>${nombre(x.abonnes)}</b></td><td class="num">${nombre(x.n)}</td><td class="num">${pct(x.abonnes, x.n)}</td></tr>`).join("")}
        <tr><td><b>Total</b></td><td></td><td class="num"><b>${nombre(s.secteursAbonnes.reduce((a, x) => a + x.abonnes, 0))}</b></td><td class="num"><b>${nombre(s.secteursAbonnes.reduce((a, x) => a + x.n, 0))}</b></td><td></td></tr></tbody>`)
        + '<p class="small muted" style="margin-top:8px">Abonnés actifs aujourd\'hui (année scolaire ou accès à vie). Le secteur et l\'IEPP sont ceux écrits par l\'utilisateur dans son profil.</p>' : '<p class="muted">—</p>'}</div>`;
  ouverts.forEach((k) => { const x = main.querySelector(`details[data-rd="${k}"]`); if (x) x.open = true; });
  main.querySelectorAll("[data-rdcle]").forEach((b) => b.addEventListener("click", (e) => {
    if (envoisDuJour() >= LIMITE_RELANCES_JOUR && !confirm(`Vous avez déjà envoyé ${LIMITE_RELANCES_JOUR} relances aujourd'hui. WhatsApp risque de limiter votre numéro. Envoyer quand même ?`)) { e.preventDefault(); return; }
    const v = JSON.parse(localStorage.getItem(CLE_RELANCES_DIR) || "{}"); v[b.dataset.rdcle] = Date.now();
    localStorage.setItem(CLE_RELANCES_DIR, JSON.stringify(v)); b.textContent = "✓ Envoyé";
    const z = main.querySelector("#envoisJour"); if (z) z.outerHTML = bandeauEnvois(envoisDuJour()); }));
  minuteurStats = setTimeout(() => { if (/^#\/statistiques/.test(location.hash) && !document.hidden) vueStatistiques(true).catch(() => {}); else if (/^#\/statistiques/.test(location.hash)) minuteurStats = setTimeout(() => vueStatistiques(true).catch(() => {}), 30_000); }, 30_000);
}

// ---------- Utilisateurs ----------
const PROFILS = { enseignant: "Enseignant", directeur: "Directeur", conseiller: "Conseiller", inspection: "Inspection" };
// Étiquette du profil, montrée pour chaque utilisateur (enseignant par défaut)
const profilBadge = (p) => { const k = PROFILS[p] ? p : "enseignant"; return ` <span class="st profil-${k}">${PROFILS[k]}</span>`; };
async function vueUtilisateurs(params) {
  const q = params.get("q") || "", statut = params.get("statut") || "", profil = params.get("profil") || "", page = parseInt(params.get("page"), 10) || 0;
  const qs = new URLSearchParams(); if (q) qs.set("q", q); if (statut) qs.set("statut", statut); if (profil) qs.set("profil", profil);
  const r = await api(`/api/admin/utilisateurs?${qs}&page=${page}`);
  main.innerHTML = `<h1>Utilisateurs</h1>
    <form class="filtres" id="fFiltre"><input class="input" name="q" type="search" placeholder="Nom, email ou WhatsApp" value="${esc(q)}">
      <select class="input" name="statut"><option value="">Tous les statuts</option>${Object.entries(STATUTS_USER).map(([k, l]) => `<option value="${k}" ${k === statut ? "selected" : ""}>${l}</option>`).join("")}</select>
      <select class="input" name="profil"><option value="">Tous les profils</option>${Object.entries(PROFILS).map(([k, l]) => `<option value="${k}" ${k === profil ? "selected" : ""}>${l}</option>`).join("")}</select>
      <button class="btn btn-primary btn-sm">Chercher</button>
      <a class="btn btn-ghost btn-sm" href="/api/admin/utilisateurs?${qs}&format=csv">Exporter (CSV)</a></form>
    <div class="defile"><table class="liste"><thead><tr><th>Utilisateur</th><th>Statut</th><th>Inscrit le</th><th>Achats</th><th></th></tr></thead><tbody>
    ${r.utilisateurs.length ? r.utilisateurs.map((u) => `<tr><td><b>${esc(u.nom || "—")}</b>${u.role !== "user" ? ` <span class="st creation">${esc(u.role)}</span>` : ""}${profilBadge(u.profil)}${u.type_ecole ? ` <span class="muted small">${u.type_ecole === "prive" ? "privé" : "public"}</span>` : ""}<br><span class="muted small">${esc(u.email || "")}</span>${u.whatsapp ? `<br><span class="muted small">${esc(u.whatsapp)}</span>` : ""}</td>
      <td><span class="st ${CLASSE_USER[u.statut]}">${STATUTS_USER[u.statut] || esc(u.statut)}</span>${u.statut === "abonne" ? `<br><span class="muted small">jusqu'au ${jour(u.abonne_jusqua)}</span>` : u.statut === "essai" ? `<br><span class="muted small">fin ${dateHeure(u.essai_fin)}</span>` : ""}</td>
      <td>${jour(u.cgu_at || u.created_at)}</td><td>${u.achats ? `${u.achats} · ${prix(u.total)}` : "—"}</td>
      <td><a class="btn btn-ghost btn-sm" href="#/utilisateurs/${encodeURIComponent(u.id)}">Ouvrir</a></td></tr>`).join("")
      : `<tr><td colspan="5" class="muted">Aucun utilisateur trouvé.</td></tr>`}</tbody></table></div>
    <div class="pages">${page > 0 ? `<a class="btn btn-ghost btn-sm" href="#/utilisateurs?${qs}&page=${page - 1}">← Précédents</a>` : ""}
      ${r.suite ? `<a class="btn btn-ghost btn-sm" href="#/utilisateurs?${qs}&page=${page + 1}">Suivants →</a>` : ""}</div>`;
  $("#fFiltre").onsubmit = (ev) => { ev.preventDefault(); const f = ev.target; const n = new URLSearchParams();
    if (f.q.value.trim()) n.set("q", f.q.value.trim()); if (f.statut.value) n.set("statut", f.statut.value); if (f.profil.value) n.set("profil", f.profil.value); location.hash = "#/utilisateurs?" + n; };
}

const TYPES_FICHE = { aser: "Fiche ASER", plan: "Plan de session", reflexion: "Fiche de réflexion", "notes-compo": "Résultats d'une évaluation",
  "notes-bilan": "Bilan annuel", "notes-export": "Export Excel", ecole: "Fiche de l'école", visite: "Bulletin de visite", eps: "Groupes d'EPS", recap: "Tableau récapitulatif", presences: "Registre d'appel", repartition: "Répartition mensuelle", lecon: "Fiche de leçon", "recap-export": "Export Excel du récapitulatif", certificat: "Certificat de scolarité", liste: "Liste de classe", bulletin: "Bulletins de notes", journal: "Journal de classe", prepa: "Fiche de préparation (préscolaire)", livret: "Livret de l'enfant (préscolaire)" };
async function vueUtilisateur(id) {
  const r = await api(`/api/admin/utilisateurs/${encodeURIComponent(id)}`);
  const u = r.utilisateur, a = r.acces, superAdmin = !!r.superadmin;
  const impr = (type) => r.impressions.filter((i) => i.type === type).reduce((s, i) => s + i.n, 0);
  const ORIGINES = { paiement: "Paiement", manuel: "Ajout manuel", parrainage: "Parrainage" };
  main.innerHTML = `<a href="#/utilisateurs" class="btn btn-text back">← Utilisateurs</a>
    <h1>${esc(u.nom || "—")}</h1>
    <p class="muted" style="margin-bottom:14px">${esc(u.email || "")}${u.role !== "user" ? ` · ${esc(u.role)}` : ""}</p>
    <div class="grille">
      <div class="card"><h2>Accès</h2>
        <div class="kv"><span class="muted">Statut</span><span class="st ${CLASSE_USER[a.statut]}">${STATUTS_USER[a.statut] || esc(a.statut)}</span></div>
        <div class="kv"><span class="muted">Fin de l'essai</span><b>${dateHeure(a.essaiFin)}</b></div>
        <div class="kv"><span class="muted">Accès jusqu'au</span><b>${dateHeure(a.abonneJusqua)}</b></div>
        <div class="kv"><span class="muted">Fiches dans le carnet</span><b>${a.fiches || 0}${a.fiches ? ` <span class="muted small">jusqu'au ${jour(a.fichesJusqua)}</span>` : ""}</b></div>
        <div class="kv"><span class="muted">Fiches débloquées</span><b>${r.fichesDebloquees.length}</b></div>
        ${r.lecons ? `<div class="kv"><span class="muted">Fiches de leçon + IA</span><b>${r.lecons.jusqua && r.lecons.jusqua > Date.now() ? `jusqu'au ${dateHeure(r.lecons.jusqua)}` : "—"}</b></div>
        ${r.lecons.fondateurJusqua && r.lecons.fondateurJusqua > Date.now() ? `<div class="kv"><span class="muted">Premier abonné (leçons + IA)</span><b>jusqu'au ${jour(r.lecons.fondateurJusqua)}</b></div>` : ""}
        ${r.lecons.credits ? `<div class="kv"><span class="muted">Fiches de leçon à l'unité</span><b>${r.lecons.credits} <span class="muted small">jusqu'au ${jour(r.lecons.creditsJusqua)}</span></b></div>` : ""}` : ""}
        <div class="actions"><button class="btn btn-accent btn-sm" id="ajJours">Ajouter des jours</button>
          <button class="btn btn-ghost btn-sm" id="ajFiches">Ajouter des fiches</button>
          ${superAdmin ? `<button class="btn ${u.aVie ? "btn-danger" : "btn-primary"} btn-sm" id="aVie">${u.aVie ? "Retirer l'accès à vie" : "Offrir l'accès à vie"}</button>` : ""}
          ${u.role === "superadmin" ? "" : `<button class="btn ${u.suspendu ? "btn-primary" : "btn-danger"} btn-sm" id="suspendre">${u.suspendu ? "Réactiver le compte" : "Suspendre le compte"}</button>`}</div>
        <p class="small muted" style="margin-top:8px">Un compte suspendu peut se connecter et exporter ses données, mais ne peut plus imprimer ni payer.</p></div>
      <div class="card"><h2>Compte</h2>
        <div class="kv"><span class="muted">Profil</span><b>${esc(PROFILS[u.profil] || u.profil || "Enseignant")}</b></div>
        <div class="kv"><span class="muted">Pays</span><b>${({ BF: "Burkina Faso", BJ: "Bénin", GA: "Gabon", ML: "Mali", SN: "Sénégal", CM: "Cameroun", TG: "Togo", NE: "Niger" })[u.pays] || "Côte d'Ivoire"} <button class="btn btn-ghost btn-sm" id="chPays">Changer de pays</button></b></div>
        <div class="kv"><span class="muted">École</span><b>${u.ecole ? `<a href="#/ecoles?q=${encodeURIComponent(u.ecole.code)}">${esc(u.ecole.nom)}</a> <span class="muted small">(dirigée · ${u.ecole.enseignants} enseignant(s) · ${u.ecole.verification.verifiee ? "vérifiée" : "non vérifiée"})</span>`
          : u.adhesion ? `<a href="#/ecoles?q=${encodeURIComponent(u.adhesion.ecole)}">${esc(u.adhesion.ecole)}</a> <span class="muted small">(${u.adhesion.statut === "accepte" ? "membre" : "demande en attente"})</span>` : "—"}</b></div>
        <div class="kv"><span class="muted">Avis sur Fichéo</span><b>${r.avis && !r.avis.aucun ? `<a href="#/avis?statut=${esc(r.avis.statut)}">${etoilesTexte(r.avis.note)}</a> <span class="muted small">${ETATS_AVIS[r.avis.statut][1]}</span>`
          : `<span class="muted small">${r.avis && r.avis.jamais ? "ne veut pas être sollicité" : r.avis && r.avis.reporteLe ? "« plus tard » le " + jour(r.avis.reporteLe) : "pas encore donné"}</span>`}</b></div>
        ${u.secteur ? `<div class="kv"><span class="muted">Secteur</span><b>${esc(u.secteur.nom)} <span class="muted small">(code ${esc(u.secteur.code)} · ${u.secteur.rattachees} école(s) · ${u.secteur.reconnu ? "reconnu" : `${u.secteur.ecoles}/${u.secteur.seuil} écoles vérifiées`})</span></b></div>` : ""}
        <div class="kv"><span class="muted">WhatsApp</span>${u.whatsapp ? `<a href="${waUser(u.whatsapp)}" target="_blank" rel="noopener">${esc(u.whatsapp)}</a>` : "<b>—</b>"}</div>
        <div class="kv"><span class="muted">Inscrit le</span><b>${dateHeure(u.inscritLe || u.creeLe)}</b></div>
        <div class="kv"><span class="muted">Dernière connexion</span><b>${dateHeure(u.vuLe)}</b></div>
        <div class="kv"><span class="muted">Classes</span><b>${r.classesAnnee ?? r.classes} cette année <span class="muted small">sur ${u.classesMax} autorisées${r.classes > (r.classesAnnee ?? r.classes) ? ` · ${r.classes} en tout` : ""}</span></b></div>
        <div class="kv"><span class="muted">Nom sur les fiches</span><b>${u.nomFiches ? esc(u.nomFiches) : '<span class="muted small">pas encore fixé (aucune classe)</span>'}</b></div>
        <div class="actions"><button class="btn btn-ghost btn-sm" id="regClasses">Classes et nom sur les fiches</button></div>
        <div class="kv"><span class="muted">Fiches imprimées</span><b>Notes ${impr("notes-compo") + impr("notes-bilan")} · Exports ${impr("notes-export") + impr("recap-export")} · ASER ${impr("aser")} · Plans ${impr("plan")} · Réflexions ${impr("reflexion")} · EPS ${impr("eps")} · Récapitulatifs ${impr("recap")} · Présences ${impr("presences")} · Répartitions ${impr("repartition")} · Fiches de leçon ${impr("lecon")} · Certificats ${impr("certificat")} · Listes de classe ${impr("liste")} · Bulletins ${impr("bulletin")} · Journaux ${impr("journal")}</b></div>
        <div class="kv"><span class="muted">Venu par</span><b>${u.source ? esc(u.source.utm_source || u.source.referrer || "lien direct") : "—"}</b></div>
        <div class="kv"><span class="muted">Invité par</span><b>${r.parrainage.parrain ? `<a href="#/utilisateurs/${encodeURIComponent(r.parrainage.parrain.id)}">${esc(r.parrainage.parrain.nom || "—")}</a> <span class="muted small">(${esc(STATUTS_PARRAINAGE[r.parrainage.parrain.statut] || r.parrainage.parrain.statut)})</span>` : "—"}</b></div>
        <div class="kv"><span class="muted">Collègues invités</span><b>${r.parrainage.filleuls.length ? `${r.parrainage.filleuls.length} · ${r.parrainage.filleuls.filter((f) => f.statut === "recompense").length} abonné(s)` : "0"}${r.parrainage.code ? ` <span class="muted small">code ${esc(r.parrainage.code)}</span>` : ""}</b></div></div>
    </div>
    <div class="card" id="contact" style="margin-top:16px"><h2>Contacter</h2>
      <p class="small muted" style="margin-bottom:10px">Choisissez un modèle, relisez ou modifiez le message, puis ouvrez WhatsApp ou votre messagerie : il ne reste qu'à envoyer.</p>
      <label class="small muted" for="cModele">Modèle</label>
      <select class="input" id="cModele" style="margin:4px 0 10px"></select>
      <label class="small muted" for="cTexte">Message</label>
      <textarea class="input" id="cTexte" rows="9" style="margin-top:4px;width:100%;font:inherit;line-height:1.45;resize:vertical"></textarea>
      <div class="actions">${u.whatsapp ? `<a class="btn btn-accent btn-sm" id="cWa" target="_blank" rel="noopener">Ouvrir WhatsApp</a>` : ""}
        ${emailValide(u.email) ? `<a class="btn btn-ghost btn-sm" id="cMail">Ouvrir l'email</a>` : ""}</div>
      ${u.whatsapp ? "" : `<p class="small muted" style="margin-top:8px">Pas de numéro WhatsApp : l'inscription n'est pas terminée. Passez par l'email.</p>`}</div>
    <h2 style="margin:20px 0 10px">Paiements</h2>
    <div class="defile"><table class="liste"><thead><tr><th>Date</th><th>Formule</th><th>Montant</th><th>Statut</th></tr></thead><tbody>
      ${r.commandes.length ? r.commandes.map((c) => `<tr><td>${dateHeure(c.cree_le)}</td><td>${esc(c.offre_nom)}${c.mode === "sandbox" ? ' <span class="st creation">test</span>' : ""}</td><td>${prix(c.montant_xof)}</td>
        <td><span class="st ${esc(c.statut)}">${STATUTS[c.statut] || esc(c.statut)}</span>${c.moyen ? ` <span class="muted small">${esc(c.moyen)}</span>` : ""}</td></tr>`).join("")
        : `<tr><td colspan="4" class="muted">Aucun paiement.</td></tr>`}</tbody></table></div>
    <h2 style="margin:20px 0 10px">Accès et fiches accordés</h2>
    <div class="defile"><table class="liste"><thead><tr><th>Accordé le</th><th>Origine</th><th>Période ou fiches</th><th>Motif</th></tr></thead><tbody>
      ${r.droits.length ? r.droits.map((d) => `<tr><td>${dateHeure(d.cree_le)}${d.admin_email ? `<br><span class="muted small">par ${esc(d.admin_email)}</span>` : ""}</td><td>${ORIGINES[d.origine] || esc(d.origine)}</td>
        <td>${d.fiches != null ? (d.fiches > 0 ? `${d.fiches} fiche(s)` : "retiré") : d.fin > d.debut ? `${jour(d.debut)} → ${jour(d.fin)}` : "retiré"}</td><td>${esc(d.motif || "")}</td></tr>`).join("")
        : `<tr><td colspan="4" class="muted">Rien d'accordé (essai gratuit seulement).</td></tr>`}</tbody></table></div>
    ${r.fichesDebloquees.length ? `<h2 style="margin:20px 0 10px">Fiches débloquées avec le carnet</h2>
    <div class="defile"><table class="liste"><thead><tr><th>Débloquée le</th><th>Fiche</th><th>Réimpression gratuite jusqu'au</th></tr></thead><tbody>
      ${r.fichesDebloquees.map((f) => `<tr><td>${dateHeure(f.debut)}</td><td>${esc(TYPES_FICHE[f.type] || f.type)}</td><td>${dateHeure(f.jusqua)}</td></tr>`).join("")}</tbody></table></div>` : ""}`;

  // Contacter : liens WhatsApp et email préremplis avec le message affiché (rien n'est envoyé sans l'admin)
  const cfg = await api("/api/config").catch(() => ({}));
  const wa = /^225\d{10}$/.test(cfg.whatsapp || "") ? cfg.whatsapp : "2250565107155";
  const support = wa.slice(3).replace(/(\d{2})(?=\d)/g, "$1 ");
  const chaine = (await api("/api/admin/reglages").catch(() => ({}))).chaine || null; // lien de la chaîne (onglet Réglages)
  const modeles = modelesContact(u, a.statut, location.origin + "/app/", support, chaine);
  const sel = $("#cModele"), zone = $("#cTexte");
  sel.innerHTML = modeles.map((m) => `<option value="${m.id}">${esc(m.titre)}</option>`).join("");
  const majLiens = () => {
    const m = modeles.find((x) => x.id === sel.value), t = zone.value;
    if ($("#cWa")) $("#cWa").href = `${waUser(u.whatsapp)}?text=${encodeURIComponent(t)}`;
    if ($("#cMail")) $("#cMail").href = `mailto:${u.email}?subject=${encodeURIComponent(m.objet)}&body=${encodeURIComponent(t)}`;
  };
  sel.onchange = () => { zone.value = modeles.find((x) => x.id === sel.value).texte; majLiens(); };
  zone.oninput = majLiens;
  sel.onchange();

  // Au plus 2 classes par compte au départ, et un seul nom d'enseignant sur toutes les fiches (contre le partage d'un compte entre collègues)
  $("#regClasses").onclick = async () => {
    const v = await demander({ titre: "Classes et nom sur les fiches", texte: "Le nom est imprimé sur toutes les fiches de ce compte ; l'enseignant ne peut pas le changer. Accordez plus de classes seulement pour un cas justifié (double flux, multigrade).",
      champs: [{ nom: "max", label: "Nombre maximum de classes", type: "number", inputmode: "numeric", min: 1, max: 20, valeur: u.classesMax },
        { nom: "nomFiches", label: "Nom de l'enseignant sur les fiches", valeur: u.nomFiches || u.nom || "" },
        { nom: "motif", label: "Motif (obligatoire)", placeholder: "ex. Double flux, confirmé par le directeur le 15/12" }], bouton: "Enregistrer" });
    if (!v) return;
    try { await api(`/api/admin/utilisateurs/${encodeURIComponent(id)}/classes`, { method: "POST", body: JSON.stringify({ max: parseInt(v.max, 10), nomFiches: v.nomFiches, motif: v.motif }) });
      toast("Enregistré."); await vueUtilisateur(id); }
    catch (e) { toast(Object.values(e.erreurs || {})[0] || e.message); }
  };
  $("#chPays").onclick = async () => {
    const actuel = u.pays || "CI";
    const v = await demander({ titre: "Changer le pays de ce compte",
      texte: "Hors Côte d'Ivoire, l'application montre seulement les notes, moyennes, rangs et bulletins (en-tête du pays). Le numéro WhatsApp ne change pas. Pour essayer un pays, utilisez plutôt les Comptes démo.",
      champs: [{ nom: "pays", label: "Pays", options: Object.entries(PAYS_NOMS), valeur: actuel },
        { nom: "motif", label: "Motif (obligatoire)", placeholder: "ex. Erreur de pays à l'inscription" }], bouton: "Changer le pays" });
    if (!v) return;
    try { await api(`/api/admin/utilisateurs/${encodeURIComponent(id)}/pays`, { method: "POST", body: JSON.stringify({ pays: v.pays, motif: v.motif }) });
      toast(`Compte passé en ${PAYS_NOMS[v.pays].slice(5)}. L'enseignant le verra à sa prochaine ouverture de Fichéo.`); await vueUtilisateur(id); }
    catch (e) { toast(Object.values(e.erreurs || {})[0] || e.message); }
  };
  $("#ajJours").onclick = async () => {
    const v = await demander({ titre: "Ajouter des jours d'accès", texte: `Les jours s'ajoutent à la fin de l'accès en cours (ou à partir d'aujourd'hui).`,
      champs: [{ nom: "jours", label: "Nombre de jours", type: "number", inputmode: "numeric", min: 1, max: 3650, valeur: 30 },
        { nom: "motif", label: "Motif (obligatoire)", placeholder: "ex. Paiement Wave reçu sur WhatsApp le 14/12" }], bouton: "Ajouter" });
    if (!v) return;
    try { const res = await api(`/api/admin/utilisateurs/${encodeURIComponent(id)}/jours`, { method: "POST", body: JSON.stringify({ jours: parseInt(v.jours, 10), motif: v.motif }) });
      toast(`Accès prolongé jusqu'au ${jour(res.abonneJusqua)}.`); await vueUtilisateur(id); }
    catch (e) { toast(Object.values(e.erreurs || {})[0] || e.message); }
  };
  const bVie = $("#aVie");
  if (bVie) bVie.onclick = async () => {
    const v = await demander({ titre: u.aVie ? "Retirer l'accès à vie" : "Offrir l'accès à vie",
      texte: u.aVie ? "Le compte revient à ses accès payés (année scolaire, formule, fiches)." : "Toutes les fonctionnalités de Fichéo, sans date de fin : impression illimitée, fiches de leçon APC et PNAPAS, aide par l'IA (5 propositions par jour). Le compte garde 2 classes.",
      champs: [{ nom: "motif", label: "Motif (obligatoire)", placeholder: "ex. Accès offert par le propriétaire" }], bouton: u.aVie ? "Retirer" : "Offrir à vie" });
    if (!v) return;
    try { await api(`/api/admin/utilisateurs/${encodeURIComponent(id)}/vie`, { method: "POST", body: JSON.stringify({ actif: !u.aVie, motif: v.motif }) });
      toast(u.aVie ? "Accès à vie retiré." : "Accès à vie offert. L'enseignant le verra à sa prochaine ouverture de Fichéo."); await vueUtilisateur(id); }
    catch (e) { toast(Object.values(e.erreurs || {})[0] || e.message); }
  };
  $("#ajFiches").onclick = async () => {
    const v = await demander({ titre: "Ajouter des fiches", texte: `Les fiches s'ajoutent au carnet et restent valables 12 mois.`,
      champs: [{ nom: "fiches", label: "Nombre de fiches", type: "number", inputmode: "numeric", min: 1, max: 100, valeur: 10 },
        { nom: "motif", label: "Motif (obligatoire)", placeholder: "ex. Carnet payé par Wave sur WhatsApp le 14/12" }], bouton: "Ajouter" });
    if (!v) return;
    try { const res = await api(`/api/admin/utilisateurs/${encodeURIComponent(id)}/fiches`, { method: "POST", body: JSON.stringify({ fiches: parseInt(v.fiches, 10), motif: v.motif }) });
      toast(`${res.fiches} fiche(s) dans le carnet.`); await vueUtilisateur(id); }
    catch (e) { toast(Object.values(e.erreurs || {})[0] || e.message); }
  };
  const bs = $("#suspendre");
  if (bs) bs.onclick = async () => {
    const v = await demander({ titre: u.suspendu ? "Réactiver ce compte" : "Suspendre ce compte",
      texte: u.suspendu ? "L'enseignant pourra de nouveau imprimer selon son accès." : "L'enseignant ne pourra plus imprimer ni payer. Ses fiches restent enregistrées.",
      champs: [{ nom: "motif", label: "Motif (obligatoire)" }], bouton: u.suspendu ? "Réactiver" : "Suspendre", danger: !u.suspendu });
    if (!v) return;
    try { await api(`/api/admin/utilisateurs/${encodeURIComponent(id)}/suspension`, { method: "POST", body: JSON.stringify({ suspendu: !u.suspendu, motif: v.motif }) });
      toast(u.suspendu ? "Compte réactivé." : "Compte suspendu."); await vueUtilisateur(id); }
    catch (e) { toast(Object.values(e.erreurs || {})[0] || e.message); }
  };
}

// ---------- Écoles (version 3) ----------
async function vueEcoles(params) {
  const q = params.get("q") || "";
  const r = await api(`/api/admin/ecoles?q=${encodeURIComponent(q)}`);
  const etat = (v) => v.verifiee ? `<span class="st payee">Vérifiée</span>${v.parAdmin === "oui" ? ' <span class="muted small">à la main</span>' : ""}`
    : `<span class="st en_attente">Non vérifiée</span> <span class="muted small">${v.parAdmin === "non" ? "bloquée à la main" : `${v.enseignants}/${v.seuil} enseignants`}</span>`;
  main.innerHTML = `<h1>Écoles</h1><p class="muted" style="margin-bottom:12px">Une école est vérifiée quand 2 enseignants (numéros WhatsApp différents) l'ont rejointe. Vous pouvez la vérifier ou la bloquer à la main.</p>
    <form class="filtres" id="fEcoles"><input class="input" name="q" type="search" placeholder="Nom, IEPP, code ou directeur" value="${esc(q)}"><button class="btn btn-primary btn-sm">Chercher</button></form>
    <div class="defile"><table class="liste"><thead><tr><th>École</th><th>Directeur</th><th>Membres</th><th>Vérification</th><th></th></tr></thead><tbody>
    ${r.ecoles.length ? r.ecoles.map((e) => `<tr><td><b>${esc(e.nom)}</b><br><span class="muted small">${esc([e.iepp && "IEPP " + e.iepp, e.drena && "DRENA " + e.drena].filter(Boolean).join(" · "))}</span><br><span class="muted small">code ${esc(e.code)} · créée le ${jour(e.creeLe)}</span></td>
      <td>${e.directeur ? `<a href="#/utilisateurs/${encodeURIComponent(e.directeur.id)}">${esc(e.directeur.nom || "—")}</a><br><span class="muted small">${esc(e.directeur.whatsapp || "")}</span>` : "—"}</td>
      <td>${e.enseignants} enseignant(s)${e.demandes ? `<br><span class="muted small">${e.demandes} demande(s)</span>` : ""}${e.espaceJusqua && e.espaceJusqua > Date.now() ? `<br><span class="st payee">Espace directeur</span> <span class="muted small">jusqu'au ${jour(e.espaceJusqua - 1)}</span>` : ""}${e.secteurConseiller ? `<br><span class="muted small">Secteur ${esc(e.secteurConseiller.nom)} (${esc(e.secteurConseiller.conseiller)})${e.secteurConseiller.statut === "accepte" ? "" : " · demande"}</span>` : ""}</td>
      <td>${etat(e.verification)}${e.motif ? `<br><span class="muted small">${esc(e.motif)}</span>` : ""}</td>
      <td><select class="input" data-ecole="${esc(e.id)}" aria-label="Changer la vérification"><option value="">Changer…</option>
        <option value="oui">Vérifier à la main</option><option value="non">Bloquer la vérification</option><option value="auto">Règle des 2 enseignants</option></select></td></tr>`).join("")
      : `<tr><td colspan="5" class="muted">Aucune école pour l'instant.</td></tr>`}</tbody></table></div>`;
  $("#fEcoles").onsubmit = (ev) => { ev.preventDefault(); location.hash = "#/ecoles?q=" + encodeURIComponent(ev.target.q.value.trim()); };
  main.querySelectorAll("[data-ecole]").forEach((sel) => sel.onchange = async () => {
    const etatChoisi = sel.value; if (!etatChoisi) return;
    const v = await demander({ titre: { oui: "Vérifier cette école", non: "Bloquer la vérification", auto: "Revenir à la règle des 2 enseignants" }[etatChoisi],
      texte: etatChoisi === "non" ? "Le directeur ne verra plus le tableau de bord de l'école, même avec 2 enseignants." : "",
      champs: [{ nom: "motif", label: "Motif (obligatoire)", placeholder: "ex. Directeur appelé le 15/12, école confirmée" }], bouton: "Valider", danger: etatChoisi === "non" });
    if (!v) { sel.value = ""; return; }
    try { await api(`/api/admin/ecoles/${encodeURIComponent(sel.dataset.ecole)}/verification`, { method: "POST", body: JSON.stringify({ etat: etatChoisi, motif: v.motif }) });
      toast("Vérification mise à jour."); await vueEcoles(params); }
    catch (e) { toast(Object.values(e.erreurs || {})[0] || e.message); sel.value = ""; }
  });
}

// ---------- Avis des utilisateurs ----------
// Un avis n'apparaît sur la page d'accueil que si l'auteur l'a accepté ET qu'il est publié ici.
const ETATS_AVIS = { nouveau: ["en_attente", "À relire"], publie: ["payee", "Publié"], masque: ["echouee", "Masqué"] };
const etoilesTexte = (n) => "★".repeat(n) + "☆".repeat(5 - n);
async function vueAvis(params) {
  const statut = params.get("statut") ?? "nouveau";
  const r = await api(`/api/admin/avis${statut ? "?statut=" + encodeURIComponent(statut) : ""}`);
  const s = r.stats || {};
  const repartition = [5, 4, 3, 2, 1].map((n) => `${n}★ ${s["n" + n] || 0}`).join(" · ");
  main.innerHTML = `<h1>Avis</h1><p class="muted" style="margin-bottom:12px">Les utilisateurs peuvent donner leur avis après leur première impression, ou depuis « Mon compte ». Un avis n'apparaît sur la page d'accueil que si son auteur l'a accepté et que vous le publiez (12 au plus, ceux « mis en avant » d'abord). Un avis modifié par son auteur revient « à relire ».</p>
    <div class="tuiles"><div class="tuile"><b class="num">${s.n || 0}</b><span>avis reçus</span></div>
      <div class="tuile"><b class="num">${s.moyenne ? String(Math.round(s.moyenne * 10) / 10).replace(".", ",") : "—"}</b><span>note moyenne sur 5</span></div>
      <div class="tuile"><b class="num">${s.nouveaux || 0}</b><span>à relire</span></div>
      <div class="tuile"><b class="num">${s.publies || 0}</b><span>publiés</span></div></div>
    <p class="muted small" style="margin:8px 0 14px">${repartition}</p>
    <div class="onglets">${[["nouveau", "À relire"], ["publie", "Publiés"], ["masque", "Masqués"], ["", "Tous"]].map(([k, l]) => `<a class="btn btn-sm ${k === statut ? "btn-primary" : "btn-ghost"}" href="#/avis?statut=${k}">${l}</a>`).join("")}</div>
    <div class="liste-avis">${r.avis.length ? r.avis.map((a) => `<div class="card avis-admin" data-avis="${esc(a.id)}">
      <div class="avis-tete"><span class="etoiles-txt" aria-label="${a.note} sur 5">${etoilesTexte(a.note)}</span><span class="st ${ETATS_AVIS[a.statut][0]}">${ETATS_AVIS[a.statut][1]}</span>${a.ordre ? ' <span class="st payee">Mis en avant</span>' : ""}</div>
      ${a.texte ? `<p class="avis-texte">${esc(a.texte)}</p>` : `<p class="muted">(note seule, sans texte)</p>`}
      <p class="small">${a.publication ? `Affiché comme : <b>${esc(a.nom)}</b>${a.lieu ? `, ${esc(a.lieu)}` : ""}` : `<span class="muted">L'auteur n'a pas accepté la publication.</span>`}</p>
      <p class="muted small">Compte : ${a.user_id ? `<a href="#/utilisateurs/${encodeURIComponent(a.user_id)}">${esc(a.user_nom || "—")}</a>` : "supprimé"} · ${esc(a.profil || "")} · envoyé le ${dateHeure(a.modifie_le)}${a.modere_le ? ` · relu le ${dateHeure(a.modere_le)} par ${esc(a.modere_par || "—")}` : ""}</p>
      <div class="row-actions" style="margin-top:8px">
        ${a.publication && (a.texte || "").length >= 10 ? `<button class="btn btn-sm btn-primary" data-act="publie">${a.statut === "publie" && !a.ordre ? "Publié" : "Publier"}</button>
        <button class="btn btn-sm btn-ghost" data-act="avant">${a.ordre ? "Ne plus mettre en avant" : "Publier et mettre en avant"}</button>` : ""}
        ${a.statut !== "masque" ? `<button class="btn btn-sm btn-ghost" data-act="masque">Masquer</button>` : ""}
        <button class="btn btn-sm btn-text danger" data-act="supprimer">Supprimer</button></div></div>`).join("")
      : `<p class="muted">Aucun avis ici pour l'instant.</p>`}</div>`;
  main.querySelectorAll("[data-avis]").forEach((carte) => carte.querySelectorAll("[data-act]").forEach((b) => b.onclick = async () => {
    const id = carte.dataset.avis, act = b.dataset.act, a = r.avis.find((x) => x.id === id);
    try {
      if (act === "supprimer") {
        if (!confirm("Supprimer cet avis ? Son auteur pourra en donner un nouveau.")) return;
        await api(`/api/admin/avis/${id}`, { method: "DELETE" }); toast("Avis supprimé.");
      } else {
        const corps = act === "avant" ? { statut: "publie", enAvant: !a.ordre } : { statut: act };
        await api(`/api/admin/avis/${id}`, { method: "POST", body: JSON.stringify(corps) });
        toast(act === "masque" ? "Avis masqué : il n'apparaît plus sur le site." : "Avis publié sur la page d'accueil.");
      }
      await vueAvis(params);
    } catch (e) { toast(e.message); }
  }));
}

// ---------- Paiements ----------
async function vueCommandes(params) {
  const statut = params.get("statut") || "", mode = params.get("mode") || "", q = params.get("q") || "";
  const qs = new URLSearchParams(); if (statut) qs.set("statut", statut); if (mode) qs.set("mode", mode); if (q) qs.set("q", q);
  const { commandes } = await api(`/api/admin/commandes?${qs}`);
  main.innerHTML = `<h1>Paiements</h1><p class="muted" style="margin-bottom:12px">Les 100 derniers. « Vérifier » interroge SasPay ; l'accès n'est accordé que si SasPay confirme le paiement.</p>
    <form class="filtres" id="fFiltre"><input class="input" name="q" type="search" placeholder="Nom, email ou n° de commande" value="${esc(q)}">
      <select class="input" name="statut"><option value="">Tous les statuts</option>${Object.entries(STATUTS).map(([k, l]) => `<option value="${k}" ${k === statut ? "selected" : ""}>${l}</option>`).join("")}</select>
      <select class="input" name="mode"><option value="">Test et réel</option><option value="live" ${mode === "live" ? "selected" : ""}>Réel</option><option value="sandbox" ${mode === "sandbox" ? "selected" : ""}>Test</option></select>
      <button class="btn btn-primary btn-sm">Filtrer</button>
      <a class="btn btn-ghost btn-sm" href="/api/admin/commandes?${qs}&format=csv">Exporter (CSV)</a></form>
    <div class="defile"><table class="liste"><thead><tr><th>Date</th><th>Enseignant</th><th>Formule</th><th>Montant</th><th>Statut</th><th>Raison</th><th></th></tr></thead><tbody>
    ${commandes.length ? commandes.map((c) => `<tr><td>${dateHeure(c.cree_le)}</td><td>${c.email ? `<a href="#/utilisateurs/${encodeURIComponent(c.user_id)}">${esc(c.nom || "")}</a>` : esc(c.nom || "")}<br><span class="muted small">${esc(c.email || "compte supprimé")}</span></td>
      <td>${esc(c.offre_nom)}${c.mode === "sandbox" ? ' <span class="st creation">test</span>' : ""}</td>
      <td class="num">${prix(c.montant_xof)}${c.net ? `<br><span class="muted small">reçu ${prix(parseInt(c.net, 10))}</span>` : ""}</td>
      <td><span class="st ${esc(c.statut)}">${STATUTS[c.statut] || esc(c.statut)}</span>${c.moyen ? `<br><span class="muted small">${esc(c.moyen)}</span>` : ""}</td>
      <td class="muted small">${c.statut === "payee" ? esc(c.dernier_etat || "") : esc(raisonCmd(c.dernier_etat))}${c.motif_echec && c.statut !== "payee" ? `<br><b>SasPay :</b> ${esc(c.motif_echec)}` : ""}</td>
      <td>${["en_attente", "echouee"].includes(c.statut) ? `<button class="btn btn-ghost btn-sm" data-verifier="${esc(c.id)}">Vérifier</button>` : ""}
        ${(c.statut === "echouee" || (c.statut === "en_attente" && c.cree_le < Date.now() - 3600_000)) && !c.payee_apres
          ? (c.whatsapp ? `<a class="btn btn-accent btn-sm" target="_blank" rel="noopener" href="${esc(waUser(c.whatsapp))}?text=${encodeURIComponent(relance(c))}">Relancer sur WhatsApp</a>`
            : c.email ? `<a class="btn btn-ghost btn-sm" href="mailto:${esc(c.email)}?subject=${encodeURIComponent("Votre paiement Fichéo")}&body=${encodeURIComponent(relance(c))}">Relancer par e-mail</a> <span class="muted">(pas de numéro WhatsApp)</span>` : "")
          : ""}
        ${c.statut === "echouee" && c.payee_apres ? '<span class="st payee">A payé ensuite</span>' : ""}
        ${c.statut === "payee" ? `<button class="btn btn-text btn-sm" data-rembourser="${esc(c.id)}" data-montant="${c.montant_xof}">Marquer remboursé</button>` : ""}</td></tr>`).join("")
      : `<tr><td colspan="7" class="muted">Aucune commande.</td></tr>`}</tbody></table></div>`;
  $("#fFiltre").onsubmit = (ev) => { ev.preventDefault(); const f = ev.target; const n = new URLSearchParams();
    for (const k of ["q", "statut", "mode"]) if (f[k].value.trim()) n.set(k, f[k].value.trim()); location.hash = "#/commandes?" + n; };
  main.querySelectorAll("[data-verifier]").forEach((b) => (b.onclick = async () => {
    b.disabled = true;
    try { const r = await api(`/api/admin/commandes/${b.dataset.verifier}/verifier`, { method: "POST" }); toast(`Statut : ${STATUTS[r.statut] || r.statut}`); await vueCommandes(params); }
    catch (e) { toast(e.message); b.disabled = false; }
  }));
  main.querySelectorAll("[data-rembourser]").forEach((b) => (b.onclick = async () => {
    const v = await demander({ titre: "Marquer ce paiement remboursé",
      texte: `À faire seulement APRÈS avoir remboursé ${prix(b.dataset.montant)} depuis SasPay. L'accès acheté avec ce paiement sera retiré à l'enseignant (pour un carnet : les fiches qu'il n'a pas encore utilisées).`,
      champs: [{ nom: "motif", label: "Motif (obligatoire)", placeholder: "ex. Double paiement" }], bouton: "Marquer remboursé", danger: true });
    if (!v) return;
    try { const res = await api(`/api/admin/commandes/${b.dataset.rembourser}/rembourser`, { method: "POST", body: JSON.stringify({ motif: v.motif }) });
      toast(res.fichesRetirees != null ? `Paiement marqué remboursé, ${res.fichesRetirees} fiche(s) retirée(s) du carnet.` : "Paiement marqué remboursé, accès retiré."); await vueCommandes(params); }
    catch (e) { toast(Object.values(e.erreurs || {})[0] || e.message); }
  }));
}

// ---------- Offres ----------
const TYPES_OFFRE = { duree: "Accès illimité pendant un nombre de jours (ancienne formule).",
  annee_scolaire: "Accès illimité jusqu'au 31 août qui suit (achat du 1er juin au 31 août : 31 août de l'année suivante). Date calculée par le serveur.",
  carnet: "Fiches à débloquer une par une, valables 12 mois. Une fiche débloquée se réimprime gratuitement pendant 7 jours.",
  ecole: "Payée par le directeur, depuis Mon école : PRIX PAR CLASSE (au moins 3 classes). Chaque enseignant choisi reçoit l'année scolaire ; l'espace directeur est inclus.",
  espace_directeur: "Payé par le directeur, depuis Mon école : impression des fiches de l'école jusqu'au 31 août qui suit, sans payer pour les enseignants.",
  espace_conseiller: "Payé par le conseiller pédagogique, depuis Mon secteur : impression des bulletins de visite et des fiches des écoles du secteur, pour la durée de l'offre (30 ou 365 jours). Les conseillers inscrits avant le 17/12/2026 impriment gratuitement jusqu'au 31/08/2027.",
  lecons: "Fiches de leçon + IA, au mois (durée de l'offre, 30 jours). Vendue à partir du 7 janvier 2027 : impression illimitée des fiches de leçon et aide par l'IA (5 propositions par jour). Les années scolaires payées avant le 7 janvier gardent les fiches de leçon et l'IA jusqu'au 31 août.",
  lecon_unite: "Fiches de leçon achetées à l'unité, à partir du 7 janvier 2027 (à part du carnet), valables 12 mois. Une fiche débloquée se réimprime gratuitement pendant 7 jours.",
  iepp: "Payée par l'inspecteur, depuis Mon inspection : chiffres de toute la circonscription pour l'équipe de l'IEPP, et impression pour les conseillers des secteurs rattachés, pour la durée de l'offre (30 ou 365 jours). Prix réduit par le serveur : −1/3 si au moins 30 % des classes ont une formule, −2/3 à partir de 60 %." };
async function vueOffres() {
  const { offres, superadmin } = await api("/api/admin/offres");
  const lecture = superadmin ? "" : "disabled";
  main.innerHTML = `<h1>Offres et prix</h1>
    <p class="muted" style="margin-bottom:6px">Un nouveau prix s'applique aux prochains achats ; les paiements passés gardent leur montant.</p>
    <p class="small muted" style="margin-bottom:16px">Les pages publiques (accueil, Tarifs, FAQ, CGV) écrivent les prix en dur (2 500 F et 500 F) : prévenez-moi si vous changez un prix pour que je les mette à jour.</p>
    ${offres.map((o) => `<form class="card offre-f" data-id="${esc(o.id)}" data-type="${esc(o.type || "duree")}" novalidate><h2>${esc(o.nom)} <span class="muted small">(${o.ventes} vente(s) réelle(s))</span></h2>
      <p class="small muted" style="margin:-4px 0 10px">${TYPES_OFFRE[o.type] || TYPES_OFFRE.duree}</p>
      <div class="grille" style="gap:12px">
        <label class="field" data-champ="nom"><span>Nom affiché</span><input class="input" name="nom" value="${esc(o.nom)}" maxlength="40" ${lecture}><small class="err" hidden></small></label>
        <label class="field" data-champ="prix_xof"><span>Prix (F CFA)</span><input class="input" name="prix_xof" type="number" inputmode="numeric" min="100" step="1" value="${o.prix_xof}" ${lecture}><small class="err" hidden></small></label>
        ${o.type === "carnet" || o.type === "lecon_unite" ? `<label class="field" data-champ="fiches"><span>Nombre de fiches</span><input class="input" name="fiches" type="number" inputmode="numeric" min="1" max="100" value="${o.fiches}" ${lecture}><small class="err" hidden></small></label>`
          : ["annee_scolaire", "ecole", "espace_directeur", "espace_conseiller", "iepp", "lecons"].includes(o.type) ? (["espace_conseiller", "iepp", "lecons"].includes(o.type) ? `<p class="muted small">Durée : ${o.duree_jours} jours</p>` : "") : `<label class="field" data-champ="duree_jours"><span>Durée (jours)</span><input class="input" name="duree_jours" type="number" inputmode="numeric" min="1" value="${o.duree_jours}" ${lecture}><small class="err" hidden></small></label>`}
        <label class="field" data-champ="ordre"><span>Ordre d'affichage</span><input class="input" name="ordre" type="number" inputmode="numeric" min="0" max="99" value="${o.ordre}" ${lecture}><small class="err" hidden></small></label>
      </div>
      <label class="coche" data-champ="active"><input type="checkbox" name="active" ${o.active ? "checked" : ""} ${lecture}> ${["ecole", "espace_directeur"].includes(o.type) ? "Proposée aux directeurs" : o.type === "espace_conseiller" ? "Proposée aux conseillers" : o.type === "iepp" ? "Proposée aux inspecteurs" : "Proposée aux enseignants"}<small class="err" hidden></small></label>
      <label class="coche"><input type="checkbox" name="mise_en_avant" ${o.mise_en_avant ? "checked" : ""} ${lecture}> Mise en avant</label>
      ${superadmin ? `<button class="btn btn-accent btn-sm" style="margin-top:12px">Enregistrer</button>` : ""}</form>`).join("")}`;
  main.querySelectorAll(".offre-f").forEach((f) => (f.onsubmit = async (ev) => {
    ev.preventDefault();
    f.querySelectorAll(".err").forEach((e) => { e.hidden = true; e.textContent = ""; });
    const corps = { nom: f.nom.value.trim(), prix_xof: Number(f.prix_xof.value), ordre: Number(f.ordre.value), active: f.active.checked, mise_en_avant: f.mise_en_avant.checked };
    if (f.duree_jours) corps.duree_jours = Number(f.duree_jours.value);
    if (f.fiches) corps.fiches = Number(f.fiches.value);
    try { await api(`/api/admin/offres/${f.dataset.id}`, { method: "POST", body: JSON.stringify(corps) }); toast("Offre enregistrée."); await vueOffres(); }
    catch (e) { for (const [k, m] of Object.entries(e.erreurs || {})) { const err = f.querySelector(`[data-champ=${k}] .err`); if (err) { err.hidden = false; err.textContent = m; } } toast(e.message); }
  }));
}

// ---------- Parrainage ----------
async function vueParrainage() {
  const r = await api("/api/admin/parrainage");
  const c = r.config, lecture = r.superadmin ? "" : "disabled", t = r.totaux;
  const tuile = (titre, valeur, sous) => `<div class="tuile"><span class="t">${titre}</span><b class="num">${valeur}</b>${sous ? `<span class="s">${sous}</span>` : ""}</div>`;
  const champ = (nom, label, aide, max) => `<label class="field" data-champ="${nom}"><span>${label}</span>
    <input class="input" name="${nom}" type="number" inputmode="numeric" min="0" max="${max}" step="1" value="${c[nom]}" ${lecture}><small>${aide}</small><small class="err" hidden></small></label>`;
  main.innerHTML = `<h1>Parrainage</h1>
    <p class="muted" style="margin-bottom:14px">Chaque enseignant a un lien personnel dans <i>Mon compte → Inviter des collègues</i>. Le collègue invité a un essai plus long ; quand il paie pour la première fois (paiement confirmé par SasPay), le parrain reçoit des jours gratuits, tout seul. Rien n'est donné pour une simple inscription.</p>
    <div class="tuiles">${tuile("Collègues inscrits par un lien", nombre(t.inscrits))}${tuile("Devenus abonnés", nombre(t.abonnes), pct(t.abonnes, t.inscrits))}
      ${tuile("Jours offerts aux parrains", nombre(t.jours))}${tuile("Parrains actifs", nombre(t.parrains))}</div>
    <div id="concours"><p class="small muted" style="margin-top:16px">Chargement du classement du concours…</p></div>
    <form class="card" id="fParrainage" novalidate style="margin-top:16px"><h2>Règles</h2>
      <label class="coche" data-champ="actif"><input type="checkbox" name="actif" ${c.actif ? "checked" : ""} ${lecture}> Parrainage activé (lien visible dans l'application, nouveaux filleuls acceptés)<small class="err" hidden></small></label>
      <div class="grille" style="gap:12px;margin-top:10px">
        ${champ("joursMois", "Jours offerts au parrain : collègue qui achète un carnet", "30 = 1 mois. 0 = pas de récompense.", 365)}
        ${champ("joursAn", "Jours offerts au parrain : collègue qui prend l'année scolaire", "60 = 2 mois.", 730)}
        ${champ("bonusEssai", "Jours d'essai en plus pour le collègue invité", "4 = 18 jours d'essai au lieu de 14.", 30)}
        ${champ("plafond", "Plafond par parrain sur 12 mois (jours)", "Au-delà, plus de jours offerts (contre les abus).", 3650)}
      </div>
      <p class="small muted" style="margin-top:8px">Les changements valent pour les prochains paiements. Si un paiement est marqué remboursé, les jours offerts au parrain sont retirés.</p>
      ${r.superadmin ? `<button class="btn btn-accent btn-sm" style="margin-top:12px">Enregistrer</button>` : ""}</form>
    <h2 style="margin:20px 0 10px">Meilleurs parrains</h2>
    <div class="defile"><table class="liste"><thead><tr><th>Parrain</th><th>Inscrits</th><th>Abonnés</th><th>Jours gagnés</th></tr></thead><tbody>
      ${r.parrains.length ? r.parrains.map((p) => `<tr><td><a href="#/utilisateurs/${encodeURIComponent(p.id)}">${esc(p.nom || "—")}</a></td><td>${p.inscrits}</td><td>${p.abonnes}</td><td>${p.jours}</td></tr>`).join("")
        : `<tr><td colspan="4" class="muted">Personne n'a encore été invité.</td></tr>`}</tbody></table></div>
    <h2 style="margin:20px 0 10px">Derniers collègues invités</h2>
    <div class="defile"><table class="liste"><thead><tr><th>Inscrit le</th><th>Collègue</th><th>Invité par</th><th>Statut</th></tr></thead><tbody>
      ${r.derniers.length ? r.derniers.map((d) => `<tr><td>${dateHeure(d.inscrit_le)}</td>
        <td>${d.filleul ? `<a href="#/utilisateurs/${encodeURIComponent(d.filleul_id)}">${esc(d.filleul)}</a>` : '<span class="muted">compte supprimé</span>'}</td>
        <td>${d.parrain ? `<a href="#/utilisateurs/${encodeURIComponent(d.parrain_id)}">${esc(d.parrain)}</a>` : "—"}</td>
        <td><span class="st ${CLASSE_PARRAINAGE[d.statut] || ""}">${esc(STATUTS_PARRAINAGE[d.statut] || d.statut)}</span>${d.statut === "recompense" || d.statut === "attente" ? ` <span class="small">+${d.jours} j</span>` : ""}${d.motif ? `<br><span class="muted small">${esc(d.motif)}</span>` : ""}</td></tr>`).join("")
        : `<tr><td colspan="4" class="muted">Rien pour l'instant.</td></tr>`}</tbody></table></div>`;
  blocConcours(document.getElementById("concours"));
  $("#fParrainage").onsubmit = async (ev) => {
    ev.preventDefault(); const f = ev.target;
    f.querySelectorAll(".err").forEach((e) => { e.hidden = true; e.textContent = ""; });
    const corps = { actif: f.actif.checked };
    for (const k of ["joursMois", "joursAn", "bonusEssai", "plafond"]) corps[k] = Number(f[k].value);
    try { await api("/api/admin/parrainage", { method: "POST", body: JSON.stringify(corps) }); toast("Règles du parrainage enregistrées."); await vueParrainage(); }
    catch (e) { for (const [k, m] of Object.entries(e.erreurs || {})) { const err = f.querySelector(`[data-champ=${k}] .err`); if (err) { err.hidden = false; err.textContent = m; } } toast(e.message); }
  };
}

// ---------- Réglages ----------
async function vueReglages() {
  const r = await api("/api/admin/reglages");
  const lecture = r.superadmin ? "" : "disabled";
  main.innerHTML = `<h1>Réglages</h1>
    <form class="card" id="fReglages" novalidate><h2>Général</h2>
      <label class="field" data-champ="whatsapp"><span>Numéro WhatsApp du support</span>
        <input class="input" name="whatsapp" inputmode="tel" placeholder="05 65 10 71 55" value="${esc(r.whatsapp || "")}" ${lecture}>
        <small>Utilisé par tous les boutons « WhatsApp » de l'application.${r.whatsapp ? "" : " Vide : 05 65 10 71 55 (valeur de départ)."}</small><small class="err" hidden></small></label>
      <label class="field" data-champ="email"><span>Email de contact</span>
        <input class="input" name="email" type="email" inputmode="email" placeholder="contact@…" value="${esc(r.email || "")}" ${lecture}>
        <small>Affiché sur les pages Contact et légales.${r.emailDepuisCloudflare ? " Valeur actuelle venue de Cloudflare (CONTACT_EMAIL)." : ""}</small><small class="err" hidden></small></label>
      <label class="field" data-champ="chaine"><span>Lien de la chaîne WhatsApp Fichéo (ouverte à tous)</span>
        <input class="input" name="chaine" type="url" inputmode="url" placeholder="https://whatsapp.com/channel/…" value="${esc(r.chaine || "")}" ${lecture}>
        <small>Bouton vert « Chaîne WhatsApp Fichéo » sur l'accueil de tous les inscrits. Vide : pas de bouton.</small><small class="err" hidden></small></label>
      <label class="field" data-champ="communaute"><span>Lien du groupe VIP WhatsApp (abonnés)</span>
        <input class="input" name="communaute" type="url" inputmode="url" placeholder="https://chat.whatsapp.com/…" value="${esc(r.communaute || "")}" ${lecture}>
        <small>Bouton « Groupe VIP WhatsApp » sur l'accueil de tous les inscrits : vert, il ouvre le groupe pendant l'abonnement ; orange avec cadenas, il mène aux formules pour les autres (le lien ne leur est jamais envoyé). Vide : pas de bouton.</small><small class="err" hidden></small></label>
      <label class="field" data-champ="facebook"><span>Lien de la page Facebook de Fichéo</span>
        <input class="input" name="facebook" type="url" inputmode="url" placeholder="https://www.facebook.com/…" value="${esc(r.facebook || "")}" ${lecture}>
        <small>Bouton bleu « Facebook » sur l'accueil de tous les inscrits. Vide : pas de bouton.</small><small class="err" hidden></small></label>
      <label class="field" data-champ="tiktok"><span>Lien du compte TikTok de Fichéo</span>
        <input class="input" name="tiktok" type="url" inputmode="url" placeholder="https://www.tiktok.com/@…" value="${esc(r.tiktok || "")}" ${lecture}>
        <small>Bouton noir « TikTok » sur l'accueil de tous les inscrits. Vide : pas de bouton.</small><small class="err" hidden></small></label>
      ${r.superadmin ? `<button class="btn btn-accent btn-sm">Enregistrer</button>` : ""}</form>
    <div id="carteIA"></div>
    <div id="carteWA"></div>
    ${r.superadmin ? `<div class="card"><h2>Sauvegarde</h2>
      <p class="small">Cloudflare garde automatiquement l'historique de la base pendant 7 jours. Une fois par mois, téléchargez aussi une sauvegarde complète et gardez-la en lieu sûr (Google Drive personnel, clé USB).</p>
      <p class="small muted" style="margin:6px 0 10px">Ce fichier contient les données de tous les enseignants : ne l'envoyez jamais sur WhatsApp ni par email.</p>
      <a class="btn btn-primary btn-sm" href="/api/admin/sauvegarde" download>Télécharger la sauvegarde</a></div>` : ""}
    <div class="card"><h2>Bientôt</h2><p class="small muted">Connexion et sécurité, SEO et textes légaux : ces contenus sont aujourd'hui dans les pages du site. Le paiement se règle dans l'onglet <a href="#/paiement">Paiement</a>.</p>
      <p class="small muted" style="margin-top:6px">Les pages publiques du site (accueil, tarifs, contact) gardent pour l'instant le numéro WhatsApp écrit dans le site : prévenez-moi s'il change.</p></div>`;
  $("#fReglages").onsubmit = async (ev) => {
    ev.preventDefault(); const f = ev.target;
    f.querySelectorAll(".err").forEach((e) => { e.hidden = true; e.textContent = ""; });
    try { await api("/api/admin/reglages", { method: "POST", body: JSON.stringify({ whatsapp: f.whatsapp.value.trim(), email: f.email.value.trim(), communaute: f.communaute.value.trim(), chaine: f.chaine.value.trim(), facebook: f.facebook.value.trim(), tiktok: f.tiktok.value.trim() }) }); toast("Réglages enregistrés."); await vueReglages(); }
    catch (e) { for (const [k, m] of Object.entries(e.erreurs || {})) { const err = f.querySelector(`[data-champ=${k}] .err`); if (err) { err.hidden = false; err.textContent = m; } } toast(e.message); }
  };
  await carteIA();
  await carteWA();
}

// Aide par l'IA (fiches de leçon CM1-CM2) : clé Anthropic chiffrée, interrupteur, utilisation des 30 derniers jours
async function carteIA() {
  const zone = $("#carteIA"); if (!zone) return;
  const ia = await api("/api/admin/ia");
  const lecture = ia.superadmin ? "" : "disabled";
  const u = ia.usage;
  // Prix publics de Claude Haiku 5.5 (0,10 $ / 0,50 $ par million de jetons, vérifiés le 20/12/2026) : ordre de grandeur seulement
  const cout = (u.jetonsEntree30 * 0.10 + u.jetonsSortie30 * 0.50) / 1e6;
  zone.innerHTML = `<form class="card" id="fIA" novalidate><h2>Aide par l'IA (fiches de leçon)</h2>
    <p class="small muted" style="margin-bottom:10px">Bouton « Remplir avec l'aide de l'IA » sur les fiches de leçon du CM1 et du CM2, pour les abonnés seulement, ${ia.parJour} propositions par jour et par enseignant. Modèle : ${esc(ia.modele)}.</p>
    ${ia.masterKey ? "" : `<p class="small" style="color:#B3261E;margin-bottom:8px">MASTER_KEY manque dans Cloudflare : la clé ne peut pas être enregistrée.</p>`}
    ${ia.illisible ? `<p class="small" style="color:#B3261E;margin-bottom:8px">La clé enregistrée ne se lit plus (MASTER_KEY a changé) : enregistrez-la de nouveau.</p>` : ""}
    <label class="field" data-champ="cle"><span>Clé de l'API Anthropic</span>
      <input class="input" name="cle" type="password" autocomplete="off" placeholder="${ia.cle ? esc(ia.cle) : "sk-ant-…"}" ${lecture}>
      <small>Créée dans la console Anthropic (console.anthropic.com → API Keys). Elle est chiffrée et n'est jamais réaffichée. Laissez vide pour garder la clé actuelle.</small><small class="err" hidden></small></label>
    <label class="field" data-champ="actif" style="flex-direction:row;align-items:center;gap:8px"><input type="checkbox" name="actif" ${ia.actif ? "checked" : ""} ${lecture}> <span>Aide par l'IA en service</span><small class="err" hidden></small></label>
    <p class="small" style="margin:8px 0">Aujourd'hui : <b>${u.aujourdhui}</b> proposition(s). 30 derniers jours : <b>${u.jours30}</b> proposition(s) pour <b>${u.comptes30}</b> enseignant(s), environ ${cout.toFixed(2).replace(".", ",")} $ (${u.jetonsEntree30 + u.jetonsSortie30} jetons).</p>
    ${ia.superadmin ? `<button class="btn btn-accent btn-sm">Enregistrer</button>` : ""}</form>`;
  $("#fIA").onsubmit = async (ev) => {
    ev.preventDefault(); const f = ev.target;
    f.querySelectorAll(".err").forEach((e) => { e.hidden = true; e.textContent = ""; });
    const corps = { actif: f.actif.checked }; if (f.cle.value.trim()) corps.cle = f.cle.value.trim();
    try { await api("/api/admin/ia", { method: "POST", body: JSON.stringify(corps) }); toast("Aide par l'IA enregistrée."); await carteIA(); }
    catch (e) { for (const [k, m] of Object.entries(e.erreurs || {})) { const err = f.querySelector(`[data-champ=${k}] .err`); if (err) { err.hidden = false; err.textContent = m; } } toast(e.message); }
  };
}

async function carteWA() {
  const zone = $("#carteWA"); if (!zone) return;
  const w = await api("/api/admin/whatsapp");
  const lecture = w.superadmin ? "" : "disabled";
  const nb = (type, statut) => (w.envois30.find((x) => x.type === type && x.statut === statut) || {}).n || 0;
  const champ = (nom, label, val, aide, extra = "") => `<label class="field" data-champ="${nom}"><span>${label}</span><input class="input" name="${nom}" value="${esc(val || "")}" ${extra} ${lecture}><small>${aide}</small><small class="err" hidden></small></label>`;
  zone.innerHTML = `<form class="card" id="fWA" novalidate><h2>Messages WhatsApp automatiques</h2>
    <p class="small muted" style="margin-bottom:10px">Un message de bienvenue à l'inscription et un message de confirmation après chaque paiement, seulement aux enseignants qui l'ont accepté (case à l'inscription ou dans « Mon compte »). Envoi par l'API officielle de WhatsApp (Meta), avec des modèles approuvés par Meta.</p>
    ${w.masterKey ? "" : `<p class="small" style="color:#B3261E;margin-bottom:8px">MASTER_KEY manque dans Cloudflare : le jeton ne peut pas être enregistré.</p>`}
    ${w.illisible ? `<p class="small" style="color:#B3261E;margin-bottom:8px">Le jeton enregistré ne se lit plus (MASTER_KEY a changé) : enregistrez-le de nouveau.</p>` : ""}
    ${champ("numeroId", "Identifiant du numéro (Phone number ID)", w.numeroId, "Dans le tableau de bord Meta : WhatsApp → Configuration de l'API.", 'inputmode="numeric"')}
    <label class="field" data-champ="jeton"><span>Jeton d'accès (utilisateur système)</span>
      <input class="input" name="jeton" type="password" autocomplete="off" placeholder="${w.jeton ? esc(w.jeton) : "EAA…"}" ${lecture}>
      <small>Jeton permanent d'un utilisateur système (Paramètres de l'entreprise → Utilisateurs système). Chiffré, jamais réaffiché. Laissez vide pour garder le jeton actuel.</small><small class="err" hidden></small></label>
    ${champ("modeleInscription", "Modèle « bienvenue » (nom exact)", w.modeles.inscription, "Modèle approuvé par Meta, avec {{1}} = nom de l'enseignant.")}
    ${champ("modeleAbonnement", "Modèle « paiement reçu » (nom exact)", w.modeles.abonnement, "Modèle approuvé par Meta, avec {{1}} = nom, {{2}} = formule payée.")}
    ${champ("modeleFinEssai", "Modèle « essai bientôt fini » (nom exact)", w.modeles.fin_essai || "", "Envoyé 2 jours avant la fin de l'essai, entre 8 h et 19 h, si l'enseignant n'a rien payé. {{1}} = nom. Vide = pas d'envoi.")}
    ${champ("modeleEssaiTermine", "Modèle « essai terminé » (nom exact)", w.modeles.essai_termine || "", "Envoyé une fois, dans les 3 jours après la fin de l'essai, si l'enseignant n'a rien payé. {{1}} = nom. Vide = pas d'envoi.")}
    ${champ("modeleFinParent", "Modèle « suivi parent bientôt fini » (nom exact)", w.modeles.fin_parent || "", "Envoyé aux parents 2 jours avant la fin de leur mois (ou de leur essai), entre 8 h et 19 h, une fois par mois. {{1}} = nom du parent. Vide = pas de rappel.")}
    ${champ("modeleJ1", "Essai, jour 1 : « photographiez votre liste » (nom exact)", w.modeles.j1_liste || "", "Le lendemain de l'inscription, si la classe n'a encore aucun élève. {{1}} = nom. Vide = pas d'envoi.")}
    ${champ("modeleJ3", "Essai, jour 3 : « imprimez votre première fiche » (nom exact)", w.modeles.j3_fiche || "", "3 jours après l'inscription, s'il y a des élèves mais aucune fiche imprimée. {{1}} = nom. Vide = pas d'envoi.")}
    ${champ("modeleJ7", "Essai, jour 7 : milieu de l'essai (nom exact)", w.modeles.j7_milieu || "", "7 jours après l'inscription, s'il n'a rien payé. {{1}} = nom. Vide = pas d'envoi.")}
    ${champ("langue", "Langue des modèles", w.langue, "Code de langue choisi dans Meta pour les modèles, par exemple fr.")}
    <label class="field" data-champ="actif" style="flex-direction:row;align-items:center;gap:8px"><input type="checkbox" name="actif" ${w.actif ? "checked" : ""} ${lecture}> <span>Messages automatiques en service</span><small class="err" hidden></small></label>
    <p class="small" style="margin:8px 0">30 derniers jours : bienvenue <b>${nb("inscription", "envoye")}</b> envoyé(s)${nb("inscription", "echec") ? `, <b style="color:#B3261E">${nb("inscription", "echec")}</b> échec(s)` : ""} ; paiement reçu <b>${nb("abonnement", "envoye")}</b> envoyé(s)${nb("abonnement", "echec") ? `, <b style="color:#B3261E">${nb("abonnement", "echec")}</b> échec(s)` : ""}. Le détail des échecs est dans Journaux → Erreurs.</p>
    ${w.superadmin ? `<button class="btn btn-accent btn-sm">Enregistrer</button>` : ""}</form>
    ${w.superadmin ? `<form class="card" id="fWAtest" novalidate><h2>Envoyer un message de test</h2>
      <label class="field" data-champ="numero"><span>Votre numéro WhatsApp</span><input class="input" name="numero" inputmode="tel" placeholder="07 12 34 56 78"><small class="err" hidden></small></label>
      <label class="field"><span>Modèle</span><select class="input" name="type"><option value="inscription">Bienvenue</option><option value="abonnement">Paiement reçu</option></select></label>
      <button class="btn btn-ghost btn-sm">Envoyer le test</button></form>` : ""}
    ${carteBotHtml(w.bot, lecture)}`;
  const erreursForm = (f, e) => { for (const [k, m] of Object.entries(e.erreurs || {})) { const err = f.querySelector(`[data-champ=${k}] .err`); if (err) { err.hidden = false; err.textContent = m; } } toast(e.message); };
  $("#fWA").onsubmit = async (ev) => {
    ev.preventDefault(); const f = ev.target;
    f.querySelectorAll(".err").forEach((e) => { e.hidden = true; e.textContent = ""; });
    const corps = { actif: f.actif.checked };
    for (const k of ["numeroId", "jeton", "modeleInscription", "modeleAbonnement", "modeleFinEssai", "modeleEssaiTermine", "modeleFinParent", "modeleJ1", "modeleJ3", "modeleJ7", "langue"]) if (f[k].value.trim()) corps[k] = f[k].value.trim();
    try { await api("/api/admin/whatsapp", { method: "POST", body: JSON.stringify(corps) }); toast("Messages WhatsApp enregistrés."); await carteWA(); }
    catch (e) { erreursForm(f, e); }
  };
  $("#fBot").onsubmit = async (ev) => {
    ev.preventDefault(); const f = ev.target;
    f.querySelectorAll(".err").forEach((e) => { e.hidden = true; e.textContent = ""; });
    const corps = { botActif: f.botActif.checked };
    if (f.appSecret.value.trim()) corps.appSecret = f.appSecret.value.replace(/\s+/g, "").toLowerCase();
    if (f.verif.value.trim()) corps.verif = f.verif.value.trim();
    try { await api("/api/admin/whatsapp", { method: "POST", body: JSON.stringify(corps) }); toast("Réponse automatique enregistrée."); await carteWA(); }
    catch (e) { erreursForm(f, e); }
  };
  const champSecret = $("#fBot").appSecret, compte = $("#compteSecret");
  // On ne modifie jamais le champ pendant la frappe (les claviers Android écrivent en plusieurs temps) : la clé est seulement recopiée en dessous, par groupes de 4
  if (champSecret) champSecret.oninput = () => {
    const brut = champSecret.value.replace(/\s+/g, "").toLowerCase();
    const faux = brut.replace(/[0-9a-f]/g, "");
    const groupes = (brut.match(/.{1,4}/g) || []).join(" ");
    compte.innerHTML = brut ? `<span style="font-family:monospace;font-size:1.05em;letter-spacing:1px">${esc(groupes)}</span><br><b style="color:${brut.length === 32 && !faux ? "#1B7F3B" : "#B3261E"}">${brut.length} / 32 caractères</b>`
      + (faux ? ` — caractère(s) impossible(s) : ${esc([...new Set(faux)].join(" "))} (seulement 0 à 9 et a à f)` : brut.length === 32 ? " ✓ Comparez groupe par groupe avec Meta, puis Enregistrez." : "") : "";
  };
  $("#copierAdrWA").onclick = () => navigator.clipboard.writeText(w.bot.adresse).then(() => toast("Adresse copiée."), () => toast(w.bot.adresse));
  $("#voirContactsWA").onclick = () => contactsWA();
  const fa = $("#fWAabo");
  if (fa) fa.onsubmit = async (ev) => {
    ev.preventDefault(); fa.querySelectorAll(".err").forEach((e) => { e.hidden = true; }); $("#resWAabo").textContent = "…";
    try { const r = await api("/api/admin/whatsapp/abonner", { method: "POST", body: JSON.stringify({ waba: fa.waba.value }) });
      $("#resWAabo").innerHTML = `✓ Compte relié. Applications reliées selon Meta : <b>${esc(r.apps.join(", ") || "aucune")}</b>. Réécrivez « FICHÉO » pour tester.`; }
    catch (e) { $("#resWAabo").textContent = ""; erreursForm(fa, e); }
  };
  const fx = $("#fWAexcl");
  if (fx) {
    const majNb = (n) => { $("#nbExclus").innerHTML = `<b>${nombre(n)}</b> numéro(s) exclus de la réponse automatique.`; };
    api("/api/admin/whatsapp/exclus").then((r) => majNb(r.n)).catch(() => { $("#nbExclus").textContent = ""; });
    fx.onsubmit = async (ev) => {
      ev.preventDefault(); fx.querySelectorAll(".err").forEach((e) => { e.hidden = true; }); $("#resWAexcl").textContent = "…";
      let texte = fx.numeros.value;
      if (fx.fichier.files[0]) texte += "\n" + await fx.fichier.files[0].text();
      // Lignes « TEL… : numéro » d'un .vcf, ou tout numéro d'au moins 8 chiffres dans un .csv ou un texte collé
      const nums = [...new Set((texte.match(/\+?[\d][\d\s().-]{6,}\d/g) || []).map((x) => x.replace(/[^\d+]/g, "")).filter((x) => x.replace("+", "").length >= 8))];
      if (!nums.length) { $("#resWAexcl").textContent = ""; return toast("Aucun numéro trouvé."); }
      let reconnus = 0, n = 0;
      try {
        for (let i = 0; i < nums.length; i += 1000) { const r = await api("/api/admin/whatsapp/exclus", { method: "POST", body: JSON.stringify({ numeros: nums.slice(i, i + 1000) }) }); reconnus += r.reconnus; n = r.n; }
        majNb(n); fx.reset(); $("#resWAexcl").textContent = `✓ ${nombre(reconnus)} numéro(s) ajouté(s).`;
      } catch (e) { $("#resWAexcl").textContent = ""; erreursForm(fx, e); }
    };
    $("#viderExclus").onclick = async () => {
      if (!confirm("Effacer toute la liste ? La réponse automatique répondra de nouveau à ces numéros.")) return;
      try { await api("/api/admin/whatsapp/exclus", { method: "DELETE" }); majNb(0); toast("Liste effacée."); } catch (e) { toast(e.message || "Réessayez."); }
    };
  }
  const ft = $("#fWAtest");
  if (ft) ft.onsubmit = async (ev) => {
    ev.preventDefault(); ft.querySelectorAll(".err").forEach((e) => { e.hidden = true; });
    try { await api("/api/admin/whatsapp/tester", { method: "POST", body: JSON.stringify({ numero: ft.numero.value, type: ft.type.value }) }); toast("Message de test envoyé. Regardez votre WhatsApp."); }
    catch (e) { erreursForm(ft, e); }
  };
}

// Réponse automatique WhatsApp (src/wa-bot.js) : réglages, chiffres, contacts
function carteBotHtml(b, lecture) {
  const secret = (nom, label, val, aide) => `<label class="field" data-champ="${nom}"><span>${label}</span><input class="input" name="${nom}" type="password" autocomplete="off" placeholder="${val ? esc(val) : ""}" ${lecture}><small>${aide}</small><small class="err" hidden></small></label>`;
  return `<form class="card" id="fBot" novalidate><h2>Réponse automatique sur WhatsApp</h2>
    <p class="small muted" style="margin-bottom:10px">Quand quelqu'un écrit au numéro WhatsApp de Fichéo, le serveur répond aussitôt : message d'accueil avec le lien d'essai gratuit, puis réponses de l'assistant IA aux questions (${b.iaParJour} par personne et par jour${b.ia ? "" : " ; <b>aide par l'IA hors service : réponse d'attente à la place</b>"}). La personne écrit HUMAIN pour parler à l'équipe : le robot se tait 24 h. STOP arrête les réponses.</p>
    <label class="field"><span>Adresse de rappel (Callback URL) à coller dans Meta</span><input class="input" value="${esc(b.adresse)}" readonly><small>Tableau de bord Meta → WhatsApp → Configuration → Webhook. Puis abonnez le champ « messages ».</small></label>
    <button type="button" class="btn btn-ghost btn-sm" id="copierAdrWA" style="margin-bottom:12px">Copier l'adresse</button>
    ${secret("verif", "Jeton de vérification (Verify token)", b.verif, "Inventez-le (au moins 16 caractères) et collez le même dans Meta. Chiffré, jamais réaffiché.")}
    <label class="field" data-champ="appSecret"><span>Clé secrète de l'app (App Secret)</span>
      <input class="input" name="appSecret" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" maxlength="60" style="font-family:monospace;letter-spacing:1px" placeholder="${b.appSecret ? esc(b.appSecret) : "32 caractères : 0 à 9 et a à f"}" ${lecture}>
      <small id="compteSecret">Meta → Paramètres de l'app → Général → Clé secrète. Vous pouvez la taper à la main : elle s'affiche en clair, recopiée ici par groupes de 4, pour la comparer. Chiffrée une fois enregistrée, jamais réaffichée.</small><small class="err" hidden></small></label>
    <label class="field" data-champ="botActif" style="flex-direction:row;align-items:center;gap:8px"><input type="checkbox" name="botActif" ${b.actif ? "checked" : ""} ${lecture}> <span>Réponse automatique en service</span><small class="err" hidden></small></label>
    <p class="small" style="margin:8px 0">30 derniers jours : <b>${b.contacts30}</b> personne(s) ont écrit (<b>${b.messages30}</b> messages), <b>${b.reponses30}</b> réponse(s) envoyée(s) dont <b>${b.ia30}</b> par l'IA ; <b>${b.inscrits30}</b> ont un compte Fichéo ; <b>${b.humain}</b> attendent l'équipe.</p>
    ${lecture ? "" : `<button class="btn btn-accent btn-sm">Enregistrer</button>`} <button type="button" class="btn btn-ghost btn-sm" id="voirContactsWA">Voir les contacts</button>
    <div id="contactsWA"></div></form>
    ${lecture ? "" : `<form id="fWAabo" class="card" style="margin-top:12px" novalidate><b>Relier le compte WhatsApp à l'application</b>
      <p class="small" style="margin:6px 0">Si le test de Meta arrive dans les Journaux mais pas les vrais messages, le compte WhatsApp Business n'est peut-être pas relié à l'application (doc Meta : POST /{compte}/subscribed_apps).</p>
      <label class="field" data-champ="waba"><span>Identifiant du compte WhatsApp Business</span><input class="input" name="waba" inputmode="numeric" maxlength="25" placeholder="Ex. 1234567890123456">
      <small>WhatsApp Manager → Aperçu du compte, ou Meta for Developers → « ID du compte de messagerie ».</small><small class="err" hidden></small></label>
      <button class="btn btn-accent btn-sm">Relier et vérifier</button> <span id="resWAabo" class="small"></span></form>
    <form id="fWAexcl" class="card" style="margin-top:12px" novalidate><b>Ne jamais répondre à mes contacts</b>
      <p class="small" style="margin:6px 0">Vos amis et votre famille ne recevront plus de réponse automatique. Fichéo ne peut pas lire le répertoire de votre téléphone : exportez-le en fichier, puis choisissez ce fichier ici.<br>
      Contacts de Google : onglet <b>Organiser</b> (ou Corriger et gérer) → <b>Exporter dans un fichier</b> → fichier .vcf dans Téléchargements.<br>
      Un ami reçoit encore le robot ? Touchez « Voir les contacts » plus haut, puis <b>Ne plus jamais répondre</b> sur sa ligne.</p>
      <p class="small" id="nbExclus">…</p>
      <label class="field" data-champ="fichier"><span>Fichier de contacts (.vcf)</span><input class="input" type="file" name="fichier" accept=".vcf,.csv,.txt,text/vcard,text/x-vcard,text/csv,text/plain"><small class="err" hidden></small></label>
      <label class="field" data-champ="numeros"><span>Ou collez des numéros (un par ligne)</span><textarea class="input" name="numeros" rows="3" placeholder="07 12 34 56 78"></textarea><small>Seule une empreinte chiffrée de chaque numéro est gardée, jamais le numéro ni le nom.</small><small class="err" hidden></small></label>
      <button class="btn btn-accent btn-sm">Ajouter ces numéros</button> <button type="button" class="btn btn-ghost btn-sm" id="viderExclus">Tout effacer</button> <span id="resWAexcl" class="small"></span></form>`}`;
}
async function contactsWA() {
  const zone = $("#contactsWA");
  const { contacts } = await api("/api/admin/whatsapp/contacts");
  const d = (t) => new Date(t).toLocaleString("fr-FR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
  const etat = (c) => c.stop ? "a écrit STOP" : c.humain_jusqua > Date.now() ? "<b style='color:#B3261E'>attend l'équipe</b>" : c.compte ? "inscrit" : "prospect";
  zone.innerHTML = contacts.length ? `<div class="defile" style="margin-top:12px"><table class="liste"><thead><tr><th>Personne</th><th>Numéro</th><th>État</th><th>Dernier message</th><th>Messages</th><th></th></tr></thead><tbody>
    ${contacts.map((c) => `<tr><td>${esc(c.nom_compte || c.nom || "—")}</td><td>${c.numero ? `<a href="https://wa.me/${esc(c.numero)}" target="_blank" rel="noopener">+${esc(c.numero)}</a>` : "—"}</td><td>${etat(c)}</td><td>${d(c.dernier_le)}</td><td>${c.nb_messages}</td>
      <td><button type="button" class="btn btn-ghost btn-sm" data-wa="${esc(c.id)}" data-action="${c.humain_jusqua > Date.now() ? "reprendre" : "pause"}">${c.humain_jusqua > Date.now() ? "Relancer le robot" : "Je réponds moi-même"}</button>
      <button type="button" class="btn btn-ghost btn-sm" data-exclure="${esc(c.id)}" data-nom="${esc(c.nom_compte || c.nom || "ce contact")}">Ne plus jamais répondre</button></td></tr>`).join("")}</tbody></table></div>`
    : `<p class="small muted" style="margin-top:12px">Personne n'a encore écrit ces 30 derniers jours.</p>`;
  zone.querySelectorAll("[data-exclure]").forEach((bt) => bt.onclick = async () => {
    if (!confirm(`Ne plus jamais répondre automatiquement à ${bt.dataset.nom} ? (ami, famille…)`)) return;
    try { await api(`/api/admin/whatsapp/contacts/${encodeURIComponent(bt.dataset.exclure)}`, { method: "POST", body: JSON.stringify({ action: "exclure" }) }); toast("C'est noté : le robot ne lui répondra plus."); contactsWA(); }
    catch (e) { toast(e.message); }
  });
  zone.querySelectorAll("[data-wa]").forEach((bt) => bt.onclick = async () => {
    try { await api(`/api/admin/whatsapp/contacts/${encodeURIComponent(bt.dataset.wa)}`, { method: "POST", body: JSON.stringify({ action: bt.dataset.action }) }); toast(bt.dataset.action === "pause" ? "Le robot se tait 24 h pour ce contact." : "Le robot répond de nouveau."); await contactsWA(); }
    catch (e) { toast(e.message); }
  });
}

// ---------- Journaux ----------
const ACTIONS = { "paiement:reglages": "Réglages de paiement", "whatsapp:contact": "Contact WhatsApp (robot en pause ou relancé)", "paiement:test_connexion": "Test de connexion SasPay", "commande:verifier": "Vérification d'un paiement",
  "commande:rembourser": "Paiement marqué remboursé", "utilisateur:jours": "Jours ajoutés", "utilisateur:pays": "Pays changé", "utilisateur:fiches": "Fiches ajoutées", "utilisateur:suspendre": "Compte suspendu", "utilisateur:reactiver": "Compte réactivé",
  "offre:modifier": "Offre modifiée", "reglages:general": "Réglages généraux", "utilisateurs:export": "Export des utilisateurs", "commandes:export": "Export des paiements", "base:sauvegarde": "Sauvegarde téléchargée", "parrainage:reglages": "Règles du parrainage", "ecole:verification": "Vérification d'une école", "ia:reglages": "Aide par l'IA", "whatsapp:reglages": "Messages WhatsApp", "whatsapp:test": "Test WhatsApp" };
async function vueJournaux(params) {
  const onglet = params.get("voir") || "actions";
  const j = await api("/api/admin/journaux");
  const detail = (d) => { try { const o = JSON.parse(d || "null"); return o ? Object.entries(o).map(([k, v]) => `${esc(k)} : ${esc(typeof v === "object" ? JSON.stringify(v) : v)}`).join(" · ") : ""; } catch { return esc(d || ""); } };
  const tables = {
    actions: `<table class="liste"><thead><tr><th>Date</th><th>Admin</th><th>Action</th><th>Détail</th></tr></thead><tbody>${j.actions.length ? j.actions.map((a) =>
      `<tr><td>${dateHeure(a.cree_le)}</td><td>${esc(a.admin_email || "")}</td><td>${esc(ACTIONS[a.action] || a.action)}</td><td class="small">${detail(a.detail)}</td></tr>`).join("") : `<tr><td colspan="4" class="muted">Rien pour l'instant.</td></tr>`}</tbody></table>`,
    webhooks: `<table class="liste"><thead><tr><th>Reçu le</th><th>Mode</th><th>Événement</th><th>Signature</th><th>Résultat</th></tr></thead><tbody>${j.webhooks.length ? j.webhooks.map((w) =>
      `<tr><td>${dateHeure(w.recu_le)}</td><td>${w.mode === "live" ? "Réel" : "Test"}</td><td>${esc(w.evenement || "—")}</td><td>${w.signature_ok ? "✔ valide" : "✘ refusée"}</td><td>${esc(w.resultat || "")}</td></tr>`).join("") : `<tr><td colspan="5" class="muted">Aucun webhook reçu.</td></tr>`}</tbody></table>`,
    erreurs: `<table class="liste"><thead><tr><th>Date</th><th>Lieu</th><th>Message</th></tr></thead><tbody>${j.erreurs.length ? j.erreurs.map((e) =>
      `<tr><td>${dateHeure(e.cree_le)}</td><td>${esc(e.lieu || "")}</td><td class="small">${esc(e.message || "")}</td></tr>`).join("") : `<tr><td colspan="3" class="muted">Aucune erreur. Tant mieux !</td></tr>`}</tbody></table>`,
  };
  main.innerHTML = `<h1>Journaux</h1><p class="muted" style="margin-bottom:12px">Les 100 dernières lignes. Aucun secret n'y est jamais écrit.</p>
    <div class="onglets">${[["actions", "Actions admin"], ["webhooks", "Webhooks"], ["erreurs", "Erreurs"]].map(([k, l]) => `<a class="btn btn-sm ${k === onglet ? "btn-primary" : "btn-ghost"}" href="#/journaux?voir=${k}">${l}</a>`).join("")}</div>
    <div class="defile">${tables[onglet] || tables.actions}</div>`;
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
  const m = location.hash.match(/^#\/(\w+)(?:\/([^?]+))?(?:\?(.*))?$/) || [];
  const tab = m[1] || "vue", sous = m[2] ? decodeURIComponent(m[2]) : null, params = new URLSearchParams(m[3] || "");
  document.querySelectorAll(".side [data-tab]").forEach((a) => a.classList.toggle("on", a.dataset.tab === tab));
  main.innerHTML = '<div class="spinner" aria-label="Chargement"></div>';
  window.scrollTo(0, 0);
  const vues = { vue: vueVue, statistiques: vueStatistiques, utilisateurs: () => (sous ? vueUtilisateur(sous) : vueUtilisateurs(params)), commandes: () => vueCommandes(params),
    ecoles: () => vueEcoles(params), avis: () => vueAvis(params), offres: vueOffres, parrainage: vueParrainage, paiement: vuePaiement, facebook: () => vueFacebook(), ambassadeurs: () => vueAmbassadeurs(), demos: () => vueDemos(), banque: () => vueBanque(), installation: () => vueInstallation(), reglages: vueReglages, journaux: () => vueJournaux(params) };
  try { await (vues[tab] || vueVue)(); }
  catch (e) {
    main.innerHTML = `<div class="alert alert-error">${esc(e.message || "Erreur du serveur. Réessayez dans un instant.")}</div><button class="btn btn-accent" id="reessayer" style="margin-top:12px">Réessayer</button>`;
    document.getElementById("reessayer").onclick = afficher;
  }
}

(async function demarrer() {
  try { moi = await api("/api/admin/moi"); }
  catch (e) {
    if (!e.status) { main.innerHTML = `<div class="alert alert-error">${esc(e.message)}</div><button class="btn btn-accent" id="reessayer" style="margin-top:12px">Réessayer</button>`; document.getElementById("reessayer").onclick = () => location.reload(); return; }
    main.innerHTML = e.status === 401
      ? `<h1>Administration</h1><p style="margin:10px 0 16px">Connectez-vous d'abord avec votre compte Google.</p><a class="btn btn-accent" href="/app/">Se connecter</a>`
      : `<h1>Accès réservé</h1><p style="margin-top:10px">Cet espace est réservé aux administrateurs de Fichéo.</p><a class="btn btn-ghost" href="/app/" style="margin-top:16px">Retour</a>`;
    return;
  }
  window.addEventListener("hashchange", afficher);
  afficher();
  surveillerVentes();
})();

// ---------- Son « caisse » à chaque vente réelle ----------
// Son original fabriqué ici (Web Audio : deux notes de pièce + clic de tiroir), aucun fichier extérieur.
// Le navigateur n'autorise le son qu'après un toucher : le bouton du menu l'active (choix gardé sur cet appareil).
let audioVentes = null;
function sonCaisse() {
  try {
    audioVentes = audioVentes || new (window.AudioContext || window.webkitAudioContext)();
    const a = audioVentes, t = a.currentTime;
    const note = (f, d, dur, vol) => { const o = a.createOscillator(), g = a.createGain(); o.type = "triangle"; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t + d); g.gain.exponentialRampToValueAtTime(vol, t + d + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d + dur);
      o.connect(g).connect(a.destination); o.start(t + d); o.stop(t + d + dur + 0.05); };
    const bruit = a.createBuffer(1, a.sampleRate * 0.06, a.sampleRate), c = bruit.getChannelData(0);
    for (let i = 0; i < c.length; i++) c[i] = (Math.random() * 2 - 1) * (1 - i / c.length);
    const s = a.createBufferSource(), gb = a.createGain(); s.buffer = bruit; gb.gain.value = 0.25; s.connect(gb).connect(a.destination); s.start(t);
    note(1318.5, 0.05, 0.25, 0.35); note(1975.5, 0.16, 0.6, 0.35); note(2637, 0.16, 0.45, 0.12);
  } catch {}
}
function surveillerVentes() {
  const btn = document.getElementById("sonVentes");
  if (!btn) return;
  const actif = () => localStorage.getItem("ficheo:admin:son") === "1";
  const majBtn = () => { btn.textContent = actif() ? "🔔 Son des ventes : activé" : "🔕 Son des ventes : coupé"; btn.classList.toggle("on", actif()); };
  btn.onclick = () => {
    localStorage.setItem("ficheo:admin:son", actif() ? "0" : "1"); majBtn();
    if (actif()) { sonCaisse(); if ("Notification" in window && Notification.permission === "default") Notification.requestPermission().catch(() => {}); toast("Son activé : vous l'entendrez à chaque vente, tant que cette page reste ouverte."); }
  };
  majBtn();
  let derniere = null;
  const verifier = async () => {
    try {
      const { vente } = await api("/api/admin/derniere-vente");
      const id = vente ? vente.id : "";
      if (derniere !== null && id && id !== derniere) {
        const txt = `Nouvelle vente : ${nombre(vente.montant_xof)} F · ${vente.offre_nom}${vente.nom ? " · " + vente.nom : ""}`;
        if (actif()) { sonCaisse(); navigator.vibrate?.([120, 60, 120]); }
        toast("💰 " + txt);
        if (document.hidden && "Notification" in window && Notification.permission === "granted") { try { new Notification("Fichéo 💰", { body: txt, icon: "/logo/ficheo-icone-192.png" }); } catch {} }
      }
      derniere = id;
    } catch {}
  };
  verifier(); setInterval(verifier, 20000);
}
