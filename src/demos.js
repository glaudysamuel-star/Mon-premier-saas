// Fichéo — comptes de démonstration par pays (demande du propriétaire, 30/12/2026).
// Le super-administrateur ouvre, depuis l'admin, un compte « Démo » pour chacun des 8 pays autres que la Côte d'Ivoire,
// afin de voir l'application comme un enseignant de ce pays (notes, moyennes, bulletins, en-têtes).
// Sécurité :
//  - réservé au super-administrateur (estSuperAdmin, décidé ici côté serveur) ;
//  - identifiant fixe « demo:<PAYS> » : aucune connexion Google ne peut prendre ce compte (les comptes Google sont « g:… ») ;
//  - entrée par un lien à usage unique valable 10 minutes (code aléatoire, seule son empreinte SHA-256 est gardée) ;
//  - aucun numéro WhatsApp et pas d'accord pour les messages : aucun message automatique ne part vers un vrai numéro ;
//  - accès à vie offert (acces_vie) pour tout essayer sans payer ; exclus des statistiques de l'admin (src/admin.js).
export const DEMO_PAYS = {
  BF: { nom: "Burkina Faso", iepp: "CEB Démo", drena: "" },
  BJ: { nom: "Bénin", iepp: "Circonscription Démo", drena: "Département Démo" },
  GA: { nom: "Gabon", iepp: "Circonscription Démo", drena: "Province Démo" },
  ML: { nom: "Mali", iepp: "CAP Démo", drena: "Académie Démo" },
  SN: { nom: "Sénégal", iepp: "IEF Démo", drena: "Inspection d'académie Démo" },
  CM: { nom: "Cameroun", iepp: "Inspection d'arrondissement Démo", drena: "Délégation régionale Démo" },
  TG: { nom: "Togo", iepp: "IEPP Démo", drena: "Direction régionale Démo" },
  NE: { nom: "Niger", iepp: "Inspection Démo", drena: "Direction régionale Démo" },
};
const CODE_MS = 10 * 60_000;

export const schemaDemos = (db) => [
  db.prepare(`CREATE TABLE IF NOT EXISTS demo_codes (code_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL, expire_le INTEGER NOT NULL)`),
];

async function empreinte(t) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
}

export async function routesDemos({ env, user, path, method, json, journal, estSuperAdmin }) {
  if (path !== "/api/admin/demos" && !path.startsWith("/api/admin/demos/")) return null;
  if (!estSuperAdmin(user)) return json({ error: "Réservé au super-administrateur." }, 403);
  const db = env.DB;

  if (path === "/api/admin/demos" && method === "GET") {
    const { results } = await db.prepare(`SELECT u.id, u.last_login, u.cgu_at,
        (SELECT COUNT(*) FROM classes c WHERE c.user_id = u.id AND c.deleted = 0) AS classes
      FROM users u WHERE u.id LIKE 'demo:%'`).all();
    const par = Object.fromEntries(results.map((r) => [r.id.slice(5), r]));
    return json({ demos: Object.entries(DEMO_PAYS).map(([pays, d]) => ({ pays, nom: d.nom, cree: !!par[pays],
      derniere: par[pays]?.last_login || null, classes: par[pays]?.classes || 0 })) });
  }

  const m = path.match(/^\/api\/admin\/demos\/([A-Z]{2})$/);
  if (m && method === "POST") {
    const pays = m[1], d = DEMO_PAYS[pays];
    if (!d) return json({ error: "Pays inconnu." }, 400);
    const id = "demo:" + pays, now = Date.now(), nom = `Démo ${d.nom}`;
    // Création au premier usage ; ensuite, seuls le pays, le profil et l'accès sont remis (les classes de démonstration restent)
    await db.prepare(`INSERT INTO users (id, email, name, picture, created_at, last_login, role) VALUES (?1, '', ?2, '', ?3, NULL, 'user')
      ON CONFLICT(id) DO NOTHING`).bind(id, nom, now).run();
    await db.prepare(`UPDATE users SET name = ?2, nom = COALESCE(nom, ?2), pays = ?3, profil = 'enseignant', role = 'user',
        type_ecole = COALESCE(type_ecole, 'public'), cgu_at = COALESCE(cgu_at, ?4), essai_fin = COALESCE(essai_fin, ?4),
        iepp = COALESCE(iepp, ?5), drena = COALESCE(drena, ?6), whatsapp = NULL, wa_optin = 0, acces_vie = 1, suspendu = 0
      WHERE id = ?1`).bind(id, nom, pays, now, d.iepp, d.drena).run();
    const code = crypto.randomUUID() + "-" + crypto.randomUUID();
    await db.batch([
      db.prepare(`DELETE FROM demo_codes WHERE expire_le <= ? OR user_id = ?`).bind(now, id),
      db.prepare(`INSERT INTO demo_codes (code_hash, user_id, expire_le) VALUES (?, ?, ?)`).bind(await empreinte(code), id, now + CODE_MS),
    ]);
    await journal(env, user, "demo:ouvrir", { pays });
    return json({ lien: "/api/demo/entrer?c=" + code, expire: now + CODE_MS });
  }
  return json({ error: "Introuvable." }, 404);
}
