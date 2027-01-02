// Fichéo — suivi de l'installation de l'application sur le téléphone (demande du propriétaire, 30/12/2026),
// et alertes de l'admin (aide par l'IA coupée).
// L'application signale au serveur, une fois par jour et par appareil, si elle est ouverte comme application installée
// (écran d'accueil) ou dans le navigateur, et le système (android, ios, ordinateur) : public/app/installation.js.
// Rien d'autre n'est gardé (ni modèle de téléphone, ni adresse IP). Le statut « installé » reste acquis une fois vu.
// Admin → « Installation » : chiffres, liste des enseignants qui ouvrent Fichéo dans le navigateur de leur téléphone,
// avec un message tutoriel prêt à envoyer sur WhatsApp.
const SYSTEMES = ["android", "ios", "ordinateur"];

export const schemaInstallation = (db) => [
  db.prepare(`CREATE TABLE IF NOT EXISTS appareils (user_id TEXT PRIMARY KEY, installe INTEGER NOT NULL DEFAULT 0, systeme TEXT,
    installe_le INTEGER, vu_app_le INTEGER, vu_web_le INTEGER, maj_le INTEGER NOT NULL)`),
];

// Route de l'application : POST /api/me/appareil { installe: bool, systeme }
export async function routeAppareil({ req, env, user, json, limite, tropDeTentatives }) {
  if (!(await limite(env, "appareil:" + user.id, 20, 3600_000))) return tropDeTentatives();
  const b = await req.json().catch(() => ({}));
  if (typeof b.installe !== "boolean" || !SYSTEMES.includes(b.systeme)) return json({ error: "Requête invalide." }, 400);
  const now = Date.now();
  await env.DB.prepare(`INSERT INTO appareils (user_id, installe, systeme, installe_le, vu_app_le, vu_web_le, maj_le) VALUES (?1, ?2, ?3, ?4, ?4, ?5, ?6)
    ON CONFLICT(user_id) DO UPDATE SET installe = MAX(installe, ?2), systeme = ?3, installe_le = COALESCE(installe_le, ?4),
      vu_app_le = COALESCE(?4, vu_app_le), vu_web_le = COALESCE(?5, vu_web_le), maj_le = ?6`)
    .bind(user.id, b.installe ? 1 : 0, b.systeme, b.installe ? now : null, b.installe ? null : now, now).run();
  return json({ ok: true });
}

// Enseignants inscrits comptés (comptes démo et parents exclus)
const INSCRITS = `u.cgu_at IS NOT NULL AND u.id NOT LIKE 'demo:%' AND COALESCE(u.profil, 'enseignant') <> 'parent'`;

// Routes de l'admin (le rôle admin est déjà vérifié par src/worker.js)
export async function routesInstallation({ env, path, method, json, lireReglages }) {
  if (path === "/api/admin/alertes" && method === "GET") {
    const reg = await lireReglages(env);
    const alertes = [];
    if (reg["ia.actif"] !== "1") alertes.push({ cle: "ia", texte: "L'aide par l'IA est coupée : l'assistant du bouton « Aide », les fiches de leçon par l'IA et la lecture des photos de liste ne marchent pas pour les enseignants.", lien: "#/reglages" });
    else if (!reg["ia.anthropic.cle"]) alertes.push({ cle: "ia", texte: "L'aide par l'IA est cochée, mais aucune clé Anthropic n'est enregistrée : elle ne marche pas pour les enseignants.", lien: "#/reglages" });
    else {
      // Échecs des dernières 24 h survenus APRÈS la dernière réussite de l'IA (02/01/2027) : une fois le crédit rechargé, la première réponse réussie efface l'alerte
      const ok = await env.DB.prepare(`SELECT MAX(t) AS t FROM (SELECT MAX(cree_le) AS t FROM ia_generations UNION ALL SELECT MAX(cree_le) AS t FROM support_questions)`).first();
      const depuis = Math.max(Date.now() - 86400_000, Number(ok?.t) || 0);
      const e = await env.DB.prepare(`SELECT COUNT(*) AS n, MAX(cree_le) AS der FROM erreurs WHERE lieu LIKE 'ia.%' AND cree_le > ?`).bind(depuis).first();
      if (e && e.n >= 3) {
        const d = await env.DB.prepare(`SELECT lieu, message FROM erreurs WHERE lieu LIKE 'ia.%' AND cree_le = ?`).bind(e.der).first();
        const raison = d ? ` Dernier échec (${String(d.lieu).replace(/^ia\./, "")}) : ${String(d.message || "").slice(0, 140)}.` : "";
        alertes.push({ cle: "ia-erreurs", texte: `L'aide par l'IA a échoué ${e.n} fois depuis sa dernière réussite (24 heures au plus) : clé refusée ou crédit Anthropic épuisé ?${raison} Voir les journaux.`, lien: "#/journaux" });
      }
    }
    return json({ alertes });
  }
  if (path === "/api/admin/installation" && method === "GET") {
    const t = await env.DB.prepare(`SELECT COUNT(*) AS inscrits,
        SUM(CASE WHEN a.installe = 1 THEN 1 ELSE 0 END) AS installes,
        SUM(CASE WHEN a.installe = 0 AND a.systeme IN ('android', 'ios') THEN 1 ELSE 0 END) AS navigateur,
        SUM(CASE WHEN a.installe = 0 AND a.systeme = 'android' THEN 1 ELSE 0 END) AS android,
        SUM(CASE WHEN a.installe = 0 AND a.systeme = 'ios' THEN 1 ELSE 0 END) AS ios,
        SUM(CASE WHEN a.installe = 0 AND a.systeme = 'ordinateur' THEN 1 ELSE 0 END) AS ordinateur,
        SUM(CASE WHEN a.user_id IS NULL THEN 1 ELSE 0 END) AS inconnus
      FROM users u LEFT JOIN appareils a ON a.user_id = u.id WHERE ${INSCRITS}`).first();
    const { results } = await env.DB.prepare(`SELECT u.id, u.nom, u.pays, u.whatsapp, a.systeme, a.vu_web_le FROM users u JOIN appareils a ON a.user_id = u.id
      WHERE ${INSCRITS} AND a.installe = 0 AND a.systeme IN ('android', 'ios') ORDER BY a.vu_web_le DESC LIMIT 300`).all();
    return json({ totaux: t, liste: results });
  }
  return null;
}
