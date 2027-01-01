// Fichéo — Sénégal : fiche de lecture CI-CP remplie pour un son, en 4 séances (demande du propriétaire, 01/01/2027).
// Forme reprise d'un canevas envoyé par un enseignant du Sénégal (la forme seulement, jamais son texte) :
// 1) phrase-clé et mot-clé ; 2) isolement du son ; 3) formation syllabique ; 4) association syllabique.
// Fichéo forme seul les syllabes (dans l'application) ; l'enseignant écrit la phrase-clé et le mot-clé ;
// l'IA peut proposer des mots, des phrases et des dictées, que l'enseignant corrige (route ci-dessous).
// Payée à part : 200 F la fiche (offre « lecture_unite », réserve users.lecture_credits, src/carnet.js UNITES_LECTURE).
// Droits décidés ici et dans src/worker.js (/api/fiches/debloquer, /api/impressions), jamais par le téléphone.
import Anthropic from "@anthropic-ai/sdk";
import { IA_MODELE, ErreurIA } from "./ia.js";

export const PAYS_LECTURE = ["SN"];
export const LECTURE_IA_PAR_JOUR = 5; // propositions de l'IA par enseignant et par jour (fiches de lecture)
export const estPaysLecture = (u) => !!u && PAYS_LECTURE.includes(u.pays) && (u.profil || "enseignant") === "enseignant";

const txt = (v, max) => String(v ?? "").replace(/<[^>]*>/g, " ").replace(/[\u0000-\u0008\u000B-\u001F\u007F<>]/g, " ").replace(/[ \t]+/g, " ").trim().slice(0, max);
// Lettres (accents compris), espaces, apostrophes et traits d'union seulement
const MOTIF_SON = /^[a-zàâäçéèêëîïôöùûüœæ' -]{1,8}$/i;

export function lireDemandeLecture(b) {
  b = b && typeof b === "object" ? b : {};
  const niveau = b.niveau === "CP" ? "CP" : b.niveau === "CI" ? "CI" : null;
  const brut = String(b.son ?? "").trim(), son = brut.toLowerCase();
  if (!niveau) return { erreur: "Choisissez le niveau : CI ou CP." };
  if (!son || !MOTIF_SON.test(brut)) return { erreur: "Écrivez le son étudié, par exemple « t » ou « ou »." };
  return { demande: { niveau, son, motCle: txt(b.motCle, 40), phraseCle: txt(b.phraseCle, 140), lettres: txt(b.lettres, 80) } };
}

const SCHEMA = {
  type: "object", additionalProperties: false,
  required: ["question", "mots", "phrases", "dictee_syllabes", "dictee_mots", "texte"],
  properties: {
    question: { type: "string", description: "Question ou petite mise en situation pour faire découvrir la phrase-clé" },
    mots: { type: "array", items: { type: "string" }, description: "Mots simples contenant le son, découpés en syllabes avec des traits d'union (ex. to-ma-te)" },
    phrases: { type: "array", items: { type: "string" }, description: "Phrases courtes à lire contenant le son" },
    dictee_syllabes: { type: "array", items: { type: "string" } },
    dictee_mots: { type: "array", items: { type: "string" } },
    texte: { type: "string", description: "Petit texte de lecture (3 à 5 phrases) pour la 5e séance dans le manuel" },
  },
};
const SYSTEME = `Tu aides un enseignant du Sénégal à préparer une fiche de lecture au CI ou au CP (méthode syllabique : phrase-clé, mot-clé, isolement du son, formation et association syllabiques).
Réponds en français simple, avec des mots connus des enfants sénégalais (vie à l'école, à la maison, au marché, au village ou en ville).
Utilise surtout des syllabes simples faites du son étudié et des lettres déjà étudiées que l'enseignant indique. Pas de mots difficiles, pas de noms de marques, rien de violent ni de triste.
Les mots sont découpés en syllabes avec des traits d'union. 6 à 10 mots, 3 à 5 phrases, 5 à 8 syllabes et 3 à 6 mots à dicter.`;

export function messageLecture(d) {
  return `Modèle : fiche de lecture CI-CP (Sénégal)
Niveau : ${d.niveau}
Son étudié : ${d.son}
${d.lettres ? `Lettres et sons déjà étudiés : ${d.lettres}\n` : ""}${d.motCle ? `Mot-clé choisi par l'enseignant : ${d.motCle}\n` : ""}${d.phraseCle ? `Phrase-clé choisie par l'enseignant : ${d.phraseCle}\n` : ""}`;
}

const liste = (v, n, max) => (Array.isArray(v) ? v : []).map((x) => txt(x, max)).filter(Boolean).slice(0, n);
export function nettoyerLecture(o) {
  if (!o || typeof o !== "object") return null;
  const r = { question: txt(o.question, 300), mots: liste(o.mots, 12, 40), phrases: liste(o.phrases, 6, 140),
    dicteeSyllabes: liste(o.dictee_syllabes, 10, 12), dicteeMots: liste(o.dictee_mots, 8, 40), texte: txt(o.texte, 600) };
  return r.mots.length || r.phrases.length ? r : null;
}

// Appelle Claude (clé de l'admin, côté serveur) ; en local (DEV_LOGIN=1), l'imitation de l'API des tests
export async function genererLecture(env, cle, d) {
  const baseURL = env.DEV_LOGIN === "1" ? env.ANTHROPIC_TEST_BASE || "http://127.0.0.1:8790/anthropic" : undefined;
  const client = new Anthropic({ apiKey: cle, baseURL, timeout: 60_000, maxRetries: 1 });
  let r;
  try {
    r = await client.messages.create({
      model: IA_MODELE, max_tokens: 4000, thinking: { type: "adaptive" },
      output_config: { effort: "low", format: { type: "json_schema", schema: SCHEMA } },
      system: SYSTEME, messages: [{ role: "user", content: messageLecture(d) }],
    });
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) throw new ErreurIA("cle", `${e.status}`);
    if (e instanceof Anthropic.RateLimitError || e instanceof Anthropic.OverloadedError) throw new ErreurIA("occupe", "429");
    if (e instanceof Anthropic.APIError) throw new ErreurIA("panne", `${e.status ?? "réseau"} ${e.constructor.name}`);
    throw new ErreurIA("panne", e?.name || "inconnue");
  }
  if (r.stop_reason === "refusal") throw new ErreurIA("refus", r.stop_details?.category || "");
  if (r.stop_reason === "max_tokens") throw new ErreurIA("panne", "max_tokens");
  let brut = null;
  try { brut = JSON.parse((r.content || []).filter((b) => b.type === "text").map((b) => b.text).join("")); } catch { brut = null; }
  const proposition = nettoyerLecture(brut);
  if (!proposition) throw new ErreurIA("panne", "réponse incomplète");
  return { proposition, usage: { entree: r.usage?.input_tokens || 0, sortie: r.usage?.output_tokens || 0 } };
}

const jour = () => new Date().toISOString().slice(0, 10);
async function etatLectureIA(env, user, reg) {
  const actif = reg["ia.actif"] === "1" && !!reg["ia.anthropic.cle"];
  const n = (await env.DB.prepare(`SELECT COUNT(*) AS n FROM ia_generations WHERE user_id = ? AND jour = ? AND discipline = 'lecture-sn'`).bind(user.id, jour()).first()).n;
  return { actif, restantes: Math.max(0, LECTURE_IA_PAR_JOUR - n), parJour: LECTURE_IA_PAR_JOUR };
}

// Routes : GET/POST /api/lecture-sn/ia
export async function routesLecture({ req, env, user, path, method, json, limite, tropDeTentatives, lireReglages, lireSecret, noterErreur }) {
  if (path !== "/api/lecture-sn/ia") return null;
  if (!estPaysLecture(user)) return json({ error: "Les fiches de lecture CI-CP sont proposées aux enseignants du Sénégal." }, 403);
  if (user.suspendu) return json({ error: "Votre compte est suspendu. Écrivez-nous sur WhatsApp." }, 403);
  const reg = await lireReglages(env), etat = await etatLectureIA(env, user, reg);
  if (method === "GET") return json(etat);
  if (method !== "POST") return json({ error: "Méthode non prise en charge." }, 405);
  const indispo = "L'aide par l'IA n'est pas disponible pour le moment. Écrivez vos mots et vos phrases vous-même, ou réessayez plus tard.";
  const { erreur, demande } = lireDemandeLecture(await req.json().catch(() => ({})));
  if (erreur) return json({ error: erreur }, 400);
  if (!etat.actif) return json({ error: indispo, ...etat }, 503);
  if (etat.restantes <= 0) return json({ error: `Vous avez utilisé vos ${LECTURE_IA_PAR_JOUR} propositions d'aujourd'hui. Revenez demain.`, ...etat }, 429);
  if (!(await limite(env, "ialect:" + user.id, 10, 3600_000))) return tropDeTentatives();
  const cle = await lireSecret(env, reg, "ia.anthropic.cle");
  if (!cle) return json({ error: indispo, ...etat }, 503);
  try {
    const { proposition, usage } = await genererLecture(env, cle, demande);
    await env.DB.prepare(`INSERT INTO ia_generations (user_id, jour, discipline, jetons_entree, jetons_sortie, cree_le) VALUES (?, ?, 'lecture-sn', ?, ?, ?)`)
      .bind(user.id, jour(), usage.entree, usage.sortie, Date.now()).run();
    return json({ proposition, restantes: etat.restantes - 1, parJour: LECTURE_IA_PAR_JOUR });
  } catch (e) {
    const raison = e instanceof ErreurIA ? e.raison : "panne";
    await noterErreur(env, "ia.lecture-sn", `${raison} ${e instanceof ErreurIA ? e.detail : e?.name || ""}`);
    if (raison === "refus") return json({ error: "L'IA n'a pas pu proposer de mots pour ce son. Écrivez-les vous-même ou changez le mot-clé." }, 422);
    if (raison === "occupe") return json({ error: "L'aide par l'IA est très demandée en ce moment. Réessayez dans une minute." }, 503);
    return json({ error: "L'aide par l'IA n'a pas répondu. Réessayez dans un instant ; si cela continue, écrivez-nous sur WhatsApp." }, 502);
  }
}
