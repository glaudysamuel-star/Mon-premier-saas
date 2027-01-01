// Fichéo — banque de fiches toutes prêtes (demande du propriétaire, 31/12/2026).
// Les fiches sont produites UNE fois par niveau par l'IA (depuis l'admin, une fiche par appel), relues et publiées par le
// propriétaire, puis données aux maîtres qui ont droit à l'aide par l'IA (premiers abonnés, formule « Fiches de leçon + IA » déjà achetée,
// ou abonnés à l'année jusqu'au 6 janvier 2027 : même droit que l'IA, décidé par le serveur, droitBanque).
// Une fiche par séance : (niveau, discipline, partie, semaine, séance). Nombre et durée des séances de chaque semaine : emploi du
// temps officiel du CM1 2026-2027 (DPFC, envoyé par le propriétaire le 31/12/2026), DEFAUT ci-dessous ; le propriétaire peut
// changer le nombre dans l'admin. Séances de remédiation, renforcement, évaluation et récupération : pas de fiche à part.
// Situation personnalisée : l'IA écrit [ÉCOLE] et [LOCALITÉ] ; l'application les remplace par l'école et le secteur du maître.
// Début : CM1, semaines 11 à 20 (décembre à février), pour les maîtres qui reprennent en janvier avec des leçons de décembre.
import { lireDemande, genererLecon, ErreurIA } from "./ia.js";
import { lireReglages, lireSecret } from "./secrets.js";
import { PLAN_CE2, CE2_THEMES, entreeCe2, enteteCe2 } from "./banque-ce2.js";

export const BANQUE_NIVEAUX = ["CM1", "CE2", "CM2", "CE1", "CP2", "CP1"];
// Modèle de la fiche : au CP et au CE, français et maths en fiche pratique PNAPAS ; le reste (et tout le CM) en fiche de leçon APC
const PNAPAS = ["poesie", "lecture", "eo", "ee", "et1", "et2", "ecriture", "maths"];
export const modeleDe = (niv, k) => (/^C[PE][12]$/.test(niv) && PNAPAS.includes(k) ? "pnapas" : "apc");
export const BANQUE_SEMAINES = [11, 20];
const DISC = ["poesie", "lecture", "eo", "ee", "et1", "et2", "ecriture", "maths", "sciences", "hg", "edhc", "aec", "eps"];
const VOLETS = { et1: ["vocabulaire", "orthographe"], et2: ["grammaire", "conjugaison"] };
const SEANCES_MAX = 10;
// Emplois du temps officiels 2026-2027 (DPFC, « Emploi du temps de l'enseignement primaire du CP1 au CM2 », PDF envoyé par le
// propriétaire le 31/12/2026) : durée de chaque séance de la semaine, dans l'ordre (lundi, mardi, jeudi, vendredi).
// Pas de fiche à part pour les séances de remédiation, renforcement, évaluation, récupération, soutien, dictée, lecture
// récréative ou d'animation, chant, comptine et activités coopératives. CP1 : emploi du temps des semaines 9 à 32 (les semaines
// 1 à 8, période de pré-lecture : discrimination auditive et visuelle, graphisme, enrichissement du vocabulaire, n'ont pas de
// discipline dans Fichéo). Au CP, l'écriture fait partie de la lecture-écriture. Au CE, « AEC/EDHC » est une seule plage :
// une fiche de chaque est prévue, le propriétaire peut en mettre une à 0 dans l'admin.
const CP = { lecture: ["25 min", "30 min", "30 min", "25 min", "30 min", "25 min", "30 min", "30 min", "25 min", "30 min"],
  eo: Array(10).fill("25 min"), ee: ["30 min", "30 min"], poesie: ["20 min", "20 min"], maths: ["45 min", "45 min", "45 min"], edhc: ["35 min"], aec: ["30 min"] };
const CM = { poesie: ["25 min", "20 min"], lecture: ["30 min", "30 min", "30 min", "30 min"], eo: ["25 min", "25 min", "25 min"], ee: ["30 min", "35 min", "35 min"],
  et1: ["25 min"], et2: ["25 min"], maths: ["45 min", "45 min", "45 min"], sciences: ["35 min", "35 min"], hg: ["30 min"], edhc: ["30 min"], aec: ["35 min"], eps: ["35 min"] };
const DEFAUT = {
  CP1: { ...CP, eps: ["30 min"] },
  CP2: { ...CP, eps: ["35 min"] },
  CE1: { lecture: ["35 min", "30 min", "35 min", "30 min"], eo: ["25 min", "25 min", "25 min"], ee: ["30 min", "30 min", "30 min"], poesie: ["25 min", "20 min"],
    ecriture: ["20 min", "20 min"], et1: ["25 min"], et2: ["25 min"], maths: ["45 min", "45 min", "45 min"], sciences: ["35 min", "35 min"], hg: ["30 min"],
    edhc: ["35 min"], aec: ["35 min"], eps: ["35 min"] },
  CE2: { lecture: ["35 min", "30 min", "30 min", "35 min"], eo: ["25 min", "25 min", "25 min"], ee: ["30 min", "30 min", "30 min"], poesie: ["20 min", "25 min"],
    ecriture: ["20 min", "20 min"], et1: ["25 min"], et2: ["25 min"], maths: ["45 min", "45 min", "45 min"], sciences: ["35 min", "35 min"], hg: ["30 min"],
    edhc: ["30 min"], aec: ["30 min"], eps: ["40 min"] },
  CM1: CM,
  CM2: CM,
};
export const EMPLOI_DU_TEMPS = DEFAUT;
const nbDefaut = (niv, k) => DEFAUT[niv]?.[k]?.length ?? 0;
const dureeDefaut = (niv, k, n) => DEFAUT[niv]?.[k]?.[n - 1] || DEFAUT[niv]?.[k]?.at(-1) || "";
// Ce que l'IA reçoit en plus pour une fiche de la banque (moins de 300 caractères : limite de la demande écrite)
const CONSIGNE = (n, total) => `Fiche commune à toutes les classes. Dans la situation, écris [ÉCOLE] à la place du nom de l'école et [LOCALITÉ] à la place de la ville ou du village.${total > 1 ? ` Séance ${n} sur ${total} de cette leçon dans la semaine : ne refais pas les séances d'avant.` : ""}`;

// CE2 : l'IA suit le modèle des fiches pratiques ; la mise en situation est une étape du déroulement (moins de 300 caractères)
const CONSIGNE_CE2 = "Fiche commune à toutes les classes : dans la mise en situation, écris [ÉCOLE] pour le nom de l'école et [LOCALITÉ] pour la ville ou le village. Les contenus : 2 ou 3 lignes. Fais seulement cette séance-ci.";

export function schemaBanque(db) {
  return [
    db.prepare(`CREATE TABLE IF NOT EXISTS banque_fiches (id TEXT PRIMARY KEY, niveau TEXT NOT NULL, discipline TEXT NOT NULL, volet TEXT NOT NULL DEFAULT '',
      semaine INTEGER NOT NULL, seance INTEGER NOT NULL, lecon TEXT NOT NULL, duree TEXT NOT NULL DEFAULT '', fiche TEXT NOT NULL,
      statut TEXT NOT NULL DEFAULT 'brouillon', maj INTEGER NOT NULL, cree_le INTEGER NOT NULL, UNIQUE (niveau, discipline, volet, semaine, seance))`),
    // Essai gratuit : une fiche toute prête par matière (choix du propriétaire, 31/12/2026)
    db.prepare(`CREATE TABLE IF NOT EXISTS banque_essai (user_id TEXT NOT NULL, discipline TEXT NOT NULL, banque_id TEXT NOT NULL, cree_le INTEGER NOT NULL, PRIMARY KEY (user_id, discipline))`),
    db.prepare(`CREATE TABLE IF NOT EXISTS banque_seances (niveau TEXT NOT NULL, discipline TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (niveau, discipline))`),
  ];
}

const ligne = (v, max) => String(v ?? "").replace(/[\u0000-\u001F\u007F]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
const texte = (v, max) => String(v ?? "").replace(/\r\n?/g, "\n").replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, " ").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim().slice(0, max);
const ILL = ["bande", "numeration", "base10", "carres", "operation", "fraction", "syllabes", "etiquettes", "frise", "terrain", "objets", "formes"];

// Fiche corrigée dans l'admin : mêmes clés et limites que l'application
function nettoyer(f) {
  f = f && typeof f === "object" ? f : {};
  const habiletes = (Array.isArray(f.habiletes) ? f.habiletes : []).slice(0, 8).map((x) => ({ h: ligne(x?.h, 40), c: texte(x?.c, 400) })).filter((x) => x.h || x.c);
  const deroulement = (Array.isArray(f.deroulement) ? f.deroulement : []).slice(0, 24).map((x) => {
    const r = { phase: ligne(x?.phase, 120), ens: texte(x?.ens, 1500), strat: ligne(x?.strat, 20), elev: texte(x?.elev, 1500) };
    if (x?.ill && ILL.includes(x.ill.t) && ligne(x.ill.d, 160)) r.ill = { t: x.ill.t, d: ligne(x.ill.d, 160) };
    if (["Je fais", "Nous faisons", "Tu fais"].includes(x?.mod)) r.mod = x.mod;
    return r;
  }).filter((x) => x.phase || x.ens || x.elev);
  const r = { habiletes, situation: texte(f.situation, 1500), deroulement, competence: ligne(f.competence, 300), theme: ligne(f.theme, 200) };
  if (ligne(f.seanceNom, 200)) r.seanceNom = ligne(f.seanceNom, 200);
  if (ligne(f.titre, 200)) r.titre = ligne(f.titre, 200);
  return r;
}

// Le maître a-t-il droit à la banque ? Même droit que l'aide par l'IA (fourni par le serveur principal)
async function droitBanque(ctx, user) {
  return (await accesBanque(ctx, user)).droit;
}
// droit : toute la banque ; essai : essai gratuit en cours, une fiche toute prête par matière (choix du propriétaire, 31/12/2026)
async function accesBanque(ctx, user) {
  if (!user || user.suspendu) return { droit: false, essai: false };
  const e = await ctx.etatIA(ctx.env, user);
  // Formule « Fiches toutes prêtes » au trimestre (src/paiement.js) : toute la banque jusqu'à la fin du trimestre payé
  const pretes = (user.pretes_jusqua || 0) > Date.now();
  return { droit: !!e.abonne || pretes, essai: !e.abonne && !pretes && !!e.essai };
}
async function essaiPris(env, userId) {
  const r = await env.DB.prepare(`SELECT discipline, banque_id FROM banque_essai WHERE user_id = ?`).bind(userId).all();
  return Object.fromEntries((r.results || []).map((x) => [x.discipline, x.banque_id]));
}

// CE2, français et maths : le plan et l'en-tête des « Fiches pratiques – Français CE2 » (src/banque-ce2.js, 31/12/2026)
const planCe2 = (niv, k) => niv === "CE2" && modeleDe(niv, k) === "pnapas";
const ligneVue = (r) => ({ id: r.id, niveau: r.niveau, modele: modeleDe(r.niveau, r.discipline), discipline: r.discipline, volet: r.volet, semaine: r.semaine, seance: r.seance, lecon: r.lecon, duree: r.duree, statut: r.statut, maj: r.maj,
  ...(planCe2(r.niveau, r.discipline) ? { ce2: enteteCe2(r) } : {}) });
// Les fiches PNAPAS du CE2 faites avant ce plan ne sont plus données aux maîtres
const horsPlan = (r) => planCe2(r.niveau, r.discipline) && !entreeCe2(r);

export async function routesBanque(ctx) {
  const { req, env, user, path, method, json, journal } = ctx;

  // ---------- Maîtres : liste des fiches publiées, puis leur contenu ----------
  if (path === "/api/banque" && method === "GET") {
    const niveau = new URL(req.url).searchParams.get("niveau") || "";
    if (!BANQUE_NIVEAUX.includes(niveau)) return json({ niveaux: BANQUE_NIVEAUX, fiches: [], droit: false });
    const { droit, essai } = await accesBanque(ctx, user);
    const r = await env.DB.prepare(`SELECT id, niveau, discipline, volet, semaine, seance, lecon, duree, statut, maj FROM banque_fiches
      WHERE niveau = ? AND statut = 'publiee' ORDER BY semaine, discipline, volet, seance`).bind(niveau).all();
    return json({ niveaux: BANQUE_NIVEAUX, droit, ...(essai ? { essai: true, essaiPris: await essaiPris(env, user.id) } : {}), fiches: (r.results || []).filter((x) => !horsPlan(x)).map(ligneVue) });
  }
  if (path === "/api/banque/contenu" && method === "GET") {
    const acces = await accesBanque(ctx, user);
    if (!acces.droit && !acces.essai) return json({ error: "Les fiches toutes prêtes s'ajoutent à l'abonnement à l'année, avec la formule « Fiches toutes prêtes » au trimestre.", droit: false }, 403);
    const q = new URL(req.url).searchParams, niveau = q.get("niveau") || "", de = Number(q.get("de")), a = Number(q.get("a"));
    if (!BANQUE_NIVEAUX.includes(niveau) || !Number.isInteger(de) || !Number.isInteger(a) || de < 1 || a > 32 || a < de || a - de > 6)
      return json({ error: "Choisissez un mois de l'année scolaire." }, 400);
    const ids = (q.get("ids") || "").split(",").filter((x) => /^bq[a-z0-9]{6,40}$/.test(x)).slice(0, 200);
    // Essai : une seule fiche à la fois, la première prise dans une matière reste celle de l'essai (le serveur le décide)
    if (!acces.droit) {
      if (ids.length !== 1) return json({ error: "Pendant l'essai, ajoutez une fiche toute prête par matière à vos fiches. Pour toutes les fiches du trimestre : formule « Fiches toutes prêtes ».", droit: false, essai: true }, 403);
      const x = await env.DB.prepare(`SELECT * FROM banque_fiches WHERE id = ? AND niveau = ? AND statut = 'publiee'`).bind(ids[0], niveau).first();
      if (!x || horsPlan(x)) return json({ fiches: [] });
      await env.DB.prepare(`INSERT OR IGNORE INTO banque_essai (user_id, discipline, banque_id, cree_le) VALUES (?, ?, ?, ?)`).bind(user.id, x.discipline, x.id, Date.now()).run();
      const pris = (await env.DB.prepare(`SELECT banque_id FROM banque_essai WHERE user_id = ? AND discipline = ?`).bind(user.id, x.discipline).first())?.banque_id;
      if (pris !== x.id) return json({ error: "Pendant l'essai, une fiche toute prête par matière : vous avez déjà pris celle de cette matière. Les autres s'ajoutent avec la formule « Fiches toutes prêtes » au trimestre.", droit: false, essai: true }, 403);
      const n = (await env.DB.prepare(`SELECT n FROM banque_seances WHERE niveau = ? AND discipline = ?`).bind(niveau, x.discipline).first())?.n;
      return json({ fiches: [{ ...ligneVue(x), total: n ?? nbDefaut(niveau, x.discipline), fiche: JSON.parse(x.fiche) }] });
    }
    const r = ids.length
      ? await env.DB.prepare(`SELECT * FROM banque_fiches WHERE niveau = ? AND statut = 'publiee' AND id IN (${ids.map(() => "?").join(",")})`).bind(niveau, ...ids).all()
      : await env.DB.prepare(`SELECT * FROM banque_fiches WHERE niveau = ? AND statut = 'publiee' AND semaine BETWEEN ? AND ? ORDER BY semaine, discipline, volet, seance`).bind(niveau, de, a).all();
    const reg = Object.fromEntries(((await env.DB.prepare(`SELECT discipline, n FROM banque_seances WHERE niveau = ?`).bind(niveau).all()).results || []).map((x) => [x.discipline, x.n]));
    return json({ fiches: (r.results || []).filter((x) => !horsPlan(x)).map((x) => ({ ...ligneVue(x), total: reg[x.discipline] ?? nbDefaut(niveau, x.discipline), fiche: JSON.parse(x.fiche) })) });
  }

  // ---------- Admin : régler, produire, relire, publier ----------
  if (!path.startsWith("/api/admin/banque")) return null;
  if (path === "/api/admin/banque" && method === "GET") {
    const niveau = new URL(req.url).searchParams.get("niveau") || BANQUE_NIVEAUX[0];
    if (!BANQUE_NIVEAUX.includes(niveau)) return json({ error: "Niveau inconnu." }, 400);
    const [f, s, c] = await env.DB.batch([
      env.DB.prepare(`SELECT id, niveau, discipline, volet, semaine, seance, lecon, duree, statut, maj, nouvelle IS NOT NULL AS a_nouvelle FROM banque_fiches WHERE niveau = ? ORDER BY semaine, discipline, volet, seance`).bind(niveau),
      env.DB.prepare(`SELECT discipline, n FROM banque_seances WHERE niveau = ?`).bind(niveau),
      env.DB.prepare(`SELECT COUNT(*) AS n, COALESCE(SUM(jetons_entree), 0) AS e, COALESCE(SUM(jetons_sortie), 0) AS s FROM ia_generations WHERE discipline LIKE 'banque-%'`),
    ]);
    return json({ niveaux: BANQUE_NIVEAUX, semaines: BANQUE_SEMAINES, niveau, fiches: (f.results || []).map((x) => ({ ...ligneVue(x), nouvelle: !!x.a_nouvelle })),
      seances: { ...Object.fromEntries(DISC.map((k) => [k, nbDefaut(niveau, k)])), ...Object.fromEntries((s.results || []).map((x) => [x.discipline, x.n])) },
      durees: Object.fromEntries(DISC.map((k) => [k, DEFAUT[niveau]?.[k] || []])), ia: c.results?.[0] || { n: 0, e: 0, s: 0 },
      ...(niveau === "CE2" ? { planPn: PLAN_CE2.map((x) => ({ niveau, discipline: x.discipline, volet: x.volet, semaine: x.semaine, seance: x.seance, lecon: x.sequence, nom: x.seanceNom, ficheNo: x.ficheNo })) } : {}) });
  }
  if (path === "/api/admin/banque/seances" && method === "PUT") {
    const b = await req.json().catch(() => ({}));
    const n = Number(b.n);
    if (!BANQUE_NIVEAUX.includes(b.niveau) || !DISC.includes(b.discipline) || !Number.isInteger(n) || n < 0 || n > SEANCES_MAX)
      return json({ error: `Écrivez un nombre de séances de 0 à ${SEANCES_MAX}.` }, 400);
    await env.DB.prepare(`INSERT INTO banque_seances (niveau, discipline, n) VALUES (?, ?, ?) ON CONFLICT (niveau, discipline) DO UPDATE SET n = excluded.n`).bind(b.niveau, b.discipline, n).run();
    return json({ ok: true });
  }
  if (path === "/api/admin/banque/produire" && method === "POST") {
    const b = await req.json().catch(() => ({}));
    const semaine = Number(b.semaine), seance = Number(b.seance);
    // CE2, français et maths : seulement les séances du plan du modèle, avec leur séquence, leur séance et leur durée
    const e = planCe2(b.niveau, b.discipline) ? entreeCe2({ ...b, semaine, seance, volet: String(b.volet || "") }) : null;
    if (planCe2(b.niveau, b.discipline) && !e) return json({ error: "Cette séance n'est pas dans le plan du CE2." }, 400);
    const volet = e ? e.volet : VOLETS[b.discipline] ? (VOLETS[b.discipline].includes(b.volet) ? b.volet : null) : "";
    if (!e && (!BANQUE_NIVEAUX.includes(b.niveau) || !DISC.includes(b.discipline) || volet === null || !Number.isInteger(semaine) || semaine < BANQUE_SEMAINES[0] || semaine > BANQUE_SEMAINES[1]
      || !Number.isInteger(seance) || seance < 1 || seance > SEANCES_MAX)) return json({ error: "Fiche à produire mal décrite." }, 400);
    const total = e ? e.total : (await env.DB.prepare(`SELECT n FROM banque_seances WHERE niveau = ? AND discipline = ?`).bind(b.niveau, b.discipline).first())?.n ?? nbDefaut(b.niveau, b.discipline);
    if (seance > total) return json({ error: "Séance au-delà du nombre réglé pour cette discipline." }, 400);
    const deja = await env.DB.prepare(`SELECT id, statut FROM banque_fiches WHERE niveau = ? AND discipline = ? AND volet = ? AND semaine = ? AND seance = ?`)
      .bind(b.niveau, b.discipline, volet, semaine, seance).first();
    if (deja && deja.statut === "publiee" && !b.refaire) return json({ error: "Cette fiche est déjà publiée." }, 409);
    const lecon = e ? e.sequence : ligne(b.lecon, 200), duree = e ? e.duree : ligne(b.duree, 30) || dureeDefaut(b.niveau, b.discipline, seance);
    // Dictée préparée : l'administration reprend le texte de la préparation (même semaine), s'il est déjà produit
    const texteDictee = e?.volet === "dictee" && seance === 2 ? JSON.parse((await env.DB.prepare(`SELECT COALESCE(nouvelle, fiche) AS fiche FROM banque_fiches WHERE niveau = 'CE2' AND discipline = 'et1' AND volet = 'dictee' AND semaine = ? AND seance = 1`).bind(semaine).first())?.fiche || "{}").situation || "" : "";
    const { erreur, demande } = lireDemande(e ? { niveau: "CE2", modele: "pnapas", discipline: b.discipline, volet, lecon, semaine, duree,
      theme: e.theme ? `Thème ${e.theme} : ${CE2_THEMES[e.theme]}` : e.domaine || "",
      seance: e.discipline === "maths" ? `${e.volet === "renforcement" ? "Séance de renforcement" : "Séance d'acquisition systématique"} – séance ${e.seance} de la semaine : ${e.seanceNom}` : e.total > 1 ? `Séance ${e.seance}/${e.total} – ${e.seanceNom}` : "Séance unique",
      texte: texteDictee, consigne: CONSIGNE_CE2 }
      : { niveau: b.niveau, modele: modeleDe(b.niveau, b.discipline), discipline: b.discipline, volet, lecon, semaine,
      competence: b.competence, theme: b.theme, precedente: b.precedente, seance: `${lecon} (${seance})`, duree, consigne: CONSIGNE(seance, total) });
    if (erreur) return json({ error: erreur }, 400);
    const cle = await lireSecret(env, await lireReglages(env), "ia.anthropic.cle");
    if (!cle) return json({ error: "La clé de l'IA n'est pas enregistrée (Réglages → IA)." }, 503);
    try {
      const { fiche, usage } = await genererLecon(env, cle, demande);
      const now = Date.now(), id = deja?.id || "bq" + crypto.randomUUID().replace(/-/g, "").slice(0, 20);
      const garder = deja && deja.statut === "publiee"; // refaite : les maîtres gardent la fiche publiée jusqu'à la publication de la nouvelle
      await env.DB.batch([
        garder ? env.DB.prepare(`UPDATE banque_fiches SET nouvelle = ?, maj = ? WHERE id = ?`).bind(JSON.stringify(nettoyer(fiche)), now, id) :
        env.DB.prepare(`INSERT INTO banque_fiches (id, niveau, discipline, volet, semaine, seance, lecon, duree, fiche, statut, maj, cree_le) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'brouillon', ?, ?)
          ON CONFLICT (niveau, discipline, volet, semaine, seance) DO UPDATE SET lecon = excluded.lecon, duree = excluded.duree, fiche = excluded.fiche, statut = 'brouillon', maj = excluded.maj`)
          .bind(id, b.niveau, b.discipline, volet, semaine, seance, lecon, duree, JSON.stringify(nettoyer(fiche)), now, now),
        env.DB.prepare(`INSERT INTO ia_generations (user_id, jour, discipline, jetons_entree, jetons_sortie, cree_le) VALUES (?, ?, ?, ?, ?, ?)`)
          .bind(user.id, new Date(now).toISOString().slice(0, 10), "banque-" + b.discipline, usage.entree, usage.sortie, now),
      ]);
      return json({ ok: true, id });
    } catch (e) {
      const raison = e instanceof ErreurIA ? e.raison : "panne";
      if (raison === "occupe") return json({ error: "L'IA est très demandée : Fichéo réessaiera dans une minute." }, 503);
      if (raison === "cle") return json({ error: "La clé de l'IA est refusée : vérifiez-la dans Réglages → IA." }, 502);
      return json({ error: "L'IA n'a pas pu faire cette fiche. Réessayez." }, 502);
    }
  }
  const m = path.match(/^\/api\/admin\/banque\/(bq[a-z0-9]{6,40})$/);
  if (m && method === "GET") {
    const r = await env.DB.prepare(`SELECT * FROM banque_fiches WHERE id = ?`).bind(m[1]).first();
    if (!r) return json({ error: "Fiche introuvable." }, 404);
    // Relecture : la nouvelle version si elle attend, sinon la fiche en ligne
    return json({ ...ligneVue(r), nouvelle: !!r.nouvelle, fiche: JSON.parse(r.nouvelle || r.fiche) });
  }
  if (m && method === "PUT") {
    const b = await req.json().catch(() => ({}));
    const r = await env.DB.prepare(`SELECT id, statut, nouvelle IS NOT NULL AS a_nouvelle FROM banque_fiches WHERE id = ?`).bind(m[1]).first();
    if (!r) return json({ error: "Fiche introuvable." }, 404);
    const statut = ["brouillon", "publiee"].includes(b.statut) ? b.statut : r.statut;
    const sets = ["statut = ?", "maj = ?"], vals = [statut, Date.now()];
    // Une correction va dans la nouvelle version si elle attend ; la publier la met en ligne à la place de l'ancienne
    if (b.fiche) { const f = nettoyer(b.fiche); if (!f.deroulement.length) return json({ error: "La fiche doit garder au moins une étape." }, 400); sets.push(r.a_nouvelle && !(statut === "publiee" && b.statut) ? "nouvelle = ?" : "fiche = ?"); vals.push(JSON.stringify(f)); }
    if (r.a_nouvelle && b.statut === "publiee") { if (!b.fiche) sets.push("fiche = nouvelle"); sets.push("nouvelle = NULL"); }
    if (b.duree !== undefined) { sets.push("duree = ?"); vals.push(ligne(b.duree, 30)); }
    if (b.lecon !== undefined) { const l = ligne(b.lecon, 200); if (l.length < 3) return json({ error: "Écrivez la leçon." }, 400); sets.push("lecon = ?"); vals.push(l); }
    await env.DB.prepare(`UPDATE banque_fiches SET ${sets.join(", ")} WHERE id = ?`).bind(...vals, m[1]).run();
    if (statut !== r.statut) await journal(env, user, statut === "publiee" ? "banque.publier" : "banque.retirer", m[1]);
    return json({ ok: true });
  }
  if (m && method === "DELETE") {
    await env.DB.prepare(`DELETE FROM banque_fiches WHERE id = ?`).bind(m[1]).run();
    await journal(env, user, "banque.supprimer", m[1]);
    return json({ ok: true });
  }
  return null;
}
