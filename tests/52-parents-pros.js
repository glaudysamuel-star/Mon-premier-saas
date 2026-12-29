// Espace parents compris dans l'abonnement des professionnels (demande du propriétaire, 28/12/2026) : un enseignant, directeur,
// conseiller ou inspecteur abonné suit ses propres enfants sans payer « Suivi parent » ; sans abonnement, il ne le peut pas après l'essai.
// Comptes dev:3 (enseignant de la classe), dev:4 (enseignant abonné), dev:5 (enseignant sans abonnement), dev:2 (conseiller abonné).
const { chromium } = require("playwright");
const { B, J, sql, suite, session, appel, page } = require("./outils");
const { ok, section, fin } = suite("52-parents-pros");

(async () => {
  const nav = await chromium.launch();
  try {
    const now = Date.now();
    sql("DELETE FROM rate");
    sql("DELETE FROM liens_parents; DELETE FROM codes_parents; DELETE FROM classes WHERE user_id IN ('dev:2','dev:3','dev:4','dev:5')");
    const base = (id, profil, extra) => sql(`UPDATE users SET nom = 'Compte ${id}', whatsapp = '+22507000000${id.slice(-1)}', cgu_at = ${now}, profil = '${profil}', suspendu = 0, pays = 'CI',
      drena = 'Divo', iepp = 'Divo 3', secteur = 'Boudoukou', type_ecole = 'public', parent_jusqua = NULL, abonne_jusqua = NULL, conseiller_jusqua = NULL, essai_fin = ${now - J}${extra ? ", " + extra : ""} WHERE id = '${id}'`);
    const T = await session(3), P = await session(4), N = await session(5), C = await session(2);
    base("dev:3", "enseignant", `essai_fin = ${now + 5 * J}`);
    base("dev:4", "enseignant", `abonne_jusqua = ${now + 60 * J}`);
    base("dev:5", "enseignant");
    base("dev:2", "conseiller", `conseiller_jusqua = ${now + 60 * J}`);

    const data = { classe: "CE1 A", niveau: "CE1", ecole: "EPP Divo 2", annee: "2026-2027",
      eleves: [{ id: "e1", nom: "KONAN Aya", sexe: "F" }, { id: "e2", nom: "BAMBA Issa", sexe: "G" }, { id: "e3", nom: "KONE Ali", sexe: "G" }] };
    await appel(T, "/api/classes/clParPro1", "PUT", { updatedAt: now, data });
    const codes = (await appel(T, "/api/parents/classe/clParPro1/codes", "POST")).j.codes;

    section("Enseignant abonné, conseiller abonné, enseignant sans abonnement");
    const lier = async (S, code) => { const r = await appel(S, "/api/parents/rejoindre", "POST", { code, lien: "pere" }); return r.s; };
    ok(await lier(P, codes.e1) === 200 && await lier(N, codes.e2) === 200 && await lier(C, codes.e3) === 200, "un enseignant ou un conseiller peut ajouter son propre enfant");
    const vue = await appel(T, "/api/parents/classe/clParPro1");
    for (const l of vue.j.liens) await appel(T, `/api/parents/liens/${l.id}/accepter`, "POST");
    const eP = await appel(P, "/api/parents/enfants"), eN = await appel(N, "/api/parents/enfants"), eC = await appel(C, "/api/parents/enfants");
    ok(eP.j.droit === "inclus" && eP.j.pro === true, "enseignant abonné : espace parents compris dans l'abonnement");
    ok(eC.j.droit === "inclus", "conseiller abonné : compris aussi");
    ok(eN.j.droit === null && eN.j.pro === true, "enseignant sans abonnement, essai fini : pas de droit");
    ok((await appel(P, `/api/parents/enfant/${eP.j.enfants[0].id}`)).s === 200, "l'enseignant abonné voit son enfant");
    ok((await appel(N, `/api/parents/enfant/${eN.j.enfants[0].id}`)).s === 402, "l'enseignant sans abonnement doit s'abonner");
    const of = await appel(P, "/api/paiement/offres");
    ok(!of.j.offres.some((o) => o.type === "parent"), "aucune formule « Suivi parent » proposée aux professionnels");

    section("Écran : menu « Mes enfants »");
    const p = await page(nav, "telephone", P);
    await p.goto(B + "/app/"); await p.waitForSelector("#userBtn"); await p.waitForTimeout(800);
    await p.click("#userBtn"); await p.waitForSelector("#menuEnfants:not([hidden])");
    await p.click("#menuEnfants"); await p.waitForSelector("#enfants .alert");
    ok(/Compris dans votre abonnement/.test(await p.textContent("#enfants")) && /KONAN Aya/.test(await p.textContent("#enfants")), "« Mes enfants » : compris dans l'abonnement, l'enfant est listé");
    await p.waitForSelector("#inviterMaitre:not([hidden])");
    const wa = decodeURIComponent(await p.getAttribute("#inviterMaitreWa", "href"));
    ok(/^https:\/\/wa\.me\/\?text=/.test(wa) && /\?p=[A-Za-z0-9]+/.test(wa) && /parent d'un élève/.test(wa), "« Invitez le maître » : message WhatsApp avec le lien personnel");
    await p.click(`a[href^="#/enfant/"]`); await p.waitForSelector("#enfant h1");
    ok(await p.isVisible(`a.back[href="#/mes-enfants"]`), "le retour mène à « Mes enfants », pas aux classes");
  } finally { sql("DELETE FROM liens_parents; DELETE FROM codes_parents; DELETE FROM classes WHERE id = 'clParPro1'"); await nav.close(); fin(); }
})();
