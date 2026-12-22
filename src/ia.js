// Fichéo — aide par l'IA pour les fiches de leçon APC (du CP1 au CM2 ; au CP et au CE, hors français et maths).
// L'appel part du serveur uniquement, avec le kit officiel d'Anthropic (@anthropic-ai/sdk) ; la clé est un secret chiffré
// de l'admin (réglage « ia.anthropic.cle »), jamais envoyée au navigateur ni écrite dans un journal.
// Modèle choisi par le propriétaire (20/12/2026) : Claude Haiku 5.5, le moins cher. Réponse en JSON imposé (structured outputs, output_config.format),
// puis vérifiée et raccourcie ici : rien de ce que renvoie l'IA n'est pris tel quel.
import Anthropic from "@anthropic-ai/sdk";

export const IA_MODELE = "claude-haiku-5-5";
export const IA_PAR_JOUR = 5; // fiches générées au plus par enseignant et par jour (choix du propriétaire)
export const IA_NIVEAUX = ["CP1", "CP2", "CE1", "CE2", "CM1", "CM2"];
// Au CP et au CE, le français et les mathématiques se font en PNAPAS : pas de fiche de leçon APC pour ces matières
export const IA_PNAPAS = ["poesie", "lecture", "eo", "ee", "et1", "et2", "maths"];
// Mêmes disciplines et mêmes limites que l'application (public/app/repartition.js et lecons.js)
export const IA_DISCIPLINES = {
  poesie: "Poésie", lecture: "Lecture", eo: "Expression orale", ee: "Expression écrite", et1: "Exploitation de texte 1",
  et2: "Exploitation de texte 2", sciences: "Sciences", hg: "Histoire-géographie", edhc: "EDHC", aec: "AEC", maths: "Mathématiques", eps: "EPS",
};
const LIM = { lecon: 200, seance: 200, materiel: 300, documentation: 200, duree: 30, h: 40, c: 400, situation: 1500, phase: 120, ens: 1500, strat: 20, elev: 1500 };
const HAB_MAX = 8, DER_MAX = 15;

// Texte d'une entrée : une ligne, sans caractères de contrôle, raccourci
const ligne = (v, max) => String(v ?? "").replace(/[\u0000-\u001F\u007F]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
// Texte d'une sortie : garde les retours à la ligne (activités en plusieurs consignes)
const texte = (v, max) => String(v ?? "").replace(/\r\n?/g, "\n").replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, " ").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim().slice(0, max);

// Vérifie la demande de l'application. Renvoie { erreur } ou { demande }.
export function lireDemande(b) {
  b = b && typeof b === "object" ? b : {};
  const niveau = String(b.niveau || "");
  if (!IA_NIVEAUX.includes(niveau)) return { erreur: "Les fiches de leçon APC sont pour les classes du CP1 au CM2." };
  const discipline = String(b.discipline || "");
  if (!Object.prototype.hasOwnProperty.call(IA_DISCIPLINES, discipline)) return { erreur: "Choisissez la discipline." };
  if (/^C[PE]/.test(niveau) && IA_PNAPAS.includes(discipline)) return { erreur: "Au CP et au CE, le français et les mathématiques se préparent avec les plans de session (PNAPAS)." };
  const d = { niveau, discipline };
  for (const k of ["lecon", "seance", "materiel", "documentation", "duree"]) d[k] = ligne(b[k], LIM[k]);
  if (d.lecon.length < 3) return { erreur: "Écrivez d'abord la leçon." };
  const s = Number(b.semaine);
  d.semaine = Number.isInteger(s) && s >= 1 && s <= 32 ? s : null;
  return { demande: d };
}

const SYSTEME = `Tu aides des enseignants du primaire de Côte d'Ivoire (du CP1 au CM2) à préparer leurs fiches de leçon selon l'approche par les compétences (APC) des programmes éducatifs et guides d'exécution de la DPFC. Au CM1 et au CM2, toutes les matières suivent l'APC ; au CP et au CE, toutes les matières sauf le français et les mathématiques (qui suivent le PNAPAS). Adapte le vocabulaire, la longueur des consignes et les activités à l'âge des élèves du niveau indiqué.

À partir de l'en-tête de la fiche, rédige en français simple et correct :
1. Le tableau des habiletés et des contenus : 3 à 6 lignes. Chaque habileté est un verbe à l'infinitif avec une majuscule (par exemple Identifier, Connaître, Expliquer, Utiliser, Appliquer, Produire). Le contenu dit précisément sur quoi porte l'habileté, pour cette leçon et cette séance.
2. La situation d'apprentissage : 3 à 5 phrases, avec un contexte proche de la vie des élèves ivoiriens, une circonstance qui pose un problème, et les tâches que les élèves vont réaliser.
3. Le déroulement : 5 à 10 lignes, une par étape, dans l'ordre des phases Présentation (rappel, motivation), Développement (présentation de la situation, analyse et échanges, recherche ou manipulation, synthèse) et Évaluation (exercice d'application). Le champ « phase » donne la phase puis l'étape, par exemple « Présentation – Rappel ». Pour chaque étape : les activités de l'enseignant (consignes et questions précises), la stratégie pédagogique (TC pour le travail collectif, TI pour le travail individuel, TG pour le travail de groupe) et les activités des élèves (réponses et productions attendues).

Règles :
- Respecte la durée indiquée et le niveau de la classe.
- N'invente aucune référence : pas de manuel, de page, de numéro d'exercice ou de document officiel qui n'est pas dans l'en-tête.
- Pas de nom de personne réelle ; pour un exemple, utilise des prénoms courants en Côte d'Ivoire.
- Si l'en-tête est vague, reste général plutôt que d'inventer des détails.
- L'enseignant relira et corrigera ta proposition avant de l'imprimer.`;

const SCHEMA = {
  type: "object",
  properties: {
    habiletes: { type: "array", items: { type: "object", properties: { habilete: { type: "string" }, contenu: { type: "string" } }, required: ["habilete", "contenu"], additionalProperties: false } },
    situation: { type: "string" },
    deroulement: {
      type: "array",
      items: {
        type: "object",
        properties: { phase: { type: "string" }, activites_enseignant: { type: "string" }, strategie: { type: "string" }, activites_eleves: { type: "string" } },
        required: ["phase", "activites_enseignant", "strategie", "activites_eleves"],
        additionalProperties: false,
      },
    },
  },
  required: ["habiletes", "situation", "deroulement"],
  additionalProperties: false,
};

function message(d) {
  return [
    `Niveau : ${d.niveau}`,
    `Discipline : ${IA_DISCIPLINES[d.discipline]}`,
    `Leçon : ${d.lecon}`,
    d.seance ? `Séance : ${d.seance}` : "Séance : non précisée",
    d.materiel ? `Matériel : ${d.materiel}` : "Matériel : non précisé",
    d.documentation ? `Documentation : ${d.documentation}` : null,
    d.duree ? `Durée : ${d.duree}` : "Durée : non précisée",
    d.semaine ? `Semaine de l'année scolaire : ${d.semaine}` : null,
  ].filter(Boolean).join("\n");
}

// Remet la réponse de l'IA dans la forme de la fiche (mêmes clés et limites que l'application)
export function nettoyerFiche(o) {
  o = o && typeof o === "object" ? o : {};
  const habiletes = (Array.isArray(o.habiletes) ? o.habiletes : []).slice(0, HAB_MAX)
    .map((x) => ({ h: ligne(x?.habilete, LIM.h), c: texte(x?.contenu, LIM.c) })).filter((x) => x.h || x.c);
  const deroulement = (Array.isArray(o.deroulement) ? o.deroulement : []).slice(0, DER_MAX)
    .map((x) => ({ phase: ligne(x?.phase, LIM.phase), ens: texte(x?.activites_enseignant, LIM.ens), strat: ligne(x?.strategie, LIM.strat), elev: texte(x?.activites_eleves, LIM.elev) }))
    .filter((x) => x.phase || x.ens || x.elev);
  const situation = texte(o.situation, LIM.situation);
  if (!habiletes.length || !deroulement.length || !situation) return null;
  return { habiletes, situation, deroulement };
}

// Erreur rendue par genererLecon : `raison` sert au serveur (message pour l'enseignant, journal), jamais de texte de l'API
export class ErreurIA extends Error {
  constructor(raison, detail = "") { super(raison); this.raison = raison; this.detail = detail; }
}

// Appelle Claude et renvoie { fiche, usage }. En local (DEV_LOGIN=1), vise l'imitation de l'API des tests.
export async function genererLecon(env, cle, d) {
  const baseURL = env.DEV_LOGIN === "1" ? env.ANTHROPIC_TEST_BASE || "http://127.0.0.1:8790/anthropic" : undefined;
  const client = new Anthropic({ apiKey: cle, baseURL, timeout: 90_000, maxRetries: 1 });
  let r;
  try {
    r = await client.messages.create({
      model: IA_MODELE,
      max_tokens: 16000,
      thinking: { type: "adaptive" },
      output_config: { effort: "medium", format: { type: "json_schema", schema: SCHEMA } },
      system: SYSTEME,
      messages: [{ role: "user", content: message(d) }],
    });
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) throw new ErreurIA("cle", `${e.status}`);
    if (e instanceof Anthropic.RateLimitError || e instanceof Anthropic.OverloadedError) throw new ErreurIA("occupe", "429");
    if (e instanceof Anthropic.APIConnectionTimeoutError) throw new ErreurIA("panne", "délai dépassé");
    if (e instanceof Anthropic.APIError) throw new ErreurIA("panne", `${e.status ?? "réseau"} ${e.constructor.name}`);
    throw new ErreurIA("panne", e?.name || "inconnue");
  }
  const usage = { entree: r.usage?.input_tokens || 0, sortie: r.usage?.output_tokens || 0 };
  if (r.stop_reason === "refusal") throw new ErreurIA("refus", r.stop_details?.category || "");
  if (r.stop_reason === "max_tokens") throw new ErreurIA("panne", "max_tokens");
  // stop_reason vérifié d'abord, puis lecture du JSON nous-mêmes (rien n'est pris sans contrôle)
  let brut = null;
  try { brut = JSON.parse((r.content || []).filter((b) => b.type === "text").map((b) => b.text).join("")); } catch { brut = null; }
  const fiche = nettoyerFiche(brut);
  if (!fiche) throw new ErreurIA("panne", "réponse incomplète");
  return { fiche, usage };
}

// ---------- Photo d'une liste d'élèves → noms (tous les comptes, 5 photos par jour) ----------
// La photo est réduite dans le téléphone (JPEG), envoyée ici, transmise à Claude, puis oubliée : Fichéo ne la garde pas.
export const LISTE_PAR_JOUR = 5;
export const LISTE_MAX = 80; // élèves lus au plus sur une photo
const IMAGE_MAX = 1_500_000; // caractères base64 (≈ 1,1 Mo)

// Vérifie l'image envoyée : JPEG en base64. Renvoie { erreur } ou { image }.
export function lireImage(b) {
  const s = String((b && b.image) || "");
  if (!s) return { erreur: "Prenez d'abord la photo de la liste." };
  if (s.length > IMAGE_MAX) return { erreur: "La photo est trop lourde. Reprenez-la de plus près, ou en plusieurs fois." };
  if (!/^\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(s)) return { erreur: "Cette image n'a pas pu être lue. Reprenez la photo." };
  return { image: s };
}

const SYSTEME_LISTE = `Tu lis la photo d'une liste d'élèves d'une classe du primaire (Côte d'Ivoire ou Burkina Faso) : cahier d'appel, registre, liste imprimée ou écrite à la main.
Recopie le nom de chaque élève, dans l'ordre de la liste, tel qu'il est écrit (en général le NOM de famille puis les prénoms). Corrige seulement les majuscules : nom de famille en majuscules, prénoms avec une majuscule au début.
Pour le sexe : « G » ou « F » seulement si la liste l'indique (colonne Sexe, G/F, M/F, garçon/fille) ; sinon laisse vide. Ne devine jamais le sexe d'après le prénom.
Ignore tout ce qui n'est pas un nom d'élève : titres, nom de l'école ou de l'enseignant, numéros d'ordre, dates, notes, signatures, cases cochées.
Si la photo n'est pas une liste de noms ou si elle est trop floue pour lire les noms, mets « lisible » à false et une liste vide. N'invente aucun nom.`;

const SCHEMA_LISTE = {
  type: "object",
  properties: {
    lisible: { type: "boolean" },
    eleves: { type: "array", items: { type: "object", properties: { nom: { type: "string" }, sexe: { type: "string", enum: ["G", "F", ""] } }, required: ["nom", "sexe"], additionalProperties: false } },
  },
  required: ["lisible", "eleves"],
  additionalProperties: false,
};

// Nettoie la réponse : noms sur une ligne, sans numéro devant, sans doublon voisin, 80 au plus
export function nettoyerListe(o) {
  if (!o || typeof o !== "object" || !Array.isArray(o.eleves)) return null;
  const eleves = [];
  for (const e of o.eleves) {
    const nom = ligne(e && e.nom, 80).replace(/<[^>]*>/g, "").replace(/^\d+\s*[.)\-–:]?\s*/, "").replace(/[<>{}]/g, "").trim();
    if (nom.length < 2 || !/\p{L}/u.test(nom)) continue;
    const sexe = e.sexe === "G" || e.sexe === "F" ? e.sexe : "";
    if (eleves.length && eleves[eleves.length - 1].nom === nom) continue;
    eleves.push({ nom, sexe });
    if (eleves.length >= LISTE_MAX) break;
  }
  return { lisible: o.lisible !== false && eleves.length > 0, eleves };
}

// Appelle Claude avec la photo et renvoie { liste, usage }. Mêmes erreurs que genererLecon.
export async function lireListePhoto(env, cle, image) {
  const baseURL = env.DEV_LOGIN === "1" ? env.ANTHROPIC_TEST_BASE || "http://127.0.0.1:8790/anthropic" : undefined;
  const client = new Anthropic({ apiKey: cle, baseURL, timeout: 90_000, maxRetries: 1 });
  let r;
  try {
    r = await client.messages.create({
      model: IA_MODELE,
      max_tokens: 8000,
      output_config: { effort: "low", format: { type: "json_schema", schema: SCHEMA_LISTE } },
      system: SYSTEME_LISTE,
      messages: [{ role: "user", content: [
        { type: "image", source: { type: "base64", media_type: "image/jpeg", data: image } },
        { type: "text", text: "Recopie les noms des élèves de cette liste." },
      ] }],
    });
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) throw new ErreurIA("cle", `${e.status}`);
    if (e instanceof Anthropic.RateLimitError || e instanceof Anthropic.OverloadedError) throw new ErreurIA("occupe", "429");
    if (e instanceof Anthropic.APIConnectionTimeoutError) throw new ErreurIA("panne", "délai dépassé");
    if (e instanceof Anthropic.APIError) throw new ErreurIA("panne", `${e.status ?? "réseau"} ${e.constructor.name}`);
    throw new ErreurIA("panne", e?.name || "inconnue");
  }
  const usage = { entree: r.usage?.input_tokens || 0, sortie: r.usage?.output_tokens || 0 };
  if (r.stop_reason === "refusal") throw new ErreurIA("refus", r.stop_details?.category || "");
  if (r.stop_reason === "max_tokens") throw new ErreurIA("panne", "max_tokens");
  let brut = null;
  try { brut = JSON.parse((r.content || []).filter((b) => b.type === "text").map((b) => b.text).join("")); } catch { brut = null; }
  const liste = nettoyerListe(brut);
  if (!liste) throw new ErreurIA("panne", "réponse incomplète");
  return { liste, usage };
}
