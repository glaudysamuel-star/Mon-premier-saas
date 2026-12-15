// Fichéo — version 3, étape 5 (partie 2) : bulletins du conseiller pédagogique (MODELES_CONSEILLER.md).
// Trois modèles : « visite » (bulletin de visite de classe du primaire, appréciations TB à INSF ; seules les rubriques
// visibles sur la photo reçue sont reprises), « inspection » (bulletin d'inspection pédagogique de l'IEPP Divo 3, noté sur 100)
// et « competences » (bulletin de visite de classe : développement de compétences, IEPP Divo 3, recto-verso, TS à NA).
// Un bulletin appartient au conseiller qui l'a rempli : lui seul le voit, le modifie, l'imprime et le supprime.
// Tout est vérifié ici, par le serveur.

// Grille d'observation (III) : rubriques et éléments d'appréciation, dans l'ordre du modèle.
// Les clés sont enregistrées : ne jamais renommer une clé existante (les anciens bulletins la gardent).
export const GRILLE = [
  { k: "contenu", nom: "Contenu", elements: [
    ["programme", "Conformité avec le programme"],
    ["progression", "Conformité avec la progression"],
    ["justesse", "Justesse du contenu académique"],
    ["plan", "Cohérence du plan"],
  ] },
  { k: "methodo", nom: "Méthodologie et aptitudes pédagogiques", elements: [
    ["fiche", "Qualité de la fiche de préparation de la leçon"],
    ["participation", "Participation effective des élèves aux activités d’enseignement-apprentissage"],
    ["demarche", "Respect de la démarche de la discipline"],
    ["questionnement", "Qualité du questionnement et des consignes"],
    ["appreciation", "Pertinence de l’appréciation des réponses"],
    ["expression", "Qualité de l’expression"],
    ["temps", "Gestion du temps"],
    ["tableau", "Utilisation du tableau et de l’espace"],
    ["materiels", "Utilisation des matériels didactiques"],
    ["presence", "Présence en classe (circulation active, gestion des incidents, gestion de la discipline)"],
  ] },
  { k: "documents", nom: "Tenue des documents de classe", elements: [
    ["registre", "Registre d’appel"],
    ["journal", "Cahier journal"],
  ] },
];
export const NOTES = ["TB", "B", "AB", "P", "INSF"];
const CLES = new Set(GRILLE.flatMap((r) => r.elements.map(([k]) => k)));

// Bulletin d'inspection pédagogique (IEPP Divo 3) : une note par élément (demi-points), sur le maximum du modèle.
// Poids des rubriques : 10, 20, 50, 15 et 5 points, total 100. Clés enregistrées : ne jamais en renommer une.
export const GRILLE_INSPECTION = [
  { k: "aspect", nom: "Aspect de la classe", elements: [
    ["proprete", "Propreté", 3], ["decoration", "Décoration", 2], ["murs", "Animation pédagogique des murs", 3], ["rangement", "Rangement du matériel didactique", 2],
  ] },
  { k: "contenu", nom: "Contenu du cours / de l’activité", elements: [
    ["programme", "Conformité avec le programme", 5], ["progression", "Conformité avec la progression", 5],
    ["justesse", "Justesse du contenu académique", 5], ["plan", "Cohérence du plan", 5],
  ] },
  { k: "methodo", nom: "Méthodologie et aptitudes pédagogiques", elements: [
    ["fiche", "Qualité de la fiche de préparation de la leçon", 5],
    ["participation", "Participation effective des élèves aux activités d’enseignement-apprentissage", 5],
    ["demarche", "Respect de la démarche de la discipline", 5],
    ["supports", "Exploitation des supports et des matériels didactiques", 5],
    ["questionnaire", "Qualité du questionnaire et des consignes", 5],
    ["appreciation", "Pertinence de l’appréciation des réponses des élèves", 3],
    ["expression", "Qualité de l’expression", 3],
    ["temps", "Gestion du temps", 5],
    ["tableau", "Utilisation du tableau et de l’espace", 5],
    ["evaluation", "Conduite de l’activité d’évaluation", 5],
    ["presence", "Présence en classe (circulation active, gestion des incidents, gestion de la discipline.)", 4],
  ] },
  { k: "documents", nom: "Tenue des documents de classe", elements: [
    ["registre", "Registre d’appel", 3], ["journal", "Cahier journal", 3], ["notes", "Registre de notes", 3],
    ["suivi", "Cahier de suivi pédagogique", 2], ["cahiers", "Cahier des élèves", 2], ["affichages", "Affichages obligatoires", 2],
  ] },
  { k: "tenue", nom: "Tenue et présentation", elements: [
    ["tenueEnseignant", "Tenue vestimentaire de l’enseignant", 3], ["tenueEleves", "Tenue vestimentaire des élèves", 2],
  ] },
];
// Bulletin de visite de classe : développement de compétences (IEPP Divo 3). Chaque rubrique porte sa partie
// (Organisation, Animation, Évaluation) ; certaines n'ont pas de nom sur le modèle (nom vide), une a deux sous-parties.
export const GRILLE_COMPETENCES = [
  { k: "aspect", section: "Organisation", nom: "Aspect de la classe", elements: [
    ["proprete", "Propreté de la classe"], ["decoration", "Décoration de la classe"], ["rangement", "Rangement des outils, du matériel didactique et pédagogique"],
  ] },
  { k: "auxiliaires", section: "Organisation", nom: "Auxiliaires pédagogiques", elements: [
    ["registre", "Registre d’appel renseigné"], ["journal", "Cahier journal renseigné"], ["notes", "Registre de notes rempli"],
    ["observations", "Cahier d’observations renseigné"], ["cahiers", "Cahiers des élèves régulièrement corrigés"], ["affichages", "Affichages obligatoires à jour"],
  ] },
  { k: "preparation", section: "Organisation", nom: "Préparation des activités d’enseignement-apprentissage", elements: [
    ["ficheDispo", "Disponibilité de la fiche de préparation de la séance/séquence"],
    ["ficheConforme", "Conformité de la fiche de séance/séquence avec la progression des contenus d’enseignement-apprentissage"],
    ["habiletes", "Habiletés et contenus de la fiche de séance/séquences"],
    ["phases", "Respect des phases didactiques de la fiche de séance / séquence d’acquisition systématique"],
    ["etapes", "Respect des étapes méthodologiques de la fiche de séance / séquence"],
    ["quantite", "Quantité du support didactique"], ["materiel", "Matériel / outil didactique adapté à l’activité"],
  ] },
  { k: "debut", section: "Animation", nom: "", elements: [
    ["routine", "Méthodologie de la routine"], ["prerequis", "Administration du préréquis"], ["situation", "Exploitation de la situation d’apprentissage/ évaluation"],
  ] },
  { k: "pratiquesCP", section: "Animation", nom: "Pratiques enseignantes", sous: "Mise en œuvre des pratiques enseignantes au CP", elements: [
    ["cpLecture", "La lecture individuelle à voix haute dans son propre livre (en lecture) / la manipulation (en mathématiques)"],
    ["cpCorrection", "La correction individuelle (feed-back correctif) (en lecture) / la schématisation (en mathématiques)"],
    ["cpMots", "L’explication des mots nouveaux et compréhension (en lecture) / le questionnement (comment et pourquoi) en mathématiques"],
  ] },
  { k: "pratiquesCE", section: "Animation", nom: "Pratiques enseignantes", sous: "Mise en œuvre des pratiques enseignantes au CE et CM", elements: [
    ["ceLecture", "La lecture individuelle à voix haute dans son propre livre et le feedback correctif (en lecture) / la manipulation (en mathématiques)"],
    ["ceSilence", "La lecture silencieuse dans son propre livre/ la schématisation (en mathématiques)"],
    ["ceRetour", "Le retour sur le texte (compréhension) / le questionnement (comment et pourquoi) en mathématiques"],
  ] },
  { k: "autres", section: "Animation", nom: "Autres aspects de l’animation", elements: [
    ["etapesPhase", "Respect des étapes de chaque phase didactique (présentation, développement et évaluation)"],
    ["phasesLecture", "Respect des phases d’apprentissage (en lecture)"],
    ["supports", "Exploitation des supports, outils et matériels didactiques"],
    ["interMaitre", "Interaction enseignant-élèves"], ["interEleves", "Interaction élèves-élèves"], ["langage", "Langage de l’enseignant adapté"],
    ["questions", "Qualité des questions et des consignes"], ["strategies", "Respect des stratégies pédagogiques (TC – TG – TI)"],
    ["mobilite", "Mobilité de l’enseignant pour s’assurer de l’exécution des consignes"], ["temps", "Gestion du temps imparti"],
  ] },
  { k: "evaluation", section: "Évaluation", nom: "", elements: [
    ["habiletesInst", "Évaluation des habiletés et contenus installés"], ["exercices", "Pertinence des exercices proposés"],
    ["correction", "Correction collective et individuelle"], ["reussite", "Taux de réussite des apprenants"],
  ] },
];
// Colonnes du modèle : Correctement appliqué (TS, S), Peu appliqué (PS, INS), Pas appliqué (INEX), NA
export const NOTES_COMPETENCES = ["TS", "S", "PS", "INS", "INEX", "NA"];
const CLES_COMPETENCES = new Set(GRILLE_COMPETENCES.flatMap((r) => r.elements.map(([k]) => k)));
const BILAN = ["organisation", "animation", "evaluation"];
const MAX_INSPECTION = new Map(GRILLE_INSPECTION.flatMap((r) => r.elements.map(([k, , max]) => [k, max])));
export const MODELES = {
  visite: { titre: "Bulletin de visite de classe", grille: GRILLE, notes: NOTES },
  inspection: { titre: "Bulletin d’inspection pédagogique", grille: GRILLE_INSPECTION, points: true },
  competences: { titre: "Bulletin de visite de classe : développement de compétences", grille: GRILLE_COMPETENCES, notes: NOTES_COMPETENCES },
};
// Note d'un élément du bulletin d'inspection : un nombre de 0 au maximum, par demi-point
const note = (k, n) => { const max = MAX_INSPECTION.get(k); const x = typeof n === "number" ? n : NaN; return max !== undefined && Number.isFinite(x) && x >= 0 && x <= max && Number.isInteger(x * 2); };
const EMPLOIS = ["ordinaire", "adjoint", "autre"], STATUTS = ["fonctionnaire", "contrat"], PROFILS_CLASSE = ["simple", "jumele", "multigrade", "vacation", "flux"];
export const MAX_VISITES = 2000;
const MOTIF_ID = /^vi_[a-f0-9]{20}$/, MOTIF_RS = /^rs_[a-f0-9]{20}$/, MOTIF_JOUR = /^\d{4}-\d{2}-\d{2}$/, MOTIF_ANNEE = /^\d{4}-\d{4}$/;

const texte = (v, max) => String(v ?? "").replace(/[\u0000-\u001F\u007F<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
const choix = (v, liste) => (liste.includes(v) ? v : "");
const jour = (v) => { const s = String(v ?? "").trim(); if (!MOTIF_JOUR.test(s)) return ""; const d = new Date(s + "T00:00:00Z"); return isNaN(d) || d.toISOString().slice(0, 10) !== s ? "" : s; };
const entier = (v) => { if (v === "" || v == null) return null; const n = Number(v); return Number.isInteger(n) && n >= 0 && n <= 500 ? n : undefined; };

// Bulletin propre et erreurs (seulement ce qui empêche d'enregistrer : la date et la classe visitées)
export function validerVisite(b) {
  b = b && typeof b === "object" ? b : {};
  const o = (x) => (x && typeof x === "object" && !Array.isArray(x) ? x : {});
  const ens = o(b.enseignant), ec = o(b.ecole), se = o(b.seance), gr = o(b.grille);
  const erreurs = {};
  const eff = { T: entier(ec.effectif), F: entier(ec.filles), G: entier(ec.garcons) };
  for (const [k, v] of Object.entries(eff)) if (v === undefined) { erreurs["effectif" + k] = "Nombre entre 0 et 500."; eff[k] = null; }
  const modele = MODELES[b.modele] ? b.modele : "visite";
  const v = {
    modele,
    numero: texte(b.numero, 20),
    coordonnees: texte(b.coordonnees, 120),
    annee: MOTIF_ANNEE.test(String(b.annee || "")) ? String(b.annee) : "",
    drena: texte(b.drena, 60), iepp: texte(b.iepp, 60),
    rs: MOTIF_RS.test(String(b.rs || "")) ? String(b.rs) : "",
    enseignant: { nom: texte(ens.nom, 80), prenoms: texte(ens.prenoms, 80), anciennete: texte(ens.anciennete, 20), pnapas: choix(ens.pnapas, ["oui", "non"]), matricule: texte(ens.matricule, 20), contacts: texte(ens.contacts, 60),
      emploi: choix(ens.emploi, EMPLOIS), statut: choix(ens.statut, STATUTS), priseService: texte(ens.priseService, 40),
      diplome: texte(ens.diplome, 80), derniereVisite: texte(ens.derniereVisite, 40) },
    ecole: { nom: texte(ec.nom, 80), secteur: texte(ec.secteur, 60), classe: texte(ec.classe, 40), profil: choix(ec.profil, PROFILS_CLASSE),
      statut: choix(ec.statut, ["public", "prive"]), date: jour(ec.date), effectif: eff.T, filles: eff.F, garcons: eff.G, aspect: texte(ec.aspect, 300), construction: texte(ec.construction, 60) },
    seance: { discipline: texte(se.discipline, 60), nature: texte(se.nature, 60), semaine: texte(se.semaine, 20), theme: texte(se.theme, 120),
      titre: texte(se.titre, 160), seance: texte(se.seance, 160), duree: texte(se.duree, 20) },
    grille: modele === "inspection" ? Object.fromEntries(Object.entries(gr).filter(([k, n]) => note(k, n)))
      : modele === "competences" ? Object.fromEntries(Object.entries(gr).filter(([k, n]) => CLES_COMPETENCES.has(k) && NOTES_COMPETENCES.includes(n)))
      : Object.fromEntries(Object.entries(gr).filter(([k, n]) => CLES.has(k) && NOTES.includes(n))),
  };
  // Verso du bulletin « développement de compétences » : bilan par rubrique et appréciation générale
  if (modele === "competences") {
    const bi = o(b.bilan);
    v.bilan = Object.fromEntries(BILAN.map((k) => { const x = o(bi[k]); return [k, { positifs: texte(x.positifs, 400), ameliorer: texte(x.ameliorer, 400), recommandations: texte(x.recommandations, 400) }]; }));
    v.appreciation = texte(b.appreciation, 600);
  }
  if (!v.ecole.date) erreurs.date = "Indiquez la date de la visite.";
  if (v.ecole.classe.length < 2) erreurs.classe = "Indiquez la classe visitée.";
  if (nomComplet(v).length < 2) erreurs.nom = "Indiquez le nom de l’enseignant.";
  return { visite: v, erreurs };
}

// Nom affiché dans la liste : le modèle « développement de compétences » sépare le nom et les prénoms
export const nomComplet = (v) => [v.enseignant.nom, v.enseignant.prenoms].filter(Boolean).join(" ");
const nouvelId = () => "vi_" + Array.from(crypto.getRandomValues(new Uint8Array(10)), (x) => x.toString(16).padStart(2, "0")).join("");
const resume = (r) => ({ id: r.id, modele: r.modele || "visite", date: r.date_visite, enseignant: r.enseignant, ecole: r.ecole, classe: r.classe, modifieLe: r.modifie_le });
const complet = (r) => ({ id: r.id, modele: "visite", ...JSON.parse(r.data), creeLe: r.cree_le, modifieLe: r.modifie_le });

// Routes du conseiller (appelées depuis routesSecteur, une fois le profil vérifié)
export async function routesVisites({ req, env, user, path, method, json, limite, tropDeTentatives }) {
  if (!path.startsWith("/api/secteur/visites")) return null;
  const now = Date.now();
  if (path === "/api/secteur/visites" && method === "GET") {
    const { results } = await env.DB.prepare(`SELECT id, date_visite, enseignant, ecole, classe, modifie_le, json_extract(data, '$.modele') AS modele FROM visites
      WHERE conseiller_id = ? ORDER BY date_visite DESC, cree_le DESC LIMIT ?`).bind(user.id, MAX_VISITES).all();
    return json({ visites: results.map(resume), modeles: MODELES, grille: GRILLE, notes: NOTES });
  }
  if (path === "/api/secteur/visites" && method === "POST") {
    if (!(await limite(env, "visite:" + user.id, 120, 3600_000))) return tropDeTentatives();
    const { visite, erreurs } = validerVisite(await req.json().catch(() => null));
    if (Object.keys(erreurs).length) return json({ error: "Vérifiez les champs en rouge.", erreurs }, 400);
    const n = (await env.DB.prepare(`SELECT COUNT(*) AS n FROM visites WHERE conseiller_id = ?`).bind(user.id).first()).n;
    if (n >= MAX_VISITES) return json({ error: `Vous avez déjà ${MAX_VISITES} bulletins. Supprimez-en d’anciens ou écrivez-nous sur WhatsApp.` }, 409);
    const id = nouvelId();
    await env.DB.prepare(`INSERT INTO visites (id, conseiller_id, data, date_visite, enseignant, ecole, classe, cree_le, modifie_le) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .bind(id, user.id, JSON.stringify(visite), visite.ecole.date, nomComplet(visite), visite.ecole.nom, visite.ecole.classe, now, now).run();
    return json({ visite: { id, ...visite, creeLe: now, modifieLe: now } }, 201);
  }
  const m = path.match(/^\/api\/secteur\/visites\/([A-Za-z0-9_]{1,40})$/);
  if (!m) return json({ error: "Introuvable." }, 404);
  if (!MOTIF_ID.test(m[1])) return json({ error: "Bulletin introuvable." }, 404);
  const r = await env.DB.prepare(`SELECT * FROM visites WHERE id = ? AND conseiller_id = ?`).bind(m[1], user.id).first();
  if (!r) return json({ error: "Bulletin introuvable." }, 404);
  if (method === "GET") return json({ visite: complet(r) });
  if (method === "PUT") {
    if (!(await limite(env, "visite:" + user.id, 120, 3600_000))) return tropDeTentatives();
    const { visite, erreurs } = validerVisite(await req.json().catch(() => null));
    if (Object.keys(erreurs).length) return json({ error: "Vérifiez les champs en rouge.", erreurs }, 400);
    await env.DB.prepare(`UPDATE visites SET data = ?, date_visite = ?, enseignant = ?, ecole = ?, classe = ?, modifie_le = ? WHERE id = ? AND conseiller_id = ?`)
      .bind(JSON.stringify(visite), visite.ecole.date, nomComplet(visite), visite.ecole.nom, visite.ecole.classe, now, r.id, user.id).run();
    return json({ visite: { id: r.id, ...visite, creeLe: r.cree_le, modifieLe: now } });
  }
  if (method === "DELETE") {
    await env.DB.prepare(`DELETE FROM visites WHERE id = ? AND conseiller_id = ?`).bind(r.id, user.id).run();
    return json({ ok: true });
  }
  return json({ error: "Introuvable." }, 404);
}

// Données personnelles : export et suppression du compte
export async function visitesPourExport(env, userId) {
  const { results } = await env.DB.prepare(`SELECT * FROM visites WHERE conseiller_id = ? ORDER BY date_visite`).bind(userId).all();
  return results.map(complet);
}
export const opsSuppressionVisites = (env, userId) => [env.DB.prepare(`DELETE FROM visites WHERE conseiller_id = ?`).bind(userId)];
