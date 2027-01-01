// Imitation locale de SasPay pour les tests (formes de réponse copiées de l'OpenAPI officielle).
const http = require("http"), crypto = require("crypto");
const PORT = 8790, WORKER = "http://127.0.0.1:8787";
const sessions = {}, txs = {}, journal = [], anthropic = [], graph = [], fb = [], fbReels = {};
const options = { refuseExp: false }; // réglable par /__option?refuse_exp=1 (simule un refus de expires_at)
const env = (data, code = 200) => ({ success: true, data, code });
const err = (message, codeErr, code) => ({ success: false, error: { message, code: codeErr }, code });
const uuid = () => crypto.randomUUID();

function send(res, code, body, headers = {}) {
  res.writeHead(code, { "content-type": "application/json", ...headers }); res.end(JSON.stringify(body));
}
async function webhook(event, tx, secret, mode = "sandbox") {
  const body = JSON.stringify({ event, data: tx ? { id: tx.id, reference: tx.reference, type: "PAIEMENT", status: tx.status, amount: tx.requested_amount,
    fee: "0.00", charged: tx.debited_amount, net_amount: tx.net_amount, fee_charge_mode: "DEDUCTED", currency: "XOF", country: "CI", network: tx.network_code, msisdn: tx.msisdn } : {} });
  const ts = String(Math.floor(Date.now() / 1000));
  const sig = crypto.createHmac("sha256", secret).update(`${ts}.${body}`).digest("hex");
  const r = await fetch(`${WORKER}/api/saspay/webhook/${mode}`, { method: "POST", headers: { "content-type": "application/json", "x-webhook-signature": sig, "x-webhook-timestamp": ts, "x-webhook-event": event }, body });
  return r.status;
}
function payer(s, phone, network, sansLien) {
  const last = phone.slice(-1);
  const status = last === "1" || last === "2" ? "FAILED" : last === "9" ? "PENDING" : "SUCCESS";
  const tx = { id: uuid(), reference: "TXN-" + Date.now(), transaction_type: "PAIEMENT", flow_direction: "INBOUND", description: s.description,
    requested_amount: s.amount, debited_amount: s.amount, net_amount: (Number(s.amount) * 0.975).toFixed(2), currency: "XOF", status,
    network_code: network, country_code: "CI", msisdn: phone, fee_charge_mode: s.fee_charge_mode,
    // Tentatives (champ attempts de GET /transactions/{id}/) : l'échec donne un message, comme dans l'exemple de la doc
    attempts: [{ status, error_code: "", error_message: status === "FAILED" ? "Solde insuffisant" : "" }] };
  txs[tx.id] = tx; if (!(sansLien && status !== "SUCCESS")) s.transaction = tx.id;
  if (status === "SUCCESS") { s.status = "PAID"; s.paid_at = new Date().toISOString(); }
  return tx;
}

http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://127.0.0.1:${PORT}`);
  let body = ""; for await (const c of req) body += c;
  const p = url.pathname, auth = req.headers.authorization || "";
  // Imitation de la publication de Reels sur une Page (doc Meta, Graph API v27.0) : video_reels start/finish, rupload, ?fields=status.
  // Jeton valable = commence par EAA ; « EAAperime… » → code 190 ; une Page qui finit par 9999 refuse (code 200) ; description « REFUS » → refus au finish.
  if (/^\/(graph\/v27\.0|rupload)\//.test(p)) {
    const q = new URLSearchParams(body || ""), jeton = auth.replace(/^(Bearer|OAuth) /, "");
    fb.push({ m: req.method, p, auth: auth.split(" ")[0], params: Object.fromEntries(q), query: Object.fromEntries(url.searchParams), entetes: { offset: req.headers.offset, file_size: req.headers.file_size, longueur: req.headers["content-length"] } });
    if (!jeton.startsWith("EAA")) return send(res, 400, { error: { message: "Invalid OAuth access token.", type: "OAuthException", code: 190 } });
    if (jeton.startsWith("EAAperime")) return send(res, 400, { error: { message: "Error validating access token: Session has expired", type: "OAuthException", code: 190 } });
    // Prolongement du jeton (doc Meta « Get Long-Lived Tokens ») : « EAAuser… » = jeton utilisateur court, « EAAlong… » = prolongé (60 jours),
    // « EAApage… » = jeton de Page (permanent s'il vient d'un jeton prolongé : « EAApageperm… »).
    if (p === "/graph/v27.0/debug_token" && req.method === "GET") {
      const t = url.searchParams.get("input_token") || "";
      const type = /^EAA(user|long)/.test(t) ? "USER" : "PAGE", fin = /^EAA(pageperm|imitation)/.test(t) ? 0 : Math.floor(Date.now() / 1000) + (t.startsWith("EAAlong") ? 5184000 : 3600);
      return send(res, 200, { data: { app_id: "2962468298381804", type, application: "Fichéo", expires_at: fin, is_valid: true, scopes: ["pages_show_list", "pages_manage_posts"] } });
    }
    if (p === "/graph/v27.0/oauth/access_token" && req.method === "GET") {
      const s = url.searchParams;
      if (s.get("grant_type") !== "fb_exchange_token" || s.get("client_id") !== "2962468298381804" || s.get("client_secret") !== "0123456789abcdef0123456789abcdef" || !/^EAAuser/.test(s.get("fb_exchange_token") || ""))
        return send(res, 400, { error: { message: "imitation : échange refusé", type: "OAuthException", code: 101 } });
      return send(res, 200, { access_token: "EAAlong" + "y".repeat(40), token_type: "bearer", expires_in: 5183944 });
    }
    const mr = p.match(/^\/graph\/v27\.0\/(\d+)\/video_reels$/), mu = p.match(/^\/rupload\/video-upload\/v27\.0\/(\d+)$/), mv = p.match(/^\/graph\/v27\.0\/(\d+)$/);
    if (mr && req.method === "POST") {
      if (mr[1].endsWith("9999")) return send(res, 403, { error: { message: "(#200) Requires pages_manage_posts permission", type: "OAuthException", code: 200 } });
      if (q.get("upload_phase") === "start") { const id = String(1e15 + fb.length); fbReels[id] = { etape: "start" }; return send(res, 200, { video_id: id, upload_url: `https://rupload.facebook.com/video-upload/v27.0/${id}` }); }
      if (q.get("upload_phase") === "finish") {
        const v = fbReels[q.get("video_id")];
        if (!v || v.etape !== "envoyee") return send(res, 400, { error: { message: "imitation : vidéo pas envoyée", type: "OAuthException", code: 100 } });
        if (q.get("description") === "REFUS") return send(res, 400, { error: { message: "imitation", type: "OAuthException", code: 1363040 } });
        v.etape = q.get("video_state"); return send(res, 200, { success: true });
      }
    }
    const mvid = p.match(/^\/graph\/v27\.0\/(\d+)\/videos$/);
    if (mvid && req.method === "POST") {
      // Imitation de POST /{page-id}/videos (vidéo du fil d'actualité) : formulaire avec source et description
      if (!/name="source"/.test(body || "") || !/name="description"/.test(body || "")) return send(res, 400, { error: { message: "imitation : formulaire incomplet", code: 100 } });
      fb[fb.length - 1].multipart = { source: /name="source"; filename=/.test(body), titre: /name="title"/.test(body) };
      const id = String(2e15 + fb.length); fbReels[id] = { etape: "PUBLISHED" }; return send(res, 200, { id });
    }
    if (mu && req.method === "POST") {
      const v = fbReels[mu[1]];
      if (!v || !auth.startsWith("OAuth ") || req.headers.offset !== "0" || req.headers.file_size !== req.headers["content-length"]) return send(res, 400, { error: { message: "imitation : envoi mal formé", code: 100 } });
      v.etape = "envoyee"; return send(res, 200, { success: true });
    }
    if (mv && req.method === "GET") {
      if (url.searchParams.get("fields") === "access_token") {
        if (!/^EAA(user|long)/.test(jeton) || mv[1].endsWith("8888")) return send(res, 400, { error: { message: "imitation", type: "OAuthException", code: 100 } });
        return send(res, 200, { access_token: (jeton.startsWith("EAAlong") ? "EAApageperm" : "EAApagecourt") + "z".repeat(40), id: mv[1] });
      }
      if (url.searchParams.get("fields") === "name") return mv[1].endsWith("8888") ? send(res, 400, { error: { message: "Unsupported get request.", type: "GraphMethodException", code: 100 } }) : send(res, 200, { name: "Fichéo (imitation)", id: mv[1] });
      const v = fbReels[mv[1]]; if (!v) return send(res, 404, { error: { message: "imitation", code: 100 } });
      const fini = v.etape === "PUBLISHED";
      return send(res, 200, { status: { video_status: fini ? "ready" : "processing", uploading_phase: { status: "complete" }, processing_phase: { status: fini ? "complete" : "in_progress" }, publishing_phase: { status: fini ? "complete" : "not_started" } }, id: mv[1] });
    }
    return send(res, 404, { error: { message: "imitation : route inconnue", code: 100 } });
  }
  if (!p.startsWith("/anthropic/")) journal.push({ m: req.method, p, auth: auth ? auth.slice(0, 15) + "…" : "", body: body ? JSON.parse(body) : null });

  // Imitation de l'API WhatsApp Cloud (Meta) : POST /graph/v23.0/{numero}/messages. Un numéro qui finit par 9999 est refusé (code 131026).
  // Imitation de POST/GET /graph/v23.0/{WABA}/subscribed_apps (doc Meta) ; un compte qui finit par 9999 est refusé
  const ms = p.match(/^\/graph\/v[\d.]+\/(\d+)\/subscribed_apps$/);
  if (ms) {
    if (ms[1].endsWith("9999")) return send(res, 403, { error: { message: "Your app doesn't have permission to subscribe to this WhatsApp Business Account.", code: 200 } });
    return send(res, 200, req.method === "POST" ? { success: true } : { data: [{ whatsapp_business_api_data: { id: "1234", name: "Fichéo" } }] });
  }
  const mg = p.match(/^\/graph\/(v[\d.]+)\/(\d+)\/messages$/);
  if (mg && req.method === "POST") {
    const b = JSON.parse(body || "{}");
    graph.push({ version: mg[1], numero: mg[2], auth: auth.slice(0, 12), to: b.to, type: b.type, modele: b.template?.name, langue: b.template?.language?.code, params: (b.template?.components?.[0]?.parameters || []).map((x) => x.text), produit: b.messaging_product, texte: b.text?.body, statut: b.status, messageId: b.message_id, recipient: b.recipient });
    if (!auth.startsWith("Bearer EAA")) return send(res, 401, { error: { message: "imitation", type: "OAuthException", code: 190 } });
    if (b.status === "read") return send(res, 200, { success: true });
    if (/9999$/.test(b.to || "")) return send(res, 400, { error: { message: "imitation", type: "OAuthException", code: 131026 } });
    if (/8888$/.test(b.to || "")) return send(res, 403, { error: { message: "(#10) Application does not have permission for this action", type: "OAuthException", code: 10, error_data: { details: "<b>Numéro</b> non lié" } } });
    return send(res, 200, { messaging_product: "whatsapp", contacts: [{ input: b.to, wa_id: b.to }], messages: [{ id: "wamid.imitation" + graph.length }] });
  }
  // Imitation de l'API Anthropic (aide par l'IA) : POST /anthropic/v1/messages. La leçon décide du cas :
  // « REFUS » → stop_reason refusal ; « PANNE » → 500 ; « CLE » → 401 ; sinon une fiche valide (avec un champ trop long pour tester la coupe).
  if (p === "/anthropic/v1/messages" && req.method === "POST") {
    const b = JSON.parse(body || "{}"), msg = String(b.messages?.[0]?.content || "");
    const cle = String(req.headers["x-api-key"] || auth.replace(/^Bearer /, "")); // le kit officiel envoie la clé en « Authorization: Bearer »
    anthropic.push({ cle: cle.slice(0, 12), version: req.headers["anthropic-version"] || "", model: b.model, format: b.output_config?.format?.type, thinking: b.thinking?.type, msg, effort: b.output_config?.effort, cache: !!(b.system || [])[0]?.cache_control, systeme: Array.isArray(b.system) ? b.system.map((x) => x.text).join("\n").slice(-1500) : "" });
    const erreur = (code, type) => send(res, code, { type: "error", error: { type, message: "imitation" } });
    if (!cle.startsWith("sk-ant-")) return erreur(401, "authentication_error");
    if (/CLE/.test(msg)) return erreur(401, "authentication_error");
    if (/PANNE/.test(msg)) return erreur(500, "api_error");
    const usage = { input_tokens: 900, output_tokens: 1200 };
    const base = { id: "msg_" + uuid().replace(/-/g, "").slice(0, 20), type: "message", role: "assistant", model: b.model, stop_sequence: null, usage };
    // Photo d'une liste d'élèves : l'image décide du cas (« PANNE » encodé → 500, image courte → illisible, sinon 4 noms dont un doublon et un vide)
    const img = Array.isArray(b.messages?.[0]?.content) ? b.messages[0].content.find((x) => x.type === "image") : null;
    if (img) {
      anthropic.at(-1).image = { type: img.source?.type, media: img.source?.media_type, taille: (img.source?.data || "").length };
      if ((img.source?.data || "").startsWith("/9j/UEFOTk")) return erreur(500, "api_error");
      const liste = (img.source?.data || "").length < 200 ? { lisible: false, eleves: [] }
        : { lisible: true, eleves: [{ nom: "1. KOUADIO Marie", sexe: "F" }, { nom: "KONAN Paul", sexe: "G" }, { nom: "KONAN Paul", sexe: "G" }, { nom: "", sexe: "" }, { nom: "TRAORÉ Awa <b>", sexe: "" }] };
      return send(res, 200, { ...base, content: [{ type: "text", text: JSON.stringify(liste) }], stop_reason: "end_turn" });
    }
    if (/REFUS/.test(msg)) return send(res, 200, { ...base, content: [{ type: "text", text: "Je ne peux pas." }], stop_reason: "refusal", stop_details: { category: "general_harms" } });
    // Assistant de support (pas de format JSON imposé) : répond d'après la dernière question
    if (!b.output_config?.format) {
      const q = String(b.messages?.at(-1)?.content || ""), sys = (b.system || []).map((x) => x.text).join("\n");
      if (/SUPPORT-REFUS/.test(q)) return send(res, 200, { ...base, content: [{ type: "text", text: "" }], stop_reason: "refusal", stop_details: { category: "general_harms" } });
      if (/SUPPORT-PANNE/.test(q)) return erreur(500, "api_error");
      const essai = (sys.match(/Accès : ([^\n]*)/) || [])[1] || "";
      return send(res, 200, { ...base, content: [{ type: "text", text: `**Bonjour** ! Réponse d'imitation à : ${q.slice(0, 60)}. Échanges : ${b.messages.length}. ${essai}` }], stop_reason: "end_turn" });
    }
    // Plan de session et fiche de réflexion (même route) : la forme dépend du modèle annoncé dans la demande
    const rendre = (o) => send(res, 200, { ...base, content: [{ type: "text", text: JSON.stringify(o) }], stop_reason: "end_turn" });
    if (/^Modèle : plan de session hebdomadaire/.test(msg))
      return rendre({ objectif_mois: "Objectif du mois proposé", objectif_semaine: "Objectif de la semaine proposé", jours: [1, 2, 3, 4].map((j) => ({ seances: [1, 2].map((si) => ({ objectif: `Compter jusqu'à 20 (jour ${j}, séance ${si})`, activites: "Comptage avec des bâtonnets.\nÉchanges.", strategie: "Travail en groupes", materiel: "Bâtonnets", duree: "30 min" })) })) });
    if (/^Modèle : plan de session par groupes/.test(msg))
      return rendre({ groupes: [{ objectif_mois: "Mois proposé 1", objectif_semaine: "Semaine proposée 1" }, { objectif_mois: "Mois proposé 2", objectif_semaine: "Semaine proposée 2" }], jours: [1, 2, 3].map((j) => ({ lignes: [0, 1, 2].map((li) => ({ objectif: `Lire des syllabes (jour ${j}, ligne ${li})`, activites: "Lecture de cartes-syllabes.", strategie: "En petits groupes", materiel: "Cartes" })) })) }); // 3 jours sur 4 : le serveur complète
    // Fiche de lecture CI-CP (Sénégal, src/lecture-sn.js) : mots, phrases et dictées (un mot trop long et une balise pour tester le nettoyage)
    if (/^Modèle : fiche de lecture CI-CP/.test(msg))
      return rendre({ question: "Que fait Tata au marché ?", mots: ["to-ma-te", "pa-té", "ta-ta", "x".repeat(80), "<b>"], phrases: ["Tata a une tomate.", "Toto a un pâté."],
        dictee_syllabes: ["ta", "to", "ti"], dictee_mots: ["tomate", "tata"], texte: "Tata va au marché. Elle a une tomate." });
    if (/^Modèle : fiche de réflexion/.test(msg)) {
      const cles = [...msg.matchAll(/clé ([A-Za-z0-9_-]+)/g)].map((m) => m[1]);
      return rendre({ rubriques: [...cles.map((cle) => ({ cle, aspects_positifs: "Proposé par l'IA", aspects_a_ameliorer: "Les élèves ont manqué de temps pour la recherche.", suggestions: "Donner un temps de recherche plus long et passer dans les rangs." })),
        { cle: "inconnue", aspects_positifs: "x", aspects_a_ameliorer: "x", suggestions: "x" }] });
    }
    const fiche = {
      habiletes: [{ habilete: "Identifier", contenu: "les parties du corps humain" }, { habilete: "Nommer", contenu: "la tête, le tronc et les membres" }, { habilete: "", contenu: "" }],
      competence: "Traiter une situation relative au corps humain", theme: "Le corps humain", seance_nom: "Les parties du corps humain", titre: "",
      situation: "Pendant la récréation, Awa se blesse au genou. Ses camarades veulent savoir comment s'appelle chaque partie du corps. " + "x".repeat(2000),
      deroulement: [
        { phase: "Présentation – Rappel", activites_enseignant: "Quelles parties de la plante connaissez-vous ?", strategie: "TC", activites_eleves: "Les racines, la tige, les feuilles." },
        { phase: "Développement – Analyse", activites_enseignant: "Observez la planche.\nQue voyez-vous ?", strategie: "TG", activites_eleves: "Un corps humain.", illustration: { type: "numeration", donnees: "6745" } },
        { phase: "", activites_enseignant: "", strategie: "", activites_eleves: "", illustration: { type: "pirate", donnees: "<script>" } },
        { phase: "Évaluation", activites_enseignant: "Complétez le schéma.", strategie: "TI", activites_eleves: "Les élèves complètent." },
      ],
    };
    return send(res, 200, { ...base, content: [{ type: "thinking", thinking: "", signature: "x" }, { type: "text", text: JSON.stringify(fiche) }], stop_reason: "end_turn" });
  }

  // Contrôle des tests
  if (p === "/__anthropic") return send(res, 200, anthropic);
  if (p === "/__graph") return send(res, 200, graph);
  if (p === "/__facebook") return send(res, 200, fb);
  if (p === "/__journal") return send(res, 200, journal);
  if (p === "/__option") { options.refuseExp = url.searchParams.get("refuse_exp") === "1"; return send(res, 200, options); }
  if (p === "/__payer") { const s = sessions[url.searchParams.get("s")]; const tx = payer(s, url.searchParams.get("phone"), url.searchParams.get("network") || "wave_ci", url.searchParams.get("sanslien") === "1");
    if (url.searchParams.get("webhook")) tx.webhook = await webhook("transaction." + (tx.status === "SUCCESS" ? "success" : "failed"), tx, url.searchParams.get("webhook"));
    return send(res, 200, tx); }
  if (p === "/__webhook") { const tx = txs[url.searchParams.get("tx")]; return send(res, 200, { status: await webhook(url.searchParams.get("event"), tx, url.searchParams.get("secret")) }); }
  if (p === "/__expirer") { sessions[url.searchParams.get("s")].status = "EXPIRED"; return send(res, 200, {}); }

  // Page de paiement hébergée (simplifiée) : ?phone=…&network=…
  const ck = p.match(/^\/checkout\/(.+)$/);
  if (ck) {
    const s = Object.values(sessions).find((x) => x.slug === decodeURIComponent(ck[1]));
    if (!s) return send(res, 404, {});
    const phone = url.searchParams.get("phone");
    if (!phone) { res.writeHead(200, { "content-type": "text/html; charset=utf-8" }); return res.end(`<!doctype html><title>SasPay (imitation)</title><h1>Payer ${s.amount} ${s.currency}</h1><p id="desc">${s.description}</p>`); }
    const tx = payer(s, phone, url.searchParams.get("network") || "wave_ci");
    // Comme SasPay : retour automatique seulement après un succès
    if (tx.status === "SUCCESS" && s.return_url) { res.writeHead(302, { location: s.return_url }); return res.end(); }
    res.writeHead(200, { "content-type": "text/html; charset=utf-8" }); return res.end(`<!doctype html><h1 id="etat">${tx.status}</h1><button>Réessayer</button>`);
  }

  if (!p.startsWith("/api/v1/")) return send(res, 404, {});
  if (!/^Bearer sk_test_/.test(auth)) return send(res, 401, err("Clé API invalide.", "authentication_failed", 401));
  const r = p.slice(7);
  if (req.method === "POST" && r === "/checkout-sessions/") {
    if (options.refuseExp && JSON.parse(body || "{}").expires_at) return send(res, 422, err("expires_at invalide.", "validation_error", 422));
    const b = JSON.parse(body);
    const manque = ["amount", "currency", "customer_email", "customer_name"].filter((k) => !b[k]);
    if (manque.length) return send(res, 400, { success: false, error: Object.fromEntries(manque.map((k) => [k, ["Ce champ est obligatoire."]])), code: 400 });
    if (!/^\d+\.\d{2}$/.test(b.amount)) return send(res, 400, { success: false, error: { amount: ["Format décimal attendu."] }, code: 400 });
    const id = uuid(), slug = crypto.randomBytes(12).toString("base64");
    sessions[id] = { id, slug, checkout_url: `http://127.0.0.1:${PORT}/checkout/${encodeURIComponent(slug)}`, ...b, status: "PENDING", transaction: null, paid_at: null, created_at: new Date().toISOString() };
    return send(res, 201, env(sessions[id], 201));
  }
  let m;
  if ((m = r.match(/^\/checkout-sessions\/([^/]+)\/status\/$/))) {
    const s = sessions[m[1]]; if (!s) return send(res, 404, err("Introuvable.", "not_found", 404));
    const tx = s.transaction && txs[s.transaction];
    return send(res, 200, env({ id: s.id, slug: s.slug, status: s.status, transaction_id: tx ? tx.id : null, transaction_status: tx ? tx.status : null, transaction_reference: tx ? tx.reference : null }));
  }
  if ((m = r.match(/^\/payments\/([^/]+)\/verify\/$/))) { const tx = txs[m[1]]; return tx ? send(res, 200, env({ message: "Payment transaction fetched successfully", ...tx, network_code: undefined })) : send(res, 404, err("Transaction introuvable.", "not_found", 404)); }
  if ((m = r.match(/^\/transactions\/([^/]+)\/invoice\/$/))) {
    const tx = txs[m[1]]; if (!tx) return send(res, 404, {});
    if (tx.status !== "SUCCESS") return send(res, 409, err("Pas encore réussie.", "not_success", 409));
    res.writeHead(200, { "content-type": "application/pdf" }); return res.end("%PDF-1.4\n% facture imitation " + tx.reference + "\n%%EOF");
  }
  if ((m = r.match(/^\/transactions\/([^/]+)\/$/))) { const tx = txs[m[1]]; return tx ? send(res, 200, env(tx)) : send(res, 404, {}); }
  if (r === "/pricing/my-rates/") return send(res, 200, env([
    { country_code: "CI", network_code: "wave_ci", network_name: "Wave CI", payin: { available: true, otp_required: false } },
    { country_code: "CI", network_code: "orange_ci", network_name: "Orange Money CI", payin: { available: true, otp_required: true } },
    { country_code: "BJ", network_code: "mtn_bj", network_name: "MTN MoMo Benin", payin: { available: true } }]));
  send(res, 404, err("Introuvable.", "not_found", 404));
}).listen(PORT, "127.0.0.1", () => console.log("mock SasPay sur", PORT));
