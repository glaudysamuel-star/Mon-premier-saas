// Fichéo — assistant d'aide (#/aide).
// Les questions partent au serveur (/api/support), qui interroge l'IA avec la clé gardée côté serveur.
// La conversation reste seulement dans cet onglet (sessionStorage) : le serveur ne la garde pas.
"use strict";

const CLE_AIDE = "ficheo-aide";
const SUGGESTIONS_AIDE = ["Comment créer ma classe ?", "Comment imprimer une fiche ?", "Comment payer l’abonnement ?", "Comment remplir une fiche de leçon avec l’IA ?"];

function lireAide() { try { const m = JSON.parse(sessionStorage.getItem(CLE_AIDE) || "[]"); return Array.isArray(m) ? m.slice(-12) : []; } catch { return []; } }
function garderAide(m) { try { sessionStorage.setItem(CLE_AIDE, JSON.stringify(m.slice(-12))); } catch { /* stockage plein : on continue sans */ } }

async function renderAide() {
  setView(`<a href="#/compte" class="btn btn-text back">${ic("back")} Mon compte</a>
    <div class="page-head"><div><h1>Poser une question</h1><p class="muted">L’assistant Fichéo répond à vos questions sur l’application.</p></div></div>
    <div id="aideZone"><div class="spinner" aria-label="Chargement"></div></div>`);
  const zone = $("#aideZone");
  const wa = (txt) => `<a class="btn btn-block wa" href="${waLien("Bonjour Fichéo, j'ai besoin d'aide.")}" target="_blank" rel="noopener" style="margin-top:12px">${ic("wa")} ${txt}</a>`;
  if (!navigator.onLine) { zone.innerHTML = `<div class="card"><p>Connectez-vous à internet pour poser une question.</p>${wa("Écrire sur WhatsApp")}</div>`; return; }
  let etat;
  try { etat = await api("/api/support"); }
  catch { zone.innerHTML = `<div class="card"><p>L’assistant ne répond pas pour le moment. Réessayez plus tard.</p>${wa("Écrire sur WhatsApp")}</div>`; return; }
  if (!zone.isConnected) return;
  if (!etat.actif) { zone.innerHTML = `<div class="card"><p>L’assistant n’est pas disponible pour le moment. L’équipe Fichéo vous répond sur WhatsApp.</p>${wa("Écrire sur WhatsApp")}</div>`; return; }

  let messages = lireAide(), restantes = etat.restantes, attente = false;
  zone.innerHTML = `<div class="aide-fil" id="aideFil" aria-live="polite"></div>
    <form class="aide-saisie card" id="aideForm" novalidate>
      <label class="sr-only" for="aideQ">Votre question</label>
      <textarea class="input" id="aideQ" rows="2" maxlength="1000" placeholder="Écrivez votre question…"></textarea>
      <div class="aide-pied"><small class="muted" id="aideReste"></small><button class="btn btn-accent btn-sm" type="submit" id="aideEnvoi">Envoyer</button></div>
    </form>
    <p class="muted small" style="margin:6px 4px 0">L’assistant peut se tromper. Pour un paiement ou un problème de compte, écrivez-nous sur WhatsApp. La conversation n’est pas gardée par Fichéo.</p>
    <button class="btn btn-text btn-sm" type="button" id="aideNouvelle" style="margin-top:4px">Nouvelle conversation</button>
    ${wa("Parler à l’équipe sur WhatsApp")}`;
  const fil = $("#aideFil"), q = $("#aideQ"), envoi = $("#aideEnvoi");
  const dessiner = () => {
    fil.innerHTML = (messages.length ? "" : `<div class="aide-msg aide-ia"><p>Bonjour ! Je suis l’assistant Fichéo. Posez-moi votre question sur l’application.</p>
        <div class="aide-sugg">${SUGGESTIONS_AIDE.map((s) => `<button type="button" class="aide-chip" data-q="${esc(s)}">${esc(s)}</button>`).join("")}</div></div>`)
      + messages.map((m) => `<div class="aide-msg ${m.role === "user" ? "aide-moi" : "aide-ia"}">${esc(m.texte).split(/\n{2,}/).map((p) => `<p>${p.replace(/\n/g, "<br>")}</p>`).join("")}</div>`).join("")
      + (attente ? `<div class="aide-msg aide-ia aide-attente"><span></span><span></span><span></span><span class="sr-only">L’assistant écrit…</span></div>` : "");
    $("#aideReste").textContent = restantes > 0 ? `${restantes} question${restantes > 1 ? "s" : ""} restante${restantes > 1 ? "s" : ""} aujourd’hui` : "Plus de question aujourd’hui : revenez demain.";
    envoi.disabled = attente || restantes <= 0; q.disabled = restantes <= 0;
    fil.querySelectorAll("[data-q]").forEach((b) => { b.onclick = () => { q.value = b.dataset.q; envoyer(); }; });
    fil.lastElementChild?.scrollIntoView({ block: "end", behavior: "smooth" });
  };
  const envoyer = async () => {
    const texte = q.value.trim();
    if (!texte || attente || restantes <= 0) return;
    if (!navigator.onLine) { toast("Pas de connexion internet. Réessayez quand le réseau revient."); return; }
    // On garde au plus 12 messages, en commençant par une question
    let histo = [...messages, { role: "user", texte }].slice(-11);
    while (histo.length && histo[0].role !== "user") histo.shift();
    messages = histo; attente = true; q.value = ""; dessiner();
    try {
      const r = await api("/api/support", { method: "POST", body: JSON.stringify({ messages }) });
      messages.push({ role: "assistant", texte: r.reponse }); restantes = r.restantes;
    } catch (e) {
      messages.pop(); q.value = texte; // la question revient dans la case pour réessayer
      if (e.data && typeof e.data.restantes === "number") restantes = e.data.restantes;
      toast(e.data?.error || "L’assistant n’a pas répondu. Réessayez dans un instant.");
    }
    attente = false; garderAide(messages); dessiner();
  };
  $("#aideForm").addEventListener("submit", (e) => { e.preventDefault(); envoyer(); });
  q.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey && !matchMedia("(pointer:coarse)").matches) { e.preventDefault(); envoyer(); } });
  $("#aideNouvelle").onclick = () => { messages = []; garderAide(messages); dessiner(); q.focus(); };
  dessiner();
}
