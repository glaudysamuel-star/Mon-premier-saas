// Fichéo — plan des fiches pratiques PNAPAS du CE2 de la banque, semaines 11 à 20 (décembre à février).
// Demande du propriétaire (31/12/2026) : les fiches PNAPAS du CE2 que le maître télécharge suivent exactement le modèle des
// « Fiches pratiques – Français CE2 » et des fiches de mathématiques CE2 (acquisition et renforcement) qu'il a envoyées.
// Choix du propriétaire : la forme seulement. Ce fichier ne reprend que le plan de l'année (thème, séquence, séance, durée,
// numéro de fiche) relevé dans les sommaires ; aucun texte des fiches n'est recopié : l'IA écrit chaque fiche.
// Une entrée : discipline, partie (volet), semaine, séance (rang dans la séquence ou dans la semaine), séquence, séance n/total
// et son nom, durée, numéro de fiche de l'année. Remplace, au CE2 et pour le français et les maths, le plan tiré de la progression.

export const CE2_THEMES = {
  2: "La vie sociale et les relations humaines",
  3: "La santé et la préservation de la vie",
  4: "Le vivre ensemble et la responsabilité citoyenne",
};
// Titre de la fiche imprimée, par discipline et partie
export const CE2_TITRES = { lecture: "Fiche pratique de lecture", eo: "Fiche pratique d'expression orale", poesie: "Fiche pratique de poésie",
  ecriture: "Fiche pratique d'écriture", "et2|grammaire": "Fiche pratique de grammaire", "et2|conjugaison": "Fiche pratique de conjugaison",
  "et1|dictee": "Fiche pratique de dictée préparée", "maths|acquisition": "Séance d'acquisition systématique", "maths|renforcement": "Séance de renforcement" };

const LECTURE = ["Lecture-prononciation", "Fluidité 1", "Fluidité 2", "Lecture-compréhension"];
const EO = ["Découverte de la bande dessinée", "Prononciation et explication", "Fixation des mots et expressions (amorce)",
  "Fixation des mots et expressions (suite et fin)", "Transfert des acquis (1ère partie)", "Transfert des acquis (2ème partie)"];
const POESIE = ["Découverte du poème", "Étude technique et mémorisation du poème", "Diction du poème", "Production"];
const ECRITURE = ["Entraînement", "Écriture dans les cahiers d'exercices"];
const DICTEE = ["Préparation de la dictée", "Administration de la dictée"];

const plan = [];
const ajoute = (x) => plan.push({ volet: "", seanceNom: "", total: 1, ...x });

// Lecture : 4 séances par séquence, une séquence par semaine ; fiches 45 à 76
[[11, 2, 4, "Le respect des aînés", 45], [13, 3, 1, "Les aliments de base de la cuisine ivoirienne", 49], [14, 3, 2, "Quelle eau buvons-nous ?", 53],
  [15, 3, 3, "Protéger l'environnement", 57], [16, 3, 4, "Une drogue mortelle", 61], [18, 4, 1, "La gestion de la coopérative scolaire", 65],
  [19, 4, 2, "Règlement d'un conflit à Nakélé", 69], [20, 4, 3, "Mieux vaut apprendre que tricher", 73]]
  .forEach(([semaine, theme, seq, titre, no]) => LECTURE.forEach((nom, i) => ajoute({ discipline: "lecture", semaine, seance: i + 1, total: 4, theme, seq, sequence: titre,
    seanceNom: nom, duree: "30 min", ficheNo: no + i })));

// Expression orale : 6 séances par séquence sur deux semaines (3 par semaine) ; fiches 22 à 45
[[11, 2, "Donner des informations sur l'entrepreneuriat à l'oral", 4, 22], [13, 3, "Donner des informations sur l'alimentation à l'oral", 1, 25],
  [14, 3, "Donner des informations sur l'alimentation à l'oral", 4, 28], [15, 3, "Donner des informations sur la salubrité et la protection de l'environnement à l'oral", 1, 31],
  [16, 3, "Donner des informations sur la salubrité et la protection de l'environnement à l'oral", 4, 34], [18, 4, "Raconter une histoire liée à l'éducation financière", 1, 37],
  [19, 4, "Raconter une histoire liée à l'éducation financière", 4, 40], [20, 4, "Raconter une histoire liée à la lutte contre la tricherie", 1, 43]]
  .forEach(([semaine, theme, titre, de, no]) => [0, 1, 2].forEach((i) => ajoute({ discipline: "eo", semaine, seance: de + i, total: 6, theme, sequence: titre,
    seanceNom: EO[de + i - 1], duree: "30 min", ficheNo: no + i })));

// Poésie : 4 séances par poème sur deux semaines (2 par semaine) ; fiches 15 à 30
[[11, 2, 2, "Marie Koré", 3, 15], [13, 3, 1, "Nourritures", 1, 17], [14, 3, 1, "Nourritures", 3, 19], [15, 3, 2, "Ah ! que la terre est belle !", 1, 21],
  [16, 3, 2, "Ah ! que la terre est belle !", 3, 23], [18, 4, 1, "La Cigale et la Fourmi", 1, 25], [19, 4, 1, "La Cigale et la Fourmi", 3, 27],
  [20, 4, 2, "La tricherie, un mauvais chemin", 1, 29]]
  .forEach(([semaine, theme, seq, titre, de, no]) => [0, 1].forEach((i) => ajoute({ discipline: "poesie", semaine, seance: de + i, total: 4, theme, seq, sequence: titre,
    seanceNom: POESIE[de + i - 1], duree: "25 min", ficheNo: no + i, poeme: true })));

// Écriture : 2 séances par lettre ; fiches 13 à 24 (pas d'écriture en semaines 14, 15, 19 et 20)
[[11, 7, "la lettre « c » en minuscule et en majuscule", 13], [12, 8, "la lettre « e » en minuscule et en majuscule", 15], [13, 9, "la lettre « g » en minuscule et en majuscule", 17],
  [16, 10, "la lettre « s » en minuscule et en majuscule", 19], [17, 11, "la lettre « d » en minuscule et en majuscule", 21], [18, 12, "la lettre « l » en minuscule et en majuscule", 23]]
  .forEach(([semaine, seq, titre, no]) => ECRITURE.forEach((nom, i) => ajoute({ discipline: "ecriture", semaine, seance: i + 1, total: 2, seq, sequence: titre,
    seanceNom: nom, duree: "25 min", ficheNo: no + i })));

// Grammaire et conjugaison (exploitation de texte 2) : une séance unique chacune par semaine ; fiches 8 à 15 et 28 à 35
[[11, 2, 4, "Les constituants du groupe nominal (GN)", 8, "Les verbes « dire » et « faire » au présent de l'indicatif", 28],
  [13, 3, 1, "Les articles définis et les articles indéfinis", 9, "Les verbes en « -er » comme « chanter » au futur simple de l'indicatif", 29],
  [14, 3, 2, "Les adjectifs possessifs", 10, "Les verbes en « -ir » comme « finir » au futur simple de l'indicatif", 30],
  [15, 3, 3, "Les adjectifs démonstratifs", 11, "Le verbe « avoir » au futur simple de l'indicatif", 31],
  [16, 3, 4, "Les prépositions", 12, "Le verbe « être » au futur simple de l'indicatif", 32],
  [18, 4, 1, "L'accord du déterminant avec le nom", 13, "Les verbes en « -er » comme « parler » à l'imparfait de l'indicatif", 33],
  [19, 4, 2, "L'accord de l'adjectif qualificatif", 14, "Les verbes en « -ir » comme « grandir » à l'imparfait de l'indicatif", 34],
  [20, 4, 3, "L'accord du verbe avec le sujet (1)", 15, "Le verbe « avoir » à l'imparfait de l'indicatif", 35]]
  .forEach(([semaine, theme, seq, g, ng, c, nc]) => {
    ajoute({ discipline: "et2", volet: "grammaire", semaine, seance: 1, theme, seq, sequence: g, duree: "30 min", ficheNo: ng });
    ajoute({ discipline: "et2", volet: "conjugaison", semaine, seance: 1, theme, seq, sequence: c, duree: "30 min", ficheNo: nc });
  });

// Dictée préparée (exploitation de texte 1) : préparation puis administration du même texte ; fiches 15 à 30
[[11, 2, "Le respect", 15], [13, 3, "Un repas familial", 17], [14, 3, "Au fleuve", 19], [15, 3, "La salubrité", 21], [16, 3, "L'école sécurisée", 23],
  [18, 4, "L'épargne", 25], [19, 4, "La tolérance", 27], [20, 4, "En classe", 29]]
  .forEach(([semaine, theme, titre, no]) => DICTEE.forEach((nom, i) => ajoute({ discipline: "et1", volet: "dictee", semaine, seance: i + 1, total: 2, theme, sequence: titre,
    seanceNom: nom, duree: "30 min", ficheNo: no + i })));

// Mathématiques : 3 séances par semaine, chacune avec sa séance d'acquisition (45 min) et sa séance de renforcement (30 min)
// (pas de séance en semaine 15) ; le numéro de fiche est celui de la séance dans l'année
[[11, [["Nombres et opérations", "Les nombres de 50 000 à 99 999"], ["Nombres et opérations", "La fonction « multiplier par n »"], ["Géométrie", "Les diagonales du carré"]], 25],
  [12, [["Nombres et opérations", "La multiplication sans retenue d'un nombre par un nombre de 1 chiffre"], ["Grandeurs et mesures", "La conversion des capacités"], ["Nombres et opérations", "Le prix de vente, le bénéfice et la perte"]], 28],
  [13, [["Nombres et opérations", "Les nombres manquants de 10 000 à 50 000 par bonds de 5 000"], ["Grandeurs et mesures", "La masse d'un objet"], ["Nombres et opérations", "L'addition par la comparaison avec la notion « … de moins que … »"]], 31],
  [14, [["Nombres et opérations", "La comparaison et le rangement des nombres de 50 000 à 99 999"], ["Nombres et opérations", "L'addition avec retenue (1)"], ["Géométrie", "L'axe de symétrie d'une figure plane"]], 34],
  [16, [["Nombres et opérations", "L'addition avec retenue (2)"], ["Grandeurs et mesures", "Le gramme et les unités plus petites"], ["Nombres et opérations", "La soustraction par la comparaison avec la notion « … de plus que … »"]], 37],
  [17, [["Nombres et opérations", "La soustraction avec retenue (1)"], ["Grandeurs et mesures", "Les unités de mesure de masse plus grandes que le gramme"], ["Nombres et opérations", "La multiplication"]], 40],
  [18, [["Nombres et opérations", "La soustraction avec retenue (2)"], ["Nombres et opérations", "La multiplication avec retenue d'un nombre par un nombre de 1 chiffre"], ["Géométrie", "La construction d'un rectangle à partir des diagonales"]], 43],
  [19, [["Nombres et opérations", "Le nombre 100 000"], ["Nombres et opérations", "L'approche de la technique opératoire de la division (1)"], ["Nombres et opérations", "La division (1)"]], 46],
  [20, [["Nombres et opérations", "Les nombres manquants de 50 000 à 100 000 par bonds de 10 000"], ["Nombres et opérations", "La situation de proportionnalité"], ["Grandeurs et mesures", "La conversion des masses"]], 49]]
  .forEach(([semaine, seances, no]) => seances.forEach(([domaine, titre], i) => {
    ajoute({ discipline: "maths", volet: "acquisition", semaine, seance: i + 1, total: 3, domaine, sequence: titre, seanceNom: titre, duree: "45 min", ficheNo: no + i });
    ajoute({ discipline: "maths", volet: "renforcement", semaine, seance: i + 1, total: 3, domaine, sequence: titre, seanceNom: titre, duree: "30 min", ficheNo: no + i });
  }));

export const PLAN_CE2 = plan;
const cle = (x) => `${x.discipline}|${x.volet || ""}|${x.semaine}|${x.seance}`;
const INDEX = new Map(plan.map((x) => [cle(x), x]));
export const entreeCe2 = (x) => INDEX.get(cle(x)) || null;

// Ce que la fiche imprimée affiche (en-tête du modèle) : titre, thème, séquence, séance, numéro de fiche
export function enteteCe2(x) {
  const e = entreeCe2(x);
  if (!e) return null;
  const m = e.discipline === "maths";
  return {
    titre: CE2_TITRES[e.volet ? `${e.discipline}|${e.volet}` : e.discipline],
    theme: m ? e.domaine : e.theme ? `Thème ${e.theme}` : "", themeNom: m ? "" : e.theme ? CE2_THEMES[e.theme] : "",
    sequence: e.sequence, sequenceNo: e.seq ? `Séquence ${e.seq}` : "Séquence",
    seance: m ? `Séance ${e.seance} : ${e.seanceNom}` : e.total > 1 ? e.seanceNom : "Séance unique", seanceNo: m ? "" : e.total > 1 ? `Séance ${e.seance}/${e.total}` : "",
    ficheNo: String(e.ficheNo), maths: m ? e.volet : "", dictee: e.volet === "dictee",
  };
}
