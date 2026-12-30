// Fichéo — ambassadeurs de la marque dans chaque pays (demande du propriétaire, 29/12/2026).
// Règle choisie par le propriétaire : l'ambassadeur reçoit 20 % des abonnements payés par SES filleuls (enseignants inscrits
// avec son lien de parrainage, table « parrainages »), pendant 24 mois à partir de l'inscription de chaque filleul.
// - Seuls les paiements réels confirmés comptent (commandes.statut = 'payee', mode 'live'), à partir du jour où le compte
//   est nommé ambassadeur. Une commande remboursée (statut 'remboursee') sort du calcul toute seule : si elle avait déjà été
//   versée, le reste à verser baisse d'autant.
// - Le calcul est automatique ; le versement est fait par le propriétaire (Wave, Mobile Money…) puis noté « versé » ici :
//   un retrait SasPay demande une IP de serveur autorisée, que Cloudflare Workers n'a pas (voir DECISIONS.md).
// - Un ambassadeur retiré garde ce qu'il a gagné jusqu'au retrait (« fin ») ; les paiements suivants ne comptent plus.
// - Condition pour être nommé (demande du propriétaire, 29/12/2026) : avoir payé l'abonnement annuel de Fichéo (« Année scolaire »,
//   ou l'ancienne offre « 1 an »), en paiement réel confirmé.
// - Seul le super-administrateur nomme un ambassadeur et note un versement. C'est le serveur qui calcule tout.

export const TAUX_DEFAUT = 20;
export const DUREE_JOURS = 730; // 24 mois
export const SEUIL_XOF = 5000;
export const CONCOURS_FIN = Date.UTC(2027, 0, 3, 0, 0, 0); // 2 janvier 2027 à minuit (heure d'Abidjan et de Dakar, GMT)  // « à verser » à partir de ce montant (évite les petits envois)
const MOYENS = ["wave", "orange", "mtn", "moov", "airtel", "autre"];

export function schemaAmbassadeurs(db) {
  return [
    db.prepare(`CREATE TABLE IF NOT EXISTS ambassadeurs (user_id TEXT PRIMARY KEY, taux INTEGER NOT NULL, debut INTEGER NOT NULL,
      actif INTEGER NOT NULL DEFAULT 1, fin INTEGER, par TEXT NOT NULL, cree_le INTEGER NOT NULL)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS versements_ambassadeurs (id TEXT PRIMARY KEY, ambassadeur_id TEXT NOT NULL, montant_xof INTEGER NOT NULL,
      moyen TEXT NOT NULL, reference TEXT, par TEXT NOT NULL, cree_le INTEGER NOT NULL)`),
    db.prepare(`CREATE INDEX IF NOT EXISTS versements_ambassadeurs_amb ON versements_ambassadeurs(ambassadeur_id, cree_le)`),
  ];
}

const nomCourt = (n) => { const m = String(n || "").trim().split(/\s+/); return m.length > 1 ? `${m[0]} ${m[1][0]}.` : m[0] || "Un collègue"; };
const debutMois = (now) => { const d = new Date(now); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1); };

// Tout ce qui revient à un ambassadeur, calculé à partir des commandes payées de ses filleuls
export async function bilanAmbassadeur(env, amb, now = Date.now()) {
  const [com, ver, fil] = await env.DB.batch([
    env.DB.prepare(`SELECT c.id, c.offre_nom, c.montant_xof, c.payee_le, c.user_id, u.nom FROM commandes c
        JOIN parrainages p ON p.filleul_id = c.user_id LEFT JOIN users u ON u.id = c.user_id
        WHERE p.parrain_id = ? AND c.statut = 'payee' AND c.mode = 'live' AND c.payee_le >= ? AND c.payee_le < COALESCE(?, 9e15) AND c.payee_le < p.inscrit_le + ?
        ORDER BY c.payee_le DESC`).bind(amb.user_id, amb.debut, amb.fin ?? null, DUREE_JOURS * 86_400_000),
    env.DB.prepare(`SELECT id, montant_xof, moyen, reference, cree_le FROM versements_ambassadeurs WHERE ambassadeur_id = ? ORDER BY cree_le DESC`).bind(amb.user_id),
    env.DB.prepare(`SELECT COUNT(*) AS n FROM parrainages WHERE parrain_id = ?`).bind(amb.user_id),
  ]);
  const part = (m) => Math.floor((m * amb.taux) / 100);
  const lignes = com.results.map((c) => ({ date: c.payee_le, offre: c.offre_nom, montant: c.montant_xof, part: part(c.montant_xof), filleul: nomCourt(c.nom) }));
  const gagne = lignes.reduce((s, l) => s + l.part, 0);
  const verse = ver.results.reduce((s, v) => s + v.montant_xof, 0);
  const dm = debutMois(now);
  return {
    taux: amb.taux, dureeMois: DUREE_JOURS / 365 * 12, debut: amb.debut, actif: !!amb.actif, seuil: SEUIL_XOF,
    filleuls: fil.results[0]?.n || 0, abonnes: new Set(com.results.map((c) => c.user_id)).size,
    gagne, ceMois: lignes.filter((l) => l.date >= dm).reduce((s, l) => s + l.part, 0), verse, reste: gagne - verse,
    lignes: lignes.slice(0, 100), versements: ver.results.map((v) => ({ id: v.id, montant: v.montant_xof, moyen: v.moyen, reference: v.reference, date: v.cree_le })),
  };
}

// Dernier abonnement annuel payé (paiement réel) : condition pour être nommé ambassadeur
export async function abonnementAnnuel(env, userId) {
  return env.DB.prepare(`SELECT id, offre_nom, payee_le FROM commandes WHERE user_id = ? AND statut = 'payee' AND mode = 'live'
      AND (type = 'annee_scolaire' OR offre_id IN ('annee', 'an')) ORDER BY payee_le DESC LIMIT 1`).bind(userId).first();
}

export async function estAmbassadeur(env, userId) {
  return !!(await env.DB.prepare(`SELECT 1 AS x FROM ambassadeurs WHERE user_id = ? AND actif = 1`).bind(userId).first());
}

export async function routesAmbassadeurs({ req, env, user, path, method, json, journal, estSuperAdmin, limite, tropDeTentatives }) {
  // L'ambassadeur voit son propre bilan (jamais celui d'un autre)
  if (path === "/api/me/ambassadeur" && method === "GET") {
    const amb = await env.DB.prepare(`SELECT * FROM ambassadeurs WHERE user_id = ? AND actif = 1`).bind(user.id).first();
    if (!amb || user.suspendu) return json({ ambassadeur: false });
    const b = await bilanAmbassadeur(env, amb);
    return json({ ambassadeur: true, pays: user.pays || "CI", ...b });
  }

  if (!path.startsWith("/api/admin/ambassadeurs")) return null;
  // (l'appelant a déjà vérifié le rôle administrateur et limité les écritures)
  const lire = async () => req.json().catch(() => ({}));
  const refuserSiPasSuper = () => (estSuperAdmin(user) ? null : json({ error: "Réservé au super-administrateur." }, 403));

  // Concours « ambassadeur » (demande du propriétaire, 30/12/2026) : jusqu'au 2 janvier 2027 à minuit, l'enseignant qui a le plus
  // de collègues abonnés par son lien dans son pays est choisi. Classement par pays, calculé ici : un collègue compte comme abonné
  // si son paiement réel est confirmé (commande 'payee', mode 'live') avant la fin, et que le lien n'a pas été annulé (remboursement,
  // même numéro…). Égalité : le plus d'inscrits par le lien, puis le premier arrivé à ce nombre. Le pays est celui du compte du parrain.
  if (path === "/api/admin/ambassadeurs/concours" && method === "GET") {
    const fin = CONCOURS_FIN, now = Date.now();
    const { results } = await env.DB.prepare(`SELECT p.parrain_id AS id, COALESCE(u.nom, u.name) AS nom, u.whatsapp, COALESCE(u.pays, 'CI') AS pays, u.suspendu,
        COUNT(*) AS inscrits,
        SUM(CASE WHEN p.statut IN ('recompense', 'attente', 'plafond') AND c.statut = 'payee' AND c.mode = 'live' AND c.payee_le < ?1 THEN 1 ELSE 0 END) AS abonnes,
        MAX(CASE WHEN p.statut IN ('recompense', 'attente', 'plafond') AND c.statut = 'payee' AND c.mode = 'live' AND c.payee_le < ?1 THEN c.payee_le END) AS dernier
      FROM parrainages p LEFT JOIN users u ON u.id = p.parrain_id LEFT JOIN commandes c ON c.id = p.commande_id
      WHERE p.inscrit_le < ?1 GROUP BY p.parrain_id`).bind(fin).all();
    const annuels = new Set();
    for (const r of results) if (r.abonnes > 0 && (await abonnementAnnuel(env, r.id))) annuels.add(r.id);
    const pays = {};
    for (const r of results) {
      if (r.suspendu) continue;
      (pays[r.pays] ||= []).push({ id: r.id, nom: r.nom, whatsapp: r.whatsapp, inscrits: r.inscrits, abonnes: r.abonnes || 0, annuel: annuels.has(r.id), dernier: r.dernier || null });
    }
    for (const k of Object.keys(pays)) pays[k] = pays[k].sort((a, b) => b.abonnes - a.abonnes || b.inscrits - a.inscrits || (a.dernier || Infinity) - (b.dernier || Infinity)).slice(0, 10);
    return json({ fin, termine: now >= fin, pays });
  }

  if (path === "/api/admin/ambassadeurs" && method === "GET") {
    const { results } = await env.DB.prepare(`SELECT a.*, u.nom, u.email, u.whatsapp, u.pays FROM ambassadeurs a LEFT JOIN users u ON u.id = a.user_id ORDER BY a.cree_le`).all();
    const liste = [];
    for (const a of results) {
      const b = await bilanAmbassadeur(env, a);
      const an = await abonnementAnnuel(env, a.user_id);
      liste.push({ id: a.user_id, nom: a.nom, email: a.email, whatsapp: a.whatsapp, pays: a.pays || "CI", annuel: an ? an.payee_le : null, ...b, lignes: b.lignes.slice(0, 20) });
    }
    return json({ ambassadeurs: liste, tauxDefaut: TAUX_DEFAUT, seuil: SEUIL_XOF, moyens: MOYENS, superadmin: estSuperAdmin(user) });
  }

  // Nommer un ambassadeur (par son adresse e-mail de connexion)
  if (path === "/api/admin/ambassadeurs" && method === "POST") {
    const r = refuserSiPasSuper(); if (r) return r;
    const b = await lire();
    const email = String(b.email || "").trim().toLowerCase();
    const taux = b.taux === undefined || b.taux === "" ? TAUX_DEFAUT : Number(b.taux);
    const erreurs = {};
    if (!/^[^\s@]{1,64}@[^\s@]{1,190}$/.test(email)) erreurs.email = "Indiquez l'adresse e-mail du compte.";
    if (!Number.isInteger(taux) || taux < 1 || taux > 50) erreurs.taux = "Pourcentage entre 1 et 50.";
    if (Object.keys(erreurs).length) return json({ error: "Vérifiez les champs en rouge.", erreurs }, 400);
    const u = await env.DB.prepare(`SELECT id, nom, pays, cgu_at, suspendu FROM users WHERE lower(email) = ?`).bind(email).first();
    if (!u || !u.cgu_at) return json({ error: "Vérifiez les champs en rouge.", erreurs: { email: "Aucun compte inscrit avec cette adresse." } }, 400);
    if (u.suspendu) return json({ error: "Vérifiez les champs en rouge.", erreurs: { email: "Ce compte est suspendu." } }, 400);
    if (!(await abonnementAnnuel(env, u.id))) return json({ error: "Vérifiez les champs en rouge.", erreurs: { email: "Ce compte n'a pas encore payé l'abonnement annuel de Fichéo : c'est la condition pour être ambassadeur." } }, 400);
    const now = Date.now();
    const deja = await env.DB.prepare(`SELECT * FROM ambassadeurs WHERE user_id = ?`).bind(u.id).first();
    if (deja?.actif) return json({ error: "Vérifiez les champs en rouge.", erreurs: { email: "Ce compte est déjà ambassadeur." } }, 409);
    if (deja) await env.DB.prepare(`UPDATE ambassadeurs SET actif = 1, fin = NULL, taux = ?, par = ? WHERE user_id = ?`).bind(taux, user.id, u.id).run();
    else await env.DB.prepare(`INSERT INTO ambassadeurs (user_id, taux, debut, actif, par, cree_le) VALUES (?, ?, ?, 1, ?, ?)`).bind(u.id, taux, now, user.id, now).run();
    await journal(env, user, "ambassadeur:nomme", { user: u.id, email, pays: u.pays || "CI", taux });
    return json({ ok: true });
  }

  const m = path.match(/^\/api\/admin\/ambassadeurs\/([^/]+)\/(versement|actif)$/);
  if (m && method === "POST") {
    const r = refuserSiPasSuper(); if (r) return r;
    const id = decodeURIComponent(m[1]);
    const amb = await env.DB.prepare(`SELECT * FROM ambassadeurs WHERE user_id = ?`).bind(id).first();
    if (!amb) return json({ error: "Ambassadeur introuvable." }, 404);
    const b = await lire();
    if (m[2] === "actif") {
      const actif = b.actif ? 1 : 0;
      await env.DB.prepare(`UPDATE ambassadeurs SET actif = ?, fin = ? WHERE user_id = ?`).bind(actif, actif ? null : Date.now(), id).run();
      await journal(env, user, actif ? "ambassadeur:reactive" : "ambassadeur:retire", { user: id });
      return json({ ok: true });
    }
    // Versement noté après l'envoi de l'argent : jamais plus que le reste à verser
    const montant = Number(b.montant), moyen = MOYENS.includes(b.moyen) ? b.moyen : null;
    const reference = String(b.reference || "").replace(/\s+/g, " ").trim().slice(0, 80);
    const { reste } = await bilanAmbassadeur(env, amb);
    const erreurs = {};
    if (!Number.isInteger(montant) || montant < 1) erreurs.montant = "Montant en FCFA, sans virgule.";
    else if (montant > reste) erreurs.montant = `Pas plus que le reste à verser (${reste} FCFA).`;
    if (!moyen) erreurs.moyen = "Choisissez le moyen utilisé.";
    if (/[<>{}]/.test(reference)) erreurs.reference = "Caractères non autorisés.";
    if (Object.keys(erreurs).length) return json({ error: "Vérifiez les champs en rouge.", erreurs }, 400);
    const vid = "va_" + crypto.randomUUID();
    await env.DB.prepare(`INSERT INTO versements_ambassadeurs (id, ambassadeur_id, montant_xof, moyen, reference, par, cree_le) VALUES (?, ?, ?, ?, ?, ?, ?)`)
      .bind(vid, id, montant, moyen, reference || null, user.id, Date.now()).run();
    await journal(env, user, "ambassadeur:versement", { user: id, montant, moyen });
    return json({ ok: true, id: vid });
  }
  return null;
}
