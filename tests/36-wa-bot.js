// Réponse automatique WhatsApp (src/wa-bot.js) : vérification de l'adresse par Meta, signature X-Hub-Signature-256 sur le corps brut,
// accueil avec le lien d'essai, réponse de l'IA, HUMAIN (pause 24 h), STOP, doublons, messages anciens, non-texte, réglages masqués, contacts de l'admin.
// Imitations de Meta et d'Anthropic : tests/mock-saspay.js. Compte dev:1 (super-admin). Ne dépend d'aucun autre test.
const crypto = require("crypto");
const { B, M, sleep, sql, suite, session, appel, remiseAZero } = require("./outils");
const { ok, section, fin } = suite("36-wa-bot");

const JETON = "EAAimitationlocale" + "X".repeat(40) + "WXYZ";
const APP_SECRET = "0123456789abcdef0123456789abcdef"; // clé de TEST, uniquement pour l'imitation locale
const VERIF = "verif_locale_1234567890";
let debut = 0; // l'imitation garde les envois des autres tests : on ne regarde que ceux de ce test
const envois = async () => (await (await fetch(M + "/__graph")).json()).slice(debut);
let n = 0;
const notif = (from, texte, o = {}) => ({ object: "whatsapp_business_account", entry: [{ id: "WABA", changes: [{ field: "messages", value: {
  messaging_product: "whatsapp", metadata: { display_phone_number: "2250565107155", phone_number_id: o.numeroId || "123456789012345" },
  contacts: [{ profile: { name: o.nom || "Awa TRAORE" }, wa_id: from }],
  messages: [{ from, id: o.id || "wamid.test" + ++n, timestamp: String(Math.floor((o.ts || Date.now()) / 1000)), type: o.type || "text", ...(o.type && o.type !== "text" ? {} : { text: { body: texte } }) }] } }] }] });
const poster = (corps, secret = APP_SECRET, sig) => {
  const brut = JSON.stringify(corps);
  const s = sig ?? "sha256=" + crypto.createHmac("sha256", secret).update(brut).digest("hex");
  return fetch(B + "/api/whatsapp/webhook", { method: "POST", headers: { "content-type": "application/json", "x-hub-signature-256": s }, body: brut });
};
const textes = async (to) => (await envois()).filter((g) => g.type === "text" && (g.to === to || g.recipient === to)).map((g) => g.texte);

(async () => {
  remiseAZero();
  sql("DELETE FROM reglages WHERE cle LIKE 'wa.%' OR cle LIKE 'ia.%'"); sql("DELETE FROM wa_contacts"); sql("DELETE FROM wa_messages_recus"); sql("DELETE FROM wa_questions");
  const A = await session(1);
  debut = (await envois()).length;

  section("Réglages (super-admin)");
  let r = await appel(A, "/api/admin/whatsapp");
  ok(r.s === 200 && r.j.bot && r.j.bot.actif === false && r.j.bot.adresse.endsWith("/api/whatsapp/webhook"), "hors service, adresse de rappel affichée");
  r = await appel(A, "/api/admin/whatsapp", "POST", { appSecret: "pas-hexa", verif: "court" });
  ok(r.s === 400 && r.j.erreurs.appSecret && r.j.erreurs.verif, "clé secrète et jeton de vérification vérifiés par le serveur");
  ok((await appel(A, "/api/admin/whatsapp", "POST", { botActif: true })).s === 400, "mise en service refusée sans réglages");
  r = await appel(A, "/api/admin/whatsapp", "POST", { numeroId: "123456789012345", jeton: JETON, appSecret: APP_SECRET, verif: VERIF, botActif: true });
  ok(r.s === 200, "réglages enregistrés, réponse automatique en service");
  r = await appel(A, "/api/admin/whatsapp");
  ok(r.j.bot.actif && r.j.bot.appSecret === "••••cdef" && !r.t.includes(APP_SECRET) && !r.t.includes(VERIF), "clé secrète et jeton jamais renvoyés en clair");
  ok(!sql("SELECT valeur FROM reglages WHERE cle = 'wa.app_secret'")[0].valeur.includes("0123456789abcdef"), "clé secrète chiffrée dans la base");

  section("Vérification de l'adresse par Meta (GET)");
  let g = await fetch(`${B}/api/whatsapp/webhook?hub.mode=subscribe&hub.verify_token=${VERIF}&hub.challenge=1158201444`);
  ok(g.status === 200 && (await g.text()) === "1158201444", "bon jeton : le défi est renvoyé tel quel");
  g = await fetch(`${B}/api/whatsapp/webhook?hub.mode=subscribe&hub.verify_token=mauvais&hub.challenge=1158201444`);
  ok(g.status === 403, "mauvais jeton : refusé");

  section("Signature");
  ok((await poster(notif("2250707070707", "Bonjour"), "ffffffffffffffffffffffffffffffff")).status === 401, "mauvaise signature : refusé (401)");
  ok((await poster(notif("2250707070707", "Bonjour"), APP_SECRET, "")).status === 401, "sans signature : refusé");
  await sleep(300);
  ok((await textes("2250707070707")).length === 0 && sql("SELECT COUNT(*) n FROM wa_contacts")[0].n === 0, "rien n'est envoyé ni noté");

  section("Accueil et lien d'essai");
  r = await poster(notif("2250707070707", "FICHÉO"));
  await sleep(600);
  let t = await textes("2250707070707");
  ok(r.status === 200 && t.length === 1 && /Bonjour Awa/.test(t[0]) && /utm_source=whatsapp/.test(t[0]) && /HUMAIN/.test(t[0]), "« FICHÉO » : accueil avec le prénom, le lien d'essai et HUMAIN");
  ok((await envois()).some((x) => x.statut === "read"), "message marqué comme lu");
  const id1 = "wamid.doublon";
  await poster(notif("2250707070707", "Bonjour", { id: id1 })); await poster(notif("2250707070707", "Bonjour", { id: id1 })); await sleep(600);
  ok((await textes("2250707070707")).length === 2, "même notification reçue deux fois : une seule réponse");

  section("Questions : assistant IA");
  await poster(notif("2250707070707", "Comment imprimer ma fiche ?")); await sleep(600);
  t = await textes("2250707070707");
  ok(/Merci pour votre message/.test(t.at(-1)), "IA hors service : réponse d'attente avec le lien");
  ok((await appel(A, "/api/admin/ia", "POST", { cle: "sk-ant-api03-imitation-locale-" + "A".repeat(24) + "WXYZ", actif: true })).s === 200, "aide par l'IA en service");
  await poster(notif("2250707070707", "Comment imprimer ma fiche ?")); await sleep(1200);
  t = await textes("2250707070707");
  ok(/Réponse d'imitation à : Comment imprimer/.test(t.at(-1)) && !/\*\*/.test(t.at(-1)) && /Réponse automatique/.test(t.at(-1)), "réponse de l'IA (sans markdown), avec la mention « réponse automatique »");
  ok(sql("SELECT COUNT(*) n FROM wa_questions")[0].n === 1, "question comptée (quota)");
  await poster(notif("2250505050505", "Combien coûte Fichéo ?", { nom: "Paul" })); await sleep(1200);
  t = await textes("2250505050505");
  ok(t.length === 2 && /Bonjour Paul/.test(t[0]) && /Réponse d'imitation/.test(t[1]), "première écriture par une question : accueil puis réponse");

  section("HUMAIN, STOP, non-texte, ancien message, autre numéro");
  await poster(notif("2250707070707", "Je veux parler à un humain")); await sleep(500);
  t = await textes("2250707070707");
  ok(/membre de l'équipe/.test(t.at(-1)) && sql("SELECT humain_jusqua h FROM wa_contacts WHERE id = '2250707070707'")[0].h > Date.now(), "HUMAIN : l'équipe prend la main");
  const avant = t.length;
  await poster(notif("2250707070707", "Vous êtes là ?")); await sleep(500);
  ok((await textes("2250707070707")).length === avant, "pendant la pause : le robot se tait");
  r = await appel(A, "/api/admin/whatsapp/contacts/2250707070707", "POST", { action: "reprendre" });
  ok(r.s === 200 && sql("SELECT humain_jusqua h FROM wa_contacts WHERE id = '2250707070707'")[0].h === null, "l'admin relance le robot");
  await poster(notif("2250707070707", "", { type: "audio" })); await sleep(500);
  ok(/seulement les messages écrits/.test((await textes("2250707070707")).at(-1)), "message vocal : explication");
  await poster(notif("2250707070707", "STOP")); await sleep(500);
  ok(/plus de réponses automatiques/.test((await textes("2250707070707")).at(-1)), "STOP : confirmation");
  const apresStop = (await textes("2250707070707")).length;
  await poster(notif("2250707070707", "Une question ?")); await sleep(500);
  ok((await textes("2250707070707")).length === apresStop, "après STOP : plus de réponse");
  await poster(notif("2250303030303", "Bonjour", { ts: Date.now() - 8 * 3600_000 })); await sleep(500);
  ok((await textes("2250303030303")).length === 0, "message de plus de 6 h (notification en retard) : pas de réponse");
  await poster(notif("2250404040404", "Bonjour", { numeroId: "999" })); await sleep(500);
  ok((await textes("2250404040404")).length === 0, "message pour un autre numéro : ignoré");
  ok(sql("SELECT COUNT(*) n FROM erreurs WHERE lieu = 'whatsapp:bot' AND message LIKE '%attend 123456789012345%'")[0].n >= 1, "… et noté pour l'admin (identifiant reçu et attendu)");
  ok((await poster({ object: "whatsapp_business_account", entry: [{ changes: [{ field: "messages", value: { statuses: [{ id: "x", status: "delivered" }] } }] }] })).status === 200, "accusé de réception : 200, rien à faire");

  section("Relier le compte WhatsApp Business à l'app (subscribed_apps)");
  {
    sql("DELETE FROM rate");
    const ok1 = await appel(A, "/api/admin/whatsapp/abonner", "POST", { waba: "1234567890123456" });
    ok(ok1.s === 200 && ok1.j.apps.includes("Fichéo"), "compte relié, l'app est listée");
    const ko = await appel(A, "/api/admin/whatsapp/abonner", "POST", { waba: "1234569999" });
    ok(ko.s === 400 && /Meta a refusé/.test(ko.j.error), "refus de Meta expliqué");
    const mal = await appel(A, "/api/admin/whatsapp/abonner", "POST", { waba: "abc" });
    ok(mal.s === 400 && mal.j.erreurs.waba, "identifiant invalide refusé");
  }

  section("Ne jamais répondre aux contacts du propriétaire");
  {
    sql("DELETE FROM rate"); sql("DELETE FROM wa_exclus");
    const vcf = "BEGIN:VCARD\nFN:Ami\nTEL;CELL:07 11 22 33 44\nEND:VCARD\nBEGIN:VCARD\nFN:Cousin\nTEL:+225 05 99 88 77 66\nEND:VCARD";
    const nums = vcf.match(/\+?[\d][\d\s().-]{6,}\d/g).map((x) => x.replace(/[^\d+]/g, ""));
    const ajout = await appel(A, "/api/admin/whatsapp/exclus", "POST", { numeros: [...nums, "1234"] });
    ok(ajout.s === 200 && ajout.j.reconnus === 2 && ajout.j.n === 2, "2 numéros du fichier de contacts ajoutés (un numéro trop court ignoré)");
    ok(!sql("SELECT empreinte FROM wa_exclus").some((x) => /0711223344|2250711223344/.test(x.empreinte)), "seule une empreinte est gardée, pas le numéro");
    const avant = (await envois()).length;
    await poster(notif("2250711223344", "Salut mon frère")); await poster(notif("2250599887766", "Bonjour"));
    await new Promise((r) => setTimeout(r, 800));
    ok((await envois()).length === avant, "un ami qui écrit ne reçoit aucune réponse automatique (pas même « lu »)");
    ok(!sql("SELECT id FROM wa_contacts WHERE id IN ('2250711223344','2250599887766')").length, "aucune trace de l'ami dans les contacts");
    await poster(notif("2250700000099", "Bonjour")); await new Promise((r) => setTimeout(r, 800));
    ok((await textes("2250700000099")).length >= 1, "un enseignant inconnu reçoit toujours la réponse");
    await appel(A, "/api/admin/whatsapp/exclus", "POST", { numeros: ["+225 47 11 22 33"] }); // ancien numéro à 8 chiffres
    await poster(notif("2250747112233", "Coucou")); await new Promise((r) => setTimeout(r, 800));
    ok(!(await textes("2250747112233")).length, "ancien numéro à 8 chiffres : reconnu sous sa forme à 10 chiffres");
    ok((await appel(A, "/api/admin/whatsapp/contacts/2250700000099", "POST", { action: "exclure" })).s === 200, "« Ne plus jamais répondre » depuis la liste des contacts");
    const nb = (await textes("2250700000099")).length;
    await poster(notif("2250700000099", "Encore moi")); await new Promise((r) => setTimeout(r, 800));
    ok((await textes("2250700000099")).length === nb && !sql("SELECT id FROM wa_contacts WHERE id = '2250700000099'").length, "ce contact ne reçoit plus rien et sa fiche est effacée");
    ok((await appel(A, "/api/admin/whatsapp/exclus", "DELETE")).j.n === 0 && (await appel(A, "/api/admin/whatsapp/exclus")).j.n === 0, "« Tout effacer » vide la liste");
  }

  section("Contacts (admin) et vie privée");
  r = await appel(A, "/api/admin/whatsapp/contacts");
  ok(r.s === 200 && r.j.contacts.length >= 2 && r.j.contacts.some((c) => c.numero === "2250505050505" && c.nom === "Paul"), "liste des contacts (prospects) pour l'admin");
  ok(!JSON.stringify(sql("SELECT * FROM wa_contacts")).includes("imprimer"), "le texte des messages n'est pas gardé");
  r = await appel(A, "/api/admin/whatsapp");
  ok(r.j.bot.contacts30 >= 2 && r.j.bot.ia30 === 2, "chiffres des 30 jours");
  sql("UPDATE wa_contacts SET dernier_le = 0");
  sql("DELETE FROM reglages WHERE cle LIKE 'wa.%' OR cle LIKE 'ia.%'"); sql("DELETE FROM wa_contacts"); sql("DELETE FROM wa_messages_recus"); sql("DELETE FROM wa_questions"); sql("DELETE FROM wa_exclus");
  fin();
})().catch((e) => { console.error(e); process.exit(1); });
