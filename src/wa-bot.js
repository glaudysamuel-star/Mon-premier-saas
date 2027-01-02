// Fichéo — réponse automatique sur WhatsApp (demande du propriétaire, 22/12/2026).
// Un enseignant écrit au numéro WhatsApp de Fichéo : le serveur reçoit le message (webhook de l'API Cloud de Meta) et répond aussitôt.
// Documentation officielle lue le 22/12/2026 (developers.facebook.com) :
// - vérification de l'adresse : GET avec hub.mode = "subscribe", hub.verify_token (choisi dans le tableau de bord Meta), hub.challenge à renvoyer tel quel ;
// - chaque notification : POST, en-tête X-Hub-Signature-256 = "sha256=" + HMAC-SHA256 du corps brut avec la clé secrète de l'app (App Secret) ;
// - corps : object "whatsapp_business_account", entry[].changes[] avec field "messages" ; value.contacts[].profile.name, value.messages[]
//   (from, from_user_id, id, timestamp en secondes, type, text.body) ; les accusés (value.statuses[]) sont ignorés ;
// - répondre 200 vite : Meta renvoie la notification jusqu'à 7 jours sinon, et peut l'envoyer deux fois (on dédoublonne par messages[].id) ;
// - message libre (non modèle) permis seulement dans les 24 h qui suivent un message de la personne : on ne répond qu'à un message récent ;
//   envoi : POST /{ID du numéro}/messages { messaging_product, recipient_type: "individual", to, type: "text", text: { body, preview_url } } (4096 caractères au plus) ;
//   lu : POST /{ID du numéro}/messages { messaging_product, status: "read", message_id }.
// Réglages de l'admin : wa.bot.actif, wa.app_secret (chiffré), wa.webhook_verif (chiffré), plus ceux de src/whatsapp.js (numéro, jeton).
// Vie privée : le texte des messages n'est pas gardé ; seulement le contact (numéro, nom WhatsApp), les dates et des compteurs.
import { lireReglages, lireSecret } from "./secrets.js";
import { configWhatsapp, WA_VERSION } from "./whatsapp.js";
import { repondreSupport, WHATSAPP_SUPPORT } from "./support.js";
import { ErreurIA } from "./ia.js";

export const BOT_IA_PAR_JOUR = 10;        // réponses de l'IA par contact et par jour
export const BOT_IA_TOTAL_JOUR = 300;     // au plus pour tout Fichéo, par jour (coût)
const FRAICHEUR_MS = 6 * 3600_000;        // on ne répond pas à un message plus vieux (notification renvoyée en retard)
const PAUSE_HUMAIN_MS = 24 * 3600_000;    // après « HUMAIN » : l'équipe répond elle-même, le robot se tait

const base = (env) => (env.DEV_LOGIN === "1" ? env.WHATSAPP_TEST_BASE || "http://127.0.0.1:8790/graph" : "https://graph.facebook.com");
const sansAccents = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const jour = (t = Date.now()) => new Date(t).toISOString().slice(0, 10);

export async function configBot(env, reglages = null) {
  const r = reglages || (await lireReglages(env));
  return { actif: r["wa.bot.actif"] === "1", appSecret: await lireSecret(env, r, "wa.app_secret"), verif: await lireSecret(env, r, "wa.webhook_verif"),
    iaActive: r["ia.actif"] === "1", cleIA: await lireSecret(env, r, "ia.anthropic.cle") };
}

// Signature Meta : « sha256=<hex> », HMAC-SHA256 du corps brut avec l'App Secret. Comparaison en temps constant (crypto.subtle.verify).
export async function signatureMetaValide(secret, corpsBrut, entete) {
  const m = /^sha256=([0-9a-fA-F]{64})$/.exec(String(entete || ""));
  if (!secret || !m) return false;
  const cle = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
  return crypto.subtle.verify("HMAC", cle, Uint8Array.from(m[1].toLowerCase().match(/../g), (h) => parseInt(h, 16)), new Uint8Array(corpsBrut));
}

async function poster(env, cfg, corps) {
  const r = await fetch(`${base(env)}/${WA_VERSION}/${encodeURIComponent(cfg.numeroId)}/messages`, {
    method: "POST", headers: { "content-type": "application/json", authorization: "Bearer " + cfg.jeton }, body: JSON.stringify(corps), signal: AbortSignal.timeout(10_000) });
  if (!r.ok) { const j = await r.json().catch(() => ({})); const e = new Error("whatsapp"); e.status = r.status; e.code = j?.error?.code ?? ""; throw e; }
}
// Destinataire : le numéro (« from ») ou, si la personne a un nom d'utilisateur sans numéro visible, son identifiant (« recipient »)
const dest = (c) => (c.numero ? { to: c.numero } : { recipient: c.id });
export const envoyerTexte = (env, cfg, c, texte) =>
  poster(env, cfg, { messaging_product: "whatsapp", recipient_type: "individual", ...dest(c), type: "text", text: { body: String(texte).slice(0, 4096), preview_url: true } });
const marquerLu = (env, cfg, messageId) => poster(env, cfg, { messaging_product: "whatsapp", status: "read", message_id: messageId }).catch(() => {});

// Textes envoyés (simples, pour un téléphone)
export const textes = {
  accueil: (nom, lien) => `Bonjour${nom ? " " + nom : ""} 👋 Merci d'avoir écrit à Fichéo !

Fichéo prépare vos fiches PNAPAS, vos fiches de leçon toutes prêtes, vos notes et vos bulletins, sur votre téléphone, même sans connexion.

👉 Essai gratuit de 14 jours : ${lien}

Une question ? Écrivez-la ici, je vous réponds tout de suite.
Pour parler à une personne de l'équipe, écrivez HUMAIN.`,
  humain: `D'accord 👍 Un membre de l'équipe Fichéo vous répond ici dès que possible (en général dans la journée). Vous pouvez déjà écrire votre question.`,
  stop: `C'est noté : vous ne recevrez plus de réponses automatiques. Pour recommencer, écrivez FICHÉO.`,
  nonTexte: `Je lis seulement les messages écrits 🙂 Écrivez votre question, ou HUMAIN pour parler à une personne de l'équipe.`,
  repli: (lien) => `Merci pour votre message 🙏 Un membre de l'équipe Fichéo vous répond ici dès que possible.\n\n👉 Pour essayer Fichéo gratuitement : ${lien}`,
  quota: `Vous avez posé beaucoup de questions aujourd'hui 🙂 Un membre de l'équipe vous répondra ici. Vous pouvez aussi écrire HUMAIN.`,
  piedIA: `\n\n(Réponse automatique. Pour parler à une personne, écrivez HUMAIN.)`,
};

// Ce que la personne a écrit : mot-clé reconnu ou question
export function intention(texte) {
  const t = sansAccents(texte).replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
  if (!t) return "vide";
  if (/^(stop|arret|arreter|desabonner|ne plus recevoir)$/.test(t)) return "stop";
  if (/\b(humain|une personne|un conseiller|parler a quelqu un|appelez moi|appeler)\b/.test(t)) return "humain";
  if (/^((bonjour|bonsoir|salut|hello) )?(ficheo|fiche o|le lien|lien)( (svp|stp|s il vous plait|merci))?$/.test(t)) return "accueil";
  if (/^(bonjour|bonsoir|salut|hello|bjr|bsr|cc|coucou|allo)( [a-z]+)?$/.test(t)) return "accueil";
  return "question";
}

// Numéros exclus (répertoire du propriétaire) : forme de Meta (indicatif + numéro, chiffres seuls), empreinte SHA-256
// 07 12 34 56 78 → 2250712345678 ; +225…, 00225… → 225…
// Anciens numéros ivoiriens à 8 chiffres (avant 2021 : « 07 07 07 07 » ou « +225 07 07 07 07 ») : WhatsApp les voit avec
// 01, 05 ou 07 devant ; on exclut les trois formes (et le Burkina, +226, pour 8 chiffres sans indicatif)
export function numerosWaExclus(v) {
  let d = String(v ?? "").replace(/[^\d+]/g, ""), intl = false;
  if (d.startsWith("+")) { d = d.slice(1); intl = true; } else if (d.startsWith("00")) { d = d.slice(2); intl = true; }
  d = d.replace(/\D/g, "");
  if (!intl && /^0\d{9}$/.test(d)) d = "225" + d;
  const ancien = !intl && /^\d{8}$/.test(d) ? d : /^225\d{8}$/.test(d) ? d.slice(3) : null;
  if (ancien) return [...["01", "05", "07"].map((p) => "225" + p + ancien), "225" + ancien, ...(intl ? [] : ["226" + ancien])];
  return /^\d{11,15}$/.test(d) ? [d] : [];
}
export async function empreinteWa(n) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("wa-exclu:" + n));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
}

// Numéro reçu (ex. 2250565107155) → numéro enregistré dans Fichéo (+2250565107155)
const versLocal = (n) => (/^225\d{10}$/.test(n || "") ? "+" + n : null);

// Traite une notification déjà vérifiée. Ne lance jamais d'erreur (Meta doit recevoir 200).
export async function traiterNotification(env, corps, { origine, noterErreur, contexteCompte }) {
  if (!corps || corps.object !== "whatsapp_business_account" || !Array.isArray(corps.entry)) return;
  const reg = await lireReglages(env);
  const bot = await configBot(env, reg), cfg = await configWhatsapp(env, reg);
  const aDesMessages = corps.entry.some((e) => (e && e.changes || []).some((c) => c && c.field === "messages" && c.value && Array.isArray(c.value.messages)));
  if (!bot.actif || !cfg.jeton || !cfg.numeroId) {
    if (aDesMessages) await noterErreur(env, "whatsapp:bot", !bot.actif ? "message reçu, mais la réponse automatique est hors service (case à cocher dans l'admin)" : "message reçu, mais l'identifiant du numéro ou le jeton manque");
    return;
  }
  const lien = `${origine}/?utm_source=whatsapp&utm_medium=reponse_auto&utm_campaign=bot`;
  for (const entree of corps.entry.slice(0, 20)) for (const ch of (entree && Array.isArray(entree.changes) ? entree.changes : []).slice(0, 20)) {
    const v = ch && ch.field === "messages" && ch.value;
    if (!v || !Array.isArray(v.messages)) continue; // accusés de réception (statuses) et autres champs : rien à faire
    if (v.metadata && v.metadata.phone_number_id && String(v.metadata.phone_number_id) !== cfg.numeroId) { // autre numéro : noté pour l'admin (ces identifiants ne sont pas secrets)
      await noterErreur(env, "whatsapp:bot", `message reçu pour le numéro d'identifiant ${String(v.metadata.phone_number_id).slice(0, 30)}, mais l'admin attend ${cfg.numeroId} : vérifiez « Identifiant du numéro »`);
      continue;
    }
    for (const m of v.messages.slice(0, 20)) {
      try { await traiterMessage(env, cfg, bot, m, v.contacts || [], lien, contexteCompte); }
      catch (e) { await noterErreur(env, "whatsapp:bot", e && e.status ? `${e.status} ${e.code || ""}` : e); }
    }
  }
}

const noterErreurBot = (env, msg) => env.DB.prepare(`INSERT INTO erreurs (lieu, message, cree_le) VALUES ('whatsapp:bot', ?, ?)`).bind(msg, Date.now()).run().catch(() => {});

async function traiterMessage(env, cfg, bot, m, contacts, lien, contexteCompte) {
  const now = Date.now();
  const numero = /^\d{6,20}$/.test(String(m && m.from || "")) ? String(m.from) : null;
  const id = numero || String(m && m.from_user_id || "").slice(0, 100);
  const msgId = String(m && m.id || "").slice(0, 200);
  if (!id || !msgId) return;
  // Numéro du répertoire du propriétaire (amis, famille) : aucune réponse, aucune trace, message laissé « non lu »
  if (await env.DB.prepare(`SELECT 1 FROM wa_exclus WHERE empreinte = ?`).bind(await empreinteWa(numero || id)).first()) return;
  // Une seule fois par message (Meta peut renvoyer la même notification)
  const neuf = await env.DB.prepare(`INSERT OR IGNORE INTO wa_messages_recus (message_id, recu_le) VALUES (?, ?)`).bind(msgId, now).run();
  if (!neuf.meta || neuf.meta.changes !== 1) return;
  const ts = Number(m.timestamp) * 1000;
  const contact = contacts.find((c) => c && (c.wa_id === numero || c.user_id === m.from_user_id)) || contacts[0] || {};
  const nomWa = String(contact.profile && contact.profile.name || "").replace(/[\u0000-\u001F\u007F<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, 60);
  const compte = numero ? await env.DB.prepare(`SELECT id FROM users WHERE whatsapp = ?`).bind(versLocal(numero) || "-").first() : null;
  await env.DB.prepare(`INSERT INTO wa_contacts (id, numero, nom, user_id, premier_le, dernier_le, nb_messages) VALUES (?1, ?2, ?3, ?4, ?5, ?5, 1)
    ON CONFLICT(id) DO UPDATE SET nom = COALESCE(NULLIF(?3, ''), nom), numero = COALESCE(?2, numero), user_id = COALESCE(?4, user_id), dernier_le = ?5, nb_messages = nb_messages + 1`)
    .bind(id, numero, nomWa, compte ? compte.id : null, now).run();
  const c = await env.DB.prepare(`SELECT * FROM wa_contacts WHERE id = ?`).bind(id).first();
  if (!Number.isFinite(ts) || now - ts > FRAICHEUR_MS) { await noterErreurBot(env, "message trop ancien (plus de 6 h) : pas de réponse"); return; } // trop ancien : la fenêtre de 24 h est peut-être fermée, et la réponse n'aurait plus de sens
  await marquerLu(env, cfg, msgId);

  const prenom = nomWa.split(" ")[0] || "";
  const envoyer = async (texte, type) => {
    await envoyerTexte(env, cfg, c, texte);
    await env.DB.prepare(`UPDATE wa_contacts SET nb_reponses = nb_reponses + 1, derniere_reponse = ? WHERE id = ?`).bind(type, id).run();
  };
  const texte = m.type === "text" && m.text ? String(m.text.body || "").slice(0, 2000) : "";
  const quoi = m.type === "text" ? intention(texte) : m.type === "button" || m.type === "interactive" ? "accueil" : "autre";

  if (quoi === "stop") { await env.DB.prepare(`UPDATE wa_contacts SET stop = 1 WHERE id = ?`).bind(id).run(); return envoyer(textes.stop, "stop"); }
  if (c.stop) { if (quoi !== "accueil") return; await env.DB.prepare(`UPDATE wa_contacts SET stop = 0 WHERE id = ?`).bind(id).run(); }
  if (quoi === "humain") { await env.DB.prepare(`UPDATE wa_contacts SET humain_jusqua = ? WHERE id = ?`).bind(now + PAUSE_HUMAIN_MS, id).run(); return envoyer(textes.humain, "humain"); }
  if (c.humain_jusqua && c.humain_jusqua > now) return; // l'équipe a la main
  if (quoi === "accueil" || !c.accueilli) {
    await env.DB.prepare(`UPDATE wa_contacts SET accueilli = 1 WHERE id = ?`).bind(id).run();
    await envoyer(textes.accueil(prenom, lien), "accueil");
    if (quoi === "accueil" || quoi === "vide") return;
  }
  if (quoi === "autre" || quoi === "vide") return envoyer(textes.nonTexte, "non_texte");

  // Question : l'assistant IA répond (mêmes connaissances que dans l'application), dans les limites du jour
  if (!bot.iaActive || !bot.cleIA) return envoyer(textes.repli(lien), "repli");
  const j = jour(now);
  const n = await env.DB.prepare(`SELECT COUNT(*) AS n, SUM(CASE WHEN contact_id = ? THEN 1 ELSE 0 END) AS moi FROM wa_questions WHERE jour = ?`).bind(id, j).first();
  if ((n.moi || 0) >= BOT_IA_PAR_JOUR || (n.n || 0) >= BOT_IA_TOTAL_JOUR) return envoyer(textes.quota, "quota");
  const contexte = (compte && (await contexteCompte(compte.id))) ||
    `Cette personne écrit sur WhatsApp et n'a pas encore de compte Fichéo (ou pas avec ce numéro). Lien pour s'inscrire et commencer l'essai gratuit de 14 jours : ${lien}`;
  try {
    const { reponse, usage } = await repondreSupport(env, bot.cleIA, `Canal : WhatsApp (réponds en 2 à 5 phrases).\n${contexte}`, [{ role: "user", content: texte }]);
    await env.DB.prepare(`INSERT INTO wa_questions (contact_id, jour, jetons_entree, jetons_sortie, cree_le) VALUES (?, ?, ?, ?, ?)`).bind(id, j, usage.entree, usage.sortie, now).run();
    return envoyer(reponse.slice(0, 3900) + textes.piedIA, "ia");
  } catch (e) {
    if (!(e instanceof ErreurIA)) throw e;
    return envoyer(textes.repli(lien), "repli");
  }
}

// Route publique du webhook : GET (vérification par Meta) et POST (notifications signées)
export async function routeWebhookWhatsapp(req, env, ctx, { url, json, limite, ipDe, noterErreur, contexteCompte }) {
  if (req.method === "GET") {
    const bot = await configBot(env);
    const mode = url.searchParams.get("hub.mode"), jeton = url.searchParams.get("hub.verify_token") || "", defi = url.searchParams.get("hub.challenge") || "";
    if (mode === "subscribe" && bot.verif && jeton === bot.verif && /^[0-9A-Za-z_-]{1,200}$/.test(defi))
      return new Response(defi, { status: 200, headers: { "content-type": "text/plain; charset=utf-8" } });
    return json({ error: "Vérification refusée." }, 403);
  }
  if (req.method !== "POST") return json({ error: "Méthode non permise." }, 405);
  if (!(await limite(env, "wawh:" + ipDe(req), 600, 600_000))) return json({ error: "Trop de requêtes." }, 429);
  const bot = await configBot(env);
  if (!bot.appSecret) { await noterErreur(env, "whatsapp:webhook", "message reçu de Meta, mais la clé secrète de l'app manque dans l'admin"); return json({ error: "Webhook non configuré." }, 503); }
  const brut = await req.arrayBuffer();
  if (brut.byteLength > 3_000_000) return json({ error: "Trop volumineux." }, 413);
  if (!(await signatureMetaValide(bot.appSecret, brut, req.headers.get("x-hub-signature-256")))) {
    await noterErreur(env, "whatsapp:webhook", "signature invalide");
    return json({ error: "Signature invalide." }, 401);
  }
  let corps = null;
  try { corps = JSON.parse(new TextDecoder().decode(brut)); } catch { return json({ ok: true }); }
  const travail = traiterNotification(env, corps, { origine: url.origin, noterErreur, contexteCompte }).catch((e) => noterErreur(env, "whatsapp:bot", e));
  if (ctx && ctx.waitUntil) ctx.waitUntil(travail); else await travail;
  return json({ ok: true });
}
