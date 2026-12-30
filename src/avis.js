// Avis des utilisateurs sur Fichéo.
// - Proposés après la première impression réussie (puis, après « Plus tard », à une impression au moins 7 jours plus tard).
// - Chaque compte a au plus un avis ; le modifier le remet « à relire ».
// - Un avis n'apparaît sur le site que si l'auteur l'a accepté ET qu'un administrateur l'a publié.
// - Le texte est toujours affiché comme du texte (jamais comme du HTML), dans l'admin comme sur le site.

export const STATUTS_AVIS = ["nouveau", "publie", "masque"];
export const MAX_TEXTE = 500, MAX_NOM = 40, MAX_LIEU = 60, MIN_TEXTE_PUBLIC = 10;
const REPORT = 7 * 86400_000;
const MOTIF_ID = /^av_[a-f0-9]{20}$/;
const MAX_PUBLICS = 12;

const nouvelId = () => "av_" + [...crypto.getRandomValues(new Uint8Array(10))].map((b) => b.toString(16).padStart(2, "0")).join("");
// Texte libre : caractères de contrôle retirés, espaces resserrés, longueur bornée
const propre = (v, max, lignes = false) => String(v ?? "")
  .replace(lignes ? /[\u0000-\u0009\u000B-\u001F\u007F]/g : /[\u0000-\u001F\u007F]/g, " ")
  .replace(lignes ? /[ \t]+/g : /\s+/g, " ").replace(/\n{3,}/g, "\n\n").trim().slice(0, max);

// Nom affiché proposé par défaut : « Marie K. » pour « KOUADIO Marie » (nom de famille en capitales)
export function nomAfficheParDefaut(nom) {
  const mots = String(nom || "").trim().split(/\s+/).filter(Boolean);
  if (!mots.length) return "";
  const famille = mots.filter((m) => m.length > 1 && m === m.toUpperCase());
  const prenoms = mots.filter((m) => !famille.includes(m));
  if (famille.length && prenoms.length) return `${prenoms[0]} ${famille[0][0]}.`;
  return mots.length > 1 ? `${mots[0]} ${mots[1][0].toUpperCase()}.` : mots[0];
}
const libelleProfil = (p) => (p === "directeur" ? "Directeur d'école" : p === "conseiller" ? "Conseiller pédagogique" : "Enseignant");

export function validerAvis(b) {
  const note = b.note;
  if (typeof note !== "number" || !Number.isInteger(note) || note < 1 || note > 5) return { erreur: "Choisissez une note de 1 à 5 étoiles." };
  const texte = propre(b.texte, MAX_TEXTE, true), nom = propre(b.nom, MAX_NOM), lieu = propre(b.lieu, MAX_LIEU);
  const publication = b.publication === true;
  if (publication && texte.length < MIN_TEXTE_PUBLIC) return { erreur: "Pour que votre avis soit publié, écrivez au moins une phrase." };
  if (publication && !nom) return { erreur: "Indiquez le nom à afficher avec votre avis." };
  return { note, texte, nom, lieu, publication };
}

export async function avisDe(env, userId) {
  return env.DB.prepare(`SELECT id, note, texte, nom, lieu, publication, statut, cree_le, modifie_le FROM avis WHERE user_id = ?`).bind(userId).first();
}
const vueMonAvis = (a) => a ? { note: a.note, texte: a.texte, nom: a.nom, lieu: a.lieu, publication: !!a.publication, statut: a.statut, creeLe: a.cree_le, modifieLe: a.modifie_le } : null;

// Faut-il proposer de donner un avis, juste après une impression réussie ?
export async function proposerAvis(env, user, now = Date.now()) {
  if (user.avis_jamais) return false;
  if (user.avis_reporte_le && now - user.avis_reporte_le < REPORT) return false;
  return !(await env.DB.prepare(`SELECT 1 FROM avis WHERE user_id = ?`).bind(user.id).first());
}

// Valeurs proposées dans le formulaire (l'utilisateur peut les changer)
function suggestion(user) {
  return { nom: nomAfficheParDefaut(user.nom || user.name), lieu: [libelleProfil(user.profil), user.iepp ? `IEPP ${user.iepp}` : ""].filter(Boolean).join(", ").slice(0, MAX_LIEU) };
}

const PAYS_AVIS = ["CI", "BF", "BJ", "GA", "ML", "SN", "CM", "TG", "NE"];
const paysAvis = (p) => (PAYS_AVIS.includes(p) ? p : "CI");
// Avis publiés : visibles sur la page d'accueil (aucune donnée personnelle autre que le nom choisi par l'auteur)
export async function avisPublics(env) {
  // Pays du compte (pour le drapeau à côté du nom, demande du propriétaire du 30/12/2026) ; pays inconnu : Côte d'Ivoire
  const { results } = await env.DB.prepare(`SELECT a.note, a.texte, a.nom, a.lieu, a.modere_le, u.pays FROM avis a LEFT JOIN users u ON u.id = a.user_id
    WHERE a.statut = 'publie' AND a.publication = 1 ORDER BY a.ordre DESC, a.modere_le DESC LIMIT ?`).bind(MAX_PUBLICS).all();
  return results.map((a) => ({ note: a.note, texte: a.texte, nom: a.nom, lieu: a.lieu, pays: paysAvis(a.pays) }));
}

export function routesAvisPublics({ path, method, env, json, limite, ipDe, req, tropDeTentatives }) {
  if (path !== "/api/avis/publics" || method !== "GET") return null;
  return (async () => {
    if (!(await limite(env, "avispub:" + ipDe(req), 120, 600_000))) return tropDeTentatives();
    return json({ avis: await avisPublics(env) }, 200, { "cache-control": "public, max-age=300" });
  })();
}

// Routes de l'utilisateur connecté
export async function routesAvis({ req, env, user, path, method, json, limite, tropDeTentatives }) {
  if (!path.startsWith("/api/avis")) return null;
  const now = Date.now();
  if (path === "/api/avis" && method === "GET") {
    return json({ avis: vueMonAvis(await avisDe(env, user.id)), suggestion: suggestion(user) });
  }
  if (path === "/api/avis" && method === "POST") {
    if (!(await limite(env, "avis:" + user.id, 10, 3600_000))) return tropDeTentatives();
    if (user.suspendu) return json({ error: "Votre compte est suspendu. Écrivez-nous sur WhatsApp." }, 403);
    const v = validerAvis(await req.json().catch(() => ({})));
    if (v.erreur) return json({ error: v.erreur }, 400);
    // Toute modification repasse par la relecture de l'administrateur
    await env.DB.prepare(`INSERT INTO avis (id, user_id, note, texte, nom, lieu, publication, statut, cree_le, modifie_le, ordre)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'nouveau', ?, ?, 0)
      ON CONFLICT(user_id) DO UPDATE SET note = excluded.note, texte = excluded.texte, nom = excluded.nom, lieu = excluded.lieu,
        publication = excluded.publication, statut = 'nouveau', modifie_le = excluded.modifie_le, modere_le = NULL, modere_par = NULL`)
      .bind(nouvelId(), user.id, v.note, v.texte, v.nom, v.lieu, v.publication ? 1 : 0, now, now).run();
    return json({ ok: true, avis: vueMonAvis(await avisDe(env, user.id)) });
  }
  if (path === "/api/avis" && method === "DELETE") {
    await env.DB.prepare(`DELETE FROM avis WHERE user_id = ?`).bind(user.id).run();
    return json({ ok: true });
  }
  if (path === "/api/avis/plus-tard" && method === "POST") {
    await env.DB.prepare(`UPDATE users SET avis_reporte_le = ? WHERE id = ?`).bind(now, user.id).run();
    return json({ ok: true });
  }
  if (path === "/api/avis/jamais" && method === "POST") {
    await env.DB.prepare(`UPDATE users SET avis_jamais = 1 WHERE id = ?`).bind(user.id).run();
    return json({ ok: true });
  }
  return null;
}

// Routes de l'administration (l'appelant a déjà vérifié le rôle administrateur)
export async function routesAvisAdmin({ req, env, user, path, method, url, json, journal }) {
  if (path === "/api/admin/avis" && method === "GET") {
    const statut = url.searchParams.get("statut");
    const filtre = STATUTS_AVIS.includes(statut) ? statut : null;
    const { results } = await env.DB.prepare(`SELECT a.id, a.note, a.texte, a.nom, a.lieu, a.publication, a.statut, a.ordre, a.cree_le, a.modifie_le, a.modere_le,
        u.id AS user_id, u.nom AS user_nom, u.profil, u.iepp, u.pays, m.email AS modere_par
      FROM avis a LEFT JOIN users u ON u.id = a.user_id LEFT JOIN users m ON m.id = a.modere_par
      ${filtre ? "WHERE a.statut = ?" : ""} ORDER BY CASE a.statut WHEN 'nouveau' THEN 0 ELSE 1 END, a.modifie_le DESC LIMIT 300`)
      .bind(...(filtre ? [filtre] : [])).all();
    const stats = await env.DB.prepare(`SELECT COUNT(*) AS n, AVG(note) AS moyenne, SUM(statut = 'nouveau') AS nouveaux, SUM(statut = 'publie') AS publies,
      SUM(note = 5) AS n5, SUM(note = 4) AS n4, SUM(note = 3) AS n3, SUM(note = 2) AS n2, SUM(note = 1) AS n1 FROM avis`).first();
    return json({ avis: results.map((a) => ({ ...a, pays: paysAvis(a.pays), publication: !!a.publication })), stats });
  }
  const m = path.match(/^\/api\/admin\/avis\/(av_[a-f0-9]{20})$/);
  if (m && method === "POST") {
    if (!MOTIF_ID.test(m[1])) return json({ error: "Avis introuvable." }, 404);
    const a = await env.DB.prepare(`SELECT id, publication, texte, statut FROM avis WHERE id = ?`).bind(m[1]).first();
    if (!a) return json({ error: "Avis introuvable." }, 404);
    const b = await req.json().catch(() => ({}));
    const statut = STATUTS_AVIS.includes(b.statut) ? b.statut : null;
    if (!statut) return json({ error: "Statut inconnu." }, 400);
    if (statut === "publie" && !a.publication) return json({ error: "L'auteur n'a pas accepté que son avis soit publié." }, 409);
    if (statut === "publie" && (a.texte || "").length < MIN_TEXTE_PUBLIC) return json({ error: "Cet avis n'a pas de texte à publier." }, 409);
    const ordre = b.enAvant === true ? 1 : 0;
    await env.DB.prepare(`UPDATE avis SET statut = ?, ordre = ?, modere_le = ?, modere_par = ? WHERE id = ?`).bind(statut, statut === "publie" ? ordre : 0, Date.now(), user.id, a.id).run();
    await journal(env, user, "avis:" + statut, { id: a.id, avant: a.statut, enAvant: !!ordre });
    return json({ ok: true });
  }
  if (m && method === "DELETE") {
    const r = await env.DB.prepare(`DELETE FROM avis WHERE id = ?`).bind(m[1]).run();
    if (!r.meta.changes) return json({ error: "Avis introuvable." }, 404);
    await journal(env, user, "avis:supprime", { id: m[1] });
    return json({ ok: true });
  }
  return null;
}

export const opsSuppressionAvis = (env, userId) => [env.DB.prepare(`DELETE FROM avis WHERE user_id = ?`).bind(userId)];
export async function avisPourExport(env, userId) {
  const a = await avisDe(env, userId);
  const iso = (t) => (t ? new Date(t).toISOString() : null);
  return a ? { note: a.note, texte: a.texte, nom_affiche: a.nom, lieu_affiche: a.lieu, publication_acceptee: !!a.publication, statut: a.statut, donne_le: iso(a.cree_le), modifie_le: iso(a.modifie_le) } : null;
}
