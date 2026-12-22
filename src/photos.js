// Fichéo — photos des élèves, imprimées en haut de leurs bulletins (demande du propriétaire, 22/12/2026).
// Prise par l'enseignant avec son téléphone, réduite dans le téléphone (240 × 320 px, JPEG), gardée ici dans la base de Fichéo.
// Rangée à part des données de la classe : la synchronisation des classes reste légère en 3G.
// Seul le compte de l'enseignant y accède. La photo est effacée avec l'élève, la classe ou le compte.
export const PHOTO_MAX = 60_000;        // caractères base64 au plus (≈ 45 Ko ; une photo réduite en fait 10 à 20)
export const PHOTOS_PAR_CLASSE = 150;
const ID = /^[A-Za-z0-9_-]{1,64}$/;
const JPEG = /^\/9j\/[A-Za-z0-9+/]+={0,2}$/;

export const schemaPhotos = (db) => [
  db.prepare(`CREATE TABLE IF NOT EXISTS photos_eleves (user_id TEXT NOT NULL, classe_id TEXT NOT NULL, eleve_id TEXT NOT NULL,
    data TEXT NOT NULL, maj INTEGER NOT NULL, PRIMARY KEY (user_id, classe_id, eleve_id))`),
];

export const opsSuppressionPhotos = (env, userId) => [env.DB.prepare(`DELETE FROM photos_eleves WHERE user_id = ?`).bind(userId)];
export const opSuppressionPhotosClasse = (env, userId, classeId) =>
  env.DB.prepare(`DELETE FROM photos_eleves WHERE user_id = ? AND classe_id = ?`).bind(userId, classeId);

// Ménage : photos d'une classe supprimée ou d'un élève retiré de sa classe
export function nettoyerPhotos(env) {
  return env.DB.prepare(`DELETE FROM photos_eleves WHERE NOT EXISTS (
      SELECT 1 FROM classes c, json_each(c.data, '$.eleves') e
      WHERE c.id = photos_eleves.classe_id AND c.user_id = photos_eleves.user_id AND c.deleted = 0
        AND json_extract(e.value, '$.id') = photos_eleves.eleve_id)`).run();
}

export async function photosPourExport(env, userId) {
  const { results } = await env.DB.prepare(`SELECT classe_id, eleve_id, data, maj FROM photos_eleves WHERE user_id = ?`).bind(userId).all();
  return results.map((r) => ({ classe: r.classe_id, eleve: r.eleve_id, photo_jpeg_base64: r.data, prise_le: new Date(r.maj).toISOString() }));
}

// GET /api/classes/{id}/photos ; PUT et DELETE /api/classes/{id}/photos/{eleve}
export async function routePhotos(req, env, user, path, method, { json, limite, tropDeTentatives }) {
  const m = path.match(/^\/api\/classes\/([^/]+)\/photos(?:\/([^/]+))?$/);
  if (!m) return null;
  const cid = m[1], eid = m[2];
  if (!ID.test(cid) || (eid !== undefined && !ID.test(eid))) return json({ error: "Élève introuvable." }, 404);

  if (!eid && method === "GET") {
    if (!(await limite(env, "photos:" + user.id, 120, 600_000))) return tropDeTentatives();
    const { results } = await env.DB.prepare(`SELECT eleve_id, data FROM photos_eleves WHERE user_id = ? AND classe_id = ?`).bind(user.id, cid).all();
    return json({ photos: Object.fromEntries(results.map((r) => [r.eleve_id, r.data])) }, 200, { "cache-control": "no-store" });
  }
  if (!eid || (method !== "PUT" && method !== "DELETE")) return json({ error: "Introuvable." }, 404);
  if (!user.cgu_at) return json({ error: "Terminez d’abord votre inscription." }, 403);
  if (!(await limite(env, "photo:" + user.id, 300, 3600_000))) return tropDeTentatives();

  if (method === "DELETE") {
    await env.DB.prepare(`DELETE FROM photos_eleves WHERE user_id = ? AND classe_id = ? AND eleve_id = ?`).bind(user.id, cid, eid).run();
    return json({ ok: true });
  }
  const b = await req.json().catch(() => ({}));
  const image = typeof b.image === "string" ? b.image : "";
  if (!image || image.length > PHOTO_MAX || !JPEG.test(image)) return json({ error: "Cette photo n’a pas pu être enregistrée. Reprenez-la." }, 400);
  // L'élève doit être dans une classe de ce compte, déjà enregistrée sur internet
  const ok = await env.DB.prepare(`SELECT 1 AS ok FROM classes c, json_each(c.data, '$.eleves') e
      WHERE c.id = ? AND c.user_id = ? AND c.deleted = 0 AND json_extract(e.value, '$.id') = ? LIMIT 1`).bind(cid, user.id, eid).first();
  if (!ok) return json({ error: "Votre classe n’est pas encore enregistrée sur internet. Attendez quelques secondes, puis réessayez.", code: "classe_absente" }, 409);
  const n = await env.DB.prepare(`SELECT COUNT(*) AS n, SUM(eleve_id = ?) AS deja FROM photos_eleves WHERE user_id = ? AND classe_id = ?`).bind(eid, user.id, cid).first();
  if (!n.deja && n.n >= PHOTOS_PAR_CLASSE) return json({ error: `Une classe peut avoir ${PHOTOS_PAR_CLASSE} photos au plus.` }, 409);
  await env.DB.prepare(`INSERT INTO photos_eleves (user_id, classe_id, eleve_id, data, maj) VALUES (?, ?, ?, ?, ?)
      ON CONFLICT(user_id, classe_id, eleve_id) DO UPDATE SET data = excluded.data, maj = excluded.maj`).bind(user.id, cid, eid, image, Date.now()).run();
  return json({ ok: true });
}
